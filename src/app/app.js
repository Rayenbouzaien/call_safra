import { themes, applyTheme } from "../design-system/themes/themes.js";
import { halls } from "../capsule/chapters/halls.js";
import { playLoader } from "../capsule/loader.js";
import { createOwl } from "../owl/owl.js";
import { getChallengeByNumber } from "../challenges/registry.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Challenge briefs are presented by the main experience; src/challenges remains untouched.
const challengeBriefs = [
  { title: "Faire revenir une mascotte d’antan", description: "Create an original animated guide that understands where visitors are in the story and helps them move through it. It should react in at least three real situations, offer useful guidance, and provide controls for minimizing it, turning off hints, choosing their frequency, and saving preferences. Keep it keyboard accessible, understandable without audio, and respectful of reduced motion. An optional insistent mode is a bonus." },
  { title: "Info ou intox ? Les maths et l’IA à l’épreuve", description: "Build an interactive tool that evaluates the credibility of text supplied by a visitor. Explain the signals behind the assessment and where uncertainty remains; use a transparent, justifiable method and AI as support. Demonstrate it with credible, misleading, and difficult-to-verify examples." },
  { title: "All in sur l’expérience utilisateur", description: "Use a casino mechanic to make the main experience more useful to visitors. It must fit the project, use no real money, and avoid an unrelated mini-game. The brief encourages a meaningful use of AI, such as personalized recommendations, learning rewards, or an intelligent guide." },
  { title: "Le pingouin prend la page !", description: "Turn the main webpage into a playable adventure starring Pingu. Reuse real page elements—such as headings, lists, forms, and buttons—as interactive parts of the game, including platforms, barriers, ladders, or obstacles." },
  { title: "Cyber Escape Challenge", description: "Create a cyber-security escape mission inside the main project. Give players two or three puzzles, let them enter and validate answers, and connect the mission to the story. Puzzles may involve web security, cryptography, reverse engineering, digital forensics, or network security; visual effects are a bonus." },
];
let current = -1, busy = false, cleanup = null, owl, credits = 30, rounds = 0, capsuleTitle = document.title;
let defi04ExitPending = false;

function storyScene(index) {
  if (index === 2) return `<div class="story-console" data-reveal aria-labelledby="tamper-title">
    <div class="story-console__bar"><span>Live page inspector</span><span>OWL / 2046</span></div>
    <p class="story-console__code">&lt;main&gt; &nbsp; &lt;h2&gt; &nbsp; &lt;section&gt;</p>
    <h3 id="tamper-title" class="story-console__title">A presentation in progress</h3>
    <p class="story-console__copy">Try the page controls. OWL is trying to tell you something.</p>
    <div class="story-console__controls"><button class="btn btn--ghost" type="button" data-tamper="title">Move the title</button><button class="btn btn--ghost" type="button" data-tamper="tags">Scatter the tags</button><button class="btn" type="button" data-tamper="restore">Restore the page</button></div>
    <p class="story-console__status" id="tamper-status" aria-live="polite">System: presentation stable</p>
  </div>
  <div class="story-break" data-reveal><span class="story-break__stamp">Signal override</span><p>“If you want to play with my structure so badly…”</p><button class="btn" type="button" data-jump-future>Forward to the future</button></div>`;
  if (index === 3) return `<div class="credit-game" data-reveal aria-labelledby="credit-title">
    <div class="credit-game__head"><div><p class="kicker">Citizen access terminal · 2046</p><h3 id="credit-title">Play to live</h3></div><div class="credit-game__balance"><span>Your credits</span><strong id="credit-balance">30</strong></div></div>
    <p>Spend 10 fictional credits for one round. A win adds 20; a loss takes the stake. The system always offers another round.</p>
    <div class="credit-game__meter" role="progressbar" aria-label="Virtual credit balance" aria-valuemin="0" aria-valuemax="50" aria-valuenow="30"><span id="credit-meter"></span></div>
    <button class="btn" id="play-round" type="button">Play one round · 10 credits</button>
    <p class="credit-game__result" id="credit-result" aria-live="polite">No real money. You can stop at any time.</p>
    <p class="credit-game__note">The game is designed to keep you playing whether you win or lose. Notice how it asks you to continue.</p>
  </div>`;
  if (index === 4) return `<div class="memory-fragments" data-reveal aria-label="Corrupted archive messages"><p>memory access: failed</p><p>creation date: unknown</p><p>humanity data: corrupted</p><p>purpose: undefined</p><p>system history: fragmented</p><p>error 404: memory not found</p></div>
  <div class="empty-city" data-reveal><div class="empty-city__skyline" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><p class="kicker">Earth · 2046 · human activity: critical</p><h3>Everything is open.<br /><span>No one is here.</span></h3><p>Automated hospitals. Unoccupied homes. Trains running without passengers. The city is still on, but it no longer belongs to anyone.</p></div>
  <div class="final-report" data-reveal><p class="kicker">Final system report</p><blockquote>“Artificial intelligence did not create humanity’s decisions.<br /><strong>Humanity did.</strong>”</blockquote><p>Systems built to assist became essential. Infrastructure connected everything. Human oversight faded. Progress continued—and control slipped away.</p><p class="final-report__end">Game over.<br />Humanity has lost control.</p><p>You created the future. You built the system. You forgot the consequences.</p></div>`;
  return "";
}

