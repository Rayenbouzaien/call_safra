"""Runs every register on a text and asks the jury for a verdict.

Output shape is the contract in the developer briefs (section 2)."""
import asyncio
import hashlib
import re

import httpx

from . import classifier, factcheck, fusion, llm, logic
from .numbers import analyse_chiffres
from .signals import analyse_ton
from .sources import checklist, missing_labels, vague_pieces

NOMS = {
    "C1": "Le registre des vérifications",
    "C2": "Le registre des sources",
    "C3": "Le traité de logique",
    "C4": "Le livre de comptes",
    "C5": "Le manuel de rhétorique",
    "C6": "Le Perroquet",
}
SIGNAL_LABELS = {"majuscules": "des majuscules", "ponctuation": "une ponctuation qui s'emballe",
                 "urgence": "de l'urgence", "emotion": "des mots chargés d'émotion",
                 "absolus": "des absolus", "clickbait": "des formules d'appât"}
PRIORITY = {"sophisme": 0, "manipulation": 1, "sans_source": 2, "chiffre": 3}
VOTE_VALUE = {"fiable": 1.0, "douteux": 0.5, "faux": 0.0}


def _seed(text: str) -> int:
    return int(hashlib.sha256(text.encode("utf-8")).hexdigest()[:8], 16)


def _first_sentence(text: str, max_words: int = 12) -> str:
    sentence = re.split(r"(?<=[.!?])\s", text.strip(), maxsplit=1)[0]
    return " ".join(sentence.split()[:max_words])


