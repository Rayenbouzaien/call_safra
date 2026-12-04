"""Le manuel de rhétorique (C5): six tone checks computed in code, no AI."""
import json
import re
from functools import lru_cache
from pathlib import Path

from .textutil import find_term_spans, fold, words

DATA = Path(__file__).resolve().parent.parent / "data"


@lru_cache(maxsize=1)
def lexiques() -> dict:
    with open(DATA / "lexiques.json", encoding="utf-8") as f:
        return json.load(f)


def _spans(folded: str, terms: list[str]) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for t in terms:
        out.extend(find_term_spans(folded, t))
    return out


def analyse_ton(text: str) -> dict:
    lex = lexiques()
    R = lex["regex"]
    folded = fold(text)
    ws = words(text)
    long_words = [w for w in ws if len(w) >= 3 and w.isalpha()]
    n_words = max(len(ws), 1)

    caps_spans = [(m.start(), m.end()) for m in re.finditer(r"\b[A-ZÀ-ÖØ-Þ]{3,}\b", text)]
    caps_ratio = len(caps_spans) / max(len(long_words), 1)
    punct_spans = [(m.start(), m.end()) for m in re.finditer(R["ponctuation_excessive"], text)]
    punct_spans += [(m.start(), m.end()) for m in re.finditer(R["emoji_alerte"], text)]
    urg = _spans(folded, lex["urgence"])
    emo = _spans(folded, lex["emotion"])
    abso = _spans(folded, lex["absolus"])
    click = _spans(folded, lex["clickbait"] + lex["defiance"])

    checks = {
        "majuscules": (caps_ratio > 0.10, caps_spans, "Des MAJUSCULES pour crier plus fort que les faits."),
        "ponctuation": (bool(punct_spans), punct_spans, "Une ponctuation qui s'emballe."),
        "urgence": (len(urg) >= 1, urg, "Une urgence qui pousse à partager sans réfléchir."),
        "emotion": (len(emo) >= 2 or len(emo) / n_words > 1 / 40, emo, "Un mot chargé d'émotion."),
        "absolus": (len(abso) >= 2, abso, "Un absolu : « toujours », « jamais », « tous »…"),
        "clickbait": (len(click) >= 1, click, "Une formule d'appât ou de défiance."),
    }
    failed = [name for name, (fail, _, _) in checks.items() if fail]
    pieces = []
    for name, (fail, spans, reason) in checks.items():
        if not fail:
            continue
        for s, e in spans[:4]:
            pieces.append({"start": s, "end": e, "registre": "C5", "type": "manipulation", "raison": reason})
    return {"k": 6 - len(failed), "n": 6, "echecs": failed, "pieces": pieces}


def vague_attribution_spans(text: str) -> list[tuple[int, int]]:
    return _spans(fold(text), lexiques()["attribution_vague"])
