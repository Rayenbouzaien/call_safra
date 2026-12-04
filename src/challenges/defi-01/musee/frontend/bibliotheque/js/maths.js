// Le cahier de calculs: every number of the verdict, recomputed and shown step by step,
// plus the laboratory where the jury can change the inputs and watch the result move.
// The browser recomputes AHP, Beta laws and the Monte Carlo itself (same model as backend/analyse/fusion.py).
import { h, fmt } from "./util.js";

// ---------------------------------------------------------------- model constants (mirror fusion.py)
export const CRITERIA = [
  ["C1", "Vérifications publiées"], ["C2", "Sources"], ["C3", "Logique"],
  ["C4", "Chiffres"], ["C5", "Ton / rhétorique"], ["C6", "Perroquet (IA)"],
];
// Saaty judgements, upper triangle: how much more important row i is than column j.
export const SAATY = {
  "0,1": 3, "0,2": 3, "0,3": 5, "0,4": 5, "0,5": 5,
  "1,2": 1, "1,3": 3, "1,4": 2, "1,5": 3,
  "2,3": 2, "2,4": 2, "2,5": 3,
  "3,4": 1, "3,5": 2,
  "4,5": 2,
};
const RI = { 3: 0.58, 4: 0.9, 5: 1.12, 6: 1.24, 7: 1.32 };
const CONCENTRATION = 200;
const SCALE = [9, 8, 7, 6, 5, 4, 3, 2].map((x) => 1 / x).concat([1, 2, 3, 4, 5, 6, 7, 8, 9]);
const COLORS = ["#1f6f3c", "#1d4ed8", "#5b2a96", "#9a5b0c", "#a32121", "#0e7490"];

// ---------------------------------------------------------------- numerics
export function matrixFrom(judgements) {
  const n = CRITERIA.length;
  const M = Array.from({ length: n }, () => new Array(n).fill(1));
  for (const [key, v] of Object.entries(judgements)) {
    const [i, j] = key.split(",").map(Number);
    M[i][j] = v;
    M[j][i] = 1 / v;
  }
  return M;
}

// Principal eigenvector by power iteration, then Saaty's consistency ratio.
export function ahp(M) {
  const n = M.length;
  let w = new Array(n).fill(1 / n);
  for (let it = 0; it < 200; it++) {
    const next = M.map((row) => row.reduce((s, x, j) => s + x * w[j], 0));
    const sum = next.reduce((a, b) => a + b, 0);
    w = next.map((x) => x / sum);
  }
  const Mw = M.map((row) => row.reduce((s, x, j) => s + x * w[j], 0));
  const lmax = Mw.reduce((s, x, i) => s + x / w[i], 0) / n;
  const CI = (lmax - n) / (n - 1);
  return { w, lmax, CI, CR: CI / RI[n] };
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(r) {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

// Marsaglia–Tsang gamma sampler.
function gamma(k, r) {
  if (k < 1) return gamma(k + 1, r) * Math.pow(r() || 1e-12, 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x, v;
    do { x = normal(r); v = 1 + c * x; } while (v <= 0);
    v = v * v * v;
    const u = r();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
const betaDraw = (a, b, r) => { const x = gamma(a, r); return x / (x + gamma(b, r)); };
function dirichletDraw(alpha, r) {
  const g = alpha.map((a) => gamma(a, r));
  const s = g.reduce((x, y) => x + y, 0);
  return g.map((x) => x / s);
}

function lgamma(z) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const ci of c) ser += ci / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}
export function betaPdf(x, a, b) {
  if (x <= 0 || x >= 1) return 0;
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lgamma(a + b) - lgamma(a) - lgamma(b));
}
// Quantiles of Beta(a, b) by integrating the density on a fine grid.
export function betaQuantiles(a, b, ps) {
  const N = 2000, cdf = [0];
  let acc = 0;
  for (let i = 1; i <= N; i++) {
    const x0 = (i - 1) / N, x1 = i / N;
    acc += ((betaPdf(x0 || 1e-9, a, b) + betaPdf(Math.min(x1, 1 - 1e-9), a, b)) / 2) / N;
    cdf.push(acc);
  }
  return ps.map((p) => { const t = p * acc; const i = cdf.findIndex((c) => c >= t); return Math.max(0, i) / N; });
}
const pctile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];

