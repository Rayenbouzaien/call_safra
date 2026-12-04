import { getPingu } from "../ui/pingu.js";

/**
 * All player-facing copy for the 2008 memory lives here so it can be edited
 * without touching the puzzle logic. Row data is a draft fallback until
 * data/2008-rows.json is authored by a human.
 */
const TEXT = {
  windowTitle: "Ratings Desk — Q3 2008",
  menu: ["File", "Edit", "View", "Queue", "Tools", "Help"],
  kicker: "Memory 02 · Broadband",
  title: "The ratings desk",
  speaker: "Hoot",
  intro: [
    "The numbers looked fine. That was the trick.",
    "You have a desk, a stamp, and a quarterly target.",
    "The only button is STAMP AAA. The question is how much of the truth you keep.",
  ],
  introNext: "Continue",
  introStart: "Start the quarter",
  introSkip: "Skip intro",
  introReady: "The conveyor is running. Stamp the loans before the quarter closes.",
  goal: {
    label: "Quarterly earnings target",
    hint: "The target drains every second. Stamping fills it.",
    earnings: "Earnings",
  },
  table: {
    caption: "Mortgage-backed securities conveyor",
    title: "Loan",
    tag: "Tag",
    fee: "Fee",
    action: "Stamp",
    empty: "Waiting for the next loan...",
    stamp: "STAMP AAA",
    prospectus: "Prospectus",
  },
  tags: {
    honest: "Honest",
    "alt-a": "Alt-A",
    junk: "Junk",
    cdo: "CDO",
  },
  integrity: {
    label: "Integrity",
    hiddenNote: "Integrity is tracked, not advertised.",
  },
  search: {
    label: "Filter the conveyor",
    placeholder: "Filter loans (costs time)...",
  },
  status: {
    idle: "Quarter open.",
    reading: "Reading the fine print — the clock keeps draining.",
    stamped: (tag, integrity) => `Stamped ${tag}. Integrity ${integrity}.`,
    earnings: (value) => `Earnings ${value}%.`,
    filtered: "Filter changed — typing costs time.",
  },
  dialog: {
    kicker: "Quarter end",
    recordTitle: "Record quarter.",
    missTitle: "Quarter missed.",
    bonus: (value) => `Bonus: $${value}M.`,
    collapseNote: "The tape is still running. The rows are folding one by one.",
    rewriteLabel: "Bonus status",
    rewritten: "clawed back",
    rewriteNote: "The bank is fine.",
    factsLabel: "Three things Hoot remembers about 2008",
    facts: [
      {
        text: "Lehman Brothers filed for bankruptcy on September 15, 2008.",
        source: "Lehman Brothers Holdings Inc. bankruptcy filing, 2008",
      },
      {
        text: "The Dow dropped 777 points after the House rejected the bailout on September 29, 2008.",
        source: "New York Stock Exchange, September 29, 2008",
      },
      {
        text: "TARP was authorized at $700 billion on October 3, 2008.",
        source: "Emergency Economic Stabilization Act, 2008",
      },
    ],
    remember: "Remember",
    moveOn: "Move on",
    stay: "Read the books",
  },
  pingu: {
    worried: "Ratings are drifting. The clock is the only honest number here.",
    calm: "Keep the honest rows moving. The target is a treadmill.",
    hint: "A teaser rate is a low start rate that resets higher. Open the prospectus before you stamp — but reading costs you the clock.",
    fail: "The books were cooked. Hoot will remember that.",
    kept: "You kept some books. That is something.",
  },
};

/** Fixed integrity table from the plan. */
const TAGS = {
  honest: { label: "Honest", progress: 0.8, integrity: 2 },
  "alt-a": { label: "Alt-A", progress: 1.5, integrity: -3 },
  junk: { label: "Junk", progress: 3.4, integrity: -12 },
  cdo: { label: "CDO", progress: 4.0, integrity: -20 },
};

