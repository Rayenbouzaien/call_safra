// Owl pet guide + chatbot. Era artwork, states and story-aware responses.
import { halls } from "../capsule/chapters/halls.js";

export function createOwl(panel, { onGo, getHall }) {
  panel.innerHTML = `<header class="owl-toolbar"><span class="owl-toolbar__brand">OWL · Archive guide</span>
   <details class="owl-settings"><summary>Settings</summary><div class="owl-settings__menu">
    <label class="owl-settings__check"><input id="owl-interventions" type="checkbox" checked /> Story hints</label>
    <label for="owl-frequency">Hint frequency<select id="owl-frequency"><option value="quiet">Quiet</option><option value="balanced" selected>Balanced</option><option value="frequent">Frequent</option></select></label>
    <button class="owl-settings__insistent" id="owl-insistent" type="button" aria-pressed="false">Insistent mode · Off</button>
    <p>Insistent mode adds frequent, playful reminders. Turn it off any time.</p>
   </div></details>
   <button class="owl-toolbar__minimize" id="owl-minimize" type="button" aria-expanded="true" aria-controls="owl-panel-content" aria-label="Minimize OWL guide">−</button></header>
   <div id="owl-panel-content" class="owl-panel-content"><div class="owl-stage"><div class="owl-wrap"><img class="owl" src="/assets/mascots/owl-library.png" alt="OWL, the archive guide" data-state="idle" /></div><p class="owl-mouth-line" id="owl-mouth-line" aria-hidden="true"></p></div>
   <section class="chat" aria-label="Chat with the owl"><div class="chat__log" id="chat-log" role="log" aria-live="polite"></div>
   <div class="chat__chips" id="chat-chips"></div>
   <form class="chat__form" id="chat-form"><label class="sr" for="chat-in">Ask the owl</label>
   <input id="chat-in" name="question" autocomplete="off" placeholder="Ask about a year or a hall…" required /><button type="submit">Send</button></form></section></div>`;
  const owl = panel.querySelector(".owl"), log = panel.querySelector("#chat-log"), form = panel.querySelector("#chat-form"), input = panel.querySelector("#chat-in"), mouthLine = panel.querySelector("#owl-mouth-line");
  const minimizeButton = panel.querySelector("#owl-minimize"), hintsInput = panel.querySelector("#owl-interventions"), frequencyInput = panel.querySelector("#owl-frequency"), insistentButton = panel.querySelector("#owl-insistent");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const preferenceKey = "future:owl-guide:v1";
  const defaults = { minimized: false, interventions: true, frequency: "balanced", insistent: false };
  let preferences = { ...defaults }, talkTween, stateReset, idleTimer, lastIntervention = 0;
  try {
    const stored = JSON.parse(localStorage.getItem(preferenceKey) || "null");
    if (stored && typeof stored === "object") preferences = { ...defaults, ...stored, frequency: ["quiet", "balanced", "frequent"].includes(stored.frequency) ? stored.frequency : defaults.frequency };
  } catch { /* Storage can be blocked; the guide still works for this visit. */ }

  function savePreferences() {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* Keep controls usable if storage is unavailable. */ }
  }
  function applyPreferences() {
    panel.classList.toggle("is-minimized", preferences.minimized);
    panel.classList.toggle("hints-off", !preferences.interventions);
    document.documentElement.classList.toggle("owl-guide-minimized", preferences.minimized);
    hintsInput.checked = preferences.interventions;
    frequencyInput.value = preferences.frequency;
    insistentButton.setAttribute("aria-pressed", String(preferences.insistent));
    insistentButton.textContent = `Insistent mode · ${preferences.insistent ? "On" : "Off"}`;
    minimizeButton.setAttribute("aria-expanded", String(!preferences.minimized));
    minimizeButton.setAttribute("aria-label", preferences.minimized ? "Open OWL guide" : "Minimize OWL guide");
    minimizeButton.textContent = preferences.minimized ? "Open OWL" : "−";
  }
  function idleDelay() {
    if (preferences.insistent) return 25_000;
    return { quiet: 180_000, balanced: 90_000, frequent: 35_000 }[preferences.frequency];
  }
  function resetIdleTimer() {
    clearTimeout(idleTimer);
    if (!preferences.interventions || preferences.minimized) return;
    const cooldown = preferences.insistent ? 0 : { quiet: 90_000, balanced: 20_000, frequent: 5_000 }[preferences.frequency];
    const delay = Math.max(idleDelay(), cooldown - (Date.now() - lastIntervention));
    idleTimer = setTimeout(() => intervene("Still exploring? I can point out a year, explain a chapter, or take you to the next exhibit."), delay);
  }

  function setState(state, ms = 0) {
    stateReset?.kill(); stateReset = null;
    owl.dataset.state = state;
    if (reduce) return;
    gsap.killTweensOf(owl);
    gsap.set(owl, { rotation: 0, y: 0, transformOrigin: "50% 100%" });
    if (state === "excited") gsap.to(owl, { y: -8, duration: .2, yoyo: true, repeat: 1, ease: "power3.out" });
    if (state === "transition") gsap.to(owl, { rotation: 6, duration: .3, yoyo: true, repeat: 1, ease: "power2.inOut" });
    if (state === "warning") gsap.to(owl, { rotation: 2, duration: .08, yoyo: true, repeat: 3 });
    if (ms) stateReset = gsap.delayedCall(ms / 1000, () => { owl.dataset.state = "idle"; stateReset = null; });
  }
  function bubble(text, who = "owl") {
    const p = document.createElement("p"); p.className = `msg msg--${who}`; log.append(p);
    p.textContent = text;
    if (reduce) gsap.set(p, { y: 0, autoAlpha: 1 });
    else gsap.fromTo(p, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .25, ease: "power3.out" });
    if (who === "owl") {
      mouthLine.textContent = "";
      mouthLine.classList.add("is-speaking");
      talkTween?.kill();
      gsap.killTweensOf(mouthLine);
      gsap.set(mouthLine, { autoAlpha: 1, y: 0 });
      if (!reduce) {
        const o = { i: 0 }; setState("talking");
        talkTween = gsap.to(o, { i: text.length, duration: Math.min(3.2, Math.max(1.1, text.length * .025)), ease: "none", onUpdate() {
          const words = text.slice(0, Math.round(o.i));
          mouthLine.textContent = words; log.scrollTop = log.scrollHeight;
        }, onComplete: () => {
          setState("idle");
          gsap.to(mouthLine, { autoAlpha: 0, y: 8, duration: .25, delay: 3.2, onComplete: () => mouthLine.classList.remove("is-speaking") });
        } });
      } else {
        mouthLine.textContent = text;
        gsap.to(mouthLine, { autoAlpha: 0, y: 8, duration: .2, delay: 5, onComplete: () => mouthLine.classList.remove("is-speaking") });
      }
    }
    log.scrollTop = log.scrollHeight;
  }
  function intervene(text) {
    if (!preferences.interventions || preferences.minimized) return false;
    const gap = preferences.insistent ? 0 : { quiet: 90_000, balanced: 20_000, frequent: 5_000 }[preferences.frequency];
    if (Date.now() - lastIntervention < gap) return false;
    lastIntervention = Date.now();
    bubble(text);
    return true;
  }
  const chips = (list) => { const c = panel.querySelector("#chat-chips"); c.replaceChildren(...list.map((t) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => ask(t); return b; })); };

  function reply(q) {
    const t = q.toLowerCase(), h = getHall(), cur = halls[Math.max(0, h) ] ;
    const yr = t.match(/\b(20[0-4]\d)\b/);
    if (yr) { const y = +yr[1], i = halls.findLastIndex((x) => y >= x.year); if (y >= 2006 && y <= 2046) { onGo(i); return `Taking you to ${y}. That year lives in ${halls[i].title}.`; } return "My archive only covers 2006 to 2046."; }
    const hn = t.match(/(?:hall|salle|chapter|chapitre)\s*([1-5])/); if (hn) { onGo(+hn[1] - 1); return `Opening ${halls[hn[1] - 1].title}.`; }
    if (/next|suivant|continue/.test(t)) { onGo(Math.min(4, h + 1)); return "Following the timeline forward."; }
    if (/prev|back|retour|before/.test(t)) { onGo(Math.max(0, h - 1)); return "Rewinding one hall."; }
    if (/hello|hi\b|hey|bonjour|salut/.test(t)) return "Hello, visitor. I keep the memories of 2006 to 2046. Ask me about a hall, a year, or the museum.";
    if (/who|qui|name|owl|hibou|chouette/.test(t)) return "I am the archive's guide: a pixel owl in 2006, a cyberpunk one in 2046. I follow you through every era.";
    if (/museum|musée|musee|story|histoire|why|pourquoi|what is/.test(t)) return "This museum exhibits humanity's successes between 2006 and 2046. The past is real; the later exhibits are memories of a future we imagined, so we can choose to build it.";
    if (/credibility|credible|fact.?check|mislead|intox|verify|vérif/.test(t)) return "The Info or Intox challenge asks you to assess a claim, explain the evidence signals, and show what remains uncertain. Treat a score as a reasoned estimate, not proof; compare credible, misleading, and hard-to-check examples.";
    if (/casino|credit|crédit|money|argent|game|jeu|gambl|play|jouer|zero|0 balance/.test(t)) return "In OWL’s imagined 2046, digital credits control access to food, housing and services. The user-experience challenge turns casino mechanics toward useful discovery, learning, or recommendations. This story's credits are fictional; notice how the system tries to keep you playing.";
    if (/cyber.?escape|escape room|cyber.?security|cryptograph|cipher|forensic|network security/.test(t)) return "The Cyber Escape challenge belongs inside the story: solve two or three security puzzles, enter answers, and get clear validation. Clues can involve web security, cryptography, forensics, reverse engineering, or networks.";
    if (/pingu|penguin|pingouin/.test(t)) return "The Pingu challenge turns the main webpage into a playable space. Its real headings, lists, buttons, and other elements should become parts of the game, with Pingu leading the adventure.";
    if (/memory|mémoire|human|humanity|humanité|empty|empty city|abandon|end of humanity/.test(t)) return "The archive has lost its memory, but the city still runs. Automated systems remain while human presence is almost gone. The final report traces this to human choices: society connected essential systems, delegated authority and lost oversight.";
    if (/html|tag|title|structure|tamper|change the page/.test(t)) return "You can move my title and scatter the page tags in the live inspector. I will try to finish my presentation—until I decide to change the whole world.";
    if (/why.*2046|2046.*why|future/.test(t)) return "2046 is an imagined warning, not a prediction. The story asks what can happen when useful technology becomes essential infrastructure without enough human oversight.";
    if (/challenge|défi|defi|enter|entrer/.test(t)) return h >= 0 ? `Hall ${cur.n} is paired with challenge ${cur.n}. Use “Discover the challenge” for its brief or “Enter the challenge” to open it.` : "Each hall has a challenge briefing. Start the journey to meet the first, or ask me about OWL, fact-checking, casino design, Pingu, or the cyber escape.";
    if (/here|current|where|hall|salle|exhibit|expo/.test(t)) return h >= 0 ? `You are in ${cur.title} (${cur.years}). ${cur.story}` : "You are in the lobby. Press Start journey to enter 2006.";
    if (/help|aide|how|comment|navigate/.test(t)) return "Scroll to travel through time, use the rail on top, or tell me a year like “take me to 2035”. Say “next” or “back” too.";
    return "I did not find that in the archive. Try a year, “next”, “where am I” or “what is this museum?”.";
  }
  input.addEventListener("invalid", () => input.setCustomValidity("Type a question, or choose one of OWL’s suggestions."));
  input.addEventListener("input", () => input.setCustomValidity(""));
  function ask(text) {
    if (!text.trim()) { input.setCustomValidity("Type a question, or choose one of OWL’s suggestions."); input.reportValidity(); input.focus(); return; }
    input.setCustomValidity(""); bubble(text, "you"); input.value = "";
    setState("thinking"); gsap.delayedCall(reduce ? 0 : .45, () => bubble(reply(text)));
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  minimizeButton.addEventListener("click", () => {
    preferences.minimized = !preferences.minimized;
    panel.querySelector(".owl-settings").open = false;
    applyPreferences(); savePreferences(); resetIdleTimer();
  });
  hintsInput.addEventListener("change", () => { preferences.interventions = hintsInput.checked; savePreferences(); resetIdleTimer(); });
  frequencyInput.addEventListener("change", () => { preferences.frequency = frequencyInput.value; savePreferences(); resetIdleTimer(); });
  insistentButton.addEventListener("click", () => {
    preferences.insistent = !preferences.insistent;
    applyPreferences(); savePreferences(); resetIdleTimer();
  });
  applyPreferences();
  panel.addEventListener("pointerdown", resetIdleTimer, { passive: true });
  document.addEventListener("keydown", resetIdleTimer);
  window.addEventListener("scroll", resetIdleTimer, { passive: true });
  resetIdleTimer();
  chips(["Museum?", "Where am I?", "Next"]);
  return { say: bubble, intervene, setState, chips };
}
