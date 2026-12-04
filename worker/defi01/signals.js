// Le manuel de rhétorique (C5): six tone checks computed in code, no AI (port of signals.py).
import { LEXIQUES } from "./data.js";
import { B_AFTER, B_BEFORE, findTermSpans, fold, words } from "./textutil.js";

const CAPS = new RegExp(`${B_BEFORE}[A-ZÀ-ÖØ-Þ]{3,}${B_AFTER}`, "gu");
const ALPHA = /^\p{L}+$/u;

function spans(folded, terms) {
  return terms.flatMap((t) => findTermSpans(folded, t));
}

function matchSpans(rx, text) {
  return [...text.matchAll(rx)].map((m) => [m.index, m.index + m[0].length]);
}

export function analyseTon(text) {
  const lex = LEXIQUES;
  const R = lex.regex;
  const folded = fold(text);
  const ws = words(text);
  const longWords = ws.filter((w) => [...w].length >= 3 && ALPHA.test(w));
  const nWords = Math.max(ws.length, 1);

  const capsSpans = matchSpans(CAPS, text);
  const capsRatio = capsSpans.length / Math.max(longWords.length, 1);
  const punctSpans = [
    ...matchSpans(new RegExp(R.ponctuation_excessive, "gu"), text),
    ...matchSpans(new RegExp(R.emoji_alerte, "gu"), text),
  ];
  const urg = spans(folded, lex.urgence);
  const emo = spans(folded, lex.emotion);
  const abso = spans(folded, lex.absolus);
  const click = spans(folded, [...lex.clickbait, ...lex.defiance]);

  const checks = [
    ["majuscules", capsRatio > 0.10, capsSpans, "Des MAJUSCULES pour crier plus fort que les faits."],
    ["ponctuation", punctSpans.length > 0, punctSpans, "Une ponctuation qui s'emballe."],
    ["urgence", urg.length >= 1, urg, "Une urgence qui pousse à partager sans réfléchir."],
    ["emotion", emo.length >= 2 || emo.length / nWords > 1 / 40, emo, "Un mot chargé d'émotion."],
    ["absolus", abso.length >= 2, abso, "Un absolu : « toujours », « jamais », « tous »…"],
    ["clickbait", click.length >= 1, click, "Une formule d'appât ou de défiance."],
  ];
  const failed = checks.filter(([, fail]) => fail).map(([name]) => name);
  const pieces = [];
  for (const [, fail, sp, reason] of checks) {
    if (!fail) continue;
    for (const [start, end] of sp.slice(0, 4)) {
      pieces.push({ start, end, registre: "C5", type: "manipulation", raison: reason });
    }
  }
  return { k: 6 - failed.length, n: 6, echecs: failed, pieces };
}

export function vagueAttributionSpans(text) {
  return spans(fold(text), LEXIQUES.attribution_vague);
}
