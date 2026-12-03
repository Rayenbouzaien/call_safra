import { CONFIG } from "../config.js";
import { bus as defaultBus } from "./bus.js";

const SELECTOR = "[data-solid],[data-hazard],[data-pickup],[data-trigger]";

// Sub-pixel layout means a player resting exactly on a platform can still
// overlap it by ~0.0001px. Ignore that sliver when resolving horizontal
// movement so standing on a platform never shoves the player sideways.
const X_SKIN = 0.5;

const overlaps = (a, b) => {
  const width = a.width ?? a.w;
  const height = a.height ?? a.h;
  return (
    a.x < b.x + b.w &&
    a.x + width > b.x &&
    a.y < b.y + b.h &&
    a.y + height > b.y
  );
};

const overlapsHorizontally = (a, b) => {
  const width = a.width ?? a.w;
  const height = a.height ?? a.h;
  return (
    a.x < b.x + b.w - X_SKIN &&
    a.x + width > b.x + X_SKIN &&
    a.y + height > b.y + X_SKIN &&
    a.y < b.y + b.h - X_SKIN
  );
};

const isOneWay = (el) =>
  el.hasAttribute("data-oneway") || el.getAttribute("data-solid") === "oneway";

function enabledByFilter(el, context) {
  const filter = el.dataset.solidIn;
  if (!filter) return true;

  const era = context?.era ?? "";
  const flags = context?.flags ?? {};
  return filter.split(",").some((raw) => {
    const token = raw.trim();
    return token !== "" && (token === era || Boolean(flags[token]));
  });
}

/**
 * Builds a rect cache for tagged elements in the active chapter roots, then
 * resolves the player against solids and reports pickups/hazards/triggers.
 *
 * measure() should run once per simulation step; refresh() must run after
 * chapter mounting or any dynamic DOM insertion.
 */
export function createCollisions({
  world,
  root = world,
  config = CONFIG,
  getContext = () => ({ era: document.body.dataset.era, flags: {} }),
  bus = defaultBus,
} = {}) {
  if (!world) throw new TypeError("createCollisions: world element is required");

  let roots = [root].filter(Boolean);
  let entries = [];

  const hazardCooldowns = new Map();
  const repeatCooldowns = new Map();

  function refresh() {
    const seen = new Set();
    entries = [];

    for (const scope of roots) {
      if (!scope) continue;
      for (const el of scope.querySelectorAll(SELECTOR)) {
        if (seen.has(el)) continue;
        seen.add(el);
        entries.push({
          el,
          solid: el.hasAttribute("data-solid"),
          hazard: el.hasAttribute("data-hazard"),
          pickup: el.hasAttribute("data-pickup"),
          trigger: el.hasAttribute("data-trigger"),
          rect: { x: 0, y: 0, w: 0, h: 0 },
          active: true,
        });
      }
    }

    hazardCooldowns.clear();
    repeatCooldowns.clear();
  }

  function measure() {
    const context = getContext();
    const worldRect = world.getBoundingClientRect();

    for (const entry of entries) {
      const rect = entry.el.getBoundingClientRect();
      entry.rect.x = rect.left - worldRect.left;
      entry.rect.y = rect.top - worldRect.top;
      entry.rect.w = rect.width;
      entry.rect.h = rect.height;
      entry.active =
        !entry.el.hidden &&
        entry.el.dataset.active !== "false" &&
        enabledByFilter(entry.el, context);
    }
  }

  function resolveX(state) {
    for (const entry of entries) {
      if (!entry.active || !entry.solid || isOneWay(entry.el)) continue;

      const rect = entry.rect;
      if (!overlapsHorizontally(state, rect)) continue;

      if (state.vx > 0) {
        state.x = rect.x - state.width;
      } else if (state.vx < 0) {
        state.x = rect.x + rect.w;
      } else if (state.x + state.width / 2 < rect.x + rect.w / 2) {
        state.x = rect.x - state.width;
      } else {
        state.x = rect.x + rect.w;
      }

      state.vx = 0;
    }
  }

  function resolveY(state, previousY) {
    const previousBottom = previousY + state.height;

    for (const entry of entries) {
      if (!entry.active || !entry.solid) continue;

      const rect = entry.rect;
      if (isOneWay(entry.el)) {
        if (state.vy <= 0) continue;
        if (previousBottom > rect.y + 1.5) continue;
      }

      if (!overlaps(state, rect)) continue;

      if (state.vy > 0) {
        state.y = rect.y - state.height;
        state.vy = 0;
        state.grounded = true;

        if (entry.el.hasAttribute("data-bounce")) {
          const force = Number.parseFloat(entry.el.dataset.bounce);
          state.vy =
            Number.isFinite(force) && force !== 0
              ? -Math.abs(force)
              : config.physics.bounceImpulse;
          state.grounded = false;
        }
      } else if (state.vy < 0) {
        state.y = rect.y + rect.h;
        state.vy = 0;
      }
    }
  }

  function checkOverlaps(state) {
    const now = performance.now() / 1000;

    for (const entry of entries) {
      if (!entry.active) continue;

      const rect = entry.rect;
      if (rect.w <= 0 || rect.h <= 0 || !overlaps(state, rect)) continue;

      const el = entry.el;

      if (entry.pickup && el.dataset.collected !== "true" && !el.hidden) {
        el.dataset.collected = "true";
        el.hidden = true;
        bus.emit("pickup", {
          el,
          kind: el.dataset.pickup || "pickup",
          fact: el.dataset.fact || null,
        });
      }

      if (entry.hazard) {
        const next = hazardCooldowns.get(el) ?? 0;
        if (now >= next) {
          hazardCooldowns.set(el, now + config.collisions.hazardCooldown);
          bus.emit("hazardHit", {
            el,
            damage: Number(el.dataset.damage) || 10,
            sourceX: rect.x + rect.w / 2,
            sourceY: rect.y + rect.h / 2,
          });
        }
      }

      if (entry.trigger) {
        if (el.hasAttribute("data-repeat")) {
          const next = repeatCooldowns.get(el) ?? 0;
          if (now >= next) {
            repeatCooldowns.set(el, now + config.collisions.triggerRepeatCooldown);
            el.dataset.fired = "true";
            bus.emit("trigger", { el, type: el.dataset.trigger || "trigger" });
          }
        } else if (el.dataset.fired !== "true") {
          el.dataset.fired = "true";
          bus.emit("trigger", { el, type: el.dataset.trigger || "trigger" });
        }
      }
    }
  }

  function setRoots(nextRoots) {
    roots = [...nextRoots].filter(Boolean);
    refresh();
  }

  return {
    refresh,
    measure,
    resolveX,
    resolveY,
    checkOverlaps,
    setRoots,
    getEntries() {
      return entries;
    },
    destroy() {
      entries = [];
      hazardCooldowns.clear();
      repeatCooldowns.clear();
    },
  };
}
