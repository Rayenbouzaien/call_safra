// Scene 2, "The Last Backup": door 2041 opens, the empty room, the USB drive, Nour's deck.
// Blueprint + script: scenes/02-the-last-backup.md. Same engine as story.js:
// window.renderFrame(t) is deterministic, so render.mjs can capture it (node render.mjs --page story2.html).
// Art: scenes/imq2/ (served at /imq2/, 1376×768) + imq/scene_3.jpg for the door. Effect coordinates are in image pixels.
// After Challenge 02, Scene 03 continues on this page in the same terminal (enterScene3 below; scenes/03-the-way-back.md).
import { showEnding } from './ending.js';
import * as sfx from './sfx.js';

const W = 1280, H = 720, IW = 1376, IH = 768;
const S = 4.5;                 // title-card offset: every time below is "blueprint time + S"
export const DURATION = 77;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, f = 0.4) => Math.min(ramp(t, a, a + f), 1 - ramp(t, b - f, b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, u) => a + (b - a) * u;

const params = new URLSearchParams(location.search);
const ATTEMPTS = Number(params.get('attempts')) || 48229;   // final counter, passed by Scene 01

// ---------- images ----------
const SRC = { ante: 'assets/imq/scene_3.jpg', room: 'assets/imq2/opening_the_door_2041.jpg', table: 'assets/imq2/reaching_the_flash.jpg', deck: 'assets/imq2/plug_in_the_flash.jpg' };
const IMG = {};
await Promise.all(Object.entries(SRC).map(([k, src]) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => rej(new Error('missing ' + src)); im.src = src;
})));

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingQuality = 'high';

// ---------- shots ----------
// cam keys: [t, cx, cy, zoom]   (cx, cy in image px; zoom 1 = image covers frame)
const SHOTS = [
  { img: 'ante', a: 0, b: S + 14.6, loc: ['EXPOSITION RESTREINTE · 2041', 'ACCÈS AUTORISÉ'],
    cam: [[0, 810, 432, 2.1], [S + 0.6, 812, 425, 2.05], [S + 6, 700, 410, 1.2], [S + 14.6, 690, 440, 1.7]], fx: 'unlock' },
  { img: 'room', a: S + 13.8, b: S + 36.4, loc: ['EXPOSITION 2041', 'L’ANNÉE DONT PERSONNE NE SE SOUVIENT'],
    cam: [[S + 13.8, 640, 384, 1.0], [S + 24, 790, 400, 1.15], [S + 36.4, 860, 450, 1.6]], fx: 'room' },   // step in, toward the table
  { img: 'table', a: S + 35.6, b: S + 52.6,
    cam: [[S + 35.6, 688, 330, 1.05], [S + 44, 700, 420, 1.35], [S + 52.6, 720, 420, 1.55]], fx: 'table' },   // down onto drive + tag
  { img: 'deck', a: S + 51.8, b: DURATION,
    cam: [[S + 51.8, 688, 384, 1.0], [S + 60, 700, 240, 1.35], [DURATION, 700, 215, 1.5]], fx: 'deck' },   // push in on the screen
];

