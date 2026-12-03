import { CONFIG } from "../config.js";

const OWL_URL = new URL("../../assets/owl.svg", import.meta.url).href;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const approach = (value, target, delta) => {
  if (value < target) return Math.min(value + delta, target);
  if (value > target) return Math.max(value - delta, target);
  return target;
};

/**
 * Hoot, the player. Coordinates are world-space pixels. Horizontal world
 * bounds are clamped here; vertical collisions and the floor come from the
 * collision solver passed to update().
 */
export function createPlayer({ world, config = CONFIG } = {}) {
  if (!world) throw new TypeError("createPlayer: world element is required");

  const { width, height } = config.player;
  const physics = config.physics;

  const el = document.createElement("div");
  el.id = "player";
  el.className = "player";
  el.dataset.player = "";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", "Hoot the owl");
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;

  const img = document.createElement("img");
  img.src = OWL_URL;
  img.alt = "";
  img.draggable = false;
  el.append(img);
  world.append(el);

  const state = {
    x: 0,
    y: 0,
    width,
    height,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyote: 0,
    airFlaps: physics.airFlaps,
    hurtTimer: 0,
  };

  const spawn = { x: 0, y: 0 };
  const bounds = { width: 0, height: 0 };

  function render() {
    el.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scaleX(${state.facing})`;
  }

  function setBounds(nextWidth, nextHeight) {
    bounds.width = Math.max(0, nextWidth);
    bounds.height = Math.max(0, nextHeight);

    state.x = clamp(state.x, 0, Math.max(0, bounds.width - width));
    state.y = Math.max(0, state.y);
    render();
  }

  function place(x, y) {
    state.x = x;
    state.y = y;
    state.vx = 0;
    state.vy = 0;
    state.grounded = false;
    state.coyote = 0;
    state.airFlaps = physics.airFlaps;
    state.hurtTimer = 0;
    el.classList.remove("is-hurt");
    render();
  }

  function setSpawn(x, y) {
    spawn.x = x;
    spawn.y = y;
  }

  function reset() {
    place(spawn.x, spawn.y);
  }

  function applyHurt(sourceX) {
    if (state.hurtTimer > 0) return false;

    const direction = state.x + width / 2 < sourceX ? -1 : 1;
    state.hurtTimer = physics.hurtInvuln;
    state.vx = direction * physics.hurtKnockbackX;
    state.vy = physics.hurtKnockbackY;
    state.grounded = false;
    state.coyote = 0;
    el.classList.add("is-hurt");
    return true;
  }

  function update(dt, input, solver = null) {
    if (state.hurtTimer > 0) {
      state.hurtTimer = Math.max(0, state.hurtTimer - dt);
      if (state.hurtTimer === 0) el.classList.remove("is-hurt");
    }

    const axis = input.axisX();

    if (axis !== 0) {
      const accel = state.grounded ? physics.groundAccel : physics.airAccel;
      state.vx = approach(state.vx, axis * physics.moveSpeed, accel * dt);
      state.facing = axis > 0 ? 1 : -1;
    } else {
      const friction = state.grounded ? physics.groundFriction : physics.airFriction;
      state.vx = approach(state.vx, 0, friction * dt);
    }

    if (input.justPressed("flap")) {
      if (state.grounded || state.coyote > 0) {
        state.vy = physics.flapImpulse;
        state.grounded = false;
        state.coyote = 0;
      } else if (state.airFlaps > 0) {
        state.airFlaps -= 1;
        state.vy = physics.flapImpulse;
      }
    }

    state.vy = Math.min(state.vy + physics.gravity * dt, physics.maxFall);

    const previousY = state.y;

    state.x += state.vx * dt;
    if (solver) solver.resolveX(state);

    if (state.x < 0) {
      state.x = 0;
      state.vx = 0;
    } else if (state.x + width > bounds.width) {
      state.x = Math.max(0, bounds.width - width);
      state.vx = 0;
    }

    state.grounded = false;
    state.y += state.vy * dt;
    if (solver) solver.resolveY(state, previousY);

    if (state.y < 0) {
      state.y = 0;
      if (state.vy < 0) state.vy = 0;
    }

    if (state.grounded) {
      state.coyote = physics.coyoteTime;
      state.airFlaps = physics.airFlaps;
    } else {
      state.coyote = Math.max(0, state.coyote - dt);
    }
  }

  return {
    el,
    state,
    spawn,
    update,
    render,
    setBounds,
    place,
    setSpawn,
    reset,
    applyHurt,
  };
}
