const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const OWL_IMAGE = new URL("../../assets/WhatsApp Image 2026-12-03 at 10.44.09 PM.png", import.meta.url).href;
const OWL_FALLBACK = new URL("../../assets/owl.svg", import.meta.url).href;
const OWL_ANGRY = new URL("../../assets/owl-angry.webp", import.meta.url).href;
let angryAssetCheck;

function ensureAppContainer() {
  let app = document.getElementById("cine-app-shell");
  if (app) return app;
  app = document.createElement("div");
  app.id = "cine-app-shell";
  app.className = "cine-app-shell";
  const children = [...document.body.children].filter((el) =>
    !el.matches("script,style,link") && !el.classList.contains("cine-overlay"),
  );
  document.body.insertBefore(app, children[0] ?? null);
  children.forEach((el) => app.append(el));
  return app;
}

let inertLocks = 0;
let inertApp = null;
let returnFocus = null;
export const cine = Object.freeze({
  lock() {
    if (inertLocks === 0) {
      inertApp = ensureAppContainer();
      returnFocus = document.activeElement;
      inertApp.inert = true;
    }
    inertLocks += 1;
  },
  unlock() {
    if (inertLocks === 0) return;
    inertLocks -= 1;
    if (inertLocks !== 0) return;
    if (inertApp) inertApp.inert = false;
    if (returnFocus?.isConnected && typeof returnFocus.focus === "function") returnFocus.focus();
    inertApp = null;
    returnFocus = null;
  },
});

