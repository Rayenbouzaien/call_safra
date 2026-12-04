"""Le registre des vérifications (C1): looks up published fact-checks with the
Google Fact Check Tools API (claims:search). Without FACTCHECK_API_KEY it returns
nothing and the register withdraws."""
import os

import httpx

from .textutil import fold

URL = "https://factchecktools.googleapis.com/v1alpha1/claims:search"
OBS_PER_REVIEW = 5  # a professional fact-check counts as 5 observations

_FALSE = ("faux", "fausse", "trompeu", "infonde", "intox", "inexact", "false", "misleading", "fake", "incorrect", "pants on fire")
_TRUE = ("vrai", "exact", "correct", "true", "accurate")


def available() -> bool:
    return bool(os.environ.get("FACTCHECK_API_KEY"))


def _rating(text: str) -> int | None:
    t = fold(text or "")
    if any(w in t for w in ("partiellement", "en partie", "mostly", "half", "mixture", "a nuancer")):
        return None
    if any(w in t for w in _FALSE):
        return 0
    if any(w in t for w in _TRUE):
        return 1
    return None


async def search(client: httpx.AsyncClient, query: str) -> list[dict]:
    if not available() or not query.strip():
        return []
    params = {"query": query[:200], "languageCode": "fr", "pageSize": 5, "key": os.environ["FACTCHECK_API_KEY"]}
    try:
        r = await client.get(URL, params=params, timeout=10)
        r.raise_for_status()
        claims = r.json().get("claims", [])
    except (httpx.HTTPError, ValueError):
        return []
    reviews = []
    for c in claims:
        for rev in c.get("claimReview", [])[:1]:
            value = _rating(rev.get("textualRating", ""))
            if value is None:
                continue
            reviews.append({"affirmation": c.get("text", ""), "verdict": value,
                            "note": rev.get("textualRating", ""), "editeur": rev.get("publisher", {}).get("name", ""),
                            "url": rev.get("url", "")})
    return reviews[:4]
