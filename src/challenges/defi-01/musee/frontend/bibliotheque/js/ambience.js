// Atmosphere: dust in the sunbeams, synthesised sounds (no audio files), and the
// static + lightning of the time-travel transition.
import { reducedMotion } from "./util.js";

// ---------- dust particles ----------
export function startDust(canvas, stage) {
  if (reducedMotion) return () => {};
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, raf = 0, last = performance.now();
  const motes = [];
  // light pools (lantern, fireplace), as fractions of the stage: [x at top, x at bottom, width]
  const beams = [[0.13, 0.2, 0.14], [0.9, 0.82, 0.14]];

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(initial) {
    const inBeam = Math.random() < 0.7;
    let x, y = Math.random() * h;
    if (inBeam) {
      const b = beams[Math.random() < 0.5 ? 0 : 1];
      const t = y / h;
      x = (b[0] + (b[1] - b[0]) * t + (Math.random() - 0.5) * b[2]) * w;
    } else {
      x = Math.random() * w;
    }
    return {
      x, y: initial ? y : h * (0.1 + Math.random() * 0.8),
      r: 0.6 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 5,
      a: 0, target: inBeam ? 0.35 + Math.random() * 0.5 : 0.1 + Math.random() * 0.2,
      life: 6 + Math.random() * 10, age: 0, phase: Math.random() * 6.28,
    };
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    while (motes.length < 90) motes.push(spawn(motes.length < 90));
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.age += dt;
      m.phase += dt;
      m.x += (m.vx + Math.sin(m.phase) * 4) * dt;
      m.y += m.vy * dt;
      const fade = Math.min(1, m.age / 2, (m.life - m.age) / 2);
      m.a = Math.max(0, m.target * fade);
      if (m.age > m.life || m.y < -10) { motes.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 230, 170, ${m.a})`;
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
}

// Puff of dust where something is touched (a book sliding out, a drawer opening).
export function puff(stage, x, y, count = 22) {
  if (reducedMotion) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "puff";
    const angle = Math.random() * Math.PI * 2;
    const dist = 20 + Math.random() * 60;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 30}px`);
    p.style.setProperty("--s", `${2 + Math.random() * 4}px`);
    stage.append(p);
    setTimeout(() => p.remove(), 1600);
  }
}

// ---------- sounds, synthesised with the Web Audio API ----------
export class Sound {
  constructor() {
    this.ctx = null;
    this.on = false;
    this.clock = null;
  }

  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  toggle() {
    this.on = !this.on;
    if (this.on) { this.ensure(); this.startClock(); } else this.stopClock();
    return this.on;
  }

  noise(duration, { filter = 2000, q = 1, gain = 0.2, type = "bandpass", attack = 0.005 } = {}) {
    if (!this.on) return;
    const ctx = this.ensure();
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = filter; f.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + duration + 0.05);
  }

  tick() { this.noise(0.03, { filter: 3500, q: 8, gain: 0.08 }); }
  page() { this.noise(0.35, { filter: 1800, q: 0.7, gain: 0.12, attack: 0.08 }); }
  key() { this.noise(0.04, { filter: 2600, q: 4, gain: 0.1 }); }
  thud() { this.noise(0.18, { filter: 220, q: 0.8, gain: 0.25, type: "lowpass" }); }
  static(duration = 1.5) { this.noise(duration, { filter: 5000, q: 0.3, gain: 0.12, type: "highpass", attack: 0.05 }); }

  chime() {
    if (!this.on) return;
    const ctx = this.ensure();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.12;
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 1);
    });
  }

  startClock() {
    this.stopClock();
    this.clock = setInterval(() => this.tick(), 1000);
  }

  stopClock() { clearInterval(this.clock); this.clock = null; }
}

// ---------- static noise + lightning for the time-travel transition ----------
export function staticStorm(canvas, durationMs) {
  return new Promise((resolve) => {
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = 320), hgt = (canvas.height = 180);
    const img = ctx.createImageData(w, hgt);
    const start = performance.now();
    function frame(now) {
      const t = (now - start) / durationMs;
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
        img.data[i + 3] = 255 * Math.min(1, t * 1.6);
      }
      ctx.putImageData(img, 0, 0);
      if (t < 1) requestAnimationFrame(frame); else resolve();
    }
    if (reducedMotion) { setTimeout(resolve, 400); return; }
    requestAnimationFrame(frame);
  });
}

export function lightning(layer, times = 3) {
  if (reducedMotion) return Promise.resolve();
  return new Promise((resolve) => {
    let n = 0;
    const flash = () => {
      layer.classList.remove("flash");
      void layer.offsetWidth;
      layer.classList.add("flash");
      n += 1;
      if (n < times) setTimeout(flash, 260 + Math.random() * 500);
      else setTimeout(resolve, 500);
    };
    flash();
  });
}