// Same deliberation as the server: s_i ~ Beta(k+1, n-k+1), w ~ Dirichlet(200·w̃), IF = 100·Σ w_i s_i.
export function simulate(evidence, baseWeights, { draws = 6000, seed = 2006 } = {}) {
  const present = evidence.filter((e) => e.n > 0);
  if (!present.length) return null;
  const raw = present.map((e) => baseWeights[e.id]);
  const total = raw.reduce((a, b) => a + b, 0);
  const wEff = raw.map((x) => x / total);
  const r = rng(seed);
  const out = new Float64Array(draws);
  for (let t = 0; t < draws; t++) {
    const w = dirichletDraw(wEff.map((x) => x * CONCENTRATION), r);
    let s = 0;
    for (let i = 0; i < present.length; i++) s += w[i] * betaDraw(present[i].k + 1, present[i].n - present[i].k + 1, r);
    out[t] = 100 * s;
  }
  const sorted = Array.from(out).sort((a, b) => a - b);
  const lo = pctile(sorted, 0.05), med = pctile(sorted, 0.5), hi = pctile(sorted, 0.95);
  const point = 100 * present.reduce((s, e, i) => s + wEff[i] * (e.k + 1) / (e.n + 2), 0);
  return { lo, med, hi, point, wEff, present, verdict: lo >= 60 ? "fiable" : hi <= 40 ? "intox" : "doute", sorted };
}

// ---------------------------------------------------------------- propositional logic (mirror logic.py)
export function parseFormula(src) {
  const toks = [];
  for (let i = 0; i < src.length;) {
    const c = src[i];
    if (/\s/.test(c)) i++;
    else if (src.startsWith("->", i)) { toks.push("->"); i += 2; }
    else if ("!&|()".includes(c) || /[a-j]/.test(c)) { toks.push(c); i++; }
    else throw new Error(`caractère inattendu « ${c} »`);
  }
  let pos = 0;
  const peek = () => toks[pos];
  const eat = (t) => { if (t && toks[pos] !== t) throw new Error(`« ${t} » attendu`); return toks[pos++]; };
  const imp = () => { const l = dis(); if (peek() === "->") { eat("->"); return ["->", l, imp()]; } return l; };
  const dis = () => { let n = con(); while (peek() === "|") { eat("|"); n = ["|", n, con()]; } return n; };
  const con = () => { let n = neg(); while (peek() === "&") { eat("&"); n = ["&", n, neg()]; } return n; };
  const neg = () => {
    if (peek() === "!") { eat("!"); return ["!", neg()]; }
    if (peek() === "(") { eat("("); const n = imp(); eat(")"); return n; }
    const t = eat();
    if (!t || !/^[a-j]$/.test(t)) throw new Error("proposition attendue");
    return t;
  };
  const tree = imp();
  if (pos !== toks.length) throw new Error("symbole en trop");
  return tree;
}
const atomsOf = (t, s = new Set()) => { if (typeof t === "string") s.add(t); else t.slice(1).forEach((c) => atomsOf(c, s)); return s; };
function evalF(t, v) {
  if (typeof t === "string") return v[t];
  const [op, a, b] = t;
  if (op === "!") return !evalF(a, v);
  if (op === "&") return evalF(a, v) && evalF(b, v);
  if (op === "|") return evalF(a, v) || evalF(b, v);
  return !evalF(a, v) || evalF(b, v);
}
export function truthTable(formulas) {
  const trees = formulas.map(parseFormula);
  const atoms = [...trees.reduce((s, t) => atomsOf(t, s), new Set())].sort();
  const rows = [];
  for (let m = 0; m < 2 ** atoms.length; m++) {
    const v = Object.fromEntries(atoms.map((a, i) => [a, Boolean((m >> (atoms.length - 1 - i)) & 1)]));
    const vals = trees.map((t) => evalF(t, v));
    rows.push({ v, vals, all: vals.every(Boolean) });
  }
  return { atoms, rows, satisfiable: rows.some((r) => r.all) };
}

