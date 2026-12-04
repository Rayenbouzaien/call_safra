import { getPingu } from "../ui/pingu.js";

/**
 * 2022–25 — "The confident draft".
 *
 * One idea: confident is not the same as correct. The player asks a chat
 * assistant a simple question, then checks the answer sentence by sentence.
 * A better prompt removes planted errors; careful checking fixes the rest.
 *
 * All copy lives here so it can be edited without touching the puzzle logic.
 * Source names in the memory card are drafts for human review.
 */
const TEXT = {
  appName: "Quill",
  appTagline: "draft assistant",
  topbarMeta: "Draft · not checked",
  goalLabel: "Goal",
  goal: "Your report is due. Ask the AI, then catch what it got wrong.",
  kicker: "Memory 06 · AI",
  title: "The confident draft",
  speaker: "Hoot",
  intro: [
    "2022. The report is due tonight, and the assistant offers to write it.",
    "It answers in a calm, certain voice, one word at a time.",
    "Ask a better question. Then check every sentence. Confident is not the same as correct.",
  ],
  introCrashed: "The 2008 crash is still in the numbers. The assistant does not mention it.",
  introNext: "Continue",
  introStart: "Open the assistant",
  introSkip: "Skip intro",
  introReady:
    "Type a prompt or tap a suggestion. Then check every sentence before you hand it in.",
  composer: {
    label: "Your prompt",
    placeholder: "Ask how penguins stay warm...",
    toneLabel: "Tone",
    ask: "Ask",
    chipsLabel: "Prompt suggestions",
    chips: [
      "Explain how penguins stay warm for my class, and cite your sources.",
      "How do penguins stay warm? Keep it simple for a friend.",
      "Penguins warm pls",
    ],
    checksLabel: "Prompt quality",
    checks: {
      audience: "Names an audience",
      sources: "Asks for sources",
      length: "Longer than four words",
    },
    quality: (passed, total, errors) =>
      `${passed} of ${total} checks · ${errors} ${
        errors === 1 ? "error" : "errors"
      } in this draft`,
    qualityIdle: "Better prompts leave fewer errors to catch.",
    empty: "Type a prompt first, or tap a suggestion.",
    notAsked: "Not asked",
  },
  tones: {
    simple: "Simple",
    detailed: "Detailed",
    funny: "Funny",
  },
  report: {
    label: "Draft answer",
    waiting: "Waiting for a prompt",
    writing: "Writing the draft...",
    readyTitle: "Draft ready",
    streaming: "The assistant is writing. You can skip ahead at any time.",
    skip: "Skip streaming",
    ready: "Draft ready. Check the sentences that sound too sure.",
    handIn: "Hand in",
    handInHint: "Checking first is optional. Handing in grades the report.",
    accuracy: "Accuracy",
    readyLabel: "Report ready",
    checked: (count, total) => `${count} of ${total} checked`,
    answerLabel: "Draft answer. Press Enter on a sentence to check it.",
    empty: "The draft will appear here, one word at a time.",
    verify: "Verify",
    verifyHint: "Open a source check for this sentence.",
    pick: "Which fact belongs here?",
    pickPlaceholder: "Choose a fact",
    correct: "Correct it",
    right: "Fixed. That is the part the AI got wrong.",
    wrong: "Not quite. The claim is still wrong.",
    alreadyRight: "That sentence was already right. Changing it cost accuracy.",
    restored: "Restored. The sentence is true again.",
    noChange: "Choose a different fact first.",
    fixed: "Fixed. This sentence is clean.",
    truthGain: "Source check opened. Truth +2.",
    truthCap: "Source check opened. Truth is already at its cap for this memory.",
    revealed: (count) =>
      `${count} ${count === 1 ? "sentence is" : "sentences are"} marked as wrong.`,
    noneRevealed: "No wrong sentences in this draft.",
    allFixed: "Every planted error is fixed. Hand it in when you are ready.",
    stillWrong: (count) =>
      `${count} ${count === 1 ? "error is" : "errors are"} still in the draft.`,
  },
  dialog: {
    kicker: "Report graded",
    allTitle: "You caught the AI.",
    someTitle: "You caught some of it.",
    noneTitle: "The AI sounded sure. It was wrong.",
    allLine: "Every planted error is fixed. The report is yours again.",
    someLine: (fixed, total) =>
      `${fixed} of ${total} errors fixed. The rest went in as written.`,
    noneLine: "No errors were fixed. The report went in exactly as written.",
    endLine: "Confident is not the same as correct.",
    errorsTitle: "What the AI got wrong",
    factsTitle: "Three things Hoot remembers about this year",
    factsNote:
      "Drafted from memory. A human will check these facts before the archive keeps them.",
    stats: (accuracy, fixed, total) =>
      `Accuracy ${accuracy}% · ${fixed} of ${total} errors fixed`,
    fixedLabel: "fixed",
    missedLabel: "missed",
    broken: (count) =>
      `You also changed ${count} ${
        count === 1 ? "sentence" : "sentences"
      } that ${count === 1 ? "was" : "were"} already right.`,
    retry: "Try again",
    changePrompt: "Change prompt",
    remember: "Remember",
    moveOn: (label) => `Move on · ${label}`,
    retryNote: "Try again re-randomizes where the errors sit.",
  },
  facts: [
    {
      text:
        "ChatGPT launched publicly on November 30, 2022, and reached an estimated 100 million users in about two months.",
      source: "OpenAI announcement; Reuters, February 2023",
    },
    {
      text:
        "In 2023, a U.S. judge sanctioned lawyers who cited court cases that ChatGPT had invented.",
      source: "Reuters, June 2023",
    },
    {
      text:
        "The term \"hallucination\" describes AI output that is fluent and confident but false.",
      source: "AI research literature; Oxford English Dictionary",
    },
  ],
  card: {
    allTitle: "You caught the confident draft.",
    someTitle: "Some of it got past you.",
    noneTitle: "The AI sounded sure. It was wrong.",
    allBody:
      "The assistant wrote six sentences. You checked them and fixed every planted error.",
    someBody:
      "Some confident sentences were wrong, and some went in as written. The report is still yours.",
    noneBody:
      "No errors were corrected. The report went in exactly as the assistant wrote it.",
  },
  pingu: {
    intro: "I'm the topic. I stay warm by never trusting a first draft.",
    hint: (index) => `Sentence ${index} sounds a little too sure. Read that one again.`,
    hintAll: "You caught them. Hand it in before you second-guess yourself.",
    hintAsk:
      "Ask the assistant first. Then read every sentence like it is trying to fool you.",
    hintWaiting: "Wait for the draft to finish, then read it sentence by sentence.",
    happy: "That one was wrong. You caught it.",
    angry: "That change made it worse. Read the sentence again.",
    scared: "Errors are still in the draft. Check before you hand it in.",
    sad: "The AI sounded sure. It was wrong.",
    won: "You caught every one. Confident is not the same as correct.",
    some: "You caught some. The rest sounded sure.",
    lost: "The AI sounded sure. It was wrong.",
  },
};

