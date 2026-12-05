import { getPingu } from "../ui/pingu.js";

/**
 * 2020 — "The lockdown".
 *
 * The covid/ platformer is embedded as-is in an iframe. covid/game.js posts
 * level, infection, and win events to this scene; the scene owns the story
 * framing, the health/level meters, and the final memory card. Keeping the
 * game in its own document means its canvas loop, key listeners, and audio
 * context vanish together when the scene unmounts.
 */
const TEXT = {
  kicker: "Memory 05 · Pandemic",
  title: "The lockdown",
  speaker: "Hoot",
  intro: [
    "The year the world stayed home.",
    "Pingu found a game on the computer: a small penguin, an empty city, eleven ways out.",
    "Help him finish it. Outside the window, the news keeps counting.",
  ],
  introCrashed: "The crash from 2008 is still in the numbers. It always was.",
  introNext: "Continue",
  introStart: "Start the game",
  introSkip: "Skip intro",
  introReady: "Arrow keys move, Space jumps. Click the game if the keys stop working.",
  titlebar: "PINGU: THE ICE ADVENTURE",
  hud: {
    health: "Health",
    levels: "Levels",
    infections: "Infections",
    healthHint: "Every infection costs health.",
    infectionsHint: "Restarting a level is not a reset.",
  },
  status: {
    idle: "The city is quiet. The floor is not.",
    start: "Pingu is in the city. Find the exit.",
    loading: "Loading the game...",
    level: (level, total) =>
      level >= total
        ? `Level ${level} of ${total}. One door left.`
        : `Level ${level} of ${total}. Keep moving.`,
    death: (deaths) =>
      `Infected. ${deaths} so far. The level restarts; the year does not.`,
    restart: "Restarting this level. The year keeps going.",
    missing: "The game is not on this server yet.",
  },
  controls: {
    summary: "Controls",
    body:
      "← → or A / D move. Space or ↑ jumps. Enter opens a locked door. " +
      "Use the on-screen buttons, checkboxes, sliders, and lists when they appear.",
    restart: "Restart level",
  },
  dialog: {
    kicker: "Session end",
    wonTitle: "You flattened the curve.",
    lostTitle: "The curve flattened you.",
    learned: "The lockdown ended. The counting did not.",
    youChose: (level, total, deaths) =>
      `You reached level ${level} of ${total} with ${deaths} infections.`,
    itChose: "The year had no final level, and the numbers kept coming.",
    factsLabel: "Three things Hoot remembers about 2020",
    facts: [
      {
        text: "The WHO declared COVID-19 a pandemic on March 11, 2020.",
        source: "World Health Organization",
      },
      {
        text: "Flattening the curve meant slowing infections so hospitals would not be overwhelmed all at once.",
        source: "World Health Organization",
      },
      {
        text: "The first COVID-19 vaccines were authorized in December 2020, less than a year after the virus was identified.",
        source: "U.S. Food & Drug Administration",
      },
    ],
    remember: "Remember",
    moveOn: "Move on",
    stay: "See what the year kept",
    healthLeft: (value) => `Health left: ${value}%`,
    missingTitle: "This game is not here yet.",
    missingBody:
      "Pingu's ice adventure has not been put online with the rest of the museum. Skip it for now: the year keeps going.",
    missingAction: "Skip to",
    levels: (level, total) => `Levels: ${level} / ${total}`,
  },
  pingu: {
    won: "You got Pingu out. The year did not have a door.",
    fail: "The game ended. The counting outside kept going.",
    hint:
      "The game restarts the level, not the year. Move carefully, use the on-screen controls, and keep an eye on the health meter.",
  },
};

const FAIL_DEATHS = 14;
const HEALTH_PER_DEATH = 4;

let teardown = () => {};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

