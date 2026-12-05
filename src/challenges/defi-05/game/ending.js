// The game's ending (Scene 03, after beat F): white-out, then the end card whose button opens the time-capsule site.
// Shared by story2.html (Scene 02 continuing into Scene 03 in the same terminal) and story3.html (Scene 03 on its own).
// Self-contained: injects its CSS and markup into #stage. Usage: showEnding(detail of challenge:solved { id: 3 }).
import * as sfx from "./sfx.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `
#fin-white { position: absolute; inset: 0; background: #fff; opacity: 0; transition: opacity 2.2s ease-in; z-index: 50; pointer-events: none; }
#fin-white.on { opacity: 1; }
#fin { position: absolute; inset: 0; display: none; z-index: 60; opacity: 0; transition: opacity 1.6s; pointer-events: auto; cursor: default;
       flex-direction: column; align-items: center; justify-content: center; text-align: center;
       font-family: Consolas, "Courier New", monospace;
       background: radial-gradient(ellipse at center, #f6efe2 0%, #e7dcc8 60%, #cbbda5 100%); color: #2a1d12; }
#fin.on { display: flex; }
#fin.show { opacity: 1; }
#fin .yr { font-family: Georgia, serif; font-size: 30px; letter-spacing: 10px; color: #8a6a48; }
#fin .yr b { color: #2a1d12; font-weight: normal; }
#fin .h { font-family: Georgia, serif; font-size: 50px; margin-top: 18px; letter-spacing: 1px; }
#fin .s { font-size: 14px; letter-spacing: 3px; color: #6f5a44; margin-top: 14px; }
#fin-go { margin-top: 44px; display: inline-flex; align-items: center; gap: 14px; padding: 16px 30px; border-radius: 8px;
          font: bold 18px Consolas, monospace; letter-spacing: 5px; color: #fff8ec; background: #2f6b4f; text-decoration: none;
          box-shadow: 0 5px 0 #1d4433, 0 0 30px rgba(47,107,79,.45); transition: transform .06s, box-shadow .06s, filter .15s; }
#fin-go:hover { filter: brightness(1.12); }
#fin-go:active { transform: translateY(3px); box-shadow: 0 2px 0 #1d4433, 0 0 30px rgba(47,107,79,.45); }
#fin .links { margin-top: 26px; font-size: 13px; letter-spacing: 3px; }
#fin .links a { color: #6f5a44; text-decoration: none; margin: 0 12px; border-bottom: 1px dotted #a08a70; }
#fin .links a:hover { color: #2a1d12; }
#fin .st { font-size: 12px; letter-spacing: 3px; color: #8f7b66; margin-top: 30px; }`;

const HTML = `
<div class="yr">2091 → <b>2026</b></div>
<div class="h">L’avenir n’est pas encore un musée.</div>
<div class="s">Le Conservateur compte toujours. Cette fois, comptez tout.</div>
<a id="fin-go" href="#" target="_blank" rel="noopener noreferrer">RETOURNER EN 2026 <span>↗</span></a>
<div class="links"><a href="story2.html">REJOUER LES SCÈNES 02–03</a><a href="prologue.html">REJOUER DEPUIS LE DÉBUT</a><a href="/" target="_top">MENU</a></div>
<div class="st" id="fin-stats"></div>`;

function mount() {
  if (document.getElementById("fin")) return;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));
  const stage = document.getElementById("stage") || document.body;
  const white = Object.assign(document.createElement("div"), { id: "fin-white" });
  const fin = Object.assign(document.createElement("div"), { id: "fin", innerHTML: HTML });
  // clicks on the end card stay there (the page would otherwise advance a story or focus a terminal)
  fin.addEventListener("click", (e) => e.stopPropagation());
  stage.append(white, fin);
}

/** White-out, then the end card. detail: { failedAttempts, hintsUsed, ms, skipped, solutionViewed, url }. */
export async function showEnding({ failedAttempts = 0, hintsUsed = 0, ms = 0, skipped = false, solutionViewed = false, url } = {}, { onHidden } = {}) {
  mount();
  if (url) document.getElementById("fin-go").href = url;
  document.getElementById("fin-stats").textContent = `${skipped ? "DÉFI PASSÉ · " : ""}MAUVAIS LIENS ${failedAttempts} · INDICES ${hintsUsed}` +
    `${solutionViewed ? " · SOLUTION CONSULTÉE" : ""} · TEMPS ${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
  await sleep(600);
  const white = document.getElementById("fin-white"), fin = document.getElementById("fin");
  white.classList.add("on");
  sfx.ambience([], 2.5);
  sfx.swell(0.3);
  setTimeout(sfx.chime, 1800);
  await sleep(2400);
  onHidden?.();                  // under the white: hide the terminal
  fin.classList.add("on");
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  fin.classList.add("show");
  await sleep(1700);
  white.classList.remove("on");
}