// ---------------------------------------------------------------- small rendering helpers
const f2 = (x) => fmt(x, 2), f3 = (x) => fmt(x, 3), f1 = (x) => fmt(x, 1);
const formula = (...c) => h("div", { class: "formula" }, ...c);
function frac(x) {
  if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
  const d = Math.round(1 / x);
  return Math.abs(1 / d - x) < 1e-9 ? `1/${d}` : f2(x);
}
function section(title, open, ...children) {
  const d = h("details", { class: "calc", open: open || null }, h("summary", {}, title), ...children);
  return d;
}

function svgEl(tag, attrs, ...kids) { return h(tag, attrs, ...kids); }

function betaChart(items, height = 170) {
  const W = 560, H = height, pad = 28;
  let ymax = 0;
  const curves = items.map((it) => {
    const pts = [];
    for (let i = 1; i < 200; i++) { const x = i / 200, y = betaPdf(x, it.a, it.b); pts.push([x, y]); ymax = Math.max(ymax, y); }
    return { ...it, pts };
  });
  ymax = Math.min(ymax, 12) || 1;
  const X = (x) => pad + x * (W - 2 * pad), Y = (y) => H - pad - (Math.min(y, ymax) / ymax) * (H - 2 * pad);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": "Densités des lois Beta" },
    svgEl("line", { x1: pad, y1: H - pad, x2: W - pad, y2: H - pad, stroke: "#8a7355" }),
    ...[0, 0.25, 0.5, 0.75, 1].map((t) => svgEl("g", {},
      svgEl("line", { x1: X(t), y1: H - pad, x2: X(t), y2: H - pad + 4, stroke: "#8a7355" }),
      h("text", { x: X(t), y: H - 8, "text-anchor": "middle", "font-size": 11, fill: "#5e4c38" }, fmt(t, 2)))),
    ...curves.map((c) => svgEl("path", {
      d: c.pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(""),
      fill: "none", stroke: c.color, "stroke-width": 2.2,
    })),
    ...curves.map((c) => svgEl("line", { x1: X(c.a / (c.a + c.b)), y1: pad - 6, x2: X(c.a / (c.a + c.b)), y2: H - pad, stroke: c.color, "stroke-dasharray": "3 3", "stroke-width": 1 })));
  const legend = h("div", { class: "legend" }, items.map((it) => h("span", {}, h("i", { style: `background:${it.color}` }), it.label)));
  return h("div", {}, svg, legend);
}

function histogram(sorted, marks) {
  const W = 560, H = 150, pad = 26, bins = new Array(50).fill(0);
  for (const x of sorted) bins[Math.min(49, Math.max(0, Math.floor(x / 2)))] += 1;
  const peak = Math.max(...bins, 1);
  const X = (v) => pad + (v / 100) * (W - 2 * pad);
  const bw = (W - 2 * pad) / 50;
  return svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": "Histogramme des scénarios" },
    svgEl("rect", { x: X(0), y: pad - 8, width: X(40) - X(0), height: H - 2 * pad + 8, fill: "#f3c9c9", opacity: 0.45 }),
    svgEl("rect", { x: X(40), y: pad - 8, width: X(60) - X(40), height: H - 2 * pad + 8, fill: "#f6dfaa", opacity: 0.45 }),
    svgEl("rect", { x: X(60), y: pad - 8, width: X(100) - X(60), height: H - 2 * pad + 8, fill: "#c9e8d2", opacity: 0.45 }),
    ...bins.map((c, i) => svgEl("rect", { x: pad + i * bw + 0.5, y: H - pad - (c / peak) * (H - 2 * pad - 8), width: bw - 1, height: (c / peak) * (H - 2 * pad - 8), fill: "#5e4c38" })),
    ...marks.map(([v, label, color]) => svgEl("g", {},
      svgEl("line", { x1: X(v), y1: pad - 10, x2: X(v), y2: H - pad, stroke: color, "stroke-width": 2 }),
      h("text", { x: X(v), y: pad - 13, "text-anchor": "middle", "font-size": 11, fill: color, "font-weight": 700 }, label))),
    ...[0, 20, 40, 60, 80, 100].map((t) => h("text", { x: X(t), y: H - 8, "text-anchor": "middle", "font-size": 11, fill: "#5e4c38" }, String(t))));
}

