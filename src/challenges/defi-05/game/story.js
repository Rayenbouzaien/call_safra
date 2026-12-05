// Scene 1, illustrated version: animates the painted frames in /imq/ (served from ../scenes/imq).
// window.renderFrame(t) is deterministic, so render.mjs can capture it frame-perfectly.
// All effect coordinates are in image pixels (images are 1376×768).

import * as sfx from './sfx.js';

const W = 1280, H = 720, IW = 1376, IH = 768;
export const DURATION = 88;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, f = 0.4) => Math.min(ramp(t, a, a + f), 1 - ramp(t, b - f, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, u) => a + (b - a) * u;

// ---------- images ----------
const NAMES = { ext: 'scene1.jpg', hall: 'scene2.jpg', ante: 'scene_3.jpg', r2030: '2030.jpg', r2037: '2037.jpg' };
const IMG = {};
await Promise.all(Object.entries(NAMES).map(([k, f]) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => rej(new Error('missing ' + f)); im.src = 'assets/imq/' + f;
})));

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// ---------- shots ----------
// cam keys: [t, cx, cy, zoom]   (cx, cy in image px; zoom 1 = image covers frame)
const SHOTS = [
  { img: 'ext', a: 0, b: 14.6, loc: ['MUSÉE DE LA CIVILISATION', 'QUARTIER MORT · 50 ANS APRÈS'],
    cam: [[0, 640, 300, 1.35], [8.5, 688, 384, 1.0], [14.6, 960, 520, 1.3]], fx: 'ext' },
  { img: 'hall', a: 13.8, b: 28.6, loc: ['SALLE DES ANNÉES', 'GRANDE GALERIE · AILE EST'],
    cam: [[13.8, 900, 430, 1.18], [21, 760, 400, 1.12], [28.6, 690, 420, 1.55]], fx: 'hall' },
  { img: 'ante', a: 27.8, b: 38.2, loc: ['LES TROIS PORTES', '2037 · 2041 · 2030'],
    cam: [[27.8, 688, 360, 1.12], [33.5, 688, 390, 1.0], [38.2, 1150, 430, 1.65]], fx: 'ante' },
  { img: 'r2030', a: 37.4, b: 50.6, loc: ['SALLE 2030', 'L’ANNÉE DE L’EAU'],
    cam: [[37.4, 700, 420, 1.4], [44, 640, 384, 1.04], [50.6, 900, 330, 1.25]], fx: 'r2030' },
  { img: 'r2037', a: 49.8, b: 63.6, loc: ['SALLE 2037', 'L’ANNÉE DE L’EFFONDREMENT'],
    cam: [[49.8, 705, 350, 1.5], [55.5, 688, 384, 1.04], [63.6, 1150, 420, 1.45]], fx: 'r2037' },
  { img: 'ante', a: 62.8, b: DURATION, loc: ['EXPOSITION RESTREINTE', 'ANNÉE 2041'],
    cam: [[62.8, 688, 400, 1.15], [69, 700, 400, 1.45], [74, 790, 430, 2.0], [DURATION, 810, 432, 2.1]], fx: 'door' },
];

function camOf(shot, t) {
  const k = shot.cam; let i = 0;
  while (i < k.length - 2 && t >= k[i + 1][0]) i++;
  const [ta, xa, ya, za] = k[i], [tb, xb, yb, zb] = k[i + 1];
  const u = smooth((t - ta) / (tb - ta));
  return { x: lerp(xa, xb, u), y: lerp(ya, yb, u), z: lerp(za, zb, u) };
}

// returns a mapper from image px -> canvas px for this camera
function setCamera(c, t) {
  const s = Math.max(W / IW, H / IH) * c.z;
  // breathing drift
  let x = c.x + Math.sin(t * 0.45) * 4, y = c.y + Math.cos(t * 0.37) * 3;
  // keep the image covering the frame
  const hw = W / 2 / s, hh = H / 2 / s;
  x = clamp(x, hw, IW - hw); y = clamp(y, hh, IH - hh);
  ctx.setTransform(s, 0, 0, s, W / 2 - x * s, H / 2 - y * s);
  return s;
}

