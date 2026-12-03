import { CONFIG } from "./config.js";
import { createLoop } from "./engine/loop.js";
import { createInput } from "./engine/input.js";
import { createPlayer } from "./engine/player.js";

const world = document.querySelector("#world");
const hint = document.querySelector(".controls-hint");

if (!world) {
  throw new Error("Hoot: #world is missing from index.html");
}

const input = createInput();
const player = createPlayer({ world, config: CONFIG });

function measureWorld() {
  player.setBounds(world.clientWidth, world.clientHeight);
}

measureWorld();

const startX = Math.max(
  24,
  world.clientWidth * CONFIG.player.startXRatio - CONFIG.player.width / 2,
);
const startY = Math.max(24, world.clientHeight * CONFIG.player.startYRatio);

player.setSpawn(startX, startY);
player.reset();

window.addEventListener("resize", measureWorld, { passive: true });

let hintDismissed = false;

function dismissHint() {
  if (hintDismissed || !hint) return;
  hintDismissed = true;
  hint.classList.add("is-hidden");
}

const loop = createLoop({
  update(dt) {
    player.update(dt, input);

    if (!hintDismissed && (input.axisX() !== 0 || input.justPressed("flap"))) {
      dismissHint();
    }

    input.endFrame();
  },
  render() {
    player.render();
  },
});

loop.start();

window.addEventListener("pagehide", () => {
  loop.stop();
  input.destroy();
});
