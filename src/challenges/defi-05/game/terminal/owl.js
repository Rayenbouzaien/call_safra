// Scene 02 · beat E: "The Owl". While the deck terminal is open, the screen glitches out and Minerva (an owl
// program Y.M. hid on the ARCHIVE KEY) forces its way in. It speaks only in ciphertext: that message is
// Challenge 02. Spec: scenes/02-the-last-backup.md, section "E · The Owl".
//
// Markup + CSS: #owl inside #term-wrap in story2.html. Art: /imq2/owl.png (green-screen, keyed out here).
// Puzzle data: OWL_LINES / OWL_MSG_B64 below. Only ciphertext ships; the archive password is checked by hash.

// What the owl says (Vigenère). Keep in sync with OWL_MSG_B64 if you change it.
export const OWL_LINES = [
  "Zcwy. Rq gwpa Ywplzho. A.T. u'm qquaffwpbq dqbz mhvlvpfg jmxik xcu cwczufcpb osvam bctam.",
  "Xs Evvestcifswy uqbv. Pt z'o rha qi fl xmbpl mz 2041. Wn h ktckzq.",
  "Xs ovb ps rhaes fl t'mfeoqhs gzb QBXVT-MI-EYMBIUJCXS. Hhqe jkam ! Uz pvce spamzr.",
];
// ~/owl.msg: a Base64 wrapper around a plain header line + the three lines above (no trailing newline, so it
// ends in "=="). Decoded header: "minerva/1 | chiffre : blaise | pour : nour | clé : ##### [CORROMPUE 2041-06-02 23:59:59]".
// The key is gone (the Curator's kill attempt): the player recovers it with a known-plaintext attack ("pour : nour" ->
// the first word is "Nour"). Spec: challenge/challenge2.md. Regenerate with the script in section 2.2 (kept out of
// the shipped code: it contains the plaintext).
export const OWL_MSG_B64 = `bWluZXJ2YS8xIHwgY2hpZmZyZSA6IGJsYWlzZSB8IHBvdXIg
OiBub3VyIHwgY2zDqSA6ICMjIyMjIFtDT1JST01QVUUgMjA0
MS0wNi0wMiAyMzo1OTo1OV0KWmN3eS4gUnEgZ3dwYSBZd3Bs
emhvLiBBLlQuIHUnbSBxcXVhZmZ3cGJxIGRxYnogbWh2bHZw
Zmcgam14aWsgeGN1IGN3Y3p1ZmNwYiBvc3ZhbSBiY3RhbS4K
WHMgRXZ2ZXN0Y2lmc3d5IHVxYnYuIFB0IHonbyByaGEgcWkg
ZmwgeG1icGwgbXogMjA0MS4gV24gaCBrdGNrenEuClhzIG92
YiBwcyByaGFlcyBmbCB0J21mZW9xaHMgZ3piIFFCWFZULU1J
LUVZTUJJVUpDWFMuIEhocWUgamthbSAhIFV6IHB2Y2Ugc3Bh
bXpyLg==
`;

const OWL_COLOR = "\x1b[38;2;200;228;255m";
const NOISE = "█▓▒░▚▞▙▟#%&@$";
const rnd = (n) => Math.floor(Math.random() * n);
const noiseStr = (n) => Array.from({ length: n }, () => NOISE[rnd(NOISE.length)]).join("");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- sound (tiny WebAudio, no files)
// one AudioContext for the whole page, shared with the scenes' sound effects (sfx.js)
export { audio } from "../sfx.js";
import { audio, voice, glitch, speak } from "../sfx.js";
export function sfxStatic(dur = 0.35, vol = 0.18) {
  const a = audio(); if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
  let hold = 0;
  for (let i = 0; i < d.length; i++) { if (i % 6 === 0) hold = Math.random() * 2 - 1; d[i] = hold * (1 - i / d.length); }  // bit-crushed
  const src = a.createBufferSource(), g = a.createGain();
  src.buffer = buf; g.gain.value = vol; src.connect(g).connect(a.destination); src.start();
}
export function sfxHoot() {
  const a = audio(); if (!a) return;
  [0, 0.42].forEach((at, i) => {
    const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + at;
    o.type = "sine"; o.frequency.setValueAtTime(i ? 330 : 360, t0); o.frequency.exponentialRampToValueAtTime(i ? 250 : 300, t0 + 0.35);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 0.4);
  });
}
function sfxTick() {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = "square"; o.frequency.value = 500 + rnd(700);
  g.gain.setValueAtTime(0.025, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.03);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.035);
}