// ---------- effects (drawn in image space) ----------
function glow(x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drips(x, y0, y1, t, period, n, seed, color = 'rgba(190,230,255,0.9)') {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * period / n + hash(seed + i) * 0.3) % period) / period;
    const y = y0 + (y1 - y0) * p * p;
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, 2.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    if (p > 0.96) { ctx.strokeStyle = 'rgba(200,235,255,.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y1 + 2, 10 * (p - 0.9) * 10, 2.5, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
}
const MOTES = Array.from({ length: 160 }, (_, i) => [hash(i * 3.1) * IW, hash(i * 7.7) * IH, hash(i * 1.9) * 6.28, 0.6 + hash(i * 5.3) * 1.6]);
function motes(t, color, drift = 1) {
  ctx.fillStyle = color;
  for (const [x0, y0, ph, sz] of MOTES) {
    const x = (x0 + t * 6 * drift + Math.sin(t * 0.5 + ph) * 18) % IW, y = (y0 + Math.sin(t * 0.3 + ph) * 22 + t * 2) % IH;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + ph);
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1;
}

const FX = {
  ext(t) {
    // drifting debris / ash in the wind
    ctx.fillStyle = 'rgba(40,30,20,.75)';
    for (let i = 0; i < 70; i++) {
      const x = (hash(i) * IW * 1.3 + t * (40 + hash(i + 9) * 60)) % (IW * 1.3) - 100, y = (hash(i * 2.3) * 520 + Math.sin(t * 2 + i) * 10);
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillRect(-2, -1, 4, 2); ctx.restore();
    }
    // pyramid glints
    for (const [x, y, s] of [[1130, 250, 0], [1270, 420, 1.3], [980, 380, 2.1], [1330, 505, 3.7]]) {
      const a = Math.max(0, Math.sin(t * 1.1 + s * 2.3)) ** 8; glow(x, y, 26, 'rgba(255,240,210,A)', a * 0.7);
    }
    motes(t, '#e8d2b0', 2);
  },
  hall(t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, w, s] of [[170, 210, 0], [330, 150, 1.7], [430, 100, 3.1]]) {
      const a = 0.07 + 0.04 * Math.sin(t * 0.8 + s);
      const g = ctx.createLinearGradient(x, 150, x + 260, 650);
      g.addColorStop(0, `rgba(255,236,200,${a})`); g.addColorStop(1, 'rgba(255,236,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + w, 120); ctx.lineTo(x + w + 330, 660); ctx.lineTo(x + 330, 660); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    motes(t, '#fff0d0', 0.4);
  },
  ante(t, door = false) {
    const fl = hash(Math.floor(t * 11)) > 0.9 ? 0.35 : 1;
    ctx.globalCompositeOperation = 'lighter';
    glow(688, 140, 170, 'rgba(255,220,150,A)', 0.22 * fl);
    glow(220, 400, 130, 'rgba(80,220,255,A)', 0.16 + 0.1 * Math.sin(t * 3.3) + (hash(Math.floor(t * 8)) > 0.8 ? 0.1 : 0));
    glow(280, 290, 30, 'rgba(255,40,40,A)', 0.4 + 0.4 * Math.sin(t * 4));
    const led = door ? 0.55 + 0.45 * Math.sin(t * 2.6) : 0.4 + 0.3 * Math.sin(t * 2.6);
    glow(818, 413, door ? 34 : 24, 'rgba(255,60,40,A)', led);
    ctx.globalCompositeOperation = 'source-over';
    if (fl < 1) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, IW, IH); }
    motes(t, '#fff0d0', 0.3);
  },
  door(t) { FX.ante(t, true); },
  r2030(t) {
    drips(693, 488, 520, t, 1.6, 2, 1);          // condenser nozzle -> bowl
    drips(866, 218, 470, t, 2.3, 2, 7);          // globe -> Nour's hand
    ctx.globalCompositeOperation = 'lighter';
    glow(870, 95, 150, 'rgba(255,230,160,A)', 0.07 + 0.04 * Math.sin(t * 1.5)); // city lights on the globe
    glow(690, 330, 60, 'rgba(140,220,255,A)', 0.12 + 0.06 * Math.sin(t * 2));   // water column
    // ripple shimmer in the bowl
    ctx.strokeStyle = 'rgba(200,240,255,.25)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const r = ((t * 30 + i * 25) % 75); ctx.globalAlpha = 1 - r / 75; ctx.beginPath(); ctx.ellipse(693, 530, r, r * 0.18, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    motes(t, '#fff3d8', 0.3);
  },
  r2037(t) {
    // red alarm sweep
    const a = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.globalCompositeOperation = 'lighter';
    glow(1062, 192, 90, 'rgba(255,40,30,A)', 0.55 * a);
    ctx.fillStyle = `rgba(255,30,20,${0.05 * a})`; ctx.fillRect(0, 0, IW, IH);
    // hologram flicker
    const hf = 0.08 + 0.06 * Math.sin(t * 9) + (hash(Math.floor(t * 12)) > 0.85 ? 0.12 : 0);
    ctx.fillStyle = `rgba(90,230,255,${hf})`; ctx.fillRect(500, 228, 410, 245);
    glow(705, 350, 300, 'rgba(70,210,255,A)', 0.1);
    // outbreak dots on the terminal map
    for (const [x, y, s] of [[1120, 383, 0], [1150, 392, 1], [1170, 380, 2], [1188, 400, 3], [1215, 420, 4]]) glow(x, y, 14, 'rgba(255,50,40,A)', 0.4 + 0.4 * Math.sin(t * 3 + s));
    ctx.globalCompositeOperation = 'source-over';
    // glitch slices on the hologram
    if (hash(Math.floor(t * 7) + 3) > 0.7) {
      for (let i = 0; i < 3; i++) {
        const y = 230 + hash(Math.floor(t * 20) + i) * 230, h = 4 + hash(i + t) * 14, dx = (hash(Math.floor(t * 30) + i) - 0.5) * 40;
        ctx.drawImage(IMG.r2037, 500, y, 410, h, 500 + dx, y, 410, h);
      }
    }
    motes(t, '#cfefff', 0.3);
  },
};

