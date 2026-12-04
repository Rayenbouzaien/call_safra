// Le traité de logique: parses propositional formulas and tests every truth assignment
// (port of logic.py).
//
// Grammar (lowest to highest precedence): ->, |, &, !, parentheses. Atoms: a..j.
// A tree is an atom string or an array [op, ...children].

const ATOMS = new Set("abcdefghij");

class ParseError extends Error {}

function tokens(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/u.test(c)) {
      i += 1;
    } else if (src.startsWith("->", i)) {
      out.push("->");
      i += 2;
    } else if ("!&|()".includes(c) || ATOMS.has(c)) {
      out.push(c);
      i += 1;
    } else {
      throw new ParseError(`caractère inattendu : ${c}`);
    }
  }
  return out;
}

export function parse(src) {
  const toks = tokens(src);
  let pos = 0;
  const peek = () => (pos < toks.length ? toks[pos] : null);
  const eat = (t = null) => {
    const tok = peek();
    if (tok === null || (t !== null && tok !== t)) throw new ParseError(`attendu ${t || "un symbole"}, trouvé ${tok}`);
    pos += 1;
    return tok;
  };

  function implication() {
    const left = disjunction();
    if (peek() === "->") {
      eat("->");
      return ["->", left, implication()];
    }
    return left;
  }
  function disjunction() {
    let node = conjunction();
    while (peek() === "|") {
      eat("|");
      node = ["|", node, conjunction()];
    }
    return node;
  }
  function conjunction() {
    let node = negation();
    while (peek() === "&") {
      eat("&");
      node = ["&", node, negation()];
    }
    return node;
  }
  function negation() {
    if (peek() === "!") {
      eat("!");
      return ["!", negation()];
    }
    if (peek() === "(") {
      eat("(");
      const node = implication();
      eat(")");
      return node;
    }
    const tok = eat();
    if (!ATOMS.has(tok)) throw new ParseError(`atome attendu, trouvé ${tok}`);
    return tok;
  }

  const tree = implication();
  if (pos !== toks.length) throw new ParseError("symboles en trop");
  return tree;
}

function atomsOf(tree, into = new Set()) {
  if (typeof tree === "string") into.add(tree);
  else for (const t of tree.slice(1)) atomsOf(t, into);
  return into;
}

function evaluate(tree, env) {
  if (typeof tree === "string") return env[tree];
  const [op] = tree;
  if (op === "!") return !evaluate(tree[1], env);
  const a = evaluate(tree[1], env);
  const b = evaluate(tree[2], env);
  if (op === "&") return a && b;
  if (op === "|") return a || b;
  return !a || b;
}

function satisfiable(trees) {
  const all = new Set();
  for (const t of trees) atomsOf(t, all);
  const names = [...all].sort();
  for (let mask = 0; mask < 2 ** names.length; mask += 1) {
    const env = {};
    // Same order as itertools.product([False, True]): the last atom changes fastest.
    names.forEach((n, i) => { env[n] = Boolean(mask & (1 << (names.length - 1 - i))); });
    if (trees.every((t) => evaluate(t, env))) return true;
  }
  return false;
}

function* combinations(items, size, start = 0, prefix = []) {
  if (prefix.length === size) {
    yield prefix;
    return;
  }
  for (let i = start; i < items.length; i += 1) yield* combinations(items, size, i + 1, [...prefix, items[i]]);
}

/** Whether the formulas can all be true, and the smallest subset that cannot. */
export function check(formulas, declared) {
  const parsed = [];
  const rejected = [];
  for (const f of formulas.slice(0, 12)) {
    let tree;
    try {
      tree = parse(f);
    } catch (e) {
      if (!(e instanceof ParseError)) throw e;
      rejected.push(f);
      continue;
    }
    if (![...atomsOf(tree)].every((a) => declared.has(a))) {
      rejected.push(f);
      continue;
    }
    parsed.push([f, tree]);
  }
  if (!parsed.length) return { teste: false, coherent: true, contradiction: [], rejetees: rejected };
  if (satisfiable(parsed.map(([, t]) => t))) return { teste: true, coherent: true, contradiction: [], rejetees: rejected };
  for (let size = 1; size <= Math.min(parsed.length, 5); size += 1) {
    for (const subset of combinations(parsed, size)) {
      if (!satisfiable(subset.map(([, t]) => t))) {
        return { teste: true, coherent: false, contradiction: subset.map(([f]) => f), rejetees: rejected };
      }
    }
  }
  return { teste: true, coherent: false, contradiction: parsed.map(([f]) => f), rejetees: rejected };
}
