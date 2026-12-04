// Runs every register on a text and asks the jury for a verdict (port of pipeline.py).
// The output shape is the contract in the developer briefs (section 2).
import * as classifier from "./classifier.js";
import * as factcheck from "./factcheck.js";
import * as fusion from "./fusion.js";
import * as llm from "./llm.js";
import * as logic from "./logic.js";
import { analyseChiffres } from "./numbers.js";
import { analyseTon } from "./signals.js";
import { checklist, missingLabels, vaguePieces } from "./sources.js";
import { round, splitWords, strip } from "./textutil.js";

const NOMS = {
  C1: "Le registre des vérifications",
  C2: "Le registre des sources",
  C3: "Le traité de logique",
  C4: "Le livre de comptes",
  C5: "Le manuel de rhétorique",
  C6: "Le Perroquet",
};
const SIGNAL_LABELS = {
  majuscules: "des majuscules", ponctuation: "une ponctuation qui s'emballe",
  urgence: "de l'urgence", emotion: "des mots chargés d'émotion",
  absolus: "des absolus", clickbait: "des formules d'appât",
};
const PRIORITY = { sophisme: 0, manipulation: 1, sans_source: 2, chiffre: 3 };
const VOTE_VALUE = { fiable: 1.0, douteux: 0.5, faux: 0.0 };

async function seedOf(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new DataView(digest).getUint32(0, false);
}

function firstSentence(text, maxWords = 12) {
  const t = strip(text);
  const m = /(?<=[.!?])\s/u.exec(t);
  const sentence = m ? t.slice(0, m.index) : t;
  return splitWords(sentence).slice(0, maxWords).join(" ");
}

