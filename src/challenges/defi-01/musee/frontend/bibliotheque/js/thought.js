// « Le fil de la pensée » : Minerve thinks out loud. The room dims, her reasoning appears
// around her as golden ink — the text she reads on the left, the formulas she writes on the right —
// and every number she says is the real number of this text.
import { h, fmt, wait, reducedMotion } from "./util.js";
import { ahp, matrixFrom, SAATY, CRITERIA, betaPdf, betaQuantiles, simulate } from "./maths.js";

const COLORS = { C1: "#7fd89a", C2: "#8fb4ff", C3: "#c9a2ff", C4: "#ffc27a", C5: "#ff8f8f", C6: "#6fe0f0" };
const SHORT = Object.fromEntries(CRITERIA);
const f1 = (x) => fmt(x, 1), f2 = (x) => fmt(x, 2), f3 = (x) => fmt(x, 3);
const nb = (x) => (Number.isInteger(x) ? fmt(x, 0) : fmt(x, Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? 1 : 2));
const tex = (x, d = 2) => fmt(x, d).replace(",", "{,}");
const SHELF = { fiable: "Les Rayons du Savoir", doute: "La Réserve", intox: "L'Enfer" };
const STAMP = { fiable: "Fiable", doute: "Doute raisonnable", intox: "Intox" };

// Renders LaTeX with KaTeX when it is loaded, plain text otherwise.
function math(src, plain, display = true) {
  const el = h("div", { class: `ink math${display ? " display" : ""}` });
  if (window.katex) {
    try { window.katex.render(src, el, { throwOnError: false, displayMode: display }); return el; } catch (_) { /* fall through */ }
  }
  el.textContent = plain;
  return el;
}
const ink = (text, cls = "") => h("p", { class: `ink ${cls}` }, text);

