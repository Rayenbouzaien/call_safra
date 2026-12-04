"""Text helpers shared by the analysis steps.

`fold` lowercases and strips accents while keeping exactly one output character
per input character, so positions found in the folded text are valid in the
original text (needed to highlight passages in the UI).
"""
import re
import unicodedata


def _fold_char(c: str) -> str:
    low = c.lower()
    if len(low) != 1:
        low = c
    base = unicodedata.normalize("NFD", low)[0]
    if base in "’‘ʼ`´":
        return "'"
    return base


def fold(text: str) -> str:
    return "".join(_fold_char(c) for c in text)


def find_term_spans(folded: str, term: str) -> list[tuple[int, int]]:
    """Whole-word occurrences of an already-folded term."""
    pattern = r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])"
    return [(m.start(), m.end()) for m in re.finditer(pattern, folded)]


def locate_quote(text: str, quote: str) -> tuple[int, int] | None:
    """Exact position of a quote in the text, tolerant to case, accents and apostrophes."""
    if not quote or not quote.strip():
        return None
    q = quote.strip()
    i = text.find(q)
    if i >= 0:
        return i, i + len(q)
    ft, fq = fold(text), fold(q)
    i = ft.find(fq)
    if i >= 0:
        return i, i + len(fq)
    return None


def words(text: str) -> list[str]:
    return re.findall(r"\w+", text)
