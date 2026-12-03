const NUMERIC_KEYS = new Set(["trust", "health", "truth", "planet", "memory"]);

export const INITIAL_STATE = Object.freeze({
  era: "dial-up",
  year: "2006",
  trust: 50,
  health: 100,
  truth: 50,
  planet: 50,
  feathers: Object.freeze([]),
  flags: Object.freeze({}),
  memory: 100,
});

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function normalize(initial = {}) {
  const state = {
    ...INITIAL_STATE,
    ...initial,
    feathers: [...(initial.feathers ?? INITIAL_STATE.feathers)],
    flags: { ...(initial.flags ?? INITIAL_STATE.flags) },
  };

  for (const key of NUMERIC_KEYS) {
    state[key] = clamp(Number(state[key]) || 0, 0, 100);
  }

  return state;
}

/**
 * Small observable state store. Scenes never mutate the snapshot; they call
 * setState(patch) and the manager/scene re-reads state.get(). Patches merge
 * flags and append unique feathers so consequences accumulate across scenes.
 */
export function createState(initial = {}) {
  let current = normalize(initial);
  const listeners = new Set();

  function notify(patch) {
    const snapshot = get();
    for (const listener of [...listeners]) listener(snapshot, patch);
  }

  function get() {
    return {
      ...current,
      feathers: [...current.feathers],
      flags: { ...current.flags },
    };
  }

  function setState(patch = {}) {
    if (!patch || typeof patch !== "object") return get();

    const next = { ...current };

    for (const [key, value] of Object.entries(patch)) {
      if (key === "flags") {
        if (value && typeof value === "object") {
          next.flags = { ...next.flags, ...value };
        }
      } else if (key === "feathers") {
        if (Array.isArray(value)) {
          next.feathers = [...new Set([...next.feathers, ...value])];
        }
      } else if (NUMERIC_KEYS.has(key)) {
        next[key] = clamp(Number(value) || 0, 0, 100);
      } else if (key === "era" || key === "year") {
        next[key] = String(value);
      }
    }

    current = next;
    notify(patch);
    return get();
  }

  function reset() {
    current = normalize(initial);
    notify({});
    return get();
  }

  function subscribe(listener) {
    if (typeof listener !== "function") {
      throw new TypeError("state.subscribe: listener must be a function");
    }
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    get,
    setState,
    reset,
    subscribe,
  };
}