export function createSequencer(ui = {}) {
  const { bubble, output, owl, owlFrame = owl, angryOwl, scroll, skipButton = ui.skip } = ui;
  const controller = new AbortController();
  const { signal } = controller;
  const timers = new Set();
  const listeners = new Set();
  const animations = new Set();
  const frames = new Set();
  let activeLocks = 0;
  let disposed = false;

  function lock() {
    activeLocks += 1;
    cine.lock();
    if (activeLocks === 1) skipButton?.focus();
  }

  function unlock() {
    if (activeLocks === 0) return;
    activeLocks -= 1;
    cine.unlock();
  }

  function unlockAll() {
    while (activeLocks > 0) unlock();
  }

  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    const remove = () => target.removeEventListener(type, handler, options);
    listeners.add(remove);
    return () => { remove(); listeners.delete(remove); };
  }

  function sleep(ms) {
    if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
    if (prefersReducedMotion()) ms = Math.min(ms, 40);
    return new Promise((resolve, reject) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        removeAbort();
        resolve();
      }, ms);
      timers.add(id);
      const abort = () => {
        window.clearTimeout(id);
        timers.delete(id);
        removeAbort();
        reject(new DOMException("Aborted", "AbortError"));
      };
      const removeAbort = () => signal.removeEventListener("abort", abort);
      signal.addEventListener("abort", abort, { once: true });
    });
  }

  function animate(el, frames, options = {}) {
    if (!el || signal.aborted) return Promise.resolve();
    const reduced = prefersReducedMotion();
    const safeFrames = reduced ? frames.map((frame) => ({ opacity: frame.opacity ?? 1 })) : frames;
    const animation = el.animate?.(safeFrames, {
      ...options,
      duration: reduced ? Math.min(options.duration ?? 180, 180) : options.duration ?? 300,
      easing: options.easing ?? "ease",
      fill: options.fill ?? "both",
    });
    if (!animation) return sleep(reduced ? 30 : options.duration ?? 300);
    animations.add(animation);
    return new Promise((resolve) => {
      const finish = () => { animations.delete(animation); signal.removeEventListener("abort", cancel); resolve(); };
      const onFinish = () => { animation.removeEventListener("finish", onFinish); animation.cancel(); finish(); };
      const cancel = () => { animation.removeEventListener("finish", onFinish); animation.cancel(); finish(); };
      animation.addEventListener("finish", onFinish, { once: true });
      signal.addEventListener("abort", cancel, { once: true });
    });
  }

  async function typeInto(el, text, speed = 24) {
    if (!el) return;
    if (prefersReducedMotion()) { el.textContent = String(text); return; }
    el.textContent = "";
    const chars = [...String(text)];
    for (const char of chars) {
      if (signal.aborted) return;
      el.append(document.createTextNode(char));
      await sleep(speed);
    }
  }

  async function say(text) {
    if (!bubble) return;
    lock();
    try {
      bubble.hidden = false;
      bubble.classList.add("is-speaking");
      bubble.style.opacity = "";
      await animate(bubble, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
      if (!signal.aborted) bubble.style.opacity = "1";
      await typeInto(bubble, text, 34);
      if (!signal.aborted) await sleep(280);
    } finally {
      bubble.classList.remove("is-speaking");
      bubble.hidden = true;
      bubble.style.opacity = "";
      unlock();
    }
  }

  async function write(text, { style = "lore", target = output, speed = 36 } = {}) {
    if (!target) return;
    lock();
    let scrollFrame = 0;
    const keepLatestVisible = () => {
      if (scrollFrame || signal.aborted) return;
      scrollFrame = window.requestAnimationFrame(() => {
        frames.delete(scrollFrame);
        scrollFrame = 0;
        target.scrollTop = target.scrollHeight;
      });
      frames.add(scrollFrame);
    };
    try {
      target.replaceChildren();
      target.classList.add(`cine-write--${style}`);
      if (prefersReducedMotion()) {
        target.textContent = String(text);
        keepLatestVisible();
        return;
      }
      let count = 0;
      let word = null;
      for (const char of [...String(text)]) {
        if (signal.aborted) return;
        if (/\s/.test(char)) {
          target.append(document.createTextNode(char));
          word = null;
          continue;
        }
        if (!word) {
          word = document.createElement("span");
          word.className = "cine-word";
          target.append(word);
        }
        const letter = document.createElement("span");
        letter.className = "cine-letter";
        letter.textContent = char;
        word.append(letter);
        if (letter.animate) {
          const animation = letter.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "both" });
          animations.add(animation);
          animation.addEventListener("finish", () => animations.delete(animation), { once: true });
        }
        if (++count % 4 === 0) keepLatestVisible();
        await sleep(speed);
      }
      keepLatestVisible();
    } finally {
      unlock();
    }
  }

  async function scream(text) {
    lock();
    try {
      await say(text);
      if (signal.aborted || !owl) return;
      let useAngry = false;
      if (angryOwl) {
        angryAssetCheck ??= fetch(OWL_ANGRY, { method: "HEAD", cache: "force-cache" }).then((response) => response.ok).catch(() => false);
        useAngry = await angryAssetCheck;
        if (useAngry) {
          angryOwl.src = OWL_ANGRY;
          try { await angryOwl.decode(); } catch { useAngry = false; }
        }
      }
      if (signal.aborted) return;
      if (useAngry) { owl.hidden = true; angryOwl.hidden = false; }
      owlFrame?.classList.add("is-screaming");
      const target = useAngry ? angryOwl : owl;
      if (!prefersReducedMotion()) {
        await animate(target, [
          { transform: "scaleX(-1) scale(1) translateX(0) rotate(0deg)" },
          { transform: "scaleX(-1) scale(1.06) translateX(-7px) rotate(-2deg)" },
          { transform: "scaleX(-1) scale(1.06) translateX(7px) rotate(2deg)" },
          { transform: "scaleX(-1) scale(1) translateX(0) rotate(0deg)" },
        ], { duration: 600, iterations: 1 });
      }
      if (useAngry) { angryOwl.hidden = true; owl.hidden = false; }
      owlFrame?.classList.remove("is-screaming");
    } finally {
      owlFrame?.classList.remove("is-screaming");
      if (angryOwl) angryOwl.hidden = true;
      if (owl) owl.hidden = false;
      unlock();
    }
  }

  async function unroll(el = scroll) {
    if (!el) return;
    lock();
    try {
      el.hidden = false;
      if (prefersReducedMotion()) {
        el.style.transform = "translate(-50%, -50%)";
        await animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
      } else {
        await animate(el, [
          { opacity: 0, transform: "translate(-50%, -50%) scaleY(.025)" },
          { opacity: 1, transform: "translate(-50%, -50%) scaleY(1)" },
        ], { duration: 850, easing: "cubic-bezier(.18,.75,.28,1)" });
      }
      if (!signal.aborted) {
        el.style.opacity = "1";
        el.style.transform = "translate(-50%, -50%)";
      }
    } finally { unlock(); }
  }

  async function show(el) {
    if (!el) return;
    el.hidden = false;
    await animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    if (!signal.aborted) el.style.opacity = "1";
  }

  async function hide(el) {
    if (!el || el.hidden) return;
    await animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
    el.style.opacity = "0";
    el.hidden = true;
  }

  function waitFor(button) {
    if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
    return new Promise((resolve, reject) => {
      const done = () => { offClick(); signal.removeEventListener("abort", abort); resolve(); };
      const offClick = listen(button, "click", done, { once: true });
      const abort = () => { offClick(); reject(new DOMException("Aborted", "AbortError")); };
      signal.addEventListener("abort", abort, { once: true });
    });
  }

  function abort() {
    if (!signal.aborted) controller.abort();
    unlockAll();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    abort();
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    listeners.forEach((remove) => remove());
    listeners.clear();
    animations.forEach((animation) => animation.cancel());
    animations.clear();
    frames.forEach((frame) => window.cancelAnimationFrame(frame));
    frames.clear();
    unlockAll();
    document.body.classList.remove("cine-running", "cine-flare", "cine-dark", "cine-light");
  }

  async function run(steps) {
    let skipped = false;
    const esc = (event) => { if (event.key === "Escape") { skipped = true; abort(); } };
    const skip = () => { skipped = true; abort(); };
    const offKey = listen(document, "keydown", esc);
    const offSkip = listen(skipButton, "click", skip);
    try {
      for (const step of steps) {
        if (signal.aborted) break;
        await step();
      }
    } catch (error) {
      if (error?.name !== "AbortError") throw error;
      skipped = true;
    } finally {
      offKey(); offSkip();
      dispose();
    }
    return { skipped };
  }

  return { say, write, scream, show, hide, waitFor, sleep, run, animate, listen, lock, unlock, unroll, abort, dispose, get signal() { return signal; } };
}

