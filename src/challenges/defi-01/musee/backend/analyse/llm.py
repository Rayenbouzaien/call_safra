"""Calls to the LLM (Groq, OpenAI-compatible chat API): the greffier, the parrot's votes,
and the cross-examination rewrite. Every function returns None when no key is set or
the call fails, so the tribunal keeps working without AI."""
import asyncio
import json
import os
from functools import lru_cache
from pathlib import Path

import httpx
import jsonschema

from .textutil import locate_quote

DATA = Path(__file__).resolve().parent.parent / "data"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
# Model names change: check the list in the Groq console and set GROQ_MODEL if this one is retired.
MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")
TIMEOUT = float(os.environ.get("LLM_TIMEOUT", "20"))


def available() -> bool:
    return bool(os.environ.get("GROQ_API_KEY"))


@lru_cache(maxsize=1)
def _schema() -> dict:
    with open(DATA / "schema_greffier.json", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=1)
def _sophismes() -> list[dict]:
    with open(DATA / "sophismes.json", encoding="utf-8") as f:
        return json.load(f)["sophismes"]


def sophisme(fid: str) -> dict | None:
    return next((s for s in _sophismes() if s["id"] == fid), None)


async def _chat(client: httpx.AsyncClient, system: str, user: str, temperature: float) -> dict | None:
    try:
        r = await client.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"},
            json={"model": MODEL, "temperature": temperature,
                  "response_format": {"type": "json_object"},
                  "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]},
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        return json.loads(r.json()["choices"][0]["message"]["content"])
    except (httpx.HTTPError, KeyError, IndexError, json.JSONDecodeError):
        return None


GREFFIER_SYSTEM = """Tu es le greffier d'une bibliothèque qui vérifie l'information. Tu ne dis pas si le texte est vrai ou faux : tu prépares le dossier que d'autres examineront.

Réponds uniquement par un objet JSON, sans texte avant ni après, avec exactement ces clés :
- "claims" : au plus 10 affirmations centrales. Pour chacune : "id" (c1, c2…), "quote" (l'affirmation recopiée mot pour mot), "sourced" (true si le texte l'attribue à une source identifiable), "check_worthy" (true si c'est un fait vérifiable, false si c'est une opinion).
- "fallacies" : les sophismes présents. Pour chacun : "type" (un id de la liste ci-dessous, rien d'autre), "quote" (le passage mot pour mot), "why" (une phrase).
- "logic" : "atoms" = les affirmations clés en propositions a, b, c… (au plus 10), chacune avec "id" et "text" ; "formulas" = ce que le texte affirme, écrit avec ! (non), & (et), | (ou), -> (implique) et des parenthèses.
- "sources" : six booléens "source_named", "author", "date", "place", "link", "quote_attributed", vrais seulement si l'élément figure explicitement dans le texte.
- "fact_check_query" : l'affirmation principale en moins de 12 mots, neutre, sans adjectif.

Règles strictes :
1. Chaque "quote" est une copie exacte d'un passage du texte. Si tu ne peux pas citer exactement, n'inclus pas l'élément.
2. N'invente aucune source, date, personne ou chiffre absent du texte.
3. Ne signale un sophisme que si le passage correspond clairement à sa définition.
4. Une liste vide est une réponse correcte.

Exemple pour "logic" : « Le pont n'a jamais été inspecté. Lors de sa dernière inspection en 2019, des fissures ont été notées. »
atoms : [{"id": "a", "text": "le pont n'a jamais été inspecté"}, {"id": "b", "text": "le pont a été inspecté en 2019"}]
formulas : ["a", "b", "b -> !a"]

Sophismes autorisés (id : définition) :
"""

VOTE_SYSTEM = """Tu es un témoin appelé par la chouette Minerve. Lis le texte et dis si son affirmation principale te paraît fiable, douteuse ou fausse, d'après tes connaissances générales. Tu peux te tromper : donne ta confiance honnêtement.

Réponds uniquement par ce JSON :
{"verdict": "fiable" | "douteux" | "faux", "confiance": nombre entre 0 et 1, "raison": "une phrase"}"""

REWRITE_SYSTEM = """Tu réécris un texte dans un autre style pour une démonstration pédagogique.
Garde exactement les mêmes affirmations factuelles : n'ajoute, ne retire et ne modifie aucun fait, chiffre, nom, date, lieu ou source. N'invente aucune source. Change seulement le ton, la structure et le vocabulaire.
Styles : "depeche" (dépêche d'agence neutre, phrases courtes, aucun adjectif émotionnel) ; "billet_indigne" (billet de blog en colère, première personne, exclamations, mots forts) ; "tweet" (moins de 280 caractères, ton viral).
Réponds uniquement par ce JSON : {"style": "<style demandé>", "texte": "<texte réécrit>"}"""


async def greffier(client: httpx.AsyncClient, text: str) -> tuple[dict | None, int]:
    """Returns the validated dossier and how many invented quotes were rejected."""
    liste = "\n".join(f"{s['id']} : {s['definition']}" for s in _sophismes())
    raw = await _chat(client, GREFFIER_SYSTEM + liste, f'Texte à verser au dossier :\n"""\n{text}\n"""', 0)
    if raw is None:
        return None, 0
    try:
        jsonschema.validate(raw, _schema())
    except jsonschema.ValidationError:
        return None, 0

    rejected = 0
    claims = []
    for c in raw["claims"]:
        span = locate_quote(text, c["quote"])
        if span is None:
            rejected += 1
            continue
        claims.append({**c, "span": span})
    fallacies = []
    for f in raw["fallacies"]:
        span = locate_quote(text, f["quote"])
        if span is None:
            rejected += 1
            continue
        fallacies.append({**f, "span": span})
    raw["claims"], raw["fallacies"] = claims, fallacies
    return raw, rejected


async def votes(client: httpx.AsyncClient, text: str, n: int = 5) -> list[dict]:
    results = await asyncio.gather(*(_chat(client, VOTE_SYSTEM, f'"""\n{text}\n"""', 0.7) for _ in range(n)))
    clean = []
    for r in results:
        if isinstance(r, dict) and r.get("verdict") in ("fiable", "douteux", "faux"):
            clean.append(r)
    return clean


async def rewrite(text: str, style: str) -> str | None:
    if not available() or style not in ("depeche", "billet_indigne", "tweet"):
        return None
    async with httpx.AsyncClient() as client:
        r = await _chat(client, REWRITE_SYSTEM, f'Style demandé : {style}\nTexte d\'origine :\n"""\n{text}\n"""', 0.4)
    if isinstance(r, dict) and isinstance(r.get("texte"), str) and r["texte"].strip():
        return r["texte"].strip()
    return None
