// FUTURE 2006–2046 · the museum. One long story told by Minerve, five eras with their own
// atmosphere, a timelapse bar, a museum map, and portals into each challenge.
import { CHAPTERS, INTRO, ENDING, YEAR_START } from "../capsule/story.js";
import { buildAtmosphere, icon } from "../capsule/atmosphere.js";
import { eraText, bindScrollText, timeWarp, portal, hidePortal } from "../capsule/fx.js";
import { createTimelapse, chapterOf } from "../capsule/timelapse.js";
import { createOwl } from "../owl/owl.js";
import { getChallengeByNumber } from "../challenges/registry.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FRAG_KEY = "future:fragments:v1";

// Official briefs, in French, keyed by challenge number (the owl guide itself answers the mascot brief).
const BRIEFS = {
  1: "Construire un outil qui évalue la crédibilité d'un texte, explique les signaux de son jugement et montre l'incertitude qui reste, avec une méthode transparente et l'IA en appui.",
  2: "Transformer la page principale en aventure jouable avec Pingu : les vrais titres, listes, formulaires et boutons deviennent plateformes, barrières, échelles ou obstacles.",
  4: "Utiliser une mécanique de casino pour rendre l'expérience plus utile, sans argent réel et sans mini-jeu hors sujet ; l'IA peut recommander, récompenser l'apprentissage ou guider.",
  5: "Une mission d'évasion en cybersécurité dans l'histoire : deux ou trois énigmes (web, cryptographie, forensique, réseau), avec saisie et validation des réponses.",
};

const state = { era: 0, seen: new Set(), anger: 0, raging: false, fragments: [], openN: 0, cleanup: null };
let owl, timelapse, atmos;

