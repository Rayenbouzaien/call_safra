"""Stores the full analysis of each demo clipping, so the library still works if the
server or the AI is down during judging.

Run once the API keys are set (otherwise the cache holds the no-AI results):
    python -m backend.cache_demos
"""
import asyncio
import json
from pathlib import Path

from .analyse.pipeline import analyse

ROOT = Path(__file__).resolve().parent.parent / "frontend" / "bibliotheque"


async def main() -> None:
    clippings = json.loads((ROOT / "coupures.json").read_text(encoding="utf-8"))
    out_dir = ROOT / "cache"
    out_dir.mkdir(exist_ok=True)
    for clip in clippings:
        result = await analyse(clip["texte"])
        (out_dir / f"{clip['id']}.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
        print(f"{clip['id']}: {result['verdict']} {result['index']} [{result['lo']}; {result['hi']}] mode={result['mode']}")


if __name__ == "__main__":
    asyncio.run(main())
