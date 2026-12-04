"""Le traité de logique: parses propositional formulas and tests every truth assignment.

Grammar (lowest to highest precedence): ->, |, &, !, parentheses. Atoms: a..j.
"""
from itertools import combinations, product

ATOMS = set("abcdefghij")


class ParseError(ValueError):
    pass


def _tokens(src: str) -> list[str]:
    out, i = [], 0
    while i < len(src):
        c = src[i]
        if c.isspace():
            i += 1
        elif src.startswith("->", i):
            out.append("->")
            i += 2
        elif c in "!&|()":
            out.append(c)
            i += 1
        elif c in ATOMS:
            out.append(c)
            i += 1
        else:
            raise ParseError(f"caractère inattendu : {c!r}")
    return out


def parse(src: str):
    toks = _tokens(src)
    pos = 0

    def peek():
        return toks[pos] if pos < len(toks) else None

    def eat(t=None):
        nonlocal pos
        tok = peek()
        if tok is None or (t is not None and tok != t):
            raise ParseError(f"attendu {t or 'un symbole'}, trouvé {tok}")
        pos += 1
        return tok

    def implication():
        left = disjunction()
        if peek() == "->":
            eat("->")
            return ("->", left, implication())
        return left

    def disjunction():
        node = conjunction()
        while peek() == "|":
            eat("|")
            node = ("|", node, conjunction())
        return node

    def conjunction():
        node = negation()
        while peek() == "&":
            eat("&")
            node = ("&", node, negation())
        return node

    def negation():
        if peek() == "!":
            eat("!")
            return ("!", negation())
        if peek() == "(":
            eat("(")
            node = implication()
            eat(")")
            return node
        tok = eat()
        if tok not in ATOMS:
            raise ParseError(f"atome attendu, trouvé {tok}")
        return tok

    tree = implication()
    if pos != len(toks):
        raise ParseError("symboles en trop")
    return tree


def _atoms(tree) -> set[str]:
    if isinstance(tree, str):
        return {tree}
    return set().union(*(_atoms(t) for t in tree[1:]))


def _eval(tree, env: dict) -> bool:
    if isinstance(tree, str):
        return env[tree]
    op = tree[0]
    if op == "!":
        return not _eval(tree[1], env)
    a, b = _eval(tree[1], env), _eval(tree[2], env)
    if op == "&":
        return a and b
    if op == "|":
        return a or b
    return (not a) or b


def _satisfiable(trees: list) -> bool:
    names = sorted(set().union(*(_atoms(t) for t in trees))) if trees else []
    for values in product([False, True], repeat=len(names)):
        env = dict(zip(names, values))
        if all(_eval(t, env) for t in trees):
            return True
    return False


def check(formulas: list[str], declared: set[str]) -> dict:
    """Returns whether the formulas can all be true, and the smallest subset that cannot."""
    parsed, rejected = [], []
    for f in formulas[:12]:
        try:
            tree = parse(f)
        except ParseError:
            rejected.append(f)
            continue
        if not _atoms(tree) <= declared:
            rejected.append(f)
            continue
        parsed.append((f, tree))
    if not parsed:
        return {"teste": False, "coherent": True, "contradiction": [], "rejetees": rejected}
    if _satisfiable([t for _, t in parsed]):
        return {"teste": True, "coherent": True, "contradiction": [], "rejetees": rejected}
    for size in range(1, min(len(parsed), 5) + 1):
        for subset in combinations(parsed, size):
            if not _satisfiable([t for _, t in subset]):
                return {"teste": True, "coherent": False, "contradiction": [f for f, _ in subset], "rejetees": rejected}
    return {"teste": True, "coherent": False, "contradiction": [f for f, _ in parsed], "rejetees": rejected}
