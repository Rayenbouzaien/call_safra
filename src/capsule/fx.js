// Text effects per era, the time-warp between eras and the portal into a challenge.
// Built on GSAP: SplitText, ScrambleTextPlugin, TextPlugin, ScrollTrigger.
import { CHAPTERS } from "./story.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Typing and scrambling change a line's length while they run; to keep the page from jumping
// (which would shift every ScrollTrigger below), the real text stays in place, transparent,
// and the animated copy is laid on top of it.
function overlay(el) {
  const full = el.textContent;
  el.classList.add("fx-overlay");
  el.replaceChildren();
  const ghost = document.createElement("span");
  ghost.className = "fx-ghost";
  ghost.textContent = full;
  const live = document.createElement("span");
  live.className = "fx-live";
  live.setAttribute("aria-hidden", "true");
  el.append(ghost, live);
  return { full, live, done: () => { el.classList.remove("fx-overlay"); el.textContent = full; } };
}

// Animates one element the way its era speaks. Returns the timeline.
export function eraText(el, era, { delay = 0 } = {}) {
  if (reduce) { gsap.set(el, { autoAlpha: 1 }); return gsap.timeline(); }
  gsap.set(el, { autoAlpha: 1 });
  const tl = gsap.timeline({ delay });
  if (era === 1) {
    // Retro terminal: typed out, with a blinking caret.
    const o = overlay(el);
    o.live.classList.add("is-typing");
    tl.to(o.live, { duration: Math.min(2.6, o.full.length * 0.028), text: { value: o.full }, ease: "none" })
      .add(o.done);
  } else if (era === 2) {
    const split = SplitText.create(el, { type: "words" });
    tl.from(split.words, { scale: 0, y: 20, autoAlpha: 0, duration: 0.5, ease: "back.out(2.5)", stagger: 0.04 });
  } else if (era === 3) {
    const split = SplitText.create(el, { type: "chars,words" });
    // Gold rush: letters rise, then a shine runs across them.
    tl.from(split.chars, { yPercent: 120, autoAlpha: 0, duration: 0.6, ease: "power4.out", stagger: 0.012 })
      .to(split.chars, { color: "#fff6d8", textShadow: "0 0 18px rgba(255,214,120,1)", duration: 0.18, stagger: { each: 0.012, yoyo: true, repeat: 1 } }, "<0.3");
  } else if (era === 4) {
    const split = SplitText.create(el, { type: "chars,words" });
    tl.from(split.chars, { yPercent: -200, rotationX: -90, autoAlpha: 0, duration: 0.5, ease: "back.out(1.6)", stagger: { each: 0.015, from: "random" } });
  } else {
    const o = overlay(el);
    tl.to(o.live, { duration: Math.min(2.2, 0.6 + o.full.length * 0.012), scrambleText: { text: o.full, chars: "01<>/\\[]{}#*", revealDelay: 0.2, speed: 0.6 }, ease: "none" })
      .add(o.done);
  }
  return tl;
}

// Every [data-fx] element animates once, in its era's voice, when it scrolls into view.
export function bindScrollText(root = document) {
  root.querySelectorAll("[data-fx]").forEach((el) => {
    const era = Number(el.closest("[data-era]")?.dataset.era || 1);
    if (reduce) return;
    gsap.set(el, { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: el, start: "top 82%", once: true, onEnter: () => eraText(el, era) });
  });
}

// Full-screen time warp shown when the visitor crosses into another era.
export function timeWarp(overlay, from, to) {
  if (reduce || !overlay) return Promise.resolve();
  const chapter = CHAPTERS[to - 1];
  overlay.dataset.to = to;
  overlay.querySelector(".warp__year").textContent = chapter.years[0];
  overlay.querySelector(".warp__name").textContent = chapter.name;
  return new Promise((resolve) => {
    const counter = { y: from ? CHAPTERS[from - 1].years[1] : 2006 };
    const yearEl = overlay.querySelector(".warp__year");
    gsap.timeline({ onComplete: resolve })
      .set(overlay, { autoAlpha: 1, clipPath: "circle(0% at 50% 50%)" })
      .to(overlay, { clipPath: "circle(75% at 50% 50%)", duration: 0.45, ease: "power3.in" })
      .fromTo(".warp__streaks i", { scaleX: 0 }, { scaleX: 1, duration: 0.5, stagger: { each: 0.01, from: "random" }, ease: "power2.out" }, "<0.1")
      .to(counter, { y: chapter.years[0], duration: 0.7, ease: "power2.inOut", onUpdate: () => { yearEl.textContent = Math.round(counter.y); } }, "<")
      .fromTo(".warp__name", { autoAlpha: 0, letterSpacing: "1em" }, { autoAlpha: 1, letterSpacing: "0.12em", duration: 0.5, ease: "power3.out" }, "<0.2")
      .to(overlay, { clipPath: "circle(0% at 50% 50%)", duration: 0.45, ease: "power3.in", delay: 0.45 })
      .set(overlay, { autoAlpha: 0 });
  });
}

// Iris portal from a point on screen into a challenge (or back out of it).
export function portal(overlay, { x = innerWidth / 2, y = innerHeight / 2, title = "", kicker = "", open = true } = {}) {
  if (reduce || !overlay) return Promise.resolve();
  overlay.querySelector(".portal__kicker").textContent = kicker;
  overlay.querySelector(".portal__title").textContent = title;
  const at = `${x}px ${y}px`;
  return new Promise((resolve) => {
    const tl = gsap.timeline({ onComplete: resolve }).set(overlay, { autoAlpha: 1 });
    if (open) {
      tl.fromTo(overlay, { clipPath: `circle(0% at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: 0.7, ease: "expo.inOut" })
        .fromTo(".portal__title, .portal__kicker", { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.08, ease: "power3.out" }, "-=0.2")
        .to({}, { duration: 0.5 });
    } else {
      tl.fromTo(overlay, { clipPath: "circle(150% at 50% 50%)" }, { clipPath: "circle(0% at 50% 50%)", duration: 0.6, ease: "expo.inOut" });
    }
  });
}

export function hidePortal(overlay) {
  if (!overlay) return Promise.resolve();
  if (reduce) { gsap.set(overlay, { autoAlpha: 0 }); return Promise.resolve(); }
  return gsap.to(overlay, { autoAlpha: 0, duration: 0.45, ease: "power2.out" }).then();
}
