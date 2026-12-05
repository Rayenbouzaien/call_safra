// Shared sound effects for the scenes and terminals: tiny WebAudio synths, no audio files (like prologue.js and
// terminal/owl.js). Nothing is created until a sound is asked for, and the context is resumed on the first key or
// click (browsers keep audio suspended until the player interacts). Video capture (?capture) never calls these.
//
//   ambience(["hall", "hum"])   crossfade to a set of looping layers (see LAYERS); ambience([]) fades everything out
//   step(), clunk(), creak(), drip(), usb(), key(), buzz(), chime(), unlock(), glitch(), voice(who)…   one-shots
//   cues(prevT, t, list)        fire [time, fn] cues crossed while story time moved from prevT to t

let ctx = null, master = null;
/** The shared AudioContext (created on first use, resumed if suspended). */
export function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
const out = () => (audio(), master);
for (const ev of ["keydown", "pointerdown"]) addEventListener(ev, () => { if (ctx) audio(); }, { capture: true, passive: true });

const rnd = (a, b) => a + Math.random() * (b - a);
const noiseBufs = {};
function noise(kind = "white", secs = 2) {
  const a = audio(); if (!a) return null;
  const key = kind + secs;
  if (noiseBufs[key]) return noiseBufs[key];
  const len = Math.floor(a.sampleRate * secs), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return (noiseBufs[key] = buf);
}
/** A one-shot tone with an attack/decay envelope. */
function tone(freq, { at = 0, dur = 0.15, type = "sine", vol = 0.05, to = null, attack = 0.005, dest = null } = {}) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest || out()); o.start(t0); o.stop(t0 + dur + 0.05);
}
/** A filtered noise burst. */
function burst({ at = 0, dur = 0.1, vol = 0.1, type = "lowpass", freq = 800, q = 0.7, to = null, kind = "white", attack = 0.002 } = {}) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + at, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noise(kind); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(out()); src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.05);
}

// ---------------------------------------------------------------- ambience: looping layers, crossfaded
const LAYERS = {
  // outdoor wind: brown noise through a wandering band-pass
  wind(a, g) {
    const s = loopNoise(a, "brown"), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 0.7;
    lfo(a, 0.09, 260, f.frequency); s.connect(f).connect(g); return 0.4;
  },
  // big empty interior: low rumble + a faint sub tone
  hall(a, g) {
    const s = loopNoise(a, "brown"), f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 170; s.connect(f).connect(g);
    const o = a.createOscillator(), og = a.createGain(); o.frequency.value = 55; og.gain.value = 0.05; o.connect(og).connect(g); o.start();
    return 0.35;
  },
  // electrical hum (monitors, keypad)
  hum(a, g) {
    const o = a.createOscillator(), f = a.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 50; f.type = "lowpass"; f.frequency.value = 260;
    const o2 = a.createOscillator(), g2 = a.createGain(); o2.frequency.value = 100; g2.gain.value = 0.5;
    o.connect(f).connect(g); o2.connect(g2).connect(g); o.start(); o2.start(); return 0.035;
  },
  // pulsing two-tone alarm (room 2037)
  alarm(a, g) {
    const o = a.createOscillator(), og = a.createGain(); o.type = "triangle"; o.frequency.value = 620; og.gain.value = 0.5;
    lfo(a, 0.8, 0.5, og.gain); lfo(a, 0.8, 90, o.frequency); o.connect(og).connect(g); o.start(); return 0.05;
  },
  // low, uneasy drone (the restricted door)
  tension(a, g) {
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 140; f.connect(g);
    for (const hz of [41, 41.6, 61.8]) { const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.connect(f); o.start(); }
    return 0.09;
  },
  // wind whistling through the hole in the ceiling (room 2041)
  draft(a, g) {
    const s = loopNoise(a, "white"), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 6;
    lfo(a, 0.13, 350, f.frequency); s.connect(f).connect(g); return 0.05;
  },
  // the deck's fan
  fan(a, g) {
    const s = loopNoise(a, "white"), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = 0.8;
    const o = a.createOscillator(), og = a.createGain(); o.frequency.value = 118; og.gain.value = 0.25; o.connect(og).connect(g); o.start();
    s.connect(f).connect(g); return 0.02;
  },
  // water dripping into the bowl (room 2030): random one-shots while the layer is up
  drips(a, g) { return { level: 1, every: [0.7, 1.7], fire: () => drip(g) }; },
};
function loopNoise(a, kind) {
  const s = a.createBufferSource(); s.buffer = noise(kind, 4); s.loop = true; s.start(0, Math.random() * 4); return s;
}
function lfo(a, hz, depth, param) {
  const o = a.createOscillator(), g = a.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(param); o.start();
}
const layers = {};   // name -> { gain, level, timer }
let current = "";
/** Crossfade to exactly these layers (others fade out). */
export function ambience(names = [], fade = 1.4) {
  const key = names.join("+");
  if (key === current) return;
  current = key;
  const a = audio(); if (!a) return;
  for (const n of names) {
    if (layers[n] || !LAYERS[n]) continue;
    const g = a.createGain(); g.gain.value = 0; g.connect(out());
    const r = LAYERS[n](a, g);
    layers[n] = typeof r === "number" ? { gain: g, level: r } : { gain: g, level: r.level, every: r.every, fire: r.fire };
  }
  const now = a.currentTime;
  for (const [n, L] of Object.entries(layers)) {
    const on = names.includes(n);
    L.gain.gain.cancelScheduledValues(now); L.gain.gain.setValueAtTime(L.gain.gain.value, now);
    L.gain.gain.linearRampToValueAtTime(on ? L.level : 0, now + fade);
    if (L.every) {
      clearTimeout(L.timer);
      if (on) { const tick = () => { L.fire(); L.timer = setTimeout(tick, rnd(...L.every) * 1000); }; L.timer = setTimeout(tick, 400); }
    }
  }
}

