// Atmosphere of each era: background layers, floating objects and a particle field.
// Everything is drawn in code (SVG icons, canvas), so no third-party artwork is used.

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Line icons, 24×24, drawn with currentColor.
export const ICONS = {
  planet: '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.5" transform="rotate(-20 12 12)"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M10 7v10M13 7v10M9 9h5a2 2 0 010 4H9m0 0h5.5a2 2 0 010 4H9"/>',
  dna: '<path d="M7 2c0 6 10 6 10 10s-10 4-10 10M17 2c0 6-10 6-10 10s10 4 10 10M8 6h8M8 18h8M9 12h6"/>',
  rocket: '<path d="M12 2c4 3 5 8 4 13H8C7 10 8 5 12 2z"/><circle cx="12" cy="9" r="2"/><path d="M8 15l-3 4h4M16 15l3 4h-4M10 19l2 3 2-3"/>',
  wave: '<path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0 2 3 2 3"/>',
  blackhole: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="3"/><path d="M5 7c3-3 11-3 14 0"/>',
  vial: '<path d="M9 2h6M10 2v6l-5 10a3 3 0 003 4h8a3 3 0 003-4l-5-10V2"/><path d="M7 15h10"/>',
  telescope: '<path d="M3 10l14-6 2 5-14 6zM10 13l-3 9M12 12l3 10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="1"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  moon: '<path d="M20 14A8 8 0 1110 4a7 7 0 0010 10z"/>',
  leaf: '<path d="M4 20C4 9 12 4 20 4c0 9-6 16-16 16zM4 20l9-9"/>',
  chat: '<path d="M3 5h12v9H8l-4 4v-4H3zM15 9h6v8h-2v3l-3-3h-5v-3"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.2"/><circle cx="16" cy="16" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="16" cy="8" r="1.2"/><circle cx="8" cy="16" r="1.2"/>',
  drone: '<rect x="9" y="10" width="6" height="4" rx="1"/><path d="M9 11H4M15 11h5"/><circle cx="4" cy="9" r="2"/><circle cx="20" cy="9" r="2"/><path d="M12 14v3"/>',
  museum: '<path d="M3 9l9-6 9 6M5 9v10M9 9v10M15 9v10M19 9v10M3 21h18"/>',
  floppy: '<path d="M4 3h13l3 3v15H4z"/><path d="M8 3v6h8V3M7 14h10v7H7z"/>',
  crt: '<rect x="3" y="3" width="18" height="13" rx="2"/><rect x="6" y="6" width="12" height="7"/><path d="M8 20h8M12 16v4"/>',
  cassette: '<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M10 12h4M6 19l2-3h8l2 3"/>',
  book: '<path d="M4 4h7a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-7a2 2 0 00-2 2v14a2 2 0 012-2h7z"/>',
  flipphone: '<rect x="7" y="2" width="10" height="9" rx="1"/><rect x="7" y="12" width="10" height="10" rx="1"/><path d="M9 15h2M13 15h2M9 18h2M13 18h2"/>',
  heart: '<path d="M12 20s-8-5-8-11a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 12v2a3 3 0 006 0v-2a10 10 0 10-4 8"/>',
  hash: '<path d="M9 3L7 21M17 3l-2 18M4 9h17M3 15h17"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5 13a10 10 0 0114 0M8.5 16.5a5 5 0 017 0"/><circle cx="12" cy="20" r="1"/>',
  virus: '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
  chart: '<path d="M3 21h18M5 17l4-5 4 3 6-9"/><path d="M15 6h4v4"/>',
  dollar: '<circle cx="12" cy="12" r="10"/><path d="M15 8h-4.5a2 2 0 000 4h3a2 2 0 010 4H8M12 6v2M12 16v2"/>',
  slot7: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h8l-5 9"/>',
  card: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 8l3 4-3 4-3-4z"/>',
  chipcasino: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
  shard: '<path d="M12 2l7 7-4 13-9-6z"/><path d="M12 2l3 9 4-2M15 11l-9 5"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  server: '<rect x="4" y="3" width="16" height="7" rx="1"/><rect x="4" y="14" width="16" height="7" rx="1"/><path d="M8 6.5h.01M8 17.5h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
};

