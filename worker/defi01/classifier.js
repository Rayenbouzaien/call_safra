// Le Perroquet, part 1: TF-IDF + logistic regression trained on FrenchFakeNewsDetector
// (port of classifier.py). The trained weights come from scripts/export-defi01-model.py,
// so this file only reproduces scikit-learn's preprocessing and scoring.
import { MODEL } from "./data.js";

const W = "[\\p{L}\\p{N}_]";
// Python regex → JavaScript: \b and \d are Unicode-aware in Python, ASCII-only in JavaScript.
const toJs = (src) => src
  .replaceAll("\\b", `(?:(?<=${W})(?!${W})|(?<!${W})(?=${W}))`)
  .replaceAll("\\d", "\\p{Nd}");
const ARTIFACTS = MODEL.artifacts.map((a) => new RegExp(toJs(a), "gu"));
// scikit-learn's default token_pattern (?u)\b\w\w+\b: every run of two or more word characters.
const TOKEN = new RegExp(`${W}{2,}`, "gu");

const VOCAB = new Map();
MODEL.terms.forEach(([term, idf, coef]) => VOCAB.set(term, { idf, coef }));

function clean(s) {
  let out = String(s).toLowerCase();
  for (const rx of ARTIFACTS) out = out.replace(rx, " ");
  return out;
}

/** TF-IDF row of a text: Map term → weight (sublinear tf, l2-normalised), vocabulary terms only. */
function vectorise(text) {
  const tokens = clean(text).match(TOKEN) || [];
  const counts = new Map();
  const add = (term) => {
    if (VOCAB.has(term)) counts.set(term, (counts.get(term) || 0) + 1);
  };
  tokens.forEach(add);
  for (let i = 0; i + 1 < tokens.length; i += 1) add(`${tokens[i]} ${tokens[i + 1]}`);

  const row = new Map();
  let norm = 0;
  for (const [term, n] of counts) {
    const v = (1 + Math.log(n)) * VOCAB.get(term).idf;
    row.set(term, v);
    norm += v * v;
  }
  norm = Math.sqrt(norm);
  if (norm > 0) for (const [term, v] of row) row.set(term, v / norm);
  return row;
}

export function pFake(text) {
  let z = MODEL.intercept;
  for (const [term, v] of vectorise(text)) z += v * VOCAB.get(term).coef;
  return 1 / (1 + Math.exp(-z));
}

/** Words of this text that pushed the parrot most towards 'fake' and towards 'real'. */
export function topWords(text, n = 4) {
  const contrib = [...vectorise(text)].map(([term, v]) => [term, v * VOCAB.get(term).coef]);
  contrib.sort((a, b) => a[1] - b[1]);
  return {
    vers_faux: contrib.slice().reverse().slice(0, n).filter(([, c]) => c > 0).map(([t]) => t),
    vers_vrai: contrib.slice(0, n).filter(([, c]) => c < 0).map(([t]) => t),
  };
}

export function accuracy() {
  return MODEL.accuracy;
}
