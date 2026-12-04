import { getPingu } from "../ui/pingu.js";

/**
 * All player-facing copy for the 2006 memory lives here so it can be edited
 * without touching puzzle logic. Source names are drafts for human review.
 */
const TEXT = {
  windowTitle: "Dial-Up Networking — 2006",
  menu: ["File", "Edit", "View", "Favorites", "Tools", "Help"],
  introKicker: "Memory 01 · Dial-up",
  introTitle: "Connect before the line drops",
  speaker: "Hoot",
  intro: [
    "2006. The family PC wakes with a sound like a robot learning to sing.",
    "The phone line is the only door to the Internet, and someone always wants it back.",
    "Keep the connection alive. Read before you click. The loud windows are lying.",
  ],
  introNext: "Continue",
  introReveal: "Reveal",
  introConnect: "Connect",
  introSkip: "Skip intro",
  introReady: "The modem is waiting. Press Connect when you are ready.",
  puzzleKicker: "Dial-Up Networking",
  puzzleTitle: "Connecting to the Internet...",
  progressLabel: "Connecting to the Internet...",
  stage: {
    idle: "Ready to dial.",
    dialing: "Dialing...",
    verifying: "Verifying username...",
    registering: "Registering on network...",
    connected: "Connected. Welcome to the Internet.",
  },
  status: {
    idle: "56.6 Kbps · Phone line free",
    busy: "56.6 Kbps · Phone line in use",
    paused: "Line paused · Waiting for system dialog",
    connected: "Connected · Welcome to 2006",
    crashed: "Fatal exception · Reboot required",
  },
  virus: {
    label: "Virus level",
    hint: "Three strikes and the PC crashes.",
    text: (value, max) => `${value} / ${max}`,
    aria: (value, max) => `${value} of ${max} virus strikes`,
  },
  queue: {
    label: "Download queue",
    queued: "Queued",
    downloading: "Downloading...",
    done: "Done",
    files: ["hoot-readme.txt", "pingu.gif", "dialup.mp3"],
  },
  volume: {
    label: "Modem volume",
    hint: "Low is kind.",
    value: (value) => `${value}%`,
  },
  notice: {
    trap: (penalty) => `Trap! Progress −${penalty}%. Virus +1.`,
    virusHigh: "Virus level critical. One more crash and the line is gone.",
    blocked: "That ad type will not return.",
    paused: "The line is paused. Press Retry in the blue system dialog.",
    resumed: "Line resumed. Keep the connection alive.",
    closed: "Fake window closed.",
    systemRetry: "System dialog answered. The line is still alive.",
    audioOn: "Modem audio is on. Keep it low.",
  },
  ads: {
    ringtone: {
      type: "ringtone",
      title: "FREE RINGTONES!!!",
      body: "You won a free ringtone!",
      cta: "CLAIM NOW",
      closeLabel: "Close free ringtone ad",
      className: "xp-popup--ringtone",
      canBlock: true,
      blinking: true,
    },
    slowpc: {
      type: "slowpc",
      title: "PC SPEED SCAN",
      body: "Your PC is slow! Click to scan.",
      cta: "SCAN NOW",
      closeLabel: "Close PC speed scan ad",
      className: "xp-popup--slowpc",
      canBlock: true,
      blinking: false,
    },
    cashout: {
      type: "cashout",
      title: "YOU WON $1,000!",
      body: "You won $1,000! Click to cash out.",
      cta: "CASH OUT",
      closeLabel: "Close cash prize ad",
      className: "xp-popup--cashout",
      canBlock: false,
      blinking: true,
    },
  },
  real: {
    title: "Dial-Up Connection",
    body: "Connection timed out. Retry?",
    bodyExpired: "Connection lost. The line is paused until you retry.",
    retry: "Retry",
    announce: "System dialog: Connection timed out. Retry?",
  },
  dontShow: "Don't show this again",
  newLabel: "NEW!",
  popupLayerLabel: "Pop-up windows",
  debug: {
    label: "Debug",
    win: "Force win",
    fail: "Force fail",
  },
  card: {
    kicker: "Memory 01 · 2006",
    title: "The dial-up hum",
    body: "The Internet arrived slowly, loudly, and one phone call at a time.",
    factsLabel: "Three things Hoot remembers about 2006",
    facts: [
      {
        text: "By 2006, more than a billion people were online worldwide.",
        source: "ITU, World Telecommunication/ICT Indicators",
      },
      {
        text: "In the United States, broadband was overtaking dial-up in 2006.",
        source: "Pew Research Center, Home Broadband Adoption 2006",
      },
      {
        text: "Google acquired YouTube in October 2006, about 20 months after YouTube launched.",
        source: "Google press release, October 2006",
      },
    ],
    scoreLabel: "Connection score",
    virusLabel: "Virus margin",
    timeLabel: "Connect time",
    crashesLabel: "Crashes",
    rewardsLabel: "Recovered",
    memoryGain: (value) => `Memory +${value}`,
    trustGain: (value) => `Trust +${value}`,
    truthGain: (value) => `Truth +${value}`,
    continue: "Continue to 2008",
    leaving: "Moving to 2008...",
  },
  crash: {
    kicker: "Windows XP · fatal exception",
    title: "Your PC crashed",
    body: "The pop-ups won this round. Hoot remembers the lesson, even if the PC does not.",
    code: "HOOT_2006_VIRUS_FULL",
    penalty: "Trust −10.",
    penaltyCount: (count) => `Trust −10. Crash ${count}.`,
    reboot: "Reboot (try again)",
  },
  hints: {
    intro: "Read the room, then press Connect. The loud windows are the ones to distrust.",
    crashed: "Close the garish ads. Answer the calm blue system dialog. Reboot when you are ready.",
    paused: "That blue box is real. Press Retry before the line slips away.",
    real: "The calm blue system dialog is real. Answer it.",
    virusHigh: "The virus meter is almost full. Close the bright ads without clicking inside them.",
    ads: "Fake ads are loud. Real system dialogs are quiet and blue. The tiny X is your friend.",
    won: "You kept the line alive. That is how 2006 felt.",
    running: "Keep the line alive. Watch for the tiny close box; some of them run away.",
  },
  toastMs: 3200,
};

