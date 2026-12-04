import { bus as defaultBus } from "../engine/bus.js";
import { runPrologue, shouldPlayPrologue } from "../cinematic/prologue.js";
import { runFinale, isFinalStoryYear, addCinematicDebugControls } from "../cinematic/finale.js";

const NUMERIC_STATE_KEYS = new Set(["trust", "health", "truth", "planet", "memory"]);

function appendText(parent, className, text) {
  const el = document.createElement("span");
  el.className = className;
  el.textContent = text;
  parent.append(el);
  return el;
}

/**
 * Owns the single mounted scene, timeline chrome, and scene-to-scene flow.
 *
 * Scene contract:
 *   { year, era, intro, mount(root, ctx), onComplete(result, ctx), unmount() }
 *
 * A scene calls ctx.complete({ state, flags, feathers, card, next, fail })
 * exactly when its puzzle is solved (or its failure state is final). The
 * manager applies the state patch, then shows the transition and mounts the
 * next registered scene. Missing scenes become a clearly locked memory.
 */
export function createSceneManager({
  root,
  timeline = [],
  scenes = [],
  state,
  transition,
  yearEl = null,
  eraEl = null,
  memoryEl = null,
  timelineEl = null,
  announcer = null,
  bus = defaultBus,
} = {}) {
  if (!root) throw new TypeError("createSceneManager: root element is required");
  if (!state) throw new TypeError("createSceneManager: state store is required");
  if (!transition) throw new TypeError("createSceneManager: transition is required");

  const sceneByYear = new Map();
  for (const scene of scenes) {
    if (!scene || typeof scene.year !== "string") {
      throw new TypeError("createSceneManager: every scene needs a string year");
    }
    if (typeof scene.mount !== "function") {
      throw new TypeError(`createSceneManager: ${scene.year} needs mount(root, ctx)`);
    }
    sceneByYear.set(scene.year, scene);
  }

  let currentIndex = -1;
  let currentScene = null;
  let started = false;
  let isTransitioning = false;
  let lastResult = null;
  let lastCard = null;
  let removeCinematicDebugControls = () => {};

  const unsubscribe = state.subscribe((snapshot) => {
    if (memoryEl) memoryEl.textContent = String(Math.round(snapshot.memory));
  });

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = message;
  }

  function unmountCurrentScene() {
    if (!currentScene) return;
    const entry = timeline[currentIndex];
    if (typeof currentScene.unmount === "function") currentScene.unmount();
    bus.emit("sceneExit", { year: entry?.year ?? null, era: entry?.era ?? null });
    currentScene = null;
  }

  function updateMemory() {
    if (memoryEl) memoryEl.textContent = String(Math.round(state.get().memory));
  }

  function setChrome(entry) {
    document.body.dataset.era = entry.era;
    document.body.dataset.year = entry.year;
    state.setState({ era: entry.era, year: entry.year });

    if (yearEl) yearEl.textContent = entry.label;
    if (eraEl) eraEl.textContent = entry.eraLabel;
    updateMemory();
  }

  function timelineState(entry, index) {
    if (!sceneByYear.has(entry.year)) return "locked";
    if (index < currentIndex) return "past";
    if (index === currentIndex) return "current";
    return "future";
  }

  function renderTimeline() {
    if (!timelineEl) return;

    const items = timeline.map((entry, index) => {
      const status = timelineState(entry, index);
      const item = document.createElement("li");
      item.className = "timeline__item";
      item.dataset.state = status;
      if (index === currentIndex) item.setAttribute("aria-current", "step");
      if (status === "locked") item.setAttribute("aria-disabled", "true");

      appendText(item, "timeline__year", entry.label);
      appendText(item, "timeline__era", entry.eraLabel);
      if (status === "locked") {
        appendText(item, "timeline__lock", "locked");
      }

      return item;
    });

    timelineEl.replaceChildren(...items);
  }

  function showLocked(index) {
    const entry = timeline[index];
    const previous = timeline[index - 1];

    unmountCurrentScene();
    currentIndex = index;

    root.replaceChildren();
    const section = document.createElement("section");
    section.className = "locked";
    section.tabIndex = -1;
    section.setAttribute("aria-labelledby", "locked-title");
    section.innerHTML = `
      <div class="locked__card">
        <p class="scene-kicker">${entry.label} · ${entry.eraLabel}</p>
        <h2 id="locked-title">This memory is still forming.</h2>
        <p>Hoot can feel it, but the details have not arrived yet.</p>
        <p class="locked__note">This memory is out of reach for now.
          Hoot needs a little more time to remember it.</p>
        ${
          previous
            ? `<button class="button button--ghost" type="button" data-action="back">Return to ${previous.label}</button>`
            : ""
        }
      </div>
    `;

    const backButton = section.querySelector('[data-action="back"]');
    if (backButton) {
      backButton.addEventListener("click", () => {
        if (isTransitioning) return;
        mountScene(index - 1);
      });
    }

    root.append(section);
    setChrome(entry);
    renderTimeline();

    announce(
      `${entry.label} is locked. ${previous ? `Return to ${previous.label} to continue.` : ""}`,
    );
    section.focus({ preventScroll: true });
  }

  function completeScene(entry, scene, result, context) {
    if (isTransitioning) return Promise.resolve(lastResult);

    isTransitioning = true;
    lastResult = result ?? {};
    lastCard = lastResult.card ?? null;

    const patch = { ...(lastResult.state ?? {}) };
    for (const key of NUMERIC_STATE_KEYS) {
      const value = lastResult[key];
      if (typeof value === "number" && !(key in patch)) patch[key] = value;
    }
    if (lastResult.flags) patch.flags = lastResult.flags;
    if (lastResult.feathers) patch.feathers = lastResult.feathers;
    if (Object.keys(patch).length > 0) state.setState(patch);

    bus.emit("sceneComplete", {
      year: entry.year,
      era: entry.era,
      result: lastResult,
    });

    if (typeof scene.onComplete === "function") {
      try {
        scene.onComplete(lastResult, context);
      } catch (error) {
        console.error(`Scene ${entry.year} onComplete failed`, error);
      }
    }

    if (lastCard?.title) announce(`Memory recorded: ${lastCard.title}.`);

    return (async () => {
      const nextIndex = resolveNextIndex(entry.year, lastResult.next);
      if (isFinalStoryYear(entry.year) && !(await runFinale())) {
        isTransitioning = false;
        return lastResult;
      }
      if (nextIndex >= timeline.length) {
        unmountCurrentScene();
        showEnd();
        isTransitioning = false;
        return lastResult;
      }

      await transition.run(entry, timeline[nextIndex]);

      unmountCurrentScene();
      mountScene(nextIndex);
      isTransitioning = false;
      return lastResult;
    })();
  }

  function resolveNextIndex(currentYear, requestedNext) {
    if (requestedNext) {
      const requestedIndex = timeline.findIndex((entry) => entry.year === requestedNext);
      if (requestedIndex >= 0) return requestedIndex;
    }
    const currentIndexNow = timeline.findIndex((entry) => entry.year === currentYear);
    return currentIndexNow + 1;
  }

  function makeContext(entry, scene, index) {
    let completed = false;

    const context = {
      year: entry.year,
      era: entry.era,
      index,
      total: timeline.length,
      bus,
      get state() {
        return state.get();
      },
      get next() {
        const next = timeline[index + 1];
        if (!next) return null;
        return { ...next, locked: !sceneByYear.has(next.year) };
      },
      setState(patch) {
        return state.setState(patch);
      },
      announce,
      complete(result = {}) {
        if (completed || isTransitioning) return Promise.resolve(lastResult);
        completed = true;
        return completeScene(entry, scene, result, context);
      },
    };

    return context;
  }

  function mountScene(index) {
    const entry = timeline[index];
    if (!entry) return;

    const scene = sceneByYear.get(entry.year);
    if (!scene) {
      showLocked(index);
      return;
    }

    unmountCurrentScene();

    currentIndex = index;
    currentScene = scene;
    const context = makeContext(entry, scene, index);

    root.replaceChildren();
    const section = document.createElement("section");
    section.className = "scene";
    section.dataset.sceneYear = entry.year;
    section.tabIndex = -1;
    section.setAttribute("aria-label", `${entry.label} memory`);
    root.append(section);

    setChrome(entry);
    renderTimeline();

    try {
      scene.mount(section, context);
    } catch (error) {
      section.innerHTML = `
        <div class="locked__card">
          <p class="scene-kicker">${entry.label} · ${entry.eraLabel}</p>
          <h2>This memory could not load.</h2>
          <p>Check the console for the scene error.</p>
        </div>
      `;
      console.error(`Scene ${entry.year} failed to mount`, error);
    }

    bus.emit("sceneEnter", { year: entry.year, era: entry.era, index });
    announce(`${entry.label}. ${entry.eraLabel}.`);
    section.focus({ preventScroll: true });
  }

  function showEnd() {
    currentIndex = timeline.length;
    root.replaceChildren();
    const section = document.createElement("section");
    section.className = "locked";
    section.tabIndex = -1;
    section.innerHTML = `
      <div class="locked__card">
        <p class="scene-kicker">The timeline</p>
        <h2>Hoot remembers all of it.</h2>
        <p>The ending is assembled in a later step.</p>
      </div>
    `;
    root.append(section);
    renderTimeline();
    section.focus({ preventScroll: true });
    announce("The timeline is complete.");
  }

  async function start() {
    if (started) return;
    started = true;
    if (timeline.length === 0) {
      root.textContent = "No memories are registered yet.";
      return;
    }
    removeCinematicDebugControls = addCinematicDebugControls({
      playPrologue: () => runPrologue({ force: true }),
      playFinale: async () => { if (await runFinale()) mountScene(timeline.findIndex((entry) => entry.year === "Future")); },
      skipToFlare: async () => { if (await runFinale({ skipToFlare: true })) mountScene(timeline.findIndex((entry) => entry.year === "Future")); },
    });
    if (shouldPlayPrologue()) await runPrologue();
    mountScene(0);
  }

  function destroy() {
    unsubscribe();
    unmountCurrentScene();
    removeCinematicDebugControls();
    removeCinematicDebugControls = () => {};
    transition.destroy();
  }

  return {
    start,
    destroy,
    get currentIndex() {
      return currentIndex;
    },
    get currentEntry() {
      return timeline[currentIndex] ?? null;
    },
    get currentScene() {
      return currentScene;
    },
    get transitioning() {
      return isTransitioning;
    },
    getLastResult() {
      return lastResult;
    },
    getLastCard() {
      return lastCard;
    },
    jumpTo(year) {
      if (isTransitioning) return false;
      const index = timeline.findIndex((entry) => entry.year === year);
      if (index < 0) return false;
      mountScene(index);
      return true;
    },
  };
}
