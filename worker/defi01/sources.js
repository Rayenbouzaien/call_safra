// Le registre des sources (C2) when the greffier (LLM) is unavailable: the same six-item
// checklist, detected with patterns (port of sources.py).
import { vagueAttributionSpans } from "./signals.js";
import { B_BEFORE, W } from "./textutil.js";

const MONTHS = "(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)";
const UPPER = "[A-ZÀ-ÖØ-Þ]";
const VERBS = "(?:déclaré|affirmé|indiqué|précisé|expliqué|salué|estimé|souligné|annoncé|assuré)";
// Python's \b before a word: not preceded by a word character (the following one is always a word character here).
const B = B_BEFORE;

const CHECKS = {
  source_named: new RegExp(`${B}(?:[Ss]elon|[Dd]['’]après)\\s+(?:l[ae]\\s+|les\\s+|l['’])?${UPPER}${W}+|\\((?:AFP|Reuters|AP)\\)`, "u"),
  author: new RegExp(`${B}[Pp]ar\\s+${UPPER}[a-zà-ÿ]+\\s+${UPPER}[a-zà-ÿ]+`, "u"),
  date: new RegExp(`${B}\\d{1,2}(er)?\\s+${MONTHS}(?!${W})|${B}\\d{1,2}/\\d{1,2}/\\d{2,4}(?!${W})|${B}(en|depuis|le)\\s+(1[5-9]\\d\\d|20\\d\\d)(?!${W})`, "iu"),
  place: new RegExp(`${B}(?:à|au|aux|en|du|depuis|de)\\s+(?:l['’])?${UPPER}[a-zà-ÿ\\-]+`, "u"),
  link: /https?:\/\/\S+/u,
  quote_attributed: new RegExp(`[«"][^»"]{8,}[»"]\\s*,?\\s*(?:a|ont)\\s+${VERBS}|(?:a|ont)\\s+${VERBS}\\s*:?\\s*[«"]`, "u"),
};

export function checklist(text) {
  // « selon des experts » does not count: the pattern requires a capitalised name after « selon ».
  return Object.fromEntries(Object.entries(CHECKS).map(([name, rx]) => [name, rx.test(text)]));
}

const LABELS = {
  source_named: "une source nommée", author: "un auteur", date: "une date",
  place: "un lieu", link: "un lien", quote_attributed: "une citation attribuée",
};

export function missingLabels(found) {
  return Object.entries(found).filter(([, v]) => !v).map(([k]) => LABELS[k]);
}

export function vaguePieces(text) {
  return vagueAttributionSpans(text).slice(0, 4).map(([start, end]) => ({
    start, end, registre: "C2", type: "sans_source", raison: "Attribution vague : qui exactement ?",
  }));
}