const DEMO_SPEED = 2;
const CONNECT_MS = 35000 / DEMO_SPEED;
const TRAP_PENALTY = 15 * DEMO_SPEED;
const VIRUS_MAX = 3;
const REAL_DIALOG_GRACE_MS = 4000 / DEMO_SPEED;
const POPUP_SPAWN_MS = { min: 1500 / DEMO_SPEED, max: 3000 / DEMO_SPEED };
const MAX_FAKE_POPUPS = 5;
const MILESTONES = [25, 50, 75];

let cleanupScene = () => {};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const randomBetween = (min, max) => min + Math.random() * (max - min);
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

function formatTime(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

function createDialupAudio(volume) {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;

  let context;
  try {
    context = new AudioCtor();
  } catch {
    return null;
  }

  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const toneA = context.createOscillator();
  const toneB = context.createOscillator();
  const toneGain = context.createGain();
  toneA.type = "sine";
  toneB.type = "triangle";
  toneA.frequency.value = 425;
  toneB.frequency.value = 1100;
  toneGain.gain.value = 0.22;
  toneA.connect(toneGain);
  toneB.connect(toneGain);
  toneGain.connect(master);

  const buffer = context.createBuffer(
    1,
    Math.max(1, Math.floor(context.sampleRate * 1.5)),
    context.sampleRate,
  );
  const noiseData = buffer.getChannelData(0);
  for (let i = 0; i < noiseData.length; i += 1) {
    noiseData[i] = Math.random() * 2 - 1;
  }

  const noise = context.createBufferSource();
  const noiseFilter = context.createBiquadFilter();
  const noiseGain = context.createGain();
  noise.buffer = buffer;
  noise.loop = true;
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 1700;
  noiseFilter.Q.value = 0.7;
  noiseGain.gain.value = 0.16;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);

  function setVolume(percent) {
    const value = clamp(Number(percent) || 0, 0, 100);
    const target = (value / 100) * 0.12;
    master.gain.setTargetAtTime(target, context.currentTime, 0.05);
  }

  setVolume(volume);
  toneA.start();
  toneB.start();
  noise.start();
  context.resume?.().catch(() => {});

  return {
    context,
    setVolume,
    setStage(stage) {
      const frequencies = {
        dialing: [425, 480],
        verifying: [1200, 2100],
        registering: [900, 1500],
        connected: [600, 900],
      }[stage] ?? [425, 480];

      toneA.frequency.setTargetAtTime(frequencies[0], context.currentTime, 0.15);
      toneB.frequency.setTargetAtTime(frequencies[1], context.currentTime, 0.15);
      noiseFilter.frequency.setTargetAtTime(
        stage === "registering" ? 2400 : 1700,
        context.currentTime,
        0.2,
      );
    },
    stop() {
      try {
        toneA.stop();
      } catch {}
      try {
        toneB.stop();
      } catch {}
      try {
        noise.stop();
      } catch {}
      try {
        master.disconnect();
      } catch {}
      try {
        const closing = context.close();
        closing?.catch?.(() => {});
      } catch {}
    },
  };
}

