// Prologue, before Scene 01: "The Fallen City" + "The Wanderer". Sets up the state of the world.
// Same engine as story.js: window.renderFrame(t) is deterministic, so render.mjs can capture it
// (node render.mjs --page prologue.html --out prologue.mp4). In the browser each narrator line types out and
// waits for Enter / Space / click; at the end the page fades to black and opens story.html (Scene 01). Esc skips.
// Art: scenes/imq1/ (served at /imq1/, 1376×768). Effect coordinates are in image pixels.

import * as sfx from './sfx.js';

const W = 1280, H = 720, IW = 1376, IH = 768;
const Q = 7;                     // the opening quote, on black, before the title: everything else starts at Q
const BODY = 75;                 // the prologue itself (times in SHOTS / LINES below are body times)
export const DURATION = Q + BODY;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, f = 0.4) => Math.min(ramp(t, a, a + f), 1 - ramp(t, b - f, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, u) => a + (b - a) * u;

// ---------- images ----------
const SRC = { city: 'assets/imq1/first_scene.jpg', walk: 'assets/imq1/second_scene.jpg' };
const IMG = {};
await Promise.all(Object.entries(SRC).map(([k, src]) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => rej(new Error('missing ' + src)); im.src = src;
})));

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// ---------- shots ----------
// cam keys: [t, cx, cy, zoom]   (cx, cy in image px; zoom 1 = image covers frame)
const SHOTS = [   // body times, shifted by Q below
  // Scene 1 · The Fallen City: a slow pan across the dry river, then up to the smoke and the pale sun
  { img: 'city', a: 0, b: 35.8, loc: ['LA VILLE DÉCHUE', 'CE QUE LA GUERRE A LAISSÉ'], fx: 'city',
    cam: [[0, 480, 470, 1.45], [13, 760, 450, 1.3], [24, 688, 400, 1.04], [35.8, 880, 250, 1.3]] },
  // Scene 2 · The Wanderer: a gentle zoom toward the glass pyramid, a little bob for the footsteps
  { img: 'walk', a: 34.2, b: BODY, loc: ['LE VAGABOND', 'LE QUARTIER MORT · 50 ANS APRÈS'], fx: 'walk', walk: true,
    cam: [[34.2, 640, 400, 1.04], [52, 740, 400, 1.18], [BODY, 860, 405, 1.45]] },
].map(s => ({ ...s, a: s.a + Q, b: s.b + Q, cam: s.cam.map(([t, ...r]) => [t + Q, ...r]) }));

function camOf(shot, t) {
  const k = shot.cam; let i = 0;
  while (i < k.length - 2 && t >= k[i + 1][0]) i++;
  const [ta, xa, ya, za] = k[i], [tb, xb, yb, zb] = k[i + 1];
  const u = smooth((t - ta) / (tb - ta));
  return { x: lerp(xa, xb, u), y: lerp(ya, yb, u), z: lerp(za, zb, u) };
}
function setCamera(c, fx, walk) {
  const s = Math.max(W / IW, H / IH) * c.z;
  let x = c.x + Math.sin(fx * 0.45) * 4, y = c.y + Math.cos(fx * 0.37) * 3;
  if (walk) y += Math.abs(Math.sin(fx * Math.PI / 0.6)) * 2.2;     // footsteps: one dip every 0.6 s
  const hw = W / 2 / s, hh = H / 2 / s;
  x = clamp(x, hw, IW - hw); y = clamp(y, hh, IH - hh);
  ctx.setTransform(s, 0, 0, s, W / 2 - x * s, H / 2 - y * s);
}