// ---------------------------------------------------------------- one-shots
/** A footstep: gravel outside, stone inside. */
export function step(outside = false) {
  burst({ dur: outside ? 0.14 : 0.09, vol: outside ? 0.16 : 0.13, freq: outside ? rnd(900, 1300) : rnd(500, 750) });
  if (!outside) tone(rnd(90, 120), { dur: 0.08, vol: 0.05, type: "sine" });
}
export function drip(dest = null) {
  const f = rnd(900, 1400);
  tone(f, { dur: 0.06, vol: 0.07, to: f * 2.2, dest });
  tone(f * 0.6, { at: 0.04, dur: 0.18, vol: 0.025, to: f * 0.9, dest });
}
/** A heavy lock releasing. */
export function clunk() {
  tone(62, { dur: 0.7, vol: 0.4, to: 34 });
  burst({ dur: 0.25, vol: 0.25, freq: 380 });
  tone(182, { at: 0.02, dur: 0.5, vol: 0.04, type: "triangle", to: 176 });
  tone(347, { at: 0.03, dur: 0.35, vol: 0.02, type: "triangle" });
}
/** A metal door or floorboard creaking. */
export function creak(dur = 2.2, vol = 0.06) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = "sawtooth"; o.frequency.setValueAtTime(rnd(85, 100), t0);
  for (let i = 1; i <= 8; i++) o.frequency.linearRampToValueAtTime(rnd(70, 150), t0 + (dur * i) / 8);
  f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 9;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.3); g.gain.linearRampToValueAtTime(vol * 0.6, t0 + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f).connect(g).connect(out()); o.start(t0); o.stop(t0 + dur + 0.05);
}
/** Air escaping from a sealed room. */
export const hiss = () => burst({ dur: 1.4, vol: 0.07, type: "highpass", freq: 2500, attack: 0.05 });
/** A low cinematic swell (titles, the door opening). */
export function swell(vol = 0.25) {
  tone(52, { dur: 2.6, vol, to: 38, attack: 0.4 });
  burst({ dur: 2.4, vol: vol * 0.3, freq: 120, to: 300, kind: "brown", attack: 0.6 });
}
export const click = () => { tone(2100, { dur: 0.012, vol: 0.04, type: "square" }); burst({ dur: 0.02, vol: 0.04, freq: 3000, type: "highpass" }); };
/** A USB device plugged in: click, then the two-note "connected" chirp. */
export function usb() { click(); tone(880, { at: 0.18, dur: 0.1, vol: 0.05 }); tone(1320, { at: 0.3, dur: 0.16, vol: 0.05 }); }
export const beep = (f = 1000, at = 0, vol = 0.04) => tone(f, { at, dur: 0.09, vol, type: "square" });
/** Keypad / UI attention: three quick beeps. */
export const keypad = () => [0, 0.14, 0.28].forEach((at, i) => beep(1180 - i * 90, at, 0.03));
/** A UI element sliding in. */
export const whoosh = () => burst({ dur: 0.45, vol: 0.07, type: "bandpass", freq: 300, to: 2200, q: 1.2, attack: 0.08 });
/** A machine powering up. */
export function boot() { tone(180, { dur: 0.35, vol: 0.05, to: 900, type: "triangle" }); beep(1320, 0.4, 0.03); beep(1760, 0.52, 0.03); }
/** A keyboard key (typing in a terminal). */
export const key = () => burst({ dur: 0.025, vol: rnd(0.04, 0.06), type: "bandpass", freq: rnd(2600, 4200), q: 1.5 });
export const enter = () => { burst({ dur: 0.05, vol: 0.07, type: "bandpass", freq: 1500, q: 1 }); tone(140, { dur: 0.05, vol: 0.03 }); };
/** Wrong answer. */
export const buzz = () => { tone(110, { dur: 0.22, vol: 0.06, type: "square" }); tone(104, { dur: 0.22, vol: 0.04, type: "sawtooth" }); };
/** A rejected candidate in a fast loop (quiet, so 31 in a row don't hurt). */
export const tick = () => tone(rnd(300, 360), { dur: 0.03, vol: 0.02, type: "square" });
/** Right answer. */
export const chime = () => [660, 880, 1320].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.6, vol: 0.05, attack: 0.01 }));
/** A soft bell (plaques, tags). */
export const bell = () => { tone(523, { dur: 1.6, vol: 0.04, attack: 0.01 }); tone(1046, { dur: 1.1, vol: 0.015, attack: 0.01 }); };
/** Door unlocked: chime, then the lock. */
export function unlock() { chime(); setTimeout(() => { clunk(); hiss(); }, 450); }
/** The Curator's voice glitching in: bit-crushed static and digital chirps. strength 0..1. */
export function glitch(strength = 0.5) {
  const a = audio(); if (!a) return;
  const dur = 0.12 + 0.25 * strength, len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let hold = 0;
  for (let i = 0; i < len; i++) { if (i % 7 === 0) hold = Math.random() * 2 - 1; d[i] = hold * (1 - i / len); }
  const src = a.createBufferSource(), g = a.createGain(); src.buffer = buf; g.gain.value = 0.08 * strength; src.connect(g).connect(out()); src.start();
  for (let i = 0; i < 2 + Math.round(strength * 3); i++) tone(rnd(400, 2600), { at: i * 0.05, dur: 0.04, vol: 0.025 * strength, type: "square" });
}
/** One "syllable" of typed dialogue (the babble). Each speaker has its own pitch and timbre; thoughts are softer. */
const BABBLE = {
  NOUR: { lo: 210, hi: 300, type: "triangle", vol: 0.06, dur: 0.06 },
  CURATOR: { lo: 640, hi: 1050, type: "square", vol: 0.03, dur: 0.045, crush: true },
  OWL: { lo: 520, hi: 760, type: "sine", vol: 0.06, dur: 0.07 },
  NARRATOR: { lo: 150, hi: 200, type: "triangle", vol: 0.05, dur: 0.07 },
};
export function voice(who) {
  const thought = who.endsWith("*");
  const v = BABBLE[speakerOf(who)];
  if (!v) return;
  const f = rnd(v.lo, v.hi), vol = v.vol * (thought ? 0.45 : 1);
  tone(f, { dur: v.dur, vol, type: v.type });
  tone(f * 2.02, { dur: v.dur * 0.7, vol: vol * 0.3, type: "sine" });   // a second "formant" so it sounds voiced
  if (v.crush && Math.random() < 0.3) tone(rnd(1800, 2600), { dur: 0.02, vol: vol * 0.5, type: "square" });
}
const speakerOf = (who) => (who.replace(/[*>]$/, "") === "OWL" ? "OWL" : who.replace(/[*>]$/, ""));