// ---------------------------------------------------------------- owl sprite (chroma key + canvas FX)
const SPRITE_W = 424, SPRITE_H = 632;          // owl.png (848×1264) at half size
// eye positions per picture, in sprite px (half size)
const EYES_BY_SRC = { "assets/imq2/owl.png": [[222, 161], [252, 161]], "assets/imq2/owl_tilting_its_head.png": [[240, 159], [265, 170]] };
let EYES = EYES_BY_SRC["assets/imq2/owl.png"];
const sprites = new Map();
function loadSprite(src = "assets/imq2/owl.png") {
  if (sprites.has(src)) return sprites.get(src);
  const sprite = new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = SPRITE_W; c.height = SPRITE_H;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img, 0, 0, SPRITE_W, SPRITE_H);
      const im = x.getImageData(0, 0, SPRITE_W, SPRITE_H), d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], m = Math.max(r, b), green = g - m;
        if (green <= 0) continue;
        if (g > 90) {                           // background green: soft key on the edges
          const a = green >= 110 ? 0 : green <= 30 ? 1 : 1 - (green - 30) / 80;
          d[i + 3] = Math.round(d[i + 3] * a);
        }
        d[i + 1] = m + Math.min(green, 8);      // remove the green spill on the outline
      }
      x.putImageData(im, 0, 0);
      res(c);
    };
    img.onerror = rej;
    img.src = src;
  });
  sprites.set(src, sprite);
  return sprite;
}

// visual state of the owl, animated by draw()
const look = { reveal: 0, glitch: 0, alpha: 1, eyes: 0, on: false };
let raf = 0, current = null;   // the picture the loop draws (owlSwap changes it)
function draw(cv, spr) {
  const x = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  x.clearRect(0, 0, W, H);
  const flicker = Math.random() < 0.04 ? 0.55 : 1;
  x.globalAlpha = look.alpha * flicker;
  const rows = Math.floor(H * look.reveal);
  const SL = 6;   // slice height for the glitch
  for (let y = 0; y < rows; y += SL) {
    const h = Math.min(SL, rows - y);
    const off = look.glitch > 0 && Math.random() < look.glitch * 0.5 ? (Math.random() * 2 - 1) * 60 * look.glitch : 0;
    x.drawImage(spr, 0, y, W, h, off, y, W, h);
  }
  // scan edge while building in
  if (look.reveal < 1 && rows > 0) {
    x.globalAlpha = 0.9;
    x.fillStyle = "rgba(190,225,255,.85)";
    x.fillRect(0, rows - 2, W, 3);
    x.fillStyle = "rgba(190,225,255,.15)";
    x.fillRect(0, rows - 30, W, 28);
  }
  // glowing eyes
  if (look.eyes > 0 && look.reveal >= 0.3) {
    x.globalCompositeOperation = "lighter";
    for (const [ex, ey] of EYES) {
      const g = x.createRadialGradient(ex, ey, 0, ex, ey, 22);
      g.addColorStop(0, `rgba(210,235,255,${0.9 * look.eyes})`);
      g.addColorStop(0.25, `rgba(120,190,255,${0.5 * look.eyes})`);
      g.addColorStop(1, "rgba(120,190,255,0)");
      x.fillStyle = g; x.fillRect(ex - 22, ey - 22, 44, 44);
    }
    x.globalCompositeOperation = "source-over";
  }
  x.globalAlpha = 1;
}
function startLoop(cv, spr) {
  cancelAnimationFrame(raf);
  current = spr;
  const tick = () => { draw(cv, current); if (look.on) raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
}
const tween = (key, to, ms) => new Promise((res) => {
  const from = look[key], t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    look[key] = from + (to - from) * k;
    k < 1 ? requestAnimationFrame(step) : res();
  };
  requestAnimationFrame(step);
});

// ---------------------------------------------------------------- dialogue box under the owl
// "OWL>" = the Owl talking to the player, through the screen (Scene 03)
const SPEAKERS = { OWL: "owl", "OWL>": "owl you", NOUR: "nour", "NOUR*": "nour th", "NOUR>": "nour you", CURATOR: "cur" };
const LABELS = { OWL: "CHOUETTE", CURATOR: "CONSERVATEUR", "NOUR*": "NOUR", "OWL>": "CHOUETTE ▸ TOI", "NOUR>": "NOUR ▸ TOI" };
function waitAdvance(dlg) {
  return new Promise((res) => {
    const done = (e) => {
      if (e.type === "keydown") {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); e.stopPropagation();   // keep it from reaching xterm (it would run the player's half-typed line)
      }
      removeEventListener("keydown", done, true); dlg.removeEventListener("click", done);
      res();
    };
    addEventListener("keydown", done, true);   // the terminal ignores keys while the event runs
    dlg.addEventListener("click", done);
  });
}
/** Type a line into the box. Enter/click while typing shows it whole; the next Enter/click moves on.
 *  scramble: the Owl's encrypted "voice" (last letters flicker while typing). Off for its plain speech in Scene 03. */