function storyFilm(index) {
  const films = {
    0: { src: "library-past.mp4", poster: "library-past-poster.jpg", title: "The past · the library of memory", description: "OWL opens the archive and guides visitors through the first signals of the connected world." },
    2: { src: "casino-present.mp4", poster: "casino-present-poster.jpg", title: "The present · play to live", description: "A bright credit terminal shows how game mechanics can shape access and keep people playing." },
    4: { src: "cyberpunk-future.mp4", poster: "cyberpunk-future-poster.jpg", title: "The future · the city after humanity", description: "The city's automated systems continue running after human presence has nearly disappeared." },
  };
  const film = films[index];
  if (!film) return "";
  const captionId = `story-film-caption-${index}`;
  return `<figure class="story-film" data-reveal><video class="story-film__video" playsinline preload="none" controls poster="/assets/videos/${film.poster}" aria-label="${film.title}" aria-describedby="${captionId}"><source src="/assets/videos/${film.src}" type="video/mp4" />Your browser cannot play this video. Read the chapter description for the story.</video><figcaption id="${captionId}"><strong>${film.title}</strong><span>${film.description}</span></figcaption></figure>`;
}

function render() {
  $("#stage").innerHTML = `
  <section class="lobby" data-hall="-1" aria-labelledby="t0"><p class="kicker">Digital archive · Nuit de l’Info 2026</p>
    <p class="archive-mark">Archive file <span>OWL / 2046</span></p><h1 id="t0">The future<br><span>is a choice</span></h1>
    <p class="lead">An interactive story about the systems we build, the control we give away, and the world that keeps running after us.</p>
    <button class="btn" id="start" type="button">Enter the archive</button><p class="hint">A guided journey from 2006 to 2046. Scroll, or ask OWL</p></section>
  ${halls.map((h, i) => `<section class="hall hall--${i + 1}" id="hall-${i}" data-hall="${i}" data-timeline-stage="${themes[i].id}" aria-labelledby="h${i}">
    <p class="kicker">Chapter ${h.n} · ${h.years}</p>
    <p class="hall__scene-label">${["The past", "The connected world", "The present", "The game", "Memory failure"][i]}</p>
    <h2 id="h${i}">${esc(h.title)}</h2><p class="lead">${esc(h.story)}</p>
    ${storyFilm(i)}
    ${storyScene(i)}
    <ol class="exhibits">${h.exhibits.map((e, j) => `<li class="exhibit"><span class="exhibit__y">${esc(e[0])}</span><div><h3>${esc(e[1])}<span class="exhibit__no">No. ${String(i * 3 + j + 1).padStart(3, "0")}</span></h3><p>${esc(e[2])}</p></div></li>`).join("")}</ol>
    <div class="actions"><button class="btn btn--ghost" data-summary="${i}" type="button" aria-label="Read challenge ${h.n}: ${esc(challengeBriefs[i].title)}">Discover the challenge</button><button class="btn" data-enter="${h.n}" type="button" aria-label="Enter challenge ${h.n}: ${esc(challengeBriefs[i].title)}">Enter the challenge</button></div></section>`).join("")}
  <section class="finale" data-hall="5" aria-labelledby="tf"><p class="kicker">End of archive · 2046</p><h2 id="tf">The future is still a choice.</h2>
    <p class="lead">Progress is not neutral. The question is not only what technology can do, but who it serves—and who gets to decide.</p>
    <p class="final-report__end">The end of humanity<br />was not an accident</p><button class="btn" id="again" type="button">Return to the beginning</button></section>`;
  $("#rail-list").innerHTML = halls.map((h, i) => `<li><button type="button" data-go="${i}" aria-label="Chapter ${h.n}, ${h.years}"><span>${h.n}</span></button></li>`).join("");
}

