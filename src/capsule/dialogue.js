// Minerve's dialogue box: the page freezes, she speaks one bubble at a time, and the visitor
// clicks (or presses Entrée / Espace) to continue. Scrolling comes back when she is done.
import { CHAPTERS } from "./story.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOODS = { calm: "Minerve", uneasy: "Minerve · inquiète", angry: "Minerve · en colère", mocking: "Minerve · moqueuse", sad: "Minerve · fragile", hopeful: "Minerve", excited: "Minerve" };

export function createDialogue(root) {
  root.innerHTML = `
    <div class="talk__veil"></div>
    <div class="talk__box" role="dialog" aria-modal="true" aria-labelledby="talk-name" aria-describedby="talk-text">
      <img class="talk__owl" id="talk-owl" src="/assets/mascots/owl-library.png" alt="" />
      <div class="talk__bubble">
        <p class="talk__name" id="talk-name">Minerve</p>
        <p class="talk__text" id="talk-text" aria-live="polite"></p>
        <div class="talk__choices" id="talk-choices"></div>
        <button class="talk__next" id="talk-next" type="button">Clique pour continuer <span aria-hidden="true">▸</span></button>
        <p class="talk__count" id="talk-count" aria-hidden="true"></p>
      </div>
    </div>`;
  const box = root.querySelector(".talk__box"), owl = root.querySelector("#talk-owl"), name = root.querySelector("#talk-name");
  const text = root.querySelector("#talk-text"), next = root.querySelector("#talk-next"), count = root.querySelector("#talk-count"), choicesEl = root.querySelector("#talk-choices");
  let busy = false;

  // While Minerve talks, the page does not scroll.
  const block = (e) => { if (busy) e.preventDefault(); };
  addEventListener("wheel", block, { passive: false });
  addEventListener("touchmove", block, { passive: false });
  addEventListener("keydown", (e) => {
    if (!busy) return;
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) e.preventDefault();
  });

  /**
   * Plays a list of lines. Each line is a string, or { text, mood, choices: [[label, value]] }.
   * Resolves with the value of the last choice made (or undefined).
   */
  // Dialogues never overlap: each one waits for the previous to end.
  let chain = Promise.resolve();
  function play(lines, opts = {}) {
    if (!lines?.length) return Promise.resolve();
    const run = chain.then(() => playNow(lines, opts));
    chain = run.catch(() => {});
    return run;
  }

  function playNow(lines, { mood = "calm", era = Number(document.documentElement.dataset.era) || 1 } = {}) {
    busy = true;
    document.documentElement.classList.add("is-talking");
    root.hidden = false;
    root.dataset.era = era;
    owl.src = `/assets/mascots/${CHAPTERS[Math.min(era, 5) - 1].owl}`;
    if (!reduce) {
      gsap.fromTo(root.querySelector(".talk__veil"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
      gsap.fromTo(box, { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: "back.out(1.5)" });
      gsap.fromTo(owl, { y: 40, rotation: -10, scale: 0.8 }, { y: 0, rotation: 0, scale: 1, duration: 0.7, ease: "elastic.out(1, 0.5)" });
    }
    return new Promise((resolve) => {
      let i = 0, typing = null, picked;
      const show = () => {
        const line = typeof lines[i] === "string" ? { text: lines[i] } : lines[i];
        const m = line.mood || mood;
        root.dataset.mood = m;
        name.textContent = MOODS[m] || "Minerve";
        count.textContent = `${i + 1} / ${lines.length}`;
        choicesEl.replaceChildren();
        next.hidden = Boolean(line.choices);
        next.querySelector("span").textContent = i === lines.length - 1 ? "✓" : "▸";
        typing?.kill();
        text.textContent = "";
        if (reduce) text.textContent = line.text;
        else {
          typing = gsap.to(text, { duration: Math.min(2.6, line.text.length * 0.024), text: { value: line.text }, ease: "none" });
          gsap.fromTo(owl, { y: 0 }, { y: -8, duration: 0.16, repeat: 5, yoyo: true, ease: "sine.inOut" });
          if (m === "angry") gsap.fromTo(box, { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.2)" });
          gsap.fromTo(".talk__bubble", { scale: 0.97 }, { scale: 1, duration: 0.3, ease: "back.out(3)" });
        }
        if (line.choices) {
          choicesEl.replaceChildren(...line.choices.map(([label, value]) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label;
            b.addEventListener("click", (e) => { e.stopPropagation(); picked = value; advance(true); });
            return b;
          }));
          choicesEl.querySelector("button")?.focus({ preventScroll: true });
        } else next.focus({ preventScroll: true });
      };
      const advance = (fromChoice = false) => {
        if (typing?.isActive() && !fromChoice) { typing.progress(1); return; }
        const line = typeof lines[i] === "string" ? {} : lines[i];
        if (line.choices && !fromChoice) return;
        i += 1;
        if (i < lines.length) { show(); return; }
        finish();
      };
      const finish = () => {
        root.removeEventListener("click", onClick);
        removeEventListener("keydown", onKey, true);
        const done = () => { root.hidden = true; busy = false; document.documentElement.classList.remove("is-talking"); window.ScrollTrigger?.refresh(); resolve(picked); };
        if (reduce) done(); else gsap.to(box, { y: 60, autoAlpha: 0, duration: 0.35, ease: "power2.in", onComplete: () => { gsap.to(root.querySelector(".talk__veil"), { autoAlpha: 0, duration: 0.3, onComplete: done }); } });
      };
      const onClick = (e) => { if (e.target.closest(".talk__choices button")) return; advance(); };
      const onKey = (e) => {
        if (["Enter", " ", "ArrowRight"].includes(e.key) && !e.target.closest?.(".talk__choices button")) { e.preventDefault(); e.stopPropagation(); advance(); }
      };
      root.addEventListener("click", onClick);
      addEventListener("keydown", onKey, true);
      show();
    });
  }

  return { play, get busy() { return busy; } };
}
