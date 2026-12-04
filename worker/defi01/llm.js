// Calls to the LLM (Groq, OpenAI-compatible chat API): the greffier, the parrot's votes and
// the cross-examination rewrite (port of llm.py). Every function returns null when no key is
// set or the call fails, so the tribunal keeps working without AI.
import { SCHEMA_GREFFIER, SOPHISMES } from "./data.js";
import { locateQuote, strip } from "./textutil.js";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// Model names change: check the list in the Groq console and set GROQ_MODEL if this one is retired.
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

export function available(env) {
  return Boolean(env.GROQ_API_KEY);
}

export function sophisme(fid) {
  return SOPHISMES.find((s) => s.id === fid) || null;
}

const isObject = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** The subset of JSON Schema that schema_greffier.json uses. */
function valid(value, schema) {
  const t = schema.type;
  if (t === "object") {
    if (!isObject(value)) return false;
    if ((schema.required || []).some((k) => !(k in value))) return false;
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (!(k in props)) {
        if (schema.additionalProperties === false) return false;
        continue;
      }
      if (!valid(v, props[k])) return false;
    }
  } else if (t === "array") {
    if (!Array.isArray(value)) return false;
    if (schema.maxItems !== undefined && value.length > schema.maxItems) return false;
    if (schema.items && !value.every((v) => valid(v, schema.items))) return false;
  } else if (t === "string") {
    if (typeof value !== "string") return false;
  } else if (t === "boolean") {
    if (typeof value !== "boolean") return false;
  }
  if (schema.enum && !schema.enum.includes(value)) return false;
  return true;
}

async function chat(env, system, user, temperature) {
  try {
    const r = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.GROQ_MODEL || DEFAULT_MODEL, temperature,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      }),
      signal: AbortSignal.timeout(1000 * Number(env.LLM_TIMEOUT || 20)),
    });
    if (!r.ok) {
      console.warn(`Groq: HTTP ${r.status}`);
      return null;
    }
    const data = await r.json();
    return JSON.parse(data.choices[0].message.content);
  } catch (e) {
    console.warn(`Groq: ${e.name}: ${e.message}`);
    return null;
  }
}

const GREFFIER_SYSTEM = `Tu es le greffier d'une bibliothèque qui vérifie l'information. Tu ne dis pas si le texte est vrai ou faux : tu prépares le dossier que d'autres examineront.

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
`;

const VOTE_SYSTEM = `Tu es un témoin appelé par la chouette Minerve. Lis le texte et dis si son affirmation principale te paraît fiable, douteuse ou fausse, d'après tes connaissances générales. Tu peux te tromper : donne ta confiance honnêtement.

Réponds uniquement par ce JSON :
{"verdict": "fiable" | "douteux" | "faux", "confiance": nombre entre 0 et 1, "raison": "une phrase"}`;

const REWRITE_SYSTEM = `Tu réécris un texte dans un autre style pour une démonstration pédagogique.
Garde exactement les mêmes affirmations factuelles : n'ajoute, ne retire et ne modifie aucun fait, chiffre, nom, date, lieu ou source. N'invente aucune source. Change seulement le ton, la structure et le vocabulaire.
Styles : "depeche" (dépêche d'agence neutre, phrases courtes, aucun adjectif émotionnel) ; "billet_indigne" (billet de blog en colère, première personne, exclamations, mots forts) ; "tweet" (moins de 280 caractères, ton viral).
Réponds uniquement par ce JSON : {"style": "<style demandé>", "texte": "<texte réécrit>"}`;

/** The validated dossier and how many invented quotes were rejected: [dossier | null, rejected]. */
export async function greffier(env, text) {
  const liste = SOPHISMES.map((s) => `${s.id} : ${s.definition}`).join("\n");
  const raw = await chat(env, GREFFIER_SYSTEM + liste, `Texte à verser au dossier :\n"""\n${text}\n"""`, 0);
  if (raw === null || !valid(raw, SCHEMA_GREFFIER)) return [null, 0];

  let rejected = 0;
  const located = (items) => items.flatMap((item) => {
    const span = locateQuote(text, item.quote);
    if (span === null) {
      rejected += 1;
      return [];
    }
    return [{ ...item, span }];
  });
  raw.claims = located(raw.claims);
  raw.fallacies = located(raw.fallacies);
  return [raw, rejected];
}

export async function votes(env, text, n = 5) {
  const results = await Promise.all(
    Array.from({ length: n }, () => chat(env, VOTE_SYSTEM, `"""\n${text}\n"""`, 0.7)),
  );
  return results.filter((r) => isObject(r) && ["fiable", "douteux", "faux"].includes(r.verdict));
}

export async function rewrite(env, text, style) {
  if (!available(env) || !["depeche", "billet_indigne", "tweet"].includes(style)) return null;
  const r = await chat(env, REWRITE_SYSTEM, `Style demandé : ${style}\nTexte d'origine :\n"""\n${text}\n"""`, 0.4);
  if (isObject(r) && typeof r.texte === "string" && strip(r.texte)) return strip(r.texte);
  return null;
}