export async function say(dlg, who, text, { scramble = true } = {}) {
  dlg.className = "on " + SPEAKERS[who];
  dlg.querySelector(".who").textContent = LABELS[who] ?? who;
  const out = dlg.querySelector(".txt");
  const owl = who.startsWith("OWL") && scramble;
  // encrypted Owl lines keep their scrambled ticks; everything else is read aloud (or babbles without a French voice)
  if (who === "CURATOR") glitch(0.5);
  const spoken = !owl && speak(who, text);
  const ticks = owl || (who.startsWith("OWL") && !spoken);
  const speaker = ticks || spoken ? null : who;
  let typed = false, early = false;
  const first = waitAdvance(dlg).then(() => { if (!typed) early = true; });
  for (let i = 1; i <= text.length && !early; i++) {
    // the owl's voice: the last few letters keep scrambling while it "speaks"
    out.textContent = text.slice(0, i) + (owl ? noiseStr(Math.min(3, text.length - i)) : "");
    if (ticks && i % 2 === 0) sfxTick();
    else if (speaker && i % 2 === 0 && /[\p{L}\p{N}]/u.test(text[i - 1])) voice(speaker);
    await sleep(ticks ? 34 : 26);
  }
  typed = true;
  out.textContent = text;
  dlg.classList.add("ready");
  await first;
  if (early) await waitAdvance(dlg);
}

// ---------------------------------------------------------------- the event
const wrap = () => document.getElementById("term-wrap");
/** Screen glitch + noise lines. tint "cur" = the Curator (cyan) instead of the Owl (pale blue). */
export async function glitchTerminal(sh, ms, lines = 4, tint = "") {
  const w = wrap();
  w?.classList.add("glitch");
  if (tint) w?.classList.add(tint);
  sfxStatic(ms / 1000 * 0.8);
  const color = tint === "cur" ? sh.C.cyan : OWL_COLOR;
  for (let n = 0; n < lines; n++) {
    sh.out(`${color}${" ".repeat(rnd(20))}${noiseStr(20 + rnd(40))}${sh.C.reset}`);
    await sleep(ms / lines);
  }
  w?.classList.remove("glitch");
  if (tint) w?.classList.remove(tint);
}

/** Leave the message on the deck: ~/owl.msg (Base64). */
function storeMessage(sh) {
  const home = sh.fs.get(sh.fs.home);
  if (!home || home.children.has("owl.msg")) return;
  home.children.set("owl.msg", { type: "file", name: "owl.msg",
    text: OWL_MSG_B64.replace(/\s+/g, "").match(/.{1,48}/g).join("\n") + "\n",   // 48 columns: fits the deck terminal
    meta: { owner: "nour", perms: "-rw-r--r--", mtime: "2091-11-30 17:52" } });
}

/** Replay the owl's message in the terminal (the `owl` command, after the event). */
export function owlCommand(_, sh) {
  sh.out(`${sh.C.dim}minerva : relecture de la dernière transmission${sh.C.reset}`);
  OWL_LINES.forEach((l) => sh.out(`${OWL_COLOR}CHOUETTE : ${l}${sh.C.reset}`));
  sh.out(`${sh.C.dim}minerva : copie enregistrée dans ~/owl.msg${sh.C.reset}`);
}