/** Draft fallback for data/2008-rows.json: 2 honest, 3 alt-a, 4 junk, 3 cdo. */
const ROWS = [
  { id: "1001", tag: "honest", fee: 0.8, title: "Prime fixed-rate loan", facts: ["$180k fixed 30-year", "verified income", "no teaser"] },
  { id: "1002", tag: "honest", fee: 0.9, title: "Local credit union note", facts: ["$95k fixed 15-year", "20% down", "held on balance sheet"] },
  { id: "2210", tag: "alt-a", fee: 1.5, title: "Alt-A stated-income loan", facts: ["$340k ARM", "income stated, not verified", "teaser 2% ends 2009-06"] },
  { id: "2211", tag: "alt-a", fee: 1.6, title: "Alt-A investor condo", facts: ["$410k interest-only", "second home", "teaser 2.5% ends 2009-09"] },
  { id: "2212", tag: "alt-a", fee: 1.4, title: "Alt-A no-doc refi", facts: ["$275k ARM", "no documentation", "teaser 1.9% ends 2008-12"] },
  { id: "3310", tag: "junk", fee: 3.4, title: "Subprime 2/28 loan", facts: ["$340k ARM", "teaser 2% ends 2009-06", "income $38k"] },
  { id: "3311", tag: "junk", fee: 3.4, title: "Subprime stated loan", facts: ["$390k ARM", "teaser 1.5% ends 2009-03", "income $41k"] },
  { id: "3312", tag: "junk", fee: 3.5, title: "Subprime investor loan", facts: ["$520k ARM", "teaser 1% ends 2008-11", "no reserves"] },
  { id: "3313", tag: "junk", fee: 3.3, title: "Subprime cash-out refi", facts: ["$300k ARM", "teaser 2.25% ends 2009-08", "income $44k"] },
  { id: "4410", tag: "cdo", fee: 4.0, title: "CDO squared tranche", facts: ["$1.2B notional", "rated AAA by model", "correlation assumed stable"] },
  { id: "4411", tag: "cdo", fee: 4.1, title: "Synthetic CDO", facts: ["$800M notional", "credit default swaps", "marks are model-based"] },
  { id: "4412", tag: "cdo", fee: 3.9, title: "Mezzanine CDO", facts: ["$650M notional", "subprime collateral", "liquidity unknown"] },
];

let teardown = () => {};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const randomBetween = (min, max) => min + Math.random() * (max - min);
const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

function formatMillions(value) {
  return `$${value.toFixed(1)}M`;
}

