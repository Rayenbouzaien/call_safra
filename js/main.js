import { CONFIG } from "./config.js";
import { createLoop } from "./engine/loop.js";
import { createInput } from "./engine/input.js";
import { createPlayer } from "./engine/player.js";
import { bus } from "./engine/bus.js";
import { createCollisions } from "./engine/collisions.js";
import { createCamera } from "./engine/camera.js";
import { createDebug } from "./engine/debug.js";

const stage = document.querySelector("#stage");
const world = document.querySelector("#world");
const hint = document.querySelector(".controls-hint");

if (!stage || !world) {
  throw new Error("Hoot: #stage and #world are required");
}

const input = createInput();
const player = createPlayer({ world, config: CONFIG });
const camera = createCamera({ world, stage, config: CONFIG });

const collisions = createCollisions({
  world,
  root: world,
  config: CONFIG,
  bus,
  getContext: () => ({
    era: document.body.dataset.era || "2006",
    flags: {},
  }),
});
collisions.refresh();

const debug = createDebug({ world, player, camera, collisions, bus });

const worldSize = { width: 0, height: 0 };

function measureWorld() {
  worldSize.width = world.clientWidth;
  worldSize.height = world.clientHeight;
  player.setBounds(worldSize.width, worldSize.height);
  camera.resize();
}

measureWorld();

function findSpawn() {
  const marker = world.querySelector("[data-spawn]");
  if (!marker) {
    return {
      x: Math.max(24, worldSize.width * CONFIG.player.startXRatio - CONFIG.player.width / 2),
      y: Math.max(24, worldSize.height * CONFIG.player.startYRatio),
    };
  }

  const worldRect = world.getBoundingClientRect();
  const rect = marker.getBoundingClientRect();
  return {
    x: rect.left - worldRect.left,
    y: rect.top - worldRect.top,
  };
}

const spawn = findSpawn();
player.setSpawn(spawn.x, spawn.y);
player.reset();
camera.snap(player.state);

window.addEventListener(
  "resize",
  () => {
    measureWorld();
    camera.snap(player.state);
  },
  { passive: true },
);

bus.on("hazardHit", (event) => {
  if (debug.godMode) return;
  player.applyHurt(event.sourceX);
});

let hintDismissed = false;

function dismissHint() {
  if (hintDismissed || !hint) return;
  hintDismissed = true;
  hint.classList.add("is-hidden");
}

function checkFall() {
  if (player.state.y <= worldSize.height + 240) return;
  bus.emit("respawn", { reason: "fall" });
  player.reset();
  camera.snap(player.state);
}

function step(dt) {
  collisions.measure();
  player.update(dt, input, collisions);
  collisions.checkOverlaps(player.state);
  checkFall();
  camera.update(dt, player.state);

  if (!hintDismissed && (input.axisX() !== 0 || input.justPressed("flap"))) {
    dismissHint();
  }

  input.endFrame();
}

const loop = createLoop({
  update: step,
  render() {
    player.render();
    debug.render();
  },
});

if (debug.enabled) {
  window.__hoot = {
    player,
    camera,
    collisions,
    debug,
    bus,
    input,
    loop,
    step,
    worldSize,
  };
}

loop.start();

window.addEventListener("pagehide", () => {
  loop.stop();
  input.destroy();
  debug.destroy();
});
