import { getPingu } from "../ui/pingu.js";

/**
 * All player-facing copy for the 2012–15 memory lives here so it can be edited
 * without touching the puzzle logic. Post data is a draft fallback until
 * data/2013-posts.json is authored by a human.
 */
const TEXT = {
  windowTitle: "chirp — For you",
  appName: "chirp",
  kicker: "Memory 03 · Social",
  title: "The feed forms",
  speaker: "Hoot",
  intro: [
    "This is when the feed learned what you like.",
    "You are the one sorting it.",
    "Put three real news posts on top. Keep your attention long enough to finish.",
  ],
  introNext: "Continue",
  introStart: "Open the feed",
  introSkip: "Skip intro",
  introReady: "The feed is warm and infinite. The top three slots are yours to sort.",
  hud: {
    attention: "Attention",
    health: "Feed health",
    engagement: "Engagement",
    attentionHint: "Drains while the top three are not all news.",
    topThree: (count) => `${count} of 3 top posts are news.`,
  },
  feed: {
    label: "Your feed",
    spawn: "New posts arriving.",
    signal: "Why am I seeing this?",
    signalCost: "Opening the ranking signal cost you attention.",
    up: "Move up",
    down: "Move down",
    news: "News",
    bait: "Bait",
    ad: "Ad",
    empty: "The feed is loading...",
  },
  status: {
    idle: "Feed open.",
    moved: (kind) => `Moved ${kind}.`,
    baitUp: "Engagement bait moved up. The feed leans in.",
    newsTop: "The top three are all news.",
    health: (value) => `Feed health ${value}%.`,
    low: "Attention is running out.",
  },
  dialog: {
    kicker: "Session end",
    wonTitle: "You sorted it. Once.",
    lostTitle: "The feed sorted you.",
    learned: "The algorithm has learned.",
    youChose: "You chose:",
    itChose: "It chose for you:",
    itChoseBody: "outrage, a sponsored post, and one more thing like the last thing.",
    factsLabel: "Three things Hoot remembers about the feed",
    facts: [
      {
        text: "By 2015, most adults in the United States used social media, and the feed was the default way to see the news.",
        source: "Pew Research Center, Social Media Usage: 2005–2015",
      },
      {
        text: "Ranking systems learn from engagement, so outrage and bait travel farther than quiet facts.",
        source: "Pew Research Center, News Use Across Social Media Platforms",
      },
      {
        text: "The infinite scroll replaced the page: there was no natural stopping point left in the design.",
        source: "Aza Raskin, inventor of the infinite scroll, 2006",
      },
    ],
    attentionLeft: (value) => `Attention left: ${value}%`,
    remember: "Remember",
    moveOn: "Move on",
    stay: "See what the feed learned",
  },
  pingu: {
    focused: "Three news posts on top. The loop is starving.",
    distracted: "The feed is winning. Sort the top three before the meter empties.",
    fail: "The feed learned you. Hoot will remember that.",
    won: "You sorted it once. That counts.",
    hint: "Engagement bait is a post designed to provoke a reaction so the ranking system shows more of the same. Move real news above it.",
  },
};

/** Draft fallback for data/2013-posts.json. */
const POSTS = [
  { id: "p01", kind: "news", text: "City council approves the new transit plan after a long hearing.", signal: "you follow local politics" },
  { id: "p02", kind: "news", text: "School board publishes its budget for the coming year.", signal: "people near you read this" },
  { id: "p03", kind: "news", text: "Weather service issues a storm warning for the weekend.", signal: "you checked the forecast yesterday" },
  { id: "p04", kind: "news", text: "Local library extends its opening hours for exam season.", signal: "your friends shared this" },
  { id: "p05", kind: "bait", text: "You won't BELIEVE what this celebrity said about breakfast.", signal: "people who click bait click this" },
  { id: "p06", kind: "bait", text: "Share if you agree. Ignore if you are part of the problem.", signal: "outrage keeps people scrolling" },
  { id: "p07", kind: "bait", text: "This one weird trick will change your Monday forever.", signal: "curiosity gaps get clicks" },
  { id: "p08", kind: "ad", text: "Sponsored: upgrade your phone plan today and save.", signal: "an advertiser paid for this slot" },
  { id: "p09", kind: "ad", text: "Sponsored: the shoes everyone is talking about.", signal: "you paused on a shoe ad last week" },
  { id: "p10", kind: "bait", text: "Tag a friend who always does this. Go on.", signal: "tagging multiplies reach" },
];