// ---------- effects (drawn in image space) ----------
function glow(x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// a column of smoke: puffs rise, grow, fade and lean with the wind
function smoke(x0, y0, t, seed, height = 170, lean = 110, n = 14) {
  for (let i = 0; i < n; i++) {
    const p = ((t * 0.07 + i / n + hash(seed + i) * 0.05) % 1);
    const x = x0 + p * lean + Math.sin(t * 0.6 + i + seed) * 6 * p, y = y0 - p * height;
    const r = 6 + p * 42, a = (p < 0.1 ? p / 0.1 : 1 - p) * 0.28;
    glow(x, y, r, 'rgba(38,30,24,A)', a);
  }
}
const MOTES = Array.from({ length: 160 }, (_, i) => [hash(i * 3.1) * IW, hash(i * 7.7) * IH, hash(i * 1.9) * 6.28, 0.6 + hash(i * 5.3) * 1.6]);
function motes(t, color, drift = 1) {
  ctx.fillStyle = color;
  for (const [x0, y0, ph, sz] of MOTES) {
    const x = (x0 + t * 6 * drift + Math.sin(t * 0.5 + ph) * 18) % IW, y = (y0 + Math.sin(t * 0.3 + ph) * 22 + t * 2) % IH;
    ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 1.3 + ph);
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1;
}
// wind-blown dust streaks low over the ground
function dust(t, y0, y1, color, n = 60, speed = 90) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.4;
  for (let i = 0; i < n; i++) {
    const x = (hash(i * 4.1) * IW * 1.4 + t * (speed + hash(i) * speed)) % (IW * 1.4) - 150;
    const y = y0 + hash(i * 2.7) * (y1 - y0) + Math.sin(t * 1.7 + i) * 6;
    ctx.globalAlpha = 0.12 + 0.18 * hash(i * 9.3);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14 + hash(i * 3.3) * 26, y - 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

const FX = {
  city(t) {
    // the pale sun behind the clouds
    ctx.globalCompositeOperation = 'lighter';
    glow(907, 130, 120, 'rgba(255,214,160,A)', 0.12 + 0.03 * Math.sin(t * 0.7));
    // fires at the foot of the smoke columns
    for (const [x, y, s] of [[172, 246, 0], [1133, 256, 1], [1162, 250, 2]]) {
      const f = 0.25 + 0.2 * Math.sin(t * 7 + s) + 0.15 * hash(Math.floor(t * 9) + s * 13);
      glow(x, y, 26, 'rgba(255,120,40,A)', f);
    }
    ctx.globalCompositeOperation = 'source-over';
    smoke(190, 215, t, 1); smoke(640, 190, t, 2, 150, 90); smoke(1185, 170, t, 3, 190, 120); smoke(1270, 195, t, 4, 160, 100); smoke(72, 205, t, 5, 110, 70, 10);
    dust(t, 420, 760, 'rgba(225,200,160,1)', 70, 70);
    motes(t, '#d9c4a2', 2.2);   // ash
  },
  walk(t) {
    // haze around the pyramid, and its glass catching the light
    ctx.globalCompositeOperation = 'lighter';
    glow(950, 430, 170, 'rgba(240,215,175,A)', 0.1 + 0.04 * Math.sin(t * 0.6));
    for (const [x, y, s] of [[955, 372, 0], [925, 430, 1.4], [985, 440, 2.6]]) glow(x, y, 16, 'rgba(255,245,220,A)', 0.5 * Math.max(0, Math.sin(t * 0.9 + s * 2.1)) ** 10);
    ctx.globalCompositeOperation = 'source-over';
    // debris tumbling in the wind above the street
    ctx.fillStyle = 'rgba(35,26,18,.85)';
    for (let i = 0; i < 46; i++) {
      const p = (t * (0.05 + hash(i + 3) * 0.05) + hash(i * 1.3)) % 1;
      const x = 1150 - p * 620 + Math.sin(t * 1.5 + i) * 20, y = 330 - p * 190 + hash(i * 6.1) * 120 + Math.sin(t * 2.3 + i * 2) * 14;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + hash(i) * 4) + i); ctx.fillRect(-2.5, -1.2, 5, 2.4); ctx.restore();
    }
    dust(t, 480, 760, 'rgba(225,205,170,1)', 55, 60);
    motes(t, '#e6d4b4', 1.6);
  },
};

