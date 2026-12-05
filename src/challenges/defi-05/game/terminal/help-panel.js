// Help buttons for a challenge: [ 💡 HINT ] [ Skip ] [ View solution ]. A separate bar on the stage, under the terminal
// window (#term-wrap), shown while the terminal is open; its cards float above the bar, outside the terminal.
// Shared by Challenge 01 (xterm-panel.js) and Challenge 02 (deck-panel.js). Self-contained: injects its own CSS.
//
//   HINT           opens a card over the terminal with progressive, plain-language hints ("HINT 2 / 4").
//                  The first press unlocks hint 1; "Show next hint" unlocks the next; ◀ ▶ re-read unlocked ones.
//   Skip           asks to confirm, then calls onSkip() (the challenge ends as skipped and the story goes on).
//   View solution  warns about spoilers, then shows the step-by-step walkthrough (click a command to copy it).
//
// mountHelpPanel({ wrap, hints: string[], solution: { steps: [{ cmd, why }], answer: { label, value } },
//                  onHint(n), onSkip(), onSolution(), accent })

const CSS = `
.hp-root { position: absolute; left: 50%; top: 612px; width: 980px; transform: translateX(-50%); z-index: 30;
           display: none; opacity: 0; transition: opacity .25s; font-family: Consolas, monospace; }
#term-wrap.open ~ .hp-root { display: block; }
#term-wrap.show ~ .hp-root { opacity: 1; }
.hp-bar { display: flex; gap: 12px; align-items: stretch; height: 46px; }
.hp-bar button { font: 13px Consolas, monospace; letter-spacing: 2px; cursor: pointer; border-radius: 5px; transition: background .15s, transform .05s; }
.hp-bar button:active { transform: translateY(1px); }
.hp-hint { flex: 1; display: flex; align-items: center; justify-content: center; gap: 12px; padding: 9px 16px;
           font-size: 17px !important; font-weight: bold; letter-spacing: 4px !important; color: #1a1205; background: var(--hp-accent);
           border: 2px solid var(--hp-accent); box-shadow: 0 0 18px var(--hp-glow); }
.hp-hint:hover { filter: brightness(1.12); }
.hp-hint .hp-count { font-size: 12px; font-weight: normal; letter-spacing: 2px; padding: 2px 8px; border-radius: 10px; background: rgba(0,0,0,.18); }
.hp-sec { flex: none; width: 190px; padding: 9px 10px; color: #cfe0d7; background: rgba(10,16,13,.92); border: 1px solid #4b6a5e;
          box-shadow: 0 6px 18px rgba(0,0,0,.5); }
.hp-sec:hover { color: #fff; border-color: #8fa89c; background: rgba(22,32,27,.95); }
.hp-sec.hp-danger:hover { color: #ffb4a8; border-color: #ff6b5a; }
.hp-bar button:disabled { opacity: .4; cursor: default; filter: none; }
.hp-pop { position: absolute; left: 30px; right: 30px; bottom: 58px; display: none; max-height: 470px; overflow: auto;
          background: linear-gradient(180deg, rgba(14,20,17,.98), rgba(8,12,10,.98)); border: 1px solid var(--hp-accent); border-radius: 6px;
          padding: 18px 22px 16px; box-shadow: 0 14px 40px rgba(0,0,0,.75), 0 0 24px var(--hp-glow); font-family: Consolas, monospace; color: #e6efe9; }
.hp-pop.on { display: block; }
.hp-pop h3 { margin: 0 0 10px; font-size: 13px; letter-spacing: 4px; color: var(--hp-accent); font-weight: bold; }
.hp-pop .hp-x { position: absolute; top: 10px; right: 12px; background: none; border: 1px solid #3c5a4f; color: #8fa89c; cursor: pointer;
                font: 12px Consolas, monospace; padding: 2px 8px; border-radius: 3px; }
.hp-pop .hp-x:hover { color: #fff; border-color: #8fa89c; }
.hp-pop p { margin: 0; font-size: 17px; line-height: 1.55; }
.hp-pop code { color: var(--hp-accent); background: rgba(255,255,255,.06); padding: 1px 6px; border-radius: 3px; }
.hp-row { display: flex; gap: 10px; align-items: center; margin-top: 16px; }
.hp-row .hp-sp { flex: 1; }
.hp-row button { font: 13px Consolas, monospace; letter-spacing: 2px; cursor: pointer; padding: 7px 14px; border-radius: 4px;
                 color: #cfe0d7; background: transparent; border: 1px solid #3c5a4f; }
.hp-row button:hover:not(:disabled) { border-color: #8fa89c; color: #fff; }
.hp-row button:disabled { opacity: .35; cursor: default; }
.hp-row button.hp-main { color: #1a1205; background: var(--hp-accent); border-color: var(--hp-accent); font-weight: bold; }
.hp-row button.hp-warn { color: #fff; background: #c2412f; border-color: #c2412f; font-weight: bold; }
.hp-dots { display: flex; gap: 6px; } .hp-dots i { width: 9px; height: 9px; border-radius: 50%; background: #2c3d35; }
.hp-dots i.on { background: var(--hp-accent); } .hp-dots i.cur { box-shadow: 0 0 0 2px rgba(255,255,255,.5); }
.hp-steps { margin: 4px 0 0; padding: 0; list-style: none; counter-reset: s; }
.hp-steps li { counter-increment: s; position: relative; padding: 8px 0 8px 34px; border-bottom: 1px dashed #23332c; font-size: 15px; line-height: 1.5; }
.hp-steps li::before { content: counter(s); position: absolute; left: 0; top: 9px; width: 22px; height: 22px; border-radius: 50%;
                       background: var(--hp-accent); color: #1a1205; font-weight: bold; font-size: 12px; text-align: center; line-height: 22px; }
.hp-steps .hp-cmd { display: inline-block; cursor: copy; color: var(--hp-accent); background: rgba(255,255,255,.06); padding: 2px 8px;
                    border-radius: 3px; margin-bottom: 3px; word-break: break-all; }
.hp-steps .hp-cmd:hover { background: rgba(255,255,255,.13); }
.hp-steps .hp-cmd.copied::after { content: '  ✓ copié'; color: #7ff0a6; }
.hp-steps .hp-why { display: block; color: #b9c9c0; }
.hp-answer { margin-top: 14px; padding: 12px 16px; border: 1px solid var(--hp-accent); border-radius: 4px; font-size: 16px; }
.hp-answer b { color: var(--hp-accent); font-size: 20px; letter-spacing: 2px; margin-left: 8px; }
`;