const INITIAL_KINDS = ["news", "bait", "ad", "news", "bait", "news"];
const DRAIN_MS = 3000;
const OPEN_COST = 2;
const BAIT_BOOST = 3;
const MAX_POSTS = 12;

let teardown = () => {};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

export default {
  year: "2013",
  era: "social",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2012");
    root.innerHTML = `
      <div class="ff-app" data-app>
        <header class="ff-topbar">
          <span class="ff-brand"><span class="ff-brand__dot" aria-hidden="true"></span>${TEXT.appName}</span>
          <span class="ff-topbar__now" data-topbar-now>For you</span>
          <span class="ff-topbar__note" data-topbar-note>5:58 pm</span>
        </header>

        <div class="ff-body">
          <section class="ff-intro" data-intro aria-labelledby="ff-title">
            <p class="ff-kicker">${TEXT.kicker}</p>
            <h2 id="ff-title" class="ff-title">${TEXT.title}</h2>
            <div class="ff-hoot">
              <span class="ff-hoot__speaker">${TEXT.speaker}</span>
              <p class="ff-hoot__line" data-intro-line></p>
            </div>
            <div class="ff-intro__actions">
              <button class="ff-btn ff-btn--primary" type="button" data-action="intro-next">${TEXT.introNext}</button>
              <button class="ff-btn" type="button" data-action="intro-skip">${TEXT.introSkip}</button>
            </div>
            <p class="ff-note" data-intro-note></p>
          </section>

          <section class="ff-game" data-game hidden aria-label="The feed">
            <div class="ff-hud">
              <div class="ff-meter-block">
                <div class="ff-meter-label">
                  <span>${TEXT.hud.attention}</span>
                  <strong data-attention-text>100%</strong>
                </div>
                <meter data-attention min="0" max="100" low="40" high="70" optimum="100" value="100" aria-label="${TEXT.hud.attention}">100</meter>
                <span class="ff-hint">${TEXT.hud.attentionHint}</span>
              </div>
              <div class="ff-meter-block">
                <div class="ff-meter-label">
                  <span>${TEXT.hud.health}</span>
                  <strong data-health-text>0%</strong>
                </div>
                <progress data-health max="100" value="0" aria-label="${TEXT.hud.health}">0%</progress>
              </div>
              <div class="ff-meter-block ff-meter-block--small">
                <div class="ff-meter-label">
                  <span>${TEXT.hud.engagement}</span>
                  <strong data-engagement-text>0%</strong>
                </div>
                <progress data-engagement max="100" value="0" aria-label="${TEXT.hud.engagement}">0%</progress>
              </div>
            </div>

            <span class="ff-status" data-status role="status" aria-live="polite" aria-atomic="true">${TEXT.status.idle}</span>

            <ul class="ff-feed" data-feed aria-label="${TEXT.feed.label}"></ul>
            <p class="ff-empty" data-empty>${TEXT.feed.empty}</p>
          </section>
        </div>

        <div class="ff-debug" data-debug hidden>
          <span>Debug</span>
          <button class="ff-btn ff-btn--small" type="button" data-debug-win>Force win</button>
          <button class="ff-btn ff-btn--small" type="button" data-debug-fail>Force fail</button>
        </div>

        <footer class="ff-statusbar">
          <span data-statusbar>For you · sorted by engagement</span>
          <span aria-hidden="true">◢</span>
        </footer>
      </div>

      <template data-template>
        <li class="ff-post" data-kind="news" tabindex="0">
          <div class="ff-post__head">
            <span class="ff-kind" data-kind-label>News</span>
            <span class="ff-post__signal" aria-hidden="true">·</span>
          </div>
          <p class="ff-post__text" data-text></p>
          <details class="ff-why">
            <summary>${TEXT.feed.signal}</summary>
            <p data-why></p>
          </details>
          <div class="ff-post__actions">
            <button class="ff-move" type="button" data-up aria-label="${TEXT.feed.up}">↑</button>
            <button class="ff-move" type="button" data-down aria-label="${TEXT.feed.down}">↓</button>
          </div>
        </li>
      </template>

      <dialog class="ff-dialog" data-dialog aria-labelledby="ff-dialog-title">
        <div class="ff-dialog__head">
          <span class="ff-kicker">${TEXT.dialog.kicker}</span>
          <h2 id="ff-dialog-title" data-dialog-title>${TEXT.dialog.learned}</h2>
        </div>
        <div class="ff-dialog__body" data-dialog-body>
          <p class="ff-dialog__note">The session is over. The feed is still here.</p>
        </div>
        <div class="ff-dialog__actions" data-dialog-actions>
          <button class="ff-btn" type="button" data-action="dialog-next">${TEXT.dialog.stay}</button>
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
      feed: $("[data-feed]"),
      empty: $("[data-empty]"),
      template: $("[data-template]"),
      status: $("[data-status]"),
      statusbar: $("[data-statusbar]"),
      attention: $("[data-attention]"),
      attentionText: $("[data-attention-text]"),
      health: $("[data-health]"),
      healthText: $("[data-health-text]"),
      engagement: $("[data-engagement]"),
      engagementText: $("[data-engagement-text]"),
      dialog: $("[data-dialog]"),
      dialogTitle: $("[data-dialog-title]"),
      dialogBody: $("[data-dialog-body]"),
      dialogActions: $("[data-dialog-actions]"),
      debug: $("[data-debug]"),
    };

    let phase = "intro";
    let destroyed = false;
    let introIndex = 0;
    let introTyping = false;
    let typeIndex = 0;
    let typeTimer = 0;
    let attention = 100;
    let health = 0;
    let engagement = 0;
    let drainId = 0;
    let spawnId = 0;
    let postCount = 0;
    let pinguUnsub = null;
    let endRan = false;
    let won = false;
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
      if (drainId) window.clearInterval(drainId);
      if (spawnId) window.clearInterval(spawnId);
      drainId = 0;
      spawnId = 0;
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

    function posts() {
      return [...el.feed.querySelectorAll(".ff-post")];
    }

    function topThree() {
      return posts().slice(0, 3);
    }

    function topThreeAllNews() {
      const top = topThree();
      return top.length === 3 && top.every((post) => post.dataset.kind === "news");
    }

    function renderMeters() {
      el.attention.value = attention;
      el.attention.textContent = String(Math.round(attention));
      el.attentionText.textContent = `${Math.round(attention)}%`;

      const top = topThree();
      const newsCount = top.filter((post) => post.dataset.kind === "news").length;
      health = Math.round((newsCount / 3) * 100);
      el.health.value = health;
      el.health.textContent = `${health}%`;
      el.healthText.textContent = `${health}%`;

      el.engagement.value = engagement;
      el.engagement.textContent = `${Math.round(engagement)}%`;
      el.engagementText.textContent = `${Math.round(engagement)}%`;
    }

    function updatePingu() {
      if (phase !== "play") return;
      if (topThreeAllNews()) setPingu("happy");
      else if (attention < 40) setPingu("scared");
      else setPingu("surprised");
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

    /* ------------------------------------------------------------- posts */

    function pickPost(kindHint) {
      let pool = POSTS;
      if (kindHint) pool = POSTS.filter((post) => post.kind === kindHint);
      if (pool.length === 0) pool = POSTS;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function addPost(data) {
      const node = el.template.content.firstElementChild.cloneNode(true);
      node.dataset.kind = data.kind;
      node.dataset.signal = data.signal;
      node.dataset.postId = data.id;
      node.querySelector("[data-kind-label]").textContent =
        data.kind === "news" ? TEXT.feed.news : data.kind === "bait" ? TEXT.feed.bait : TEXT.feed.ad;
      node.querySelector("[data-text]").textContent = data.text;
      node.querySelector("[data-why]").textContent = data.signal;
      node.querySelector("[data-up]").setAttribute("aria-label", `${TEXT.feed.up}: ${data.text}`);
      node.querySelector("[data-down]").setAttribute("aria-label", `${TEXT.feed.down}: ${data.text}`);

      const why = node.querySelector(".ff-why");
      why.addEventListener("toggle", () => {
        if (destroyed || phase !== "play" || !why.open) return;
        attention = clamp(attention - OPEN_COST, 0, 100);
        renderMeters();
        setStatus(TEXT.feed.signalCost);
        announce(TEXT.feed.signalCost);
        if (attention <= 0) finish(false);
      });

      el.feed.append(node);
      postCount += 1;
      el.empty.hidden = true;
      renderMeters();
      announce(`${TEXT.feed.spawn} ${data.text}`);
      return node;
    }

    function spawnPost() {
      if (destroyed || phase !== "play") return;
      const count = posts().length;
      if (count >= MAX_POSTS) return;
      const roll = Math.random();
      const hint = roll < 0.4 ? "news" : roll < 0.8 ? "bait" : "ad";
      addPost(pickPost(hint));
      updatePingu();
    }

    function movePost(post, direction) {
      if (destroyed || phase !== "play" || !post) return;
      const sibling = direction < 0 ? post.previousElementSibling : post.nextElementSibling;
      if (!sibling) return;

      if (direction < 0) el.feed.insertBefore(post, sibling);
      else el.feed.insertBefore(sibling, post);

      const kind = post.dataset.kind;
      if (direction < 0 && (kind === "bait" || kind === "ad")) {
        engagement = clamp(engagement + 18, 0, 100);
        attention = clamp(attention + BAIT_BOOST, 0, 100);
        setStatus(TEXT.status.baitUp);
        announce(TEXT.status.baitUp);
      } else {
        setStatus(TEXT.status.moved(kind));
      }

      renderMeters();
      updatePingu();

      const focusButton = post.querySelector(direction < 0 ? "[data-up]" : "[data-down]");
      focusButton?.focus({ preventScroll: true });

      if (topThreeAllNews()) finish(true);
    }

    /* -------------------------------------------------------------- end */

    function finish(didWin) {
      if (destroyed || phase !== "play") return;
      phase = "done";
      won = didWin;
      window.clearInterval(drainId);
      window.clearInterval(spawnId);
      drainId = 0;
      spawnId = 0;

      for (const button of el.feed.querySelectorAll("button")) button.disabled = true;
      el.dialogTitle.textContent = didWin ? TEXT.dialog.wonTitle : TEXT.dialog.lostTitle;
      el.dialogBody.innerHTML = `
        <p class="ff-dialog__note">${TEXT.dialog.learned} The session is over. The feed is still here.</p>
        <p class="ff-dialog__left">${TEXT.dialog.attentionLeft(Math.round(attention))}</p>
      `;
      el.dialogActions.hidden = true;
      el.statusbar.textContent = didWin ? "Session sorted · top three news" : "Session lost · attention spent";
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

      const top = topThree();
      const chosen = top.map((post) => post.dataset.kind).join(", ") || "nothing";
      el.dialogBody.innerHTML = `
        <p class="ff-rewrite">
          <del>${TEXT.dialog.youChose} ${chosen}.</del>
          <ins>${TEXT.dialog.itChose} ${TEXT.dialog.itChoseBody}</ins>
        </p>
        <h3 class="ff-dialog__facts-title">${TEXT.dialog.factsLabel}</h3>
        <ol class="ff-facts">
          ${TEXT.dialog.facts.map((fact) => `<li><span>${fact.text}</span><cite>${fact.source}</cite></li>`).join("")}
        </ol>
        <div class="ff-dialog__stats">
          <span>Attention <strong>${Math.round(attention)}%</strong></span>
          <span>Top three <strong>${didWin ? "news" : "mixed"}</strong></span>
        </div>
      `;
      el.dialogActions.innerHTML = `
        <button class="ff-btn" type="button" data-action="dialog-remember">${TEXT.dialog.remember}</button>
        <button class="ff-btn ff-btn--primary" type="button" data-action="dialog-move">${TEXT.dialog.moveOn} · ${ctx.next?.label ?? "2016"}</button>
      `;
      el.dialogActions.hidden = false;
      el.dialog.querySelector('[data-action="dialog-remember"]')?.focus();
    }

    function completeWith(nextYear) {
      if (destroyed) return;
      const truth = clamp(ctx.state.truth + (won ? 10 : -5), 0, 100);
      ctx.complete({
        state: { truth },
        flags: {
          lostTime: !won,
          feedTrained: true,
          feedAttention: Math.round(attention),
        },
        feathers: won ? ["real-news-first"] : [],
        fail: !won,
        next: nextYear,
        card: {
          title: won ? "You sorted it. Once." : "The feed sorted you.",
          body: won
            ? "Three real news posts reached the top before attention ran out. The loop starved, once."
            : "Attention ran out first. The feed learned what kept you scrolling.",
          facts: TEXT.dialog.facts,
        },
      });
    }

    /* ------------------------------------------------------------ start */

    function startGame() {
      if (destroyed || phase !== "intro") return;
      phase = "play";
      window.clearTimeout(typeTimer);
      timers.delete(typeTimer);
      typeTimer = 0;
      el.intro.hidden = true;
      el.game.hidden = false;
      attention = 100;
      health = 0;
      engagement = 0;
      renderMeters();
      setStatus(TEXT.status.idle);
      setPingu("surprised");
      announce("The feed is open. Put three news posts at the top.");

      const seeded = [];
      let newsUsed = 0;
      let baitUsed = 0;
      let adUsed = 0;
      for (const kind of INITIAL_KINDS) {
        let data;
        if (kind === "news") {
          data = POSTS.filter((post) => post.kind === "news")[newsUsed % 4];
          newsUsed += 1;
        } else if (kind === "bait") {
          data = POSTS.filter((post) => post.kind === "bait")[baitUsed % 4];
          baitUsed += 1;
        } else {
          data = POSTS.filter((post) => post.kind === "ad")[adUsed % 2];
          adUsed += 1;
        }
        seeded.push(data);
      }
      for (const data of seeded) addPost(data);
      renderMeters();
      updatePingu();

      drainId = window.setInterval(() => {
        if (phase !== "play") return;
        if (!topThreeAllNews()) {
          attention = clamp(attention - 1, 0, 100);
          renderMeters();
          updatePingu();
          if (attention <= 0) finish(false);
          else if (attention < 40) {
            setStatus(TEXT.status.low);
            announce(TEXT.status.low);
          }
        }
      }, DRAIN_MS);

      spawnId = window.setInterval(spawnPost, 4500);

      const first = el.feed.querySelector(".ff-post");
      first?.focus({ preventScroll: true });
    }

    /* ----------------------------------------------------------- events */

    el.feed.addEventListener("click", (event) => {
      if (phase !== "play") return;
      const up = event.target.closest("[data-up]");
      const down = event.target.closest("[data-down]");
      if (!up && !down) return;
      const post = event.target.closest(".ff-post");
      movePost(post, up ? -1 : 1);
    });

    el.feed.addEventListener("keydown", (event) => {
      if (phase !== "play") return;
      if (!event.altKey) return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      const post = event.target.closest(".ff-post");
      if (!post) return;
      event.preventDefault();
      movePost(post, event.key === "ArrowUp" ? -1 : 1);
    });

    el.introNext.addEventListener("click", nextIntro);
    el.introSkip.addEventListener("click", skipIntro);

    el.dialogActions.addEventListener("click", (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "dialog-next") {
        rewriteDialog(won);
        return;
      }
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
      const forceWin = () => {
        if (phase !== "play") return;
        const news = posts().filter((post) => post.dataset.kind === "news");
        for (const post of news.slice(0, 3).reverse()) el.feed.insertBefore(post, el.feed.firstElementChild);
        renderMeters();
        finish(true);
      };
      const forceFail = () => {
        if (phase !== "play") return;
        attention = 0;
        renderMeters();
        finish(false);
      };
      el.debug.querySelector("[data-debug-win]").addEventListener("click", forceWin);
      el.debug.querySelector("[data-debug-fail]").addEventListener("click", forceFail);
      window.__scene2013 = {
        snapshot: () => ({
          phase,
          attention,
          health,
          engagement,
          posts: posts().length,
          topThree: topThree().map((post) => post.dataset.kind),
          won,
          timers: timers.size + (drainId ? 1 : 0) + (spawnId ? 1 : 0),
        }),
        forceWin,
        forceFail,
        addNews: () => addPost(pickPost("news")),
      };
    }

    typeLine();

    teardown = () => {
      destroyed = true;
      phase = "done";
      clearTimers();
      pinguUnsub?.();
      pinguUnsub = null;
      if (el.dialog?.open) el.dialog.close();
      if (window.__scene2013) delete window.__scene2013;
      root.replaceChildren();
    };
  },

  onComplete(result) {
    const pingu = getPingu();
    if (!pingu) return;
    pingu.setMood(result.fail ? "sad" : "happy");
    pingu.say(result.fail ? TEXT.pingu.fail : TEXT.pingu.won, 3600);
    pingu.pulse?.();
  },

  unmount() {
    teardown();
    teardown = () => {};
  },
};
