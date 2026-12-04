// Fullscreen for the scene pages (prologue, story, story2, story3): a small ⛶ button (top right, shows when the mouse
// moves) and the F key. Inside game.html (the game shell, which keeps fullscreen across scene changes) it asks the
// shell to toggle; opened on its own, the page toggles itself.
// F is ignored while typing in a terminal or a text field, and with Ctrl/Alt/Meta.
const inShell = window.parent !== window;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
let shellFull = false;   // the shell's state, when inside it
const isFull = () => (inShell ? shellFull : !!fsEl());

export function toggleFullscreen() {
  if (inShell) { window.parent.postMessage({ type: "cyber-escape:fullscreen" }, "*"); return; }
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else {
    const el = document.documentElement;
    (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
  }
}

const css = document.createElement("style");
css.textContent = `
#fs-btn { position: fixed; top: 12px; right: 12px; z-index: 9999; display: flex; align-items: center; gap: 8px;
          padding: 6px 11px; border-radius: 6px; cursor: pointer; font: 12px Consolas, monospace; letter-spacing: 2px;
          color: #f3e6d0; background: rgba(10,8,6,.72); border: 1px solid rgba(217,146,90,.55);
          opacity: 0; transition: opacity .35s; pointer-events: none; }
#fs-btn.on { opacity: .9; pointer-events: auto; }
#fs-btn:hover { opacity: 1; background: rgba(30,20,12,.9); border-color: #d9925a; }
#fs-btn .ic { font-size: 15px; line-height: 1; }
#fs-btn kbd { font: inherit; font-size: 11px; padding: 1px 6px; border-radius: 3px; background: rgba(255,255,255,.1); }`;
document.head.appendChild(css);

const btn = document.createElement("button");
btn.id = "fs-btn";
btn.type = "button";
const render = () => {
  btn.innerHTML = isFull() ? `<span class="ic">⤡</span>QUITTER LE PLEIN ÉCRAN <kbd>F</kbd>` : `<span class="ic">⛶</span>PLEIN ÉCRAN <kbd>F</kbd>`;
  btn.title = isFull() ? "Quitter le plein écran (F)" : "Plein écran (F)";
};
render();
document.body.appendChild(btn);
// clicks on the button must not reach the page (they would advance the story or focus the terminal)
btn.addEventListener("click", (e) => { e.stopPropagation(); toggleFullscreen(); });
for (const ev of ["mousedown", "pointerdown"]) btn.addEventListener(ev, (e) => e.stopPropagation());

// show the button when the mouse moves, hide it after 2.5 s still
let hideT = 0;
const show = () => { btn.classList.add("on"); clearTimeout(hideT); hideT = setTimeout(() => btn.classList.remove("on"), 2500); };
addEventListener("mousemove", show, { passive: true });
show();

addEventListener("keydown", (e) => {
  if ((e.key !== "f" && e.key !== "F") || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (e.target.closest?.(".xterm, input, textarea, [contenteditable]")) return;   // typing, not a shortcut
  e.preventDefault();
  toggleFullscreen();
});

document.addEventListener("fullscreenchange", render);
document.addEventListener("webkitfullscreenchange", render);
addEventListener("message", (e) => {
  if (e.data?.type === "cyber-escape:fullscreen-state") { shellFull = !!e.data.on; render(); }
});
