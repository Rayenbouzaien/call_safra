"""Musée 2006–2046 — API + static site.

Run locally:  uvicorn backend.main:app --reload
Render:       uvicorn backend.main:app --host 0.0.0.0 --port $PORT
"""
import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .analyse import classifier, factcheck, llm
from .analyse.pipeline import analyse

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"


@asynccontextmanager
async def lifespan(app: FastAPI):
    await asyncio.to_thread(classifier.warm)
    yield


app = FastAPI(title="Musée 2006–2046", lifespan=lifespan)

# When the pages are hosted on another site than this API, list that site here, e.g.
# ALLOWED_ORIGINS=https://notre-musee.fr,https://www.notre-musee.fr
_origins = [o.strip().rstrip("/") for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
if _origins:
    app.add_middleware(CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"])


class AnalyseIn(BaseModel):
    text: str = Field(min_length=1, max_length=15000)


class RewriteIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    style: str


@app.get("/api/health")
async def health():
    return {"ok": True, "ia": llm.available(), "factcheck": factcheck.available(),
            "perroquet_precision": classifier.accuracy()}


@app.post("/api/analyse")
async def api_analyse(body: AnalyseIn):
    text = body.text.strip()
    if len(text.split()) < 8:
        raise HTTPException(422, "Le greffier a besoin d'au moins 8 mots pour constituer un dossier.")
    return await analyse(text)


@app.post("/api/perroquet")
async def api_perroquet(body: AnalyseIn):
    """Classifier only: used by « Minerve contre le Perroquet » for instant feedback."""
    p = await asyncio.to_thread(classifier.p_fake, body.text)
    return {"p_faux": round(p, 3), "mots": classifier.top_words(body.text)}


@app.post("/api/reecrire")
async def api_reecrire(body: RewriteIn):
    rewritten = await llm.rewrite(body.text, body.style)
    if rewritten is None:
        raise HTTPException(503, "Le greffier ne peut pas réécrire ce soir (IA indisponible).")
    return {"texte": rewritten}


app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="site")
