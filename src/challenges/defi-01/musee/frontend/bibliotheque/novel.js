// La Bibliothèque de Minerve: visual novel for the A2TS défi « Info ou intox ? ».
// Minerve talks in the dialogue box; the parchment panel shows the clippings, the
// registers' testimony, the jury's deliberation and the verdict.
(() => {
  "use strict";

  // ---------- tiny DOM helpers ----------
  const API = (window.MUSEE_API || "").replace(/\/$/, "");
  const $ = (sel) => document.querySelector(sel);
  function h(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "style") node.setAttribute("style", v);
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  const fmt = (x, d = 0) => Number(x).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x) => `${fmt(100 * x, 1)} %`;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const ui = {
    owl: $("#minerve"), panel: $("#panel"), who: $("#who"), line: $("#line"), lineSr: $("#line-sr"),
    choices: $("#choices"), next: $("#next"), dialogue: $("#dialogue"), purse: $("#purse"),
    modal: $("#modal"), modalTitle: $("#modal-title"), modalBody: $("#modal-body"), modalClose: $("#modal-close"),
    btnInstant: $("#btn-instant"), btnReglement: $("#btn-reglement"), btnPerroquet: $("#btn-perroquet"),
  };

  // ---------- settings ----------
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let instant = reducedMotion;
  try { instant = instant || localStorage.getItem("ndi2026.instant") === "1"; } catch (_) { /* ignore */ }
  ui.btnInstant.setAttribute("aria-pressed", String(instant));
  ui.btnInstant.addEventListener("click", () => {
    instant = !instant;
    ui.btnInstant.setAttribute("aria-pressed", String(instant));
    try { localStorage.setItem("ndi2026.instant", instant ? "1" : "0"); } catch (_) { /* ignore */ }
  });

  const renderPurse = () => { ui.purse.textContent = fmt(window.Sabliers.balance()); };
  window.addEventListener("sabliers:change", renderPurse);
  renderPurse();

  // ---------- dialogue engine ----------
  let advance = null;      // called when the player clicks / presses Enter
  let fastForward = false; // « Passer la lecture » during a verdict

  let typing = null;

  // Types a line in the dialogue box. Returns a handle to finish the typing at once.
  function type(text, who = "Minerve") {
    if (typing) typing.finish();
    ui.who.textContent = who;
    ui.lineSr.textContent = text;
    let finished = false;
    let timer = null;
    const finish = () => {
      if (timer) clearInterval(timer);
      timer = null;
      ui.line.textContent = text;
      finished = true;
    };
    if (instant || fastForward) {
      finish();
    } else {
      let i = 0;
      ui.line.textContent = "";
      timer = setInterval(() => {
        i += 2;
        ui.line.textContent = text.slice(0, i);
        if (i >= text.length) finish();
      }, 22);
    }
    typing = { finish, get finished() { return finished; } };
    return typing;
  }

  // Shows a line and waits for the player. First click completes the typing, second continues.
  function say(text, who) {
    ui.choices.replaceChildren();
    const t = type(text, who);
    if (fastForward) return Promise.resolve();
    ui.next.hidden = false;
    return new Promise((resolve) => {
      advance = () => {
        if (!t.finished) { t.finish(); return; }
        advance = null;
        resolve();
      };
    });
  }

  // Shows a line with answer buttons; resolves with the chosen value.
  function ask(text, options, who) {
    ui.next.hidden = true;
    advance = null;
    type(text, who);
    return new Promise((resolve) => {
      ui.choices.replaceChildren(...options.map((o) => h("button", {
        type: "button",
        onclick: () => { ui.choices.replaceChildren(); resolve(o.value); },
      }, o.label)));
      const first = ui.choices.querySelector("button");
      if (first) first.focus({ preventScroll: true });
    });
  }

  ui.next.addEventListener("click", (e) => { e.stopPropagation(); if (advance) advance(); });
  ui.dialogue.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (advance) advance();
  });
  document.addEventListener("keydown", (e) => {
    if (ui.modal.open) return;
    const t = e.target;
    if (t && (t.closest("textarea, input, select") || (t.closest("button") && t !== ui.next))) return;
    if (["Enter", " ", "ArrowRight"].includes(e.key) && advance) { e.preventDefault(); advance(); }
  });

  function setPanel(...nodes) {
    ui.panel.replaceChildren(...nodes);
    ui.panel.scrollTop = 0;
  }

  // ---------- data ----------
  const REGISTRES = [
    ["C1", "Le registre des vérifications", "Quelqu'un a-t-il déjà vérifié ?", 0.428],
    ["C2", "Le registre des sources", "Qui l'affirme, quand, où ?", 0.178],
    ["C3", "Le traité de logique", "Ce raisonnement tient-il ? Le texte se contredit-il ?", 0.164],
    ["C4", "Le livre de comptes", "Ces chiffres sont-ils plausibles ?", 0.084],
    ["C5", "Le manuel de rhétorique", "Ce texte cherche-t-il à me presser ?", 0.089],
    ["C6", "Le Perroquet", "Une IA : il juge comment ça sonne.", 0.056],
  ];
  const TYPE_LABEL = { manipulation: "Manipulation", sans_source: "Sans source", chiffre: "Chiffre", sophisme: "Sophisme" };
  const SHELF_TEXT = {
    fiable: "Fiable au-delà du doute raisonnable",
    doute: "Doute raisonnable",
    intox: "Intox probable",
  };
  const filedThisVisit = new Set();
  let clippings = [];
  let perroquetAccuracy = null;

  async function loadData() {
    try {
      const r = await fetch("coupures.json");
      clippings = r.ok ? await r.json() : [];
    } catch (_) { clippings = []; }
    try {
      const r = await fetch(API + "/api/health");
      if (r.ok) perroquetAccuracy = (await r.json()).perroquet_precision;
    } catch (_) { /* offline: keep the figure measured on 2 December */ }
  }

  // ---------- panels ----------
  function registersCard() {
    return h("div", { class: "card" },
      h("h2", {}, "Les six registres de Minerve"),
      h("p", { class: "muted" }, "Chaque registre fait des contrôles et rend un score. Les poids viennent de la méthode AHP : on compare les registres deux à deux, la matrice donne les poids (ratio de cohérence 0,014)."),
      h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, "Registre"), h("th", {}, "Sa question"), h("th", {}, "Poids"))),
        h("tbody", {}, REGISTRES.map(([, nom, q, w]) => h("tr", {}, h("td", {}, nom), h("td", {}, q), h("td", {}, pct(w)))))));
  }

  function pickClipping() {
    return new Promise((resolve) => {
      const cards = clippings.map((c, i) => h("button", {
        type: "button", class: "clipping", style: `--tilt:${[-1.4, 1, -0.6, 1.3][i % 4]}deg`,
        onclick: () => resolve(c),
      }, h("span", { class: "tag" }, c.etiquette), h("strong", {}, c.titre), h("span", { class: "excerpt" }, c.texte)));
      cards.push(h("button", { type: "button", class: "clipping own", onclick: () => resolve("own") },
        h("span", { class: "tag" }, "Ton souvenir"), h("strong", {}, "Écrire une nouvelle"), h("span", { class: "excerpt" }, "Colle un article, un post, une rumeur… ou un souvenir rapporté de 2046.")));
      setPanel(h("div", { class: "card" }, h("h2", {}, "Les coupures tombées de ta valise"), h("div", { class: "clippings" }, cards)));
      ui.panel.querySelector(".clipping")?.focus({ preventScroll: true });
    });
  }

  function writeOwn() {
    return new Promise((resolve) => {
      const area = h("textarea", { id: "own-text", "aria-describedby": "own-help", placeholder: "Colle ou écris ici le texte à vérifier (au moins 8 mots)." });
      const help = h("p", { id: "own-help", class: "muted" }, "Minerve accepte jusqu'à 2 000 mots, en français.");
      const error = h("p", { class: "notice", hidden: true, role: "alert" });
      const submit = h("button", { type: "button", class: "btn" }, "Confier à Minerve");
      const back = h("button", { type: "button", class: "btn secondary", onclick: () => resolve(null) }, "Revenir aux coupures");
      submit.addEventListener("click", () => {
        const text = area.value.trim();
        const n = text.split(/\s+/).filter(Boolean).length;
        if (n < 8) { error.textContent = "Il me faut au moins 8 mots pour constituer un dossier."; error.hidden = false; area.focus(); return; }
        if (n > 2000) { error.textContent = "C'est trop long pour ce soir : 2 000 mots au maximum."; error.hidden = false; area.focus(); return; }
        resolve(text);
      });
      setPanel(h("div", { class: "card" },
        h("h2", {}, h("label", { for: "own-text" }, "Ton souvenir")), help, area, error, h("div", { class: "row" }, submit, back)));
      area.focus();
    });
  }

  function highlighted(text, pieces) {
    const out = [];
    let pos = 0;
    for (const p of [...pieces].sort((a, b) => a.start - b.start)) {
      if (p.start < pos) continue;
      out.push(text.slice(pos, p.start));
      out.push(h("mark", {
        class: p.type, tabindex: "0", "data-piece": p.id,
        "aria-label": `${p.id}, ${TYPE_LABEL[p.type]} : ${p.raison}`,
      }, text.slice(p.start, p.end), h("sup", { "aria-hidden": "true" }, p.id)));
      pos = p.end;
    }
    out.push(text.slice(pos));
    return out;
  }

  function resultsPanel(text, data, clip) {
    const registreNames = Object.fromEntries(data.registres.map((r) => [r.id, r.nom]));
    const info = h("p", { class: "piece-info", "aria-live": "polite" }, data.pieces.length
      ? "Survole ou sélectionne une pièce surlignée pour lire la remarque."
      : "Aucune pièce à conviction relevée dans ce texte.");
    const dossier = h("p", { class: "dossier" }, highlighted(text, data.pieces));
    const showPiece = (e) => {
      const m = e.target.closest("mark");
      if (!m) return;
      const p = data.pieces.find((x) => x.id === m.dataset.piece);
      if (p) info.textContent = `${p.id} · ${registreNames[p.registre]} · ${p.raison}`;
    };
    dossier.addEventListener("mouseover", showPiece);
    dossier.addEventListener("focusin", showPiece);

    const cards = {};
    const registres = h("div", { class: "registres" }, data.registres.map((r) => {
      const meter = h("span", { style: `background:${r.score == null ? "#b9a98a" : r.score >= 0.7 ? "var(--green)" : r.score >= 0.4 ? "var(--amber)" : "var(--red)"}` });
      const card = h("article", { class: `registre${r.absent ? " absent" : ""}` },
        h("div", { class: "head" }, h("span", {}, r.nom), h("span", { class: "weight" }, r.absent ? "se retire" : `poids ${pct(r.poids_effectif)}`)),
        h("div", { class: "meter" }, meter),
        h("div", { class: "score" }, r.absent ? "Aucun contrôle possible" : `${fmt(r.k, Number.isInteger(r.k) ? 0 : 1)} sur ${fmt(r.n, Number.isInteger(r.n) ? 0 : 1)} contrôles favorables · score ${fmt(r.score, 2)}`),
        h("p", {}, r.deposition));
      cards[r.id] = { card, meter, score: r.score };
      return card;
    }));

    const stamp = h("div", { class: "stamp pending" }, "Délibération", h("small", {}, "en attente"));
    const indexBig = h("div", { class: "index-big", "aria-label": "Indice de fiabilité" }, "…");
    const histo = h("div", { class: "histo", "aria-hidden": "true" });
    const bins = new Array(25).fill(0);
    for (const x of data.tirages) bins[Math.min(24, Math.max(0, Math.floor(x / 4)))] += 1;
    const peak = Math.max(...bins, 1);
    const bars = bins.map((count, i) => {
      const color = i * 4 < 40 ? "#d98f8f" : i * 4 < 60 ? "#e2b85c" : "#7fbf93";
      const bar = h("div", { style: `background:${color}` });
      bar.dataset.height = `${Math.round((100 * count) / peak)}%`;
      histo.append(bar);
      return bar;
    });
    const band = h("div", { class: "band", style: "left:50%;width:0" });
    const median = h("div", { class: "median", style: "left:50%;opacity:0" });
    const scale = h("div", { class: "scale", "aria-hidden": "true" }, h("div", { class: "z1" }), h("div", { class: "z2" }), h("div", { class: "z3" }), band, median);
    const caption = h("p", { class: "muted" }, "Le jury tire 20 000 scénarios : chaque registre selon sa loi Beta, les poids selon une loi de Dirichlet.");

    const present = data.registres.filter((r) => !r.absent);
    const strongest = [...present].sort((a, b) => b.contribution - a.contribution)[0];
    const weakest = [...present].sort((a, b) => a.score - b.score)[0];
    const absent = data.registres.filter((r) => r.absent).map((r) => r.nom.toLowerCase());
    const why = h("div", { class: "why", hidden: true },
      h("strong", {}, "Pourquoi ce verdict ? "),
      `Le registre qui a le plus pesé : ${strongest.nom.toLowerCase()} (${fmt(strongest.contribution, 1)} points sur ${fmt(100 * strongest.poids_effectif, 1)} possibles). `,
      `Le plus défavorable : ${weakest.nom.toLowerCase()} (score ${fmt(weakest.score, 2)}). `,
      absent.length ? `Absents : ${absent.join(", ")} ; leur poids a été redistribué.` : "",
      h("div", { class: "contrib" }, present.flatMap((r) => [
        h("span", {}, r.nom),
        h("div", { class: "bar", role: "img", "aria-label": `${fmt(r.contribution, 1)} points sur ${fmt(100 * r.poids_effectif, 1)}` },
          h("span", { style: `width:${Math.round((100 * r.contribution) / Math.max(100 * r.poids_effectif, 0.1))}%` })),
        h("span", {}, fmt(r.contribution, 1)),
      ])));

    const notices = [...(data.messages || [])];
    if (data.citations_rejetees) notices.push(`Le greffier, une IA lui aussi, a cité ${data.citations_rejetees} passage(s) absent(s) du texte : Minerve les a rejetés.`);

    const skip = h("button", { type: "button", class: "btn secondary" }, "Passer la lecture");
    skip.addEventListener("click", () => {
      fastForward = true;
      skip.disabled = true;
      if (typing) typing.finish();
      if (advance) advance();
    });

    setPanel(
      h("div", { class: "card" },
        h("h2", {}, clip ? clip.titre : "Ton souvenir"),
        dossier, info,
        h("div", { class: "legend" }, Object.entries(TYPE_LABEL).map(([k, v]) => h("span", {}, h("i", { style: `background:${{ manipulation: "#f7d4d4", sans_source: "#fde2c3", chiffre: "#dbe6fb", sophisme: "#e8dcf7" }[k]}` }), v))),
        notices.length ? h("div", { class: "notice" }, notices.join(" ")) : null,
        h("div", { class: "row" }, skip)),
      h("div", { class: "card" }, h("h3", {}, "Les registres témoignent"), registres),
      h("div", { class: "card" },
        h("h3", {}, "Le jury délibère"),
        h("div", { class: "jury-grid" }, stamp, h("div", {}, indexBig, h("div", { class: "muted" }, "indice de fiabilité sur 100"))),
        histo, scale,
        h("div", { class: "scale-labels", "aria-hidden": "true" }, h("span", {}, "0 · L'Enfer"), h("span", {}, "40"), h("span", {}, "60"), h("span", {}, "Les Rayons · 100")),
        caption, why));

    return {
      activate(id) {
        for (const c of Object.values(cards)) c.card.classList.remove("active");
        const c = cards[id];
        if (!c) return;
        c.card.classList.add("active");
        c.meter.style.width = c.score == null ? "0" : `${Math.round(100 * c.score)}%`;
        c.card.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
      },
      fillAll() { for (const id of Object.keys(cards)) { const c = cards[id]; c.meter.style.width = c.score == null ? "0" : `${Math.round(100 * c.score)}%`; c.card.classList.remove("active"); } },
      deliberate() {
        bars.forEach((b) => { b.style.height = b.dataset.height; });
        band.style.left = `${data.lo}%`;
        band.style.width = `${Math.max(1, data.hi - data.lo)}%`;
        median.style.left = `${data.index}%`;
        median.style.opacity = "1";
        histo.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
      },
      verdict() {
        stamp.className = `stamp ${data.verdict}`;
        stamp.replaceChildren(SHELF_TEXT[data.verdict], h("small", {}, data.shelf));
        indexBig.textContent = fmt(data.index, 1);
        indexBig.setAttribute("aria-label", `Indice de fiabilité ${fmt(data.index, 1)} sur 100, entre ${fmt(data.lo, 1)} et ${fmt(data.hi, 1)}`);
        why.hidden = false;
        skip.hidden = true;
      },
    };
  }

  // ---------- analysis ----------
  async function analyse(text, clip) {
    try {
      const r = await fetch(API + "/api/analyse", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }),
      });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(typeof body.detail === "string" ? body.detail : `erreur ${r.status}`);
      }
      return { data: await r.json(), cached: false };
    } catch (err) {
      if (clip) {
        try {
          const c = await fetch(`cache/${clip.id}.json`);
          if (c.ok) return { data: await c.json(), cached: true };
        } catch (_) { /* no cache either */ }
      }
      throw err;
    }
  }

  async function judge(text, clip) {
    ui.owl.classList.add("thinking");
    type("Le greffier constitue le dossier… Mes registres s'ouvrent.");
    ui.next.hidden = true;
    let result;
    try {
      [result] = await Promise.all([analyse(text, clip), wait(900)]);
    } catch (err) {
      ui.owl.classList.remove("thinking");
      await say(`Mes registres ne répondent pas ce soir (${err.message}). Réessaie dans un instant.`);
      return;
    }
    ui.owl.classList.remove("thinking");
    const { data, cached } = result;
    if (cached) data.messages = ["Dossier archivé : le serveur ne répond pas, Minerve lit une analyse enregistrée.", ...(data.messages || [])];

    const view = resultsPanel(text, data, clip);
    fastForward = false;
    await say("Voyons ce que disent mes registres.");

    for (const r of data.registres.filter((x) => !x.absent)) {
      view.activate(r.id);
      await say(`${r.nom}. ${r.deposition}`);
    }
    const absents = data.registres.filter((x) => x.absent).map((x) => x.nom.toLowerCase());
    if (absents.length) await say(`${absents.join(", ").replace(/, ([^,]*)$/, " et $1")} se ${absents.length > 1 ? "retirent" : "retire"} : leur poids revient aux autres.`);
    view.fillAll();

    view.deliberate();
    await say("Le jury délibère : vingt mille scénarios possibles, tirés au hasard selon ce que les registres ont trouvé.");
    view.verdict();
    fastForward = false;

    const lo = fmt(data.lo, 0), hi = fmt(data.hi, 0), idx = fmt(data.index, 0);
    if (data.verdict === "fiable") await say(`Indice ${idx}. Même dans le pire scénario, il reste au-dessus de ${lo}. Cette coupure rejoint les Rayons du Savoir : elle mérite sa place au musée.`);
    else if (data.verdict === "intox") await say(`Même dans le meilleur scénario, l'indice ne dépasse pas ${hi}. Direction l'Enfer de la bibliothèque, avec les autres intox.`);
    else await say(`Indice ${idx}, quelque part entre ${lo} et ${hi}. Je ne peux ni l'exposer ni la jeter : elle part en Réserve. Enquête à poursuivre.`);

    if (data.pieces.some((p) => /pas encore arrivé/.test(p.raison))) {
      await say("Une date qui n'est pas encore arrivée… Un souvenir du futur. Sans source, ce n'est encore qu'une promesse.");
    }
    if (data.perroquet && data.perroquet.p_faux_classifieur != null) {
      const p = Math.round(100 * data.perroquet.p_faux_classifieur);
      const parrotSaysTrue = p < 50;
      if ((parrotSaysTrue && data.verdict === "intox") || (!parrotSaysTrue && data.verdict === "fiable")) {
        await say(`Remarque que le Perroquet, seul, se serait trompé : il donnait ${p} % de risque que ce soit faux. C'est pour cela que je ne l'écoute qu'à moitié.`);
      }
    }
    if (clip && clip.apres) await say(`Pour ta mémoire : ${clip.apres}`);

    const key = text.slice(0, 200);
    if (!filedThisVisit.has(key)) {
      filedThisVisit.add(key);
      window.Sabliers.earn(5, `Coupure classée : ${data.shelf}`, "passe");
      await say("Coupure classée. Tu gagnes 5 sabliers : le temps que tu as passé à vérifier n'est jamais perdu.");
    }
  }

  // ---------- Minerve contre le Perroquet ----------
  const PROBES = [
    ["Fausse info écrite comme une dépêche", "Fausse", 4],
    ["Vrai fait écrit comme un billet en colère", "Vrai", 98],
    ["Vrai fait écrit comme une dépêche", "Vrai", 49],
    ["Fausse info écrite comme un billet en colère", "Fausse", 95],
  ];

  let boxCount = 0;
  function perroquetBox() {
    const uid = ++boxCount;
    const a = h("textarea", { id: `perroquet-a-${uid}`, style: "min-height:110px" }, "L'Empire State Building est frappé par la foudre en moyenne 23 fois par an, selon le service météorologique national américain.");
    const b = h("textarea", { id: `perroquet-b-${uid}`, style: "min-height:110px" }, "INCROYABLE !!! L'Empire State Building se fait FOUDROYER 23 fois par an, selon le service météo américain !!! Personne n'en parle, partagez avant que ça disparaisse !");
    const outA = h("p", { class: "muted", "aria-live": "polite" });
    const outB = h("p", { class: "muted", "aria-live": "polite" });
    const verdict = h("p", { class: "notice", hidden: true, "aria-live": "polite" });
    let lastA = null, lastB = null;

    async function listen(area, out, slot) {
      out.textContent = "Le Perroquet écoute…";
      try {
        const r = await fetch(API + "/api/perroquet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: area.value }) });
        if (!r.ok) throw new Error(String(r.status));
        const d = await r.json();
        const p = Math.round(100 * d.p_faux);
        out.textContent = `Le Perroquet : ${p} % de risque que ce soit faux.${d.mots.vers_faux.length ? ` Mots qui l'inquiètent : ${d.mots.vers_faux.join(", ")}.` : ""}`;
        if (slot === "a") lastA = p; else lastB = p;
        if (lastA != null && lastB != null) {
          verdict.hidden = false;
          verdict.textContent = Math.abs(lastA - lastB) >= 25
            ? `Pris en flagrant délit : le Perroquet a changé d'avis de ${Math.abs(lastA - lastB)} points pour un simple changement de ton. Les faits, eux, n'ont pas bougé.`
            : `Cette fois le Perroquet a tenu bon (${Math.abs(lastA - lastB)} points d'écart). Essaie un ton plus extrême.`;
        }
      } catch (_) {
        out.textContent = "Le Perroquet ne répond pas (serveur injoignable).";
      }
    }

    async function rewrite(style) {
      outB.textContent = "Le greffier réécrit le texte sans toucher aux faits…";
      try {
        const r = await fetch(API + "/api/reecrire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: a.value, style }) });
        if (!r.ok) throw new Error(String(r.status));
        b.value = (await r.json()).texte;
        lastB = null;
        await listen(b, outB, "b");
      } catch (_) {
        outB.textContent = "Le greffier ne peut pas réécrire ce soir : écris toi-même l'autre version dans la seconde case, avec les mêmes faits.";
      }
    }

    return h("div", { class: "card" },
      h("h3", {}, "À toi de le coincer"),
      h("p", { class: "muted" }, "Deux versions des mêmes faits. Fais parler le Perroquet sur chacune."),
      h("label", { for: a.id }, h("strong", {}, "Version A")), a,
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => listen(a, outA, "a") }, "Écouter le Perroquet"),
        h("button", { type: "button", class: "btn secondary", onclick: () => rewrite("billet_indigne") }, "Réécrire A en billet indigné"),
        h("button", { type: "button", class: "btn secondary", onclick: () => rewrite("depeche") }, "Réécrire A en dépêche")),
      outA,
      h("label", { for: b.id }, h("strong", {}, "Version B")), b,
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => listen(b, outB, "b") }, "Écouter le Perroquet")),
      outB, verdict);
  }

  function probesCard() {
    const acc = perroquetAccuracy != null ? pct(perroquetAccuracy) : "93,4 %";
    return h("div", { class: "card" },
      h("h2", {}, "Minerve contre le Perroquet"),
      h("p", {}, `Le Perroquet est un classifieur (TF-IDF et régression logistique) entraîné sur le corpus FrenchFakeNewsDetector. À son examen, il obtient ${acc} de bonnes réponses. Voici ce qu'il pense de quatre phrases :`),
      h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, "Phrase testée"), h("th", {}, "En réalité"), h("th", {}, "Le Perroquet dit « faux » à"))),
        h("tbody", {}, PROBES.map(([p, real, v]) => h("tr", {}, h("td", {}, p), h("td", {}, real), h("td", {}, h("strong", {}, `${v} %`)))))));
  }

  async function perroquetScene() {
    setPanel(probesCard());
    await say("Laisse-moi te présenter le Perroquet. C'est une IA : il a lu des milliers d'articles en français et il répète ce qu'il a appris.");
    await say(`À son examen, il obtient ${perroquetAccuracy != null ? pct(perroquetAccuracy) : "93,4 %"} de bonnes réponses. Impressionnant, n'est-ce pas ?`);
    await say("Regarde pourtant le tableau. Une fausse information écrite comme une dépêche : il la croit vraie. Un fait vrai raconté avec colère : il le croit faux à 98 %.");
    await say("Il ne juge pas les faits, il juge la manière de parler. Voilà pourquoi je ne lui accorde que 5,6 % de ma décision, et pourquoi je vérifie chaque citation de mon greffier.");
    ui.panel.append(perroquetBox());
    await ask("Essaie toi-même dans le cadre ci-dessus : même faits, autre ton. Quand tu as fini…", [{ label: "Revenir à mes coupures", value: "back" }]);
  }

  // ---------- Le Règlement ----------
  const REGLEMENT = `
    <p>Une bibliothèque juste publie ses règles. Voici les miennes, avec mes formules et mes limites.</p>
    <h3>Article 1. Les registres</h3>
    <p>Six registres examinent le texte. Chacun fait <em>n</em> contrôles ; <em>k</em> sont favorables. Les vérifications publiées, les sources, la logique, les chiffres, le ton et le Perroquet (une IA).</p>
    <h3>Article 2. La crédibilité d'un registre</h3>
    <p>Avec peu de contrôles, l'incertitude reste grande. La loi Beta la mesure (règle de succession de Laplace) :</p>
    <div class="formula">s<sub>i</sub> ~ Beta(k<sub>i</sub> + 1, n<sub>i</sub> − k<sub>i</sub> + 1) &nbsp;&nbsp;·&nbsp;&nbsp; E[s<sub>i</sub>] = (k<sub>i</sub> + 1) / (n<sub>i</sub> + 2)</div>
    <h3>Article 3. Le poids des registres</h3>
    <p>Les registres ont été comparés deux à deux sur l'échelle de Saaty (1 à 9). La méthode AHP en tire les poids : le vecteur propre principal de la matrice de comparaison.</p>
    <div class="formula">A·w = λ<sub>max</sub>·w &nbsp;&nbsp;·&nbsp;&nbsp; CR = ((λ<sub>max</sub> − n)/(n − 1)) / 1,24 = 0,014 &lt; 0,10</div>
    <p>Poids : vérifications 42,8 %, sources 17,8 %, logique 16,4 %, rhétorique 8,9 %, chiffres 8,4 %, Perroquet 5,6 %.</p>
    <h3>Article 4. Le registre absent</h3>
    <p>Sans vérification publiée, sans chiffre, ou sans greffier, un registre se retire ; les autres se partagent son poids au prorata.</p>
    <h3>Article 5. Les preuves fortes</h3>
    <p>Une vérification professionnelle compte pour 5 contrôles. Une contradiction interne compte pour 3 contrôles défavorables au traité de logique. Une date future affirmée comme passée échoue au livre de comptes.</p>
    <h3>Article 6. La délibération</h3>
    <p>Le jury tire 20 000 scénarios : les crédibilités selon leurs lois Beta, les poids selon une loi de Dirichlet centrée sur les poids AHP (concentration 200). L'indice est la médiane ; l'intervalle va du 5<sup>e</sup> au 95<sup>e</sup> centile.</p>
    <div class="formula">IF = 100 · Σ<sub>i</sub> w̃<sub>i</sub> · s<sub>i</sub></div>
    <h3>Article 7. Le verdict et l'étagère</h3>
    <p>Les Rayons du Savoir si la borne basse atteint 60. L'Enfer si la borne haute ne dépasse pas 40. La Réserve dans tous les autres cas : le doute raisonnable.</p>
    <h3>Article 8. La logique</h3>
    <p>Le greffier traduit les affirmations en propositions (a, b, c…) reliées par non, et, ou, implique. Minerve teste les 2<sup>n</sup> valuations possibles, au plus 1 024. Si aucune ne rend toutes les phrases vraies, le texte se contredit, et elle montre le plus petit groupe de phrases incompatibles.</p>
    <h3>Article 9. Le contrôle de l'IA</h3>
    <p>Chaque citation du greffier est cherchée mot pour mot dans le texte ; les citations inventées sont rejetées et comptées. Le Perroquet vote 5 fois (fiable = 1, douteux = 0,5, faux = 0) et son classifieur ajoute un vote : 1 − P(faux).</p>
    <h3>Article 10. Nos tests</h3>
    <p>Sur 9 494 posts du corpus FrenchFakeNewsDetector, le manuel de rhétorique échoue en moyenne à 0,51 contrôle sur 6 pour un texte faux, contre 0,11 pour un texte vrai. Le classifieur atteint 93,4 % de bonnes réponses, mais donne 4 % de risque à une fausse information écrite comme une dépêche.</p>
    <h3>Article 11. Nos limites</h3>
    <ul>
      <li>Un faux texte qui invente sa source, son auteur, sa date et son lien trompe le registre des sources. Les vérifications publiées restent la meilleure parade.</li>
      <li>Dans le corpus d'entraînement, les textes « faux » incluent de la satire : le Perroquet confond parfois humour et mensonge.</li>
      <li>Les poids AHP reflètent les choix de notre équipe. Nous les publions pour que tu puisses les contester.</li>
      <li>Le greffier et le Perroquet peuvent se tromper : c'est pour cela que l'IA ne pèse que 5,6 % du verdict.</li>
    </ul>`;

  function openModal(title, content) {
    ui.modalTitle.textContent = title;
    if (typeof content === "string") ui.modalBody.innerHTML = content;
    else ui.modalBody.replaceChildren(content);
    ui.modal.showModal();
  }
  ui.modalClose.addEventListener("click", () => ui.modal.close());
  ui.modal.addEventListener("click", (e) => { if (e.target === ui.modal) ui.modal.close(); });
  ui.btnReglement.addEventListener("click", () => openModal("Le Règlement de la Bibliothèque", REGLEMENT));
  ui.btnPerroquet.addEventListener("click", () => {
    const wrap = h("div", {}, probesCard(), perroquetBox());
    openModal("Minerve contre le Perroquet", wrap);
  });

  // ---------- the story ----------
  async function explainRegisters() {
    setPanel(registersCard());
    await say("Je ne crois personne sur parole. Pour chaque nouvelle, je consulte six registres, et chacun me rend un score.");
    await say("Le plus lourd est le registre des vérifications : si des journalistes ont déjà enquêté, leur travail compte pour beaucoup.");
    await say("Viennent ensuite les sources, la logique, les chiffres et le ton. Et enfin le Perroquet, une IA… que j'écoute à peine. Je t'expliquerai pourquoi.");
    await say("Puis mes calculs délibèrent vingt mille fois. Si même le pire scénario reste au-dessus de 60, la nouvelle rejoint les Rayons du Savoir. Si même le meilleur reste sous 40, elle part en Enfer. Entre les deux : la Réserve.");
  }

  async function intro() {
    setPanel();
    await say("Ah. Te voilà enfin, voyageur.");
    await say("Je suis Minerve, gardienne de la Bibliothèque. On dit que la chouette de Minerve ne prend son envol qu'à la tombée de la nuit… et la Nuit vient de commencer.");
    await say("Tu reviens de 2046, n'est-ce pas ? Ta valise s'est ouverte en route : vingt ans de nouvelles sont éparpillées sur mon parquet.");
    await say("Le problème, c'est que l'IA obscure qui t'a envoyé là-bas y a glissé des faux. Avant d'exposer quoi que ce soit au musée, il faut trier le vrai du faux.");
  }

  async function exitScene() {
    setPanel();
    await say("Le passé est rangé. Mais le présent, lui, n'est pas encore écrit : en 2026, l'avenir se joue encore.");
    await say("Va. Et n'oublie pas ce que je t'ai appris sur le doute.");
    window.location.href = "/#present";
  }

  async function main() {
    await loadData();
    await intro();
    let first = true;
    for (;;) {
      const choice = await ask(first ? "Par où veux-tu commencer ?" : "Que fait-on maintenant ?", [
        { label: "Juger une coupure", value: "clip" },
        { label: "Te soumettre mon propre texte", value: "own" },
        { label: "Comment tu juges ?", value: "how" },
        { label: "Minerve contre le Perroquet", value: "parrot" },
        { label: "Lire le Règlement", value: "rules" },
        ...(first ? [] : [{ label: "Quitter la Bibliothèque (vers 2026)", value: "exit" }]),
      ]);
      first = false;
      if (choice === "how") { await explainRegisters(); continue; }
      if (choice === "parrot") { await perroquetScene(); continue; }
      if (choice === "rules") { openModal("Le Règlement de la Bibliothèque", REGLEMENT); continue; }
      if (choice === "exit") { await exitScene(); return; }

      let clip = null, text = null;
      if (choice === "clip" && clippings.length) {
        type("Choisis une coupure sur le parquet.");
        ui.next.hidden = true;
        const picked = await pickClipping();
        if (picked === "own") text = await writeOwn(); else { clip = picked; text = clip.texte; }
      } else {
        type("Écris ou colle ton texte dans le cadre.");
        ui.next.hidden = true;
        text = await writeOwn();
      }
      if (!text) continue;
      await judge(text, clip);
    }
  }

  main();
})();