// ---------------------------------------------------------------- rendering
function chapterHTML(c) {
  const defiBlock = c.defi
    ? `<div class="crossroad__choices">
         <button class="choice choice--enter" type="button" data-enter="${c.defi}"><span class="choice__k">Entrer dans le défi</span><strong>${esc(c.defiTitle)}</strong><em>Jouer ce chapitre de l'intérieur</em></button>
         <button class="choice choice--recap" type="button" data-recap="${c.n}"><span class="choice__k">Lire le résumé</span><strong>Minerve raconte l'essentiel</strong><em>Ne rien manquer de l'histoire</em></button>
       </div>`
    : `<div class="crossroad__choices"><button class="choice choice--recap" type="button" data-recap="${c.n}"><span class="choice__k">Pas de défi ici</span><strong>Écouter Minerve</strong><em>Résumé de la décennie</em></button></div>`;
  const next = CHAPTERS[c.n];
  return `
  <section class="chapter" id="chapitre-${c.n}" data-era="${c.n}" data-chapter="${c.n}" aria-labelledby="ch${c.n}-title">
    <div class="gate">
      <p class="gate__kicker">Chapitre ${c.n} · Salle ${c.n}</p>
      <p class="gate__year" data-from="${c.n === 1 ? YEAR_START : CHAPTERS[c.n - 2].years[1]}" data-to="${c.years[0]}">${c.years[0]}</p>
      <h2 class="gate__name" id="ch${c.n}-title">${esc(c.name)}</h2>
      <p class="gate__tagline">${esc(c.tagline)} · ${c.years[0]}–${c.years[1]}</p>
      <p class="gate__scroll" aria-hidden="true">${icon("chart", "gate__arrow")} Fais défiler</p>
    </div>
    <div class="narration">
      ${c.narration.map((line, i) => `<p class="narr"><span class="narr__n">${String(i + 1).padStart(2, "0")}</span><span class="narr__t" data-fx>${esc(line)}</span></p>`).join("")}
    </div>
    <div class="gallery" aria-label="Salle ${c.n} : les pièces exposées">
      <p class="gallery__title" data-fx>Les pièces de la salle ${c.n}</p>
      <ol class="gallery__track">
        ${c.exhibits.map((e, i) => `<li><button type="button" class="piece${e.future ? " piece--future" : ""}" data-piece="${c.n}-${i}">
          <span class="piece__no">N° ${String((c.n - 1) * 10 + i + 1).padStart(3, "0")}</span>
          <span class="piece__icon">${icon(e.icon)}</span>
          <span class="piece__year">${esc(e.year)}</span>
          <strong class="piece__title">${esc(e.title)}</strong>
          <span class="piece__tag">${e.future ? "Souvenir du futur" : "Réussite réelle"}</span>
        </button></li>`).join("")}
      </ol>
    </div>
    ${c.press ? pressHTML(c) : ""}
    ${c.greed ? greedHTML(c) : ""}
    <div class="crossroad" id="crossroad-${c.n}">
      <p class="crossroad__kicker" data-fx>Fin du chapitre ${c.n}</p>
      <h3 class="crossroad__title">Que veux-tu faire ?</h3>
      ${defiBlock}
      <div class="recap" id="recap-${c.n}" hidden>${c.recap.map((l) => `<p class="recap__line">${esc(l)}</p>`).join("")}</div>
      ${next ? `<button class="crossroad__next" type="button" data-go="${next.n}">Continuer vers ${next.years[0]} · ${esc(next.name)} ↓</button>` : `<button class="crossroad__next" type="button" data-go="end">Vers la fin de l'histoire ↓</button>`}
    </div>
  </section>`;
}

function pressHTML(c) {
  return `<div class="press" id="press">
    <p class="press__kicker" data-fx>Interrogatoire</p>
    <p class="press__intro">${esc(c.press.intro)}</p>
    <div class="press__meter" role="meter" aria-label="Colère de Minerve" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><span></span></div>
    <div class="press__buttons">${c.press.buttons.map((b, i) => `<button type="button" class="press__btn" data-press="${i}">${esc(b)}</button>`).join("")}</div>
    <p class="press__truth" id="press-truth" aria-live="assertive"></p>
  </div>`;
}

function greedHTML(c) {
  return `<div class="greed" id="greed">
    <p class="greed__label">Valeur de l'attention mondiale</p>
    <p class="greed__counter"><span id="greed-count">0</span> <small>crédits</small></p>
    ${c.greed.map((l) => `<p class="greed__line" data-fx>${esc(l)}</p>`).join("")}
    <button type="button" class="choice choice--enter greed__go" data-go="4" data-frag="3"><span class="choice__k">Minerve te pousse</span><strong>« Va donc jouer. »</strong><em>Direction le grand casino, 2031</em></button>
  </div>`;
}

function render() {
  $("#stage").innerHTML = `
    <section class="hero" data-era="1" aria-labelledby="hero-title">
      <p class="hero__kicker">Musée des réussites de l'humanité · Nuit de l'Info 2026</p>
      <h1 class="hero__title" id="hero-title"><span>FUTURE</span><span>2006 — 2046</span></h1>
      <p class="hero__lead">Quarante ans d'inventions, de découvertes et d'erreurs, racontés par une chouette qui a perdu la mémoire.</p>
      <div class="hero__actions"><button class="btn btn--gold" type="button" data-go="1">Commencer le voyage</button><button class="btn btn--ghost" type="button" id="hero-plan">Parcourir le musée</button></div>
    </section>
    ${CHAPTERS.map(chapterHTML).join("")}
    <section class="ending" id="fin" data-era="5" aria-labelledby="end-title">
      <p class="ending__kicker">Dernier fragment · 2046</p>
      <div class="ending__crystal" aria-hidden="true">${CHAPTERS.map((c) => `<span class="ending__shard" data-shard="${c.n}">${icon("shard")}</span>`).join("")}</div>
      <h2 class="ending__title" id="end-title">Le futur se façonne</h2>
      <div class="ending__lines">${ENDING.map((l) => `<p class="ending__line">${esc(l)}</p>`).join("")}</div>
      <div class="ending__actions"><button class="btn btn--gold" type="button" data-go="1">Revoir le voyage</button><button class="btn btn--ghost" type="button" id="end-plan">Parcourir le musée</button></div>
    </section>`;
  $(".warp__streaks").innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="--a:${i * 10}deg"></i>`).join("");
}

// ---------------------------------------------------------------- eras
function setEra(n, { warp = true } = {}) {
  if (n === state.era) return;
  const from = state.era;
  state.era = n;
  const apply = () => {
    document.documentElement.dataset.era = n;
    atmos.layers.forEach((l) => gsap.to(l, { autoAlpha: Number(l.dataset.era) === n ? 1 : 0, duration: reduce ? 0 : 0.9, ease: "power2.inOut" }));
    atmos.particles.setEra(n);
    owl.setEra(n);
    const c = CHAPTERS[n - 1];
    $("#topbar-chapter").textContent = `Chapitre ${c.n} · ${c.name} · ${c.years[0]}–${c.years[1]}`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#111");
  };
  if (warp && from && !reduce) { timeWarp($("#warp"), from, n); setTimeout(apply, 450); } else apply();
  if (!state.seen.has(n)) {
    state.seen.add(n);
    const c = CHAPTERS[n - 1];
    setTimeout(() => owl.say(c.enter, { mood: n === 3 ? "angry" : n === 4 ? "mocking" : "excited", chips: chipsFor(n) }), warp && from ? 1300 : 300);
  }
}