export function icon(name, cls = "") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.museum}</svg>`;
}

// What floats around in each era.
const FLOATERS = {
  1: ["floppy", "crt", "cassette", "book", "flipphone", "phone", "book", "floppy"],
  2: ["heart", "bell", "at", "hash", "wifi", "virus", "phone", "heart", "virus"],
  3: ["coin", "chart", "dollar", "chip", "coin", "bell", "dollar", "chart"],
  4: ["dice", "slot7", "card", "chipcasino", "coin", "dice", "card", "chipcasino"],
  5: ["shard", "eye", "server", "drone", "lock", "shard", "chip", "shard"],
};

export function buildAtmosphere(root) {
  const layers = [1, 2, 3, 4, 5].map((n) => {
    const layer = document.createElement("div");
    layer.className = `atmo atmo--${n}`;
    layer.dataset.era = n;
    layer.innerHTML = `<div class="atmo__bg"></div><div class="atmo__fx"></div><div class="atmo__floaters">${
      FLOATERS[n].map((name, i) => `<span class="floater" style="--i:${i}">${icon(name)}</span>`).join("")}</div>`;
    root.append(layer);
    return layer;
  });
  // Dawn: only shown at the very end, when Minerve remembers.
  const dawn = document.createElement("div");
  dawn.className = "atmo atmo--6";
  dawn.dataset.era = 6;
  dawn.innerHTML = `<div class="atmo__bg"></div><div class="atmo__sun"></div><div class="atmo__fx"></div>`;
  root.append(dawn);
  // Film grain and vignette over every era.
  const grain = document.createElement("div");
  grain.className = "atmo__grain";
  root.append(grain);
  const canvas = document.createElement("canvas");
  canvas.className = "atmo__particles";
  canvas.setAttribute("aria-hidden", "true");
  root.append(canvas);

  // Place and set each floater adrift.
  layers.forEach((layer) => {
    layer.querySelectorAll(".floater").forEach((f, i) => {
      const side = i % 2 ? 1 : 0;
      gsap.set(f, { left: `${side ? 62 + Math.random() * 30 : 3 + Math.random() * 28}%`, top: `${8 + Math.random() * 74}%`, scale: 0.6 + Math.random() * 0.9, rotation: gsap.utils.random(-25, 25) });
      if (reduce) return;
      gsap.to(f, { y: `+=${gsap.utils.random(-60, 60)}`, x: `+=${gsap.utils.random(-40, 40)}`, rotation: `+=${gsap.utils.random(-40, 40)}`, duration: gsap.utils.random(5, 10), repeat: -1, yoyo: true, ease: "sine.inOut" });
    });
  });

  const particles = createParticles(canvas);
  return { layers, particles };
}

// One canvas whose behaviour changes with the era.
function createParticles(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, era = 1, items = [];
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const spawn = () => {
    const base = { x: Math.random() * w, y: Math.random() * h, life: Math.random() };
    switch (era) {
      case 1: return { ...base, r: 0.6 + Math.random() * 1.6, vx: (Math.random() - 0.5) * 0.15, vy: -0.05 - Math.random() * 0.15 };
      case 2: return { ...base, r: 2 + Math.random() * 4, vx: (Math.random() - 0.5) * 0.3, vy: -0.3 - Math.random() * 0.5, hue: [200, 340, 45][Math.floor(Math.random() * 3)] };
      case 3: return { ...base, r: 2 + Math.random() * 3, vx: 0, vy: 0.4 + Math.random() * 0.9, spin: Math.random() * 6 };
      case 4: return { ...base, r: 3 + Math.random() * 3, vx: (Math.random() - 0.5) * 0.4, vy: 0.6 + Math.random() * 1.2, hue: [350, 45, 160][Math.floor(Math.random() * 3)], spin: Math.random() * 6 };
      default: return { ...base, r: 0.8, vx: -0.6, vy: 6 + Math.random() * 6, len: 8 + Math.random() * 16 };
    }
  };
  const fill = () => { items = Array.from({ length: [70, 40, 45, 40, 120][era - 1] }, spawn); };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of items) {
      p.x += p.vx; p.y += p.vy; p.spin = (p.spin || 0) + 0.03;
      if (p.y < -20 || p.y > h + 20 || p.x < -20 || p.x > w + 20) Object.assign(p, spawn(), { y: p.vy > 0 ? -10 : h + 10 });
      ctx.beginPath();
      if (era === 1) { ctx.fillStyle = "rgba(255,226,170,.55)"; ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      else if (era === 2) { ctx.fillStyle = `hsla(${p.hue},90%,65%,.35)`; ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      else if (era === 3) { ctx.fillStyle = "rgba(255,206,84,.75)"; ctx.ellipse(p.x, p.y, p.r * Math.abs(Math.cos(p.spin)) + 0.4, p.r, 0, 0, 7); ctx.fill(); }
      else if (era === 4) { ctx.strokeStyle = `hsla(${p.hue},90%,60%,.8)`; ctx.lineWidth = 2; ctx.ellipse(p.x, p.y, p.r * Math.abs(Math.cos(p.spin)) + 0.5, p.r, 0, 0, 7); ctx.stroke(); }
      else { ctx.strokeStyle = "rgba(120,230,255,.35)"; ctx.lineWidth = 1; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 3, p.y - p.len); ctx.stroke(); }
    }
  };
  resize(); fill();
  addEventListener("resize", resize);
  if (!reduce) gsap.ticker.add(draw);
  return { setEra(n) { if (n !== era) { era = n; fill(); if (reduce) draw(); } } };
}