function join(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

const sortedUnique = (items) => [...new Set(items)].sort();

function mergePieces(pieces) {
  const kept = [];
  const ordered = [...pieces].sort((a, b) => (PRIORITY[a.type] - PRIORITY[b.type]) || (a.start - b.start));
  for (const p of ordered) {
    if (kept.some((q) => p.start < q.end && q.start < p.end)) continue;
    kept.push(p);
  }
  kept.sort((a, b) => a.start - b.start);
  kept.forEach((p, i) => {
    p.id = `P${i + 1}`;
    delete p.ok;
  });
  return kept;
}

export async function analyse(env, text) {
  const messages = [];
  const ton = analyseTon(text);
  const chiffres = analyseChiffres(text, Number(env.PRESENT_YEAR || 2026));
  const pFake = classifier.pFake(text);

  let dossier = null;
  let rejected = 0;
  let votes = [];
  if (llm.available(env)) {
    [[dossier, rejected], votes] = await Promise.all([llm.greffier(env, text), llm.votes(env, text)]);
    if (dossier === null) messages.push("Le greffier (IA) n'a pas répondu : le traité de logique se retire.");
    if (!votes.length) messages.push("Le Perroquet n'a pas répondu : seul son classifieur témoigne.");
  } else {
    messages.push("Mode sans IA : pas de clé GROQ_API_KEY, le greffier et les votes du Perroquet sont absents.");
  }
  const query = dossier?.fact_check_query || firstSentence(text);
  const reviews = await factcheck.search(env, query);
  if (!factcheck.available(env)) messages.push("Pas de clé FACTCHECK_API_KEY : le registre des vérifications se retire.");

  const evidence = {};
  const pieces = [...ton.pieces, ...chiffres.pieces, ...vaguePieces(text)];

  // C1 — published fact-checks
  if (reviews.length) {
    evidence.C1 = [
      reviews.reduce((s, r) => s + r.verdict, 0) * factcheck.OBS_PER_REVIEW,
      reviews.length * factcheck.OBS_PER_REVIEW,
    ];
  }
  // C2 — sources checklist (greffier if available, patterns otherwise)
  const found = dossier ? dossier.sources : checklist(text);
  evidence.C2 = [Object.values(found).filter(Boolean).length, 6];
  // C3 — arguments and logic (needs the greffier)
  let logique = { teste: false, coherent: true, contradiction: [], atomes: {} };
  let fallacies = [];
  if (dossier) {
    const { claims } = dossier;
    fallacies = dossier.fallacies;
    const nClaims = Math.max(claims.length, 1);
    const atoms = Object.fromEntries(dossier.logic.atoms.map((a) => [a.id, a.text]));
    const result = logic.check(dossier.logic.formulas, new Set(Object.keys(atoms)));
    logique = { ...result, atomes: atoms, formules: dossier.logic.formulas.slice(0, 12) };
    const n3 = nClaims + (result.coherent ? 0 : 3);
    evidence.C3 = [Math.max(nClaims - fallacies.length, 0), n3];
    for (const f of fallacies) {
      const info = llm.sophisme(f.type) || { nom: f.type, question: "" };
      pieces.push({
        start: f.span[0], end: f.span[1], registre: "C3", type: "sophisme",
        raison: `${info.nom} : ${info.question}`,
      });
    }
    for (const c of claims) {
      if (c.check_worthy && !c.sourced) {
        pieces.push({
          start: c.span[0], end: c.span[1], registre: "C2",
          type: "sans_source", raison: "Affirmation sans source identifiable.",
        });
      }
    }
  }
  // C4 — numbers
  if (chiffres.n) evidence.C4 = [chiffres.k, chiffres.n];
  // C5 — tone
  evidence.C5 = [ton.k, ton.n];
  // C6 — the parrot: LLM votes + classifier
  const voteSum = votes.reduce((s, v) => s + VOTE_VALUE[v.verdict], 0);
  evidence.C6 = [voteSum + (1 - pFake), votes.length + 1];

  const jury = fusion.deliberate(evidence, await seedOf(text));

  const counts = Object.fromEntries(Object.keys(VOTE_VALUE).map((k) => [k, votes.filter((v) => v.verdict === k).length]));
  const depositions = depositionsOf(jury, ton, chiffres, found, reviews, fallacies, logique, counts, pFake);

  const registres = Object.entries(NOMS).map(([c, nom]) => {
    const r = jury.par_registre[c];
    return {
      id: c, nom, poids: fusion.WEIGHTS[c], absent: !r,
      k: r ? r.k : 0, n: r ? r.n : 0,
      poids_effectif: r ? r.poids_effectif : 0, score: r ? r.score : null,
      contribution: r ? r.contribution : 0, deposition: depositions[c],
    };
  });

  return {
    index: jury.index, lo: jury.lo, hi: jury.hi,
    verdict: jury.verdict, shelf: jury.shelf,
    registres,
    pieces: mergePieces(pieces),
    perroquet: {
      votes: counts, p_faux_classifieur: round(pFake, 3),
      accord: votes.length ? round(Math.max(...Object.values(counts)) / votes.length, 2) : null,
      mots: classifier.topWords(text),
    },
    fact_checks: reviews,
    logique,
    tirages: jury.tirages,
    citations_rejetees: rejected,
    mode: dossier && votes.length ? "complet" : !llm.available(env) ? "sans_ia" : "partiel",
    messages,
  };
}

function level(score) {
  if (score === null || score === undefined) return "absent";
  return score >= 0.7 ? "favorable" : score >= 0.4 ? "mitige" : "defavorable";
}

function depositionsOf(jury, ton, chiffres, found, reviews, fallacies, logique, counts, pFake) {
  const per = jury.par_registre;
  const d = {};

  if (!per.C1) {
    d.C1 = "Aucune vérification publiée sur cette affirmation. Je me retire.";
  } else {
    const n = reviews.length;
    const nFalse = reviews.filter((r) => r.verdict === 0).length;
    const editeurs = join(sortedUnique(reviews.map((r) => r.editeur).filter(Boolean)));
    d.C1 = `${n} vérification(s) publiée(s)${editeurs ? ` par ${editeurs}` : ""} : `
      + `${nFalse} conclu(en)t que c'est faux, ${n - nFalse} que c'est vrai.`;
  }

  const lvl = level(per.C2.score);
  const k2 = Math.trunc(per.C2.k);
  if (lvl === "favorable") {
    d.C2 = `${k2} repères sur 6 : on peut remonter à la source.`;
  } else if (lvl === "mitige") {
    d.C2 = `${k2} repères sur 6. Il manque ${join(missingLabels(found))}. Remonte à la source avant de partager.`;
  } else {
    d.C2 = "Aucune source identifiable. Qui affirme cela ? Le texte ne le dit pas.";
  }

  if (!per.C3) {
    d.C3 = "Sans mon greffier, je ne peux pas examiner les arguments. Je me retire.";
  } else if (!logique.coherent) {
    const atoms = logique.atomes;
    const ids = sortedUnique(logique.contradiction.flatMap((f) => [...f].filter((ch) => ch in atoms)));
    const names = ids.map((a) => atoms[a]);
    d.C3 = names.length
      ? `Ce texte se contredit : « ${join(names)} » ne peuvent pas être vrais ensemble.`
      : "Ce texte se contredit : ses affirmations ne peuvent pas être vraies ensemble.";
  } else if (fallacies.length) {
    const noms = join(sortedUnique(fallacies.map((f) => (llm.sophisme(f.type) || { nom: f.type }).nom.toLowerCase())));
    d.C3 = `J'ai relevé ${fallacies.length} sophisme(s) : ${noms}.`;
  } else {
    d.C3 = `${Math.trunc(per.C3.n)} argument(s) examiné(s), aucun sophisme, aucune contradiction.`;
  }

  if (!per.C4) {
    d.C4 = "Aucun chiffre à vérifier. Je me retire.";
  } else {
    const bad = chiffres.pieces.filter((p) => p.ok === false).map((p) => p.raison);
    d.C4 = bad.length ? bad[0] : `${chiffres.n} chiffre(s) relevé(s), tous plausibles.`;
  }

  if (ton.k >= 5) {
    d.C5 = "Ton neutre. Rien ne te presse ni ne cherche à te faire peur.";
  } else {
    d.C5 = `Je relève ${join(ton.echecs.map((s) => SIGNAL_LABELS[s]))} : ce texte veut que tu réagisses avant de réfléchir.`;
  }

  const pct = Math.round(100 * pFake);
  const nVotes = Object.values(counts).reduce((s, x) => s + x, 0);
  d.C6 = nVotes
    ? `${nVotes} interrogatoires : ${counts.fiable} fiable, ${counts.douteux} douteux, `
      + `${counts.faux} faux. Mon classifieur donne ${pct} % de risque que ce soit faux.`
    : `Ce soir, seul mon classifieur parle : ${pct} % de risque que ce soit faux. Il juge le style plus que les faits.`;
  return d;
}
