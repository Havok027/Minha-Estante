"""Cache local de capas: personalizada, CDN da Steam e, em falha, SteamGridDB (por nome)."""
import base64
import hashlib
import os
import urllib.error
import urllib.request
from typing import Any, Callable, Dict, Optional

import sgdb

CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps/{}/library_600x900.jpg"
MAX_BYTES = 8 * 1024 * 1024


def download(url: str, timeout: int = 12) -> Optional[bytes]:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": sgdb.UA})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read(MAX_BYTES + 1)
        return data if len(data) <= MAX_BYTES else None
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        return None


def _mime(data: bytes) -> Optional[str]:
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def _data_url(data: Optional[bytes]) -> Optional[str]:
    mime = _mime(data) if data else None
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}" if mime else None


def get(
    folder: str,
    game: Dict[str, Any],
    key: str,
    fetch_bytes: Callable[[str], Optional[bytes]] = download,
    fetch_json: sgdb.Fetch = sgdb.default_fetch,
) -> Optional[str]:
    appid, custom = game.get("appid"), game.get("cover_url")
    ident = f"a{appid}" if appid is not None else f"g{game['id']}"
    tag = hashlib.sha1(f"{custom or ''}|{'' if appid is not None else game['name']}".encode()).hexdigest()[:8]
    path = os.path.join(folder, f"{ident}_{tag}.img")
    try:
        with open(path, "rb") as f:
            cached = _data_url(f.read())
        if cached:
            return cached
    except OSError:
        pass

    data: Optional[bytes] = None
    if custom:
        data = fetch_bytes(custom)
    else:
        if appid is not None:
            data = fetch_bytes(CDN.format(int(appid)))
        if _data_url(data) is None and key:
            try:
                grids = sgdb.find(key, appid, game["name"], None, fetch_json)["grids"]
            except sgdb.SgdbError:
                grids = []
            if grids:
                data = fetch_bytes(grids[0]["thumb"]) or fetch_bytes(grids[0]["url"])
    url = _data_url(data)
    if url and data:
        try:
            os.makedirs(folder, exist_ok=True)
            with open(path + ".tmp", "wb") as f:
                f.write(data)
            os.replace(path + ".tmp", path)
        except OSError:
            pass
    return url
