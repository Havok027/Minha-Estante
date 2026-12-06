"""SteamGridDB: busca de capas retrato (600x900) para jogos que a Steam não tem capa.

Precisa de uma chave de API gratuita (steamgriddb.com > Preferências > API). Só biblioteca padrão.
"""
import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Dict, List, Optional

API = "https://www.steamgriddb.com/api/v2"
UA = "MinhaEstante/0.8 (Decky Loader)"
DIMENSIONS = "600x900,342x482,660x930"
MAX_GRIDS = 12
MAX_GAMES = 3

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
        {"dimensions": DIMENSIONS, "types": "static", "nsfw": "false", "humor": "false"}
    )


def search(query: str, key: str, fetch: Fetch = default_fetch) -> List[Dict[str, Any]]:
    q = (query or "").strip()
    if not q:
        return []
    rows = _data(fetch(f"{API}/search/autocomplete/{urllib.parse.quote(q, safe='')}", key))
    return [{"id": int(r["id"]), "name": str(r.get("name") or "")} for r in rows if "id" in r][:MAX_GAMES]


def find(
    key: str, appid: Optional[int], name: str, query: Optional[str] = None, fetch: Fetch = default_fetch
) -> Dict[str, Any]:
    """Capas candidatas: pelo appid da Steam (se houver e não houver busca manual) ou pelo nome."""
    if not key:
        raise SgdbError("no_key")
    if appid and not (query or "").strip():
        grids = _grids(_data(fetch(f"{API}/grids/steam/{int(appid)}?{_qs()}", key)))
        if grids:
            return {"game": None, "grids": grids}
    for game in search((query or "").strip() or name, key, fetch):
        grids = _grids(_data(fetch(f"{API}/grids/game/{game['id']}?{_qs()}", key)))
        if grids:
            return {"game": game["name"], "grids": grids}
    return {"game": None, "grids": []}
