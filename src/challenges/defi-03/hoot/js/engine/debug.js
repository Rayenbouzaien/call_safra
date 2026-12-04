import { bus as defaultBus } from "./bus.js";

const TRACKED_EVENTS = [
  "pickup",
  "hazardHit",
  "trigger",
  "respawn",
  "rewindStart",
  "rewindEnd",
  "win",
  "gameOver",
];

/**
 * Optional debug overlay enabled with ?debug. Adds collider outlines, live
 * player/camera values, an event ticker, god mode, and a respawn button.
 */
export function createDebug({
  world,
  player,
  camera,
  collisions,
  bus = defaultBus,
} = {}) {
  const enabled = new URLSearchParams(window.location.search).has("debug");
  if (!enabled) {
    return {
      enabled: false,
      godMode: false,
      render() {},
      destroy() {},
    };
  }

  const layer = document.createElement("div");
  layer.className = "debug-layer";
  layer.setAttribute("aria-hidden", "true");
  world.append(layer);

  const panel = document.createElement("aside");
  panel.className = "debug-panel";
  panel.innerHTML = `
    <h2>DEBUG</h2>
    <dl>
      <dt>FPS</dt><dd data-field="fps">—</dd>
      <dt>Player</dt><dd data-field="player">—</dd>
      <dt>Velocity</dt><dd data-field="velocity">—</dd>
      <dt>Grounded</dt><dd data-field="grounded">—</dd>
      <dt>Colliders</dt><dd data-field="count">—</dd>
      <dt>Camera</dt><dd data-field="camera">—</dd>
      <dt>Last event</dt><dd data-field="event">—</dd>
    </dl>
    <label><input type="checkbox" data-god> God mode</label>
    <button type="button" data-respawn>Respawn</button>
  `;
  document.body.append(panel);

  const fields = {
    fps: panel.querySelector('[data-field="fps"]'),
    player: panel.querySelector('[data-field="player"]'),
    velocity: panel.querySelector('[data-field="velocity"]'),
    grounded: panel.querySelector('[data-field="grounded"]'),
    count: panel.querySelector('[data-field="count"]'),
    camera: panel.querySelector('[data-field="camera"]'),
    event: panel.querySelector('[data-field="event"]'),
  };
  const godInput = panel.querySelector("[data-god]");
  const respawnButton = panel.querySelector("[data-respawn]");

  const outlineByElement = new Map();
  const playerOutline = document.createElement("div");
  playerOutline.className = "debug-outline player";
  layer.append(playerOutline);

  let godMode = false;
  let lastEvent = "—";
  let frames = 0;
  let fps = 0;
  let fpsWindowStart = performance.now();
  let panelUpdatedAt = 0;

  const unsubscribers = TRACKED_EVENTS.map((name) =>
    bus.on(name, (payload) => {
      const detail = payload?.type || payload?.kind || payload?.reason;
      lastEvent = detail ? `${name}:${detail}` : name;
    }),
  );

  godInput.addEventListener("change", () => {
    godMode = godInput.checked;
    panel.classList.toggle("is-god", godMode);
  });

  respawnButton.addEventListener("click", () => {
    player.reset();
    camera.snap(player.state);
  });

  function updateOutlines() {
    const seen = new Set();

    for (const entry of collisions.getEntries()) {
      const rect = entry.rect;
      if (rect.w <= 0 || rect.h <= 0) continue;

      seen.add(entry.el);
      let outline = outlineByElement.get(entry.el);
      if (!outline) {
        outline = document.createElement("div");
        layer.append(outline);
        outlineByElement.set(entry.el, outline);
      }

      outline.className = "debug-outline";
      if (entry.solid) outline.classList.add("solid");
      if (entry.hazard) outline.classList.add("hazard");
      if (entry.pickup) outline.classList.add("pickup");
      if (entry.trigger) outline.classList.add("trigger");
      if (!entry.active) outline.classList.add("inactive");

      outline.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
      outline.style.width = `${rect.w}px`;
      outline.style.height = `${rect.h}px`;
    }

    for (const [el, outline] of outlineByElement) {
      if (!seen.has(el)) {
        outline.remove();
        outlineByElement.delete(el);
      }
    }

    const state = player.state;
    playerOutline.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`;
    playerOutline.style.width = `${state.width}px`;
    playerOutline.style.height = `${state.height}px`;
  }

  function updatePanel() {
    const state = player.state;
    const entries = collisions.getEntries();
    const activeCount = entries.filter((entry) => entry.active).length;

    fields.fps.textContent = String(fps);
    fields.player.textContent = `${Math.round(state.x)}, ${Math.round(state.y)}`;
    fields.velocity.textContent = `${Math.round(state.vx)}, ${Math.round(state.vy)}`;
    fields.grounded.textContent = state.grounded ? "yes" : "no";
    fields.count.textContent = `${entries.length} (${activeCount} active)`;
    fields.camera.textContent = `${Math.round(camera.state.x)}, ${Math.round(camera.state.y)}`;
    fields.event.textContent = lastEvent;
  }

  function render() {
    const now = performance.now();
    frames += 1;
    const elapsed = now - fpsWindowStart;
    if (elapsed >= 500) {
      fps = Math.round((frames * 1000) / elapsed);
      frames = 0;
      fpsWindowStart = now;
    }

    updateOutlines();
    if (now - panelUpdatedAt >= 250) {
      panelUpdatedAt = now;
      updatePanel();
    }
  }

  updatePanel();

  return {
    enabled: true,
    get godMode() {
      return godMode;
    },
    render,
    destroy() {
      for (const unsubscribe of unsubscribers) unsubscribe();
      panel.remove();
      layer.remove();
      outlineByElement.clear();
    },
  };
}
