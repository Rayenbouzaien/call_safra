import { shouldPlayIntro } from "./intro-state.js";
import { shouldAnimateLanding } from "./landing-motion.js";
import { shouldAnimateGameverseTransition } from "./gameverse-state.js";
import { gsap } from "gsap";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sequence = document.querySelector("#cinematic-sequence");
const skipButton = document.querySelector("#skip-sequence");
const statusMessage = document.querySelector("#status-message");
const enterButton = document.querySelector("#enter-game");
const gameverseButton = document.querySelector("#enter-gameverse");
const rouletteTransition = document.querySelector("#roulette-transition");
const sessionKey = "gamble-ida-cinematic-seen";
let masterTimeline;
let cinematicCancelled = false;

function hasSeenCinematic() {
  try { return window.sessionStorage.getItem(sessionKey) === "true"; } catch { return false; }
}

function rememberCinematic() {
  try { window.sessionStorage.setItem(sessionKey, "true"); } catch { /* Storage is optional. */ }
}

function preloadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => image.decode?.().catch(() => {}).finally(resolve);
    image.onerror = resolve;
    image.src = src;
  });
}

async function preloadCinematicAssets() {
  const displayedAssets = [...document.querySelectorAll(".sequence-prop")]
    .map((image) => image.decode?.().catch(() => {}));
  await Promise.all([
    ...displayedAssets,
    preloadImage("assets/hero-gateway-cityscape.png"),
  ]);
}

function startAmbientMotion() {
  if (reducedMotion) return;
  gsap.to(".ambient-one", { x: 80, y: -28, duration: 14, repeat: -1, yoyo: true, ease: "sine.inOut" });
  gsap.to(".ambient-two", { x: -72, y: 28, duration: 17, repeat: -1, yoyo: true, ease: "sine.inOut" });
}

function revealLanding({ animated }) {
  document.body.classList.remove("intro-playing");
  gsap.set(".app-shell", { autoAlpha: 1, scale: 1 });
  if (!animated || !shouldAnimateLanding({ prefersReducedMotion: reducedMotion })) return;

  gsap.timeline({ defaults: { ease: "power3.out" } })
    .fromTo(".title-block > *", { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.42 })
    .fromTo(".control-deck", { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.34 }, "<0.1");
}

function completeCinematic({ skipped = false } = {}) {
  cinematicCancelled = true;
  masterTimeline?.kill();
  sequence?.remove();
  skipButton?.remove();
  rememberCinematic();
  revealLanding({ animated: !skipped });
}

function playCinematic() {
  document.body.classList.add("intro-playing");
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
    document.body.classList.add("low-power");
  }

  gsap.set(".app-shell", { autoAlpha: 0.001, scale: 0.998 });
  gsap.set(".sequence-city", { autoAlpha: 0, scale: 1.08 });
  gsap.set(".gateway-ring, .sequence-prop, .sequence-title-white, .sequence-title-red", { autoAlpha: 0 });

  masterTimeline = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: () => completeCinematic() });
  masterTimeline
    .fromTo(".sequence-atmosphere", { autoAlpha: 0.45 }, { autoAlpha: 1, duration: 0.45 }, 0)
    .fromTo(".sequence-trail", { autoAlpha: 0, scaleX: 0.08 }, { autoAlpha: 1, scaleX: 1, duration: 0.62, stagger: 0.06, transformOrigin: "center" }, 0.18)
    .fromTo(".gateway-ring", { autoAlpha: 0, scale: 0.18, rotation: -40 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.72, stagger: 0.08 }, 0.6)
    .fromTo(".sequence-prop", { autoAlpha: 0, scale: 0.4, rotation: -14, z: -160 }, { autoAlpha: 1, scale: 1, rotation: 0, z: 0, duration: 0.6, stagger: 0.08 }, 0.9)
    .fromTo(".sequence-title-white", { autoAlpha: 0, yPercent: 112 }, { autoAlpha: 1, yPercent: 0, duration: 0.52 }, 1.48)
    .fromTo(".sequence-title-red", { autoAlpha: 0, yPercent: 118, rotationX: -30 }, { autoAlpha: 1, yPercent: 0, rotationX: 0, duration: 0.58 }, 1.64)
    .to(".sequence-sweep", { xPercent: 720, duration: 0.34, ease: "power2.inOut" }, 1.98)
    .to(".sequence-prop", { y: (index) => (index ? -12 : 10), rotation: (index) => (index ? 4 : -3), duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 2.22)
    .to(".sequence-camera", { scale: 4.8, z: 760, duration: 0.78, ease: "power2.in" }, 2.86)
    .to(".sequence-prop", { xPercent: (index) => (index ? 135 : -135), autoAlpha: 0, duration: 0.52, ease: "power2.in" }, 2.94)
    .to(".sequence-title", { autoAlpha: 0, scale: 1.1, duration: 0.38 }, 2.95)
    .to(".sequence-city", { autoAlpha: 1, scale: 1, duration: 0.72, ease: "power2.out" }, 3.02)
    .fromTo(".app-shell", { autoAlpha: 0.001, scale: 1.012 }, { autoAlpha: 1, scale: 1, duration: 0.72, ease: "power2.out" }, 3.36)
    .to(sequence, { autoAlpha: 0, duration: 0.46 }, 4.04);
}