export default {
  year: "2006",
  era: "2006",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2006");
    root.innerHTML = `
      <div class="xp-window" data-window>
        <div class="xp-titlebar">
          <span class="xp-titlebar__icon" aria-hidden="true">▣</span>
          <span class="xp-titlebar__title">${TEXT.windowTitle}</span>
          <span class="xp-titlebar__controls" aria-hidden="true">
            <span>–</span><span>□</span><span class="xp-titlebar__close">×</span>
          </span>
        </div>

        <div class="xp-menubar" aria-hidden="true">
          ${TEXT.menu.map((item) => `<span>${item}</span>`).join("")}
        </div>

        <div class="xp-window__body" data-window-body tabindex="-1">
          <section class="xp-intro" data-intro aria-labelledby="ch2006-intro-title">
            <p class="xp-kicker">${TEXT.introKicker}</p>
            <h2 id="ch2006-intro-title" class="xp-intro__title">${TEXT.introTitle}</h2>

            <div class="xp-hoot">
              <span class="xp-hoot__speaker">${TEXT.speaker}</span>
              <p class="xp-hoot__line" data-intro-line></p>
            </div>

            <div class="xp-intro__actions">
              <button class="xp-btn xp-btn--primary" type="button" data-action="intro-next">
                ${TEXT.introNext}
              </button>
              <button class="xp-btn" type="button" data-action="intro-skip">
                ${TEXT.introSkip}
              </button>
            </div>
            <p class="xp-note" data-intro-note></p>
          </section>

          <section
            class="xp-puzzle"
            data-puzzle
            tabindex="-1"
            aria-label="${TEXT.puzzleKicker}"
            hidden
          >
            <header class="xp-puzzle__head">
              <div>
                <p class="xp-kicker">${TEXT.puzzleKicker}</p>
                <h2 class="xp-puzzle__title">${TEXT.puzzleTitle}</h2>
              </div>
              <div class="xp-modem-light" aria-hidden="true">
                <span></span><span></span><span></span>
              </div>
            </header>

            <div class="xp-modem">
              <div class="xp-modem__row">
                <span>${TEXT.progressLabel}</span>
                <span class="xp-percent" data-percent>0%</span>
              </div>
              <progress
                class="xp-progress"
                data-progress
                max="100"
                value="0"
                aria-label="${TEXT.progressLabel}"
              >0%</progress>
              <p class="xp-stage" data-stage aria-live="polite">${TEXT.stage.idle}</p>
            </div>

            <div class="xp-panels">
              <section class="xp-panel" aria-labelledby="ch2006-virus-label">
                <div class="xp-panel__head">
                  <span id="ch2006-virus-label">${TEXT.virus.label}</span>
                  <strong data-virus-text>${TEXT.virus.text(0, 3)}</strong>
                </div>
                <meter
                  class="xp-meter"
                  data-virus
                  min="0"
                  max="3"
                  low="1"
                  high="2"
                  optimum="0"
                  value="0"
                  aria-label="${TEXT.virus.label}"
                >${TEXT.virus.text(0, 3)}</meter>
                <p class="xp-panel__hint">${TEXT.virus.hint}</p>
              </section>

              <section class="xp-panel" aria-labelledby="ch2006-queue-label">
                <div class="xp-panel__head">
                  <span id="ch2006-queue-label">${TEXT.queue.label}</span>
                </div>
                <ul class="xp-queue" data-queue>
                  ${TEXT.queue.files
                    .map(
                      (file, index) => `
                    <li data-file="${index}" data-status="queued">
                      <span class="xp-queue__name">${file}</span>
                      <span class="xp-queue__state" data-file-state>${TEXT.queue.queued}</span>
                    </li>
                  `,
                    )
                    .join("")}
                </ul>
              </section>
            </div>

            <div class="xp-controls">
              <label class="xp-volume">
                <span>${TEXT.volume.label}</span>
                <input
                  type="range"
                  data-volume
                  min="0"
                  max="100"
                  step="1"
                  value="18"
                  aria-label="${TEXT.volume.label}"
                >
                <output data-volume-value>18%</output>
              </label>
              <span class="xp-volume__hint">${TEXT.volume.hint}</span>
            </div>

            <p class="xp-notice" data-notice role="status" aria-live="polite"></p>

            <div
              class="xp-popup-layer"
              data-popup-layer
              role="region"
              aria-label="${TEXT.popupLayerLabel}"
            ></div>
          </section>

          <section
            class="xp-card"
            data-card
            tabindex="-1"
            aria-labelledby="ch2006-card-title"
            hidden
          >
            <p class="xp-kicker">${TEXT.card.kicker}</p>
            <h2 id="ch2006-card-title" class="xp-card__title">${TEXT.card.title}</h2>
            <p class="xp-card__body">${TEXT.card.body}</p>

            <h3 class="xp-card__facts-title">${TEXT.card.factsLabel}</h3>
            <ol class="xp-facts">
              ${TEXT.card.facts
                .map(
                  (fact) => `
                <li>
                  <span>${fact.text}</span>
                  <cite>${fact.source}</cite>
                </li>
              `,
                )
                .join("")}
            </ol>

            <div class="xp-card__stats" data-card-stats></div>

            <button class="xp-btn xp-btn--primary" type="button" data-action="card-continue">
              ${TEXT.card.continue}
            </button>
          </section>

          <section
            class="xp-crash"
            data-crash
            role="alertdialog"
            aria-labelledby="ch2006-crash-title"
            aria-describedby="ch2006-crash-body"
            hidden
          >
            <p class="xp-crash__kicker">${TEXT.crash.kicker}</p>
            <h2 id="ch2006-crash-title" class="xp-crash__title">${TEXT.crash.title}</h2>
            <p id="ch2006-crash-body" class="xp-crash__body">${TEXT.crash.body}</p>
            <p class="xp-crash__code">${TEXT.crash.code}</p>
            <p class="xp-crash__penalty" data-crash-penalty>${TEXT.crash.penalty}</p>
            <button class="xp-btn xp-btn--light" type="button" data-action="reboot">
              ${TEXT.crash.reboot}
            </button>
          </section>
        </div>

        <div class="xp-debug" data-debug hidden>
          <span>${TEXT.debug.label}</span>
          <button class="xp-btn xp-btn--debug" type="button" data-debug-win>
            ${TEXT.debug.win}
          </button>
          <button class="xp-btn xp-btn--debug" type="button" data-debug-fail>
            ${TEXT.debug.fail}
          </button>
        </div>

        <div class="xp-statusbar">
          <span data-statusbar>${TEXT.status.idle}</span>
          <span class="xp-statusbar__grip" aria-hidden="true">◢</span>
        </div>
      </div>
    `;

    const el = {
      intro: root.querySelector("[data-intro]"),
      introLine: root.querySelector("[data-intro-line]"),
      introNext: root.querySelector('[data-action="intro-next"]'),
      introSkip: root.querySelector('[data-action="intro-skip"]'),
      introNote: root.querySelector("[data-intro-note]"),
      puzzle: root.querySelector("[data-puzzle]"),
      stage: root.querySelector("[data-stage]"),
      notice: root.querySelector("[data-notice]"),
      progress: root.querySelector("[data-progress]"),
      percent: root.querySelector("[data-percent]"),
      virusMeter: root.querySelector("meter[data-virus]"),
      virusText: root.querySelector("[data-virus-text]"),
      queue: [...root.querySelectorAll("[data-file]")],
      volume: root.querySelector("[data-volume]"),
      volumeValue: root.querySelector("[data-volume-value]"),
      popupLayer: root.querySelector("[data-popup-layer]"),
      card: root.querySelector("[data-card]"),
      cardStats: root.querySelector("[data-card-stats]"),
      cardContinue: root.querySelector('[data-action="card-continue"]'),
      crash: root.querySelector("[data-crash]"),
      crashPenalty: root.querySelector("[data-crash-penalty]"),
      reboot: root.querySelector('[data-action="reboot"]'),
      statusbar: root.querySelector("[data-statusbar]"),
      debug: root.querySelector("[data-debug]"),
      debugWin: root.querySelector("[data-debug-win]"),
      debugFail: root.querySelector("[data-debug-fail]"),
    };

    const debugMode = isDebug();
    const detachables = [];
    const timers = new Set();
    const popups = new Map();
    const blockedAdTypes = new Set();

    let phase = "intro"; // intro | running | crashed | won
    let running = false;
    let paused = false;
    let progress = 0;
    let virus = 0;
    let crashCount = 0;
    let currentStage = "";
    let introIndex = 0;
    let introTyping = false;
    let typeTimer = 0;
    let progressTimer = 0;
    let popupTimer = 0;
    let realTimer = 0;
    let noticeTimer = 0;
    let moodTimer = 0;
    let startedAt = 0;
    let pausedMs = 0;
    let pauseStartedAt = 0;
    let lastTick = 0;
    let nextRealAt = 22;
    let milestoneIndex = 0;
    let realOpen = false;
    let popupSeq = 0;
    let audio = null;
    let pingu = getPingu();
    let pinguUnsub = null;
    let destroyed = false;
    let completed = false;
    let outcome = {
      score: 0,
      elapsedMs: 0,
      memoryGain: 0,
      trustGain: 0,
      truthGain: 0,
    };

    function setTimer(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function setEvery(fn, ms) {
      const id = window.setInterval(fn, ms);
      timers.add(id);
      return id;
    }

    function clearTimer(id) {
      if (!id) return;
      window.clearTimeout(id);
      window.clearInterval(id);
      timers.delete(id);
    }

    function clearAllTimers() {
      for (const id of timers) {
        window.clearTimeout(id);
        window.clearInterval(id);
      }
      timers.clear();
      typeTimer = 0;
      progressTimer = 0;
      popupTimer = 0;
      realTimer = 0;
      noticeTimer = 0;
      moodTimer = 0;
    }

    function addListener(target, type, handler, bucket = detachables) {
      target.addEventListener(type, handler);
      bucket.push(() => target.removeEventListener(type, handler));
    }

    function setPingu(mood) {
      pingu = pingu ?? getPingu();
      pingu?.setMood?.(mood);
    }

    function notice(message) {
      el.notice.textContent = message;
      el.notice.classList.add("is-visible");
      clearTimer(noticeTimer);
      noticeTimer = setTimer(() => {
        noticeTimer = 0;
        el.notice.textContent = "";
        el.notice.classList.remove("is-visible");
      }, TEXT.toastMs);
    }

    function updateVirus() {
      el.virusMeter.value = virus;
      el.virusMeter.setAttribute(
        "aria-valuetext",
        TEXT.virus.aria(virus, VIRUS_MAX),
      );
      el.virusText.textContent = TEXT.virus.text(virus, VIRUS_MAX);
      el.puzzle.dataset.virusLevel = String(virus);
    }

    function stageFor(value) {
      if (value >= 100) return "connected";
      if (value >= 66) return "registering";
      if (value >= 33) return "verifying";
      return "dialing";
    }

    function setStage(stage) {
      if (stage === currentStage) return;
      currentStage = stage;
      el.stage.textContent = TEXT.stage[stage];
      el.stage.dataset.stage = stage;
      audio?.setStage(stage);
    }

    function updateQueue() {
      const thresholds = [30, 65, 90];
      el.queue.forEach((item, index) => {
        const threshold = thresholds[index];
        const state =
          progress >= threshold
            ? "done"
            : progress >= threshold - 18
              ? "downloading"
              : "queued";
        item.dataset.status = state;
        item.querySelector("[data-file-state]").textContent = TEXT.queue[state];
      });
    }

    function updateProgress(forceStage = false) {
      const value = Math.min(100, Math.max(0, progress));
      const rounded = Math.round(value);
      el.progress.value = value;
      el.percent.textContent = `${rounded}%`;
      el.progress.setAttribute(
        "aria-valuetext",
        `${rounded} percent, ${TEXT.stage[stageFor(value)]}`,
      );

      if (forceStage || !currentStage) {
        currentStage = "";
        setStage(stageFor(value));
      } else {
        setStage(stageFor(value));
      }

      updateQueue();
    }

    function updateVolume() {
      const value = Number(el.volume.value);
      el.volumeValue.textContent = TEXT.volume.value(value);
      audio?.setVolume(value);
    }

    function startAudio() {
      if (audio) return;
      audio = createDialupAudio(Number(el.volume.value));
      if (audio) {
        audio.setStage(currentStage || "dialing");
        notice(TEXT.notice.audioOn);
      }
    }

    function stopAudio() {
      if (!audio) return;
      const current = audio;
      audio = null;
      try {
        current.stop();
      } catch {}
    }

    function setStatus(status) {
      el.statusbar.textContent = TEXT.status[status];
    }

    function finishTyping(line) {
      if (!introTyping) return;
      clearTimer(typeTimer);
      typeTimer = 0;
      introTyping = false;
      el.introLine.textContent = line;
      el.introNext.textContent =
        introIndex >= TEXT.intro.length - 1
          ? TEXT.introConnect
          : TEXT.introNext;
      if (introIndex < TEXT.intro.length - 1) {
        el.introNext.textContent = TEXT.introNext;
      } else {
        el.introSkip.hidden = true;
        el.introNote.textContent = TEXT.introReady;
      }
      ctx.announce(line);
    }

    function typeIntroLine() {
      clearTimer(typeTimer);
      const line = TEXT.intro[introIndex] ?? "";
      el.introLine.textContent = "";
      introTyping = true;
      el.introNext.textContent = TEXT.introReveal;
      el.introNote.textContent = "";

      if (prefersReducedMotion()) {
        introTyping = false;
        el.introLine.textContent = line;
        introTyping = true;
        finishTyping(line);
        return;
      }

      let cursor = 0;
      typeTimer = setEvery(() => {
        cursor += 1;
        el.introLine.textContent = line.slice(0, cursor);
        if (cursor >= line.length) {
          finishTyping(line);
        }
      }, 18);
    }

    function advanceIntro() {
      if (destroyed || phase !== "intro") return;
      if (introTyping) {
        finishTyping(TEXT.intro[introIndex]);
        return;
      }
      if (introIndex < TEXT.intro.length - 1) {
        introIndex += 1;
        typeIntroLine();
        return;
      }
      startPuzzle();
    }

    function skipIntro() {
      if (destroyed || phase !== "intro") return;
      clearTimer(typeTimer);
      typeTimer = 0;
      introTyping = false;
      introIndex = TEXT.intro.length - 1;
      el.introLine.textContent = TEXT.intro[introIndex];
      el.introSkip.hidden = true;
      el.introNext.textContent = TEXT.introConnect;
      el.introNote.textContent = TEXT.introReady;
      ctx.announce(TEXT.intro[introIndex]);
      el.introNext.focus();
    }

    function pauseLine() {
      if (paused || !running) return;
      paused = true;
      pauseStartedAt = performance.now();
      clearTimer(popupTimer);
      popupTimer = 0;
      el.puzzle.dataset.paused = "true";
      setStatus("paused");
      notice(TEXT.notice.paused);
      setPingu("scared");
    }

    function resumeLine() {
      if (!paused) return;
      paused = false;
      if (pauseStartedAt) {
        pausedMs += performance.now() - pauseStartedAt;
        pauseStartedAt = 0;
      }
      lastTick = performance.now();
      el.puzzle.dataset.paused = "false";
      setStatus("busy");
      notice(TEXT.notice.resumed);
      if (virus < 2) setPingu("happy");
      schedulePopup();
    }

    function tick() {
      if (!running || phase !== "running") return;
      const now = performance.now();
      if (paused) {
        lastTick = now;
        return;
      }

      const delta = Math.min(now - lastTick, 500);
      lastTick = now;
      progress = Math.min(100, progress + (delta / CONNECT_MS) * 100);
      updateProgress();

      if (progress >= nextRealAt) {
        nextRealAt += 30;
        if (!realOpen) spawnReal();
      }

      while (
        milestoneIndex < MILESTONES.length &&
        progress >= MILESTONES[milestoneIndex]
      ) {
        milestoneIndex += 1;
        if (virus < 2) setPingu("happy");
        pingu?.pulse?.();
      }

      if (progress >= 100) finishWin();
    }

    function positionPopup(popupElement) {
      const layerRect = el.popupLayer.getBoundingClientRect();
      const width = popupElement.offsetWidth;
      const height = popupElement.offsetHeight;
      const maxX = Math.max(8, layerRect.width - width - 8);
      const maxY = Math.max(8, layerRect.height - height - 8);
      const others = [...el.popupLayer.children]
        .filter((child) => child !== popupElement)
        .map((child) => child.getBoundingClientRect());

      let x = 8;
      let y = 8;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        x = randomBetween(8, maxX);
        y = randomBetween(8, maxY);
        const candidate = {
          left: layerRect.left + x,
          right: layerRect.left + x + width,
          top: layerRect.top + y,
          bottom: layerRect.top + y + height,
        };
        const overlaps = others.some(
          (other) =>
            candidate.left < other.right &&
            candidate.right > other.left &&
            candidate.top < other.bottom &&
            candidate.bottom > other.top,
        );
        if (!overlaps) break;
      }

      popupElement.style.left = `${Math.round(x)}px`;
      popupElement.style.top = `${Math.round(y)}px`;
    }

    function moveCloseCorner(popupElement) {
      const corners = ["tr", "tl", "br", "bl"];
      const current = popupElement.dataset.corner || "tr";
      const next = pick(corners.filter((corner) => corner !== current));
      popupElement.dataset.corner = next;
    }

    function removePopup(popup, { focusFallback = true } = {}) {
      if (!popup || !popups.has(popup.id)) return;
      popups.delete(popup.id);
      popup.listeners.forEach((off) => off());
      if (popup.kind === "system") {
        realOpen = false;
        clearTimer(realTimer);
        realTimer = 0;
      }
      const hadFocus = popup.element.contains(document.activeElement);
      popup.element.remove();
      if (focusFallback && hadFocus) el.puzzle.focus({ preventScroll: true });
    }

    function closeAllPopups() {
      for (const popup of [...popups.values()]) {
        removePopup(popup, { focusFallback: false });
      }
      realOpen = false;
      clearTimer(realTimer);
      realTimer = 0;
    }

    function trapPopup(popup) {
      if (!running || phase !== "running") return;
      virus = Math.min(VIRUS_MAX, virus + 1);
      progress = Math.max(0, progress - TRAP_PENALTY);
      updateProgress();
      updateVirus();
      notice(TEXT.notice.trap(TRAP_PENALTY));
      removePopup(popup, { focusFallback: false });
      setPingu("angry");
      if (virus >= 2) {
        clearTimer(moodTimer);
        moodTimer = setTimer(() => {
          moodTimer = 0;
          if (phase === "running") setPingu("scared");
        }, 700);
      }

      if (virus >= VIRUS_MAX) {
        crash();
        return;
      }
      if (virus >= 2) notice(TEXT.notice.virusHigh);
    }

    function makeFakePopup(ad) {
      const id = `ch2006-popup-${++popupSeq}`;
      const titleId = `${id}-title`;
      const bodyId = `${id}-body`;
      const element = document.createElement("div");
      element.className = `xp-popup xp-popup--ad ${ad.className}`;
      element.dataset.kind = "ad";
      element.dataset.type = ad.type;
      element.dataset.corner = "tr";
      element.setAttribute("role", "dialog");
      element.setAttribute("aria-modal", "false");
      element.setAttribute("aria-labelledby", titleId);
      element.setAttribute("aria-describedby", bodyId);
      element.innerHTML = `
        <div class="xp-popup__titlebar xp-popup__titlebar--ad">
          <span id="${titleId}">${ad.title}</span>
          ${ad.blinking ? `<span class="xp-blink">${TEXT.newLabel}</span>` : ""}
          <button
            class="xp-popup__close"
            type="button"
            data-close
            aria-label="${ad.closeLabel}"
          >×</button>
        </div>
        <div class="xp-popup__body">
          <p id="${bodyId}" class="xp-popup__text">${ad.body}</p>
          <button class="xp-btn xp-ad__cta" type="button" data-trap>
            ${ad.cta}
          </button>
          ${
            ad.canBlock
              ? `<label class="xp-popup__dont" data-safe>
                   <input type="checkbox" data-block>
                   <span>${TEXT.dontShow}</span>
                 </label>`
              : ""
          }
        </div>
      `;

      const popup = {
        id,
        kind: "ad",
        element,
        listeners: [],
      };

      element.addEventListener("click", (event) => {
        if (event.target.closest("[data-close]")) return;
        if (event.target.closest("[data-safe]")) return;
        event.preventDefault();
        trapPopup(popup);
      });

      const closeButton = element.querySelector("[data-close]");
      addListener(
        closeButton,
        "click",
        (event) => {
          event.stopPropagation();
          removePopup(popup);
          notice(TEXT.notice.closed);
        },
        popup.listeners,
      );

      const mover = Math.random() < (progress > 65 ? 0.6 : progress > 30 ? 0.38 : 0.12);
      if (mover && !prefersReducedMotion()) {
        element.dataset.mover = "true";
        let lastMove = 0;
        addListener(
          closeButton,
          "mouseenter",
          () => {
            const now = performance.now();
            if (now - lastMove < 450) return;
            lastMove = now;
            moveCloseCorner(element);
          },
          popup.listeners,
        );
      }

      const blockInput = element.querySelector("[data-block]");
      if (blockInput) {
        addListener(
          blockInput,
          "change",
          () => {
            if (blockInput.checked) {
              blockedAdTypes.add(ad.type);
              notice(TEXT.notice.blocked);
            } else {
              blockedAdTypes.delete(ad.type);
            }
          },
          popup.listeners,
        );
      }

      popups.set(id, popup);
      el.popupLayer.append(element);
      positionPopup(element);
      return popup;
    }

    function spawnFake(type = null) {
      if (!running || paused || phase !== "running") return null;
      const fakeCount = [...popups.values()].filter(
        (popup) => popup.kind === "ad",
      ).length;
      if (fakeCount >= MAX_FAKE_POPUPS) return null;

      const available = Object.values(TEXT.ads).filter(
        (ad) => !blockedAdTypes.has(ad.type),
      );
      if (available.length === 0) return null;
      const ad = type && TEXT.ads[type] ? TEXT.ads[type] : pick(available);
      if (blockedAdTypes.has(ad.type)) return null;
      return makeFakePopup(ad);
    }

    function makeRealPopup() {
      const id = `ch2006-popup-${++popupSeq}`;
      const titleId = `${id}-title`;
      const bodyId = `${id}-body`;
      const element = document.createElement("div");
      element.className = "xp-popup xp-popup--system";
      element.dataset.kind = "system";
      element.setAttribute("role", "dialog");
      element.setAttribute("aria-modal", "false");
      element.setAttribute("aria-labelledby", titleId);
      element.setAttribute("aria-describedby", bodyId);
      element.innerHTML = `
        <div class="xp-popup__titlebar xp-popup__titlebar--system">
          <span id="${titleId}">${TEXT.real.title}</span>
          <span class="xp-popup__system-icon" aria-hidden="true">i</span>
        </div>
        <div class="xp-popup__body">
          <p id="${bodyId}" class="xp-popup__text" data-real-body>${TEXT.real.body}</p>
          <div class="xp-popup__actions">
            <button class="xp-btn xp-btn--primary" type="button" data-retry>
              ${TEXT.real.retry}
            </button>
          </div>
        </div>
      `;

      const popup = {
        id,
        kind: "system",
        element,
        listeners: [],
      };

      const retryButton = element.querySelector("[data-retry]");
      addListener(
        retryButton,
        "click",
        (event) => {
          event.stopPropagation();
          if (paused) resumeLine();
          removePopup(popup, { focusFallback: false });
          notice(TEXT.notice.systemRetry);
          setPingu(virus >= 2 ? "scared" : "happy");
        },
        popup.listeners,
      );

      popups.set(id, popup);
      el.popupLayer.append(element);
      positionPopup(element);
      realOpen = true;
      ctx.announce(TEXT.real.announce);
      retryButton.focus({ preventScroll: true });

      realTimer = setTimer(() => {
        realTimer = 0;
        if (!popups.has(id)) return;
        pauseLine();
        const body = element.querySelector("[data-real-body]");
        if (body) body.textContent = TEXT.real.bodyExpired;
        element.dataset.expired = "true";
      }, REAL_DIALOG_GRACE_MS);

      return popup;
    }

    function spawnReal() {
      if (!running || paused || realOpen || phase !== "running") return null;
      return makeRealPopup();
    }

    function schedulePopup(delay = null) {
      clearTimer(popupTimer);
      popupTimer = 0;
      if (!running || paused || phase !== "running") return;

      const wait =
        (delay ?? Math.max(1500, 3000 - progress * 15)) / DEMO_SPEED;
      const clampedWait = Math.max(
        POPUP_SPAWN_MS.min,
        Math.min(POPUP_SPAWN_MS.max, wait),
      );

      popupTimer = setTimer(() => {
        popupTimer = 0;
        if (!running || paused || phase !== "running") return;
        if (!realOpen && Math.random() < 0.24) {
          spawnReal();
        } else {
          spawnFake();
        }
        schedulePopup();
      }, clampedWait);
    }

    function startPuzzle() {
      if (destroyed) return;

      stopPuzzle();
      phase = "running";
      running = true;
      paused = false;
      progress = 0;
      virus = 0;
      currentStage = "";
      nextRealAt = 22;
      milestoneIndex = 0;
      startedAt = performance.now();
      pausedMs = 0;
      pauseStartedAt = 0;
      lastTick = startedAt;
      outcome = {
        score: 0,
        elapsedMs: 0,
        memoryGain: 0,
        trustGain: 0,
        truthGain: 0,
      };

      el.intro.hidden = true;
      el.card.hidden = true;
      el.crash.hidden = true;
      el.puzzle.hidden = false;
      el.puzzle.dataset.paused = "false";
      el.notice.textContent = "";
      el.notice.classList.remove("is-visible");
      el.progress.value = 0;
      updateVirus();
      updateProgress(true);
      updateQueue();
      setStatus("busy");
      setPingu("happy");
      startAudio();
      progressTimer = setEvery(tick, 100);
      schedulePopup(1600);
      el.puzzle.focus({ preventScroll: true });
      ctx.announce(TEXT.stage.dialing);
    }

    function stopPuzzle() {
      running = false;
      clearTimer(progressTimer);
      clearTimer(popupTimer);
      clearTimer(realTimer);
      clearTimer(noticeTimer);
      clearTimer(moodTimer);
      progressTimer = 0;
      popupTimer = 0;
      realTimer = 0;
      noticeTimer = 0;
      moodTimer = 0;
      closeAllPopups();
      stopAudio();
      paused = false;
    }

    function finishWin({ forced = false } = {}) {
      if (phase === "won" || phase === "crashed") return;
      if (!running && !forced) return;

      phase = "won";
      running = false;
      currentStage = "connected";
      el.stage.textContent = TEXT.stage.connected;
      el.stage.dataset.stage = "connected";
      el.progress.value = 100;
      el.percent.textContent = "100%";
      stopPuzzle();

      const elapsedMs = Math.max(0, performance.now() - startedAt - pausedMs);
      const virusMargin = Math.max(0, VIRUS_MAX - virus);
      const seconds = elapsedMs / 1000;
      const targetSeconds = CONNECT_MS / 1000;
      const speed = clamp(
        1 - Math.max(0, seconds - targetSeconds) / (targetSeconds * 0.55),
        0,
        1,
      );
      const score = clamp(
        Math.round(46 + virusMargin * 12 + speed * 18),
        0,
        100,
      );
      const memoryGain = Math.max(1, Math.round(score / 10));
      const trustGain = 5 + virusMargin;
      const truthGain = 3 + Math.min(2, blockedAdTypes.size);

      outcome = {
        score,
        elapsedMs,
        memoryGain,
        trustGain,
        truthGain,
      };

      el.puzzle.hidden = true;
      el.card.hidden = false;
      el.cardStats.innerHTML = `
        <div><span>${TEXT.card.scoreLabel}</span><strong>${score} / 100</strong></div>
        <div><span>${TEXT.card.virusLabel}</span><strong>${virusMargin} / ${VIRUS_MAX}</strong></div>
        <div><span>${TEXT.card.timeLabel}</span><strong>${formatTime(elapsedMs)}</strong></div>
        <div><span>${TEXT.card.crashesLabel}</span><strong>${crashCount}</strong></div>
        <div class="xp-card__rewards">
          <span>${TEXT.card.rewardsLabel}</span>
          <strong>${TEXT.card.memoryGain(memoryGain)} · ${TEXT.card.trustGain(trustGain)} · ${TEXT.card.truthGain(truthGain)}</strong>
        </div>
      `;
      setStatus("connected");
      setPingu("happy");
      pingu?.pulse?.();
      ctx.announce(`${TEXT.card.title}. ${TEXT.card.facts.length} facts remembered.`);
      el.cardContinue.focus({ preventScroll: true });

      if (forced) {
        notice(TEXT.debug.win);
      }
    }

    function completeMemory() {
      if (phase !== "won" || completed) return;
      completed = true;
      el.cardContinue.disabled = true;
      el.cardContinue.textContent = TEXT.card.leaving;

      const current = ctx.state;
      ctx.complete({
        state: {
          trust: clamp(current.trust + outcome.trustGain, 0, 100),
          truth: clamp(current.truth + outcome.truthGain, 0, 100),
          memory: clamp(current.memory + outcome.memoryGain, 0, 100),
        },
        flags: {
          heardDialup: true,
          ch2006Complete: true,
          ch2006Score: outcome.score,
          ch2006Virus: virus,
          ch2006Crashes: crashCount,
          ch2006BlockedAds: [...blockedAdTypes],
          ch2006ElapsedMs: Math.round(outcome.elapsedMs),
        },
        feathers: ["dialup-hum"],
        card: {
          title: TEXT.card.title,
          body: TEXT.card.body,
          facts: TEXT.card.facts,
          score: outcome.score,
        },
      });
    }

    function crash() {
      if (phase === "crashed" || phase === "won") return;
      phase = "crashed";
      running = false;
      stopPuzzle();
      crashCount += 1;

      const current = ctx.state;
      ctx.setState({
        trust: clamp(current.trust - 10, 0, 100),
        flags: { ch2006Crashes: crashCount },
      });

      el.puzzle.hidden = true;
      el.card.hidden = true;
      el.crash.hidden = false;
      el.crashPenalty.textContent = TEXT.crash.penaltyCount(crashCount);
      setStatus("crashed");
      setPingu("sad");
      ctx.announce(`${TEXT.crash.title}. ${TEXT.crash.body}`);
      el.reboot.focus({ preventScroll: true });
    }

    function reboot() {
      if (phase !== "crashed") return;
      el.crash.hidden = true;
      startPuzzle();
    }

    function handlePinguClick() {
      const currentPingu = pingu ?? getPingu();
      if (!currentPingu?.say) return;

      let hint = TEXT.hints.running;
      if (phase === "intro") hint = TEXT.hints.intro;
      else if (phase === "crashed") hint = TEXT.hints.crashed;
      else if (phase === "won") hint = TEXT.hints.won;
      else if (paused) hint = TEXT.hints.paused;
      else if (realOpen) hint = TEXT.hints.real;
      else if (virus >= 2) hint = TEXT.hints.virusHigh;
      else if (popups.size > 0) hint = TEXT.hints.ads;

      currentPingu.say(hint, 5200);
    }

    function forceWin() {
      if (phase === "won" || phase === "crashed") return;
      if (phase === "intro") startPuzzle();
      finishWin({ forced: true });
    }

    function forceFail() {
      if (phase === "crashed" || phase === "won") return;
      if (phase === "intro") startPuzzle();
      crash();
    }

    addListener(el.introNext, "click", advanceIntro);
    addListener(el.introSkip, "click", skipIntro);
    addListener(el.volume, "input", updateVolume);
    addListener(el.cardContinue, "click", completeMemory);
    addListener(el.reboot, "click", reboot);
    addListener(el.debugWin, "click", forceWin);
    addListener(el.debugFail, "click", forceFail);
    pinguUnsub = ctx.bus.on("pinguClick", handlePinguClick);

    if (debugMode) {
      el.debug.hidden = false;
    }

    updateVolume();
    updateVirus();
    updateQueue();
    setPingu("happy");
    typeIntroLine();

    const debugApi = {
      forceWin,
      forceFail,
      spawnFake,
      spawnReal,
      setProgress(value) {
        if (phase === "intro") startPuzzle();
        progress = clamp(Number(value) || 0, 0, 100);
        updateProgress(true);
        if (progress >= 100) finishWin();
      },
      snapshot() {
        return {
          phase,
          running,
          paused,
          progress: Math.round(progress),
          virus,
          popups: popups.size,
          timers: timers.size,
          audio: audio?.context?.state ?? "none",
          blocked: [...blockedAdTypes],
          score: outcome.score,
        };
      },
    };

    if (debugMode) {
      window.__scene2006 = debugApi;
    }

    function teardown() {
      if (destroyed) return;
      destroyed = true;
      clearAllTimers();
      closeAllPopups();
      stopAudio();
      detachables.forEach((off) => off());
      detachables.length = 0;
      pinguUnsub?.();
      pinguUnsub = null;
      if (window.__scene2006 === debugApi) {
        delete window.__scene2006;
      }
      root.classList.remove("scene-2006");
      cleanupScene = () => {};
    }

    cleanupScene = teardown;
  },

  onComplete() {
    const pingu = getPingu();
    pingu?.setMood?.("happy");
    pingu?.pulse?.();
  },

  unmount() {
    cleanupScene();
  },
};
