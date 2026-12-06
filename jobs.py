"""Tarefa em segundo plano que preenche os tempos do HLTB, sem travar o Decky."""
import asyncio
import json
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple

import db
import estimate
from hltb import HltbProvider, ProviderError

Emit = Callable[..., Awaitable[Any]]
MATCH_THRESHOLD = 0.82
ATTEMPTS = 2


async def _resolve(
    db_path: str, provider: HltbProvider, name: str, retry_delay: float
) -> Tuple[Optional[Dict[str, Any]], float]:
    """Procura o jogo (cache primeiro) e devolve (entrada ou None, score)."""
    key = "q:" + (estimate.normalize_name(name) or name)
    cached = await asyncio.to_thread(db.run, db_path, db.cache_get, key)
    if cached is not None:
        candidates = json.loads(cached)
    else:
        last: Optional[ProviderError] = None
        for attempt in range(ATTEMPTS):
            try:
                found = await provider.search(name)
                break
            except ProviderError as e:
                last = e
                if attempt + 1 < ATTEMPTS:
                    await asyncio.sleep(retry_delay)
        else:
            raise last or ProviderError("falha")
        candidates = [e.to_dict() for e in found]
        await asyncio.to_thread(db.run, db_path, db.cache_put, key, json.dumps(candidates))
    return estimate.best_match(name, candidates, MATCH_THRESHOLD)


async def enrich(
    db_path: str,
    provider: HltbProvider,
    emit: Optional[Emit] = None,
    only_ids: Optional[List[int]] = None,
    max_items: int = 300,
    delay: float = 1.0,
    retry_delay: float = 2.0,
) -> Dict[str, Any]:
    targets = await asyncio.to_thread(db.run, db_path, db.hltb_targets, None, max_items, only_ids)
    done = 0
    error: Optional[str] = None
    for t in targets:
        try:
            match, score = await _resolve(db_path, provider, t["name"], retry_delay)
        except ProviderError as e:
            error = str(e)  # não grava 'none': tenta de novo na próxima vez
            break
        await asyncio.to_thread(
            db.run, db_path, db.save_hltb, t["id"], match, "auto" if match else "none", score
        )
        done += 1
        if emit:
            await emit("hltb_progress", {"done": done, "total": len(targets)})
        if delay:
            await asyncio.sleep(delay)  # respeita o site: poucas buscas por segundo
    if emit:
        await emit("hltb_done", {"done": done, "error": error})
    return {"done": done, "total": len(targets), "error": error}