import * as sfx from "../sfx.js";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// `code` spans in hint text: backticks become <code>
const rich = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

export function mountHelpPanel({ wrap, hints, solution, onHint, onSkip, onSolution, accent = "#f0a868", glow = "rgba(240,168,104,.35)" }) {
  if (!document.getElementById("hp-css")) {
    document.head.appendChild(Object.assign(document.createElement("style"), { id: "hp-css", textContent: CSS }));
  }
  // a separate element on the stage, right after the terminal window (shown while the terminal is open)
  const root = document.createElement("div");
  root.className = "hp-root";
  root.style.setProperty("--hp-accent", accent);
  root.style.setProperty("--hp-glow", glow);
  wrap.after(root);

  const bar = document.createElement("div");
  bar.className = "hp-bar";
  bar.innerHTML = `
    <button class="hp-hint" data-a="hint">💡 INDICE <span class="hp-count"></span></button>
    <button class="hp-sec hp-danger" data-a="skip">PASSER ⏭</button>
    <button class="hp-sec" data-a="sol">VOIR LA SOLUTION</button>`;
  const pop = document.createElement("div");
  pop.className = "hp-pop";
  root.append(pop, bar);

  let unlocked = 0, viewing = 0, mode = null, solutionSeen = false, done = false;
  const count = bar.querySelector(".hp-count");
  const refreshCount = () => { count.textContent = unlocked ? `${unlocked} / ${hints.length}` : `${hints.length} disponibles`; };
  refreshCount();

  function close() { pop.classList.remove("on"); mode = null; }
  function show(m, html) {
    mode = m;
    pop.innerHTML = `<button class="hp-x" data-a="close" title="Fermer">✕</button>${html}`;
    pop.classList.add("on");
  }

  function renderHint() {
    const dots = hints.map((_, i) => `<i class="${i < unlocked ? "on" : ""} ${i === viewing ? "cur" : ""}"></i>`).join("");
    const more = unlocked < hints.length;
    show("hint", `
      <h3>INDICE ${viewing + 1} / ${hints.length}</h3>
      <p>${rich(hints[viewing])}</p>
      <div class="hp-row">
        <div class="hp-dots">${dots}</div>
        <button data-a="prev" ${viewing === 0 ? "disabled" : ""}>◀</button>
        <button data-a="next" ${viewing >= unlocked - 1 ? "disabled" : ""}>▶</button>
        <span class="hp-sp"></span>
        ${more ? `<button class="hp-main" data-a="more">INDICE SUIVANT</button>` : `<span style="color:#8fa89c;font-size:13px">C'étaient tous les indices. Bloqué ? Essaie VOIR LA SOLUTION.</span>`}
      </div>`);
  }
  function unlockNext() {
    if (unlocked >= hints.length) return;
    unlocked++;
    viewing = unlocked - 1;
    refreshCount();
    onHint?.(unlocked);
    renderHint();
  }

  function renderSkip() {
    show("skip", `
      <h3>PASSER CE DÉFI ?</h3>
      <p>L'histoire continue comme si la serrure s'était ouverte, mais le défi ne comptera pas comme résolu.</p>
      <div class="hp-row"><span class="hp-sp"></span><button data-a="close">CONTINUER À CHERCHER</button><button class="hp-warn" data-a="skipok">PASSER LE DÉFI</button></div>`);
  }
  function renderSolutionWarning() {
    show("solwarn", `
      <h3>VOIR LA SOLUTION COMPLÈTE ?</h3>
      <p>Cela dévoile toute l'énigme, réponse comprise. Les indices te mettent sur la voie sans rien gâcher.</p>
      <div class="hp-row"><span class="hp-sp"></span><button data-a="hintinstead">D'ABORD UN INDICE</button><button class="hp-warn" data-a="solok">AFFICHER LA SOLUTION</button></div>`);
  }
  function renderSolution() {
    const steps = solution.steps.map((s) => `<li><span class="hp-cmd" data-a="copy" title="Cliquer pour copier">${esc(s.cmd)}</span><span class="hp-why">${rich(s.why)}</span></li>`).join("");
    show("sol", `
      <h3>SOLUTION</h3>
      <ol class="hp-steps">${steps}</ol>
      <div class="hp-answer">${esc(solution.answer.label)} <b>${esc(solution.answer.value)}</b></div>`);
  }

  // all clicks inside the panel stay here (the page would otherwise refocus the terminal or advance the story)
  const onClick = (e) => {
    e.stopPropagation();
    const el = e.target.closest("[data-a]");
    if (!el || el.disabled) return;
    if (el.dataset.a !== "copy") sfx.click();
    switch (el.dataset.a) {
      case "hint": if (mode === "hint") close(); else if (!unlocked) unlockNext(); else { viewing = unlocked - 1; renderHint(); } break;
      case "more": unlockNext(); break;
      case "prev": viewing = Math.max(0, viewing - 1); renderHint(); break;
      case "next": viewing = Math.min(unlocked - 1, viewing + 1); renderHint(); break;
      case "skip": if (mode === "skip") close(); else if (!done) renderSkip(); break;
      case "skipok": done = true; close(); bar.querySelectorAll("button").forEach((b) => (b.disabled = true)); onSkip?.(); break;
      case "sol": if (mode === "sol" || mode === "solwarn") close(); else if (solutionSeen) renderSolution(); else renderSolutionWarning(); break;
      case "solok": solutionSeen = true; onSolution?.(); renderSolution(); break;
      case "hintinstead": if (!unlocked) unlockNext(); else { viewing = unlocked - 1; renderHint(); } break;
      case "copy":
        navigator.clipboard?.writeText(el.textContent).then(() => { el.classList.add("copied"); setTimeout(() => el.classList.remove("copied"), 1200); }).catch(() => {});
        break;
      case "close": close(); break;
    }
  };
  bar.addEventListener("click", onClick);
  pop.addEventListener("click", onClick);
  pop.addEventListener("mousedown", (e) => e.stopPropagation());   // let the player select text in the card
  bar.addEventListener("mousedown", (e) => e.preventDefault());    // buttons don't steal the terminal's focus

  return { close, disable() { done = true; close(); bar.querySelectorAll("button").forEach((b) => (b.disabled = true)); },
    remove() { close(); root.remove(); } };
}

/** Decode a solution blob from terminal/solutions.js (generated by challenge/gen-solutions.mjs). */
export function decodeSolution(b64) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes.reverse()));
}