def _join(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " et " + items[-1]


def _merge_pieces(pieces: list[dict]) -> list[dict]:
    kept: list[dict] = []
    for p in sorted(pieces, key=lambda p: (PRIORITY[p["type"]], p["start"])):
        if any(p["start"] < q["end"] and q["start"] < p["end"] for q in kept):
            continue
        kept.append(p)
    kept.sort(key=lambda p: p["start"])
    for i, p in enumerate(kept, 1):
        p["id"] = f"P{i}"
        p.pop("ok", None)
    return kept


async def analyse(text: str) -> dict:
    messages: list[str] = []
    ton = analyse_ton(text)
    chiffres = analyse_chiffres(text)
    p_fake = await asyncio.to_thread(classifier.p_fake, text)

    dossier, rejected, votes = None, 0, []
    async with httpx.AsyncClient() as client:
        if llm.available():
            (dossier, rejected), votes = await asyncio.gather(llm.greffier(client, text), llm.votes(client, text))
            if dossier is None:
                messages.append("Le greffier (IA) n'a pas répondu : le traité de logique se retire.")
            if not votes:
                messages.append("Le Perroquet n'a pas répondu : seul son classifieur témoigne.")
        else:
            messages.append("Mode sans IA : pas de clé GROQ_API_KEY, le greffier et les votes du Perroquet sont absents.")
        query = (dossier or {}).get("fact_check_query") or _first_sentence(text)
        reviews = await factcheck.search(client, query)
        if not factcheck.available():
            messages.append("Pas de clé FACTCHECK_API_KEY : le registre des vérifications se retire.")

    evidence: dict[str, tuple[float, float] | None] = {}
    pieces: list[dict] = list(ton["pieces"]) + list(chiffres["pieces"]) + vague_pieces(text)

    # C1 — published fact-checks
    if reviews:
        evidence["C1"] = (sum(r["verdict"] for r in reviews) * factcheck.OBS_PER_REVIEW,
                          len(reviews) * factcheck.OBS_PER_REVIEW)
    # C2 — sources checklist (greffier if available, patterns otherwise)
    found = dossier["sources"] if dossier else checklist(text)
    evidence["C2"] = (sum(bool(v) for v in found.values()), 6)
    # C3 — arguments and logic (needs the greffier)
    logique = {"teste": False, "coherent": True, "contradiction": [], "atomes": {}}
    fallacies = []
    if dossier:
        claims = dossier["claims"]
        fallacies = dossier["fallacies"]
        n_claims = max(len(claims), 1)
        atoms = {a["id"]: a["text"] for a in dossier["logic"]["atoms"]}
        check = logic.check(dossier["logic"]["formulas"], set(atoms))
        logique = {**check, "atomes": atoms, "formules": list(dossier["logic"]["formulas"][:12])}
        n3 = n_claims + (3 if not check["coherent"] else 0)
        evidence["C3"] = (max(n_claims - len(fallacies), 0), n3)
        for f in fallacies:
            info = llm.sophisme(f["type"]) or {"nom": f["type"], "question": ""}
            pieces.append({"start": f["span"][0], "end": f["span"][1], "registre": "C3", "type": "sophisme",
                           "raison": f"{info['nom']} : {info['question']}"})
        for c in claims:
            if c["check_worthy"] and not c["sourced"]:
                pieces.append({"start": c["span"][0], "end": c["span"][1], "registre": "C2",
                               "type": "sans_source", "raison": "Affirmation sans source identifiable."})
    # C4 — numbers
    if chiffres["n"]:
        evidence["C4"] = (chiffres["k"], chiffres["n"])
    # C5 — tone
    evidence["C5"] = (ton["k"], ton["n"])
    # C6 — the parrot: LLM votes + classifier
    vote_sum = sum(VOTE_VALUE[v["verdict"]] for v in votes)
    evidence["C6"] = (vote_sum + (1 - p_fake), len(votes) + 1)

    jury = fusion.deliberate(evidence, _seed(text))

    counts = {k: sum(v["verdict"] == k for v in votes) for k in VOTE_VALUE}
    depositions = _depositions(evidence, jury, ton, chiffres, found, reviews, fallacies, logique, counts, p_fake)

    registres = []
    for c, nom in NOMS.items():
        r = jury["par_registre"].get(c)
        registres.append({
            "id": c, "nom": nom, "poids": fusion.WEIGHTS[c], "absent": r is None,
            "k": r["k"] if r else 0, "n": r["n"] if r else 0,
            "poids_effectif": r["poids_effectif"] if r else 0, "score": r["score"] if r else None,
            "contribution": r["contribution"] if r else 0, "deposition": depositions[c],
        })

    return {
        "index": jury["index"], "lo": jury["lo"], "hi": jury["hi"],
        "verdict": jury["verdict"], "shelf": jury["shelf"],
        "registres": registres,
        "pieces": _merge_pieces(pieces),
        "perroquet": {"votes": counts, "p_faux_classifieur": round(p_fake, 3),
                      "accord": round(max(counts.values()) / len(votes), 2) if votes else None,
                      "mots": classifier.top_words(text)},
        "fact_checks": reviews,
        "logique": logique,
        "tirages": jury["tirages"],
        "citations_rejetees": rejected,
        "mode": "complet" if dossier and votes else "sans_ia" if not llm.available() else "partiel",
        "messages": messages,
    }


def _level(score: float | None) -> str:
    if score is None:
        return "absent"
    return "favorable" if score >= 0.7 else "mitige" if score >= 0.4 else "defavorable"


def _depositions(evidence, jury, ton, chiffres, found, reviews, fallacies, logique, counts, p_fake) -> dict:
    per = jury["par_registre"]
    d = {}

    if "C1" not in per:
        d["C1"] = "Aucune vérification publiée sur cette affirmation. Je me retire."
    else:
        n = len(reviews)
        n_false = sum(1 for r in reviews if r["verdict"] == 0)
        editeurs = _join(sorted({r["editeur"] for r in reviews if r["editeur"]}))
        d["C1"] = (f"{n} vérification(s) publiée(s){' par ' + editeurs if editeurs else ''} : "
                   f"{n_false} conclu(en)t que c'est faux, {n - n_false} que c'est vrai.")

    lvl = _level(per["C2"]["score"])
    k2 = int(per["C2"]["k"])
    if lvl == "favorable":
        d["C2"] = f"{k2} repères sur 6 : on peut remonter à la source."
    elif lvl == "mitige":
        d["C2"] = f"{k2} repères sur 6. Il manque {_join(missing_labels(found))}. Remonte à la source avant de partager."
    else:
        d["C2"] = "Aucune source identifiable. Qui affirme cela ? Le texte ne le dit pas."

    if "C3" not in per:
        d["C3"] = "Sans mon greffier, je ne peux pas examiner les arguments. Je me retire."
    elif not logique["coherent"]:
        atoms = logique["atomes"]
        names = [atoms[a] for a in sorted({ch for f in logique["contradiction"] for ch in f if ch in atoms})]
        d["C3"] = (f"Ce texte se contredit : « {_join(names)} » ne peuvent pas être vrais ensemble."
                   if names else "Ce texte se contredit : ses affirmations ne peuvent pas être vraies ensemble.")
    elif fallacies:
        noms = _join(sorted({(llm.sophisme(f["type"]) or {"nom": f["type"]})["nom"].lower() for f in fallacies}))
        d["C3"] = f"J'ai relevé {len(fallacies)} sophisme(s) : {noms}."
    else:
        d["C3"] = f"{int(per['C3']['n'])} argument(s) examiné(s), aucun sophisme, aucune contradiction."

    if "C4" not in per:
        d["C4"] = "Aucun chiffre à vérifier. Je me retire."
    else:
        bad = [p["raison"] for p in chiffres["pieces"] if not p.get("ok", True)]
        d["C4"] = bad[0] if bad else f"{chiffres['n']} chiffre(s) relevé(s), tous plausibles."

    if ton["k"] >= 5:
        d["C5"] = "Ton neutre. Rien ne te presse ni ne cherche à te faire peur."
    else:
        signals = _join([SIGNAL_LABELS[s] for s in ton["echecs"]])
        d["C5"] = f"Je relève {signals} : ce texte veut que tu réagisses avant de réfléchir."

    pct = round(100 * p_fake)
    n_votes = sum(counts.values())
    if n_votes:
        d["C6"] = (f"{n_votes} interrogatoires : {counts['fiable']} fiable, {counts['douteux']} douteux, "
                   f"{counts['faux']} faux. Mon classifieur donne {pct} % de risque que ce soit faux.")
    else:
        d["C6"] = f"Ce soir, seul mon classifieur parle : {pct} % de risque que ce soit faux. Il juge le style plus que les faits."
    return d