function weightsTable(names, w, extra) {
  return h("table", { class: "num" },
    h("thead", {}, h("tr", {}, h("th", {}, "Critère"), h("th", {}, "Poids wᵢ"), extra ? h("th", {}, extra.title) : null)),
    h("tbody", {}, names.map((n, i) => h("tr", {}, h("td", {}, n), h("td", {}, f3(w[i])), extra ? h("td", {}, extra.cell(i)) : null))));
}

// Editable Saaty matrix; calls onChange({M, res}) on every edit.
function saatyEditor(judgements, onChange) {
  const n = CRITERIA.length;
  const table = h("table", { class: "num matrix" });
  const render = () => {
    const M = matrixFrom(judgements);
    const head = h("tr", {}, h("th", {}, ""), CRITERIA.map(([id]) => h("th", {}, id)));
    const rows = CRITERIA.map(([id, name], i) => h("tr", {}, h("th", { title: name }, id), CRITERIA.map((_, j) => {
      if (i === j) return h("td", { class: "diag" }, "1");
      if (j < i) return h("td", { class: "recip" }, frac(M[i][j]));
      const sel = h("select", { "aria-label": `Importance de ${CRITERIA[i][1]} par rapport à ${CRITERIA[j][1]}` },
        SCALE.map((v) => h("option", { value: v, selected: Math.abs(v - M[i][j]) < 1e-9 || null }, frac(v))));
      sel.addEventListener("change", () => { judgements[`${i},${j}`] = Number(sel.value); render(); });
      return h("td", {}, sel);
    })));
    table.replaceChildren(h("thead", {}, head), h("tbody", {}, rows));
    onChange({ M, res: ahp(M) });
  };
  render();
  return table;
}

function ahpReport(res, el) {
  const ok = res.CR < 0.1;
  el.replaceChildren(
    weightsTable(CRITERIA.map((c) => `${c[0]} · ${c[1]}`), res.w, {
      title: "Barre", cell: (i) => h("div", { class: "wbar" }, h("span", { style: `width:${(100 * res.w[i] / Math.max(...res.w)).toFixed(0)}%` })),
    }),
    formula(`λmax = ${f3(res.lmax)}   ·   CI = (λmax − n)/(n − 1) = ${fmt(res.CI, 4)}   ·   CR = CI / RI(6 = 1,24) = ${fmt(res.CR, 4)}`),
    h("p", { class: ok ? "ok-line" : "ko-line" }, ok ? "CR < 0,10 : les jugements sont cohérents." : "CR ≥ 0,10 : jugements incohérents, Saaty recommande de les revoir."));
}

