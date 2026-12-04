import { bus as defaultBus } from "../engine/bus.js";

/** Moods implemented by assets/pingu.svg. */
export const PINGU_MOODS = Object.freeze([
  "happy",
  "sad",
  "angry",
  "scared",
  "surprised",
  "sleeping",
]);

const MOOD_SET = new Set(PINGU_MOODS);
const DEFAULT_MOOD = "happy";
const DEFAULT_SRC = "./assets/pingu.svg";

let activePingu = null;

/** The currently mounted mascot, for scenes that need setMood/say/pulse. */
export function getPingu() {
  return activePingu;
}

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Mounts Pingu into a slot by fetching and inlining assets/pingu.svg.
 *
 * The SVG keeps its own #pingu root and mood group ids, so CSS can use
 * `#pingu[data-mood="..."]`. Returns immediately; `ready` settles once the
 * artwork is in the DOM. All methods are safe to call before that.
 */
export function mountPingu({
  slot = document.querySelector("#pingu-slot"),
  bus = defaultBus,
  src = DEFAULT_SRC,
  talkMs = 3200,
} = {}) {
  if (!slot) throw new TypeError("mountPingu: #pingu-slot is required");

  slot.replaceChildren();
  slot.removeAttribute("aria-hidden");
  slot.dataset.pingu = "loading";

  const wrap = document.createElement("div");
  wrap.className = "pingu-wrap";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "pingu-button";
  button.setAttribute("aria-label", "Pingu. Click for a hint.");

  const bubble = document.createElement("p");
  bubble.className = "pingu-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-live", "polite");

  wrap.append(button, bubble);
  slot.append(wrap);

  const controller = new AbortController();
  let svg = null;
  let mood = DEFAULT_MOOD;
  let sayTimer = 0;
  let destroyed = false;

  function applyMood(next) {
    mood = MOOD_SET.has(next) ? next : DEFAULT_MOOD;
    if (svg) svg.dataset.mood = mood;
    return mood;
  }

  function setMood(next) {
    return applyMood(next);
  }

  function say(text, ms = talkMs) {
    if (destroyed) return;
    window.clearTimeout(sayTimer);

    const message = String(text ?? "").trim();
    bubble.textContent = message;
    bubble.classList.toggle("is-visible", message.length > 0);

    if (message) {
      sayTimer = window.setTimeout(() => {
        bubble.classList.remove("is-visible");
      }, Math.max(800, ms));
    }
  }

  function pulse() {
    if (destroyed || !svg || prefersReducedMotion()) return;
    if (typeof button.animate === "function") {
      button.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.08)", offset: 0.45 },
          { transform: "scale(1)" },
        ],
        { duration: 320, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      );
    } else {
      button.classList.add("is-pulsing");
      window.setTimeout(() => button.classList.remove("is-pulsing"), 320);
    }
  }

  function handleClick() {
    pulse();
    bus.emit("pinguClick", { mood, pingu });
    document.dispatchEvent(
      new CustomEvent("pingu:click", { detail: { mood } }),
    );
  }

  button.addEventListener("click", handleClick);

  const ready = fetch(src, { signal: controller.signal })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }
      return response.text();
    })
    .then((markup) => {
      if (destroyed) return null;

      const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
      const root = parsed.documentElement;
      if (!root || root.nodeName.toLowerCase() !== "svg" || root.id !== "pingu") {
        throw new Error("expected an <svg id=\"pingu\"> root");
      }

      // The surrounding button carries the accessible name; keep the artwork
      // out of the accessibility tree so the two labels do not stack.
      root.setAttribute("aria-hidden", "true");
      root.removeAttribute("role");
      root.removeAttribute("aria-label");

      svg = document.importNode(root, true);
      svg.dataset.mood = mood;
      button.append(svg);
      slot.dataset.pingu = "ready";
      return svg;
    })
    .catch((error) => {
      if (destroyed || error?.name === "AbortError") return null;
      slot.dataset.pingu = "error";
      wrap.classList.add("pingu-wrap--fallback");
      button.classList.add("pingu-button--fallback");
      button.append("Pingu");
      console.error("Pingu could not load", error);
      return null;
    });

  const facade = {
    ready,
    setMood,
    say,
    pulse,
    destroy,
    get mood() {
      return mood;
    },
    get element() {
      return svg;
    },
    get button() {
      return button;
    },
  };

  function destroy() {
    destroyed = true;
    controller.abort();
    window.clearTimeout(sayTimer);
    button.removeEventListener("click", handleClick);
    wrap.remove();
    slot.replaceChildren();
    delete slot.dataset.pingu;
    if (activePingu === facade) activePingu = null;
    if (window.Pingu === facade) delete window.Pingu;
  }

  activePingu = facade;
  window.Pingu = facade;
  return facade;
}