export default {
  year: "2020",
  era: "pandemic",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2020");
    root.innerHTML = `
      <div class="pd-window" data-window>
        <header class="pd-titlebar">
          <span class="pd-titlebar__icon" aria-hidden="true">🦠</span>
          <span class="pd-titlebar__title">${TEXT.titlebar}</span>
          <span class="pd-titlebar__meta" data-title-meta>Level 1 / 11</span>
        </header>

        <div class="pd-body">
          <section class="pd-intro" data-intro aria-labelledby="pd-title">
            <p class="pd-kicker">${TEXT.kicker}</p>
            <h2 id="pd-title" class="pd-title">${TEXT.title}</h2>
            <div class="pd-hoot">
              <span class="pd-hoot__speaker">${TEXT.speaker}</span>
              <p class="pd-hoot__line" data-intro-line></p>
            </div>
            <div class="pd-intro__actions">
              <button class="pd-btn pd-btn--primary" type="button" data-action="intro-next">${TEXT.introNext}</button>
              <button class="pd-btn" type="button" data-action="intro-skip">${TEXT.introSkip}</button>
            </div>
            <p class="pd-note" data-intro-note></p>
          </section>

          <section class="pd-game" data-game hidden aria-label="Pingu: The Ice Adventure">
            <div class="pd-hud">
              <div class="pd-meter-block">
                <div class="pd-meter-label">
                  <span>${TEXT.hud.health}</span>
                  <strong data-health-text>100%</strong>
                </div>
                <meter data-health min="0" max="100" low="40" high="70" optimum="100" value="100" aria-label="${TEXT.hud.health}">100</meter>
                <span class="pd-hint">${TEXT.hud.healthHint}</span>
              </div>
              <div class="pd-meter-block">
                <div class="pd-meter-label">
                  <span>${TEXT.hud.levels}</span>
                  <strong data-level-text>1 / 11</strong>
                </div>
                <progress data-level max="11" value="1" aria-label="${TEXT.hud.levels}">1 / 11</progress>
              </div>
              <div class="pd-meter-block pd-meter-block--small">
                <div class="pd-meter-label">
                  <span>${TEXT.hud.infections}</span>
                  <strong data-deaths-text>0</strong>
                </div>
                <span class="pd-hint">${TEXT.hud.infectionsHint}</span>
              </div>
            </div>

            <span class="pd-status" data-status role="status" aria-live="polite" aria-atomic="true">${TEXT.status.idle}</span>

            <div class="pd-frame" data-frame>
              <iframe class="pd-iframe" data-iframe title="Pingu: The Ice Adventure" tabindex="0"></iframe>
              <div class="pd-poster" data-poster hidden>
                <p class="pd-poster__kicker">Session over</p>
                <p class="pd-poster__line" data-poster-line></p>
              </div>
            </div>

            <div class="pd-underbar">
              <details class="pd-controls">
                <summary>${TEXT.controls.summary}</summary>
                <p>${TEXT.controls.body}</p>
              </details>
              <button class="pd-btn pd-btn--small" type="button" data-action="restart">${TEXT.controls.restart}</button>
            </div>
          </section>
        </div>

        <div class="pd-debug" data-debug hidden>
          <span>Debug</span>
          <button class="pd-btn pd-btn--small" type="button" data-debug-win>Force win</button>
          <button class="pd-btn pd-btn--small" type="button" data-debug-fail>Force fail</button>
        </div>

        <footer class="pd-statusbar">
          <span data-statusbar>Lockdown day 1 · the city is quiet</span>
          <span aria-hidden="true">🦠</span>
        </footer>
      </div>

      <dialog class="pd-dialog" data-dialog aria-labelledby="pd-dialog-title">
        <div class="pd-dialog__head">
          <span class="pd-kicker">${TEXT.dialog.kicker}</span>
          <h2 id="pd-dialog-title" data-dialog-title>${TEXT.dialog.learned}</h2>
        </div>
        <div class="pd-dialog__body" data-dialog-body>
          <p class="pd-dialog__note">The game is over. The year is still going.</p>
        </div>
        <div class="pd-dialog__actions" data-dialog-actions>
          <button class="pd-btn" type="button" data-action="dialog-next">${TEXT.dialog.stay}</button>
        </div>
      </dialog>
    `;

    const $ = (selector) => root.querySelector(selector);
    const el = {
      intro: $("[data-intro]"),
      introLine: $("[data-intro-line]"),
      introNext: $('[data-action="intro-next"]'),
      introSkip: $('[data-action="intro-skip"]'),
      introNote: $("[data-intro-note]"),
      game: $("[data-game]"),
      frame: $("[data-frame]"),
      iframe: $("[data-iframe]"),
      poster: $("[data-poster]"),
      posterLine: $("[data-poster-line]"),
      status: $("[data-status]"),
      statusbar: $("[data-statusbar]"),
      health: $("[data-health]"),
      healthText: $("[data-health-text]"),
      level: $("[data-level]"),
      levelText: $("[data-level-text]"),
      deathsText: $("[data-deaths-text]"),
      titleMeta: $("[data-title-meta]"),
      dialog: $("[data-dialog]"),
      dialogTitle: $("[data-dialog-title]"),
      dialogBody: $("[data-dialog-body]"),
      dialogActions: $("[data-dialog-actions]"),
      debug: $("[data-debug]"),
      restart: $('[data-action="restart"]'),
    };

    const crashed = Boolean(ctx.state.flags?.crashed);
    const introLines = crashed
      ? [...TEXT.intro, TEXT.introCrashed]
      : [...TEXT.intro];

    let phase = "intro";
    let destroyed = false;
    let introIndex = 0;
    let introTyping = false;
    let typeIndex = 0;
    let typeTimer = 0;
    let level = 1;
    let total = 11;
    let deaths = 0;
    let won = false;
    let endRan = false;
    let pinguUnsub = null;
    const timers = new Set();

    const pingu = getPingu();

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!destroyed) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function clearTimers() {
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      typeTimer = 0;
    }

    function announce(message) {
      ctx.announce(message);
    }

    function setStatus(message) {
      el.status.textContent = message;
    }

    function setPingu(mood) {
      pingu?.setMood(mood);
    }

    function healthValue() {
      return clamp(100 - deaths * HEALTH_PER_DEATH, 0, 100);
    }

    function renderHud() {
      const health = healthValue();
      const shownLevel = Math.min(level, total);

      el.health.value = health;
      el.health.textContent = `${health}%`;
      el.healthText.textContent = `${health}%`;

      el.level.max = total;
      el.level.value = shownLevel;
      el.level.textContent = `${shownLevel} / ${total}`;
      el.levelText.textContent = `${shownLevel} / ${total}`;

      el.deathsText.textContent = String(deaths);
      el.titleMeta.textContent = `Level ${shownLevel} / ${total}`;
    }

    function updatePingu() {
      if (phase !== "play") return;
      if (deaths >= FAIL_DEATHS - 3) setPingu("scared");
      else if (level >= total) setPingu("happy");
      else setPingu("surprised");
    }

    /* ------------------------------------------------------------ intro */

    function typeLine() {
      if (destroyed || phase !== "intro") return;
      const line = introLines[introIndex] ?? "";
      introTyping = true;
      typeIndex = 0;

      if (prefersReducedMotion()) {
        finishTyping();
        return;
      }

      const step = () => {
        if (destroyed || phase !== "intro") return;
        typeIndex += 2;
        el.introLine.textContent = line.slice(0, typeIndex);
        if (typeIndex < line.length) {
          typeTimer = later(step, 16);
        } else {
          introTyping = false;
          typeTimer = 0;
        }
      };
      step();
    }

    function finishTyping() {
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;
      introTyping = false;
      el.introLine.textContent = introLines[introIndex] ?? "";
    }

    function nextIntro() {
      if (destroyed || phase !== "intro") return;
      if (introTyping) {
        finishTyping();
        return;
      }
      if (introIndex < introLines.length - 1) {
        introIndex += 1;
        typeLine();
        return;
      }
      startGame();
    }

    function skipIntro() {
      if (destroyed || phase !== "intro") return;
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;
      introTyping = false;
      introIndex = introLines.length - 1;
      el.introLine.textContent = introLines[introIndex];
      el.introSkip.hidden = true;
      el.introNext.textContent = TEXT.introStart;
      el.introNote.textContent = TEXT.introReady;
      announce(introLines[introIndex]);
      el.introNext.focus();
    }

    /* ------------------------------------------------------------- game */

    function onMessage(event) {
      if (destroyed || !el.iframe || event.source !== el.iframe.contentWindow) return;
      const data = event.data;
      // The museum's page answers instead of the game when covid/ is not deployed.
      if (data?.type === "future:not-found") {
        gameMissing();
        return;
      }
      if (!data || data.type !== "hoot:covid") return;

      if (data.event === "level") {
        level = Number(data.level) || level;
        total = Number(data.total) || total;
        deaths = Number(data.deaths) || deaths;
        renderHud();
        setStatus(TEXT.status.level(Math.min(level, total), total));
        updatePingu();
        return;
      }

      if (data.event === "death") {
        deaths = Number(data.deaths) || deaths;
        renderHud();
        setStatus(TEXT.status.death(deaths));
        announce(TEXT.status.death(deaths));
        updatePingu();
        return;
      }

      if (data.event === "win") {
        deaths = Number.isFinite(Number(data.deaths)) ? Number(data.deaths) : deaths;
        total = Number(data.total) || total;
        level = total;
        renderHud();
        finish(deaths < FAIL_DEATHS);
      }
    }

    function removeFrame() {
      if (!el.iframe) return;
      try {
        el.iframe.src = "about:blank";
      } catch {
        // Already gone.
      }
      el.iframe.remove();
      el.iframe = null;
    }

    function startGame() {
      if (destroyed || phase !== "intro") return;
      phase = "play";
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;
      el.intro.hidden = true;
      el.game.hidden = false;
      renderHud();
      setStatus(TEXT.status.loading);
      setPingu("surprised");
      announce("The game is loading.");

      el.iframe.addEventListener("load", () => {
        if (destroyed || phase !== "play" || !el.iframe) return;
        setStatus(TEXT.status.start);
        el.iframe.focus({ preventScroll: true });
      });

      const gameUrl = `./covid/index.html?embed=1${isDebug() ? "&debug=1" : ""}`;
      // A plain 404 (local servers) is caught here; Cloudflare answers 200 with the museum's
      // page instead, which then posts "future:not-found" (see onMessage).
      fetch(gameUrl, { method: "HEAD" })
        .then((response) => {
          if (!response.ok) gameMissing();
        })
        .catch(() => {});
      el.iframe.src = gameUrl;
      el.iframe.focus({ preventScroll: true });
    }

    /** The game's files are not deployed: say so and let the player move on. */
    function gameMissing() {
      if (destroyed || phase !== "play") return;
      phase = "done";
      removeFrame();
      el.poster.hidden = false;
      el.posterLine.textContent = TEXT.status.missing;
      setStatus(TEXT.status.missing);
      el.restart.hidden = true;
      el.dialogTitle.textContent = TEXT.dialog.missingTitle;
      el.dialogBody.innerHTML = `<p class="pd-dialog__note">${TEXT.dialog.missingBody}</p>`;
      el.dialogActions.innerHTML = `
        <button class="pd-btn pd-btn--primary" type="button" data-action="dialog-skip">${TEXT.dialog.missingAction} ${ctx.next?.label ?? "2022–25"}</button>
      `;
      el.dialogActions.hidden = false;
      setPingu("sad");
      announce(TEXT.dialog.missingBody);
      if (typeof el.dialog.showModal === "function" && !el.dialog.open) {
        el.dialog.showModal();
      } else {
        el.dialog.setAttribute("open", "");
      }
      el.dialogActions.querySelector('[data-action="dialog-skip"]')?.focus();
    }

    function skipMissingGame() {
      if (destroyed) return;
      ctx.complete({
        flags: { pandemicComplete: true, pandemicSkipped: true },
        next: ctx.next?.year ?? "2022-25",
        card: {
          title: "The lockdown",
          body: "Pingu's game was not online, so this memory stays half-remembered. The year still happened.",
          facts: TEXT.dialog.facts,
        },
      });
    }

    /* -------------------------------------------------------------- end */

    function finish(didWin) {
      if (destroyed || phase !== "play") return;
      phase = "done";
      won = didWin;
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;

      removeFrame();
      el.poster.hidden = false;
      el.posterLine.textContent = didWin
        ? `All ${total} levels cleared with ${deaths} infections.`
        : `The run ended after ${deaths} infections.`;
      el.statusbar.textContent = didWin
        ? "Run complete · the city is still empty"
        : "Run ended · the year kept counting";

      el.dialogTitle.textContent = didWin
        ? TEXT.dialog.wonTitle
        : TEXT.dialog.lostTitle;
      el.dialogBody.innerHTML = `
        <p class="pd-dialog__note">${TEXT.dialog.learned}</p>
        <p class="pd-dialog__left">${TEXT.dialog.healthLeft(healthValue())}</p>
      `;
      el.dialogActions.hidden = true;
      setPingu(didWin ? "happy" : "sad");
      announce(didWin ? TEXT.pingu.won : TEXT.pingu.fail);

      if (typeof el.dialog.showModal === "function" && !el.dialog.open) {
        el.dialog.showModal();
      } else {
        el.dialog.setAttribute("open", "");
      }
      el.dialogActions.querySelector('[data-action="dialog-next"]')?.focus();

      later(() => rewriteDialog(didWin), 1100);
    }

    function rewriteDialog(didWin) {
      if (destroyed || endRan) return;
      endRan = true;

      el.dialogBody.innerHTML = `
        <p class="pd-rewrite">
          <del>${TEXT.dialog.youChose(Math.min(level, total), total, deaths)}</del>
          <ins>${TEXT.dialog.itChose}</ins>
        </p>
        <h3 class="pd-dialog__facts-title">${TEXT.dialog.factsLabel}</h3>
        <ol class="pd-facts">
          ${TEXT.dialog.facts
            .map((fact) => `<li><span>${fact.text}</span><cite>${fact.source}</cite></li>`)
            .join("")}
        </ol>
        <div class="pd-dialog__stats">
          <span>Infections <strong>${deaths}</strong></span>
          <span>Health <strong>${healthValue()}%</strong></span>
          <span>${TEXT.dialog.levels(Math.min(level, total), total)}</span>
        </div>
      `;
      el.dialogActions.innerHTML = `
        <button class="pd-btn" type="button" data-action="dialog-remember">${TEXT.dialog.remember}</button>
        <button class="pd-btn pd-btn--primary" type="button" data-action="dialog-move">${TEXT.dialog.moveOn} · ${ctx.next?.label ?? "2022–25"}</button>
      `;
      el.dialogActions.hidden = false;
      el.dialog.querySelector('[data-action="dialog-remember"]')?.focus();
    }

    function completeWith(nextYear) {
      if (destroyed) return;

      const health = healthValue();
      const planet = clamp(
        ctx.state.planet -
          (crashed ? 5 : 0) -
          Math.min(15, Math.floor(deaths / 2)),
        0,
        100,
      );
      const truth = clamp(ctx.state.truth + (won ? 6 : -4), 0, 100);

      ctx.complete({
        state: { health, planet, truth },
        flags: {
          pandemicComplete: true,
          covidDeaths: deaths,
          flattenedCurve: won,
          pandemicWon: won,
          pandemicStartedCrashed: crashed,
        },
        feathers: won && deaths <= 5 ? ["flattened-curve"] : [],
        fail: !won,
        next: nextYear,
        card: {
          title: won ? "You flattened the curve." : "The curve flattened you.",
          body: won
            ? `Pingu reached the last door with ${deaths} infections. The game ended; the year did not.`
            : `The run ended after ${deaths} infections. The game restarted; the year did not.`,
          facts: TEXT.dialog.facts,
        },
      });
    }

    /* ----------------------------------------------------------- events */

    window.addEventListener("message", onMessage);

    el.introNext.addEventListener("click", nextIntro);
    el.introSkip.addEventListener("click", skipIntro);

    el.restart.addEventListener("click", () => {
      if (phase !== "play" || !el.iframe) return;
      el.iframe.contentWindow?.restartLevel?.();
      el.iframe.focus({ preventScroll: true });
      setStatus(TEXT.status.restart);
      announce(TEXT.status.restart);
    });

    el.frame.addEventListener("click", (event) => {
      if (event.target === el.frame) el.iframe?.focus({ preventScroll: true });
    });

    el.dialogActions.addEventListener("click", (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "dialog-next") {
        rewriteDialog(won);
        return;
      }
      if (action === "dialog-remember") completeWith("2006");
      if (action === "dialog-move") completeWith(ctx.next?.year ?? "2023");
      if (action === "dialog-skip") skipMissingGame();
    });

    el.dialog.addEventListener("cancel", (event) => event.preventDefault());

    const onPinguClick = () => {
      if (phase === "play" || phase === "intro") {
        pingu?.say(TEXT.pingu.hint, 5600);
      }
    };
    if (ctx.bus?.on) pinguUnsub = ctx.bus.on("pinguClick", onPinguClick);

    if (isDebug()) {
      el.debug.hidden = false;

      const forceWin = () => {
        if (phase !== "play") return;
        if (el.iframe?.contentWindow?.__covid2020) {
          el.iframe.contentWindow.__covid2020.forceWin();
          return;
        }
        deaths = 0;
        level = total;
        renderHud();
        finish(true);
      };

      const forceFail = () => {
        if (phase !== "play") return;
        deaths = Math.max(deaths, FAIL_DEATHS);
        renderHud();
        finish(false);
      };

      el.debug.querySelector("[data-debug-win]").addEventListener("click", forceWin);
      el.debug.querySelector("[data-debug-fail]").addEventListener("click", forceFail);

      window.__scene2020 = {
        snapshot: () => ({
          phase,
          level: Math.min(level, total),
          total,
          deaths,
          health: healthValue(),
          won,
          frame: Boolean(el.iframe),
          timers: timers.size,
        }),
        forceWin,
        forceFail,
      };
    }

    typeLine();

    teardown = () => {
      destroyed = true;
      phase = "done";
      clearTimers();
      window.removeEventListener("message", onMessage);
      removeFrame();
      pinguUnsub?.();
      pinguUnsub = null;
      if (el.dialog?.open) el.dialog.close();
      if (window.__scene2020) delete window.__scene2020;
      root.replaceChildren();
    };
  },

  onComplete(result) {
    const pingu = getPingu();
    if (!pingu) return;
    if (result.flags?.pandemicSkipped) {
      pingu.setMood("sad");
      pingu.say(TEXT.status.missing, 3800);
      return;
    }
    pingu.setMood(result.fail ? "sad" : "happy");
    pingu.say(result.fail ? TEXT.pingu.fail : TEXT.pingu.won, 3800);
    pingu.pulse?.();
  },

  unmount() {
    teardown();
    teardown = () => {};
  },
};