// ---------------------------------------------------------------- spoken lines (recorded voices)
// Every line of dialogue is pre-recorded in voice/<id>.mp3 (tools/gen-voices.py, neural French voices with a filter per
// character). speak(who, text) plays the recording and returns true; a line without one (or with voices turned off with
// the V key) returns false and the caller falls back to the babble above.
import VOICED from "./voice/manifest.js";
const voiced = new Set(VOICED);
/** Keep in sync with voiceId() in tools/extract-lines.mjs. */
export function voiceId(who, text) {
  let h = 0x811c9dc5;
  for (const ch of `${who}|${String(text).normalize("NFC").trim()}`) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
let voicesOn = localStorage.getItem("cyber-escape:voices") !== "off";
/** True when this line will be heard (it has a recording and voices are on). */
export const canSpeak = (who, text) => voicesOn && (who === undefined ? voiced.size > 0 : voiced.has(voiceId(who, text)));
let playing = null, pending = null;   // pending: a line refused before the player's first key/click (autoplay rules)
const cache = new Map();
function clip(id) {
  let el = cache.get(id);
  if (!el) { el = new Audio(new URL(`./voice/${id}.mp3`, import.meta.url).href); el.preload = "auto"; cache.set(id, el); }
  return el;
}
/** Read a line aloud (interrupts the previous one). who: NOUR, NOUR* (thought), CURATOR, OWL, NARRATOR, PLAQUE, TAG.
 *  Returns true when the line has a recording (and voices are on). */
export function speak(who, text) {
  if (!voicesOn) return false;
  const id = voiceId(who, text);
  if (!voiced.has(id)) return false;
  hush();
  const el = clip(id);
  el.currentTime = 0;
  el.volume = who.endsWith("*") ? 0.8 : 1;
  playing = el;
  el.play().catch((e) => { if (e.name === "NotAllowedError" && playing === el) pending = [who, text]; });
  return true;
}
/** Preload the recordings of the lines about to be said (call with [[who, text], …]). */
export const preload = (list) => { for (const [w, t] of list) { const id = voiceId(w, t); if (voiced.has(id)) clip(id); } };
/** Stop talking (a scene change). */
export function hush() { pending = null; if (playing) { playing.pause(); playing = null; } }
for (const ev of ["keydown", "pointerdown"]) addEventListener(ev, () => {
  if (!pending) return;
  const [w, t] = pending; pending = null; setTimeout(() => speak(w, t), 0);
}, { capture: true });
// V toggles the voices (the babble takes over), except while typing in a terminal or a field
addEventListener("keydown", (e) => {
  if ((e.key !== "v" && e.key !== "V") || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (e.target.closest?.(".xterm, input, textarea, [contenteditable]")) return;
  voicesOn = !voicesOn;
  localStorage.setItem("cyber-escape:voices", voicesOn ? "on" : "off");
  if (!voicesOn) hush();
});
addEventListener("pagehide", () => hush());

// ---------------------------------------------------------------- helpers for the story loops
/** Fire every [time, fn] cue in `list` whose time lies in (prevT, t]. Story time only moves forward. */
export function cues(prevT, t, list) {
  if (t <= prevT) return;
  for (const [at, fn] of list) if (at > prevT && at <= t) fn();
}
/** Dialogue voice for a story loop: call every frame with the visible line. A new line is read aloud (speak); without
 *  speech, one babble syllable plays every 2 new letters as the line types out. */
export function talker() {
  let line = -1, shown = 0, spoken = false;
  return (i, who, text, n) => {
    if (i !== line) { line = i; shown = 0; spoken = speak(who, text); }
    if (n <= shown) return;
    if (spoken) { shown = n; return; }
    for (let k = shown; k < n; k++) if (k % 2 === 0 && /[\p{L}\p{N}]/u.test(text[k] || "")) { voice(who); break; }
    shown = n;
  };
}