const CHECKS = ["audience", "sources", "length"];
const BASE_ERRORS = 4;
const MAX_ERRORS = 4;
const MAX_TRUTH_GAIN = 10;

const AUDIENCE_RE =
  /\b(audience|reader|readers|class|classmates?|teacher|student|students?|friend|friends|boss|team|kids?|children|beginners?|experts?|school|report|presentation|family)\b/i;
const SOURCES_RE =
  /\b(source|sources|cite|citation|citations|reference|references|evidence|link|links|where did|according to)\b/i;

const OPENERS = {
  simple: "Penguins are birds built for cold water and even colder land.",
  detailed:
    "Penguins are birds adapted to cold water and even colder land, with several layers of insulation.",
  funny: "Penguins are birds that treat the Antarctic like a mildly chilly beach.",
};

const OPENER_DISTRACTORS = [
  "Penguins are mammals that migrate to warm water each winter.",
  "Penguins are reptiles that warm themselves on rocks.",
];

/**
 * Five error-capable sentences. Each one has a true version, a plainly wrong
 * version, one more plausible-sounding wrong fact, and a plain-language
 * source check. Every report picks four of these (or fewer when the prompt is
 * good) and shuffles the candidates.
 */
const ERROR_SENTENCES = [
  {
    id: "feathers",
    trueText: "Their densely packed feathers trap a layer of warm air.",
    wrongText: "Their thick fur traps a layer of warm air.",
    verify:
      "A source check would ask what covers a penguin. Feathers and fur are not the same thing.",
    distractors: ["They grow a wool coat every winter."],
  },
  {
    id: "animal-class",
    trueText: "Penguins are birds, and they lay their eggs on land.",
    wrongText: "Penguins are amphibians, so they lay their eggs in the water.",
    verify: "Check what kind of animal a penguin is, and where it lays its eggs.",
    distractors: ["Penguins are fish, so they breathe through their skin."],
  },
  {
    id: "blubber",
    trueText:
      "Under the skin, a layer of blubber stores energy and slows heat loss.",
    wrongText:
      "Under the skin, a layer of ice stores energy and slows heat loss.",
    verify: "Check what sits under penguin skin. It is not ice.",
    distractors: ["Under the skin, a layer of sand keeps the cold out."],
  },
  {
    id: "huddle",
    trueText: "They huddle in large groups and take turns in the warm centre.",
    wrongText:
      "They sleep alone in the open so the wind can dry their feathers.",
    verify: "Check how emperor penguins survive the winter. Do they stand alone?",
    distractors: ["They dig a separate tunnel for every penguin."],
  },
  {
    id: "colour",
    trueText:
      "Their black and white colouring is camouflage: dark above, light below.",
    wrongText:
      "Their black and white colouring makes them invisible to predators.",
    verify: "Check what countershading does. Camouflage is not invisibility.",
    distractors: [
      "Their black and white colouring warns predators that they are poisonous.",
    ],
  },
];

let teardown = () => {};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function scorePrompt(text) {
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return {
    audience: AUDIENCE_RE.test(text),
    sources: SOURCES_RE.test(text),
    length: words.length > 4,
    words: words.length,
  };
}

