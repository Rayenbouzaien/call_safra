// Minerve, the owl who follows the visitor through the whole museum.
// Story lines always play (they are the narration); idle hints follow the visitor's settings:
// hints on/off, frequency, insistent mode, minimised, all saved in localStorage.
import { CHAPTERS } from "../capsule/story.js";

const PREF_KEY = "future:owl-guide:v2";
const DEFAULTS = { minimized: false, interventions: true, frequency: "balanced", insistent: false };
const IDLE = { quiet: 150_000, balanced: 70_000, frequent: 30_000 };

export function createOwl(panel, { onGo, getChapter }) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.innerHTML = `
    <div class="owl__bubble" id="owl-bubble" role="status" aria-live="polite"><p id="owl-text"></p><div class="owl__chips" id="owl-chips"></div></div>
    <button class="owl__body" id="owl-body" type="button" aria-label="Parler à Minerve" aria-expanded="false" aria-controls="owl-menu">
      <img class="owl__img" id="owl-img" src="/assets/mascots/owl-library.png" alt="Minerve, la chouette gardienne des archives" />
      <span class="owl__mood" aria-hidden="true"></span>
    </button>
    <div class="owl__menu" id="owl-menu" hidden>
      <form class="owl__ask" id="owl-ask"><label class="sr" for="owl-q">Pose une question à Minerve</label>
        <input id="owl-q" autocomplete="off" placeholder="Une année, un chapitre, « où suis-je ? »" /><button type="submit">Demander</button></form>
      <fieldset class="owl__settings"><legend>Réglages du guide</legend>
        <label><input type="checkbox" id="owl-hints" /> Conseils de Minerve</label>
        <label>Fréquence <select id="owl-freq"><option value="quiet">Rare</option><option value="balanced">Normale</option><option value="frequent">Fréquente</option></select></label>
        <label><input type="checkbox" id="owl-insistent" /> Mode insistant</label>
        <button type="button" id="owl-min">Réduire Minerve</button>
      </fieldset>
    </div>`;

  const $ = (s) => panel.querySelector(s);
  const bubble = $("#owl-bubble"), text = $("#owl-text"), chipsEl = $("#owl-chips"), body = $("#owl-body"), img = $("#owl-img"), menu = $("#owl-menu");
  let prefs = { ...DEFAULTS };
  try { prefs = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(PREF_KEY) || "null") || {}) }; } catch { /* storage blocked */ }
  if (!IDLE[prefs.frequency]) prefs.frequency = DEFAULTS.frequency;
  let lastHint = 0, idleTimer = 0, typing = null, hideTimer = 0, era = 1;

  const save = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch { /* ignore */ } };
  function apply() {
    panel.classList.toggle("is-min", prefs.minimized);
    $("#owl-hints").checked = prefs.interventions;
    $("#owl-freq").value = prefs.frequency;
    $("#owl-insistent").checked = prefs.insistent;
    $("#owl-min").textContent = prefs.minimized ? "Rappeler Minerve" : "Réduire Minerve";
    body.setAttribute("aria-label", prefs.minimized ? "Rappeler Minerve" : "Parler à Minerve");
  }

  // Story line: always shown (unless minimised, then a small badge pulses).
  function say(line, { mood = "calm", chips = null, hold = 7000 } = {}) {
    setMood(mood);
    if (prefs.minimized) { gsap.fromTo(body, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: "back.out(3)" }); return; }
    clearTimeout(hideTimer);
    typing?.kill();
    bubble.classList.add("is-on");
    text.textContent = "";
    if (chips) setChips(chips);
    if (reduce) text.textContent = line;
    else {
      gsap.fromTo(bubble, { y: 12, autoAlpha: 0, scale: 0.94 }, { y: 0, autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(2)" });
      typing = gsap.to(text, { duration: Math.min(2.4, line.length * 0.022), text: { value: line }, ease: "none" });
      talk();
    }
    hideTimer = setTimeout(() => { if (!panel.matches(":hover, :focus-within")) bubble.classList.remove("is-on"); }, hold + line.length * 30);
  }

  // Optional hint: respects the visitor's settings and a cooldown.
  function hint(line) {
    if (!prefs.interventions || prefs.minimized) return false;
    const gap = prefs.insistent ? 8_000 : IDLE[prefs.frequency] / 3;
    if (Date.now() - lastHint < gap) return false;
    lastHint = Date.now();
    say(line, { mood: prefs.insistent ? "curious" : "calm" });
    return true;
  }

  function setChips(list) {
    chipsEl.replaceChildren(...list.map(([label, fn]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label;
      b.addEventListener("click", fn);
      return b;
    }));
  }

  function talk() {
    if (reduce) return;
    gsap.fromTo(img, { y: 0 }, { y: -6, duration: 0.18, repeat: 5, yoyo: true, ease: "sine.inOut" });
  }

  function setMood(mood) {
    panel.dataset.mood = mood;
    if (reduce) return;
    gsap.killTweensOf(body, "rotation,x");
    if (mood === "angry") gsap.fromTo(body, { x: -4 }, { x: 4, duration: 0.05, repeat: 9, yoyo: true, onComplete: () => gsap.set(body, { x: 0 }) });
    if (mood === "mocking") gsap.fromTo(body, { rotation: -8 }, { rotation: 0, duration: 0.6, ease: "elastic.out(1,0.3)" });
    if (mood === "excited") gsap.fromTo(body, { y: 0 }, { y: -16, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" });
  }

  function setEra(n) {
    if (n === era) return;
    era = n;
    panel.dataset.era = n;
    const src = `/assets/mascots/${CHAPTERS[n - 1].owl}`;
    if (img.getAttribute("src") === src) return;
    if (reduce) { img.src = src; return; }
    gsap.timeline().to(img, { rotationY: 90, duration: 0.25, ease: "power2.in" }).add(() => { img.src = src; }).to(img, { rotationY: 0, duration: 0.35, ease: "back.out(2)" });
  }

  // The owl follows the visitor: she leans with the scroll speed.
  if (!reduce && window.ScrollTrigger) {
    const lean = gsap.quickTo(img, "rotation", { duration: 0.5, ease: "power3" });
    ScrollTrigger.create({ onUpdate: (self) => { lean(gsap.utils.clamp(-12, 12, self.getVelocity() / -150)); clearTimeout(body._t); body._t = setTimeout(() => lean(0), 160); } });
    gsap.to(body, { y: -8, duration: 2.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }

  function reply(q) {
    const t = q.toLowerCase();
    const yr = t.match(/\b(20[0-4]\d)\b/);
    if (yr) {
      const y = Number(yr[1]);
      if (y < 2006 || y > 2046) return "Mes archives vont de 2006 à 2046 seulement.";
      const c = CHAPTERS.find((x) => y >= x.years[0] && y <= x.years[1]);
      onGo(c.n); return `Direction ${y} : chapitre ${c.n}, « ${c.name} ».`;
    }
    const ch = t.match(/chapitre\s*([1-5])|salle\s*([1-5])/);
    if (ch) { const n = Number(ch[1] || ch[2]); onGo(n); return `J'ouvre le chapitre ${n} : « ${CHAPTERS[n - 1].name} ».`; }
    if (/suivant|continue|après/.test(t)) { const n = Math.min(5, getChapter() + 1); onGo(n); return "On avance dans le temps."; }
    if (/précédent|retour|avant/.test(t)) { const n = Math.max(1, getChapter() - 1); onGo(n); return "Je rembobine d'un chapitre."; }
    if (/où|ou suis|ici/.test(t)) { const c = CHAPTERS[getChapter() - 1]; return `Tu es au chapitre ${c.n}, « ${c.name} » (${c.years[0]}–${c.years[1]}). ${c.tagline}.`; }
    if (/fragment|mémoire|memoire/.test(t)) return "Chaque chapitre terminé me rend un fragment de mémoire. Le dernier se cache derrière les verrous de 2046.";
    if (/défi|defi|jouer|challenge/.test(t)) return "À la fin de chaque chapitre, tu choisis : entrer dans le défi, ou lire mon résumé pour ne rien manquer de l'histoire.";
    if (/qui|minerve|chouette/.test(t)) return "Je suis Minerve, gardienne des archives. Je change d'apparence avec les époques, mais je te suis jusqu'au bout.";
    if (/bonjour|salut|hello/.test(t)) return "Bonjour, voyageur ! Demande-moi une année, un chapitre, ou « où suis-je ? ».";
    return "Je ne trouve pas ça dans mes archives. Essaie une année (2016), « chapitre 3 », « suivant » ou « où suis-je ? ».";
  }

  body.addEventListener("click", () => {
    if (prefs.minimized) { prefs.minimized = false; save(); apply(); say("Me revoilà !", { mood: "excited" }); return; }
    const open = menu.hidden;
    menu.hidden = !open;
    body.setAttribute("aria-expanded", String(open));
    if (open) { $("#owl-q").focus(); gsap.fromTo(menu, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.25 }); }
  });
  $("#owl-ask").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#owl-q").value.trim();
    if (!q) { $("#owl-q").focus(); return; }
    $("#owl-q").value = "";
    say(reply(q), { mood: "curious" });
  });
  $("#owl-hints").addEventListener("change", (e) => { prefs.interventions = e.target.checked; save(); });
  $("#owl-freq").addEventListener("change", (e) => { prefs.frequency = e.target.value; save(); resetIdle(); });
  $("#owl-insistent").addEventListener("change", (e) => { prefs.insistent = e.target.checked; save(); resetIdle(); if (prefs.insistent) say("Mode insistant activé. Tu ne vas plus te débarrasser de moi !", { mood: "excited" }); });
  $("#owl-min").addEventListener("click", () => { prefs.minimized = !prefs.minimized; menu.hidden = true; body.setAttribute("aria-expanded", "false"); bubble.classList.remove("is-on"); save(); apply(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { menu.hidden = true; body.setAttribute("aria-expanded", "false"); body.focus(); } });

  function resetIdle() {
    clearTimeout(idleTimer);
    const delay = prefs.insistent ? 15_000 : IDLE[prefs.frequency];
    idleTimer = setTimeout(() => {
      const c = CHAPTERS[getChapter() - 1];
      hint(c.defi ? `Tu es toujours là ? Au bout de ce chapitre, le défi « ${c.defiTitle} » t'attend.` : "Tu rêvasses ? Fais défiler : l'histoire continue juste en dessous.");
      resetIdle();
    }, delay);
  }
  ["scroll", "pointerdown", "keydown"].forEach((ev) => addEventListener(ev, resetIdle, { passive: true }));
  apply(); resetIdle();

  function hush() { clearTimeout(hideTimer); typing?.kill(); bubble.classList.remove("is-on"); }

  return { say, hint, hush, setEra, setMood, setChips, el: panel };
}