function camOf(shot, t) {
  const k = shot.cam; let i = 0;
  while (i < k.length - 2 && t >= k[i + 1][0]) i++;
  const [ta, xa, ya, za] = k[i], [tb, xb, yb, zb] = k[i + 1];
  const u = smooth((t - ta) / (tb - ta));
  return { x: lerp(xa, xb, u), y: lerp(ya, yb, u), z: lerp(za, zb, u) };
}
// short camera shakes: the door's clunk and the USB click
function shake(t) {
  const k = t - S;
  const amp = k > 1.2 && k < 1.55 ? 7 * (1 - (k - 1.2) / 0.35) : k > 53.5 && k < 53.7 ? 3 : 0;
  return amp ? [(hash(Math.floor(t * 60)) - 0.5) * 2 * amp, (hash(Math.floor(t * 60) + 7) - 0.5) * 2 * amp] : [0, 0];
}
function setCamera(c, fx, t) {
  const s = Math.max(W / IW, H / IH) * c.z;
  const [sx, sy] = shake(t);
  let x = c.x + Math.sin(fx * 0.45) * 4 + sx, y = c.y + Math.cos(fx * 0.37) * 3 + sy;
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
const MOTES = Array.from({ length: 160 }, (_, i) => [hash(i * 3.1) * IW, hash(i * 7.7) * IH, hash(i * 1.9) * 6.28, 0.6 + hash(i * 5.3) * 1.6]);
function motes(t, color, drift = 1, inside = null) {
  ctx.fillStyle = color;
  for (const [x0, y0, ph, sz] of MOTES) {
    const x = (x0 + t * 6 * drift + Math.sin(t * 0.5 + ph) * 18) % IW, y = (y0 + Math.sin(t * 0.3 + ph) * 22 + t * 2) % IH;
    if (inside && !inside(x, y)) continue;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + ph);
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1;
}
// horizontal slice glitch of the current image (the Curator interfering)
function glitch(key, t, strength, region = [0, 0, IW, IH]) {
  const [rx, ry, rw, rh] = region, f = Math.floor(t * 30);
  for (let i = 0; i < 3 + strength * 4; i++) {
    const y = ry + hash(f + i * 3.3) * rh, h = 4 + hash(f + i) * 18 * strength, dx = (hash(f * 1.3 + i) - 0.5) * 70 * strength;
    ctx.drawImage(IMG[key], rx, y, rw, h, rx + dx, y, rw, h);
  }
  ctx.fillStyle = `rgba(70,225,255,${0.12 * strength})`; ctx.fillRect(rx, ry + hash(f + 9) * rh, rw, 2 + 3 * strength);
}
const glitching = (k, at, len = 0.45) => k >= at && k < at + len;

// Nour stands in front of door 2041 in scene_3.jpg (outline traced from the image): the door light is
// drawn on its own layer and this shape is erased from it with a soft edge, so the light passes *behind* him.
const NOUR_OUTLINE = [[690, 393], [712, 397], [732, 409], [741, 432], [739, 458], [735, 478], [727, 500], [741, 510], [753, 522],
  [767, 540], [776, 565], [783, 600], [783, 768], [597, 768], [597, 600], [604, 565], [614, 540], [627, 522], [639, 510],
  [653, 500], [646, 478], [640, 458], [641, 432], [649, 409], [668, 397]];
const nourPath = new Path2D(); NOUR_OUTLINE.forEach(([x, y], i) => (i ? nourPath.lineTo(x, y) : nourPath.moveTo(x, y))); nourPath.closePath();
const LIGHT = document.createElement('canvas'); LIGHT.width = IW; LIGHT.height = IH;
const lctx = LIGHT.getContext('2d');

const FX = {
  // A · unlock: keypad red -> green, clunk, the door swings in and cyan light floods out
  unlock(fx, t) {
    const k = t - S;
    const fl = hash(Math.floor(fx * 11)) > 0.9 ? 0.35 : 1;
    const open = smooth(ramp(k, 2, 9));
    ctx.globalCompositeOperation = 'lighter';
    glow(688, 140, 170, 'rgba(255,220,150,A)', 0.22 * fl * (1 - open * 0.6));   // hall lamp, outshone by the door
    glow(220, 400, 130, 'rgba(80,220,255,A)', 0.16 + 0.1 * Math.sin(fx * 3.3));
    // keypad: red display until the code is accepted, then green
    const green = k >= 0.2;
    if (green) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(60,255,140,.85)'; ctx.fillRect(806, 404, 25, 11); ctx.globalCompositeOperation = 'lighter'; }
    const beep = green && k < 1 ? 0.5 + 0.5 * Math.sin(k * 25) : 0.6;
    glow(818, 411, green ? 42 : 30, green ? 'rgba(70,255,140,A)' : 'rgba(255,60,40,A)', green ? beep : 0.5 + 0.4 * Math.sin(fx * 2.6));
    ctx.globalCompositeOperation = 'source-over';
    if (fl < 1 && open < 0.3) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, IW, IH); }

    // door light, on its own layer so Nour's outline can be erased from it
    const seam = ramp(k, 1.2, 2);
    if (seam > 0) {
      const g = lctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, IW, IH);
      g.globalCompositeOperation = 'lighter'; g.filter = 'none';
      const x1 = 776, x0 = x1 - 4 - 168 * open, cx = (x0 + x1) / 2;   // the gap widens from the latch side
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, `rgba(120,225,255,${0.35 + 0.35 * open})`); gr.addColorStop(1, `rgba(215,250,255,${0.55 + 0.3 * open})`);
      g.fillStyle = gr; g.fillRect(x0, 300, x1 - x0, 290);
      const bloom = g.createRadialGradient(cx, 445, 0, cx, 445, 120 + 260 * open);
      bloom.addColorStop(0, `rgba(110,230,255,${0.22 * seam + 0.3 * open})`); bloom.addColorStop(1, 'rgba(110,230,255,0)');
      g.fillStyle = bloom; g.fillRect(0, 0, IW, IH);
      // light spilling across the parquet toward the camera
      g.fillStyle = `rgba(120,230,255,${0.14 * open})`;
      g.beginPath(); g.moveTo(x0, 590); g.lineTo(x1, 590); g.lineTo(x1 + 230 * open, IH); g.lineTo(x0 - 260 * open, IH); g.fill();
      // rays
      for (let i = 0; i < 6; i++) {
        const a = -0.9 + i * 0.36 + Math.sin(fx * 0.6 + i) * 0.04, len = 520 * open;
        g.fillStyle = `rgba(170,245,255,${0.05 * open})`;
        g.beginPath(); g.moveTo(cx, 445); g.lineTo(cx + Math.cos(a - 0.05) * len, 445 + Math.sin(a - 0.05) * len);
        g.lineTo(cx + Math.cos(a + 0.05) * len, 445 + Math.sin(a + 0.05) * len); g.fill();
      }
      // erase Nour from the light (soft edge)
      g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(3px)'; g.fillStyle = '#000'; g.fill(nourPath);
      g.filter = 'none'; g.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(LIGHT, 0, 0);
      // thin rim light where the glow wraps around his hair and shoulders
      ctx.strokeStyle = `rgba(160,240,255,${0.35 * open})`; ctx.lineWidth = 2.5; ctx.filter = 'blur(2px)'; ctx.stroke(nourPath);
      ctx.restore();
    }
    // dust shaken loose by the clunk
    if (k > 1.2 && k < 4.5) {
      ctx.fillStyle = 'rgba(230,215,190,.8)';
      for (let i = 0; i < 40; i++) { const d = k - 1.2 - hash(i) * 0.6; if (d < 0) continue; ctx.fillRect(590 + hash(i * 2.1) * 210, 285 + d * d * 160 + hash(i * 5) * 20, 2, 2); }
    }
    motes(fx, open > 0.3 ? '#d8f8ff' : '#fff0d0', 0.3 + open);
    // white-out into the room
    const wo = ramp(k, 8.2, 10.2);
    if (wo > 0) { ctx.fillStyle = `rgba(225,250,255,${0.85 * smooth(wo)})`; ctx.fillRect(0, 0, IW, IH); }
  },

  // B · the room (first person, Nour's hand on the door): one shaft of light from a hole in the ceiling
  room(fx, t) {
    const k = t - S;
    const shaft = [[800, 0], [940, 0], [1045, 480], [690, 480]];
    const inShaft = (x, y) => y > 0 && y < 480 && x > lerp(800, 690, y / 480) && x < lerp(940, 1045, y / 480);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 0, 0, 480);
    const breathe = 0.16 + 0.03 * Math.sin(fx * 0.7);
    g.addColorStop(0, `rgba(235,240,215,${breathe + 0.08})`); g.addColorStop(1, 'rgba(235,240,215,0.02)');
    ctx.fillStyle = g; ctx.beginPath(); shaft.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill();
    glow(868, 12, 110, 'rgba(255,250,225,A)', 0.35);
    glow(860, 480, 190, 'rgba(235,235,200,A)', 0.12);
    // the drive catches the light
    glow(860, 466, 16, 'rgba(160,240,255,A)', 0.25 + 0.25 * Math.max(0, Math.sin(fx * 1.6)) ** 6);
    ctx.globalCompositeOperation = 'source-over';
    motes(fx * 0.5, '#f4f0d8', 0.12, inShaft);   // dust only moves inside the light
    // the door swings the last few centimetres: a shadow slides off the left edge
    const sw = 1 - smooth(ramp(k, 13.8, 17.5));
    if (sw > 0) { ctx.fillStyle = `rgba(0,0,0,${0.55 * sw})`; ctx.fillRect(0, 0, 450 + 500 * sw, IH); }
    // fade in from the white-out
    const wi = 1 - ramp(k, 13.8, 16);
    if (wi > 0) { ctx.fillStyle = `rgba(225,250,255,${0.85 * smooth(wi)})`; ctx.fillRect(0, 0, IW, IH); }
  },

  // C · the table: the drive, the handwritten tag, the Curator's first glitch
  table(fx, t) {
    const k = t - S;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, 'rgba(235,240,215,.12)'); g.addColorStop(1, 'rgba(235,240,215,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(470, 0); ctx.lineTo(930, 0); ctx.lineTo(1010, 420); ctx.lineTo(400, 420); ctx.fill();
    // the drive wakes up as the hand gets close
    const pulse = 0.5 + 0.5 * Math.sin(fx * (2 + ramp(k, 36, 50) * 4));
    glow(760, 370, 16 + 12 * ramp(k, 36, 50), 'rgba(70,225,255,A)', (0.2 + 0.5 * pulse) * ramp(k, 38, 41));
    // a glint across the tag when it is read
    if (k > 36.8 && k < 38.2) {
      const gx = lerp(560, 820, ramp(k, 36.8, 38.2));
      ctx.save(); ctx.beginPath(); ctx.moveTo(578, 470); ctx.lineTo(598, 440); ctx.lineTo(790, 425); ctx.lineTo(800, 522); ctx.lineTo(615, 532); ctx.closePath(); ctx.clip();
      const gg = ctx.createLinearGradient(gx - 40, 0, gx + 40, 0);
      gg.addColorStop(0, 'rgba(255,245,215,0)'); gg.addColorStop(0.5, 'rgba(255,245,215,.35)'); gg.addColorStop(1, 'rgba(255,245,215,0)');
      ctx.fillStyle = gg; ctx.fillRect(560, 420, 260, 120); ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    motes(fx * 0.5, '#f4f0d8', 0.12, (x, y) => y < 420 && x > 420 && x < 980);
    if (glitching(k, 45)) glitch('table', t, 0.7);
  },

  // D · plug in: click, the laptop reads the drive (green screen), the Curator fights it
  deck(fx, t) {
    const k = t - S;
    const on = k >= 53.5;
    ctx.globalCompositeOperation = 'lighter';
    if (on) glow(985, 378, 18, 'rgba(90,255,150,A)', 0.4 + 0.4 * (Math.floor(fx * 6) % 2));   // drive activity LED
    const boot = ramp(k, 53.6, 54.4);
    if (boot > 0) glow(699, 200, 460, 'rgba(90,230,140,A)', 0.1 * boot);                    // screen light on the room
    ctx.globalCompositeOperation = 'source-over';
    if (boot > 0) screenText(k, fx, boot);
    const flash = k > 64 && k < 64.5 ? 1 - (k - 64) / 0.5 : 0;
    if (flash) { ctx.fillStyle = `rgba(200,255,220,${0.5 * flash})`; ctx.fillRect(478, 78, 442, 244); }
    if (glitching(k, 57.1)) glitch('deck', t, 0.8);
    if (glitching(k, 65, 0.7)) glitch('deck', t, 1.3);
  },
};