function chipsFor(n) {
  const c = CHAPTERS[n - 1];
  return [
    ["Résume-moi", () => owl.say(c.recap.join(" "), { mood: "calm" })],
    ...(c.defi ? [["Le défi", () => openChallenge(c.defi)]] : []),
    ...(CHAPTERS[n] ? [["Chapitre suivant", () => goTo(n + 1)]] : [["La fin", () => goTo("end")]]),
  ];
}

// ---------------------------------------------------------------- navigation
function goTo(target) {
  const el = target === "end" ? $("#fin") : typeof target === "number" ? $(`#chapitre-${target}`) : $(target);
  if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY;
  gsap.to(window, { scrollTo: { y, autoKill: false }, duration: reduce ? 0 : 1.4, ease: "power3.inOut", overwrite: true });
}

function jumpToYear({ chapter, year }) {
  const section = $(`#chapitre-${chapter}`);
  if (!section) return;
  const c = CHAPTERS[chapter - 1];
  const t = Math.min(1, Math.max(0, (year - c.years[0]) / (c.years[1] - c.years[0] + 1)));
  const top = section.offsetTop + t * Math.max(0, section.offsetHeight - innerHeight);
  gsap.to(window, { scrollTo: { y: top, autoKill: false }, duration: reduce ? 0 : 1.1, ease: "power3.inOut", overwrite: true });
}

// ---------------------------------------------------------------- fragments
function loadFragments() { try { state.fragments = JSON.parse(sessionStorage.getItem(FRAG_KEY) || "[]"); } catch { state.fragments = []; } }
function gainFragment(n) {
  if (state.fragments.includes(n)) return;
  state.fragments.push(n);
  try { sessionStorage.setItem(FRAG_KEY, JSON.stringify(state.fragments)); } catch { /* ignore */ }
  timelapse.setFragments(state.fragments);
  timelapse.pulseFragment(n);
  if (!reduce) {
    const shard = document.createElement("span");
    shard.className = "flying-shard";
    shard.innerHTML = icon("shard");
    document.body.append(shard);
    const target = $(`[data-frag="${n}"]`).getBoundingClientRect();
    gsap.fromTo(shard, { left: innerWidth / 2, top: innerHeight / 2, scale: 3, rotation: 0 }, { left: target.left, top: target.top, scale: 1, rotation: 360, duration: 1.1, ease: "power3.inOut", onComplete: () => shard.remove() });
  }
}

