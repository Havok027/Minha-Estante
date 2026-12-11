"""Foto do perfil Steam: cache local do cliente (funciona offline) ou download."""
import os
import re
import ssl
import urllib.error
import urllib.request
from typing import Optional

import covers

ROOTS = (".local/share/Steam", ".steam/steam")
CA_FILES = ("/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt")


def _recent_id(root: str) -> str:
    try:
        with open(os.path.join(root, "config", "loginusers.vdf"), encoding="utf-8", errors="ignore") as f:
            users = re.findall(r'"(7656\d{13})"\s*\{([^}]*)\}', f.read())
    except OSError:
        return ""
    recent = [sid for sid, body in users if re.search(r'"mostrecent"\s+"1"', body, re.I)]
    return (recent or [sid for sid, _ in users] or [""])[0]


def recent_id_at(home: str) -> str:
    """SteamID64 do último perfil que entrou no Steam deste aparelho (loginusers.vdf)."""
    for rel in ROOTS:
        sid = _recent_id(os.path.join(home, rel))
        if sid:
            return sid
    return ""


def local(home: str, steamid: str = "") -> Optional[str]:
    for rel in ROOTS:
        root = os.path.join(home, rel)
        sid = steamid if re.fullmatch(r"7656\d{13}", steamid) else _recent_id(root)
        if not sid:
            continue
        try:
            with open(os.path.join(root, "config", "avatarcache", sid + ".png"), "rb") as f:
                found = covers.data_url(f.read())
        except OSError:
            continue
        if found:
            return found
    return None


def download(url: str) -> Optional[bytes]:
    data = covers.download(url)
    if data:
        return data
    # o Python do Decky pode não achar os certificados do sistema
    for ca in CA_FILES:
        if not os.path.exists(ca):
            continue
        try:
            ctx = ssl.create_default_context(cafile=ca)
            with urllib.request.urlopen(url, timeout=12, context=ctx) as r:
                return r.read(covers.MAX_BYTES)
        except (urllib.error.URLError, TimeoutError, ValueError, OSError):
            continue
    return None