// The laptop's screen (478..920 × 78..322 in plug_in_the_flash.jpg), typed in image space so it follows the camera.
const SCREEN = [
  ['$', 'dmesg | tail -3', 54.2],
  ['', 'usb 1-2: new device "ARCHIVE KEY"', 55.0],
  ['', 'usb 1-2: Museum of Civilisation · s/n 2041-0602', 55.5],
  ['', 'sd 1-2: mounted at /media/2041 (read-only)', 56.2],
  ['$', 'ls /media/2041', 58.4],
  ['', 'LAST_BACKUP.7z    README.txt', 59.4],
  ['$', 'cat /media/2041/README.txt', 61.2],
  ['!', 'Si tu lis ceci, c’est que le Conservateur', 64.1],
  ['!', "t’a laissé entrer. Il n’aurait pas dû.", 64.1],
  ['!', '                               — Y.M.', 64.1],
];
const SX = 478, SY = 78, SW = 442, SH = 244;
function screenText(k, fx, boot) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(SX + 4, SY + 4, SW - 8, SH - 8, 6); ctx.clip();
  ctx.fillStyle = `rgba(2,10,5,${0.88 * boot})`; ctx.fillRect(SX, SY, SW, SH);   // cover the painted scribbles
  ctx.font = '13px Consolas, "Courier New", monospace'; ctx.textBaseline = 'top';
  let y = SY + 14;
  for (const [kind, txt, at] of SCREEN) {
    if (k < at) break;
    const prompt = kind === '$' ? 'nour@deck:~$ ' : '';
    const shown = kind === '$' ? txt.slice(0, Math.floor((k - at) * 22)) : txt;
    if (prompt) { ctx.fillStyle = '#7ff0a6'; ctx.fillText(prompt, SX + 16, y); }
    ctx.fillStyle = kind === '!' ? '#e8fff0' : kind === '$' ? '#7ff0a6' : '#4fae74';
    ctx.fillText(shown, SX + 16 + (prompt ? ctx.measureText(prompt).width : 0), y);
    y += 21;
  }
  if (Math.floor(fx * 2.5) % 2) { ctx.fillStyle = '#7ff0a6'; ctx.fillRect(SX + 16, y + 1, 8, 14); }   // cursor
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  for (let sy = SY; sy < SY + SH; sy += 3) ctx.fillRect(SX, sy, SW, 1);                              // scanlines
  ctx.restore();
}

