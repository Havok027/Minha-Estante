"""SteamGridDB: busca de capas retrato (600x900) para jogos que a Steam não tem capa.

Precisa de uma chave de API gratuita (steamgriddb.com > Preferências > API). Só biblioteca padrão.
"""
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Dict, List, Optional

from estimate import normalize_name

API = "https://www.steamgriddb.com/api/v2"
UA = "MinhaEstante/0.8 (Decky Loader)"
DIMENSIONS = "600x900"
MAX_GRIDS = 10
MAX_GAMES = 8
MIN_TERM = 3

Fetch = Callable[[str, str], Any]


class SgdbError(Exception):
    pass


def default_fetch(url: str, key: str, timeout: int = 15) -> Any:
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {key}", "User-Agent": UA, "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise SgdbError("bad_key")
        if e.code == 404:
            return {"success": True, "data": []}
        raise SgdbError(f"http_{e.code}")
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as e:
        raise SgdbError(f"network: {e}")


def safe_cover_url(url: Any) -> Optional[str]:
    """Aceita só https do próprio SteamGridDB (o endereço vai direto para a interface)."""
    if not isinstance(url, str) or len(url) > 500:
        return None
    p = urllib.parse.urlparse(url)
    host = (p.hostname or "").lower()
    if p.scheme != "https" or not (host == "steamgriddb.com" or host.endswith(".steamgriddb.com")):
        return None
    return url


def _data(resp: Any) -> List[Dict[str, Any]]:
    if not isinstance(resp, dict) or not resp.get("success", True):
        return []
    data = resp.get("data")
    return [d for d in data if isinstance(d, dict)] if isinstance(data, list) else []


def _grids(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for r in rows:
        url = safe_cover_url(r.get("url"))
        if not url:
            continue
        out.append({
            "id": int(r.get("id") or 0),
            "url": url,
            "thumb": safe_cover_url(r.get("thumb")) or url,
            "w": int(r.get("width") or 0),
            "h": int(r.get("height") or 0),
        })
        if len(out) >= MAX_GRIDS:
            break
    return out


def _qs() -> str:
    return urllib.parse.urlencode(
        {"dimensions": DIMENSIONS, "nsfw": "false", "humor": "false"}
    )


def search(query: str, key: str, fetch: Fetch = default_fetch) -> List[Dict[str, Any]]:
    """Até 8 jogos; o de nome normalizado idêntico vem primeiro. Sem resultado, tenta sem o subtítulo."""
    q = (query or "").strip()
    terms = [q, re.split(r":| - ", q)[0].strip()]
    for term in dict.fromkeys(terms):
        if len(term) < MIN_TERM:
            continue
        rows = _data(fetch(f"{API}/search/autocomplete/{urllib.parse.quote(term, safe='')}", key))
        out = [{"id": int(r["id"]), "name": str(r.get("name") or "")} for r in rows if "id" in r][:MAX_GAMES]
        if out:
            want = normalize_name(term)
            out.sort(key=lambda g: normalize_name(g["name"]) != want)
            return out
    return []


def find(
    key: str, appid: Optional[int], name: str, query: Optional[str] = None, fetch: Fetch = default_fetch
) -> Dict[str, Any]:
    """Capas candidatas pela busca por nome (a capa oficial da Steam é tentada antes, em covers.py)."""
    if not key:
        raise SgdbError("no_key")
    games = search((query or "").strip() or name, key, fetch)
    if games:
        grids = _grids(_data(fetch(f"{API}/grids/game/{games[0]['id']}?{_qs()}", key)))
        if grids:
            return {"game": games[0]["name"], "grids": grids}
    return {"game": None, "grids": []}