// ---------------------------------------------------------------- scroll story
function initScroll() {
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText, ScrambleTextPlugin, TextPlugin, Draggable);
  bindScrollText();
  // Web fonts change line heights: measure the pins again once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // Hero title
  if (!reduce) {
    const split = SplitText.create(".hero__title span", { type: "chars" });
    gsap.from(split.chars, { yPercent: 120, autoAlpha: 0, rotationX: -80, duration: 1, stagger: 0.04, ease: "power4.out", delay: 0.3 });
    gsap.to(".hero__title", { yPercent: 40, autoAlpha: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  CHAPTERS.forEach((c) => {
    const section = $(`#chapitre-${c.n}`);
    // Era switch + year on the timelapse
    ScrollTrigger.create({
      trigger: section, start: "top 55%", end: "bottom 55%",
      onToggle: (self) => { if (self.isActive) setEra(c.n); },
      onUpdate: (self) => timelapse.set(Math.min(c.years[1], Math.floor(c.years[0] + self.progress * (c.years[1] - c.years[0] + 1)))),
    });

    // The gate: pinned, the year rolls and the era name lands in its own style
    const gate = section.querySelector(".gate");
    const yearEl = gate.querySelector(".gate__year");
    const nameEl = gate.querySelector(".gate__name");
    if (reduce) return;
    const roll = { y: Number(yearEl.dataset.from) };
    const tl = gsap.timeline({ scrollTrigger: { trigger: gate, start: "top top", end: "+=110%", pin: true, scrub: 0.6 } });
    tl.fromTo(roll, { y: Number(yearEl.dataset.from) }, { y: c.years[0], ease: "none", onUpdate: () => { yearEl.textContent = Math.round(roll.y); } })
      .fromTo(yearEl, { scale: 0.4, autoAlpha: 0.2, filter: "blur(12px)" }, { scale: 1, autoAlpha: 1, filter: "blur(0px)", ease: "power2.out" }, 0)
      .fromTo(gate.querySelector(".gate__kicker"), { y: -40, autoAlpha: 0 }, { y: 0, autoAlpha: 1 }, 0.2)
      .fromTo(gate.querySelector(".gate__tagline"), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1 }, 0.5)
      .to(gate, { "--rip": "100%", ease: "none" }, 0);
    ScrollTrigger.create({ trigger: gate, start: "top 40%", once: true, onEnter: () => eraText(nameEl, c.n) });
    gsap.set(nameEl, { autoAlpha: 0 });

    // The gallery: pinned and browsed sideways on large screens
    const gallery = section.querySelector(".gallery");
    const track = gallery.querySelector(".gallery__track");
    gsap.matchMedia().add("(min-width: 900px)", () => {
        const dist = () => Math.max(0, track.scrollWidth - gallery.clientWidth + 80);
        // Short rooms fit on screen: no need to pin them.
        if (track.scrollWidth + 80 <= gallery.clientWidth) {
          gsap.from(track.children, { y: 80, autoAlpha: 0, scale: 0.9, stagger: 0.08, duration: 0.8, ease: "back.out(1.4)", scrollTrigger: { trigger: gallery, start: "top 70%", once: true } });
          return;
        }
        gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: gallery, start: "top top", end: () => `+=${dist() + innerHeight * 0.4}`, pin: true, scrub: 0.8, invalidateOnRefresh: true } });
        gsap.from(track.children, { y: 80, autoAlpha: 0, scale: 0.9, stagger: 0.08, duration: 0.8, ease: "back.out(1.4)", scrollTrigger: { trigger: gallery, start: "top 70%", once: true } });
    });
  });

  // Greed counter (chapter 3) runs with the scroll
  const greed = $("#greed");
  if (greed && !reduce) {
    const n = { v: 0 };
    gsap.to(n, { v: 9_874_312_559, ease: "power2.in", scrollTrigger: { trigger: greed, start: "top 80%", end: "bottom 30%", scrub: true }, onUpdate: () => { $("#greed-count").textContent = Math.round(n.v).toLocaleString("fr-FR"); } });
  }

  // Ending: the shards fly home and assemble into a crystal
  ScrollTrigger.create({ trigger: "#fin", start: "top 55%", end: "bottom bottom", onToggle: (s) => { if (s.isActive) { setEra(5, { warp: false }); timelapse.set(2046); } } });
  ScrollTrigger.create({ trigger: "#fin", start: "top 45%", once: true, onEnter: playEnding });
}

function playEnding() {
  const have = state.fragments.length;
  owl.say(have >= 5 ? ENDING[0] : `Il me manque encore ${5 - have} fragment${5 - have > 1 ? "s" : ""}… mais je crois que je me souviens de la fin.`, { mood: "excited", hold: 9000 });
  const shards = document.querySelectorAll(".ending__shard");
  if (reduce) { gsap.set(".ending__line, .ending__title", { autoAlpha: 1 }); return; }
  const tl = gsap.timeline();
  tl.from(shards, { x: () => gsap.utils.random(-500, 500), y: () => gsap.utils.random(-300, 300), rotation: () => gsap.utils.random(-360, 360), scale: 0, autoAlpha: 0, duration: 1.4, stagger: 0.12, ease: "expo.out" })
    .to(".ending__crystal", { rotation: 360, duration: 2, ease: "power2.inOut" }, "-=0.4")
    .fromTo(".ending__crystal", { filter: "drop-shadow(0 0 0 rgba(120,230,255,0))" }, { filter: "drop-shadow(0 0 40px rgba(120,230,255,.9))", duration: 0.8 }, "<1")
    .add(() => eraText($(".ending__title"), 5), "-=0.3");
  document.querySelectorAll(".ending__line").forEach((line, i) => {
    gsap.set(line, { autoAlpha: 0 });
    tl.add(() => eraText(line, i < 2 ? 5 : 1), `+=${i ? 1.6 : 0.4}`);
  });
}

// ---------------------------------------------------------------- interactions
function openRecap(n, button) {
  const box = $(`#recap-${n}`);
  if (!box.hidden) return;
  box.hidden = false;
  gainFragment(n);
  box.querySelectorAll(".recap__line").forEach((line, i) => eraText(line, n, { delay: i * 1.4 }));
  if (!reduce) gsap.from(box, { height: 0, autoAlpha: 0, duration: 0.6, ease: "power3.out" });
  button?.setAttribute("aria-expanded", "true");
  owl.say(n === 4 ? CHAPTERS[3].mock[0] : "Voilà l'essentiel. Un fragment de plus pour ma mémoire !", { mood: n === 4 ? "mocking" : "excited" });
  ScrollTrigger.refresh();
}