// ---------------------------------------------------------------- the notebook attached to a verdict
export function mathsPanel(data) {
  const regs = data.registres;
  const present = regs.filter((r) => !r.absent);
  const absent = regs.filter((r) => r.absent);

  // 1. Beta laws
  const betaRows = present.map((r, i) => {
    const a = r.k + 1, b = r.n - r.k + 1;
    const [q5, q95] = betaQuantiles(a, b, [0.05, 0.95]);
    return { r, a, b, mean: a / (a + b), q5, q95, color: COLORS[CRITERIA.findIndex((c) => c[0] === r.id)] };
  });
  const s1 = section("① Crédibilité de chaque registre : loi Beta", true,
    h("p", {}, "Un registre fait n contrôles, k sont favorables. Sans a priori (loi uniforme), la crédibilité suit une loi Beta : plus n est grand, plus la courbe est étroite."),
    formula("sᵢ ~ Beta(kᵢ + 1, nᵢ − kᵢ + 1)    E[sᵢ] = (kᵢ + 1)/(nᵢ + 2)  (règle de succession de Laplace)"),
    h("table", { class: "num" },
      h("thead", {}, h("tr", {}, ["Registre", "k", "n", "α = k+1", "β = n−k+1", "E[s]", "IC 90 %"].map((t) => h("th", {}, t)))),
      h("tbody", {}, betaRows.map((x) => h("tr", {},
        h("td", {}, h("i", { class: "dot", style: `background:${x.color}` }), x.r.nom), h("td", {}, f1(x.r.k)), h("td", {}, f1(x.r.n)),
        h("td", {}, f1(x.a)), h("td", {}, f1(x.b)), h("td", {}, f3(x.mean)), h("td", {}, `[${f2(x.q5)} ; ${f2(x.q95)}]`))))),
    betaChart(betaRows.map((x) => ({ a: x.a, b: x.b, color: x.color, label: `${x.r.id} Beta(${f1(x.a)}, ${f1(x.b)})` }))));

  // 2. AHP weights and redistribution
  const ahpBox = h("div");
  const base = ahp(matrixFrom(SAATY));
  ahpReport(base, ahpBox);
  const sumPresent = present.reduce((s, r) => s + r.poids, 0);
  const s2 = section("② Poids des registres : méthode AHP (décision multicritère)", false,
    h("p", {}, "Notre équipe a comparé les registres deux à deux sur l'échelle de Saaty (1 = aussi important, 9 = extrêmement plus important). Les poids sont le vecteur propre principal de la matrice, calculé ici par la méthode de la puissance."),
    formula("A·w = λmax·w    avec  aᵢⱼ = importance de i face à j,  aⱼᵢ = 1/aᵢⱼ"),
    h("table", { class: "num matrix" },
      h("thead", {}, h("tr", {}, h("th", {}, ""), CRITERIA.map(([id]) => h("th", {}, id)))),
      h("tbody", {}, matrixFrom(SAATY).map((row, i) => h("tr", {}, h("th", {}, CRITERIA[i][0]), row.map((x) => h("td", {}, frac(x))))))),
    ahpBox,
    absent.length ? h("div", {},
      h("p", {}, `Registres absents : ${absent.map((r) => r.id).join(", ")}. Leur poids est redistribué au prorata :`),
      formula(`w̃ᵢ = wᵢ / Σ(présents) wⱼ = wᵢ / ${f3(sumPresent)}`),
      weightsTable(present.map((r) => `${r.id} · ${r.nom}`), present.map((r) => r.poids_effectif))) : h("p", { class: "muted" }, "Aucun registre absent : w̃ = w."));

  // 3. Monte Carlo
  const local = simulate(present.map((r) => ({ id: r.id, k: r.k, n: r.n })), Object.fromEntries(present.map((r) => [r.id, r.poids])), { draws: 20000 });
  const point = present.reduce((s, r) => s + r.contribution, 0);
  const s3 = section("③ Délibération : 20 000 scénarios de Monte-Carlo", true,
    h("p", {}, "Le jury ne fait pas confiance à un seul chiffre. Il tire au hasard la crédibilité de chaque registre (selon sa loi Beta) et les poids (selon une loi de Dirichlet centrée sur les poids AHP, pour représenter notre incertitude sur ces poids)."),
    formula("Pour t = 1…20 000 :  sᵢ⁽ᵗ⁾ ~ Beta(αᵢ, βᵢ),  w⁽ᵗ⁾ ~ Dirichlet(200·w̃),  IF⁽ᵗ⁾ = 100 · Σᵢ wᵢ⁽ᵗ⁾ · sᵢ⁽ᵗ⁾"),
    h("table", { class: "num" },
      h("thead", {}, h("tr", {}, ["Registre", "w̃ᵢ", "E[sᵢ]", "100 · w̃ᵢ · E[sᵢ]"].map((t) => h("th", {}, t)))),
      h("tbody", {}, present.map((r) => h("tr", {}, h("td", {}, r.nom), h("td", {}, f3(r.poids_effectif)), h("td", {}, f3(r.score)), h("td", {}, f1(r.contribution)))),
        h("tr", { class: "total" }, h("td", {}, "Estimation ponctuelle IF* = Σ"), h("td", {}, "1"), h("td", {}, ""), h("td", {}, f1(point))))),
    local ? histogram(local.sorted, [[data.lo, `P5 = ${f1(data.lo)}`, "#a32121"], [data.index, `médiane ${f1(data.index)}`, "#2a1f14"], [data.hi, `P95 = ${f1(data.hi)}`, "#1f6f3c"]]) : null,
    formula(`Indice = médiane = ${f1(data.index)}    Intervalle à 90 % = [P5 ; P95] = [${f1(data.lo)} ; ${f1(data.hi)}]`),
    h("p", { class: "muted" }, local ? `Recalcul indépendant dans ton navigateur (20 000 tirages, autre graine) : médiane ${f1(local.med)}, [${f1(local.lo)} ; ${f1(local.hi)}].` : ""));

  // 4. Decision rule
  const rule = data.lo >= 60 ? "P5 ≥ 60 → Les Rayons du Savoir (fiable)" : data.hi <= 40 ? "P95 ≤ 40 → L'Enfer (intox)" : "ni P5 ≥ 60, ni P95 ≤ 40 → La Réserve (doute raisonnable)";
  const s4 = section("④ Règle de décision", true,
    h("p", {}, "On ne déclare un texte fiable que si même un scénario défavorable (5ᵉ centile) reste au-dessus de 60 ; intox que si même un scénario favorable (95ᵉ centile) reste sous 40."),
    formula(`P5 = ${f1(data.lo)} ${data.lo >= 60 ? "≥" : "<"} 60    ·    P95 = ${f1(data.hi)} ${data.hi <= 40 ? "≤" : ">"} 40    ⇒    ${rule}`));

  // 5. The parrot: logistic regression
  const p = data.perroquet || {};
  const votes = p.votes || {};
  const nVotes = Object.values(votes).reduce((a, b) => a + b, 0);
  const c6 = regs.find((r) => r.id === "C6");
  const s5 = section("⑤ Le Perroquet : classification par apprentissage automatique", false,
    h("p", {}, "Le texte est transformé en vecteur TF-IDF x (poids de chaque mot), puis une régression logistique entraînée sur le corpus FrenchFakeNewsDetector donne une probabilité :"),
    formula("P(faux | x) = σ(b + Σⱼ βⱼ·xⱼ)   avec  σ(z) = 1 / (1 + e⁻ᶻ)"),
    p.p_faux_classifieur != null ? formula(`P(faux) = ${f3(p.p_faux_classifieur)}  ⇒  vote du classifieur = 1 − P(faux) = ${f3(1 - p.p_faux_classifieur)}`) : null,
    p.mots ? h("p", {}, `Mots qui poussent vers « faux » (βⱼ·xⱼ > 0) : ${p.mots.vers_faux?.join(", ") || "aucun"}. Vers « vrai » : ${p.mots.vers_vrai?.join(", ") || "aucun"}.`) : null,
    nVotes ? formula(`Votes du grand modèle de langage : ${votes.fiable || 0} × 1 + ${votes.douteux || 0} × 0,5 + ${votes.faux || 0} × 0 ;  C6 : k = ${f2(c6.k)}, n = ${f1(c6.n)}`)
      : h("p", { class: "muted" }, `Sans clé d'IA, seul le classifieur vote : k = ${c6 ? f3(c6.k) : "–"}, n = ${c6 ? f1(c6.n) : "–"}.`),
    h("p", { class: "muted" }, "Précision mesurée sur le jeu de test : 93,4 %. Mais il juge le style, pas les faits : son poids AHP n'est que de 5,6 %."));

  // 6. Logic
  const lg = data.logique || {};
  let logicBody;
  if (lg.teste && lg.formules?.length) {
    try {
      const tt = truthTable(lg.formules);
      logicBody = [
        h("p", {}, "Propositions extraites du texte :"),
        h("ul", {}, Object.entries(lg.atomes || {}).map(([k, v]) => h("li", {}, h("b", {}, k), ` : ${v}`))),
        logicTable(lg.formules, tt),
        formula(tt.satisfiable ? "∃ une valuation qui rend toutes les formules vraies ⇒ texte cohérent" : `Aucune des ${tt.rows.length} valuations ne satisfait tout ⇒ contradiction : ${lg.contradiction.join(" ; ")}`),
      ];
    } catch (_) { logicBody = [h("p", {}, "Formules non lisibles.")]; }
  } else {
    logicBody = [h("p", { class: "muted" }, "Le greffier (IA) n'a pas fourni de formules pour ce texte : le registre de logique s'est retiré. Essaie la table de vérité dans le laboratoire.")];
  }
  const s6 = section("⑥ Logique propositionnelle : table de vérité", false,
    h("p", {}, "Les affirmations deviennent des propositions (a, b, c…) reliées par ¬ (!), ∧ (&), ∨ (|), ⇒ (->). On teste les 2ⁿ valuations : si aucune ne rend toutes les formules vraies, le texte se contredit."),
    ...logicBody);

  return h("div", { class: "card cahier" },
    h("h3", {}, "Le cahier de calculs"),
    h("p", { class: "muted" }, "Chaque nombre du verdict, avec sa formule et les valeurs de ce texte."),
    s1, s2, s3, s4, s5, s6);
}

