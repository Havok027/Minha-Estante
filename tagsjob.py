"""Busca em segundo plano os gêneros e modos de jogo (tags) de cada jogo na loja da Steam."""
import asyncio
import json
import urllib.request
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple

import db

Emit = Callable[..., Awaitable[Any]]
Fetch = Callable[[int], Optional[Dict[str, Any]]]

URL = "https://store.steampowered.com/api/appdetails?appids={appid}&l=brazilian&filters=genres,categories"
# categorias úteis para filtrar (o resto, como cartas e nuvem, só faz barulho)
KEEP_CATEGORIES = {1, 2, 9, 20, 24, 27, 36, 38, 49}
GENRE_MMO = 20
CAT_MMO, CAT_SINGLE, CAT_PVP_ONLINE, CAT_PVP = 20, 2, 36, 49


class FetchError(Exception):
    pass


def default_fetch(appid: int) -> Optional[Dict[str, Any]]:
    req = urllib.request.Request(URL.format(appid=appid), headers={"User-Agent": "MinhaEstante"})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except Exception as e:  # rede fora, limite de requisições, JSON quebrado
        raise FetchError(str(e)) from e
    entry = body.get(str(appid)) if isinstance(body, dict) else None
    if not isinstance(entry, dict) or not entry.get("success"):
        return None
    data = entry.get("data")
    return data if isinstance(data, dict) else None


def parse_tags(data: Optional[Dict[str, Any]]) -> Tuple[List[str], bool]:
    """Nomes das tags e se o jogo parece live service.
    Parece quando é MMO, ou quando tem PvP (online ou não) e não tem modo para um jogador.
    Jogo com campanha (tag "Um jogador"), mesmo com multiplayer ou co-op, e jogo só co-op sem PvP
    não são live service: a decisão fica com o usuário."""
    if not data:
        return [], False
    genres = [g for g in data.get("genres") or [] if isinstance(g, dict)]
    cats = [c for c in data.get("categories") or [] if isinstance(c, dict)]
    genre_ids = {int(g.get("id") or 0) for g in genres}
    cat_ids = {int(c.get("id") or 0) for c in cats}
    live = (
        GENRE_MMO in genre_ids
        or CAT_MMO in cat_ids
        or ((CAT_PVP_ONLINE in cat_ids or CAT_PVP in cat_ids) and CAT_SINGLE not in cat_ids)
    )
    names = [str(g.get("description") or "") for g in genres]
    names += [str(c.get("description") or "") for c in cats if int(c.get("id") or 0) in KEEP_CATEGORIES]
    seen: List[str] = []
    for n in names:
        if n and n not in seen:
            seen.append(n)
    return seen, live


async def enrich_tags(
    db_path: str,
    emit: Optional[Emit] = None,
    fetch: Fetch = default_fetch,
    max_items: int = 400,
    delay: float = 1.6,
) -> Dict[str, Any]:
    targets = await asyncio.to_thread(db.run, db_path, db.tags_targets, None, max_items)
    done = 0
    error: Optional[str] = None
    for t in targets:
        try:
            data = await asyncio.to_thread(fetch, int(t["appid"]))
        except FetchError as e:
            error = str(e)  # limite ou rede: para e tenta na próxima vez
            break
        names, live = parse_tags(data)
        await asyncio.to_thread(db.run, db_path, db.save_tags, int(t["appid"]), names, live)
        done += 1
        if emit and done % 10 == 0:
            await emit("tags_progress", {"done": done, "total": len(targets)})
        if delay:
            await asyncio.sleep(delay)
    if done:  # o filtro automático esperava as tags: decide agora
        await asyncio.to_thread(db.run, db_path, db.apply_recent_playing)
    if emit:
        await emit("tags_done", {"done": done, "error": error})
    return {"done": done, "total": len(targets), "error": error}
