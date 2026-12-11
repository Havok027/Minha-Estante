"""Meu Sonho: lista de desejos com preços da Loja Oficial (Steam e lojas oficiais) e da Keyshop mais barata.

Fontes (só biblioteca padrão, chamadas sempre fora do loop do Decky via asyncio.to_thread):
- GG.deals Prices API (chave gratuita do usuário): menor preço atual e histórico em lojas oficiais e keyshops.
  A API não entrega a série de preços; o histórico de 6 meses é montado pelo plugin, um ponto por dia
  a cada atualização, guardado no SQLite (cache em disco).
- Steam (sem chave): preço e desconto da loja Steam (promoção) e a busca de jogos para adicionar.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Dict, Iterable, List, Optional

UA = "MinhaEstante/0.17 (Decky Loader)"
GG_API = "https://api.gg.deals/v1/prices/by-steam-app-id/"
STEAM_PRICES = "https://store.steampowered.com/api/appdetails"
STEAM_SEARCH = "https://store.steampowered.com/api/storesearch/"
REGIONS = ("au", "be", "br", "ca", "ch", "de", "dk", "es", "eu", "fi", "fr", "gb", "ie", "it", "nl", "no", "pl", "se", "us")
STEAM_CC = {"eu": "de"}  # a Steam não tem região "eu"
DEFAULT_REGION = "br"
MAX_ITEMS = 100  # limite do GG.deals por minuto: a lista inteira cabe numa chamada
TTL_S = 6 * 3600  # preços valem 6 h; antes disso só com "Atualizar preços"
FORCE_GAP_S = 120  # "Atualizar preços" repetido em menos de 2 min usa o cache
KEEP_DAYS = 190
SEARCH_MAX = 8

Fetch = Callable[[str, Optional[Dict[str, str]]], Any]

SCHEMA = """
CREATE TABLE IF NOT EXISTS dream (
    appid INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    added_at INTEGER NOT NULL,
    retail REAL, keyshop REAL, low_retail REAL, low_keyshop REAL,
    steam_initial REAL, steam_final REAL, steam_discount INTEGER,
    currency TEXT, url TEXT,
    checked_at INTEGER NOT NULL DEFAULT 0,
    error TEXT
);
CREATE TABLE IF NOT EXISTS dream_price (
    appid INTEGER NOT NULL,
    day TEXT NOT NULL,
    retail REAL,
    keyshop REAL,
    PRIMARY KEY (appid, day)
);
"""


class DreamError(Exception):
    pass


# ---------------------------------------------------------------- rede

def default_fetch(url: str, headers: Optional[Dict[str, str]] = None, timeout: int = 15) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read(2_000_000).decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise DreamError("bad_key")
        if e.code == 429:
            raise DreamError("rate_limit")
        raise DreamError(f"http_{e.code}")
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        raise DreamError("network")


def norm_region(region: Any) -> str:
    r = str(region or "").strip().lower()
    return r if r in REGIONS else DEFAULT_REGION


def money(v: Any) -> Optional[float]:
    """Preço do GG.deals vem como texto ("91.99"); inválido ou negativo vira None."""
    try:
        n = float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return None
    return round(n, 2) if n >= 0 else None


def clean_ids(ids: Iterable[Any]) -> List[int]:
    out: List[int] = []
    for raw in ids or []:
        try:
            n = int(raw)
        except (TypeError, ValueError):
            continue
        if n > 0 and n not in out:
            out.append(n)
    return out[:MAX_ITEMS]


def fetch_gg(ids: List[int], key: str, region: str, fetch: Fetch = default_fetch) -> Dict[int, Dict[str, Any]]:
    """Preços do GG.deals por appid. Sem chave devolve {} (a lista segue só com os preços da Steam)."""
    ids = clean_ids(ids)
    if not ids or not key:
        return {}
    q = urllib.parse.urlencode({"ids": ",".join(map(str, ids)), "key": key, "region": norm_region(region)})
    resp = fetch(f"{GG_API}?{q}", None)
    if not isinstance(resp, dict) or not resp.get("success"):
        raise DreamError("bad_response")
    out: Dict[int, Dict[str, Any]] = {}
    for k, v in (resp.get("data") or {}).items():
        if not isinstance(v, dict):
            continue
        p = v.get("prices") or {}
        url = v.get("url") if isinstance(v.get("url"), str) and v["url"].startswith("https://gg.deals/") else None
        out[int(k)] = {
            "retail": money(p.get("currentRetail")),
            "keyshop": money(p.get("currentKeyshops")),
            "low_retail": money(p.get("historicalRetail")),
            "low_keyshop": money(p.get("historicalKeyshops")),
            "currency": str(p.get("currency") or "")[:3] or None,
            "url": url,
        }
    return out


def fetch_steam(ids: List[int], region: str, fetch: Fetch = default_fetch) -> Dict[int, Dict[str, Any]]:
    """Preço e desconto da loja Steam (vários appids numa chamada com filters=price_overview)."""
    ids = clean_ids(ids)
    if not ids:
        return {}
    cc = STEAM_CC.get(norm_region(region), norm_region(region))
    q = urllib.parse.urlencode({"appids": ",".join(map(str, ids)), "filters": "price_overview", "cc": cc})
    resp = fetch(f"{STEAM_PRICES}?{q}", None)
    out: Dict[int, Dict[str, Any]] = {}
    for k, v in (resp or {}).items() if isinstance(resp, dict) else []:
        po = (v or {}).get("data") if isinstance(v, dict) and v.get("success") else None
        po = po.get("price_overview") if isinstance(po, dict) else None
        if not isinstance(po, dict):
            continue
        try:
            out[int(k)] = {
                "steam_initial": round(int(po.get("initial", 0)) / 100, 2),
                "steam_final": round(int(po.get("final", 0)) / 100, 2),
                "steam_discount": max(0, min(100, int(po.get("discount_percent", 0)))),
                "steam_currency": str(po.get("currency") or "")[:3] or None,
            }
        except (TypeError, ValueError):
            continue
    return out


def search_steam(term: str, region: str, fetch: Fetch = default_fetch) -> List[Dict[str, Any]]:
    term = (term or "").strip()[:80]
    if len(term) < 2:
        return []
    cc = STEAM_CC.get(norm_region(region), norm_region(region))
    q = urllib.parse.urlencode({"term": term, "l": "portuguese", "cc": cc})
    resp = fetch(f"{STEAM_SEARCH}?{q}", None)
    out = []
    for it in (resp or {}).get("items") or [] if isinstance(resp, dict) else []:
        if not isinstance(it, dict) or it.get("type", "app") != "app":
            continue
        try:
            out.append({"appid": int(it["id"]), "name": str(it.get("name") or "")[:200]})
        except (KeyError, TypeError, ValueError):
            continue
        if len(out) >= SEARCH_MAX:
            break
    return out


def merge(gg: Optional[Dict[str, Any]], steam: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Junta as duas fontes. Loja Oficial = menor preço em lojas oficiais (GG.deals) ou, sem ele, o da Steam."""
    gg = gg or {}
    st = steam or {}
    retail = gg.get("retail")
    if retail is None:
        retail = st.get("steam_final")
    return {
        "retail": retail,
        "keyshop": gg.get("keyshop"),
        "low_retail": gg.get("low_retail"),
        "low_keyshop": gg.get("low_keyshop"),
        "steam_initial": st.get("steam_initial"),
        "steam_final": st.get("steam_final"),
        "steam_discount": st.get("steam_discount"),
        "currency": gg.get("currency") or st.get("steam_currency"),
        "url": gg.get("url"),
    }


