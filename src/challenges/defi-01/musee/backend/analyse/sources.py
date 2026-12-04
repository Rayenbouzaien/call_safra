"""Le registre des sources (C2) when the greffier (LLM) is unavailable:
the same six-item checklist, detected with patterns. Less fine than the LLM,
but it keeps the register in court."""
import re

from .signals import vague_attribution_spans

_MONTHS = r"(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)"
_UPPER = r"[A-ZÀ-ÖØ-Þ]"

_VERBS = r"(?:déclaré|affirmé|indiqué|précisé|expliqué|salué|estimé|souligné|annoncé|assuré)"

CHECKS = {
    "source_named": re.compile(rf"\b(?:[Ss]elon|[Dd]['’]après)\s+(?:l[ae]\s+|les\s+|l['’])?{_UPPER}\w+|\((?:AFP|Reuters|AP)\)"),
    "author": re.compile(rf"\b[Pp]ar\s+{_UPPER}[a-zà-ÿ]+\s+{_UPPER}[a-zà-ÿ]+"),
    "date": re.compile(rf"\b\d{{1,2}}(er)?\s+{_MONTHS}\b|\b\d{{1,2}}/\d{{1,2}}/\d{{2,4}}\b|\b(en|depuis|le)\s+(1[5-9]\d\d|20\d\d)\b", re.I),
    "place": re.compile(rf"\b(?:à|au|aux|en|du|depuis|de)\s+(?:l['’])?{_UPPER}[a-zà-ÿ\-]+"),
    "link": re.compile(r"https?://\S+"),
    "quote_attributed": re.compile(rf"[«\"][^»\"]{{8,}}[»\"]\s*,?\s*(?:a|ont)\s+{_VERBS}|(?:a|ont)\s+{_VERBS}\s*:?\s*[«\"]"),
}


def checklist(text: str) -> dict[str, bool]:
    # « selon des experts » does not count: the pattern requires a capitalised name after « selon ».
    return {name: bool(rx.search(text)) for name, rx in CHECKS.items()}


LABELS = {"source_named": "une source nommée", "author": "un auteur", "date": "une date",
          "place": "un lieu", "link": "un lien", "quote_attributed": "une citation attribuée"}


def missing_labels(found: dict[str, bool]) -> list[str]:
    return [LABELS[k] for k, v in found.items() if not v]


def vague_pieces(text: str) -> list[dict]:
    return [{"start": s, "end": e, "registre": "C2", "type": "sans_source",
             "raison": "Attribution vague : qui exactement ?"} for s, e in vague_attribution_spans(text)[:4]]