function curve(a, b, color, { w = 260, hgt = 90, marks = true } = {}) {
  const pts = [];
  let ymax = 0;
  for (let i = 1; i < 120; i++) { const x = i / 120, y = betaPdf(x, a, b); pts.push([x, y]); ymax = Math.max(ymax, y); }
  ymax = Math.min(ymax, 14) || 1;
  const X = (x) => 6 + x * (w - 12), Y = (y) => hgt - 14 - (Math.min(y, ymax) / ymax) * (hgt - 22);
  const mean = a / (a + b);
  const [q5, q95] = betaQuantiles(a, b, [0.05, 0.95]);
  const area = `M${X(q5)},${hgt - 14}` + pts.filter(([x]) => x >= q5 && x <= q95).map(([x, y]) => `L${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join("") + `L${X(q95)},${hgt - 14}Z`;
  return h("svg", { viewBox: `0 0 ${w} ${hgt}`, class: "th-curve", "aria-hidden": "true" },
    h("line", { x1: 6, y1: hgt - 14, x2: w - 6, y2: hgt - 14, stroke: "rgba(255,240,200,.5)" }),
    ...[0, 0.5, 1].map((t) => h("text", { x: X(t), y: hgt - 2, "text-anchor": "middle", "font-size": 10, fill: "rgba(255,240,200,.7)" }, String(t).replace(".", ","))),
    marks ? h("path", { d: area, fill: color, "fill-opacity": 0.2, class: "fade-in" }) : null,
    h("path", { d: pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(""), fill: "none", stroke: color, "stroke-width": 2.4, class: "draw", pathLength: 1 }),
    marks ? h("line", { x1: X(mean), y1: 6, x2: X(mean), y2: hgt - 14, stroke: color, "stroke-dasharray": "3 3", class: "fade-in" }) : null);
}

function sigmoid(p, w = 300, hgt = 120) {
  const X = (z) => 10 + ((z + 6) / 12) * (w - 20), Y = (v) => hgt - 16 - v * (hgt - 28);
  const z = Math.log(p / (1 - p));
  const pts = [];
  for (let t = -6; t <= 6.001; t += 0.2) pts.push(`${pts.length ? "L" : "M"}${X(t).toFixed(1)},${Y(1 / (1 + Math.exp(-t))).toFixed(1)}`);
  return h("svg", { viewBox: `0 0 ${w} ${hgt}`, class: "th-curve", "aria-hidden": "true" },
    h("line", { x1: 10, y1: Y(0.5), x2: w - 10, y2: Y(0.5), stroke: "rgba(255,240,200,.25)", "stroke-dasharray": "4 4" }),
    h("path", { d: pts.join(""), fill: "none", stroke: "#6fe0f0", "stroke-width": 2.4, class: "draw", pathLength: 1 }),
    h("circle", { cx: X(Math.max(-6, Math.min(6, z))), cy: Y(p), r: 5, fill: "#ffd98a", class: "fade-in" }),
    h("text", { x: X(Math.max(-6, Math.min(6, z))), y: Y(p) - 9, "text-anchor": "middle", "font-size": 12, fill: "#ffd98a", class: "fade-in" }, `${Math.round(100 * p)} %`));
}

export function createThought({ stage, dialogue, sound }) {
  let root = null;

  function build(item) {
    clear();
    const read = h("div", { class: "th-text" });
    const regs = h("div", { class: "th-regs" });
    const left = h("section", { class: "th-left" }, h("p", { class: "th-kicker" }, "Ce que je lis"), h("h3", {}, item.title), read, regs);
    const board = h("div", { class: "th-board" });
    const right = h("section", { class: "th-right" }, h("p", { class: "th-kicker" }, "Ce que je calcule"), board);
    const thread = h("svg", { class: "th-thread", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" });
    const skip = h("button", { type: "button", class: "th-skip" }, "Passer le raisonnement ▸▸");
    skip.addEventListener("click", () => { dialogue.skipping = true; root.classList.add("instant"); dialogue.advance(); skip.remove(); });
    root = h("div", { class: "thought", role: "region", "aria-label": "Le raisonnement de Minerve" },
      h("div", { class: "th-veil" }), h("div", { class: "th-halo" }), thread, left, right, skip);
    stage.append(root);
    stage.classList.add("thinking-mode");
    requestAnimationFrame(() => root.classList.add("on"));
    return { read, regs, board, thread, left, right };
  }

  function clear() {
    root?.remove();
    root = null;
    stage.classList.remove("thinking-mode");
  }

  // A golden thread from Minerve's head to what she is thinking about.
  function link(ui, target) {
    const s = stage.getBoundingClientRect(), r = target.getBoundingClientRect();
    if (!s.width) return;
    const x2 = ((r.left + r.width / 2 - s.left) / s.width) * 100;
    const y2 = ((r.top + Math.min(r.height / 2, 40) - s.top) / s.height) * 100;
    const x1 = 45, y1 = 33;
    const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 8;
    ui.thread.replaceChildren(h("path", { d: `M${x1},${y1} Q${mx},${my} ${x2},${y2}`, class: "draw", pathLength: 1 }));
  }

  function setBoard(ui, ...nodes) {
    ui.board.replaceChildren(...nodes.filter(Boolean));
    [...ui.board.children].forEach((c, i) => { c.style.animationDelay = `${(i * 0.45).toFixed(2)}s`; });
    ui.board.classList.remove("swap");
    void ui.board.offsetWidth;
    ui.board.classList.add("swap");
    link(ui, ui.board);
    sound.page();
  }

  function markedText(text, pieces) {
    const out = [];
    let pos = 0;
    for (const p of [...pieces].sort((a, b) => a.start - b.start)) {
      if (p.start < pos) continue;
      out.push(text.slice(pos, p.start), h("mark", { class: `th-mark ${p.type}` }, text.slice(p.start, p.end)));
      pos = p.end;
    }
    out.push(text.slice(pos));
    return out;
  }

  // Monte Carlo rain: each falling grain is one imagined world landing on its score.
  function rain(canvas, sorted, counter, lo, hi) {
    return new Promise((resolve) => {
      const ctx = canvas.getContext("2d");
      const W = (canvas.width = 640), H = (canvas.height = 240), base = H - 22, bins = new Array(50).fill(0);
      const sample = [];
      for (let i = 0; i < 1500; i++) sample.push(sorted[Math.floor(Math.random() * sorted.length)]);
      const peakTarget = (() => { const b = new Array(50).fill(0); sample.forEach((v) => b[Math.min(49, Math.floor(v / 2))]++); return Math.max(...b); })();
      const scale = (base - 20) / peakTarget;
      const X = (v) => 20 + (v / 100) * (W - 40), bw = (W - 40) / 50;
      const falling = [];
      let next = 0, done = false;
      const drawFrame = (final = false) => {
        ctx.clearRect(0, 0, W, H);
        [[0, 40, "rgba(255,120,120,.12)"], [40, 60, "rgba(255,200,110,.12)"], [60, 100, "rgba(120,230,150,.12)"]].forEach(([a, b, c]) => { ctx.fillStyle = c; ctx.fillRect(X(a), 8, X(b) - X(a), base - 8); });
        ctx.fillStyle = "rgba(255,217,138,.9)";
        bins.forEach((c, i) => { if (c) ctx.fillRect(20 + i * bw + 0.6, base - c * scale, bw - 1.2, c * scale); });
        ctx.fillStyle = "#fff3cf";
        for (const p of falling) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill(); }
        ctx.strokeStyle = "rgba(255,240,200,.6)"; ctx.beginPath(); ctx.moveTo(20, base); ctx.lineTo(W - 20, base); ctx.stroke();
        ctx.fillStyle = "rgba(255,240,200,.8)"; ctx.font = "11px Inter, sans-serif"; ctx.textAlign = "center";
        [0, 20, 40, 60, 80, 100].forEach((t) => ctx.fillText(String(t), X(t), H - 6));
        if (final) {
          [[lo, "P5", "#ff8f8f"], [hi, "P95", "#7fd89a"]].forEach(([v, l, c]) => {
            ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(v), 10); ctx.lineTo(X(v), base); ctx.stroke();
            ctx.fillStyle = c; ctx.font = "bold 12px Inter, sans-serif"; ctx.fillText(`${l} = ${f1(v)}`, X(v), 22);
          });
          ctx.lineWidth = 1;
        }
      };
      if (reducedMotion || root?.classList.contains("instant")) {
        sample.forEach((v) => bins[Math.min(49, Math.floor(v / 2))]++);
        counter.textContent = "20 000";
        drawFrame(true);
        resolve();
        return;
      }
      const step = () => {
        if (!root) { resolve(); return; }
        if (root.classList.contains("instant")) { while (next < sample.length) bins[Math.min(49, Math.floor(sample[next++] / 2))]++; falling.length = 0; }
        for (let i = 0; i < 14 && next < sample.length; i++, next++) {
          const v = sample[next];
          falling.push({ v, x: X(v) + (Math.random() - 0.5) * bw * 0.6, y: 4, vy: 3 + Math.random() * 3 });
        }
        for (let i = falling.length - 1; i >= 0; i--) {
          const p = falling[i], b = Math.min(49, Math.floor(p.v / 2));
          p.vy += 0.5; p.y += p.vy;
          if (p.y >= base - bins[b] * scale) { bins[b]++; falling.splice(i, 1); }
        }
        counter.textContent = fmt(Math.round((20000 * (next - falling.length)) / sample.length), 0);
        if (next >= sample.length && !falling.length) {
          counter.textContent = "20 000";
          drawFrame(true);
          done = true;
          resolve();
          return;
        }
        if (done) return;
        drawFrame();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      // Safety net: if animation frames are throttled (hidden tab), finish anyway.
      setTimeout(() => {
        if (done) return;
        done = true;
        while (next < sample.length) bins[Math.min(49, Math.floor(sample[next++] / 2))]++;
        for (const p of falling) bins[Math.min(49, Math.floor(p.v / 2))]++;
        falling.length = 0;
        counter.textContent = "20 000";
        drawFrame(true);
        resolve();
      }, 7000);
    });
  }

  function regChip(r, beta) {
    return h("div", { class: `th-reg${r.absent ? " absent" : ""}`, style: `--c:${COLORS[r.id]}` },
      h("b", {}, r.id), h("span", {}, SHORT[r.id]),
      r.absent ? h("em", {}, "se retire") : h("em", {}, `Beta(${nb(beta.a)} ; ${nb(beta.b)}) · ≈ ${f2(beta.mean)}`));
  }

  // The whole reasoning. Every line is said by Minerve; every visual uses this text's numbers.
  async function play(data, item, token) {
    const say = (t) => dialogue.say(t, { token });
    const ui = build(item);
    const regs = data.registres;
    const present = regs.filter((r) => !r.absent);
    const absent = regs.filter((r) => r.absent);

    // 1. Reading
    ui.read.replaceChildren(...markedText(item.text, data.pieces));
    link(ui, ui.read);
    setBoard(ui, ink("Je compare chaque phrase à tout ce que j'ai déjà lu.", "big"),
      data.pieces.length ? ink(`${data.pieces.length} détail${data.pieces.length > 1 ? "s" : ""} m'arrête${data.pieces.length > 1 ? "nt" : ""} : je les ai soulignés.`) : ink("Rien ne m'arrête à première lecture. Mais une impression ne suffit pas."));
    await say("Laisse-moi réfléchir à voix haute. Je lis… et je compare chaque phrase à tout ce que j'ai déjà lu.");
    if (data.pieces.length) await say(`Je souligne ${data.pieces.length === 1 ? "un détail qui m'arrête" : `${data.pieces.length} détails qui m'arrêtent`}. Mais une impression n'est pas une preuve : il me faut des comptes.`);

    // 2. Registers, one by one, as Beta laws
    let first = true;
    for (const r of regs) {
      dialogue.check(token);
      if (r.absent) {
        ui.regs.append(regChip(r));
        setBoard(ui, ink(`${r.id} · ${SHORT[r.id]}`, "title"), ink("Aucun contrôle possible : n = 0.", "big"),
          math(`n_{${r.id.slice(1)}} = 0 \\;\\Rightarrow\\; \\text{registre retiré}`, `n = 0 ⇒ registre retiré`));
        await say(ABSENT_LINE[r.id]);
        continue;
      }
      const a = r.k + 1, b = r.n - r.k + 1, mean = a / (a + b);
      const [q5, q95] = betaQuantiles(a, b, [0.05, 0.95]);
      ui.regs.append(regChip(r, { a, b, mean }));
      setBoard(ui,
        ink(`${r.id} · ${SHORT[r.id]}`, "title"),
        math(`k = ${tex(r.k, Number.isInteger(r.k) ? 0 : 2)} \\text{ favorables sur } n = ${tex(r.n, Number.isInteger(r.n) ? 0 : 1)}`, `k = ${f2(r.k)} favorables sur n = ${f1(r.n)}`),
        math(`s_{${r.id.slice(1)}} \\sim \\mathrm{Beta}(k+1,\\, n-k+1) = \\mathrm{Beta}(${tex(a, Number.isInteger(a) ? 0 : 2)},\\, ${tex(b, Number.isInteger(b) ? 0 : 2)})`, `s ~ Beta(${f2(a)}, ${f2(b)})`),
        curve(a, b, COLORS[r.id]),
        math(`\\mathbb{E}[s] = \\tfrac{k+1}{n+2} = ${tex(mean, 3)} \\qquad \\text{IC}_{90\\%} = [${tex(q5)} ;\\, ${tex(q95)}]`, `E[s] = ${f3(mean)}  IC90 = [${f2(q5)} ; ${f2(q95)}]`));
      await say(registerLine(r, data));
      if (first) {
        await say(`Avec ${nb(r.n)} contrôle${r.n > 1 ? "s" : ""}, je ne peux pas être sûre. Alors ma confiance n'est pas un nombre : c'est une courbe, une loi Beta. Elle culmine vers ${f2(mean)}, et la zone colorée contient 90 % de mes doutes.`);
        first = false;
      } else {
        await say(`Beta(${nb(a)} ; ${nb(b)}) : je pense environ ${f2(mean)}, quelque part entre ${f2(q5)} et ${f2(q95)}.`);
      }
    }

    // 3. AHP weights
    const res = ahp(matrixFrom(SAATY));
    const bars = h("div", { class: "th-bars" }, CRITERIA.map(([id, name], i) => {
      const r = regs.find((x) => x.id === id);
      const eff = r && !r.absent ? r.poids_effectif : 0;
      return h("div", { class: `th-bar${r?.absent ? " absent" : ""}`, style: `--c:${COLORS[id]};--w:${(100 * res.w[i]).toFixed(1)}%;--e:${(100 * eff).toFixed(1)}%` },
        h("span", { class: "lbl" }, `${id} ${name}`), h("span", { class: "track" }, h("i", { class: "w" }), h("i", { class: "e" })),
        h("span", { class: "val" }, r?.absent ? `${f3(res.w[i])} → 0` : `${f3(res.w[i])} → ${f3(eff)}`));
    }));
    setBoard(ui, ink("Qui a le plus de voix ?", "title"),
      math(`A\\,w = \\lambda_{\\max}\\, w \\qquad \\lambda_{\\max} = ${tex(res.lmax, 3)} \\qquad CR = \\frac{\\lambda_{\\max} - n}{(n-1)\\,RI} = ${tex(res.CR, 3)} < 0{,}1`, `A·w = λmax·w   λmax = ${f3(res.lmax)}   CR = ${f3(res.CR)} < 0,1`),
      bars,
      absent.length ? math(`\\tilde w_i = \\frac{w_i}{\\sum_{j\\,\\text{présent}} w_j}`, "w̃ᵢ = wᵢ / Σ(présents) wⱼ") : null);
    await say("Tous mes registres n'ont pas la même voix. Mon équipe les a comparés deux à deux : une vérification publiée compte trois fois plus que les sources, et cinq fois plus que le ton.");
    await say(`Les poids sont le vecteur propre de cette matrice de comparaisons. Son ratio de cohérence vaut ${f3(res.CR)}, sous le seuil de 0,1 : nos jugements ne se contredisent pas.`);
    if (absent.length) await say(`${absent.length === 1 ? "Le registre absent cède son poids" : "Les registres absents cèdent leur poids"} aux autres, au prorata : c'est la barre claire qui s'allonge.`);

    // 4. Point estimate, then Monte Carlo
    const point = present.reduce((s, r) => s + r.contribution, 0);
    setBoard(ui, ink("Une première réponse… trop simple", "title"),
      math(`IF^{*} = 100 \\sum_i \\tilde w_i\\, \\mathbb{E}[s_i] = ${present.map((r) => `${tex(r.contribution, 1)}`).join(" + ")} = ${tex(point, 1)}`, `IF* = 100 · Σ w̃ᵢ E[sᵢ] = ${f1(point)}`));
    await say(`Si je fais simplement la moyenne pondérée, j'obtiens ${f1(point)}. Mais ce serait mentir : je doute de chaque registre, et même de mes poids.`);

    const sim = simulate(present.map((r) => ({ id: r.id, k: r.k, n: r.n })), Object.fromEntries(present.map((r) => [r.id, r.poids])), { draws: 20000 });
    const canvas = h("canvas", { class: "th-rain", "aria-hidden": "true" });
    const counter = h("b", {}, "0");
    setBoard(ui, ink("Vingt mille mondes possibles", "title"),
      math("IF^{(t)} = 100 \\sum_i w_i^{(t)} s_i^{(t)},\\quad s_i^{(t)} \\sim \\mathrm{Beta}(\\alpha_i,\\beta_i),\\quad w^{(t)} \\sim \\mathrm{Dir}(200\\,\\tilde w)", "IF(t) = 100 · Σ wᵢ(t) sᵢ(t),  s ~ Beta,  w ~ Dirichlet(200 w̃)"),
      canvas, h("p", { class: "ink small" }, "Scénarios imaginés : ", counter));
    dialogue.remark("Alors j'imagine vingt mille mondes. Dans chacun, je tire une confiance pour chaque registre, et des poids un peu différents…");
    await rain(canvas, sim ? sim.sorted : data.tirages, counter, data.lo, data.hi);
    dialogue.check(token);
    await say(`Chaque grain est un monde possible. La moitié tombe sous ${f1(data.index)} : c'est mon indice. Et 90 % tombent entre ${f1(data.lo)} et ${f1(data.hi)}.`);

    // 5. Decision
    const verdictTex = data.verdict === "fiable" ? `P_5 = ${tex(data.lo, 1)} \\geq 60 \\;\\Rightarrow\\; \\text{fiable}`
      : data.verdict === "intox" ? `P_{95} = ${tex(data.hi, 1)} \\leq 40 \\;\\Rightarrow\\; \\text{intox}`
        : `P_5 = ${tex(data.lo, 1)} < 60 \\quad\\text{et}\\quad P_{95} = ${tex(data.hi, 1)} > 40 \\;\\Rightarrow\\; \\text{doute}`;
    const stamp = h("div", { class: `th-stamp ${data.verdict}` }, STAMP[data.verdict], h("small", {}, `${SHELF[data.verdict]} · ${f1(data.index)} / 100`));
    setBoard(ui, ink("Ma règle : ne jamais conclure trop vite", "title"),
      math("\\text{fiable si } P_5 \\geq 60 \\qquad \\text{intox si } P_{95} \\leq 40 \\qquad \\text{sinon : doute}", "fiable si P5 ≥ 60 · intox si P95 ≤ 40 · sinon doute"),
      math(verdictTex, `P5 = ${f1(data.lo)}, P95 = ${f1(data.hi)} ⇒ ${data.verdict}`), stamp);
    sound.thud();
    if (data.verdict === "fiable") await say(`Même dans le pire des mondes plausibles, l'indice reste au-dessus de 60. Je peux l'affirmer : ce texte rejoint les Rayons du Savoir.`);
    else if (data.verdict === "intox") await say(`Même dans le meilleur des mondes plausibles, l'indice ne dépasse pas 40. Direction l'Enfer de la bibliothèque.`);
    else await say(`Le pire monde est sous 60, le meilleur au-dessus de 40. Je ne peux ni l'affirmer ni le rejeter : il part en Réserve. Dire « je ne sais pas encore », c'est aussi une réponse honnête.`);

    // 6. The parrot, as a footnote
    const p = data.perroquet?.p_faux_classifieur;
    if (p != null) {
      setBoard(ui, ink("Et l'IA dans tout ça ?", "title"),
        math(`P(\\text{faux}\\mid x) = \\sigma\\Big(b + \\sum_j \\beta_j x_j\\Big) = ${tex(p, 2)} \\qquad \\sigma(z) = \\frac{1}{1+e^{-z}}`, `P(faux | x) = σ(b + Σ βⱼ xⱼ) = ${f2(p)}`),
        sigmoid(Math.min(0.995, Math.max(0.005, p))),
        data.perroquet.mots?.vers_faux?.length ? ink(`Mots qui l'inquiètent : ${data.perroquet.mots.vers_faux.join(", ")}`, "small") : null);
      await say(`Mon perroquet automate est une régression logistique : une sigmoïde des mots du texte. Il dit ${Math.round(100 * p)} % de risque de faux. Il juge le style, pas les faits : je ne lui donne que 5,6 % de ma voix.`);
    }
    dialogue.skipping = false;
    root?.querySelector(".th-skip")?.remove();
    return { ui, stamp };
  }

  return { play, clear, get active() { return Boolean(root); } };
}

const ABSENT_LINE = {
  C1: "Personne n'a encore publié de vérification sur ce texte. Je ne peux pas inventer une preuve : ce registre se retire.",
  C2: "Je ne trouve aucun élément de source à examiner : ce registre se retire.",
  C3: "Sans mon greffier, je ne peux pas traduire les arguments en logique. Je laisse ce registre de côté.",
  C4: "Aucun chiffre à vérifier dans ce texte : le livre de comptes reste fermé.",
  C5: "Je n'ai pas pu écouter le ton de ce texte.",
  C6: "Mon perroquet est resté muet.",
};

function registerLine(r, data) {
  const k = nb(r.k), n = nb(r.n);
  switch (r.id) {
    case "C1": return `D'abord, ma preuve la plus lourde : des vérificateurs ont déjà enquêté. Leurs travaux me donnent ${k} contrôles favorables sur ${n}.`;
    case "C2": return `Qui parle ? Quand ? Où ? Avec quelle citation, quel lien ? Je coche ce que je trouve : ${k} sur ${n}.`;
    case "C3": return data.logique?.coherent === false
      ? `J'ai traduit les phrases en logique et testé toutes les combinaisons de vrai et de faux. Aucune ne marche : le texte se contredit. ${k} contrôles favorables sur ${n}.`
      : `J'ai traduit les phrases en logique et testé toutes les combinaisons de vrai et de faux. ${k} contrôles favorables sur ${n}.`;
    case "C4": return `Je vérifie les chiffres un par un : ${k} plausibles sur ${n}.`;
    case "C5": return `J'écoute le ton : majuscules, urgence, émotion, mots absolus, appâts à clics. ${k} contrôles sur ${n} sont rassurants.`;
    case "C6": return `Mon perroquet automate donne son avis. Converti en contrôles, cela fait ${fmt(r.k, 2)} sur ${n}.`;
    default: return r.deposition;
  }
}