# ---------------------------------------------------------------- banco

def ensure(conn) -> None:
    conn.executescript(SCHEMA)


def _day(ts: int) -> str:
    return time.strftime("%Y-%m-%d", time.localtime(ts))


def list_items(conn) -> List[Dict[str, Any]]:
    since = _day(int(time.time()) - 183 * 86400)
    rows = conn.execute(
        """SELECT d.*, (SELECT MIN(retail) FROM dream_price p WHERE p.appid = d.appid AND p.day >= ?) AS low6_retail,
                  (SELECT MIN(keyshop) FROM dream_price p WHERE p.appid = d.appid AND p.day >= ?) AS low6_keyshop
           FROM dream d ORDER BY d.added_at DESC""",
        (since, since),
    ).fetchall()
    return [dict(r) for r in rows]


def get_item(conn, appid: int) -> Optional[Dict[str, Any]]:
    appid = int(appid)
    for it in list_items(conn):
        if it["appid"] == appid:
            return it
    return None


def add(conn, appid: Any, name: Any) -> Dict[str, Any]:
    ids = clean_ids([appid])
    nm = str(name or "").strip()[:200]
    if not ids or not nm:
        raise ValueError("jogo inválido")
    if conn.execute("SELECT COUNT(*) FROM dream").fetchone()[0] >= MAX_ITEMS:
        raise ValueError("limite")
    conn.execute(
        "INSERT INTO dream(appid, name, added_at) VALUES(?, ?, ?) ON CONFLICT(appid) DO UPDATE SET name=excluded.name",
        (ids[0], nm, int(time.time())),
    )
    conn.commit()
    return get_item(conn, ids[0]) or {}


def remove(conn, appid: Any) -> bool:
    ids = clean_ids([appid])
    if not ids:
        return False
    conn.execute("DELETE FROM dream WHERE appid=?", (ids[0],))
    conn.execute("DELETE FROM dream_price WHERE appid=?", (ids[0],))
    conn.commit()
    return True


def stale_ids(conn, force: bool, now: Optional[int] = None) -> List[int]:
    now = int(now or time.time())
    if force:
        rows = conn.execute("SELECT appid FROM dream WHERE checked_at < ?", (now - FORCE_GAP_S,)).fetchall()
    else:
        rows = conn.execute("SELECT appid FROM dream WHERE checked_at < ?", (now - TTL_S,)).fetchall()
    return [int(r[0]) for r in rows][:MAX_ITEMS]