function drawShot(shot, t, alpha, fx = t) {
  const c = camOf(shot, t);
  ctx.globalAlpha = alpha;
  setCamera(c, fx);
  ctx.drawImage(IMG[shot.img], 0, 0);
  ctx.globalAlpha = 1;
  if (alpha > 0.01) { ctx.save(); ctx.globalAlpha = alpha; const ga = ctx.globalAlpha; FX[shot.fx](fx); ctx.globalAlpha = ga; ctx.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- script ----------
const LINES = [
  [5.6, 9.6, 'NOUR*', 'Le Musée de la Civilisation. Cinquante ans de pillards... et il tient toujours debout.'],
  [9.6, 13.6, 'NOUR*', "Les pilleurs prennent ce qui brille. Ils ne prennent pas ce qu'ils ne comprennent pas."],
  [15.2, 20.2, 'CURATOR', 'Bienvenue, visiteur. Veuillez traverser la Salle des Années. Chaque salle représente une année de progrès humain.'],
  [20.2, 23.8, 'NOUR', '...Toujours en marche après tout ce temps ? Soit c\'est très bon signe, soit très mauvais.'],
  [23.8, 27.6, 'NOUR*', 'Les tableaux sont toujours aux murs. Personne ne mange de tableaux.'],
  [29.0, 32.4, 'NOUR*', 'Trois portes. 2037... 2030... et 2041.'],
  [32.4, 36.6, 'NOUR*', 'Deux sont grandes ouvertes. La troisième a un digicode. Gardons-la pour la fin.'],
  [38.6, 42.6, 'NOUR', '2030. Une machine qui tirait l\'eau de l\'air... et elle goutte encore.'],
  [42.6, 46.6, 'PLAQUE', '« Nous pensions que la technologie sauverait la planète. Elle nous a seulement fait gagner du temps. »'],
  [46.6, 49.8, 'NOUR*', 'Même les pillards ont laissé le drone derrière sa vitre. Étrange.'],
  [51.0, 54.6, 'CURATOR', 'Exposition 2037 : l\'Effondrement. Merci de ne pas toucher le terminal.'],
  [54.6, 58.2, 'NOUR', 'Une ville avant... et après. Et une carte couverte de rouge.'],
  [58.2, 61.8, 'CURATOR', 'Le saviez-vous ? En 2037, 81 % des intrusions commençaient encore par un mot de passe faible.'],
  [61.8, 63.4, 'NOUR', 'Évidemment.'],
  [64.0, 67.0, 'CURATOR', 'Veuillez ne pas accéder à l\'exposition restreinte.'],
  [67.0, 70.0, 'NOUR', "Restreinte. Voilà un mot qui me plaît."],
  [70.0, 74.4, 'NOUR*', 'De la rouille. Des rayures. Des traces de pied-de-biche. Cinquante ans de pillards... et aucun n\'est passé.'],
  [74.4, 78.0, 'CURATOR', 'L\'exposition restreinte ne peut pas être forcée. Elle ne peut qu\'être comprise.'],
  [78.0, 82.2, 'NOUR', 'Ils ont tous essayé de la casser. Personne n\'a essayé de penser comme ceux qui l\'ont construite.'],
];
const GLYPHS = '█▓▒░#@%&';

const $ = id => document.getElementById(id);
const els = { dlg: $('dlg'), name: $('name'), text: $('text'), loc: $('loc'), title: $('title'), card: $('card'), fade: $('fade'), cardIn: $('cardIn'), hud: $('hud'), hudIn: $('hudIn'), next: $('next') };
$('title').querySelector('.s').textContent = 'CYBER ESCAPE · MUSÉE DE LA CIVILISATION';
const grainCtx = $('grain').getContext('2d'); const grainImg = grainCtx.createImageData(640, 360);

function updateOverlay(t, frame, fx = t, ui = {}) {
  els.title.style.opacity = win(t, 0.6, 5.2, 0.9);
  els.fade.style.opacity = Math.max(1 - ramp(t, 0.2, 2.8) * 0.55 - ramp(t, 4.4, 6.0) * 0.45, ramp(t, DURATION - 1.6, DURATION));
  // location tag per shot
  const shot = SHOTS.filter(s => t >= Math.max(s.a + 0.8, 5.8) && t < s.b - 0.8).pop();
  if (shot && shot.loc) { els.loc.innerHTML = `<b>${shot.loc[0]}</b>${shot.loc[1]}`; els.loc.style.opacity = win(t, Math.max(shot.a + 0.8, 5.8), Math.min(Math.max(shot.a + 0.8, 5.8) + 4.7, shot.b - 0.8), 0.5); }
  else els.loc.style.opacity = 0;
  // dialogue
  const L = LINES.find(l => t >= l[0] && t < l[1]);
  if (L) {
    const [a, b, who, txt] = L;
    const thought = who.endsWith('*'), name = who.replace('*', '');
    els.dlg.className = name === 'CURATOR' ? 'cur' : name === 'PLAQUE' ? 'plq' : thought ? 'th' : '';
    els.name.textContent = name === 'PLAQUE' ? 'PLAQUE · 2030' : thought ? 'NOUR (pense)' : name === 'CURATOR' ? 'CONSERVATEUR' : name;
    let s = ui.full ? txt : txt.slice(0, Math.floor((t - a) * 40));
    if (name === 'CURATOR') {
      const spike = hash(Math.floor(fx * 6) + 3) > 0.75 ? 0.12 : 0.025;
      s = [...s].map((ch, i) => ch !== ' ' && hash(frame * 0.37 + i * 1.7) < spike ? GLYPHS[Math.floor(hash(i + frame) * GLYPHS.length)] : ch).join('');
    }
    els.text.textContent = s;
    let o = Math.min(ramp(t, a, a + 0.2), 1 - ramp(t, b - 0.15, b));
    if (LINES.some(l => Math.abs(l[0] - b) < 0.01) && t > b - 0.15) o = 1;
    if (LINES.some(l => Math.abs(l[1] - a) < 0.01) && t < a + 0.2) o = 1;
    els.dlg.style.opacity = ui.waiting ? 1 : o;
  } else els.dlg.style.opacity = 0;
  const waitNext = !!(ui.waiting && L);
  els.next.style.opacity = waitNext ? 0.85 + 0.15 * Math.sin(fx * 4) : 0;   // soft pulse while waiting for Enter
  els.next.style.pointerEvents = waitNext ? 'auto' : 'none';                 // the button is clickable only while shown
  // keypad HUD + challenge card
  els.hud.style.opacity = win(t, 75.0, 82.6, 0.5);
  els.hudIn.textContent = 'MOT DE PASSE : ' + (Math.floor(fx * 2) % 2 ? '_' : '');
  els.card.style.opacity = ramp(t, 82.8, 83.8);
  els.card.style.pointerEvents = t >= 82.8 ? 'auto' : 'none';   // the hidden card must not cover the dialogue's ENTER button
  els.card.style.transform = `scale(${0.96 + 0.04 * smooth(ramp(t, 82.8, 84))})`;
  els.cardIn.textContent = 'MOT DE PASSE : ' + (Math.floor(fx * 2) % 2 ? '_' : '');
  // canvas jitter when the Curator starts talking
  const curStart = LINES.some(l => l[2] === 'CURATOR' && t >= l[0] && t < l[0] + 0.3);
  cv.style.transform = curStart ? `translateX(${(hash(frame) - 0.5) * 12}px)` : 'none';
  cv.style.filter = curStart ? 'saturate(1.5) hue-rotate(-10deg)' : 'none';
  // grain
  const d = grainImg.data; let seed = frame * 7919;
  for (let i = 0; i < d.length; i += 4) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const v = (seed >> 16) & 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  grainCtx.putImageData(grainImg, 0, 0);
}

// t = story time (camera, dialogue); fx = clock for ambient effects (keeps running while waiting)
window.renderFrame = (t, fx = t, ui = {}) => {
  const frame = Math.round(fx * 30);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const active = SHOTS.filter(s => t >= s.a && t < s.b);
  active.forEach((s, i) => {
    // crossfade: the later shot fades in over the overlap with the previous one
    const prev = SHOTS[SHOTS.indexOf(s) - 1];
    const fadeIn = prev && t < prev.b ? smooth(ramp(t, s.a, prev.b)) : 1;
    drawShot(s, t, i === 0 ? 1 : fadeIn, fx);
  });
  updateOverlay(t, frame, fx, ui);
  return true;
};

window.DURATION = DURATION;
window.SWELL_AT = 62;
window.ready = true;

// ---------- interactive mode (opened in a browser) ----------
// Each line types out, then the story waits for Enter / Space / click.
// Enter while typing shows the whole line; Enter on a finished line moves on
// (story time fast-forwards smoothly to the next line). Enter on the final card replays.
if (!new URLSearchParams(location.search).has('capture')) {
  const END_HOLD = DURATION - 2;              // challenge card fully visible
  const TYPE_CPS = 40, FF = 5;                // typing speed, fast-forward speed
  let t = 0, fx = 0, last = performance.now(), ff = false, ffTo = 0;
  const revealed = new Set(), passed = new Set();
  const lineAt = tt => LINES.findIndex(l => tt >= l[0] && tt < l[1]);
  const holdOf = i => LINES[i][1] - 0.17;

  function advance() {
    if (t >= END_HOLD - 0.01) return;   // challenge reached: the story waits on the card
    const i = lineAt(t);
    if (i < 0) { const n = LINES.find(l => l[0] > t); ff = true; ffTo = n ? n[0] : END_HOLD; return; } // skip the gap
    const [a, , , txt] = LINES[i];
    if (!revealed.has(i) && (t - a) * TYPE_CPS < txt.length) { revealed.add(i); return; } // finish typing
    passed.add(i); ff = true; ffTo = LINES[i][1];   // rush only to the end of this line
  }
  // ---- sound: room ambience per shot, footsteps, dialogue blips, timed cues (sfx.js) ----
  const AMB = { ext: ['wind'], hall: ['hall'], ante: ['hall', 'hum'], r2030: ['hall', 'drips'], r2037: ['hall', 'hum', 'alarm'], door: ['hum', 'tension'] };
  const WALK = [[6, 14.6, true], [14.6, 28], [29, 33], [37.4, 40], [49.8, 52], [62.8, 70]];   // [from, to, outside]
  const CUES = [
    [0.4, () => sfx.swell(0.2)],
    ...LINES.filter(l => l[2] === 'CURATOR').map(l => [l[0], () => sfx.glitch(0.6)]),
    ...LINES.filter(l => l[2] === 'PLAQUE').map(l => [l[0], sfx.bell]),
    [75.0, sfx.keypad],
    [82.8, () => { sfx.whoosh(); sfx.beep(880, 0.3); }],
  ];
  const talk = sfx.talker();
  let walked = 0, stepAt = 0;
  function sound(prevT, li, full) {
    sfx.cues(prevT, t, CUES);
    const shot = SHOTS.filter(s => t >= s.a && t < s.b).pop();
    if (shot) sfx.ambience(AMB[shot.fx] || []);
    if (li >= 0) { const [a, , who, txt] = LINES[li]; talk(li, who, txt, full ? txt.length : Math.floor((t - a) * TYPE_CPS)); }
    const w = WALK.find(([a, b]) => t >= a && t < b);
    if (w && t > prevT) {
      walked += t - prevT;
      if (walked >= 0.55 && fx - stepAt > 0.2) { walked = 0; stepAt = fx; sfx.step(!!w[2]); }
    }
  }
  // ---- terminal panel (visual only): opened from the challenge card ----
  const termWrap = document.getElementById('term-wrap');
  const termOpen = () => termWrap.classList.contains('open');
  const xtermPanel = import('./terminal/xterm-panel.js');   // loaded only in the browser, never in video capture
  function openTerminal() {
    termWrap.classList.add('open');
    requestAnimationFrame(() => termWrap.classList.add('show'));
    xtermPanel.then(({ mountTerminal, fitTerminal, term }) => {
      requestAnimationFrame(() => { mountTerminal(document.getElementById('term')); fitTerminal(); term.focus(); });
    });
  }
  function closeTerminal() {
    termWrap.classList.remove('show');
    setTimeout(() => termWrap.classList.remove('open'), 250);
  }
  document.getElementById('connect').addEventListener('click', e => { e.stopPropagation(); sfx.click(); sfx.boot(); openTerminal(); });
  document.getElementById('term-close').addEventListener('click', e => { e.stopPropagation(); closeTerminal(); });
  termWrap.addEventListener('click', () => xtermPanel.then(({ term }) => term.focus()));   // click anywhere in the panel to type

  // Challenge 01 solved (terminal fires 'challenge:solved'): let the player read the UNLOCKED line,
  // fade to black, then go to Scene 02 with the final failed-attempts count.
  document.addEventListener('challenge:solved', e => {
    const n = e.detail?.failedAttempts ?? 48213;
    setTimeout(() => {
      closeTerminal();
      sfx.ambience([], 1.2);
      const black = Object.assign(document.createElement('div'), { className: 'layer' });
      Object.assign(black.style, { background: '#000', opacity: 0, transition: 'opacity 1.2s', zIndex: 50 });
      document.getElementById('stage').appendChild(black);
      requestAnimationFrame(() => requestAnimationFrame(() => { black.style.opacity = 1; }));
      setTimeout(() => { location.href = 'story2.html?attempts=' + n; }, 1400);
    }, 2200);
  }, { once: true });

  addEventListener('keydown', e => {
    if (termOpen()) { if (e.key === 'Escape') closeTerminal(); return; }   // keys belong to the terminal
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
  }, true);   // capture phase: runs before xterm swallows the key
  document.getElementById('stage').addEventListener('click', e => {
    if (e.target.closest('#card .box, #term-wrap')) return;              // clicks on the card/terminal don't advance
    advance();
  });

  // fit the 1280×720 stage to the window
  const stage = document.getElementById('stage');
  Object.assign(document.body.style, { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' });
  stage.style.cursor = 'pointer'; stage.style.flex = 'none';
  const fit = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `scale(${k})`; };
  addEventListener('resize', fit); fit();

  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; fx += dt;
    const startLine = lineAt(t);
    let next = t + dt * (ff ? FF : 1);
    if (ff && next >= ffTo) { next = ffTo; ff = false; }   // then continue at normal speed
    const nl = lineAt(next);
    // wait at the end of every line until the player moves on
    let waiting = false;
    const i = startLine >= 0 ? startLine : nl;
    if (i >= 0 && !passed.has(i) && next >= holdOf(i)) { next = holdOf(i); waiting = true; }
    if (next >= END_HOLD) { next = END_HOLD; ff = false; }
    const prevT = t;
    t = next;
    stage.classList.toggle('challenge', t >= END_HOLD);
    stage.style.cursor = t >= END_HOLD ? 'default' : 'pointer';
    const li = lineAt(t);
    const full = waiting || (li >= 0 && revealed.has(li));
    sound(prevT, li, full);
    window.renderFrame(t, fx, { waiting: waiting || t >= END_HOLD, full });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