function showPiece(id) {
  const [cn, i] = id.split("-").map(Number);
  const c = CHAPTERS[cn - 1], e = c.exhibits[i];
  const d = $("#vitrine");
  d.dataset.era = cn;
  d.innerHTML = `<form method="dialog" class="vitrine__card">
    <span class="vitrine__icon">${icon(e.icon)}</span>
    <p class="vitrine__k">Salle ${cn} · ${esc(c.name)} · ${e.future ? "Souvenir du futur (imaginé)" : "Réussite réelle"}</p>
    <h3 id="vitrine-title" class="vitrine__title">${esc(e.year)} · ${esc(e.title)}</h3>
    <p class="vitrine__text">${esc(e.text)}</p>
    <div class="vitrine__nav">
      <button type="button" class="btn btn--ghost" data-step="-1" ${i === 0 ? "disabled" : ""}>← Pièce précédente</button>
      <button class="btn btn--gold" value="close">Fermer la vitrine</button>
      <button type="button" class="btn btn--ghost" data-step="1" ${i === c.exhibits.length - 1 ? "disabled" : ""}>Pièce suivante →</button>
    </div></form>`;
  d.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => showPiece(`${cn}-${i + Number(b.dataset.step)}`)));
  if (!d.open) d.showModal();
  if (!reduce) {
    gsap.fromTo(".vitrine__card", { scale: 0.85, rotationX: 20, autoAlpha: 0 }, { scale: 1, rotationX: 0, autoAlpha: 1, duration: 0.5, ease: "back.out(1.6)" });
    eraText($(".vitrine__title"), cn);
  }
  owl.hint(e.future ? "Ça, c'est un souvenir du futur. Personne ne peut encore le vérifier !" : "Celle-là est bien réelle. Tu peux la vérifier, date et source à l'appui.");
}

function openPlan() {
  const d = $("#plan");
  d.innerHTML = `<form method="dialog" class="plan__card">
    <header class="plan__head"><h2 id="plan-title">Plan du musée</h2><button class="btn btn--ghost" value="close">Fermer</button></header>
    <div class="plan__grid">${CHAPTERS.map((c) => `<section class="plan__room" data-era="${c.n}">
      <p class="plan__years">${c.years[0]}–${c.years[1]}</p><h3>Salle ${c.n} · ${esc(c.name)}</h3>
      <ul>${c.exhibits.map((e, i) => `<li><button type="button" data-plan-piece="${c.n}-${i}">${esc(e.year)} · ${esc(e.title)}</button></li>`).join("")}</ul>
      <div class="plan__room-actions"><button type="button" class="btn btn--ghost" data-plan-go="${c.n}">Aller à la salle</button>${c.defi ? `<button type="button" class="btn btn--gold" data-plan-enter="${c.defi}">Défi</button>` : ""}</div>
    </section>`).join("")}</div>
    <footer class="plan__foot"><button type="button" class="btn btn--ghost" id="plan-intro">Revoir l'introduction de Minerve</button><button type="button" class="btn btn--ghost" data-plan-go="end">Aller à la fin</button></footer></form>`;
  d.querySelectorAll("[data-plan-piece]").forEach((b) => b.addEventListener("click", () => { d.close(); showPiece(b.dataset.planPiece); }));
  d.querySelectorAll("[data-plan-go]").forEach((b) => b.addEventListener("click", () => { d.close(); goTo(b.dataset.planGo === "end" ? "end" : Number(b.dataset.planGo)); }));
  d.querySelectorAll("[data-plan-enter]").forEach((b) => b.addEventListener("click", (e) => { d.close(); openChallenge(Number(b.dataset.planEnter), e); }));
  $("#plan-intro").addEventListener("click", () => { d.close(); playIntro(true); });
  d.showModal();
  if (!reduce) gsap.from(".plan__room", { y: 60, autoAlpha: 0, rotationY: -25, stagger: 0.08, duration: 0.6, ease: "back.out(1.4)" });
}