def save_prices(conn, prices: Dict[int, Dict[str, Any]], now: Optional[int] = None, error: Optional[str] = None) -> int:
    """Grava o preço atual e o ponto do dia no histórico (um por dia, o menor do dia)."""
    now = int(now or time.time())
    day = _day(now)
    n = 0
    for appid, p in prices.items():
        cur = conn.execute(
            """UPDATE dream SET retail=?, keyshop=?, low_retail=?, low_keyshop=?, steam_initial=?, steam_final=?,
               steam_discount=?, currency=COALESCE(?, currency), url=COALESCE(?, url), checked_at=?, error=?
               WHERE appid=?""",
            (p.get("retail"), p.get("keyshop"), p.get("low_retail"), p.get("low_keyshop"), p.get("steam_initial"),
             p.get("steam_final"), p.get("steam_discount"), p.get("currency"), p.get("url"), now,
             error[:40] if error else None, int(appid)),
        )
        if cur.rowcount == 0:
            continue  # saiu da lista durante a busca
        n += 1
        if p.get("retail") is None and p.get("keyshop") is None:
            continue
        conn.execute(
            """INSERT INTO dream_price(appid, day, retail, keyshop) VALUES(?, ?, ?, ?)
               ON CONFLICT(appid, day) DO UPDATE SET
                 retail = CASE WHEN excluded.retail IS NULL THEN retail WHEN retail IS NULL THEN excluded.retail
                          ELSE MIN(retail, excluded.retail) END,
                 keyshop = CASE WHEN excluded.keyshop IS NULL THEN keyshop WHEN keyshop IS NULL THEN excluded.keyshop
                           ELSE MIN(keyshop, excluded.keyshop) END""",
            (int(appid), day, p.get("retail"), p.get("keyshop")),
        )
    conn.execute("DELETE FROM dream_price WHERE day < ?", (_day(now - KEEP_DAYS * 86400),))
    conn.commit()
    return n


def mark_error(conn, ids: List[int], error: str, now: Optional[int] = None) -> None:
    """Falha de rede ou limite: o cache fica como estava e o próximo intervalo tenta de novo."""
    now = int(now or time.time())
    for appid in ids:
        conn.execute("UPDATE dream SET error=?, checked_at=? WHERE appid=?", (error[:40], now - TTL_S + 900, appid))
    conn.commit()


def history(conn, appid: Any, days: int = 183) -> List[Dict[str, Any]]:
    ids = clean_ids([appid])
    if not ids:
        return []
    since = _day(int(time.time()) - max(1, min(int(days), KEEP_DAYS)) * 86400)
    rows = conn.execute(
        "SELECT day, retail, keyshop FROM dream_price WHERE appid=? AND day >= ? ORDER BY day", (ids[0], since)
    ).fetchall()
    return [dict(r) for r in rows]


def _cached_gg(conn_factory: Callable[[], Any], ids: List[int]) -> Dict[int, Dict[str, Any]]:
    conn = conn_factory()
    try:
        out = {}
        for appid in ids:
            r = conn.execute(
                "SELECT retail, keyshop, low_retail, low_keyshop, currency, url FROM dream WHERE appid=? AND url IS NOT NULL",
                (appid,),
            ).fetchone()
            if r is not None:
                out[appid] = dict(r)
        return out
    finally:
        conn.close()


def refresh(conn_factory: Callable[[], Any], key: str, region: str, force: bool, fetch: Fetch = default_fetch) -> Dict[str, Any]:
    """Atualiza os preços vencidos (ou todos, com force). Roda numa thread; o banco é aberto só para ler e gravar."""
    conn = conn_factory()
    try:
        ids = stale_ids(conn, force)
    finally:
        conn.close()
    if not ids:
        return {"updated": 0, "error": None}
    error = None
    gg: Dict[int, Dict[str, Any]] = {}
    steam: Dict[int, Dict[str, Any]] = {}
    try:
        gg = fetch_gg(ids, key, region, fetch)
    except DreamError as e:
        error = str(e)
        gg = _cached_gg(conn_factory, ids)  # GG.deals fora do ar: fica o último preço guardado
    try:
        steam = fetch_steam(ids, region, fetch)
    except DreamError as e:
        error = error or str(e)
    conn = conn_factory()
    try:
        prices = {a: merge(gg.get(a), steam.get(a)) for a in ids if a in gg or a in steam}
        n = save_prices(conn, prices, error=error) if prices else 0
        missing = [a for a in ids if a not in prices]
        if missing and error:
            mark_error(conn, missing, error)
        elif missing:
            save_prices(conn, {a: merge(None, None) for a in missing})  # sem preço em nenhuma loja
    finally:
        conn.close()
    return {"updated": n, "error": error}
