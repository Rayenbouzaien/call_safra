"""Le livre de comptes (C4): checks the quantities a text puts forward.

Dates are the sources register's business, so a past year or a day of the month
is not counted here. A year after the present is: a « souvenir du futur » stated
as fact cannot be checked.
"""
import os
import re

PRESENT_YEAR = int(os.environ.get("PRESENT_YEAR", "2026"))

_MONTHS = r"(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)"
_PERCENT = re.compile(r"(?<![\d.,])(\d+(?:[.,]\d+)?)\s?%")
_YEAR = re.compile(r"(?<![\d.,])(1[5-9]\d\d|2[0-1]\d\d)(?!\d|[.,]\d|\s?%)")
_DAY = re.compile(rf"(?<![\d.,])\d{{1,2}}(?:er)?\s+{_MONTHS}", re.I)
_NUMBER = re.compile(r"(?<![\w.,])\d+(?:[  .]\d{3})*(?:,\d+)?(?!\w|[.,]\d|\s?%)")
_GROWTH = re.compile(r"(hausse|augment|croissance|progress|plus)\w*\W*\w*\s*$", re.I)


def analyse_chiffres(text: str) -> dict:
    pieces: list[dict] = []
    taken: list[tuple[int, int]] = [m.span() for m in _DAY.finditer(text)]

    def free(span: tuple[int, int]) -> bool:
        s, e = span
        return not any(s < te and ts < e for ts, te in taken)

    for m in _PERCENT.finditer(text):
        value = float(m.group(1).replace(",", "."))
        ok = value <= 100 or bool(_GROWTH.search(text[max(0, m.start() - 40):m.start()]))
        taken.append(m.span())
        pieces.append({"start": m.start(), "end": m.end(), "registre": "C4", "type": "chiffre", "ok": ok,
                       "raison": "Pourcentage plausible." if ok else "Un pourcentage au-dessus de 100 % pour une part : impossible."})

    for m in _YEAR.finditer(text):
        if not free(m.span()):
            continue
        taken.append(m.span())
        year = int(m.group(1))
        if year > PRESENT_YEAR:
            pieces.append({"start": m.start(), "end": m.end(), "registre": "C4", "type": "chiffre", "ok": False,
                           "raison": f"{year} n'est pas encore arrivé : un souvenir du futur ne se vérifie pas."})

    for m in _NUMBER.finditer(text):
        if not free(m.span()):
            continue
        taken.append(m.span())
        pieces.append({"start": m.start(), "end": m.end(), "registre": "C4", "type": "chiffre", "ok": True,
                       "raison": "Chiffre relevé : à recouper avec la source."})

    passed = sum(p["ok"] for p in pieces)
    return {"k": passed, "n": len(pieces), "pieces": pieces, "futur": any(not p["ok"] and "arrivé" in p["raison"] for p in pieces)}
