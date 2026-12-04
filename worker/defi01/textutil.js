// Text helpers shared by the analysis steps (port of backend/analyse/textutil.py).
//
// `fold` lowercases and strips accents while keeping the text's length unchanged, so
// positions found in the folded text are valid in the original text (the UI highlights
// passages with them). Positions are UTF-16 offsets, the unit the browser uses.

// Python's \w and \b are Unicode-aware; JavaScript's are ASCII-only, even with the u flag.
export const W = "[\\p{L}\\p{N}_]";
export const NOT_W = "[^\\p{L}\\p{N}_]";
export const B_BEFORE = `(?<!${W})`;
export const B_AFTER = `(?!${W})`;

const APOSTROPHES = new Set(["’", "‘", "ʼ", "`", "´"]);

function foldChar(c) {
  let low = c.toLowerCase();
  if (low.length !== c.length) low = c;
  const base = String.fromCodePoint(low.normalize("NFD").codePointAt(0));
  if (APOSTROPHES.has(base)) return "'";
  // An astral character stays whole, so the folded text keeps the original's length.
  return base.length === c.length ? base : c;
}

export function fold(text) {
  let out = "";
  for (const c of text) out += foldChar(c);
  return out;
}

export function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
}

/** Whole-word occurrences of an already-folded term: [[start, end], …]. */
export function findTermSpans(folded, term) {
  const rx = new RegExp(`(?<![a-z0-9])${escapeRegex(term)}(?![a-z0-9])`, "g");
  return [...folded.matchAll(rx)].map((m) => [m.index, m.index + m[0].length]);
}

/** Exact position of a quote in the text, tolerant to case, accents and apostrophes. */
export function locateQuote(text, quote) {
  if (typeof quote !== "string" || !quote.trim()) return null;
  const q = quote.trim();
  let i = text.indexOf(q);
  if (i >= 0) return [i, i + q.length];
  const ft = fold(text);
  const fq = fold(q);
  i = ft.indexOf(fq);
  if (i >= 0) return [i, i + fq.length];
  return null;
}

export function words(text) {
  return text.match(new RegExp(`${W}+`, "gu")) || [];
}

/** Python's str.strip(): trims Unicode whitespace. */
export function strip(s) {
  return s.replace(/^\s+|\s+$/gu, "");
}

/** Python's str.split() with no argument. */
export function splitWords(s) {
  const t = strip(s);
  return t ? t.split(/\s+/u) : [];
}

/** round(x, digits). Python rounds exact halves to even; the two can differ by one in the last digit. */
export function round(x, digits = 0) {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}
