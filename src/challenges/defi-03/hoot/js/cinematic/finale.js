import { cinematicShell, createSequencer, makeButton, cinematicsDisabled, loadCinematicStyles } from "./engine.js";

const TEXT = {
  warning: "So you are persistent. I will not let you pass.",
  scream: "NO... NOOOO!",
  prompt: "Continue to the next journey?",
};
const STORY_END = "2022-25";
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const randomBetween = (low, high) => low + Math.random() * (high - low);

function selectableElements() {
  const selectors = [
    ".scene button", ".timeline__item", ".scene progress", ".scene meter",
    "#pingu-slot button", "#memory-value", ".memory-badge", ".story-bar__now",
  ].join(",");
  return [...document.querySelectorAll(selectors)].filter((el) => !el.closest(".cine-overlay") && !el.disabled);
}

export function isFinalStoryYear(year) { return String(year) === STORY_END; }

export async function runFinale({ skipToFlare = false } = {}) {
  if (cinematicsDisabled()) return true;
  const ui = cinematicShell({ label: "Hoot's final warning" });
  ui.overlay.classList.add("cine-overlay--finale");
  const engine = createSequencer(ui);
  const actions = ui.actions;
  const previousEra = document.body.dataset.era;
  const claimCounts = new Map();
  const previousTabindex = new Map();
  const restoreTargets = () => {
    previousTabindex.forEach((oldValue, el) => {
      if (oldValue === null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex", oldValue);
      el.classList.remove("cine-lit");
    });
    previousTabindex.clear();
  };
  let yesResolve;
  const choiceCopy = document.createElement("p");
  choiceCopy.className = "cine-choice-copy";
  choiceCopy.textContent = TEXT.prompt;
  const yes = makeButton("Yes", "cine-button cine-button--yes");
  const notYet = makeButton("Not yet", "cine-button cine-button--quiet");
  const yesPromise = new Promise((resolve) => { yesResolve = resolve; });

  document.body.classList.add("cine-running", "cine-dark");
  ui.overlay.style.setProperty("--cine-x", "50vw");
  ui.overlay.style.setProperty("--cine-y", "50vh");
  engine.listen(document, "pointermove", (event) => {
    ui.overlay.style.setProperty("--cine-x", `${event.clientX}px`);
    ui.overlay.style.setProperty("--cine-y", `${event.clientY}px`);
  });
  let skipped = false;
  const offSkip = engine.listen(ui.skip, "click", () => { skipped = true; engine.abort(); });
  const offEscape = engine.listen(document, "keydown", (event) => {
    if (event.key === "Escape") { skipped = true; engine.abort(); }
  });
  await engine.show(ui.owlFrame);
  await engine.say(TEXT.warning);

  const lights = selectableElements();
  const ignite = (el, fuse = 7000) => new Promise((resolve) => {
    if (!el) { resolve(false); return; }
    const token = `cine-lit-${Math.random().toString(36).slice(2, 9)}`;
    const count = claimCounts.get(el) ?? 0;
    claimCounts.set(el, count + 1);
    el.classList.add("cine-lit", token);
    if (!previousTabindex.has(el)) previousTabindex.set(el, el.getAttribute("tabindex"));
    if (!el.hasAttribute("tabindex") && !/^(BUTTON|SUMMARY|INPUT|SELECT)$/.test(el.tagName)) el.tabIndex = 0;
    let settled = false;
    const settle = (claimed) => {
      if (settled) return;
      settled = true;
      offPointer(); offFocus(); offKey();
      el.classList.remove(token);
      const next = (claimCounts.get(el) ?? 1) - 1;
      claimCounts.set(el, next);
      const finish = () => {
        if (!next) el.classList.remove("cine-lit");
        resolve(claimed);
      };
      if (claimed && !reduced()) {
        engine.animate(el, [{ transform: "scale(1)" }, { transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" }).then(finish);
      } else if (!claimed && !next && !reduced()) {
        engine.animate(el, [{ opacity: 1 }, { opacity: .35 }], { duration: 240 }).then(finish);
      } else finish();
    };
    const claim = () => settle(true);
    const offPointer = engine.listen(el, "pointerenter", claim);
    const offFocus = engine.listen(el, "focus", claim);
    const offKey = engine.listen(el, "keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); claim(); }
    });
    engine.sleep(fuse).then(() => settle(false)).catch(() => settle(false));
  });

  const phase = async (count, delays) => {
    const claims = [];
    for (let i = 0; i < count && !engine.signal.aborted; i += 1) {
      const element = lights[Math.floor(Math.random() * lights.length)];
      claims.push(ignite(element));
      await engine.sleep(delays());
    }
    await Promise.all(claims);
  };

  try {
    if (!skipToFlare) {
      await phase(5, () => 400);
      await phase(20, () => randomBetween(150, 500));
    }
  } catch (error) {
    if (error?.name !== "AbortError") throw error;
    skipped = true;
  }
  restoreTargets();
  if (skipped) {
    ui.bubble.textContent = TEXT.prompt;
  } else {
    await engine.scream(TEXT.scream);
    engine.lock();
    try {
      ui.overlay.classList.add("cine-flare");
      if (!reduced()) await engine.animate(ui.overlay, [
        { opacity: 0.08 },
        { opacity: 1, offset: 0.62 },
        { opacity: 0.78 },
      ], { duration: 1200, easing: "cubic-bezier(.2,.7,.2,1)" });
      else await engine.show(ui.overlay);
    } finally {
      engine.unlock();
    }
  }
  offSkip(); offEscape();
  document.body.classList.remove("cine-dark");
  document.body.dataset.era = "light";
  document.body.classList.add("cine-light");
  ui.overlay.classList.remove("cine-flare");
  ui.overlay.classList.add("cine-choice");
  ui.owlFrame.hidden = true;
  ui.bubble.textContent = TEXT.prompt;
  actions.replaceChildren(choiceCopy, yes, notYet);
  engine.listen(notYet, "click", () => { ui.bubble.textContent = "Take your time."; yesResolve(false); });
  engine.listen(yes, "click", () => { yesResolve(true); });
  engine.listen(ui.skip, "click", () => { yesResolve(true); });
  engine.listen(document, "keydown", (event) => { if (event.key === "Escape") yesResolve(true); });
  await engine.show(actions);
  yes.focus();
  const continueToFuture = await yesPromise;
  restoreTargets();
  engine.dispose();
  ui.remove();
  document.body.classList.remove("cine-light");
  if (!continueToFuture && previousEra) document.body.dataset.era = previousEra;
  else if (!continueToFuture) delete document.body.dataset.era;
  return continueToFuture;
}

export function addCinematicDebugControls({ playPrologue, playFinale, skipToFlare } = {}) {
  if (cinematicsDisabled() || !new URLSearchParams(location.search).has("debug") || document.querySelector("[data-cine-debug]")) return () => {};
  loadCinematicStyles();
  const panel = document.createElement("aside");
  panel.className = "cine-debug";
  panel.dataset.cineDebug = "";
  panel.setAttribute("aria-label", "Cinematic debug controls");
  const prologue = makeButton("Play prologue", "cine-debug__button");
  const finale = makeButton("Play finale", "cine-debug__button");
  const flare = makeButton("Skip to flare", "cine-debug__button");
  panel.append(prologue, finale, flare);
  document.body.append(panel);
  prologue.addEventListener("click", playPrologue);
  finale.addEventListener("click", playFinale);
  flare.addEventListener("click", skipToFlare);
  return () => panel.remove();
}

export { TEXT as FINALE_TEXT };