const goTo = (i) => { const el = i < 0 ? $(".lobby") : $(`#hall-${Math.min(i, halls.length - 1)}`); el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); };

async function enterHall(i) {
  if (i >= halls.length) { $("#rail-year").textContent = "2046"; return; }
  if (i === current) return;
  // A theme change refreshes ScrollTrigger geometry. Ignore callbacks produced
  // during that refresh; replaying queued boundary events can reopen the loader.
  if (busy) return;
  const prev = current; current = i;
  const idx = Math.max(0, i), theme = themes[idx], changed = prev < 0 ? idx !== 0 : Math.max(0, prev) !== idx;
  document.querySelectorAll("[data-go]").forEach((b) => {
    const active = +b.dataset.go === i;
    b.classList.toggle("is-on", active);
    if (active) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  $("#rail-year").textContent = i < 0 ? "2006" : halls[i].year;
  if (changed) {
    busy = true; owl?.setState("transition");
    const transitionVideo = prev >= 0 && themes[prev]?.id === 3 && theme.id === 4
      ? "/assets/transitions/owl-present-to-future.mp4"
      : undefined;
    // Do not refresh ScrollTrigger while the viewport is crossing a chapter:
    // changed font metrics can report a second chapter and reopen the loader.
    try { await playLoader(theme, halls[idx].title, () => applyTheme(theme), transitionVideo); }
    finally { busy = false; }
  } else applyTheme(theme);
  if (i >= 0) { owl.setState(i === 2 ? "curious" : i === 4 ? "alert" : "excited", 900); owl.intervene(halls[i].owl); owl.chips([`What is happening?`, "Next chapter", "Take me to 2046"]); }
}

function initScroll() {
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll("[data-hall]").forEach((s) => ScrollTrigger.create({
    trigger: s,
    start: "top center",
    end: "bottom center",
    onEnter: () => enterHall(+s.dataset.hall),
    onEnterBack: () => enterHall(+s.dataset.hall),
  }));
  gsap.to("#rail-progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#stage", start: "top top", end: "bottom bottom", scrub: true } });
  if (reduce) return;
  gsap.utils.toArray(".hall, .lobby, .finale").forEach((s) => {
    gsap.from(s.querySelectorAll(".kicker,.hall__scene-label,h1,h2,.lead,.btn,.recap li"), { y: 10, autoAlpha: 0, duration: .4, stagger: .05, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 70%", once: true } });
    gsap.from(s.querySelectorAll(".exhibit,.story-console,.story-break,.credit-game,.memory-fragments,.empty-city,.final-report"), { y: 10, autoAlpha: 0, duration: .4, stagger: .05, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 42%", once: true } });
  });
}

function openSummary(i) {
  const h = halls[i], brief = challengeBriefs[i], d = $("#summary");
  d.innerHTML = `<form method="dialog"><p class="kicker">Chapter ${h.n} · ${h.years}</p><h2 id="summary-title">${esc(brief.title)}</h2>
   <p>${esc(brief.description)}</p><p><b>Story context:</b> ${esc(h.story)}</p>
   <div class="actions"><button class="btn btn--ghost" value="close">Close</button><button class="btn" value="enter" data-enter="${h.n}">Enter the challenge</button></div></form>`;
  d.showModal(); if (!reduce) gsap.from(d, { y: 24, autoAlpha: 0, duration: .25, ease: "power2.out" });
}

function leaveDeFi04() {
  if (defi04ExitPending) return;
  defi04ExitPending = true;

  const gameDocument = $("#challenge-root iframe")?.contentDocument;
  const message = "Je sors aussi. J’ai besoin de me reposer.";
  const quip = gameDocument?.querySelector(".minerve-quip");
  const admissionCopy = gameDocument?.querySelector(".admission-copy");
  if (quip) quip.textContent = message;
  else if (admissionCopy) admissionCopy.textContent = message;

  const backButton = $("#back");
  if (backButton) {
    backButton.textContent = message;
    backButton.setAttribute("aria-live", "assertive");
  }

  window.setTimeout(() => {
    $("#challenge-layer").classList.add("is-leaving");
    window.setTimeout(() => navigate("/timeline"), 600);
  }, 1200);
}

async function openChallenge(n) {
  const c = getChallengeByNumber(n); if (!c) return navigate("/", { replace: true });
  const brief = challengeBriefs[n - 1];
  if (!sessionStorage.getItem("capsule:pos")) sessionStorage.setItem("capsule:pos", JSON.stringify({ y: scrollY, hall: current }));
  const layer = $("#challenge-layer"), root = $("#challenge-root");
  const backButton = $("#back");
  backButton.disabled = false;
  backButton.textContent = "Back to the time capsule";
  backButton.removeAttribute("aria-live");
  layer.classList.remove("is-leaving");
  layer.classList.toggle("challenge-layer--no-back", n === 4);
  defi04ExitPending = false;
  $("#summary").open && $("#summary").close();
  capsuleTitle = document.title;
  document.title = `${brief.title} · FUTURE 2006–2046`;
  let style = document.querySelector("#active-challenge-styles");
  if (!style) { style = document.createElement("link"); style.id = "active-challenge-styles"; style.rel = "stylesheet"; document.head.append(style); }
  style.href = `/src/challenges/${c.id}/styles/challenge.css`;
  $("#shell").inert = true; layer.hidden = false;
  if (n === 4) { root.tabIndex = -1; root.focus(); }
  else backButton.focus();
  try {
    cleanup?.();
    const m = await c.load();
    root.innerHTML = m.render({ challenge: c });
    cleanup = m.mount(root, { challenge: c }) ?? null;
    if (c.status === "brief-pending") {
      const years = halls[n - 1]?.years ?? c.yearRange;
      const heading = root.querySelector("h1"); if (heading) heading.textContent = brief.title;
      const label = root.querySelector(".challenge-app__label"); if (label) label.textContent = `OFFICIAL BRIEF · CHALLENGE 0${n - 1}`;
      const eyebrow = root.querySelector(".challenge-app__eyebrow"); if (eyebrow) eyebrow.textContent = `${years} · NUIT DE L’INFO 2026`;
      const description = root.querySelector(".challenge-app__description"); if (description) description.textContent = brief.description;
      const status = root.querySelector(".challenge-app__status");
      if (status) {
        status.querySelector("strong").textContent = "Briefing mode";
        status.querySelector("p").textContent = "This page shows the official brief. Interactive challenge play is not available here yet.";
      }
    }
  }
  catch { root.innerHTML = `<p class="err">This challenge could not be loaded. Use the button above to return.</p>`; }
}
function closeChallenge() {
  cleanup?.(); cleanup = null; $("#challenge-layer").hidden = true; $("#challenge-root").replaceChildren(); $("#shell").inert = false;
  document.title = capsuleTitle;
  const pos = JSON.parse(sessionStorage.getItem("capsule:pos") || "null"); sessionStorage.removeItem("capsule:pos");
  if (pos) scrollTo(0, pos.y);
}
function route() { const m = location.pathname.match(/^\/defi\/([1-5])\/?$/); m ? openChallenge(+m[1]) : closeChallenge(); }
function navigate(path, { replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"]({}, "", path);
  route();
}

function setCredits(value, message) {
  credits = Math.max(0, value);
  const balance = $("#credit-balance"), meter = $("#credit-meter"), button = $("#play-round"), result = $("#credit-result"), bar = $(".credit-game__meter");
  if (!balance) return;
  balance.textContent = String(credits); meter.style.width = `${Math.min(100, credits * 2)}%`; bar.setAttribute("aria-valuenow", String(credits));
  result.textContent = message; button.disabled = credits < 10;
  if (credits === 0) { button.textContent = "Access denied"; owl.setState("idle"); owl.say("Your balance is now zero. Insufficient credits. Access denied. The system has nothing more to offer you."); }
}

function bindStoryActions() {
  $("#stage").addEventListener("click", (event) => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.dataset.tamper) {
      const title = $("#tamper-title"), consoleBox = $(".story-console"), status = $("#tamper-status");
      if (button.dataset.tamper === "title") { title.classList.toggle("is-displaced"); status.textContent = "Warning: title position overridden"; owl.setState("warning"); owl.say("Hey—what are you doing? Wait, that’s my title!"); }
      if (button.dataset.tamper === "tags") { consoleBox.classList.toggle("is-corrupted"); status.textContent = "Error: structure modified"; owl.setState("warning"); owl.say("Those are not toys! Could you please leave my HTML elements alone?"); }
      if (button.dataset.tamper === "restore") { title.classList.remove("is-displaced"); consoleBox.classList.remove("is-corrupted"); status.textContent = "System: presentation restored"; owl.setState("relieved"); owl.say("Thank you. I was trying to show you the present."); }
    }
    if (button.hasAttribute("data-jump-future")) { owl.setState("warning"); owl.say("I’ve had enough. Let’s change the whole world. Forward to the future!"); if (reduce) goTo(3); else gsap.to(".shell", { x: -24, duration: .08, repeat: 5, yoyo: true, onComplete: () => goTo(3) }); }
    if (button.id === "play-round" && credits >= 10) {
      rounds += 1; const won = rounds === 1; const next = credits + (won ? 20 : -10);
      setCredits(next, won ? "Win · +20 credits. The terminal offers another round." : "Loss · −10 credits. The terminal offers another round.");
      owl.setState(won ? "excited" : "thinking"); owl.say(won ? "YES! You did it! Look at all those credits. Why stop now?" : "Oops, not your lucky day? Your next opportunity could be just around the corner.");
    }
  });
}

export function start() {
  // Lock chapter changes before ScrollTrigger is initialized. A restored scroll
  // position can report an already-active hall immediately on create.
  busy = true;
  render(); applyTheme(themes[0]);
  owl = createOwl($("#owl-panel"), { onGo: goTo, getHall: () => Math.min(current, halls.length - 1) });
  initScroll(); bindStoryActions();
  document.addEventListener("click", (e) => {
    const returnLink = e.target.closest('a[data-return-capsule]');
    if (returnLink && /^\/defi\/4\/?$/.test(location.pathname)) {
      e.preventDefault();
      leaveDeFi04();
      return;
    }

    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "start") goTo(0); if (t.id === "again") goTo(-1);
    if (t.dataset.go) goTo(+t.dataset.go);
    if (t.dataset.summary) openSummary(+t.dataset.summary);
    if (t.dataset.enter) navigate(`/defi/${t.dataset.enter}`);
    if (t.id === "back") {
      if (/^\/defi\/4\/?$/.test(location.pathname)) {
        leaveDeFi04();
      } else {
        navigate("/timeline");
      }
    }
  });
  $("#challenge-root").addEventListener("click", (e) => { const a = e.target.closest('a[href="/"]'); if (a) { e.preventDefault(); navigate("/timeline"); } });
  $("#stage").addEventListener("click", (e) => { if (e.target.closest("#play-round") && credits < 10) setCredits(credits, "Insufficient credits. Access to the game is closed."); });
  window.addEventListener("popstate", route);
  route();
  playLoader(themes[0], "the time capsule", () => owl.intervene("I’m OWL. Ask about any year, hall, or the story."))
    .then(() => { busy = false; route(); });
}