function logicTable(formulas, tt) {
  const shown = tt.rows.slice(0, 32);
  return h("div", { class: "tt-wrap" }, h("table", { class: "num tt" },
    h("thead", {}, h("tr", {}, tt.atoms.map((a) => h("th", {}, a)), formulas.map((f) => h("th", {}, f)), h("th", {}, "Toutes vraies ?"))),
    h("tbody", {}, shown.map((r) => h("tr", { class: r.all ? "sat" : null },
      tt.atoms.map((a) => h("td", {}, r.v[a] ? "V" : "F")), r.vals.map((x) => h("td", {}, x ? "V" : "F")), h("td", {}, r.all ? "✓" : ""))))),
    tt.rows.length > 32 ? h("p", { class: "muted" }, `${tt.rows.length} lignes au total, 32 affichées.`) : null);
}

// ---------------------------------------------------------------- the laboratory (no text needed)
export function labPanel(lastData) {
  // Beta explorer
  const kIn = h("input", { type: "range", min: "0", max: "20", value: "3", id: "lab-k" });
  const nIn = h("input", { type: "range", min: "0", max: "20", value: "5", id: "lab-n" });
  const betaOut = h("div");
  const drawBeta = () => {
    let n = Number(nIn.value), k = Number(kIn.value);
    if (k > n) { k = n; kIn.value = String(n); }
    const a = k + 1, b = n - k + 1, [q5, q95] = betaQuantiles(a, b, [0.05, 0.95]);
    betaOut.replaceChildren(
      formula(`k = ${k}, n = ${n}  ⇒  s ~ Beta(${a}, ${b})   E[s] = ${a}/${a + b} = ${f3(a / (a + b))}   IC 90 % = [${f2(q5)} ; ${f2(q95)}]`),
      betaChart([{ a, b, color: "#1d4ed8", label: `Beta(${a}, ${b})` }, { a: 1, b: 1, color: "#b9a98a", label: "Sans contrôle : Beta(1, 1)" }], 150));
  };
  kIn.addEventListener("input", drawBeta);
  nIn.addEventListener("input", drawBeta);
  drawBeta();

  // AHP sensitivity
  const judgements = { ...SAATY };
  const ahpOut = h("div"), simOut = h("div");
  let current = ahp(matrixFrom(SAATY));
  const runSim = () => {
    if (!lastData) { simOut.replaceChildren(h("p", { class: "muted" }, "Vérifie d'abord un texte à la loupe : tu pourras voir ici comment son verdict change avec tes poids.")); return; }
    const weights = Object.fromEntries(CRITERIA.map(([id], i) => [id, current.w[i]]));
    const ev = lastData.registres.filter((r) => !r.absent).map((r) => ({ id: r.id, k: r.k, n: r.n }));
    const sim = simulate(ev, weights, { draws: 8000 });
    const label = { fiable: "Les Rayons du Savoir", doute: "La Réserve", intox: "L'Enfer" };
    simOut.replaceChildren(
      h("p", {}, h("b", {}, "Dernier texte vérifié avec tes poids : ")),
      formula(`médiane ${f1(sim.med)}   [P5 ; P95] = [${f1(sim.lo)} ; ${f1(sim.hi)}]   ⇒   ${label[sim.verdict]}`),
      h("p", { class: "muted" }, `Avec les poids de l'équipe : ${f1(lastData.index)} [${f1(lastData.lo)} ; ${f1(lastData.hi)}] ⇒ ${lastData.shelf}.`),
      histogram(sim.sorted, [[sim.lo, "P5", "#a32121"], [sim.med, "médiane", "#2a1f14"], [sim.hi, "P95", "#1f6f3c"]]));
  };
  const editor = saatyEditor(judgements, ({ res }) => { current = res; ahpReport(res, ahpOut); runSim(); });
  const reset = h("button", { type: "button", class: "btn secondary" }, "Revenir aux jugements de l'équipe");

  // Truth table
  const ttIn = h("input", { type: "text", value: "a -> b, a, !b", id: "lab-tt", "aria-label": "Formules séparées par des virgules" });
  const ttOut = h("div");
  const drawTT = () => {
    try {
      const fs = ttIn.value.split(",").map((s) => s.trim()).filter(Boolean);
      const tt = truthTable(fs);
      if (tt.atoms.length > 6) throw new Error("6 propositions au maximum ici");
      ttOut.replaceChildren(logicTable(fs, tt), formula(tt.satisfiable ? "Satisfiable : ces phrases peuvent être vraies ensemble." : "Insatisfiable : ces phrases se contredisent."));
    } catch (e) { ttOut.replaceChildren(h("p", { class: "ko-line" }, `Formule invalide : ${e.message}`)); }
  };
  ttIn.addEventListener("input", drawTT);
  drawTT();

  const root = h("div", { class: "card cahier lab" },
    h("h3", {}, "Le laboratoire des maths"),
    h("p", { class: "muted" }, "Change les entrées, les calculs se refont dans ton navigateur."),
    section("① Loi Beta : la crédibilité d'un registre", true,
      h("div", { class: "lab-row" }, h("label", { for: "lab-n" }, "n contrôles"), nIn, h("label", { for: "lab-k" }, "k favorables"), kIn), betaOut),
    section("② AHP : modifie les jugements de Saaty (analyse de sensibilité)", true,
      h("p", {}, "Chaque case dit combien le critère de la ligne est plus important que celui de la colonne. Le triangle bas se remplit tout seul (réciproques)."),
      h("div", { class: "tt-wrap" }, editor), ahpOut, simOut, h("div", { class: "row" }, reset)),
    section("③ Table de vérité", true,
      h("p", {}, "Écris des formules séparées par des virgules. Propositions a à j ; opérateurs ! (non), & (et), | (ou), -> (implique)."),
      ttIn, ttOut),
    section("④ Score de Brier (le tiroir)", false,
      formula("B = (1/N) · Σₜ (pₜ − yₜ)²    pₜ = ta confiance que la phrase t est vraie, yₜ ∈ {0, 1}"),
      h("p", {}, "Toujours répondre 50 % donne B = 0,25. Être sûr de soi et se tromper coûte cher : p = 1 pour une phrase fausse ajoute 1 à la somme.")));
  reset.addEventListener("click", () => root.replaceWith(labPanel(lastData)));
  return root;
}