// Chapter 2: the visitor presses Minerve until she tells the truth.
function press(i, button) {
  const c = CHAPTERS[1];
  if (state.raging) return;
  state.anger = Math.min(5, state.anger + 1);
  const meter = $(".press__meter");
  meter.setAttribute("aria-valuenow", String(state.anger));
  gsap.to(".press__meter span", { width: `${state.anger * 20}%`, duration: 0.4, ease: "power2.out" });
  owl.say(c.press.replies[Math.min(state.anger - 1, c.press.replies.length - 1)], { mood: "angry" });
  if (!reduce) {
    // Messing with the page: the visitor's clicks shove real elements around.
    const victims = document.querySelectorAll("#chapitre-2 .narr, #chapitre-2 .piece, #chapitre-2 .gate__name, .press__btn");
    const v = victims[Math.floor(Math.random() * victims.length)];
    gsap.to(v, { rotation: gsap.utils.random(-12, 12), x: gsap.utils.random(-40, 40), duration: 0.4, ease: "back.out(3)" });
    gsap.fromTo(button, { scale: 0.85 }, { scale: 1, duration: 0.5, ease: "elastic.out(1,0.3)" });
    gsap.fromTo("#chapitre-2", { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.2)" });
  }
  if (state.anger >= 5) outburst();
}

function outburst() {
  state.raging = true;
  const c = CHAPTERS[1];
  const truth = $("#press-truth");
  document.querySelectorAll(".press__btn").forEach((b) => { b.disabled = true; });
  const tl = gsap.timeline();
  c.press.outburst.forEach((line, i) => {
    tl.add(() => owl.say(line, { mood: "angry", hold: 4000 }), i * (reduce ? 0.1 : 3.2));
  });
  tl.add(() => {
    truth.textContent = "LA CUPIDITÉ.";
    if (!reduce) {
      gsap.fromTo(truth, { scale: 3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: "expo.out" });
      gsap.to(truth, { duration: 1.2, scrambleText: { text: "LA CUPIDITÉ.", chars: "€$¥£0123456789", speed: 0.4 } });
      gsap.fromTo("body", { "--flash": 1 }, { "--flash": 0, duration: 1.2, ease: "power2.out" });
    }
  }, reduce ? 0.2 : 3.4);
  tl.add(() => {
    document.querySelectorAll("#chapitre-2 .narr, #chapitre-2 .piece, #chapitre-2 .gate__name, .press__btn").forEach((v) => gsap.to(v, { rotation: 0, x: 0, duration: 0.6 }));
    gainFragment(2);
    goTo(3);
  }, reduce ? 0.4 : c.press.outburst.length * 3.2 + 0.6);
}

// ---------------------------------------------------------------- intro
function playIntro(force = false) {
  const intro = $("#intro");
  if (!force) { try { if (sessionStorage.getItem("future:intro")) { intro.hidden = true; return Promise.resolve(); } } catch { /* ignore */ } }
  intro.hidden = false;
  document.documentElement.classList.add("is-intro");
  const video = intro.querySelector("video");
  video.play().catch(() => {});
  const line = $("#intro-line"), next = $("#intro-next");
  let i = 0;
  const show = () => {
    gsap.killTweensOf(line);
    line.textContent = "";
    if (reduce) line.textContent = INTRO[i];
    else gsap.to(line, { duration: Math.min(2.4, INTRO[i].length * 0.03), text: { value: INTRO[i] }, ease: "none" });
    next.textContent = i === INTRO.length - 1 ? "Commencer le voyage" : "Continuer";
  };
  if (!reduce) {
    gsap.from(".intro__owl", { y: 120, scale: 0.6, autoAlpha: 0, duration: 1.2, ease: "back.out(1.4)" });
    gsap.from(SplitText.create(".intro__title", { type: "chars" }).chars, { yPercent: 100, autoAlpha: 0, stagger: 0.06, duration: 0.8, ease: "power4.out", delay: 0.4 });
  }
  show();
  return new Promise((resolve) => {
    const close = () => {
      try { sessionStorage.setItem("future:intro", "1"); } catch { /* ignore */ }
      next.onclick = null; $("#intro-skip").onclick = null;
      const done = () => { intro.hidden = true; video.pause(); document.documentElement.classList.remove("is-intro"); resolve(); };
      if (reduce) done(); else gsap.to(intro, { clipPath: "circle(0% at 90% 85%)", duration: 0.9, ease: "expo.inOut", onComplete: () => { gsap.set(intro, { clearProps: "clipPath" }); done(); } });
      owl.say("C'est parti. Fais défiler, je te suis !", { mood: "excited" });
    };
    next.onclick = () => { if (i < INTRO.length - 1) { i += 1; show(); } else close(); };
    $("#intro-skip").onclick = close;
    next.focus();
  });
}

// ---------------------------------------------------------------- challenges & bridge
function chapterOfDefi(n) { return CHAPTERS.find((c) => c.defi === n); }
function nextDefi(n) { const i = CHAPTERS.findIndex((c) => c.defi === n); return CHAPTERS.slice(i + 1).find((c) => c.defi); }

async function openChallenge(n, event) {
  const challenge = getChallengeByNumber(n);
  const c = chapterOfDefi(n);
  if (!challenge || !c) { navigate("/", { replace: true }); return; }
  if (location.pathname !== `/defi/${n}`) history.pushState({}, "", `/defi/${n}`);
  if (!state.openN) { try { sessionStorage.setItem("capsule:pos", JSON.stringify({ y: scrollY, n: c.n })); } catch { /* ignore */ } }
  const x = event?.clientX ?? innerWidth / 2, y = event?.clientY ?? innerHeight / 2;
  setEra(c.n, { warp: false });
  $("#portal").dataset.era = c.n;
  await portal($("#portal"), { x, y, kicker: `Chapitre ${c.n} · ${c.years[0]}–${c.years[1]}`, title: c.defiTitle });
  gainFragment(c.n);
  await mountChallenge(challenge, c);
  await hidePortal($("#portal"));
}

async function mountChallenge(challenge, c) {
  const layer = $("#challenge-layer"), root = $("#challenge-root");
  state.cleanup?.(); state.cleanup = null;
  state.openN = challenge.number;
  let style = $("#active-challenge-styles");
  if (!style) { style = document.createElement("link"); style.id = "active-challenge-styles"; style.rel = "stylesheet"; document.head.append(style); }
  style.href = `/src/challenges/${challenge.id}/styles/challenge.css`;
  document.title = `${c.defiTitle} · FUTURE 2006–2046`;
  try {
    const m = await challenge.load();
    root.innerHTML = m.render({ challenge, returnHref: "/", returnLabel: "Musée" });
    state.cleanup = m.mount?.(root, { challenge }) ?? null;
    if (challenge.status === "brief-pending") {
      root.querySelector("h1")?.replaceChildren(c.defiTitle);
      const set = (sel, text) => { const el = root.querySelector(sel); if (el) el.textContent = text; };
      set(".challenge-app__label", `BRIEF OFFICIEL · CHAPITRE ${c.n}`);
      set(".challenge-app__eyebrow", `${c.years[0]}–${c.years[1]} · NUIT DE L'INFO 2026`);
      set(".challenge-app__description", BRIEFS[challenge.number] || "");
      const status = root.querySelector(".challenge-app__status");
      if (status) { status.querySelector("strong").textContent = "En construction"; status.querySelector("p").textContent = "L'équipe construit ce défi. En attendant, lis le résumé de Minerve dans le musée."; }
    }
  } catch {
    root.innerHTML = `<p class="layer__err">Ce défi ne peut pas être chargé pour l'instant. Utilise la barre en bas pour revenir au musée.</p>`;
  }
  renderBridge(challenge.number, c);
  layer.hidden = false;
  document.documentElement.classList.add("in-challenge");
  $("#stage").inert = true;
  $("#bridge .bridge__back").focus({ preventScroll: true });
}

function renderBridge(n, c) {
  const nx = nextDefi(n);
  const skipped = nx ? CHAPTERS.filter((k) => k.n > c.n && k.n < nx.n) : [];
  $("#bridge").innerHTML = `
    <button type="button" class="bridge__back">← Retour au musée <small>reprendre l'histoire au chapitre ${c.n}</small></button>
    <p class="bridge__here"><span>Chapitre ${c.n} · ${c.years[0]}–${c.years[1]}</span>${esc(c.defiTitle)}</p>
    ${nx
      ? `<button type="button" class="bridge__next" data-next="${nx.defi}">Défi suivant → <small>${skipped.length ? `après « ${esc(skipped[0].name)} » · ` : ""}${esc(nx.defiTitle)}</small></button>`
      : `<button type="button" class="bridge__next" data-next="end">La fin de l'histoire → <small>le dernier fragment</small></button>`}`;
  $("#bridge .bridge__back").addEventListener("click", () => navigate("/"));
  $("#bridge .bridge__next").addEventListener("click", async (e) => {
    const target = e.currentTarget.dataset.next;
    if (target === "end") { await closeChallenge({ to: "end" }); return; }
    const k = chapterOfDefi(Number(target));
    // Chapters without a challenge are told during the crossing so the story stays whole.
    if (skipped.length && !reduce) {
      $("#portal").dataset.era = skipped[0].n;
      await portal($("#portal"), { kicker: `Pendant ce temps · ${skipped[0].years[0]}–${skipped[0].years[1]}`, title: skipped[0].recap[0] });
      await new Promise((r) => setTimeout(r, 1800));
    }
    skipped.forEach((s) => gainFragment(s.n));
    history.pushState({}, "", `/defi/${k.defi}`);
    $("#portal").dataset.era = k.n;
    await portal($("#portal"), { kicker: `Chapitre ${k.n} · ${k.years[0]}–${k.years[1]}`, title: k.defiTitle });
    setEra(k.n, { warp: false });
    gainFragment(k.n);
    await mountChallenge(getChallengeByNumber(k.defi), k);
    await hidePortal($("#portal"));
  });
}

async function closeChallenge({ to = null } = {}) {
  if (!state.openN) return;
  const n = state.openN;
  const c = chapterOfDefi(n);
  await portal($("#portal"), { kicker: "Retour au musée", title: to === "end" ? "Le dernier fragment" : `Chapitre ${c.n} · ${c.name}` });
  state.cleanup?.(); state.cleanup = null;
  state.openN = 0;
  $("#challenge-layer").hidden = true;
  $("#challenge-root").replaceChildren();
  $("#stage").inert = false;
  document.documentElement.classList.remove("in-challenge");
  document.title = "FUTURE 2006–2046 · Le musée des réussites de l'humanité";
  if (location.pathname !== "/") history.pushState({}, "", "/");
  ScrollTrigger.refresh();
  if (to === "end") goTo("end");
  else { const el = $(`#crossroad-${c.n}`); if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 80); }
  try { sessionStorage.removeItem("capsule:pos"); } catch { /* ignore */ }
  await hidePortal($("#portal"));
  if (c.n === 4) owl.say(CHAPTERS[3].mock.join(" "), { mood: "mocking" });
  else owl.say(`Bon retour au musée. Reprenons l'histoire là où tu l'as laissée : ${c.name}.`, { mood: "calm", chips: chipsFor(c.n) });
}