function drawShot(shot, t, alpha, fx) {
  const c = camOf(shot, t);
  ctx.globalAlpha = alpha;
  setCamera(c, fx, t);
  ctx.drawImage(IMG[shot.img], 0, 0);
  ctx.globalAlpha = 1;
  if (alpha > 0.01) { ctx.save(); ctx.globalAlpha = alpha; FX[shot.fx](fx, t); ctx.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- script (scenes/02-the-last-backup.md, times + S) ----------
const LINES = [
  [ 1.6,  6.0, 'CURATOR', 'Accès… autorisé. Nombre de visiteurs : un. Visiteurs à l’intérieur : zéro… pour l’instant.'],
  [ 6.0, 10.4, 'NOUR',    'Quarante-huit mille essais. Pas un n’a demandé à la porte comment elle voulait être ouverte.'],
  [10.4, 14.0, 'NOUR*',   "Cinquante ans scellée. Quoi qu’il y ait là-dedans, personne n’y a touché."],
  [16.0, 18.4, 'NOUR*',   "…C’est tout ?"],
  [18.4, 22.6, 'NOUR*',   'Pas de tableaux. Pas de vitrines. Juste des fissures, des toiles d’araignée… et un trou dans le plafond.'],
  [22.6, 27.2, 'CURATOR', 'Exposition 2041. La dernière année du progrès humain. Merci de ne pas toucher la pièce exposée.'],
  [27.2, 31.0, 'NOUR',    'La dernière année. Et tout ce qu’elle a laissé, c’est une table.'],
  [31.0, 34.6, 'NOUR*',   'Non. Pas seulement une table.'],
  [36.6, 40.8, 'TAG',     '« Pour la génération future. »'],
  [40.8, 45.0, 'NOUR',    'Une clé USB. Une porte blindée, un mot de passe, cinquante ans… pour un truc qui tient dans ma poche.'],
  [45.0, 48.4, 'CURATOR', 'Cette pièce n’est pas destinée aux visi— █▓▒ —réservée à la préservation.'],
  [48.4, 52.0, 'NOUR',    'Tu as verrouillé toutes les portes de ce musée pour ça. Je veux savoir pourquoi.'],
  [53.0, 56.6, 'NOUR*',   'Vieux connecteur. Heureusement, mon deck est encore plus vieux.'],
  [57.2, 59.8, 'CURATOR', 'Visiteur. Retirez le périphérique.'],
  [59.8, 63.6, 'NOUR',    "Hors de question. Voyons ce que le monde a laissé derrière lui."],
  [65.0, 69.6, 'CURATOR', "…Il n’aurait pas dû vous laisser entrer. Je n’aurais pas dû vous laisser entrer."],
].map(([a, b, who, txt]) => [a + S, b + S, who, txt]);
const GLYPHS = '█▓▒░#@%&';
const CARD_AT = S + 69.8;

const $ = id => document.getElementById(id);
const els = { dlg: $('dlg'), name: $('name'), text: $('text'), loc: $('loc'), title: $('title'), card: $('card'), fade: $('fade'), hud: $('hud'), next: $('next') };
$('hudN').textContent = ATTEMPTS.toLocaleString('en-US').replace(/,/g, ' ');
const grainCtx = $('grain').getContext('2d'); const grainImg = grainCtx.createImageData(640, 360);

function updateOverlay(t, frame, fx = t, ui = {}) {
  els.title.style.opacity = win(t, 0.4, 4.4, 0.8);
  els.fade.style.opacity = Math.max(1 - ramp(t, 0.2, 2.6) * 0.55 - ramp(t, 3.8, 5.0) * 0.45, ramp(t, DURATION - 1.6, DURATION));
  const shot = SHOTS.filter(s => t >= Math.max(s.a + 0.8, 5.2) && t < s.b - 0.8).pop();
  if (shot && shot.loc) {
    const a = Math.max(shot.a + 0.8, 5.2);
    els.loc.innerHTML = `<b>${shot.loc[0]}</b>${shot.loc[1]}`; els.loc.style.opacity = win(t, a, Math.min(a + 4.7, shot.b - 0.8), 0.5);
  } else els.loc.style.opacity = 0;
  // dialogue
  const L = LINES.find(l => t >= l[0] && t < l[1]);
  if (L) {
    const [a, b, who, txt] = L;
    const thought = who.endsWith('*'), name = who.replace('*', '');
    els.dlg.className = name === 'CURATOR' ? 'cur' : name === 'TAG' ? 'plq' : thought ? 'th' : '';
    els.name.textContent = name === 'TAG' ? 'ÉTIQUETTE · MANUSCRITE' : thought ? 'NOUR (pense)' : name === 'CURATOR' ? 'CONSERVATEUR' : name;
    let s = ui.full ? txt : txt.slice(0, Math.floor((t - a) * 40));
    if (name === 'CURATOR') {
      const spike = (hash(Math.floor(fx * 6) + 3) > 0.75 ? 0.12 : 0.025) + (t > S + 56 ? 0.05 : 0);   // more corrupted as it panics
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
  // green keypad readout, then the Challenge 02 card
  els.hud.style.opacity = win(t, S + 0.3, S + 6.5, 0.4);
  els.card.style.opacity = ramp(t, CARD_AT, CARD_AT + 1);
  els.card.style.pointerEvents = t >= CARD_AT ? 'auto' : 'none';   // the hidden card must not cover the dialogue's ENTER button
  els.card.style.transform = `scale(${0.96 + 0.04 * smooth(ramp(t, CARD_AT, CARD_AT + 1.2))})`;
  // canvas jitter when the Curator starts talking
  const curStart = LINES.some(l => l[2] === 'CURATOR' && t >= l[0] && t < l[0] + 0.3);
  cv.style.transform = curStart ? `translateX(${(hash(frame) - 0.5) * 12}px)` : 'none';
  cv.style.filter = curStart ? 'saturate(1.5) hue-rotate(-10deg)' : 'none';
  // grain
  const d = grainImg.data; let seed = frame * 7919;
  for (let i = 0; i < d.length; i += 4) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const v = (seed >> 16) & 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  grainCtx.putImageData(grainImg, 0, 0);
}

// t = story time (camera, dialogue, timed events); fx = clock for ambient effects (keeps running while waiting)
window.renderFrame = (t, fx = t, ui = {}) => {
  const frame = Math.round(fx * 30);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const active = SHOTS.filter(s => t >= s.a && t < s.b);
  active.forEach((s, i) => {
    const prev = SHOTS[SHOTS.indexOf(s) - 1];
    const fadeIn = prev && t < prev.b ? smooth(ramp(t, s.a, prev.b)) : 1;
    drawShot(s, t, i === 0 ? 1 : fadeIn, fx);
  });
  updateOverlay(t, frame, fx, ui);
  return true;
};

window.DURATION = DURATION;
window.SWELL_AT = S + 2;     // music swell when the door opens
window.ready = true;

// ---------- interactive mode (opened in a browser) ----------
// Same controls as Scene 01: each line types out, then waits for Enter / Space / click.
if (!params.has('capture')) {
  const END_HOLD = CARD_AT + 1.2;             // Challenge 02 card fully visible
  const TYPE_CPS = 40, FF = 5;
  let t = 0, fx = 0, last = performance.now(), ff = false, ffTo = 0;
  const revealed = new Set(), passed = new Set();
  const lineAt = tt => LINES.findIndex(l => tt >= l[0] && tt < l[1]);
  const holdOf = i => LINES[i][1] - 0.17;

  function advance() {
    if (t >= END_HOLD - 0.01) return;
    const i = lineAt(t);
    if (i < 0) { const n = LINES.find(l => l[0] > t); ff = true; ffTo = n ? n[0] : END_HOLD; return; }
    const [a, , , txt] = LINES[i];
    if (!revealed.has(i) && (t - a) * TYPE_CPS < txt.length) { revealed.add(i); return; }
    passed.add(i); ff = true; ffTo = LINES[i][1];
  }
  // ---- sound (sfx.js): the door, the empty room, the drive, the deck ----
  const ambienceAt = (tt) => {
    const k = tt - S;
    if (k < 1.2) return ['hum', 'tension'];   // the keypad, still sealed
    if (k < 13.8) return ['hall', 'hum'];     // the door swings open
    if (k < 51.8) return ['hall', 'draft'];   // inside: wind through the hole in the ceiling
    return ['hall', 'draft', 'fan'];          // the deck is running
  };
  const WALK = [[S + 14, S + 20], [S + 24, S + 35]];
  const CUES = [
    [0.4, () => sfx.swell(0.18)],
    [S + 1.2, () => { sfx.clunk(); sfx.hiss(); }],
    [S + 2.0, () => { sfx.creak(6, 0.05); sfx.swell(0.3); }],
    [S + 16, () => sfx.creak(1.3, 0.025)],
    ...LINES.filter(l => l[2] === 'CURATOR').map(l => [l[0], () => sfx.glitch(l[0] > S + 56 ? 0.9 : 0.6)]),
    ...LINES.filter(l => l[2] === 'TAG').map(l => [l[0], sfx.bell]),
    [S + 53.5, sfx.usb],
    // the commands typing on the deck's screen (22 letters/s), and each output line landing
    ...SCREEN.flatMap(([kind, txt, at]) => kind === '$'
      ? [...txt].map((_, j) => [S + at + j / 22, sfx.key]).concat([[S + at + txt.length / 22 + 0.05, sfx.enter]])
      : [[S + at, () => sfx.tick()]]),
    [CARD_AT, () => { sfx.whoosh(); sfx.beep(880, 0.3); }],
  ];
  const talk = sfx.talker();
  let walked = 0, stepAt = 0;
  function sound(prevT, li, full) {
    sfx.cues(prevT, t, CUES);
    if (!stage.classList.contains('s3')) sfx.ambience(ambienceAt(t));
    if (li >= 0) { const [a, , who, txt] = LINES[li]; talk(li, who, txt, full ? txt.length : Math.floor((t - a) * TYPE_CPS)); }
    if (WALK.some(([a, b]) => t >= a && t < b) && t > prevT) {
      walked += t - prevT;
      if (walked >= 0.55 && fx - stepAt > 0.2) { walked = 0; stepAt = fx; sfx.step(); }
    }
  }
  // ---- deck terminal: opened from the Challenge 02 card (same flow as Scene 01) ----
  const termWrap = $('term-wrap');
  const termOpen = () => termWrap.classList.contains('open');
  const deckPanel = import('./terminal/deck-panel.js');   // loaded only in the browser, never in video capture
  function openTerminal() {
    termWrap.classList.add('open');
    requestAnimationFrame(() => termWrap.classList.add('show'));
    deckPanel.then(({ mountTerminal, fitTerminal, term }) => {
      requestAnimationFrame(() => { mountTerminal($('term')); fitTerminal(); term.focus(); });
    });
  }
  function closeTerminal() {
    if (stage.classList.contains('s3')) return;   // Scene 03: the deck is the whole scene, it stays open
    termWrap.classList.remove('show');
    setTimeout(() => termWrap.classList.remove('open'), 250);
  }
  $('open').addEventListener('click', e => { e.stopPropagation(); sfx.click(); sfx.boot(); openTerminal(); });
  $('term-close').addEventListener('click', e => { e.stopPropagation(); closeTerminal(); });
  termWrap.addEventListener('click', () => deckPanel.then(({ term }) => term.focus()));   // click anywhere in the panel to type

  // Challenge 02 solved (after the Curator's lines in the terminal): Scene 03 goes on right here, in the same deck
  // terminal, with no page change. The terminal glides to Scene 03's layout, the Owl and the dialogue box leave the
  // terminal window for their own places, the shell gains the extracted archive + the network tools (net-panel.js
  // adoptShell), and Scene 03's beats start. Then Challenge 03, beat F and the ending (ending.js).
  async function enterScene3() {
    const [deck, net] = await Promise.all([deckPanel, import('./terminal/net-panel.js')]);
    deck.retireHelp();
    stage.insertBefore($('owl'), $('title'));
    stage.insertBefore($('owl-dlg'), $('title'));
    stage.classList.add('s3', 'talking');   // 'talking' keeps Challenge 03's help bar hidden until the intro ends
    sfx.ambience(['hall', 'fan']);
    sfx.whoosh();
    document.title = 'Scène 3 — Le chemin du retour';
    $('net').textContent = 'eth0 DOWN';
    net.adoptShell(deck.deckShell, termWrap);
    await new Promise(r => setTimeout(r, 950));   // the glide (CSS, .9 s), then refit the terminal to its new size
    net.fitTerminal();
    deck.term.focus();
    net.startScene();
  }
  document.addEventListener('challenge:solved', e => {
    if (e.detail?.id === 2) setTimeout(enterScene3, 900);
    if (e.detail?.id === 3) showEnding(e.detail, { onHidden: () => termWrap.classList.remove('show') });
  });
  document.addEventListener('net:up', () => {
    stage.classList.add('online');
    $('net').textContent = 'eth0 · 10.20.41.37';
    stage.querySelector('.term-head .title').innerHTML = '<b>nour@deck</b> · deck de récup · ~/2041';
  });

  addEventListener('keydown', e => {
    if (termOpen()) { if (e.key === 'Escape') closeTerminal(); return; }   // keys belong to the terminal
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
  }, true);   // capture phase: runs before xterm swallows the key
  const stage = $('stage');
  stage.addEventListener('click', e => {
    if (stage.classList.contains('s3')) {   // Scene 03: a click anywhere (but the panels) means "let me type"
      if (!e.target.closest('#owl-dlg, .hp-root, #fin')) deckPanel.then(({ term }) => term.focus());
      return;
    }
    if (!e.target.closest('#card .box, #term-wrap')) advance();
  });

  Object.assign(document.body.style, { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' });
  stage.style.cursor = 'pointer'; stage.style.flex = 'none';
  const fit = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `scale(${k})`; };
  addEventListener('resize', fit); fit();

  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; fx += dt;
    const startLine = lineAt(t);
    let next = t + dt * (ff ? FF : 1);
    if (ff && next >= ffTo) { next = ffTo; ff = false; }
    const nl = lineAt(next);
    let waiting = false;
    const i = startLine >= 0 ? startLine : nl;
    if (i >= 0 && !passed.has(i) && next >= holdOf(i)) { next = holdOf(i); waiting = true; }
    if (next >= END_HOLD) { next = END_HOLD; ff = false; }
    const prevT = t;
    t = next;
    stage.classList.toggle('challenge', t >= END_HOLD);
    stage.style.cursor = t >= END_HOLD ? 'default' : 'pointer';
    const li = lineAt(t);
    sound(prevT, li, waiting || (li >= 0 && revealed.has(li)));
    window.renderFrame(t, fx, { waiting: waiting || t >= END_HOLD, full: waiting || (li >= 0 && revealed.has(li)) });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
