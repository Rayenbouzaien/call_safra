// One museum system. Five eras share the same structure and change only tint,
// headline voice and corner radius: the archive slowly loses its warmth and its
// serif, then its corners. Surfaces stay neutral; the accent is the only colour.
const sans = "'Instrument Sans',system-ui,sans-serif";
const serif = "'Newsreader',Georgia,serif";
const mono = "'IBM Plex Mono',ui-monospace,Consolas,monospace";

function era(id, range, label, t) {
  return {
    id, range, label,
    vars: {
      "--bg": t.bg, "--panel": t.panel, "--raised": t.raised,
      "--fg": t.fg, "--muted": t.muted, "--faint": t.faint,
      "--accent": t.accent, "--accent-ink": t.ink, "--accent2": t.muted,
      "--line": `rgba(${t.rgb},.1)`, "--radius": t.radius, "--border-w": "1px",
      "--font-display": t.display, "--display-weight": t.weight, "--font-body": sans,
      "--body-size": "1rem", "--glow": "none",
      "--btn-shadow": "inset 0 1px 0 rgba(255,255,255,.12)",
      "--bg-image": "none", "--owl-glow": "0px", "--owl-eye": t.accent,
    },
  };
}

export const themes = [
  era(1, "2006–2010 · The archive", "The archive · first signals", {
    bg: "#161513", panel: "#1c1a18", raised: "#262421", fg: "#efe9de", muted: "#aaa398", faint: "#8a847a",
    accent: "#d9a441", ink: "#14110c", rgb: "239,233,222", radius: "4px", display: serif, weight: 400 }),
  era(2, "2011–2020 · The library", "The library · a connected world", {
    bg: "#181613", panel: "#1f1d1a", raised: "#292723", fg: "#efe9de", muted: "#aaa398", faint: "#8a847a",
    accent: "#a9b98f", ink: "#12140e", rgb: "239,233,222", radius: "6px", display: serif, weight: 400 }),
  era(3, "2021–2030 · The present", "The present · play to live", {
    bg: "#171413", panel: "#1f1a19", raised: "#2a2322", fg: "#f0e8e2", muted: "#b0a39b", faint: "#8f847d",
    accent: "#e0714a", ink: "#150e0b", rgb: "240,232,226", radius: "8px", display: serif, weight: 400 }),
  era(4, "2031–2040 · Systems", "Systems · control moves", {
    bg: "#0b0d14", panel: "#11141c", raised: "#1a1e28", fg: "#eef0f5", muted: "#a3a9b8", faint: "#7a8296",
    accent: "#5cc4b8", ink: "#08100f", rgb: "238,240,245", radius: "2px", display: sans, weight: 500 }),
  era(5, "2041–2046 · The city", "The city · memory after humanity", {
    bg: "#07080d", panel: "#0d0f16", raised: "#151822", fg: "#eef0f5", muted: "#a3a9b8", faint: "#7a8296",
    accent: "#ef6a5a", ink: "#14090a", rgb: "238,240,245", radius: "0px", display: mono, weight: 500 }),
];

export function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.era = theme.id;
  Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  const owl = document.querySelector("#owl-panel img.owl");
  if (owl) {
    const art = theme.id <= 2 ? "owl-library.png" : theme.id === 3 ? "owl-archive.png" : "owl-cyber.png";
    owl.src = `/assets/mascots/${art}`;
    owl.alt = `${theme.label} — OWL, the archive guide`;
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.vars["--bg"]);
}