enterButton?.addEventListener("click", () => { statusMessage.textContent = "Orbital Run is ready to enter."; });
document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector("[data-panel].is-current")?.classList.remove("is-current");
    button.classList.add("is-current");
    statusMessage.textContent = `${button.dataset.panel} selected.`;
  });
});

function revealGameverseGateway() {
  gameverseButton?.closest(".gameverse-gate")?.classList.add("is-revealed");
}

function initialiseGameverseGateway() {
  const gate = gameverseButton?.closest(".gameverse-gate");
  if (!gate) return;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealGameverseGateway();
    return;
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    revealGameverseGateway();
    observer.disconnect();
  }, { threshold: 0.46 });
  observer.observe(gate);
}

function enterGameverse() {
  if (!gameverseButton || !rouletteTransition) return;
  if (!shouldAnimateGameverseTransition({ prefersReducedMotion: reducedMotion })) {
    window.location.assign("gameverse.html");
    return;
  }

  const bounds = gameverseButton.getBoundingClientRect();
  const originX = bounds.left + bounds.width / 2 - window.innerWidth / 2;
  const originY = bounds.top + bounds.height / 2 - window.innerHeight / 2;
  const token = rouletteTransition.querySelector(".roulette-token");
  const rings = rouletteTransition.querySelectorAll(".roulette-ring");
  const cards = rouletteTransition.querySelectorAll(".roulette-shuffle img");

  document.body.classList.add("gameverse-transitioning");
  rouletteTransition.hidden = false;
  gsap.set(rouletteTransition, { autoAlpha: 1 });
  gsap.set(token, { autoAlpha: 1, x: originX, y: originY, scale: 0.18, rotation: 0 });
  gsap.set(rings, { autoAlpha: 0, scale: 0.12, rotation: -80 });
  gsap.set(cards, { autoAlpha: 0, scale: 0.2, x: 0, y: 0, rotationY: 0, rotationZ: 0 });

  gsap.timeline({ defaults: { ease: "power3.inOut" } })
    .to(gameverseButton, { autoAlpha: 0, duration: 0.12 }, 0)
    .to(token, { x: 0, y: 0, scale: 0.92, rotation: 160, duration: 0.52 }, 0)
    .to(token, { scale: 1.35, rotation: 270, autoAlpha: 0, duration: 0.34 }, 0.52)
    .to(rings, { autoAlpha: 1, scale: (index) => 1 + index * 0.22, rotation: (index) => index % 2 ? -145 : 145, duration: 0.54, stagger: 0.05 }, 0.46)
    .to(rings, { rotationX: 68, scale: (index) => 2.4 + index * 0.3, duration: 0.48 }, 0.98)
    .to(cards, { autoAlpha: 1, scale: 0.74, x: (index) => (index - 1) * 260, y: (index) => index === 1 ? -36 : 64, rotationY: (index) => (index - 1) * -28, rotationZ: (index) => (index - 1) * 12, duration: 0.38, stagger: 0.05 }, 0.94)
    .to(cards, { x: (index) => (index - 1) * 420, y: 250, scale: (index) => index === 1 ? 1 : 0.78, rotationY: (index) => (index - 1) * -34, duration: 0.42, ease: "power2.out" }, 1.34)
    .to(rings, { autoAlpha: 0, scale: 4.4, duration: 0.36 }, 1.55)
    .call(() => window.location.assign("gameverse.html"), [], 1.92);
}

gameverseButton?.addEventListener("click", enterGameverse);

startAmbientMotion();
initialiseGameverseGateway();
if (shouldPlayIntro({ hasSeenIntro: hasSeenCinematic(), prefersReducedMotion: reducedMotion })) {
  document.body.classList.add("intro-playing");
  preloadCinematicAssets().finally(() => {
    if (!cinematicCancelled) playCinematic();
  });
  skipButton?.addEventListener("click", () => completeCinematic({ skipped: true }));
} else {
  sequence?.remove();
  skipButton?.remove();
  revealLanding({ animated: false });
}
