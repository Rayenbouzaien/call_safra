// Le livre de comptes (C4): checks the quantities a text puts forward (port of numbers.py).
//
// Dates are the sources register's business, so a past year or a day of the month is not
// counted here. A year after the present is: a « souvenir du futur » stated as fact cannot
// be checked.
import { NOT_W, W } from "./textutil.js";

const MONTHS = "(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)";
const PERCENT = /(?<![\d.,])(\d+(?:[.,]\d+)?)\s?%/gu;
const YEAR = /(?<![\d.,])(1[5-9]\d\d|2[0-1]\d\d)(?!\d|[.,]\d|\s?%)/gu;
const DAY = new RegExp(`(?<![\\d.,])\\d{1,2}(?:er)?\\s+${MONTHS}`, "giu");
const NUMBER = new RegExp(`(?<![\\p{L}\\p{N}_.,])\\d+(?:[  .]\\d{3})*(?:,\\d+)?(?!${W}|[.,]\\d|\\s?%)`, "gu");
const GROWTH = new RegExp(`(hausse|augment|croissance|progress|plus)${W}*${NOT_W}*${W}*\\s*$`, "iu");

export function analyseChiffres(text, presentYear) {
  const pieces = [];
  const taken = [...text.matchAll(DAY)].map((m) => [m.index, m.index + m[0].length]);
  const free = ([s, e]) => !taken.some(([ts, te]) => s < te && ts < e);

  for (const m of text.matchAll(PERCENT)) {
    const span = [m.index, m.index + m[0].length];
    const value = parseFloat(m[1].replace(",", "."));
    const ok = value <= 100 || GROWTH.test(text.slice(Math.max(0, m.index - 40), m.index));
    taken.push(span);
    pieces.push({
      start: span[0], end: span[1], registre: "C4", type: "chiffre", ok,
      raison: ok ? "Pourcentage plausible." : "Un pourcentage au-dessus de 100 % pour une part : impossible.",
    });
  }

  for (const m of text.matchAll(YEAR)) {
    const span = [m.index, m.index + m[0].length];
    if (!free(span)) continue;
    taken.push(span);
    const year = parseInt(m[1], 10);
    if (year > presentYear) {
      pieces.push({
        start: span[0], end: span[1], registre: "C4", type: "chiffre", ok: false,
        raison: `${year} n'est pas encore arrivé : un souvenir du futur ne se vérifie pas.`,
      });
    }
  }

  for (const m of text.matchAll(NUMBER)) {
    const span = [m.index, m.index + m[0].length];
    if (!free(span)) continue;
    taken.push(span);
    pieces.push({
      start: span[0], end: span[1], registre: "C4", type: "chiffre", ok: true,
      raison: "Chiffre relevé : à recouper avec la source.",
    });
  }

  const passed = pieces.filter((p) => p.ok).length;
  return {
    k: passed, n: pieces.length, pieces,
    futur: pieces.some((p) => !p.ok && p.raison.includes("arrivé")),
  };
}