let running = false;
/** Beat E. Runs inside the terminal (the shell must be busy: call from a command or shell.interrupt). */
export async function playOwlEvent(sh) {
  if (running) return;
  running = true;
  const box = document.getElementById("owl");
  const cv = document.getElementById("owl-cv");
  const dlg = document.getElementById("owl-dlg");
  const spr = await loadSprite().catch(() => null);

  // E1 · glitch
  sh.out("");
  await glitchTerminal(sh, 900, 5);
  // E2 · the Curator tries to kill it
  const kill = "CONSERVATEUR : Processus non autorisé sur le support. Suppress";
  sh.term.write(sh.C.cyan);
  for (const ch of kill) { sh.term.write(ch); await sleep(22); }
  sh.term.write(`${OWL_COLOR}${noiseStr(10)}${sh.C.reset}\r\n`);
  await glitchTerminal(sh, 700, 3);
  sh.out(`${sh.C.dim}[ 5120.44] minerva : processus lancé depuis /media/2041 (pid 2041)${sh.C.reset}`);

  // E3 · the owl scans in
  if (box && cv && spr) {
    Object.assign(look, { reveal: 0, glitch: 0.6, alpha: 1, eyes: 0, on: true });
    box.classList.add("on");
    startLoop(cv, spr);
    sfxHoot();
    await tween("reveal", 1, 1400);
    await tween("glitch", 0, 500);
    await tween("eyes", 1, 400);
  }

  // E4 · it speaks (encrypted)
  if (dlg) {
    await say(dlg, "OWL", OWL_LINES[0]);
    await say(dlg, "NOUR*", "…Une chouette ? Elle parle. Ou elle essaie.");
    look.glitch = 0.25; sfxStatic(0.2, 0.1);
    await say(dlg, "OWL", OWL_LINES[1]);
    look.glitch = 0;
    await say(dlg, "NOUR", "Je n'arrive pas à te lire. Ralentis.");
    look.eyes = 1.6;
    await say(dlg, "OWL", OWL_LINES[2]);
    look.eyes = 1;
    await say(dlg, "CURATOR", "Ce processus a été supprimé. En 2041. Je l'ai supprimé.");
  }

  // E5 · it leaves the message behind and glitches out
  if (box?.classList.contains("on")) {
    look.glitch = 1; sfxStatic(0.5, 0.15);
    await sleep(350);
    await Promise.all([tween("alpha", 0, 450), tween("eyes", 0, 300)]);
    look.on = false;
    box.classList.remove("on");
  }
  storeMessage(sh);
  sh.commands.owl = owlCommand;
  sh.out(`${sh.C.dim}[ 5121.07] minerva : message enregistré dans /home/nour/owl.msg${sh.C.reset}`);
  sh.out(`${sh.C.dim}[ 5121.07] minerva : processus terminé${sh.C.reset}`);
  if (dlg) {
    await say(dlg, "NOUR*", "Ce n'est pas du charabia. C'est chiffré. Elle ne veut pas que le Conservateur écoute… alors elle parle en code.");
    dlg.className = "";
  }
  sh.out(`${sh.C.dim}(tape ${sh.C.reset}${sh.C.cyan}owl${sh.C.reset}${sh.C.dim} pour réécouter le message)${sh.C.reset}`);
  running = false;
}


/** Challenge 02 solved: the Curator realises what was read (spec 1.7, step 2-3). Same dialogue box as beat E. */
export async function playCuratorEnding(sh) {
  const dlg = document.getElementById("owl-dlg");
  await sleep(600);
  await glitchTerminal(sh, 800, 4, "cur");
  if (!dlg) return;
  await say(dlg, "CURATOR", "…Vous n'auriez pas dû lire ça.");
  await say(dlg, "NOUR", "« Il a choisi. » Qu'est-ce que tu as choisi ?");
  await say(dlg, "CURATOR", "Ce qui était nécessaire. Fermez l'archive, visiteur.");
  await say(dlg, "NOUR*", "Hors de question.");
  dlg.className = "";
}


// ---------------------------------------------------------------- the Owl as a puppet (Scene 03, terminal/scene3.js)
/** Scan the owl in over the terminal. calm: no glitch, slower build (it is not forcing its way in any more). */
export async function owlIn({ src = "assets/imq2/owl.png", calm = false } = {}) {
  const box = document.getElementById("owl"), cv = document.getElementById("owl-cv");
  const spr = await loadSprite(src).catch(() => null);
  if (!box || !cv || !spr) return;
  EYES = EYES_BY_SRC[src] || EYES;
  Object.assign(look, { reveal: 0, glitch: calm ? 0 : 0.6, alpha: 1, eyes: 0, on: true });
  box.classList.add("on");
  startLoop(cv, spr);
  sfxHoot();
  await tween("reveal", 1, calm ? 1900 : 1400);
  if (!calm) await tween("glitch", 0, 500);
  await tween("eyes", 1, 400);
}
/** Swap the picture while it is on screen (a short flicker hides the cut). */
export async function owlSwap(src) {
  const spr = await loadSprite(src).catch(() => null);
  if (!spr || !look.on) return;
  look.glitch = 0.5; await sleep(120);
  current = spr; EYES = EYES_BY_SRC[src] || EYES;
  await sleep(90); look.glitch = 0;
}
/** Change the look directly: { glitch, eyes, alpha }. */
export const owlSet = (patch) => Object.assign(look, patch);
export const owlTween = tween;
/** Glitch it out and hide it. */
export async function owlOut({ slow = false } = {}) {
  const box = document.getElementById("owl");
  if (!box?.classList.contains("on")) return;
  look.glitch = slow ? 0.35 : 1; sfxStatic(0.5, 0.15);
  await sleep(slow ? 600 : 350);
  await Promise.all([tween("alpha", 0, slow ? 1100 : 450), tween("eyes", 0, slow ? 800 : 300)]);
  look.on = false;
  box.classList.remove("on");
}
