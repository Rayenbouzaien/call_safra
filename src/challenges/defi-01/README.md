# Défi 01 · A2TS « Info ou intox ? Les maths et l'IA à l'épreuve »

**La Bibliothèque oubliée · 2006 · Chapitre 01.** Minerve, a young owl librarian, teaches the
visitor to tell information from intox. The visitor explores the library, brings texts to her
magnifier, and watches her reason out loud: every formula appears on screen with the numbers of
that text.

**Live:** <https://call-safra.rayenbouzaien53.workers.dev> (the library is défi 1:
<https://call-safra.rayenbouzaien53.workers.dev/defi/1>)

## Where things are

```text
defi-01/
  entry.js                  Capsule entry: embeds the library in a full-height frame
  styles/challenge.css      Scoped styles for the frame and its top bar
  musee/
    backend/                FastAPI analysis server (Python)
      analyse/              signals, sources, numbers, logic, classifier, llm, factcheck, fusion, pipeline
      data/                 FrenchFakeNewsDetector corpus, lexicons, fallacies, schemas
    frontend/
      bibliotheque/         The library (vanilla ES modules, no build step)
        js/                 main, dialogue, portrait, thought, maths, verify, tutorial, ambience, content, util
        assets/             backdrop, portrait clips, travel videos (team-made)
        vendor/katex/       KaTeX 0.16.11 (MIT) for formula rendering, works offline
        cache/              archived analyses of the 3 demo clippings (offline fallback)
      shared/               config.js (API base URL), wallet.js (Sabliers)
```

## Run it

The capsule serves the library at `/defi/1` (static files). The analysis needs the Python server:

```bash
cd src/challenges/defi-01/musee
python -m venv .venv && . .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export GROQ_API_KEY=...  FACTCHECK_API_KEY=...  # PowerShell: $env:GROQ_API_KEY="..."
uvicorn backend.main:app --port 8000
```

- Standalone: open http://localhost:8000/bibliotheque/ (the server also serves the frontend).
- Inside the museum with the API: `bash scripts/prepare-deploy.sh && npx wrangler dev` at the repo
  root (put local keys in a `.dev.vars` file, which git ignores), then open http://localhost:8787/defi/1.
  `npm run dev` serves the museum without the API.

Without the server, the three demo clippings fall back to their archived analyses; other texts show
an error. Without API keys, the fact-check and logic registers withdraw and verdicts drift to
« Doute raisonnable ».

The keys are read from environment variables only (see `.env.example` for the names); never commit
them.

### On the live site (Cloudflare)

The museum's Worker runs the same analysis in JavaScript (`worker/defi01`, a port of the Python
backend), at `/defi-01/api/…` on https://call-safra.rayenbouzaien53.workers.dev. The keys are
Worker secrets:

1. Cloudflare dashboard → **Workers & Pages** → `call-safra` → **Settings** → **Variables and Secrets**.
2. **Add**, type **Secret**: `GROQ_API_KEY`, then again for `FACTCHECK_API_KEY`. Deploy.
   (Or from a terminal: `npx wrangler secret put GROQ_API_KEY`.)
3. Check https://call-safra.rayenbouzaien53.workers.dev/defi-01/api/health: `"ia": true` and
   `"factcheck": true` mean the keys work.

Optional variables: `GROQ_MODEL` (default `llama-3.3-70b-versatile`), `LLM_TIMEOUT` (seconds),
`PRESENT_YEAR`, `ALLOWED_ORIGINS`.

The Worker carries the classifier's trained weights in `worker/defi01/model.json`. After changing
the classifier or its data, regenerate them with `python3 scripts/export-defi01-model.py`.

## Methods (shown in the game)

- Six registers (published fact-checks, sources, logic, numbers, tone, AI) each give k favourable
  checks out of n; credibility sᵢ ~ Beta(k+1, n−k+1).
- AHP weights from a Saaty pairwise matrix (λmax = 6.089, CR = 0.014); absent registers' weights
  are redistributed.
- 20,000 Monte Carlo draws with weights ~ Dirichlet(200·w̃); index = median, interval = P5–P95.
  Fiable if P5 ≥ 60, Intox if P95 ≤ 40, otherwise Doute raisonnable.
- Logic: claims become propositional formulas; all 2ⁿ valuations are tested.
- AI: TF-IDF + logistic regression (93.4 % on the test split) and LLM votes (Groq); quotes from the
  LLM are checked word for word.
- Brier score for the visitor's confidence in the locked drawer.

## Test steps

1. Open `/defi/1`: the intro plays, then the 9-step guide.
2. « Vérifier une info »: paste a text, watch Minerve's reasoning, open the full dossier.
3. « ∑ Les maths »: change k/n, a Saaty judgement, type `a -> b, a, !b` in the truth table.
4. Read the *Traité des orages* book, open the drawer, score the manuscript, touch the screen:
   the two travel videos play and « Entrer en 2016 » returns to the capsule timeline.
5. « Back to the time capsule » (or « ← Capsule temporelle ») returns to the timeline.

## Credits

Background, portrait and travel animations: made by the team. KaTeX: MIT licence
(`musee/frontend/bibliotheque/vendor/katex/LICENSE`). Corpus: FrenchFakeNewsDetector.
