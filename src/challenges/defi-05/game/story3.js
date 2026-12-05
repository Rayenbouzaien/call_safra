// Scene 03 · The Way Back (scenes/03-the-way-back.md): title card → Nour's deck terminal, where the Owl tells what
// happened (beats A–E, terminal/scene3.js) → Challenge 03, the network hunt (terminal/net-panel.js) → beat F →
// white-out → end card, whose button opens the time-capsule site in a new tab.
//   story3.html                     full scene
//   story3.html?from=challenge      skip the title card and the intro: straight to the challenge
import { showEnding } from "./ending.js";
import * as sfx from "./sfx.js";
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);
const skip = params.get("from") === "challenge";

const stage = $("stage");
const fit = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `scale(${k})`; };
addEventListener("resize", fit); fit();

const panel = import("./terminal/net-panel.js");
const termWrap = $("term-wrap");

async function openTerminal() {
  termWrap.classList.add("open");
  requestAnimationFrame(() => termWrap.classList.add("show"));
  const { mountTerminal, fitTerminal, getTerm, startScene } = await panel;
  const term = getTerm();
  await new Promise((r) => requestAnimationFrame(r));
  mountTerminal($("term"));
  fitTerminal();
  term.focus();
  startScene({ skip });
}

// click anywhere on the deck (not on the dialogue box, the help panel or the end card) to type
stage.addEventListener("click", (e) => {
  if (e.target.closest("#owl-dlg, .hp-root, #fin, #title")) return;
  panel.then(({ getTerm }) => getTerm().focus());
});

// title card: waits for Enter / click (that first key press also unlocks the sound)
async function titleCard() {
  const title = $("title");
  title.classList.add("show");
  await sleep(1400);
  title.classList.add("ready");
  await new Promise((res) => {
    const go = (e) => {
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault?.();
      removeEventListener("keydown", go, true); title.removeEventListener("click", go);
      res();
    };
    addEventListener("keydown", go, true);
    title.addEventListener("click", go);
  });
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); a.resume().then(() => a.close()); } catch { /* no sound */ }
  title.classList.remove("show", "ready");
  sfx.ambience(["hall", "fan"]);
  sfx.whoosh();
  await sleep(700);
}

// eth0 indicator in the terminal title bar (net-panel.js dispatches net:up when beat E plugs the deck in)
document.addEventListener("net:up", () => { stage.classList.add("online"); $("net").textContent = "eth0 · 10.20.41.37"; });

// Challenge 03 solved (after beat F): white-out, then the end card with the way back (ending.js).
document.addEventListener("challenge:solved", (e) => {
  if (e.detail?.id !== 3) return;
  showEnding(e.detail, { onHidden: () => termWrap.classList.remove("show") });
});

(async () => {
  if (!skip) await titleCard();
  await openTerminal();
})();