function drawShot(shot, t, alpha, fx) {
  ctx.globalAlpha = alpha;
  setCamera(camOf(shot, t), fx, shot.walk);
  ctx.drawImage(IMG[shot.img], 0, 0);
  ctx.globalAlpha = 1;
  if (alpha > 0.01) { ctx.save(); ctx.globalAlpha = alpha; FX[shot.fx](fx); ctx.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- script ----------
// [start, end, kind, text]   kind: N = narrator, NE = narrator (emphasis), YEAR = the year card, QUOTE = the opening quote
const QUOTE = ['La plus grande menace pour notre planète, c’est de croire que quelqu’un d’autre va la sauver.', 'Robert Swan'];
const LINES = [   // body times, shifted by Q below
  [6.0, 10.0, 'N', 'Autrefois, un fleuve traversait cette ville.'],
  [10.0, 14.6, 'N', 'Chaque matin, les gens traversaient ses ponts sans jamais se demander s’il serait encore là le lendemain.'],
  [14.6, 20.2, 'N', 'Nous avons construit des machines plus vite que nous ne pouvions les comprendre. Chacune plus puissante que la précédente, chacune payée en forêts, en rivières et en air.'],
  [20.2, 25.4, 'N', 'Il y a eu des avertissements. Il y a eu de la fumée. Puis les machines sont devenues des armes, et il y a eu une guerre que chacun disait pouvoir gagner.'],
  [25.4, 29.0, 'N', 'Voilà à quoi ressemblait la victoire.'],
  [29.6, 34.0, 'YEAR', '2046'],
  [36.8, 40.4, 'N', 'Et pourtant, quelqu’un marche encore.'],
  [40.4, 45.4, 'N', 'Un garçon, né après la mort du dernier fleuve. Il n’a jamais entendu la pluie contre une vitre, ni vu un arbre reverdir.'],
  [45.4, 50.8, 'N', 'Plus personne ne construit. On creuse. Les vieilles villes sont des mines, les monuments des carrières, et les musées des coffres qui attendent d’être vidés.'],
  [50.8, 55.8, 'N', 'Il ne porte qu’un sac à dos, un vieil ordinateur, et une question à laquelle personne n’a su répondre :'],
  [55.8, 59.4, 'NE', 'Que nous est-il arrivé ?'],
  [59.8, 63.6, 'N', 'Loin devant se dresse un lieu bâti pour se souvenir.'],
  [63.6, 67.0, 'N', 'Marche avec lui. Ouvre ses portes.'],
  [67.0, 72.0, 'N', 'Et écoute bien… car le passé va bientôt te demander de l’aide.'],
].map(([a, b, ...r]) => [a + Q, b + Q, ...r]);
LINES.unshift([0.8, Q - 0.5, 'QUOTE', QUOTE[0]]);
const TYPE_CPS = 40;

const $ = id => document.getElementById(id);
const els = { cap: $('cap'), capText: $('capText'), next: $('next'), loc: $('loc'), title: $('title'), fade: $('fade'), year: $('year'), yearN: $('yearN'),
  quote: $('quote'), quoteText: $('quoteText'), quoteBy: $('quoteBy') };
els.quoteBy.textContent = '— ' + QUOTE[1];
const grainCtx = $('grain').getContext('2d'); const grainImg = grainCtx.createImageData(640, 360);

function updateOverlay(t, frame, fx, ui = {}) {
  const u = t - Q;   // time since the quote ended
  els.title.style.opacity = win(u, 0.6, 5.2, 0.9);
  els.fade.style.opacity = Math.max(1 - ramp(u, 0.2, 2.8) * 0.55 - ramp(u, 4.4, 6.0) * 0.45, ramp(t, DURATION - 2.4, DURATION - 0.4));
  // location tag per shot
  const shot = SHOTS.filter(s => t >= Math.max(s.a + 1.2, Q + 5.8) && t < s.b - 0.8).pop();
  if (shot) { const a = Math.max(shot.a + 1.2, Q + 5.8); els.loc.innerHTML = `<b>${shot.loc[0]}</b>${shot.loc[1]}`; els.loc.style.opacity = win(t, a, a + 4.6, 0.5); }
  else els.loc.style.opacity = 0;
  // narration
  const L = LINES.find(l => t >= l[0] && t < l[1]);
  const o = L ? (ui.waiting ? 1 : Math.min(ramp(t, L[0], L[0] + 0.3), 1 - ramp(t, L[1] - 0.25, L[1]))) : 0;
  if (L && L[2].startsWith('N')) {
    const [a, , kind, txt] = L;
    els.cap.className = kind === 'NE' ? 'em' : '';
    els.capText.textContent = ui.full ? txt : txt.slice(0, Math.floor((t - a) * TYPE_CPS));
    els.cap.style.opacity = o;
  } else els.cap.style.opacity = 0;
  // the year card: digits flicker in, then settle
  if (L && L[2] === 'YEAR') {
    const k = (t - L[0]) * 2.2;
    els.yearN.textContent = [...L[3]].map((d, i) => (ui.full || k > i + 1 ? d : k > i ? String(Math.floor(hash(frame + i) * 10)) : ' ')).join('');
    els.year.style.opacity = o;
  } else els.year.style.opacity = 0;
  // the opening quote: typed out, then the author fades in
  if (L && L[2] === 'QUOTE') {
    const typed = ui.full ? L[3].length : Math.floor((t - L[0]) * TYPE_CPS);
    els.quoteText.textContent = L[3].slice(0, typed);
    els.quoteBy.style.opacity = ui.full ? 1 : clamp((t - L[0] - L[3].length / TYPE_CPS) / 0.6);
    els.quote.style.opacity = o;
  } else els.quote.style.opacity = 0;
  els.next.style.opacity = ui.waiting && L ? 0.875 + 0.125 * Math.sin(fx * 4) : 0;   // soft pulse while waiting
  // grain
  const d = grainImg.data; let seed = frame * 7919;
  for (let i = 0; i < d.length; i += 4) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const v = (seed >> 16) & 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  grainCtx.putImageData(grainImg, 0, 0);
}

// t = story time (camera, narration); fx = clock for ambient effects (keeps running while waiting)
window.renderFrame = (t, fx = t, ui = {}) => {
  const frame = Math.round(fx * 30);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  SHOTS.filter(s => t >= s.a && t < s.b).forEach((s, i) => {
    const prev = SHOTS[SHOTS.indexOf(s) - 1];
    const fadeIn = prev && t < prev.b ? smooth(ramp(t, s.a, prev.b)) : 1;
    drawShot(s, t, i === 0 ? 1 : fadeIn, fx);
  });
  updateOverlay(t, frame, fx, ui);
  return true;
};

window.DURATION = DURATION;
window.SWELL_AT = Q + 55.8;   // "What happened to us?"
window.ready = true;

// ---------- sound (browser only, tiny WebAudio, no files): wind all along, footsteps with the wanderer ----------
let actx = null, windGain = null;
function startAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  // wind: looped brown noise through a band-pass whose frequency wanders
  const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
  const lfo = actx.createOscillator(), lfoGain = actx.createGain(); lfo.frequency.value = 0.09; lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(bp.frequency); lfo.start();
  windGain = actx.createGain(); windGain.gain.value = 0;
  src.connect(bp).connect(windGain).connect(actx.destination); src.start();
  windGain.gain.linearRampToValueAtTime(0.5, actx.currentTime + 2.5);
}
function footstep() {
  if (!actx) return;
  const t0 = actx.currentTime, len = Math.floor(actx.sampleRate * 0.12);
  const buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;   // gravel crunch
  const src = actx.createBufferSource(); src.buffer = buf;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 + Math.random() * 400;
  const g = actx.createGain(); g.gain.value = 0.22 + Math.random() * 0.08;
  src.connect(lp).connect(g).connect(actx.destination); src.start(t0);
}

// ---------- interactive mode (opened in a browser) ----------
if (!new URLSearchParams(location.search).has('capture')) {
  const NEXT_PAGE = 'story.html';
  const FF = 5;
  let t = 0, fx = 0, last = performance.now(), ff = false, ffTo = 0, leaving = false, stepAt = 0;
  const revealed = new Set(), passed = new Set();
  const lineAt = tt => LINES.findIndex(l => tt >= l[0] && tt < l[1]);
  const holdOf = i => LINES[i][1] - 0.2;
  const narrate = sfx.talker();
  const typedOut = (i) => LINES[i][2] === 'YEAR' ? (t - LINES[i][0]) * 2.2 > 4.2 : (t - LINES[i][0]) * TYPE_CPS >= LINES[i][3].length;

  function advance() {
    startAudio();
    const i = lineAt(t);
    if (i < 0) { const n = LINES.find(l => l[0] > t); ff = true; ffTo = n ? n[0] : DURATION; return; }   // skip the gap
    if (!revealed.has(i) && !typedOut(i)) { revealed.add(i); return; }                                  // finish typing
    passed.add(i); ff = true; ffTo = LINES[i][1];
  }
  function leave() {
    if (leaving) return;
    leaving = true;
    if (windGain) windGain.gain.linearRampToValueAtTime(0, actx.currentTime + 0.8);
    els.fade.style.transition = 'opacity .8s'; els.fade.style.opacity = 1;
    sfx.hush();
    setTimeout(() => { location.href = NEXT_PAGE; }, 900);
  }

  addEventListener('keydown', e => {
    if (e.key === 'Escape') { leave(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
  });
  const stage = $('stage');
  stage.addEventListener('click', advance);
  Object.assign(document.body.style, { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' });
  stage.style.cursor = 'pointer'; stage.style.flex = 'none';
  const fit = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `scale(${k})`; };
  addEventListener('resize', fit); fit();

  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; fx += dt;
    const startLine = lineAt(t);
    let next = t + dt * (ff ? FF : 1);
    if (ff && next >= ffTo) { next = ffTo; ff = false; }
    let waiting = false;
    const i = startLine >= 0 ? startLine : lineAt(next);
    if (i >= 0 && !passed.has(i) && next >= holdOf(i)) { next = holdOf(i); waiting = true; }
    t = Math.min(next, DURATION);
    // footsteps while the wanderer is on screen
    if (t >= SHOTS[1].a + 1 && t < DURATION - 2 && fx >= stepAt) { footstep(); stepAt = fx + 0.6; }
    const li = lineAt(t);
    // the narrator reads each line aloud (sfx.js; babble without a French voice). The year card is said in full.
    if (li >= 0) {
      const [a, , kind, txt] = LINES[li];
      const said = kind === 'YEAR' ? `Nous sommes en ${txt}.` : kind === 'QUOTE' ? `${txt} ${QUOTE[1]}.` : txt;
      const n = waiting || revealed.has(li) || kind === 'YEAR' ? said.length : Math.floor((t - a) * TYPE_CPS);
      narrate(li, 'NARRATOR', said, n);
    }
    window.renderFrame(t, fx, { waiting, full: waiting || (li >= 0 && revealed.has(li)) });
    if (t >= DURATION) { leave(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