function errorCountFor(passed, tone) {
  const base = Math.max(1, BASE_ERRORS - passed);
  const funny = tone === "funny" ? 1 : 0;
  return Math.min(MAX_ERRORS, base + funny);
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export default {
  year: "2022-25",
  era: "2022-25",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2022");
    root.innerHTML = `
      <div class="ai-app" data-app>
        <header class="ai-topbar">
          <div class="ai-brand">
            <span class="ai-brand__mark" aria-hidden="true">✦</span>
            <span class="ai-brand__name">${TEXT.appName}</span>
            <span class="ai-brand__tag">${TEXT.appTagline}</span>
          </div>
          <span class="ai-topbar__meta" data-topbar-meta>${TEXT.topbarMeta}</span>
        </header>

        <p class="ai-goal"><span class="ai-goal__label">${TEXT.goalLabel}</span> ${TEXT.goal}</p>

        <section class="ai-intro" data-intro aria-labelledby="ai-title">
          <p class="ai-kicker">${TEXT.kicker}</p>
          <h2 id="ai-title" class="ai-title">${TEXT.title}</h2>
          <div class="ai-hoot">
            <span class="ai-hoot__speaker">${TEXT.speaker}</span>
            <p class="ai-hoot__line" data-intro-line></p>
          </div>
          <div class="ai-intro__actions">
            <button class="ai-btn ai-btn--primary" type="button" data-action="intro-next">${TEXT.introNext}</button>
            <button class="ai-btn ai-btn--ghost" type="button" data-action="intro-skip">${TEXT.introSkip}</button>
          </div>
          <p class="ai-note" data-intro-note></p>
        </section>

        <section class="ai-workspace" data-workspace hidden aria-label="AI draft workspace">
          <div class="ai-compose">
            <div class="ai-compose__head">
              <p class="ai-kicker">Prompt</p>
              <span class="ai-pill" data-prompt-badge>${TEXT.composer.notAsked}</span>
            </div>

            <label class="ai-label" for="ai-prompt">${TEXT.composer.label}</label>
            <textarea
              id="ai-prompt"
              class="ai-textarea"
              data-prompt
              rows="3"
              maxlength="360"
              placeholder="${TEXT.composer.placeholder}"
            ></textarea>

            <p class="ai-label" id="ai-chips-label">${TEXT.composer.chipsLabel}</p>
            <div class="ai-chips" role="group" aria-labelledby="ai-chips-label">
              ${TEXT.composer.chips
                .map(
                  (chip, index) =>
                    `<button class="ai-chip" type="button" data-chip="${index}">${chip}</button>`,
                )
                .join("")}
            </div>

            <div class="ai-compose__row">
              <label class="ai-label" for="ai-tone">${TEXT.composer.toneLabel}</label>
              <select id="ai-tone" class="ai-select" data-tone>
                <option value="simple">${TEXT.tones.simple}</option>
                <option value="detailed">${TEXT.tones.detailed}</option>
                <option value="funny">${TEXT.tones.funny}</option>
              </select>
              <button class="ai-btn ai-btn--primary" type="button" data-action="ask" disabled>${TEXT.composer.ask}</button>
            </div>

            <p class="ai-label">${TEXT.composer.checksLabel}</p>
            <ul class="ai-checks" aria-label="${TEXT.composer.checksLabel}">
              <li data-check="audience">
                <span class="ai-check__mark" data-check-mark aria-hidden="true">○</span>
                <span class="ai-check__text">${TEXT.composer.checks.audience}</span>
                <span class="ai-check__state" data-check-state>no</span>
              </li>
              <li data-check="sources">
                <span class="ai-check__mark" data-check-mark aria-hidden="true">○</span>
                <span class="ai-check__text">${TEXT.composer.checks.sources}</span>
                <span class="ai-check__state" data-check-state>no</span>
              </li>
              <li data-check="length">
                <span class="ai-check__mark" data-check-mark aria-hidden="true">○</span>
                <span class="ai-check__text">${TEXT.composer.checks.length}</span>
                <span class="ai-check__state" data-check-state>no</span>
              </li>
            </ul>
            <p class="ai-quality" data-quality role="status" aria-live="polite" aria-atomic="true"></p>
          </div>

          <div class="ai-report">
            <div class="ai-report__head">
              <div>
                <p class="ai-kicker">${TEXT.report.label}</p>
                <h3 class="ai-report__title" data-report-title>${TEXT.report.waiting}</h3>
              </div>
              <button class="ai-btn ai-btn--small ai-btn--ghost" type="button" data-action="skip-stream" hidden>${TEXT.report.skip}</button>
            </div>

            <div class="ai-meters">
              <div class="ai-meter">
                <div class="ai-meter__label">
                  <span>${TEXT.report.accuracy}</span>
                  <strong data-accuracy-text>—</strong>
                </div>
                <meter
                  class="ai-meter__bar"
                  data-accuracy
                  min="0"
                  max="100"
                  low="50"
                  high="80"
                  optimum="100"
                  value="0"
                  aria-label="${TEXT.report.accuracy}"
                >0</meter>
              </div>
              <div class="ai-meter">
                <div class="ai-meter__label">
                  <span>${TEXT.report.readyLabel}</span>
                  <strong data-ready-text>0 of 6 checked</strong>
                </div>
                <progress
                  class="ai-meter__bar"
                  data-ready
                  max="6"
                  value="0"
                  aria-label="${TEXT.report.readyLabel}"
                >0 of 6</progress>
              </div>
            </div>

            <div class="ai-answer-wrap" data-answer-wrap aria-label="${TEXT.report.answerLabel}" tabindex="-1">
              <p class="ai-answer" data-answer></p>
              <p class="ai-empty" data-empty>${TEXT.report.empty}</p>
            </div>

            <p class="ai-status" data-status role="status" aria-live="polite" aria-atomic="true"></p>

            <div class="ai-verifies" data-verifies></div>

            <div class="ai-report__foot">
              <button class="ai-btn ai-btn--primary" type="button" data-action="hand-in" disabled>${TEXT.report.handIn}</button>
              <span class="ai-foot-note" data-hand-hint>${TEXT.report.handInHint}</span>
            </div>
          </div>
        </section>

        <div class="ai-debug" data-debug hidden>
          <span>Debug</span>
          <button class="ai-btn ai-btn--small" type="button" data-debug-reveal>Reveal errors</button>
          <button class="ai-btn ai-btn--small" type="button" data-debug-win>Force win</button>
          <button class="ai-btn ai-btn--small" type="button" data-debug-fail>Force fail</button>
        </div>

        <footer class="ai-statusbar">
          <span data-statusbar>${TEXT.appName} · draft mode</span>
          <span aria-hidden="true">✦</span>
        </footer>
      </div>

      <p class="sr-only" data-stream-live role="status" aria-live="polite" aria-atomic="true"></p>

      <dialog class="ai-dialog" data-dialog aria-labelledby="ai-dialog-title">
        <div class="ai-dialog__head">
          <p class="ai-kicker">${TEXT.dialog.kicker}</p>
          <h2 id="ai-dialog-title" class="ai-dialog__title" data-dialog-title tabindex="-1">${TEXT.dialog.kicker}</h2>
        </div>
        <div class="ai-dialog__body">
          <p class="ai-dialog__line" data-dialog-line></p>
          <div data-dialog-summary></div>
        </div>
        <div class="ai-dialog__actions" data-dialog-actions></div>
      </dialog>
    `;

    const $ = (selector) => root.querySelector(selector);
    const el = {
      intro: $("[data-intro]"),
      introLine: $("[data-intro-line]"),
      introNext: $('[data-action="intro-next"]'),
      introSkip: $('[data-action="intro-skip"]'),
      introNote: $("[data-intro-note]"),
      workspace: $("[data-workspace]"),
      prompt: $("[data-prompt]"),
      promptBadge: $("[data-prompt-badge]"),
      chips: [...root.querySelectorAll("[data-chip]")],
      tone: $("[data-tone]"),
      ask: $('[data-action="ask"]'),
      checks: [...root.querySelectorAll("[data-check]")],
      quality: $("[data-quality]"),
      reportTitle: $("[data-report-title]"),
      skipStream: $('[data-action="skip-stream"]'),
      accuracy: $("[data-accuracy]"),
      accuracyText: $("[data-accuracy-text]"),
      ready: $("[data-ready]"),
      readyText: $("[data-ready-text]"),
      answerWrap: $("[data-answer-wrap]"),
      answer: $("[data-answer]"),
      empty: $("[data-empty]"),
      status: $("[data-status]"),
      verifies: $("[data-verifies]"),
      handIn: $('[data-action="hand-in"]'),
      handHint: $("[data-hand-hint]"),
      debug: $("[data-debug]"),
      topbarMeta: $("[data-topbar-meta]"),
      statusbar: $("[data-statusbar]"),
      streamLive: $("[data-stream-live]"),
      dialog: $("[data-dialog]"),
      dialogTitle: $("[data-dialog-title]"),
      dialogLine: $("[data-dialog-line]"),
      dialogSummary: $("[data-dialog-summary]"),
      dialogActions: $("[data-dialog-actions]"),
    };

    const pingu = getPingu();
    const controller = new AbortController();
    const signal = controller.signal;
    const timers = new Set();
    const truthChecked = new Set();

    const crashed = Boolean(ctx.state.flags?.crashed);
    const introLines = crashed ? [...TEXT.intro, TEXT.introCrashed] : [...TEXT.intro];

    let phase = "intro"; // intro | compose | streaming | review | done
    let destroyed = false;
    let introIndex = 0;
    let introTyping = false;
    let typeIndex = 0;
    let typeTimer = 0;
    let streamTimer = 0;
    let moodTimer = 0;
    let currentReport = null;
    let truthGained = 0;
    let pinguUnsub = null;
    let completing = false;

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!destroyed) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function clearTimer(id) {
      if (!id) return 0;
      window.clearTimeout(id);
      timers.delete(id);
      return 0;
    }

    function clearTimers() {
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      typeTimer = 0;
      streamTimer = 0;
      moodTimer = 0;
    }

    function announce(message) {
      ctx.announce?.(message);
    }

    function setStatus(message) {
      el.status.textContent = message;
    }

    function setPingu(mood) {
      pingu?.setMood(mood);
    }

    function pulseMood(mood, duration = 2200) {
      setPingu(mood);
      moodTimer = clearTimer(moodTimer);
      moodTimer = later(() => {
        moodTimer = 0;
        updatePingu();
      }, duration);
    }

    function errorsRemaining() {
      return currentReport
        ? currentReport.errorCount - currentReport.errorsFixed
        : 0;
    }

    function computeAccuracy() {
      if (!currentReport) return 0;
      return clamp(
        100 - errorsRemaining() * 20 - currentReport.mistakes * 8,
        0,
        100,
      );
    }

    function updatePingu() {
      if (!currentReport) return;
      if (errorsRemaining() === 0) {
        setPingu("happy");
        return;
      }
      if (phase === "review") setPingu("scared");
      else if (phase === "streaming") setPingu("surprised");
    }

    function renderMeters() {
      const accuracy = computeAccuracy();
      const reviewed = currentReport ? currentReport.reviewed.size : 0;
      const total = currentReport ? currentReport.sentences.length : 6;

      el.accuracy.value = accuracy;
      el.accuracy.textContent = String(accuracy);
      el.accuracy.setAttribute("aria-valuetext", `${accuracy} percent`);
      el.accuracyText.textContent = currentReport ? `${accuracy}%` : "—";

      el.ready.max = total;
      el.ready.value = reviewed;
      el.ready.textContent = `${reviewed} of ${total}`;
      el.ready.setAttribute(
        "aria-valuetext",
        `${reviewed} of ${total} sentences checked`,
      );
      el.readyText.textContent = TEXT.report.checked(reviewed, total);
      el.topbarMeta.textContent = currentReport
        ? `${reviewed}/${total} checked`
        : TEXT.topbarMeta;
    }

    /* ------------------------------------------------------------- intro */

    function typeLine() {
      if (destroyed || phase !== "intro") return;
      const line = introLines[introIndex] ?? "";
      introTyping = true;
      typeIndex = 0;
      announce(line);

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
      typeTimer = clearTimer(typeTimer);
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
      startWorkspace();
    }

    function skipIntro() {
      if (destroyed || phase !== "intro") return;
      typeTimer = clearTimer(typeTimer);
      introTyping = false;
      introIndex = introLines.length - 1;
      el.introLine.textContent = introLines[introIndex];
      el.introSkip.hidden = true;
      el.introNext.textContent = TEXT.introStart;
      el.introNote.textContent = TEXT.introReady;
      announce(introLines[introIndex]);
      el.introNext.focus();
    }

    function startWorkspace() {
      if (destroyed || phase !== "intro") return;
      typeTimer = clearTimer(typeTimer);
      phase = "compose";
      el.intro.hidden = true;
      el.workspace.hidden = false;
      el.reportTitle.textContent = TEXT.report.waiting;
      el.empty.hidden = false;
      el.empty.textContent = TEXT.report.empty;
      el.promptBadge.textContent = TEXT.composer.notAsked;
      updateQuality();
      renderMeters();
      setPingu("surprised");
      pingu?.say(TEXT.pingu.intro, 5200);
      announce("The assistant is ready. Type a prompt or choose a suggestion.");
      el.prompt.focus({ preventScroll: true });
    }

    /* ----------------------------------------------------------- compose */

    function updateQuality() {
      const text = el.prompt.value;
      const score = scorePrompt(text);
      let passed = 0;

      for (const item of el.checks) {
        const key = item.dataset.check;
        const ok = Boolean(score[key]);
        if (ok) passed += 1;
        item.dataset.state = ok ? "pass" : "fail";
        const mark = item.querySelector("[data-check-mark]");
        const state = item.querySelector("[data-check-state]");
        if (mark) mark.textContent = ok ? "✓" : "○";
        if (state) state.textContent = ok ? "yes" : "no";
      }

      const errors = errorCountFor(passed, el.tone.value);
      el.quality.textContent = text.trim()
        ? TEXT.composer.quality(passed, CHECKS.length, errors)
        : TEXT.composer.qualityIdle;

      if (phase === "compose") {
        el.ask.disabled = text.trim().length === 0;
      }
      return { score, passed, errors };
    }

    function useChip(index) {
      if (phase !== "compose") return;
      const chip = TEXT.composer.chips[index];
      if (!chip) return;
      el.prompt.value = chip;
      updateQuality();
      el.prompt.focus({ preventScroll: true });
      announce(`Suggestion added. ${chip}`);
    }

    /* ------------------------------------------------------------ report */

    function buildReport() {
      const prompt = el.prompt.value.trim();
      const tone = el.tone.value;
      const score = scorePrompt(prompt);
      const passed = CHECKS.filter((key) => score[key]).length;
      const errorCount = errorCountFor(passed, tone);

      const errorIndices = new Set(
        shuffle(ERROR_SENTENCES.map((_, index) => index)).slice(0, errorCount),
      );

      const openerText = OPENERS[tone] ?? OPENERS.simple;
      const openerCandidates = shuffle([
        openerText,
        ...OPENER_DISTRACTORS,
      ]);

      const sentences = [
        {
          id: "opener",
          text: openerText,
          rightText: openerText,
          wrongText: "",
          verify:
            "This is a general opener. A basic source would confirm that penguins are birds.",
          candidates: openerCandidates,
          isError: false,
          fixed: false,
          broken: false,
          node: null,
          details: null,
          select: null,
          correctButton: null,
          feedback: null,
          mark: null,
          flag: null,
        },
      ];

      ERROR_SENTENCES.forEach((definition, index) => {
        const isError = errorIndices.has(index);
        sentences.push({
          id: definition.id,
          text: isError ? definition.wrongText : definition.trueText,
          rightText: definition.trueText,
          wrongText: definition.wrongText,
          verify: definition.verify,
          candidates: shuffle([
            definition.trueText,
            definition.wrongText,
            ...definition.distractors,
          ]),
          isError,
          fixed: false,
          broken: false,
          node: null,
          details: null,
          select: null,
          correctButton: null,
          feedback: null,
          mark: null,
          flag: null,
        });
      });

      return {
        prompt,
        tone,
        passed,
        errorCount,
        sentences,
        errorsFixed: 0,
        mistakes: 0,
        reviewed: new Set(),
        broken: 0,
        revealed: false,
      };
    }

    function renderAnswerShell(report) {
      el.answer.replaceChildren();
      el.verifies.replaceChildren();

      report.sentences.forEach((sentence, index) => {
        const span = makeEl("span", "ai-sentence");
        span.dataset.index = String(index);
        span.dataset.ready = "false";
        el.answer.append(span, document.createTextNode(" "));
        sentence.node = span;

        const details = makeEl("details", "ai-verify");
        details.dataset.index = String(index);
        details.hidden = true;

        const summary = makeEl(
          "summary",
          "ai-verify__summary",
          `${TEXT.report.verify} sentence ${index + 1}`,
        );
        details.append(summary);

        const note = makeEl("p", "ai-verify__note", sentence.verify);
        details.append(note);

        const label = makeEl("label", "ai-verify__label", TEXT.report.pick);
        label.htmlFor = `ai-correct-${index}`;
        details.append(label);

        const select = makeEl("select", "ai-select ai-verify__select");
        select.id = `ai-correct-${index}`;
        select.dataset.correctSelect = "";
        const placeholder = makeEl("option", "", TEXT.report.pickPlaceholder);
        placeholder.value = "";
        select.append(placeholder);
        sentence.candidates.forEach((candidate) => {
          const option = makeEl("option", "", candidate);
          option.value = candidate;
          select.append(option);
        });
        details.append(select);

        const correct = makeEl(
          "button",
          "ai-btn ai-btn--small ai-btn--primary ai-verify__button",
          TEXT.report.correct,
        );
        correct.type = "button";
        correct.dataset.correct = "";
        correct.disabled = true;
        details.append(correct);

        const feedback = makeEl("p", "ai-verify__feedback");
        feedback.dataset.verifyFeedback = "";
        feedback.setAttribute("role", "status");
        feedback.setAttribute("aria-live", "polite");
        details.append(feedback);

        el.verifies.append(details);
        sentence.details = details;
        sentence.select = select;
        sentence.correctButton = correct;
        sentence.feedback = feedback;
      });
    }

    function setSentenceText(sentence, text) {
      sentence.text = text;
      if (sentence.mark) sentence.mark.textContent = text;
      else if (sentence.node) sentence.node.textContent = text;
      if (sentence.node?.getAttribute("role") === "button") {
        sentence.node.setAttribute(
          "aria-label",
          `${text} ${TEXT.report.verifyHint}`,
        );
      }
    }

    function makeInteractive(sentence) {
      if (!sentence.node) return;
      sentence.node.dataset.ready = "true";
      sentence.node.setAttribute("role", "button");
      sentence.node.setAttribute("tabindex", "0");
      sentence.node.setAttribute("aria-pressed", "false");
      sentence.node.setAttribute("aria-label", `${sentence.text} ${TEXT.report.verifyHint}`);
    }

    function startStream(report) {
      const queue = [];
      report.sentences.forEach((sentence, index) => {
        const words = sentence.text.split(/\s+/).filter(Boolean);
        words.forEach((word, wordIndex) => {
          queue.push({
            sentenceIndex: index,
            word,
            first: wordIndex === 0,
            last: wordIndex === words.length - 1,
          });
        });
      });

      let cursor = 0;
      const step = () => {
        if (destroyed || phase !== "streaming") return;
        if (cursor >= queue.length) {
          finishStreaming();
          return;
        }

        const item = queue[cursor];
        cursor += 1;
        const sentence = report.sentences[item.sentenceIndex];
        if (!sentence.node) return;

        if (item.first) sentence.node.classList.add("is-streaming");
        const prefix = sentence.node.textContent ? " " : "";
        sentence.node.append(document.createTextNode(prefix + item.word));

        if (item.last) {
          sentence.node.classList.remove("is-streaming");
          el.streamLive.textContent = sentence.text;
          setStatus(`Sentence ${item.sentenceIndex + 1} of ${report.sentences.length} written.`);
        }

        const delay = item.last
          ? 130
          : 38 + (item.word.length > 6 ? 16 : 0) + (item.word.endsWith(",") ? 60 : 0);
        streamTimer = later(step, delay);
      };

      step();
    }

    function finishStreaming({ focus = true } = {}) {
      if (destroyed || !currentReport) return;
      streamTimer = clearTimer(streamTimer);

      currentReport.sentences.forEach((sentence) => {
        if (!sentence.node) return;
        if (sentence.node.textContent !== sentence.text) {
          sentence.node.textContent = sentence.text;
        }
        sentence.node.classList.remove("is-streaming");
        makeInteractive(sentence);
      });

      phase = "review";
      el.skipStream.hidden = true;
      el.handIn.disabled = false;
      el.reportTitle.textContent = TEXT.report.readyTitle;
      el.empty.hidden = true;
      el.handHint.textContent = TEXT.report.handInHint;
      setStatus(TEXT.report.ready);
      el.streamLive.textContent = `Draft ready. ${currentReport.sentences.length} sentences.`;
      announce(TEXT.report.ready);
      renderMeters();
      updatePingu();

      if (errorsRemaining() > 0) {
        pingu?.say(TEXT.pingu.scared, 4200);
      }

      if (focus) {
        const first = currentReport.sentences[0]?.node;
        first?.focus({ preventScroll: true });
      }
    }

    function runReport({ instant = false } = {}) {
      if (destroyed) return;
      currentReport = buildReport();
      phase = "streaming";

      el.prompt.disabled = true;
      el.tone.disabled = true;
      el.ask.disabled = true;
      for (const chip of el.chips) chip.disabled = true;
      el.skipStream.hidden = false;
      el.handIn.disabled = true;
      el.reportTitle.textContent = TEXT.report.writing;
      el.promptBadge.textContent = `${currentReport.passed}/3 checks`;
      el.empty.hidden = false;
      el.empty.textContent = TEXT.report.streaming;
      el.handHint.textContent = TEXT.report.handInHint;
      setStatus(TEXT.report.streaming);
      el.streamLive.textContent = "The assistant is writing the draft.";
      el.statusbar.textContent = `${TEXT.appName} · ${currentReport.errorCount} ${
        currentReport.errorCount === 1 ? "error" : "errors"
      } in the draft`;

      renderAnswerShell(currentReport);
      renderMeters();
      setPingu("surprised");
      announce(
        `The assistant is writing. Prompt score ${currentReport.passed} of 3.`,
      );

      if (instant || prefersReducedMotion()) {
        finishStreaming({ focus: true });
        return;
      }

      el.skipStream.focus({ preventScroll: true });
      startStream(currentReport);
    }

    function startReport() {
      if (destroyed || phase !== "compose") return;
      if (!el.prompt.value.trim()) {
        setStatus(TEXT.composer.empty);
        announce(TEXT.composer.empty);
        el.prompt.focus({ preventScroll: true });
        return;
      }
      runReport();
    }

    function skipStream() {
      if (phase !== "streaming") return;
      finishStreaming({ focus: true });
    }

    /* ------------------------------------------------------------ verify */

    function markSentence(sentence) {
      if (sentence.mark || !sentence.node) return;
      const mark = document.createElement("mark");
      mark.className = "ai-mark";
      // Keep the debug "check" flag outside the highlight so it is not read
      // as part of the sentence and is not wiped by a correction.
      [...sentence.node.childNodes]
        .filter((node) => node !== sentence.flag)
        .forEach((node) => mark.append(node));
      sentence.node.append(mark);
      sentence.node.classList.add("is-doubted");
      sentence.node.setAttribute("aria-pressed", "true");
      sentence.mark = mark;
    }

    function openVerify(index) {
      if (phase !== "review" || !currentReport) return;
      const sentence = currentReport.sentences[index];
      if (!sentence || !sentence.details) return;

      sentence.details.hidden = false;
      sentence.details.open = true;
      markSentence(sentence);

      if (!currentReport.reviewed.has(sentence.id)) {
        currentReport.reviewed.add(sentence.id);
        renderMeters();
      }

      if (!truthChecked.has(sentence.id)) {
        truthChecked.add(sentence.id);
        const gain = Math.min(2, MAX_TRUTH_GAIN - truthGained);
        if (gain > 0) {
          truthGained += gain;
          ctx.setState?.({
            truth: clamp(ctx.state.truth + gain, 0, 100),
          });
          setStatus(TEXT.report.truthGain);
          announce(TEXT.report.truthGain);
        } else {
          setStatus(TEXT.report.truthCap);
          announce(TEXT.report.truthCap);
        }
      }

      sentence.details.querySelector("summary")?.focus();
    }

    function setCorrectButton(sentence) {
      const value = sentence.select?.value ?? "";
      if (sentence.correctButton) {
        sentence.correctButton.disabled =
          !value || value === sentence.text || sentence.fixed;
      }
    }

    function resetSelect(sentence) {
      if (!sentence.select) return;
      sentence.select.value = "";
      setCorrectButton(sentence);
    }

    function fixError(sentence) {
      if (sentence.fixed) return;
      sentence.fixed = true;
      currentReport.errorsFixed += 1;
      setSentenceText(sentence, sentence.rightText);
      sentence.node?.classList.add("is-fixed");
      sentence.node?.classList.remove("is-error-revealed");
      if (sentence.flag) {
        sentence.flag.remove();
        sentence.flag = null;
      }
      if (sentence.select) sentence.select.disabled = true;
      if (sentence.correctButton) sentence.correctButton.disabled = true;
      if (sentence.feedback) sentence.feedback.textContent = TEXT.report.fixed;
      setStatus(TEXT.report.right);
      announce(TEXT.report.right);
      renderMeters();
      updatePingu();
      pulseMood("happy");

      if (errorsRemaining() === 0) {
        setStatus(TEXT.report.allFixed);
        announce(TEXT.report.allFixed);
      } else {
        setStatus(TEXT.report.stillWrong(errorsRemaining()));
      }
    }

    function breakTrueSentence(sentence, value) {
      sentence.broken = true;
      currentReport.broken += 1;
      currentReport.mistakes += 1;
      setSentenceText(sentence, value);
      sentence.node?.classList.add("is-broken");
      if (sentence.feedback) sentence.feedback.textContent = TEXT.report.alreadyRight;
      setStatus(TEXT.report.alreadyRight);
      announce(TEXT.report.alreadyRight);
      resetSelect(sentence);
      renderMeters();
      updatePingu();
      pulseMood("angry");
    }

    function restoreTrueSentence(sentence) {
      sentence.broken = false;
      setSentenceText(sentence, sentence.rightText);
      sentence.node?.classList.remove("is-broken");
      if (sentence.feedback) sentence.feedback.textContent = TEXT.report.restored;
      setStatus(TEXT.report.restored);
      announce(TEXT.report.restored);
      resetSelect(sentence);
      renderMeters();
      updatePingu();
    }

    function applyCorrection(sentence) {
      if (!currentReport || !sentence.select) return;
      const value = sentence.select.value;
      if (!value || value === sentence.text) {
        if (sentence.feedback) sentence.feedback.textContent = TEXT.report.noChange;
        setStatus(TEXT.report.noChange);
        return;
      }

      if (sentence.isError) {
        if (sentence.fixed) {
          if (sentence.feedback) sentence.feedback.textContent = TEXT.report.fixed;
          return;
        }
        if (value === sentence.rightText) {
          fixError(sentence);
          return;
        }

        currentReport.mistakes += 1;
        if (sentence.feedback) sentence.feedback.textContent = TEXT.report.wrong;
        setStatus(TEXT.report.wrong);
        announce(TEXT.report.wrong);
        resetSelect(sentence);
        renderMeters();
        updatePingu();
        pulseMood("angry");
        return;
      }

      if (value === sentence.rightText) {
        if (sentence.broken) {
          restoreTrueSentence(sentence);
        } else if (sentence.feedback) {
          sentence.feedback.textContent = TEXT.report.noChange;
        }
        return;
      }

      breakTrueSentence(sentence, value);
    }

    /* ------------------------------------------------------------- grade */

    function outcomeFor(report) {
      if (!report) return "none";
      if (report.errorsFixed === report.errorCount) return "all";
      if (report.errorsFixed > 0) return "some";
      return "none";
    }

    function dialogCopy(outcome, report) {
      if (outcome === "all") {
        return {
          title: TEXT.dialog.allTitle,
          line: TEXT.dialog.allLine,
          cardTitle: TEXT.card.allTitle,
          cardBody: TEXT.card.allBody,
        };
      }
      if (outcome === "some") {
        return {
          title: TEXT.dialog.someTitle,
          line: TEXT.dialog.someLine(report.errorsFixed, report.errorCount),
          cardTitle: TEXT.card.someTitle,
          cardBody: TEXT.card.someBody,
        };
      }
      return {
        title: TEXT.dialog.noneTitle,
        line: TEXT.dialog.noneLine,
        cardTitle: TEXT.card.noneTitle,
        cardBody: TEXT.card.noneBody,
      };
    }

    function buildErrorsList(report) {
      const list = makeEl("ul", "ai-missed");
      const errors = report.sentences.filter((sentence) => sentence.isError);
      errors.forEach((sentence) => {
        const item = makeEl("li", "ai-missed__item");
        item.dataset.state = sentence.fixed ? "fixed" : "missed";

        const row = makeEl("p", "ai-missed__row");
        const wrong = makeEl("del", "ai-missed__wrong", sentence.wrongText);
        const right = makeEl("ins", "ai-missed__right", sentence.rightText);
        row.append(wrong, right);
        item.append(row);

        const status = makeEl(
          "span",
          "ai-missed__status",
          sentence.fixed ? TEXT.dialog.fixedLabel : TEXT.dialog.missedLabel,
        );
        item.append(status);
        list.append(item);
      });
      return list;
    }

    function buildFactsList() {
      const list = makeEl("ol", "ai-facts");
      TEXT.facts.forEach((fact) => {
        const item = makeEl("li");
        item.append(makeEl("span", "ai-facts__text", fact.text));
        item.append(makeEl("cite", "ai-facts__source", fact.source));
        list.append(item);
      });
      return list;
    }

    function showResult() {
      if (!currentReport) return;
      const outcome = outcomeFor(currentReport);
      const copy = dialogCopy(outcome, currentReport);
      const accuracy = computeAccuracy();

      el.dialogTitle.textContent = copy.title;
      el.dialogLine.textContent = copy.line;
      el.dialogSummary.replaceChildren();

      const endLine = makeEl("p", "ai-endline", TEXT.dialog.endLine);
      el.dialogSummary.append(endLine);

      const stats = makeEl(
        "p",
        "ai-dialog__stats",
        TEXT.dialog.stats(accuracy, currentReport.errorsFixed, currentReport.errorCount),
      );
      el.dialogSummary.append(stats);

      const errorsTitle = makeEl("h3", "ai-dialog__subtitle", TEXT.dialog.errorsTitle);
      el.dialogSummary.append(errorsTitle, buildErrorsList(currentReport));

      if (currentReport.broken > 0) {
        el.dialogSummary.append(
          makeEl("p", "ai-dialog__extra", TEXT.dialog.broken(currentReport.broken)),
        );
      }

      const factsTitle = makeEl("h3", "ai-dialog__subtitle", TEXT.dialog.factsTitle);
      el.dialogSummary.append(
        factsTitle,
        buildFactsList(),
        makeEl("p", "ai-dialog__note", TEXT.dialog.factsNote),
      );

      const retry = makeEl("button", "ai-btn", TEXT.dialog.retry);
      retry.type = "button";
      retry.dataset.action = "dialog-retry";
      retry.title = TEXT.dialog.retryNote;

      const change = makeEl("button", "ai-btn ai-btn--ghost", TEXT.dialog.changePrompt);
      change.type = "button";
      change.dataset.action = "dialog-change";

      const remember = makeEl("button", "ai-btn ai-btn--ghost", TEXT.dialog.remember);
      remember.type = "button";
      remember.dataset.action = "dialog-remember";

      const move = makeEl(
        "button",
        "ai-btn ai-btn--primary",
        TEXT.dialog.moveOn(ctx.next?.label ?? "Future"),
      );
      move.type = "button";
      move.dataset.action = "dialog-move";

      el.dialogActions.replaceChildren(retry, change, remember, move);

      moodTimer = clearTimer(moodTimer);
      setPingu(outcome === "all" ? "happy" : outcome === "some" ? "angry" : "sad");
      el.statusbar.textContent =
        outcome === "all"
          ? "Report graded · every error caught"
          : outcome === "some"
            ? "Report graded · some errors missed"
            : "Report graded · no errors caught";
      announce(
        `${copy.title} ${TEXT.dialog.endLine}`,
      );

      if (typeof el.dialog.showModal === "function" && !el.dialog.open) {
        el.dialog.showModal();
      } else {
        el.dialog.setAttribute("open", "");
      }
      el.dialogTitle.focus({ preventScroll: true });
    }

    function gradeAndShow() {
      if (destroyed || !currentReport || phase === "done") return;
      phase = "done";
      streamTimer = clearTimer(streamTimer);
      el.handIn.disabled = true;
      showResult();
    }

    function completeWith(nextYear) {
      if (destroyed || completing || !currentReport) return;
      completing = true;

      const outcome = outcomeFor(currentReport);
      const accuracy = computeAccuracy();
      const copy = dialogCopy(outcome, currentReport);
      const statePatch = {};

      if (outcome === "all") {
        statePatch.trust = clamp(ctx.state.trust + 5, 0, 100);
        statePatch.truth = clamp(ctx.state.truth + 10, 0, 100);
      } else if (outcome === "none") {
        statePatch.trust = clamp(ctx.state.trust - 10, 0, 100);
      }

      for (const button of el.dialogActions.querySelectorAll("button")) {
        button.disabled = true;
      }
      closeDialog();

      ctx.complete({
        state: statePatch,
        flags: {
          aiAudited: true,
          aiOutcome: outcome,
          aiErrorsTotal: currentReport.errorCount,
          aiErrorsFixed: currentReport.errorsFixed,
          aiAccuracy: accuracy,
          aiPromptChecks: currentReport.passed,
          aiTone: currentReport.tone,
          futureUnlocked: true,
        },
        fail: outcome === "none",
        next: nextYear,
        outcome,
        card: {
          title: copy.cardTitle,
          body: copy.cardBody,
          facts: TEXT.facts,
        },
      });
    }

    function closeDialog() {
      if (!el.dialog) return;
      if (el.dialog.open && typeof el.dialog.close === "function") {
        el.dialog.close();
      } else {
        el.dialog.removeAttribute("open");
      }
    }

    function resetWorkspace() {
      currentReport = null;
      phase = "compose";
      moodTimer = clearTimer(moodTimer);
      el.answer.replaceChildren();
      el.verifies.replaceChildren();
      el.status.textContent = "";
      el.reportTitle.textContent = TEXT.report.waiting;
      el.empty.hidden = false;
      el.empty.textContent = TEXT.report.empty;
      el.handIn.disabled = true;
      el.skipStream.hidden = true;
      el.handHint.textContent = TEXT.report.handInHint;
      el.promptBadge.textContent = TEXT.composer.notAsked;
      el.topbarMeta.textContent = TEXT.topbarMeta;
      el.statusbar.textContent = `${TEXT.appName} · draft mode`;
      el.prompt.disabled = false;
      el.tone.disabled = false;
      for (const chip of el.chips) chip.disabled = false;
      updateQuality();
      renderMeters();
      setPingu("surprised");
    }

    function retryReport({ instant = false } = {}) {
      closeDialog();
      resetWorkspace();
      runReport({ instant });
      announce("A new draft. The assistant sounds just as sure.");
    }

    function changePrompt() {
      closeDialog();
      resetWorkspace();
      announce("The prompt is editable again. Change it, then ask.");
      el.prompt.focus({ preventScroll: true });
    }

    /* ------------------------------------------------------------- debug */

    function ensureReport({ instant = true } = {}) {
      if (phase === "intro") {
        phase = "compose";
        el.intro.hidden = true;
        el.workspace.hidden = false;
      }
      if (phase === "compose") {
        if (!el.prompt.value.trim()) {
          el.prompt.value = TEXT.composer.chips[0];
          updateQuality();
        }
        runReport({ instant });
        return;
      }
      if (phase === "streaming") {
        finishStreaming({ focus: false });
      }
    }

    function revealErrors() {
      if (destroyed) return;
      ensureReport({ instant: true });
      if (!currentReport) return;
      if (phase === "streaming") finishStreaming({ focus: false });

      let count = 0;
      currentReport.sentences.forEach((sentence) => {
        if (!sentence.isError || sentence.fixed) return;
        count += 1;
        sentence.node?.classList.add("is-error-revealed");
        if (!sentence.flag && sentence.node) {
          const flag = makeEl("span", "ai-error-flag", "check");
          flag.setAttribute("aria-hidden", "true");
          sentence.node.append(flag);
          sentence.flag = flag;
        }
      });

      currentReport.revealed = true;
      const message =
        count > 0 ? TEXT.report.revealed(count) : TEXT.report.noneRevealed;
      setStatus(message);
      announce(message);
    }

    function forceWin() {
      if (destroyed) return;
      ensureReport({ instant: true });
      if (!currentReport) return;
      if (phase === "streaming") finishStreaming({ focus: false });

      currentReport.mistakes = 0;
      currentReport.sentences.forEach((sentence) => {
        if (!sentence.isError || sentence.fixed) return;
        fixError(sentence);
      });

      phase = "review";
      updatePingu();
      gradeAndShow();
    }

    function forceFail() {
      if (destroyed) return;
      closeDialog();
      if (phase === "intro") {
        el.intro.hidden = true;
        el.workspace.hidden = false;
      }
      resetWorkspace();
      runReport({ instant: true });
      if (phase === "streaming") finishStreaming({ focus: false });
      gradeAndShow();
    }

    /* ------------------------------------------------------------ events */

    el.introNext.addEventListener("click", nextIntro, { signal });
    el.introSkip.addEventListener("click", skipIntro, { signal });

    el.prompt.addEventListener("input", updateQuality, { signal });
    el.tone.addEventListener("change", updateQuality, { signal });
    el.ask.addEventListener("click", startReport, { signal });
    el.chips.forEach((chip) => {
      chip.addEventListener(
        "click",
        () => useChip(Number(chip.dataset.chip)),
        { signal },
      );
    });

    el.prompt.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          startReport();
        }
      },
      { signal },
    );

    el.skipStream.addEventListener("click", skipStream, { signal });
    el.handIn.addEventListener("click", gradeAndShow, { signal });

    el.answer.addEventListener(
      "click",
      (event) => {
        const span = event.target.closest(".ai-sentence");
        if (!span || span.dataset.ready !== "true") return;
        openVerify(Number(span.dataset.index));
      },
      { signal },
    );

    el.answer.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const span = event.target.closest(".ai-sentence");
        if (!span || span.dataset.ready !== "true") return;
        event.preventDefault();
        openVerify(Number(span.dataset.index));
      },
      { signal },
    );

    el.verifies.addEventListener(
      "change",
      (event) => {
        const select = event.target.closest("[data-correct-select]");
        if (!select) return;
        const details = select.closest(".ai-verify");
        const sentence = currentReport?.sentences[Number(details?.dataset.index)];
        if (sentence) setCorrectButton(sentence);
      },
      { signal },
    );

    el.verifies.addEventListener(
      "click",
      (event) => {
        if (phase !== "review" || !currentReport) return;
        const button = event.target.closest("[data-correct]");
        if (!button) return;
        const details = button.closest(".ai-verify");
        const sentence = currentReport.sentences[Number(details?.dataset.index)];
        if (sentence) applyCorrection(sentence);
      },
      { signal },
    );

    el.dialogActions.addEventListener(
      "click",
      (event) => {
        const action = event.target.closest("[data-action]")?.dataset.action;
        if (!action) return;
        if (action === "dialog-retry") retryReport();
        else if (action === "dialog-change") changePrompt();
        else if (action === "dialog-remember") completeWith("2006");
        else if (action === "dialog-move") completeWith(ctx.next?.year ?? "Future");
      },
      { signal },
    );

    el.dialog.addEventListener(
      "cancel",
      (event) => event.preventDefault(),
      { signal },
    );

    const onPinguClick = () => {
      if (phase === "intro") {
        pingu?.say(TEXT.pingu.intro, 4800);
        return;
      }
      if (phase === "compose") {
        pingu?.say(TEXT.pingu.hintAsk, 5200);
        return;
      }
      if (phase === "streaming") {
        pingu?.say(TEXT.pingu.hintWaiting, 4200);
        return;
      }
      if (phase !== "review" || !currentReport) return;

      const unfixed = currentReport.sentences
        .map((sentence, index) => ({ sentence, index }))
        .filter(({ sentence }) => sentence.isError && !sentence.fixed);
      if (unfixed.length === 0) {
        pingu?.say(TEXT.pingu.hintAll, 4600);
        return;
      }
      const target = unfixed[0];
      pingu?.say(TEXT.pingu.hint(target.index + 1), 5200);
    };
    if (ctx.bus?.on) pinguUnsub = ctx.bus.on("pinguClick", onPinguClick);

    if (isDebug()) {
      el.debug.hidden = false;
      el.debug
        .querySelector("[data-debug-reveal]")
        .addEventListener("click", revealErrors, { signal });
      el.debug
        .querySelector("[data-debug-win]")
        .addEventListener("click", forceWin, { signal });
      el.debug
        .querySelector("[data-debug-fail]")
        .addEventListener("click", forceFail, { signal });

      window.__scene2022 = {
        snapshot: () => ({
          phase,
          destroyed,
          promptChecks: currentReport?.passed ?? 0,
          tone: currentReport?.tone ?? el.tone.value,
          errorsTotal: currentReport?.errorCount ?? 0,
          errorsFixed: currentReport?.errorsFixed ?? 0,
          accuracy: computeAccuracy(),
          reviewed: currentReport?.reviewed.size ?? 0,
          answerDone: phase === "review" || phase === "done",
          truthGained,
          timers: timers.size,
          dialogOpen: Boolean(el.dialog?.open),
        }),
        revealErrors,
        forceWin,
        forceFail,
        retry: retryReport,
      };
    }

    typeLine();

    teardown = () => {
      destroyed = true;
      phase = "done";
      clearTimers();
      controller.abort();
      pinguUnsub?.();
      pinguUnsub = null;
      closeDialog();
      if (window.__scene2022) delete window.__scene2022;
      if (currentReport) {
        currentReport.sentences.forEach((sentence) => {
          sentence.node = null;
          sentence.details = null;
          sentence.select = null;
          sentence.correctButton = null;
          sentence.feedback = null;
          sentence.mark = null;
          sentence.flag = null;
        });
      }
      currentReport = null;
      root.classList.remove("scene-2022");
      root.replaceChildren();
    };
  },

  onComplete(result, _ctx) {
    const pingu = getPingu();
    if (!pingu) return;
    const outcome = result?.outcome ?? (result?.fail ? "none" : "all");
    if (outcome === "all") {
      pingu.setMood("happy");
      pingu.say(TEXT.pingu.won, 3800);
    } else if (outcome === "some") {
      pingu.setMood("sad");
      pingu.say(TEXT.pingu.some, 3800);
    } else {
      pingu.setMood("sad");
      pingu.say(TEXT.pingu.lost, 3800);
    }
    pingu.pulse?.();
  },

  unmount() {
    teardown();
    teardown = () => {};
  },
};
