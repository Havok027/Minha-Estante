"""Tarefa em segundo plano que preenche os tempos do HLTB, sem travar o Decky."""
import asyncio
import json
from typing import Any, Awaitable, Callable, Dict, List, Optional

import db
import estimate
from hltb import HltbProvider, ProviderError

Emit = Callable[..., Awaitable[Any]]
MATCH_THRESHOLD = 0.82


def _resolve(db_path: str, provider: HltbProvider, name: str):
    """Procura o jogo (cache primeiro) e devolve (entrada ou None, score)."""
    term = estimate.normalize_name(name) or name
    key = "q:" + term
    cached = db.run(db_path, db.cache_get, key)
    if cached is not None:
        candidates = json.loads(cached)
    else:
        candidates = [e.to_dict() for e in provider.search(term)]
        db.run(db_path, db.cache_put, key, json.dumps(candidates))
    match, score = estimate.best_match(name, candidates, MATCH_THRESHOLD)
    return match, score


async def enrich(
    db_path: str,
    provider: HltbProvider,
    emit: Optional[Emit] = None,
    only_ids: Optional[List[int]] = None,
    max_items: int = 300,
) -> Dict[str, Any]:
    targets = await asyncio.to_thread(db.run, db_path, db.hltb_targets, None, max_items, only_ids)
    done = 0
    error: Optional[str] = None
    for t in targets:
        try:
            match, score = await asyncio.to_thread(_resolve, db_path, provider, t["name"])
        except ProviderError as e:
            error = str(e)  # não grava 'none': tenta de novo na próxima vez
            break
        await asyncio.to_thread(
            db.run, db_path, db.save_hltb, t["id"], match, "auto" if match else "none", score
        )
        done += 1
        if emit:
            await emit("hltb_progress", {"done": done, "total": len(targets)})
    if emit:
        await emit("hltb_done", {"done": done, "error": error})
    return {"done": done, "total": len(targets), "error": error}
