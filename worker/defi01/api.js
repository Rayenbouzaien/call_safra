// Défi 1's API on Cloudflare (port of backend/main.py). Same routes as the Python server,
// mounted under /defi-01 on the museum's site: /defi-01/api/health, /defi-01/api/analyse…
// The keys are Worker secrets (GROQ_API_KEY, FACTCHECK_API_KEY), never in the code.
import * as classifier from "./classifier.js";
import * as factcheck from "./factcheck.js";
import * as llm from "./llm.js";
import { analyse } from "./pipeline.js";
import { round, splitWords, strip } from "./textutil.js";

export const PREFIX = "/defi-01";

class HttpError extends Error {
  constructor(status, detail) {
    super(detail);
    this.status = status;
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

async function readText(request, maxLength, extra = []) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(422, "Le corps de la requête doit être un objet JSON.");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(422, "Le corps de la requête doit être un objet JSON.");
  }
  for (const key of ["text", ...extra]) {
    if (typeof body[key] !== "string") throw new HttpError(422, `Le champ « ${key} » est requis (texte).`);
  }
  const length = [...body.text].length;
  if (length < 1 || length > maxLength) {
    throw new HttpError(422, `Le texte doit faire entre 1 et ${maxLength} caractères.`);
  }
  return body;
}

const ROUTES = {
  "GET /api/health": async (request, env) => json({
    ok: true, ia: llm.available(env), factcheck: factcheck.available(env),
    perroquet_precision: classifier.accuracy(),
  }),

  "POST /api/analyse": async (request, env) => {
    const body = await readText(request, 15000);
    const text = strip(body.text);
    if (splitWords(text).length < 8) {
      throw new HttpError(422, "Le greffier a besoin d'au moins 8 mots pour constituer un dossier.");
    }
    return json(await analyse(env, text));
  },

  // Classifier only: used by « Minerve contre le Perroquet » for instant feedback.
  "POST /api/perroquet": async (request) => {
    const { text } = await readText(request, 15000);
    return json({ p_faux: round(classifier.pFake(text), 3), mots: classifier.topWords(text) });
  },

  "POST /api/reecrire": async (request, env) => {
    const { text, style } = await readText(request, 4000, ["style"]);
    const rewritten = await llm.rewrite(env, text, style);
    if (rewritten === null) throw new HttpError(503, "Le greffier ne peut pas réécrire ce soir (IA indisponible).");
    return json({ texte: rewritten });
  },
};

/** CORS for pages hosted on another site, listed in ALLOWED_ORIGINS (comma-separated). */
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

export async function handle(request, env) {
  const path = new URL(request.url).pathname.slice(PREFIX.length);
  const cors = corsHeaders(request, env);
  if (request.method === "OPTIONS") return new Response(null, { status: cors["Access-Control-Allow-Origin"] ? 204 : 403, headers: cors });

  const route = ROUTES[`${request.method} ${path}`];
  let response;
  if (route) {
    try {
      response = await route(request, env);
    } catch (e) {
      if (e instanceof HttpError) {
        response = json({ detail: e.message }, e.status);
      } else {
        console.error("défi 1 API:", e);
        response = json({ detail: "Erreur interne du greffier." }, 500);
      }
    }
  } else if (Object.keys(ROUTES).some((k) => k.endsWith(` ${path}`))) {
    response = json({ detail: "Method Not Allowed" }, 405);
  } else {
    response = json({ detail: "Not Found" }, 404);
  }
  for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
  return response;
}
