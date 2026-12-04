// The research corner: Minerve's six registers, the jury, the Perroquet and the rules.
// Ported from the first version of the game; the narration now goes through Dialogue.
import { API, h, fmt, pct, postJSON, reducedMotion } from "./util.js";
import { PROBES, REGISTRES, REGLEMENT } from "./content.js";
import { mathsPanel, labPanel } from "./maths.js";

const TYPE_LABEL = { manipulation: "Manipulation", sans_source: "Sans source", chiffre: "Chiffre", sophisme: "Sophisme" };
const TYPE_COLOR = { manipulation: "#f7d4d4", sans_source: "#fde2c3", chiffre: "#dbe6fb", sophisme: "#e8dcf7" };
const SHELF_TEXT = {
  fiable: "Fiable au-delà du doute raisonnable",
  doute: "Doute raisonnable",
  intox: "Intox probable",
};

export function createVerifier({ dialogue, owl, sound }) {
  const filed = new Set();
  let accuracy = null;
  let boxCount = 0;
  let lastData = null;

  async function loadHealth() {
    try {
      const r = await fetch(API + "/api/health");
      if (r.ok) {
        const d = await r.json();
        accuracy = d.perroquet_precision;
        return d;
      }
    } catch (_) { /* offline */ }
    return null;
  }

  function registersCard() {
    return h("div", { class: "card" },
      h("h3", {}, "Les six registres de Minerve"),
      h("p", { class: "muted" }, "Chaque registre fait des contrôles et rend un score. Les poids viennent de la méthode AHP : on compare les registres deux à deux et la matrice donne les poids (ratio de cohérence 0,014)."),
      h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, "Registre"), h("th", {}, "Sa question"), h("th", {}, "Poids"))),
        h("tbody", {}, REGISTRES.map(([, nom, q, w]) => h("tr", {}, h("td", {}, nom), h("td", {}, q), h("td", {}, pct(w)))))));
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

  function resultsPanel(pane, text, data, title) {
    const names = Object.fromEntries(data.registres.map((r) => [r.id, r.nom]));
    const info = h("p", { class: "piece-info", "aria-live": "polite" }, data.pieces.length
      ? "Survole ou sélectionne une pièce surlignée pour lire la remarque."
      : "Aucune pièce à conviction relevée dans ce texte.");
    const dossier = h("p", { class: "dossier" }, highlighted(text, data.pieces));
    const showPiece = (e) => {
      const m = e.target.closest("mark");
      if (!m) return;
      const p = data.pieces.find((x) => x.id === m.dataset.piece);
      if (p) info.textContent = `${p.id} · ${names[p.registre]} · ${p.raison}`;
    };
    dossier.addEventListener("mouseover", showPiece);
    dossier.addEventListener("focusin", showPiece);

    const cards = {};
    const registres = h("div", { class: "registres" }, data.registres.map((r) => {
      const color = r.score == null ? "#b9a98a" : r.score >= 0.7 ? "var(--ok)" : r.score >= 0.4 ? "var(--amber)" : "var(--red)";
      const meter = h("span", { style: `background:${color}` });
      const k = fmt(r.k, Number.isInteger(r.k) ? 0 : 1), n = fmt(r.n, Number.isInteger(r.n) ? 0 : 1);
      const card = h("article", { class: `registre${r.absent ? " absent" : ""}` },
        h("div", { class: "head" }, h("span", {}, r.nom), h("span", { class: "weight" }, r.absent ? "se retire" : `poids ${pct(r.poids_effectif)}`)),
        h("div", { class: "meter" }, meter),
        h("div", { class: "score" }, r.absent ? "Aucun contrôle possible" : `${k} sur ${n} contrôles favorables · score ${fmt(r.score, 2)}`),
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
      const bar = h("div", { style: `background:${i * 4 < 40 ? "#d98f8f" : i * 4 < 60 ? "#e2b85c" : "#7fbf93"}` });
      bar.dataset.height = `${Math.round((100 * count) / peak)}%`;
      histo.append(bar);
      return bar;
    });
    const band = h("div", { class: "band", style: "left:50%;width:0" });
    const median = h("div", { class: "median", style: "left:50%;opacity:0" });
    const scale = h("div", { class: "scale", "aria-hidden": "true" }, h("div", { class: "z1" }), h("div", { class: "z2" }), h("div", { class: "z3" }), band, median);

    const present = data.registres.filter((r) => !r.absent);
    const strongest = [...present].sort((a, b) => b.contribution - a.contribution)[0];
    const weakest = [...present].sort((a, b) => a.score - b.score)[0];
    const absent = data.registres.filter((r) => r.absent).map((r) => r.nom.toLowerCase());
    const why = h("div", { class: "why", hidden: true },
      h("strong", {}, "Pourquoi ce verdict ? "),
      strongest ? `Le registre qui a le plus pesé : ${strongest.nom.toLowerCase()} (${fmt(strongest.contribution, 1)} points sur ${fmt(100 * strongest.poids_effectif, 1)} possibles). ` : "",
      weakest ? `Le plus défavorable : ${weakest.nom.toLowerCase()} (score ${fmt(weakest.score, 2)}). ` : "",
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
      dialogue.skipping = true;
      skip.disabled = true;
      dialogue.advance();
    });

    pane.replaceChildren(
      h("div", { class: "card" },
        h("h3", {}, title),
        dossier, info,
        h("div", { class: "legend" }, Object.entries(TYPE_LABEL).map(([k, v]) => h("span", {}, h("i", { style: `background:${TYPE_COLOR[k]}` }), v))),
        notices.length ? h("div", { class: "notice" }, notices.join(" ")) : null,
        h("div", { class: "row" }, skip)),
      h("div", { class: "card" }, h("h3", {}, "Les registres témoignent"), registres),
      h("div", { class: "card" },
        h("h3", {}, "Le jury délibère"),
        h("div", { class: "jury-grid" }, stamp, h("div", {}, indexBig, h("div", { class: "muted" }, "indice de fiabilité sur 100"))),
        histo, scale,
        h("div", { class: "scale-labels", "aria-hidden": "true" }, h("span", {}, "0 · L'Enfer"), h("span", {}, "40"), h("span", {}, "60"), h("span", {}, "Les Rayons · 100")),
        h("p", { class: "muted" }, "Le jury tire 20 000 scénarios : chaque registre selon sa loi Beta, les poids selon une loi de Dirichlet."),
        why));
    const cahier = mathsPanel(data);
    cahier.hidden = true;
    pane.append(cahier);
    pane.scrollTop = 0;
    const smooth = reducedMotion ? "auto" : "smooth";

    return {
      activate(id) {
        for (const c of Object.values(cards)) c.card.classList.remove("active");
        const c = cards[id];
        if (!c) return;
        c.card.classList.add("active");
        c.meter.style.width = c.score == null ? "0" : `${Math.round(100 * c.score)}%`;
        c.card.scrollIntoView({ block: "nearest", behavior: smooth });
      },
      fillAll() {
        for (const c of Object.values(cards)) {
          c.meter.style.width = c.score == null ? "0" : `${Math.round(100 * c.score)}%`;
          c.card.classList.remove("active");
        }
      },
      deliberate() {
        bars.forEach((b) => { b.style.height = b.dataset.height; });
        band.style.left = `${data.lo}%`;
        band.style.width = `${Math.max(1, data.hi - data.lo)}%`;
        median.style.left = `${data.index}%`;
        median.style.opacity = "1";
        histo.scrollIntoView({ block: "nearest", behavior: smooth });
      },
      verdict() {
        stamp.className = `stamp ${data.verdict}`;
        stamp.replaceChildren(SHELF_TEXT[data.verdict], h("small", {}, data.shelf));
        indexBig.textContent = fmt(data.index, 1);
        indexBig.setAttribute("aria-label", `Indice de fiabilité ${fmt(data.index, 1)} sur 100, entre ${fmt(data.lo, 1)} et ${fmt(data.hi, 1)}`);
        why.hidden = false;
        skip.hidden = true;
        cahier.hidden = false;
      },
      showMaths() { cahier.scrollIntoView({ block: "start", behavior: smooth }); },
    };
  }

  async function analyse(text, cacheId) {
    try {
      return { data: await postJSON("/api/analyse", { text }), cached: false };
    } catch (err) {
      if (cacheId) {
        try {
          const c = await fetch(`cache/${cacheId}.json`);
          if (c.ok) return { data: await c.json(), cached: true };
        } catch (_) { /* no cache either */ }
      }
      throw err;
    }
  }

  // Fetches the analysis of one item (falls back to the archived demo analysis when offline).
  async function analyseItem(item) {
    const { data, cached } = await analyse(item.text, item.cache);
    if (cached) data.messages = ["Dossier archivé : le serveur ne répond pas, Minerve lit une analyse enregistrée.", ...(data.messages || [])];
    lastData = data;
    return data;
  }

  // The full written file of a verdict, all panels filled, no narration.
  function showResults(pane, item, data) {
    const view = resultsPanel(pane, item.text, data, item.title);
    view.fillAll();
    view.deliberate();
    view.verdict();
    pane.scrollTop = 0;
    return view;
  }

  // Rewards the first verification of a text; returns true when sabliers were earned.
  function file(item) {
    const key = item.text.slice(0, 200);
    if (filed.has(key)) return false;
    filed.add(key);
    window.Sabliers?.earn(5, `Texte classé : ${item.title}`, "passe");
    sound.chime();
    return true;
  }

  function writeOwn(pane) {
    return new Promise((resolve) => {
      const area = h("textarea", { id: "own-text", "aria-describedby": "own-help", placeholder: "Colle ou écris ici le texte à vérifier (au moins 8 mots)." });
      const error = h("p", { class: "notice", hidden: true, role: "alert" });
      const submit = h("button", { type: "button", class: "btn" }, "Confier à Minerve");
      submit.addEventListener("click", () => {
        const text = area.value.trim();
        const n = text.split(/\s+/).filter(Boolean).length;
        if (n < 8) { error.textContent = "Il me faut au moins 8 mots pour constituer un dossier."; error.hidden = false; area.focus(); return; }
        if (n > 2000) { error.textContent = "C'est trop long : 2 000 mots au maximum."; error.hidden = false; area.focus(); return; }
        resolve(text);
      });
      pane.replaceChildren(h("div", { class: "card" },
        h("h3", {}, h("label", { for: "own-text" }, "Ton propre texte")),
        h("p", { id: "own-help", class: "muted" }, "Un article, un post, une rumeur… ou un souvenir rapporté de 2046. En français, jusqu'à 2 000 mots."),
        area, error, h("div", { class: "row" }, submit)));
      area.focus();
    });
  }

  function probesCard() {
    const acc = accuracy != null ? pct(accuracy) : "93,4 %";
    return h("div", { class: "card" },
      h("h3", {}, "Minerve contre le Perroquet"),
      h("p", {}, `Le Perroquet automate est un classifieur (TF-IDF et régression logistique) entraîné sur le corpus FrenchFakeNewsDetector. À son examen, il obtient ${acc} de bonnes réponses. Voici ce qu'il pense de quatre phrases :`),
      h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, "Phrase testée"), h("th", {}, "En réalité"), h("th", {}, "Le Perroquet dit « faux » à"))),
        h("tbody", {}, PROBES.map(([p, real, v]) => h("tr", {}, h("td", {}, p), h("td", {}, real), h("td", {}, h("strong", {}, `${v} %`)))))));
  }

  function perroquetBox() {
    const uid = ++boxCount;
    const a = h("textarea", { id: `perroquet-a-${uid}`, style: "min-height:100px" }, "L'Empire State Building est frappé par la foudre en moyenne 23 fois par an, selon le service météorologique national américain.");
    const b = h("textarea", { id: `perroquet-b-${uid}`, style: "min-height:100px" }, "INCROYABLE !!! L'Empire State Building se fait FOUDROYER 23 fois par an, selon le service météo américain !!! Personne n'en parle, partagez avant que ça disparaisse !");
    const outA = h("p", { class: "muted", "aria-live": "polite" });
    const outB = h("p", { class: "muted", "aria-live": "polite" });
    const verdict = h("p", { class: "notice", hidden: true, "aria-live": "polite" });
    let lastA = null, lastB = null;

    async function listen(area, out, slot) {
      out.textContent = "Le Perroquet écoute…";
      try {
        const d = await postJSON("/api/perroquet", { text: area.value });
        const p = Math.round(100 * d.p_faux);
        out.textContent = `Le Perroquet : ${p} % de risque que ce soit faux.${d.mots.vers_faux.length ? ` Mots qui l'inquiètent : ${d.mots.vers_faux.join(", ")}.` : ""}`;
        if (slot === "a") lastA = p; else lastB = p;
        if (lastA != null && lastB != null) {
          const gap = Math.abs(lastA - lastB);
          verdict.hidden = false;
          verdict.textContent = gap >= 25
            ? `Pris en flagrant délit : le Perroquet a changé d'avis de ${gap} points pour un simple changement de ton. Les faits, eux, n'ont pas bougé.`
            : `Cette fois le Perroquet a tenu bon (${gap} points d'écart). Essaie un ton plus extrême.`;
          if (gap >= 25) owl.react("surprised");
        }
      } catch (_) {
        out.textContent = "Le Perroquet ne répond pas (serveur injoignable).";
      }
    }

    async function rewrite(style) {
      outB.textContent = "Le greffier réécrit le texte sans toucher aux faits…";
      try {
        b.value = (await postJSON("/api/reecrire", { text: a.value, style })).texte;
        lastB = null;
        await listen(b, outB, "b");
      } catch (_) {
        outB.textContent = "Le greffier ne peut pas réécrire sans clé d'IA : écris toi-même l'autre version dans la seconde case, avec les mêmes faits.";
      }
    }

    return h("div", { class: "card" },
      h("h3", {}, "À toi de le coincer"),
      h("p", { class: "muted" }, "Deux versions des mêmes faits. Fais parler le Perroquet sur chacune."),
      h("label", { for: a.id }, h("strong", {}, "Version A")), a,
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onclick: () => listen(a, outA, "a") }, "Écouter le Perroquet"),
        h("button", { type: "button", class: "btn secondary", onclick: () => rewrite("billet_indigne") }, "Réécrire A en billet indigné"),
        h("button", { type: "button", class: "btn secondary", onclick: () => rewrite("depeche") }, "Réécrire A en dépêche")),
      outA,
      h("label", { for: b.id }, h("strong", {}, "Version B")), b,
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => listen(b, outB, "b") }, "Écouter le Perroquet")),
      outB, verdict);
  }

  async function perroquetScene(pane, token) {
    const say = (t) => dialogue.say(t, { token });
    pane.replaceChildren(probesCard(), perroquetBox());
    await say("Voici le Perroquet automate. C'est une IA : il a lu des milliers d'articles en français et il répète ce qu'il a appris.");
    await say(`À son examen, il obtient ${accuracy != null ? pct(accuracy) : "93,4 %"} de bonnes réponses. Impressionnant, n'est-ce pas ?`);
    await say("Regarde pourtant le tableau. Une fausse information écrite comme une dépêche : il la croit vraie. Un fait vrai raconté avec colère : il le croit faux à 98 %.");
    await say("Il ne juge pas les faits, il juge la manière de parler. Voilà pourquoi il ne pèse que 5,6 % de ma décision. Essaie de le piéger toi-même.");
  }

  function reglement(pane) {
    const body = h("div", { class: "card reglement" });
    body.innerHTML = REGLEMENT;
    pane.replaceChildren(body);
  }

  async function labScene(pane, token) {
    pane.replaceChildren(labPanel(lastData));
    await dialogue.say("Mon laboratoire. Ici, tu changes les entrées et mes calculs se refont devant toi.", { token });
    await dialogue.say("Bouge k et n : tu vois la loi Beta se resserrer quand les preuves s'accumulent. Change un jugement de Saaty : les poids, le ratio de cohérence et le dernier verdict se recalculent.", { token });
  }

  return { loadHealth, registersCard, analyseItem, showResults, file, writeOwn, perroquetScene, reglement, labScene };
}