export function loadCinematicStyles() {
  if (!document.querySelector('link[data-cinematic-styles="true"]')) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "./css/cinematic.css";
    stylesheet.dataset.cinematicStyles = "true";
    document.head.append(stylesheet);
  }
}

export function cinematicShell({ label = "Cinematic sequence", skipText = "Skip" } = {}) {
  loadCinematicStyles();
  ensureAppContainer();
  const overlay = document.createElement("section");
  overlay.className = "cine-overlay";
  overlay.setAttribute("aria-label", label);
  const voidLayer = document.createElement("div");
  voidLayer.className = "cine-void";
  voidLayer.setAttribute("aria-hidden", "true");
  const fogOne = document.createElement("span");
  fogOne.className = "cine-fog cine-fog--one";
  const fogTwo = document.createElement("span");
  fogTwo.className = "cine-fog cine-fog--two";
  voidLayer.append(fogOne, fogTwo);
  const owlFrame = document.createElement("div");
  owlFrame.className = "cine-owl-frame";
  owlFrame.style.setProperty("--beak-x", "50%");
  owlFrame.style.setProperty("--beak-y", "28%");
  const owl = document.createElement("img");
  owl.className = "cine-owl cine-owl--main";
  owl.src = OWL_IMAGE;
  owl.alt = "Hoot, the cloaked owl";
  owl.addEventListener("error", () => { owl.src = OWL_FALLBACK; }, { once: true });
  const angryOwl = document.createElement("img");
  angryOwl.className = "cine-owl cine-owl--angry";
  angryOwl.alt = "";
  angryOwl.setAttribute("aria-hidden", "true");
  angryOwl.hidden = true;
  const bubble = document.createElement("div");
  bubble.className = "cine-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-live", "polite");
  bubble.setAttribute("aria-atomic", "true");
  bubble.hidden = true;
  owlFrame.append(owl, angryOwl, bubble);
  const scroll = document.createElement("section");
  scroll.className = "cine-scroll";
  scroll.setAttribute("aria-label", "The story scroll");
  scroll.hidden = true;
  const output = document.createElement("div");
  output.className = "cine-output";
  output.setAttribute("aria-live", "off");
  scroll.append(output);
  const actions = document.createElement("div");
  actions.className = "cine-actions";
  const skip = document.createElement("button");
  skip.className = "cine-skip";
  skip.type = "button";
  skip.textContent = skipText;
  overlay.append(voidLayer, owlFrame, scroll, actions, skip);
  document.body.append(overlay);
  return {
    overlay,
    owl,
    owlFrame,
    angryOwl,
    bubble,
    scroll,
    output,
    actions,
    skip,
    remove() { overlay.remove(); },
  };
}

export function makeButton(text, className = "cine-button") {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.textContent = text;
  return button;
}

export function cinematicsDisabled() {
  return new URLSearchParams(window.location.search).has("skipcine");
}
