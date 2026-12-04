import { bus } from "./engine/bus.js";
import { createState } from "./story/state.js";
import { createTransition } from "./story/transition.js";
import { createSceneManager } from "./story/manager.js";
import { mountPingu } from "./ui/pingu.js";
import { scenes, timeline } from "./scenes/registry.js";

const root = document.querySelector("#scene-root");
const overlay = document.querySelector("#transition");
const yearEl = document.querySelector("#year-display");
const eraEl = document.querySelector("#era-display");
const memoryEl = document.querySelector("#memory-value");
const timelineEl = document.querySelector("#timeline");
const announcer = document.querySelector("#announcer");

if (!root || !overlay || !yearEl || !eraEl || !timelineEl || !announcer) {
  throw new Error("Hoot: the story shell is missing required elements");
}

const state = createState();
const pingu = mountPingu({
  slot: document.querySelector("#pingu-slot"),
  bus,
});
const transition = createTransition({ overlay });
const manager = createSceneManager({
  root,
  timeline,
  scenes,
  state,
  transition,
  yearEl,
  eraEl,
  memoryEl,
  timelineEl,
  announcer,
  bus,
});

manager.start();

if (new URLSearchParams(window.location.search).has("debug")) {
  window.__hoot = { state, manager, pingu, transition, timeline, scenes, bus };
  const jump = new URLSearchParams(window.location.search).get("scene");
  if (jump) manager.jumpTo(jump);
}

window.addEventListener("pagehide", () => manager.destroy());
