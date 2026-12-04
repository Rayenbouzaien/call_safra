import { getPingu } from "../ui/pingu.js";

const TEXT = {
  intro: [
    "Your family group chat is about to share these. Stop the false ones.",
    "Six posts are moving through the feed. Check the source before you share.",
  ],
  posts: [
    { truth: false, avatar: "🦊", name: "Family News Desk", headline: "A secret rule will make every pet pay a phone fee", source: "No source named", shares: 2841, date: "Today", clue: "There is no named office, report, or page to check. A real rule would have a source.", phrase: "secret rule", tell: "No real source" },
    { truth: false, avatar: "😡", name: "Wake Up Neighbors", headline: "They are furious you have not seen this yet!", source: "Neighborhood Watch Blog", shares: 3912, date: "Today", clue: "The words are trying to make you angry before you stop to check who wrote them.", phrase: "furious", tell: "Written to make you angry" },
    { truth: false, avatar: "📸", name: "Daily Flashback", headline: "This photo proves the town square is closed today", source: "Daily Flashback · photo archive", shares: 1204, date: "Photo: 2011 · post: today", clue: "The photo is from years ago. It does not show what is happening today.", phrase: "closed today", tell: "Old date or photo reused" },
    { truth: true, avatar: "🐧", name: "Town Library", headline: "Library hours change next Monday", source: "Town Library · Hours page", shares: 184, date: "Today", clue: "The library page names the change and the date. You can check it there.", phrase: "next Monday", tell: "Named source and current date" },
    { truth: true, avatar: "🦉", name: "Weather Desk", headline: "Rain is expected after lunch", source: "Local Weather Office · forecast", shares: 322, date: "Today · 8:10 am", clue: "The office and the time are listed, and the forecast can be checked on its page.", phrase: "after lunch", tell: "Named source and current date" },
    { truth: true, avatar: "🐻", name: "Community Center", headline: "Saturday craft hour starts at ten", source: "Community Center · calendar", shares: 96, date: "Today", clue: "The event appears on the center's calendar with a time you can confirm.", phrase: "starts at ten", tell: "Named source and current date" },
  ],
  card: {
    facts: [
      ["Oxford Dictionaries named “post-truth” its 2016 Word of the Year during a period of intense concern about false stories in the US election.", "Sources: Oxford Dictionaries, Word of the Year 2016; Pew Research Center, 2016 election news study (draft; verify)."],
      ["Facebook announced fact-checking partnerships in December 2016.", "Source: Facebook Newsroom, “Addressing Hoaxes and Fake News,” December 15, 2016 (draft; verify)."],
      ["A 2018 MIT study found false news spread farther and faster on Twitter than true news.", "Source: Vosoughi, Roy & Aral, Science (2018) (draft source; verify)"],
    ],
  },
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const isDebug = () => new URLSearchParams(location.search).has("debug");
const reduceMotion = () => matchMedia?.("(prefers-reduced-motion: reduce)").matches;
let cleanupScene = () => {};

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default {
  year: "2016",
  era: "2016",
  intro: TEXT.intro,

  mount(root, ctx) {
    root.classList.add("scene-2016");
    root.dataset.era = "2016";
    root.innerHTML = `
      <div class="feed-app">
        <header class="feed-topbar"><span class="feed-logo">◉ loop</span><span>FRIDAY · 4:16 PM</span><span class="feed-avatar" aria-hidden="true">🐧</span></header>
        <section class="feed-intro" data-intro aria-labelledby="feed-intro-title">
          <p class="feed-kicker">2016 · THE FAMILY FEED</p><h2 id="feed-intro-title">Check before you share.</h2>
          <p class="feed-goal">Your family group chat is about to share these. Stop the false ones.</p>
          <p class="feed-intro-copy" data-intro-copy></p>
          <div class="feed-actions"><button type="button" data-start>Open the feed</button><button class="feed-quiet" type="button" data-skip>Skip intro</button></div>
        </section>
        <section class="feed-play" data-play hidden aria-label="Feed check">
          <div class="feed-goal feed-goal--sticky">Your family group chat is about to share these. Stop the false ones.</div>
          <div class="feed-meters"><label>Truth <meter data-truth min="0" max="100" value="50">50</meter></label><span>Score <strong data-score>0 / 6</strong></span><span data-count>Post 1 of 6</span></div>
          <ul class="feed-list" aria-label="Posts waiting to be checked"><li><article class="feed-card" data-card tabindex="0"></article></li></ul>
          <div class="feed-status" data-status role="status" aria-live="polite"></div>
        </section>
        <section class="feed-end" data-end hidden tabindex="-1" aria-labelledby="feed-end-title"></section>
        <aside class="feed-debug" data-debug hidden aria-label="Scene debug controls"><span>Debug</span><button type="button" data-force-win>Force win</button><button type="button" data-force-fail>Force fail</button><button type="button" data-reveal>Reveal all</button></aside>
      </div>`;

    const $ = (selector) => root.querySelector(selector);
    const el = { intro: $("[data-intro]"), introCopy: $("[data-intro-copy]"), play: $("[data-play]"), card: $("[data-card]"), truth: $("[data-truth]"), score: $("[data-score]"), count: $("[data-count]"), status: $("[data-status]"), end: $("[data-end]"), debug: $("[data-debug]") };
    const timers = new Set();
    const listeners = [];
    let posts = shuffled(TEXT.posts);
    let index = 0;
    let score = 0;
    let truthEarned = 0;
    let phase = "intro";
    let currentVerdict = null;
    let currentFlagged = false;
    let completed = false;
    let destroyed = false;
    let typingTimer = 0;
    let revealed = false;
    let pinguUnsub = null;
    const initialTruth = Number(ctx.state.truth) || 0;
    const initialTrust = Number(ctx.state.trust) || 0;
    const taughtTells = new Set();

    const later = (fn, ms) => {
      const id = window.setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
      timers.add(id);
      return id;
    };
    const on = (target, event, fn) => { target.addEventListener(event, fn); listeners.push(() => target.removeEventListener(event, fn)); };
    const mood = (value) => getPingu()?.setMood?.(value);
    const say = (value) => getPingu()?.say?.(value, 4200);

    function typeIntro() {
      const copy = TEXT.intro[1];
      if (reduceMotion()) { el.introCopy.textContent = copy; return; }
      let n = 0;
      typingTimer = window.setInterval(() => {
        if (destroyed) return;
        el.introCopy.textContent = copy.slice(0, ++n);
        if (n >= copy.length) { clearInterval(typingTimer); typingTimer = 0; }
      }, 18);
    }
    function begin() {
      if (phase !== "intro") return;
      phase = "play"; el.intro.hidden = true; el.play.hidden = false;
      renderPost(); el.truth.value = initialTruth;
      $("[data-highlight]")?.focus();
    }
    function renderPost() {
      if (index >= posts.length) { finishRound(); return; }
      currentVerdict = null; currentFlagged = false;
      const post = posts[index];
      if (!post.truth && !taughtTells.has(post.tell)) {
        taughtTells.add(post.tell);
        getPingu()?.say?.(`First clue: ${post.tell}.`, 3600);
      }
      el.count.textContent = `Post ${index + 1} of ${posts.length}`;
      el.card.innerHTML = `
        <div class="feed-breaking"><span>BREAKING</span><span>FAMILY CHAT · ${String(index + 1).padStart(2, "0")}</span></div>
        <div class="feed-author"><span class="feed-author__face" aria-hidden="true">${post.avatar}</span><span><strong>${post.name}</strong><small>${post.source}</small></span><span class="feed-share-count">↗ ${post.shares.toLocaleString()}</span></div>
        <h2 class="feed-headline">${post.headline.replace(post.phrase, `<span data-clue>${post.phrase}</span>`)}</h2>
        <div class="feed-actions"><button type="button" class="feed-button" data-share>Share</button><button type="button" class="feed-button feed-button--flag" data-flag>Flag</button><button type="button" class="feed-button feed-button--quiet" data-highlight aria-pressed="false">Highlight clues</button></div>
        <details class="feed-source"><summary>Check source</summary><div><p><b>Source:</b> ${post.source}</p><p><b>Date:</b> ${post.date}</p><p><b>Clue:</b> ${post.clue}</p></div></details>
        <div class="feed-spread" data-spread-wrap ${post.truth ? "hidden" : ""}><label for="spread-meter">Spread in the family chat</label><progress id="spread-meter" data-spread max="8000" value="0">0%</progress></div>
        <p class="feed-verdict" data-verdict role="status" aria-live="polite"></p>`;
      const share = $("[data-share]"), flag = $("[data-flag]"), highlighter = $("[data-highlight]"), details = $("details");
      on(share, "click", () => decide("share")); on(flag, "click", () => decide("flag"));
      on(highlighter, "click", () => toggleHighlight(highlighter));
      on(details, "toggle", () => {
        if (!details.open || details.dataset.counted) return;
        details.dataset.counted = "true"; truthEarned = Math.min(10, truthEarned + 2);
        el.truth.value = clamp(initialTruth + truthEarned, 0, 100);
        ctx.setState({ truth: el.truth.value });
        el.status.textContent = "You checked the source. Truth +2.";
      });
      const article = el.card;
      on(article, "pointerover", () => markClue());
      on(article, "focusin", () => markClue());
      on(article, "keydown", (event) => {
        if (event.key === "Escape" && details.open) details.open = false;
      });
      startSpread(post);
    }
    function markClue() {
      const phrase = el.card.querySelector("[data-clue]");
      if (!phrase || phrase.tagName === "MARK") return;
      const mark = document.createElement("mark"); mark.textContent = phrase.textContent;
      phrase.replaceWith(mark);
    }
    function toggleHighlight(button) {
      revealed = !revealed; button.setAttribute("aria-pressed", String(revealed));
      el.card.classList.toggle("has-clues", revealed);
      if (revealed) markClue();
      else {
        const mark = el.card.querySelector("mark");
        if (mark) { const span = document.createElement("span"); span.dataset.clue = ""; span.textContent = mark.textContent; mark.replaceWith(span); }
      }
    }
    function startSpread(post) {
      if (post.truth) return;
      const bar = $("[data-spread]");
      const started = Date.now();
      const tick = () => {
        if (destroyed || phase !== "play" || index >= posts.length || currentVerdict || currentFlagged) return;
        const elapsed = Math.min(8000, Date.now() - started);
        bar.value = elapsed;
        if (elapsed >= 6000) mood("scared");
        if (elapsed >= 8000) { score = Math.max(0, score - 1); el.score.textContent = `${score} / 6`; el.status.textContent = "It spread before anyone checked. −1 point."; mood("sad"); showVerdict("It spread before anyone checked.", false); later(nextPost, 1000); }
        else later(tick, 100);
      };
      later(tick, 100);
    }
    function decide(action) {
      if (phase !== "play" || currentVerdict) return;
      const post = posts[index];
      const correct = (post.truth && action === "share") || (!post.truth && action === "flag");
      currentVerdict = true;
      if (correct) {
        score += 1; el.score.textContent = `${score} / 6`; mood("happy");
        showVerdict(post.truth ? "Good check. This story has a named source." : `Good catch. ${post.tell}.`, true);
        if (!post.truth) currentFlagged = true;
      } else if (!post.truth) {
        mood(action === "share" ? "angry" : "sad");
        ctx.setState({ trust: clamp((Number(ctx.state.trust) || 0) - (action === "share" ? 5 : 2), 0, 100) });
        showVerdict(action === "share" ? "It spread. Check the source before sharing." : "This one was false; flagging it was right.", false);
      } else {
        mood("sad");
        const nextTruth = clamp((Number(ctx.state.truth) || 0) - 1, 0, 100);
        ctx.setState({ truth: nextTruth });
        el.truth.value = nextTruth;
        showVerdict("You silenced a true story. Check its source next time.", false);
      }
      later(nextPost, 1200);
    }
    function showVerdict(message, positive) {
      const verdict = $("[data-verdict]"); verdict.textContent = message;
      verdict.classList.toggle("is-good", positive);
      el.status.textContent = message;
    }
    function nextPost() { if (phase !== "play") return; index += 1; renderPost(); }
    function finishRound() {
      if (phase === "end") return;
      phase = "end";
      const trustDelta = score >= 5 ? 5 : score <= 2 ? -10 : 0;
      const truthDelta = score >= 5 ? 10 : 0;
      el.play.hidden = true; el.end.hidden = false;
      const lines = posts.map((post, i) => `<li><b>${i + 1}. ${post.truth ? "True" : "False"}:</b> ${post.headline}<span>${post.tell}</span></li>`).join("");
      el.end.innerHTML = `<p class="feed-kicker">THE CHECK</p><h2 id="feed-end-title">Check before you share.</h2><p class="feed-end-score">You got ${score} of 6 right.${trustDelta ? ` Trust ${trustDelta > 0 ? "+" : ""}${trustDelta}.` : ""}${truthDelta ? ` Truth +${truthDelta}.` : ""}</p><h3>What each post showed</h3><ol class="feed-summary">${lines}</ol><div class="feed-memory"><h3>Three things to remember</h3><ul>${TEXT.card.facts.map(([fact, source]) => `<li>${fact}<cite>${source}</cite></li>`).join("")}</ul></div><div class="feed-actions"><button type="button" data-retry>Try again</button><button type="button" data-continue>Continue to 2020</button></div>`;
      on($("[data-retry]"), "click", reset);
      on($("[data-continue]"), "click", () => complete(trustDelta, truthDelta));
      el.end.focus();
      mood(score >= 5 ? "happy" : "sad");
    }
    function complete(trustDelta = score >= 5 ? 5 : score <= 2 ? -10 : 0, truthDelta = score >= 5 ? 10 : 0) {
      if (completed) return; completed = true;
      const state = { trust: clamp((Number(ctx.state.trust) || 0) + trustDelta, 0, 100), truth: clamp((Number(ctx.state.truth) || 0) + truthDelta, 0, 100) };
      ctx.complete({ state, flags: { checkedFeed2016: true }, card: { title: "Check before you share.", body: "You checked the source, date, and clue before deciding what to share." } });
    }
    function reset() {
      timers.forEach(clearTimeout); timers.clear();
      ctx.setState({ truth: initialTruth, trust: initialTrust });
      el.truth.value = initialTruth;
      posts = shuffled(TEXT.posts); index = 0; score = 0; truthEarned = 0; phase = "play"; completed = false; currentVerdict = null;
      el.score.textContent = "0 / 6"; el.end.hidden = true; el.play.hidden = false; renderPost();
      root.querySelector("[data-highlight]")?.focus();
    }
    function debugWin() { if (phase === "intro") begin(); score = 5; index = posts.length; finishRound(); }
    function debugFail() { if (phase === "intro") begin(); score = 0; index = posts.length; finishRound(); }
    function revealAll() { if (phase === "intro") begin(); root.querySelectorAll("details").forEach((details) => { details.open = true; }); markClue(); }
    function pinguHint() {
      if (phase === "end") return say("Check the source before you share.");
      const post = posts[index];
      if (!post) return say("Read each source and date before you choose.");
      say(post.truth ? "Look for the named source and the date." : `Look for this tell: ${post.tell}.`);
    }
    on($("[data-start]"), "click", begin); on($("[data-skip]"), "click", begin);
    on($("[data-force-win]"), "click", debugWin); on($("[data-force-fail]"), "click", debugFail); on($("[data-reveal]"), "click", revealAll);
    pinguUnsub = ctx.bus?.on?.("pinguClick", pinguHint) ?? null;
    if (isDebug()) el.debug.hidden = false;
    typeIntro(); mood("happy");
    const debugApi = { forceWin: debugWin, forceFail: debugFail, revealAll, snapshot: () => ({ phase, index, score, truthEarned, timers: timers.size }) };
    if (isDebug()) window.__scene2016 = debugApi;
    function teardown() {
      if (destroyed) return; destroyed = true;
      clearInterval(typingTimer); timers.forEach(clearTimeout); timers.clear();
      listeners.splice(0).forEach((off) => off()); pinguUnsub?.(); pinguUnsub = null;
      if (window.__scene2016 === debugApi) delete window.__scene2016;
      root.classList.remove("scene-2016"); cleanupScene = () => {};
    }
    cleanupScene = teardown;
  },
  onComplete() { getPingu()?.setMood?.("happy"); getPingu()?.pulse?.(); },
  unmount() { cleanupScene(); },
};