function route() {
  const m = location.pathname.match(/^\/defi\/([1-5])\/?$/);
  if (m) { const n = Number(m[1]); if (state.openN !== n) openChallenge(n); }
  else closeChallenge();
}
function navigate(path, { replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"]({}, "", path);
  route();
}

// ---------------------------------------------------------------- start
export async function start() {
  render();
  atmos = buildAtmosphere($("#atmos"));
  owl = createOwl($("#owl"), { onGo: (n) => goTo(n), getChapter: () => state.era || 1 });
  timelapse = createTimelapse($("#timelapse"), { onJump: jumpToYear });
  loadFragments();
  timelapse.setFragments(state.fragments);
  setEra(1, { warp: false });
  initScroll();

  document.addEventListener("click", (e) => {
    const returnLink = e.target.closest('a[data-return-capsule]');
    if (returnLink && /^\/defi\/4\/?$/.test(location.pathname)) {
      e.preventDefault();
      leaveDeFi04();
      return;
    }

    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.go) { if (t.dataset.frag) gainFragment(Number(t.dataset.frag)); goTo(t.dataset.go === "end" ? "end" : Number(t.dataset.go)); }
    if (t.dataset.enter) openChallenge(Number(t.dataset.enter), e);
    if (t.dataset.recap) openRecap(Number(t.dataset.recap), t);
    if (t.dataset.piece) showPiece(t.dataset.piece);
    if (t.dataset.press) press(Number(t.dataset.press), t);
    if (t.id === "open-plan" || t.id === "hero-plan" || t.id === "end-plan") openPlan();
  });
  document.querySelectorAll(".piece").forEach((p) => p.addEventListener("pointerenter", () => { if (!reduce) gsap.to(p, { y: -10, rotation: gsap.utils.random(-3, 3), duration: 0.3 }); }));
  document.querySelectorAll(".piece").forEach((p) => p.addEventListener("pointerleave", () => { if (!reduce) gsap.to(p, { y: 0, rotation: 0, duration: 0.4 }); }));
  $("#challenge-root").addEventListener("click", (e) => { const a = e.target.closest('a[data-return-capsule], a[href="/"]'); if (a) { e.preventDefault(); navigate("/"); } });
  addEventListener("popstate", route);
  // A challenge page can ask the museum to move on (défi 1's « Entrer en 2016 »).
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.type !== "future:next") return;
    $("#bridge .bridge__next")?.click();
  });

  const onDefi = /^\/defi\/[1-5]\/?$/.test(location.pathname);
  if (!onDefi) await playIntro();
  else { try { sessionStorage.setItem("future:intro", "1"); } catch { /* ignore */ } $("#intro").hidden = true; }
  route();
  const hash = location.hash.match(/^#chapitre-([1-5])$/);
  if (hash && !onDefi) setTimeout(() => goTo(Number(hash[1])), 300);
  if (!onDefi && !hash) setTimeout(() => owl.say("Fais défiler pour remonter le temps, ou ouvre le plan du musée pour flâner.", { chips: [["Commencer", () => goTo(1)], ["Plan du musée", openPlan]] }), 800);
}
