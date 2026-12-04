// Le registre des vérifications (C1): looks up published fact-checks with the Google Fact
// Check Tools API (claims:search) (port of factcheck.py). Without FACTCHECK_API_KEY it
// returns nothing and the register withdraws.
import { fold, strip } from "./textutil.js";

const URL_SEARCH = "https://factchecktools.googleapis.com/v1alpha1/claims:search";
export const OBS_PER_REVIEW = 5; // a professional fact-check counts as 5 observations

const FALSE = ["faux", "fausse", "trompeu", "infonde", "intox", "inexact", "false", "misleading", "fake", "incorrect", "pants on fire"];
const TRUE = ["vrai", "exact", "correct", "true", "accurate"];
const MIXED = ["partiellement", "en partie", "mostly", "half", "mixture", "a nuancer"];

export function available(env) {
  return Boolean(env.FACTCHECK_API_KEY);
}

function rating(text) {
  const t = fold(text || "");
  if (MIXED.some((w) => t.includes(w))) return null;
  if (FALSE.some((w) => t.includes(w))) return 0;
  if (TRUE.some((w) => t.includes(w))) return 1;
  return null;
}

export async function search(env, query) {
  if (!available(env) || !strip(query)) return [];
  const params = new URLSearchParams({
    query: [...query].slice(0, 200).join(""), languageCode: "fr", pageSize: "5", key: env.FACTCHECK_API_KEY,
  });
  let claims;
  try {
    const r = await fetch(`${URL_SEARCH}?${params}`, { signal: AbortSignal.timeout(10_000) });
    if (!r.ok) {
      console.warn(`Fact Check: HTTP ${r.status}`);
      return [];
    }
    claims = (await r.json()).claims || [];
  } catch (e) {
    console.warn(`Fact Check: ${e.name}: ${e.message}`);
    return [];
  }
  const reviews = [];
  for (const c of claims) {
    for (const rev of (c.claimReview || []).slice(0, 1)) {
      const value = rating(rev.textualRating || "");
      if (value === null) continue;
      reviews.push({
        affirmation: c.text || "", verdict: value, note: rev.textualRating || "",
        editeur: rev.publisher?.name || "", url: rev.url || "",
      });
    }
  }
  return reviews.slice(0, 4);
}