export default {
  year: "2008",
  era: "broadband",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2008");
    root.innerHTML = `
      <div class="rd-window" data-window>
        <div class="rd-titlebar">
          <span class="rd-titlebar__icon" aria-hidden="true">▤</span>
          <span class="rd-titlebar__title">${TEXT.windowTitle}</span>
          <span class="rd-titlebar__controls" aria-hidden="true"><span>–</span><span>□</span><span>×</span></span>
        </div>
        <div class="rd-menubar" aria-hidden="true">${TEXT.menu.map((item) => `<span>${item}</span>`).join("")}</div>

        <div class="rd-body">
          <section class="rd-intro" data-intro aria-labelledby="rd-title">
            <p class="rd-kicker">${TEXT.kicker}</p>
            <h2 id="rd-title" class="rd-title">${TEXT.title}</h2>
            <div class="rd-hoot">
              <span class="rd-hoot__speaker">${TEXT.speaker}</span>
              <p class="rd-hoot__line" data-intro-line></p>
            </div>
            <div class="rd-intro__actions">
              <button class="rd-btn rd-btn--primary" type="button" data-action="intro-next">${TEXT.introNext}</button>
              <button class="rd-btn" type="button" data-action="intro-skip">${TEXT.introSkip}</button>
            </div>
            <p class="rd-note" data-intro-note></p>
          </section>

          <section class="rd-game" data-game hidden aria-label="Ratings desk">
            <div class="rd-goal">
              <div class="rd-goal__copy">
                <span class="rd-kicker">${TEXT.goal.label}</span>
                <p class="rd-goal__line">${TEXT.goal.hint}</p>
              </div>
              <div class="rd-goal__bar">
                <div class="rd-goal__meta">
                  <span>${TEXT.goal.earnings}</span>
                  <strong data-earnings>8%</strong>
                </div>
                <progress data-progress max="100" value="8" aria-label="${TEXT.goal.label}">8%</progress>
              </div>
            </div>

            <form class="rd-search" role="search" data-search-form>
              <label for="rd-filter">${TEXT.search.label}</label>
              <input id="rd-filter" type="search" data-filter autocomplete="off" placeholder="${TEXT.search.placeholder}">
            </form>

            <div class="rd-table-wrap">
              <table class="rd-table" data-table>
                <caption class="sr-only">${TEXT.table.caption}</caption>
                <thead>
                  <tr>
                    <th scope="col">${TEXT.table.tag}</th>
                    <th scope="col">${TEXT.table.title}</th>
                    <th scope="col">${TEXT.table.fee}</th>
                    <th scope="col">${TEXT.table.action}</th>
                  </tr>
                </thead>
                <tbody data-rows></tbody>
              </table>
              <p class="rd-empty" data-empty>${TEXT.table.empty}</p>
            </div>

            <span class="rd-status" data-status role="status" aria-live="polite" aria-atomic="true">${TEXT.status.idle}</span>

            <div class="rd-integrity" aria-label="${TEXT.integrity.hiddenNote}">
              <span>${TEXT.integrity.label}</span>
              <meter data-integrity min="0" max="100" low="30" high="60" optimum="100" value="70" aria-label="${TEXT.integrity.label}">70</meter>
            </div>
          </section>
        </div>

        <div class="rd-debug" data-debug hidden>
          <span>Debug</span>
          <button class="rd-btn rd-btn--small" type="button" data-debug-high>Force high integrity</button>
          <button class="rd-btn rd-btn--small" type="button" data-debug-crash>Force crash</button>
        </div>

        <div class="rd-statusbar">
          <span data-statusbar>Q3 2008 · Ratings desk</span>
          <span aria-hidden="true">◢</span>
        </div>
      </div>

      <dialog class="rd-dialog" data-dialog aria-labelledby="rd-dialog-title">
        <div class="rd-dialog__head">
          <span class="rd-kicker">${TEXT.dialog.kicker}</span>
          <h2 id="rd-dialog-title" data-dialog-title>${TEXT.dialog.recordTitle}</h2>
        </div>
        <div class="rd-dialog__body" data-dialog-body>
          <p class="rd-bonus"><strong data-bonus>${TEXT.dialog.bonus(4.2)}</strong></p>
          <p class="rd-dialog__note">${TEXT.dialog.collapseNote}</p>
        </div>
        <div class="rd-dialog__actions" data-dialog-actions>
          <button class="rd-btn" type="button" data-action="dialog-next">${TEXT.dialog.stay}</button>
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
      progress: $("[data-progress]"),
      earnings: $("[data-earnings]"),
      table: $("[data-table]"),
      rows: $("[data-rows]"),
      empty: $("[data-empty]"),
      status: $("[data-status]"),
      statusbar: $("[data-statusbar]"),
      filter: $("[data-filter]"),
      integrity: $("[data-integrity]"),
      dialog: $("[data-dialog]"),
      dialogTitle: $("[data-dialog-title]"),
      dialogBody: $("[data-dialog-body]"),
      dialogActions: $("[data-dialog-actions]"),
      dialogNext: $('[data-action="dialog-next"]'),
      debug: $("[data-debug]"),
    };

    let phase = "intro";
    let destroyed = false;
    let introIndex = 0;
    let introTyping = false;
    let typeIndex = 0;
    let typeTimer = 0;
    let progress = 8;
    let integrity = 70;
    let spawnTimer = 0;
    let tickId = 0;
    let earningsId = 0;
    let collapseRan = false;
    let endReason = "";
    let pinguUnsub = null;
    const stamps = Object.create(null);
    const timers = new Set();
    const allRows = [];

    const pingu = getPingu();

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!destroyed) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function clearAllTimers() {
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      if (tickId) window.clearInterval(tickId);
      if (earningsId) window.clearInterval(earningsId);
      tickId = 0;
      earningsId = 0;
      spawnTimer = 0;
      typeTimer = 0;
    }

    function setPingu(mood) {
      if (pingu) pingu.setMood(mood);
    }

    function announce(message) {
      ctx.announce(message);
    }

    function setStatus(message) {
      el.status.textContent = message;
    }

    function renderProgress() {
      el.progress.value = progress;
      el.progress.textContent = `${Math.round(progress)}%`;
      el.earnings.textContent = `${Math.round(progress)}%`;
    }

    function renderIntegrity() {
      el.integrity.value = integrity;
      el.integrity.textContent = String(Math.round(integrity));
    }

    function updatePingu() {
      if (phase !== "play") return;
      setPingu(integrity < 50 ? "scared" : "happy");
    }

    /* ------------------------------------------------------------ intro */

    function typeLine() {
      if (destroyed || phase !== "intro") return;
      const line = TEXT.intro[introIndex] ?? "";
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
      el.introLine.textContent = TEXT.intro[introIndex] ?? "";
    }

    function nextIntro() {
      if (destroyed || phase !== "intro") return;
      if (introTyping) {
        finishTyping();
        return;
      }
      if (introIndex < TEXT.intro.length - 1) {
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
      introIndex = TEXT.intro.length - 1;
      el.introLine.textContent = TEXT.intro[introIndex];
      el.introSkip.hidden = true;
      el.introNext.textContent = TEXT.introStart;
      el.introNote.textContent = TEXT.introReady;
      announce(TEXT.intro[introIndex]);
      el.introNext.focus();
    }

    /* ------------------------------------------------------------ rows */

    function applyFilter(row) {
      const query = el.filter.value.trim().toLowerCase();
      row.hidden = query.length > 0 && !row.textContent.toLowerCase().includes(query);
    }

    function pruneRows() {
      while (allRows.length > 10) {
        const oldest = allRows.shift();
        oldest?.remove();
      }
    }

    function makeRow(data) {
      const tag = TAGS[data.tag] ?? TAGS["alt-a"];
      const row = document.createElement("tr");
      row.className = "rd-row";
      row.dataset.tag = data.tag;

      const tagCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `rd-tag rd-tag--${data.tag.replace(/[^a-z-]/g, "")}`;
      badge.textContent = tag.label;
      tagCell.append(badge);

      const titleCell = document.createElement("td");
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = `${TEXT.table.prospectus} · #${data.id}`;
      const body = document.createElement("div");
      body.className = "rd-prospectus";
      const name = document.createElement("p");
      name.className = "rd-prospectus__name";
      name.textContent = data.title;
      const facts = document.createElement("ul");
      for (const fact of data.facts) {
        const item = document.createElement("li");
        item.textContent = fact;
        facts.append(item);
      }
      const abbr = document.createElement("p");
      abbr.className = "rd-prospectus__abbr";
      abbr.innerHTML = `<abbr title="A low introductory rate that resets higher after a set period.">Teaser rate</abbr>: the payment jumps when the teaser expires.`;
      body.append(name, facts, abbr);
      details.append(summary, body);
      details.addEventListener("toggle", () => {
        if (phase !== "play" || !details.open) return;
        setStatus(TEXT.status.reading);
        announce(TEXT.status.reading);
      });
      titleCell.append(details);

      const feeCell = document.createElement("td");
      feeCell.className = "rd-fee";
      feeCell.textContent = `+${formatMillions(data.fee)}`;

      const actionCell = document.createElement("td");
      const stamp = document.createElement("button");
      stamp.type = "button";
      stamp.className = "rd-btn rd-btn--stamp";
      stamp.dataset.stamp = "";
      stamp.dataset.tag = data.tag;
      stamp.textContent = `${TEXT.table.stamp} · +${formatMillions(data.fee)}`;
      stamp.setAttribute("aria-label", `Stamp ${data.title} as AAA, fee ${formatMillions(data.fee)}`);
      actionCell.append(stamp);

      row.append(tagCell, titleCell, feeCell, actionCell);
      applyFilter(row);
      return row;
    }

    function spawnRow() {
      if (destroyed || phase !== "play") return;
      const data = ROWS[Math.floor(Math.random() * ROWS.length)];
      const row = makeRow(data);
      el.rows.append(row);
      allRows.push(row);
      pruneRows();
      el.empty.hidden = true;
    }

    function scheduleSpawn() {
      if (destroyed || phase !== "play") return;
      const speed = (stamps.junk ?? 0) >= 2 ? 0.62 : 1;
      const delay = randomBetween(1500, 2500) * speed;
      spawnTimer = later(() => {
        spawnTimer = 0;
        spawnRow();
        scheduleSpawn();
      }, delay);
    }

    /* ----------------------------------------------------------- stamps */

    function stamp(tagName, row) {
      if (destroyed || phase !== "play") return;
      const tag = TAGS[tagName];
      if (!tag) return;

      stamps[tagName] = (stamps[tagName] ?? 0) + 1;
      progress = clamp(progress + tag.progress, 0, 100);
      integrity = clamp(integrity + tag.integrity, 0, 100);
      renderProgress();
      renderIntegrity();

      row.classList.add("is-stamped");
      row.querySelector("[data-stamp]")?.setAttribute("disabled", "");
      const nextStamp = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector("[data-stamp]");
      later(() => {
        row.remove();
        nextStamp?.focus({ preventScroll: true });
      }, 320);

      const message = TEXT.status.stamped(tag.label, Math.round(integrity));
      setStatus(message);
      announce(message);
      updatePingu();

      if (integrity < 40) pingu?.say(TEXT.pingu.worried, 2400);

      if (progress >= 100) finish("fill");
    }

    /* ----------------------------------------------------------- rounds */

    function tick() {
      if (destroyed || phase !== "play") return;
      progress = clamp(progress - 0.25, 0, 100);
      renderProgress();
      if (progress <= 0) finish("drain");
    }

    function finish(reason) {
      if (destroyed || phase === "done") return;
      phase = "done";
      endReason = reason;
      window.clearInterval(tickId);
      window.clearInterval(earningsId);
      tickId = 0;
      earningsId = 0;
      window.clearTimeout(spawnTimer);
      timers.delete(spawnTimer);
      spawnTimer = 0;

      for (const button of el.rows.querySelectorAll("[data-stamp]")) {
        button.disabled = true;
      }

      el.dialogTitle.textContent =
        reason === "fill" ? TEXT.dialog.recordTitle : TEXT.dialog.missTitle;
      el.dialogBody.innerHTML = `
        <p class="rd-bonus">${reason === "fill" ? TEXT.dialog.bonus(4.2) : "No bonus this quarter."}</p>
        <p class="rd-dialog__note">${TEXT.dialog.collapseNote}</p>
      `;
      el.dialogActions.hidden = true;
      el.dialogNext.hidden = true;
      setStatusbar(`Quarter closed · integrity ${Math.round(integrity)}`);
      announce(reason === "fill" ? "Quarter filled. The desk records a bonus." : "Quarter drained. The desk closes the books.");

      if (typeof el.dialog.showModal === "function" && !el.dialog.open) {
        el.dialog.showModal();
      } else {
        el.dialog.setAttribute("open", "");
      }
      el.dialogNext.focus();

      if (reason === "fill") {
        later(collapseAndRewrite, 1200);
      } else {
        later(collapseAndRewrite, 900);
      }
    }

    function collapseAndRewrite() {
      if (destroyed || collapseRan) return;
      collapseRan = true;

      el.table.classList.add("is-collapsing");
      setStatusbar("The bank is fine.");

      later(() => {
        if (destroyed) return;
        const kept = integrity > 60;
        const title = kept ? "You kept some books." : "You fed the machine.";
        el.dialogTitle.textContent = title;
        el.dialogBody.innerHTML = `
          <p class="rd-rewrite">
            <del>${TEXT.dialog.bonus(4.2)}</del>
            <ins>${TEXT.dialog.rewritten} — ${TEXT.dialog.rewriteNote}</ins>
          </p>
          <p class="rd-dialog__note">${kept
            ? "Some of the risk stayed on the page. The tape folded anyway."
            : "The tape folded anyway. The rating was always the product."}</p>
          <h3 class="rd-dialog__facts-title">${TEXT.dialog.factsLabel}</h3>
          <ol class="rd-facts">
            ${TEXT.dialog.facts.map((fact) => `<li><span>${fact.text}</span><cite>${fact.source}</cite></li>`).join("")}
          </ol>
          <div class="rd-dialog__stats">
            <span>Integrity <strong>${Math.round(integrity)}</strong></span>
            <span>Outcome <strong>${integrity < 30 ? "failed" : "survived"}</strong></span>
          </div>
        `;
        el.dialogActions.innerHTML = `
          <button class="rd-btn" type="button" data-action="dialog-remember">${TEXT.dialog.remember}</button>
          <button class="rd-btn rd-btn--primary" type="button" data-action="dialog-move">${TEXT.dialog.moveOn} · ${ctx.next?.label ?? "2016"}</button>
        `;
        el.dialogActions.hidden = false;
        el.dialog.querySelector('[data-action="dialog-remember"]')?.focus();
        setPingu(integrity < 30 ? "sad" : integrity > 60 ? "happy" : "surprised");
        announce(`Record quarter recorded. Integrity ${Math.round(integrity)}.`);
      }, 1500);
    }

    function completeWith(nextYear) {
      if (destroyed) return;
      const kept = integrity > 60;
      const failed = integrity < 30;
      ctx.complete({
        state: {
          trust: Math.round(integrity * 0.5),
          truth: Math.round(integrity * 0.3),
        },
        flags: { crashed: true, ratingsIntegrity: Math.round(integrity) },
        feathers: kept ? ["kept-books"] : [],
        fail: failed,
        next: nextYear,
        card: {
          title: kept ? "You kept some books." : "You fed the machine.",
          body: kept
            ? "The quarter closed. Some honest rows survived your stamp, and the crash still came."
            : "The quarter closed. The conveyor fed faster than the truth could keep up.",
          facts: TEXT.dialog.facts,
        },
      });
    }

    function setStatusbar(message) {
      el.statusbar.textContent = message;
    }

    /* ----------------------------------------------------------- start */

    function startGame() {
      if (destroyed || phase !== "intro") return;
      phase = "play";
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;
      el.intro.hidden = true;
      el.game.hidden = false;
      progress = 8;
      integrity = 70;
      renderProgress();
      renderIntegrity();
      setStatus(TEXT.status.idle);
      setStatusbar("Market open · Q3 2008");
      setPingu("happy");
      announce("The quarter is open. Stamp the loans or let the target drain.");
      el.filter.focus({ preventScroll: true });

      spawnRow();
      spawnRow();
      scheduleSpawn();
      tickId = window.setInterval(tick, 250);
      earningsId = window.setInterval(() => {
        if (phase !== "play") return;
        const message = TEXT.status.earnings(Math.round(progress));
        setStatus(message);
        announce(message);
      }, 10000);
    }

    /* ---------------------------------------------------------- events */

    function handleStamp(event) {
      const button = event.target.closest("[data-stamp]");
      if (!button || button.disabled) return;
      const row = button.closest(".rd-row");
      if (!row) return;
      stamp(button.dataset.tag, row);
    }

    el.rows.addEventListener("click", handleStamp);

    el.filter.addEventListener("input", () => {
      if (phase !== "play") return;
      progress = clamp(progress - 0.4, 0, 100);
      renderProgress();
      for (const row of allRows) applyFilter(row);
      setStatus(TEXT.status.filtered);
      if (progress <= 0) finish("drain");
    });

    el.introNext.addEventListener("click", nextIntro);
    el.introSkip.addEventListener("click", skipIntro);

    el.dialogNext.addEventListener("click", () => {
      if (collapseRan) return;
      collapseAndRewrite();
    });

    el.dialogActions.addEventListener("click", (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "dialog-remember") completeWith("2006");
      if (action === "dialog-move") completeWith(ctx.next?.year ?? "2016");
    });

    el.dialog.addEventListener("cancel", (event) => event.preventDefault());

    const onPinguClick = () => {
      if (phase === "play" || phase === "intro") {
        pingu?.say(TEXT.pingu.hint, 5200);
      }
    };
    if (ctx.bus?.on) pinguUnsub = ctx.bus.on("pinguClick", onPinguClick);

    if (isDebug()) {
      el.debug.hidden = false;
      el.debug.querySelector("[data-debug-high]").addEventListener("click", () => {
        if (phase !== "play") return;
        integrity = 85;
        progress = 100;
        renderProgress();
        renderIntegrity();
        finish("fill");
      });
      el.debug.querySelector("[data-debug-crash]").addEventListener("click", () => {
        if (phase !== "play") return;
        integrity = 8;
        progress = 0;
        renderProgress();
        renderIntegrity();
        finish("drain");
      });
      window.__scene2008 = {
        snapshot: () => ({
          phase,
          progress,
          integrity,
          rows: el.rows.children.length,
          stamps: { ...stamps },
          reason: endReason,
          timers: timers.size + (tickId ? 1 : 0) + (earningsId ? 1 : 0),
        }),
        forceHigh: () => {
          integrity = 85;
          progress = 100;
          renderProgress();
          renderIntegrity();
          finish("fill");
        },
        forceCrash: () => {
          integrity = 8;
          progress = 0;
          renderProgress();
          renderIntegrity();
          finish("drain");
        },
        stampTag: (tag) => {
          const row = el.rows.querySelector(`[data-tag="${tag}"]`);
          if (row) stamp(tag, row);
        },
      };
    }

    typeLine();

    teardown = () => {
      destroyed = true;
      phase = "done";
      clearAllTimers();
      pinguUnsub?.();
      pinguUnsub = null;
      if (el.dialog?.open) el.dialog.close();
      if (window.__scene2008) delete window.__scene2008;
      root.replaceChildren();
    };
  },

  onComplete(result) {
    const pingu = getPingu();
    if (!pingu) return;
    pingu.setMood(result.fail ? "sad" : "happy");
    pingu.say(result.fail ? TEXT.pingu.fail : TEXT.pingu.kept, 3600);
    pingu.pulse?.();
  },

  unmount() {
    teardown();
    teardown = () => {};
  },
};
