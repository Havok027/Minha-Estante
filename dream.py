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
STEAM_PRICES = "https://store.steampowered.com/api/appdetails"
STEAM_SEARCH = "https://store.steampowered.com/api/storesearch/"
WISHLIST_API = "https://api.steampowered.com/IWishlistService/GetWishlist/v1/"
STORE_ITEMS = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/"
TEST_APPID = 220  # Half-Life 2: jogo estável para testar a chave
REGIONS = ("au", "be", "br", "ca", "ch", "de", "dk", "es", "eu", "fi", "fr", "gb", "ie", "it", "nl", "no", "pl", "se", "us")
STEAM_CC = {"eu": "de"}  # a Steam não tem região "eu"
DEFAULT_REGION = "br"
MAX_ITEMS = 100
TTL_S = 6 * 3600  # preços valem 6 h; antes disso só com "Atualizar preços"
FORCE_GAP_S = 120  # "Atualizar preços" repetido em menos de 2 min usa o cache
KEEP_DAYS = 400
SEARCH_MAX = 8

ITAD_API = "https://api.isthereanydeal.com"
ITAD_SITE = "https://isthereanydeal.com/game/"
ITAD_COUNTRY = {"eu": "DE"}
# moeda local de cada região: o IsThereAnyDeal mistura lojas que cobram em dólar ou euro
CURRENCY = {"au": "AUD", "br": "BRL", "ca": "CAD", "ch": "CHF", "dk": "DKK", "gb": "GBP", "no": "NOK", "pl": "PLN", "se": "SEK", "us": "USD",
            **{r: "EUR" for r in ("be", "de", "es", "eu", "fi", "fr", "ie", "it", "nl")}}
HIST_MONTHS = 12
HIST_DAYS = 410  # janela pedida ao histórico: o preço vigente no começo do mês mais antigo precisa estar nela
ALERT_REPEAT_S = 7 * 86400  # o mesmo jogo só avisa de novo depois de 7 dias (ou se o preço cair mais)
ALERT_DEFAULTS = {"on": True, "min_cut": 30, "low1y": True}
HIST_EVERY_S = 3 * 86400

Fetch = Callable[..., Any]

SCHEMA = """
CREATE TABLE IF NOT EXISTS dream (
    appid INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    added_at INTEGER NOT NULL,
    retail REAL, keyshop REAL, low_retail REAL, low_keyshop REAL,
    steam_initial REAL, steam_final REAL, steam_discount INTEGER,
    currency TEXT, url TEXT,
    checked_at INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    src TEXT
);
CREATE TABLE IF NOT EXISTS dream_skip (
    appid INTEGER PRIMARY KEY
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

def default_fetch(url: str, headers: Optional[Dict[str, str]] = None, timeout: int = 15, body: Any = None) -> Any:
    hdrs = {"User-Agent": UA, "Accept": "application/json", **(headers or {})}
    data = None
    if body is not None:
        data = json.dumps(body, separators=(",", ":")).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read(2_000_000).decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403):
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


# ---------------------------------------------------------------- IsThereAnyDeal

def itad_country(region: Any) -> str:
    r = norm_region(region)
    return ITAD_COUNTRY.get(r, r.upper())


def itad_lookup(appid: int, key: str, fetch: Fetch = default_fetch) -> Dict[str, str]:
    """appid da Steam -> id e slug do jogo no IsThereAnyDeal ({} se o site não conhece o jogo)."""
    q = urllib.parse.urlencode({"key": key, "appid": int(appid)})
    resp = fetch(f"{ITAD_API}/games/lookup/v1?{q}", None)
    game = resp.get("game") if isinstance(resp, dict) and resp.get("found") else None
    if not isinstance(game, dict) or not game.get("id"):
        return {}
    return {"id": str(game["id"]), "slug": str(game.get("slug") or "")}


def _cur(price: Any) -> str:
    return str(price.get("currency") or "")[:3].upper() if isinstance(price, dict) else ""


def region_currency(found: List[str], region: Any) -> str:
    """Moeda a usar entre as recebidas: a da região; se nenhuma loja a usa, a mais comum. Nunca se misturam moedas."""
    local = CURRENCY[norm_region(region)]
    found = [c for c in found if c]
    return local if local in found or not found else max(sorted(set(found)), key=found.count)


def pick_deals(deals: Any, region: Any = DEFAULT_REGION) -> Dict[str, Any]:
    """Melhor preço entre todas as lojas da região (oficiais ou keyshops), com o nome da loja e o preço normal dela."""
    best: Dict[str, Any] = {"retail": None, "retail_shop": None, "regular": None, "cut": None, "currency": None}
    deals = [d for d in deals if isinstance(d, dict)] if isinstance(deals, list) else []
    want = region_currency([_cur(d.get("price")) for d in deals], region)
    for d in deals:
        if _cur(d.get("price")) not in ("", want):
            continue
        price = d.get("price") if isinstance(d.get("price"), dict) else {}
        v = money(price.get("amount"))
        if v is None or v <= 0:
            continue
        if best["retail"] is None or v < best["retail"]:
            reg = money((d.get("regular") or {}).get("amount")) if isinstance(d.get("regular"), dict) else None
            try:
                cut = int(d.get("cut"))
            except (TypeError, ValueError):
                cut = None
            if cut is None and reg:
                cut = max(0, round((1 - v / reg) * 100))
            best.update(
                retail=v,
                retail_shop=str((d.get("shop") or {}).get("name") or "")[:40] or None,
                regular=reg,
                cut=max(0, min(99, cut)) if cut is not None else None,
                currency=str(price.get("currency") or "")[:3] or None,
            )
    return best


def fetch_itad(ids: List[int], key: str, region: str, known: Optional[Dict[int, str]] = None,
               fetch: Fetch = default_fetch) -> Dict[int, Dict[str, Any]]:
    """Preços atuais (oficial x keyshop, com o nome da loja) pelo IsThereAnyDeal. `known` = appid -> id já descoberto."""
    ids = clean_ids(ids)
    if not ids or not key:
        return {}
    known = dict(known or {})
    out: Dict[int, Dict[str, Any]] = {}
    slugs: Dict[int, str] = {}
    for a in ids:
        if a in known:
            continue
        info = itad_lookup(a, key, fetch)
        known[a] = info.get("id", "")
        slugs[a] = info.get("slug", "")
        out[a] = {"itad_id": known[a], "itad_slug": slugs[a], "url": (ITAD_SITE + slugs[a] + "/info/") if slugs[a] else None}
    uuids = [known[a] for a in ids if known.get(a)]
    prices: Dict[str, Any] = {}
    if uuids:
        q = urllib.parse.urlencode({"key": key, "country": itad_country(region)})
        resp = fetch(f"{ITAD_API}/games/prices/v3?{q}", None, body=uuids)
        for row in resp if isinstance(resp, list) else []:
            if isinstance(row, dict) and row.get("id"):
                prices[str(row["id"])] = row
    for a in ids:
        base = out.setdefault(a, {})
        gid = known.get(a)
        if not gid:
            continue
        row = prices.get(gid) or {}
        best = pick_deals(row.get("deals"), region)
        hl = row.get("historyLow") if isinstance(row.get("historyLow"), dict) else {}
        want = best["currency"] or CURRENCY[norm_region(region)]
        for field, k in (("low_1y", "y1"), ("low_retail", "all")):
            low = hl.get(k) if isinstance(hl.get(k), dict) else {}
            best[field] = money(low.get("amount")) if _cur(low) in ("", want) else None
        base.update(best)
        base.setdefault("itad_id", gid)
    return out


def _ts(v: Any) -> Optional[float]:
    import datetime

    try:
        d = datetime.datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except ValueError:
        return None
    return d.timestamp()


def month_starts(now: int, months: int = HIST_MONTHS) -> List[Any]:
    lt = time.localtime(now)
    y, m = lt.tm_year, lt.tm_mon
    out = []
    for i in range(months - 1, -1, -1):
        mm = m - i
        yy = y
        while mm < 1:
            mm += 12
            yy -= 1
        out.append((yy, mm))
    return out


def monthly_lows(events: Any, now: Optional[int] = None, months: int = HIST_MONTHS,
                 region: Any = DEFAULT_REGION) -> List[Dict[str, Any]]:
    """Do registro de mudanças de preço (uma linha por loja a cada mudança) tira o MENOR preço de cada mês entre todas
    as lojas. O preço que já estava valendo no começo do mês conta."""
    now = int(now or time.time())
    shops: Dict[str, List[Any]] = {}
    events = events if isinstance(events, list) else []

    def cur_of(e: Any) -> str:
        try:
            return _cur(e["deal"]["price"])
        except (KeyError, TypeError):
            return ""

    want = region_currency([cur_of(e) for e in events], region)
    for e in events:
        if cur_of(e) not in ("", want):
            continue
        try:
            ts = _ts(e["timestamp"])
            price = money(e["deal"]["price"]["amount"])
            name = str(e["shop"]["name"])
        except (KeyError, TypeError):
            continue
        if ts is None or price is None:
            continue
        shops.setdefault(name, []).append((ts, price))
    out = []
    for (yy, mm) in month_starts(now, months):
        start = time.mktime((yy, mm, 1, 0, 0, 0, 0, 0, -1))
        ny, nm = (yy + 1, 1) if mm == 12 else (yy, mm + 1)
        end = time.mktime((ny, nm, 1, 0, 0, 0, 0, 0, -1))
        low = None
        for ev in shops.values():
            ev.sort()
            cand = [p for t_, p in ev if start <= t_ < end]
            before = [p for t_, p in ev if t_ < start]
            if before:
                cand.append(before[-1])
            if cand:
                v = min(cand)
                low = v if low is None else min(low, v)
        if low is not None:
            out.append({"year": yy, "month": mm, "price": low})
    return out


def fetch_history(itad_id: str, key: str, region: str, now: Optional[int] = None, fetch: Fetch = default_fetch) -> List[Dict[str, Any]]:
    import datetime

    now = int(now or time.time())
    since = datetime.datetime.fromtimestamp(now - HIST_DAYS * 86400, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    q = urllib.parse.urlencode({"key": key, "id": itad_id, "country": itad_country(region), "since": since})
    resp = fetch(f"{ITAD_API}/games/history/v2?{q}", None)
    return monthly_lows(resp, now, region=region)


def save_history(conn, appid: int, lows: List[Dict[str, Any]], now: Optional[int] = None) -> int:
    """Grava o menor preço de cada mês como um ponto no dia 15 (mês atual: dia 1); o gráfico junta por mês."""
    now = int(now or time.time())
    cur = time.localtime(now)
    n = 0
    for r in lows:
        is_cur = (r["year"], r["month"]) == (cur.tm_year, cur.tm_mon)
        day = f"{r['year']:04d}-{r['month']:02d}-{'01' if is_cur else '15'}"
        conn.execute(
            """INSERT INTO dream_price(appid, day, retail, keyshop) VALUES(?, ?, ?, NULL)
               ON CONFLICT(appid, day) DO UPDATE SET retail=excluded.retail, keyshop=NULL""",
            (int(appid), day, r.get("price")),
        )
        n += 1
    conn.execute("UPDATE dream SET hist_at=? WHERE appid=?", (now, int(appid)))
    conn.commit()
    return n


def refresh_history(conn_factory: Callable[[], Any], key: str, region: str, fetch: Fetch = default_fetch,
                    now: Optional[int] = None, limit: int = 60) -> int:
    """Traz o histórico de 12 meses do IsThereAnyDeal dos jogos que ainda não o têm (ou o têm velho). Falha de rede para e tenta depois."""
    now = int(now or time.time())
    conn = conn_factory()
    try:
        rows = [(int(r[0]), str(r[1])) for r in conn.execute(
            "SELECT appid, itad_id FROM dream WHERE itad_id IS NOT NULL AND itad_id != '' AND hist_at < ? LIMIT ?",
            (now - HIST_EVERY_S, limit))]
    finally:
        conn.close()
    done = 0
    for appid, gid in rows:
        try:
            lows = fetch_history(gid, key, region, now, fetch)
        except DreamError as e:
            if str(e) in ("rate_limit", "bad_key", "network"):
                break
            lows = []
        conn = conn_factory()
        try:
            save_history(conn, appid, lows, now)
        finally:
            conn.close()
        done += 1
    return done


def test_itad(key: str, region: str, fetch: Fetch = default_fetch) -> Dict[str, Any]:
    key = (key or "").strip()
    if not key:
        return {"ok": False, "error": "no_key"}
    try:
        info = itad_lookup(TEST_APPID, key, fetch)
    except DreamError as e:
        return {"ok": False, "error": str(e)}
    return {"ok": True, "error": None, "found": bool(info)}


# ---------------------------------------------------------------- alertas de promoção

def alert_rules(settings: Dict[str, Any]) -> Dict[str, Any]:
    """Regras do usuário (Configurar alertas): liga/desliga, desconto mínimo e menor preço em 1 ano."""
    try:
        cut = int(settings.get("alert_min_cut"))
    except (TypeError, ValueError):
        cut = ALERT_DEFAULTS["min_cut"]
    return {
        "on": str(settings.get("alert_on", "1")) != "0",
        "min_cut": max(5, min(90, cut)),
        "low1y": str(settings.get("alert_low1y", "1")) != "0",
    }


def _reasons(r: Any, rules: Dict[str, Any]) -> List[str]:
    price = r["retail"]
    if price is None or not rules.get("on"):
        return []
    out = []
    if r["target"] is not None and price <= r["target"] + 0.005:
        out.append("target")
    cut = r["cut"] if r["cut"] is not None else (r["steam_discount"] or 0)
    if cut >= int(rules.get("min_cut", 30)):
        out.append("cut")
    if rules.get("low1y") and cut > 0:
        lows = [v for v in (r["low_1y"],) if v]
        if lows and price <= min(lows) + 0.005:
            out.append("low1y")
    return out


def evaluate_alerts(conn, rules: Dict[str, Any], now: Optional[int] = None) -> List[Dict[str, Any]]:
    """Marca os jogos que cumprem alguma regra (selo na aba) e devolve os que merecem um aviso agora: primeira vez,
    preço menor que o do último aviso, ou 7 dias depois. Saiu da promoção: zera, e a próxima avisa de novo."""
    now = int(now or time.time())
    purge_owned(conn)
    out = []
    for r in conn.execute("SELECT * FROM dream").fetchall():
        why = _reasons(r, rules)
        if not why:
            conn.execute("UPDATE dream SET promo=0, alert_price=NULL WHERE appid=?", (r["appid"],))
            continue
        price = r["retail"]
        fresh = r["alert_price"] is None or price < r["alert_price"] - 0.005 or now - int(r["alert_at"] or 0) >= ALERT_REPEAT_S
        if fresh:
            conn.execute("UPDATE dream SET promo=1, alert_price=?, alert_at=? WHERE appid=?", (price, now, r["appid"]))
            out.append({"appid": r["appid"], "name": r["name"], "price": price, "currency": r["currency"],
                        "shop": r["retail_shop"], "cut": r["cut"] or r["steam_discount"] or 0, "reasons": why})
        else:
            conn.execute("UPDATE dream SET promo=1 WHERE appid=?", (r["appid"],))
    conn.commit()
    return out


def set_target(conn, appid: Any, value: Any) -> Optional[float]:
    """Preço-alvo de um jogo (avisa quando o preço chegar nele ou abaixo). Vazio/0 remove."""
    ids = clean_ids([appid])
    if not ids:
        return None
    v = money(value)
    v = v if v is not None and 0 < v <= 100000 else None
    conn.execute("UPDATE dream SET target=?, alert_price=NULL WHERE appid=?", (v, ids[0]))
    conn.commit()
    return v


def merge(gg: Optional[Dict[str, Any]], steam: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Junta as fontes: o melhor preço do IsThereAnyDeal ou, sem ele, o da Steam."""
    gg = gg or {}
    st = steam or {}
    price = gg.get("retail")
    shop, regular, cut = gg.get("retail_shop"), gg.get("regular"), gg.get("cut")
    if price is None:
        price = st.get("steam_final")
        shop = "Steam" if price is not None else None
        regular = st.get("steam_initial")
        cut = st.get("steam_discount")
    return {
        "retail": price,
        "retail_shop": shop,
        "regular": regular,
        "cut": cut,
        "low_1y": gg.get("low_1y"),
        "keyshop": None,
        "keyshop_shop": None,
        "itad_id": gg.get("itad_id"),
        "itad_slug": gg.get("itad_slug"),
        "low_retail": gg.get("low_retail"),
        "low_keyshop": None,
        "steam_initial": st.get("steam_initial"),
        "steam_final": st.get("steam_final"),
        "steam_discount": st.get("steam_discount"),
        "currency": gg.get("currency") or st.get("steam_currency"),
        "url": gg.get("url"),
    }


# ---------------------------------------------------------------- banco

def ensure(conn) -> None:
    conn.executescript(SCHEMA)
    cols = {r[1] for r in conn.execute("PRAGMA table_info(dream)")}
    for c, typ in (("cover", "TEXT"), ("header", "TEXT"), ("retail_shop", "TEXT"), ("keyshop_shop", "TEXT"),
                   ("itad_id", "TEXT"), ("itad_slug", "TEXT"), ("hist_at", "INTEGER NOT NULL DEFAULT 0"),
                   ("regular", "REAL"), ("cut", "INTEGER"), ("low_1y", "REAL"), ("target", "REAL"),
                   ("promo", "INTEGER NOT NULL DEFAULT 0"), ("alert_price", "REAL"), ("alert_at", "INTEGER NOT NULL DEFAULT 0"),
                   ("src", "TEXT")):
        if c not in cols:  # v0.17.31+: capas reais, lojas, IsThereAnyDeal e alertas
            conn.execute(f"ALTER TABLE dream ADD COLUMN {c} {typ}")
            if c == "regular":  # preço único e 12 meses: busca o histórico de novo uma vez
                conn.execute("UPDATE dream SET hist_at=0, checked_at=0")
    if "cur_fix" not in cols:  # v0.17.37: apaga o histórico que misturou moedas e busca de novo
        conn.execute("ALTER TABLE dream ADD COLUMN cur_fix INTEGER")
        conn.execute("DELETE FROM dream_price WHERE appid IN (SELECT appid FROM dream WHERE itad_id != '')")
        conn.execute("UPDATE dream SET hist_at=0, checked_at=0, low_1y=NULL, low_retail=NULL, alert_price=NULL WHERE itad_id != ''")
    conn.commit()


def _day(ts: int) -> str:
    return time.strftime("%Y-%m-%d", time.localtime(ts))


_BEST = "CASE WHEN retail IS NULL THEN keyshop WHEN keyshop IS NULL THEN retail ELSE MIN(retail, keyshop) END"


def purge_owned(conn) -> int:
    """Jogo do Meu Sonho que já está na biblioteca (comprado) sai da aba, dos alertas e das atualizações de preço.
    Fica em dream_skip para a importação da lista de desejos não trazer de volta."""
    ids = [int(r[0]) for r in conn.execute(
        "SELECT d.appid FROM dream d JOIN games g ON g.appid = d.appid WHERE g.platform = 'steam'").fetchall()]
    for a in ids:
        conn.execute("DELETE FROM dream WHERE appid=?", (a,))
        conn.execute("DELETE FROM dream_price WHERE appid=?", (a,))
        conn.execute("INSERT OR IGNORE INTO dream_skip(appid) VALUES(?)", (a,))
    if ids:
        conn.commit()
    return len(ids)


def list_items(conn) -> List[Dict[str, Any]]:
    purge_owned(conn)
    since6 = _day(int(time.time()) - 183 * 86400)
    since12 = _day(int(time.time()) - 370 * 86400)
    rows = conn.execute(
        f"""SELECT d.*, (SELECT MIN({_BEST}) FROM dream_price p WHERE p.appid = d.appid AND p.day >= ?) AS low6_retail,
                  (SELECT MIN({_BEST}) FROM dream_price p WHERE p.appid = d.appid AND p.day >= ?) AS low12
           FROM dream d ORDER BY d.added_at DESC""",
        (since6, since12),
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
        "INSERT INTO dream(appid, name, added_at, src) VALUES(?, ?, ?, 'm') ON CONFLICT(appid) DO UPDATE SET name=excluded.name",
        (ids[0], nm, int(time.time())),
    )
    conn.execute("DELETE FROM dream_skip WHERE appid=?", (ids[0],))
    conn.commit()
    return get_item(conn, ids[0]) or {}


def remove(conn, appid: Any) -> bool:
    ids = clean_ids([appid])
    if not ids:
        return False
    conn.execute("DELETE FROM dream WHERE appid=?", (ids[0],))
    conn.execute("DELETE FROM dream_price WHERE appid=?", (ids[0],))
    conn.execute("INSERT OR IGNORE INTO dream_skip(appid) VALUES(?)", (ids[0],))  # a importação automática não traz de volta
    conn.commit()
    return True


def stale_ids(conn, force: bool, now: Optional[int] = None) -> List[int]:
    now = int(now or time.time())
    purge_owned(conn)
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
               steam_discount=?, currency=COALESCE(?, currency), url=COALESCE(?, url), checked_at=?, error=?,
               retail_shop=?, keyshop_shop=?, itad_id=COALESCE(?, itad_id), itad_slug=COALESCE(?, itad_slug),
               regular=?, cut=?, low_1y=COALESCE(?, low_1y)
               WHERE appid=?""",
            (p.get("retail"), p.get("keyshop"), p.get("low_retail"), p.get("low_keyshop"), p.get("steam_initial"),
             p.get("steam_final"), p.get("steam_discount"), p.get("currency"), p.get("url"), now,
             error[:40] if error else None, p.get("retail_shop"), p.get("keyshop_shop"), p.get("itad_id"),
             p.get("itad_slug"), p.get("regular"), p.get("cut"), p.get("low_1y"), int(appid)),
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


def history(conn, appid: Any, days: int = 370) -> List[Dict[str, Any]]:
    ids = clean_ids([appid])
    if not ids:
        return []
    since = _day(int(time.time()) - max(1, min(int(days), KEEP_DAYS)) * 86400)
    rows = conn.execute(
        f"SELECT day, {_BEST} AS price FROM dream_price WHERE appid=? AND day >= ? ORDER BY day", (ids[0], since)
    ).fetchall()
    return [dict(r) for r in rows]


def _cached_prices(conn_factory: Callable[[], Any], ids: List[int]) -> Dict[int, Dict[str, Any]]:
    conn = conn_factory()
    try:
        out = {}
        for appid in ids:
            r = conn.execute(
                "SELECT retail, retail_shop, regular, cut, low_1y, low_retail, currency, url FROM dream WHERE appid=? AND url IS NOT NULL",
                (appid,),
            ).fetchone()
            if r is not None:
                out[appid] = dict(r)
        return out
    finally:
        conn.close()


def refresh(conn_factory: Callable[[], Any], itad_key: str, region: str, force: bool, fetch: Fetch = default_fetch,
            rules: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Atualiza os preços vencidos (ou todos, com force) pelo IsThereAnyDeal, que dá o melhor preço da região, o nome da
    loja e o histórico de 12 meses; sem chave, só o preço da Steam. Com `rules`, avalia os alertas no fim."""
    res = _refresh_prices(conn_factory, itad_key, region, force, fetch)
    if itad_key:
        try:
            refresh_history(conn_factory, itad_key, region, fetch)
        except Exception:  # noqa: BLE001  (o histórico nunca derruba a atualização de preços)
            pass
    if rules is not None:
        conn = conn_factory()
        try:
            res["alerts"] = evaluate_alerts(conn, rules)
        finally:
            conn.close()
    return res


def _refresh_prices(conn_factory: Callable[[], Any], itad_key: str, region: str, force: bool, fetch: Fetch) -> Dict[str, Any]:
    try:
        refresh_assets(conn_factory, region, fetch, force)  # capas: independente do preço, nunca derruba a atualização
    except Exception:  # noqa: BLE001
        pass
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
        gg = {}
        if itad_key:
            conn = conn_factory()
            try:
                known = {int(r[0]): str(r[1]) for r in conn.execute("SELECT appid, itad_id FROM dream WHERE itad_id IS NOT NULL")}
            finally:
                conn.close()
            gg = fetch_itad(ids, itad_key, region, known, fetch)
    except DreamError as e:
        error = str(e)
        gg = _cached_prices(conn_factory, ids)  # fonte fora do ar: fica o último preço guardado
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


# ------------------------------------------------- lista de desejos da Steam

def valid_steamid(steamid: Any) -> str:
    import re

    sid = str(steamid or "").strip()
    return sid if re.fullmatch(r"7656\d{13}", sid) else ""


def fetch_wishlist(steamid: str, fetch: Fetch = default_fetch) -> List[int]:
    """Appids da lista de desejos pública, por prioridade (sem prioridade por último, mais novos primeiro).
    Lista privada ou vazia volta como []: a Steam responde 200 com o corpo vazio nos dois casos."""
    sid = valid_steamid(steamid)
    if not sid:
        raise DreamError("no_steamid")
    resp = fetch(f"{WISHLIST_API}?{urllib.parse.urlencode({'steamid': sid})}", None)
    items = ((resp or {}).get("response") or {}).get("items") if isinstance(resp, dict) else None
    rows = []
    for it in items or []:
        try:
            rows.append((int(it["appid"]), int(it.get("priority") or 0), int(it.get("date_added") or 0)))
        except (KeyError, TypeError, ValueError):
            continue
    rows.sort(key=lambda r: (r[1] == 0, r[1], -r[2]))
    out: List[int] = []
    for r in rows:
        if r[0] > 0 and r[0] not in out:
            out.append(r[0])
    return out


def fetch_names(appids: List[int], region: str, fetch: Fetch = default_fetch) -> Dict[int, str]:
    """Nomes pela loja da Steam (IStoreBrowseService, sem chave), em lotes; lote que falhar fica sem nome."""
    cc = STEAM_CC.get(norm_region(region), norm_region(region)).upper()
    out: Dict[int, str] = {}
    for i in range(0, len(appids), 50):
        chunk = appids[i : i + 50]
        payload = json.dumps(
            {"ids": [{"appid": a} for a in chunk], "context": {"language": "portuguese", "country_code": cc}, "data_request": {}},
            separators=(",", ":"),
        )
        try:
            resp = fetch(f"{STORE_ITEMS}?{urllib.parse.urlencode({'input_json': payload})}", None)
        except DreamError:
            continue
        for it in ((resp or {}).get("response") or {}).get("store_items") or [] if isinstance(resp, dict) else []:
            try:
                out[int(it.get("appid") or it.get("id"))] = str(it.get("name") or "")[:200]
            except (TypeError, ValueError):
                continue
    return {k: v for k, v in out.items() if v}


ASSET_HOST = "https://shared.akamai.steamstatic.com/store_item_assets/"
ASSET_BATCH = 50


def _asset_url(fmt: Any, name: Any) -> Optional[str]:
    if not isinstance(fmt, str) or not isinstance(name, str) or not name:
        return None
    return ASSET_HOST + fmt.replace("${FILENAME}", name).lstrip("/")


def fetch_assets(appids: List[int], region: str, fetch: Fetch = default_fetch) -> Dict[int, Dict[str, str]]:
    """Endereços reais das capas pela loja da Steam (jogos novos têm caminho com hash e não existem na CDN antiga).
    Só entram no resultado os appids cujo lote respondeu: \"\" = a Steam respondeu e não tem capa; ausente = tentar depois."""
    cc = STEAM_CC.get(norm_region(region), norm_region(region)).upper()
    out: Dict[int, Dict[str, str]] = {}
    ids = clean_ids(appids)
    for i in range(0, len(ids), ASSET_BATCH):
        chunk = ids[i : i + ASSET_BATCH]
        payload = json.dumps(
            {"ids": [{"appid": a} for a in chunk], "context": {"language": "portuguese", "country_code": cc},
             "data_request": {"include_assets": True}},
            separators=(",", ":"),
        )
        try:
            resp = fetch(f"{STORE_ITEMS}?{urllib.parse.urlencode({'input_json': payload})}", None)
        except DreamError:
            continue
        items = ((resp or {}).get("response") or {}).get("store_items") if isinstance(resp, dict) else None
        if not isinstance(resp, dict) or items is None:
            continue
        for a in chunk:
            out[a] = {"cover": "", "header": ""}
        for it in items or []:
            try:
                a = int(it.get("appid") or it.get("id"))
            except (TypeError, ValueError):
                continue
            assets = it.get("assets") if isinstance(it, dict) else None
            if not isinstance(assets, dict) or a not in out:
                continue
            fmt = assets.get("asset_url_format")
            out[a] = {
                "cover": _asset_url(fmt, assets.get("library_capsule")) or "",
                "header": _asset_url(fmt, assets.get("header")) or "",
            }
    return out


_assets_try = 0.0  # última tentativa: sem resposta da Steam, só tenta de novo depois de 1 h (ou com "Atualizar preços")
ASSET_RETRY_S = 3600


def refresh_assets(conn_factory: Callable[[], Any], region: str, fetch: Fetch = default_fetch, force: bool = False) -> int:
    """Completa as capas que faltam (uma busca por jogo, guardada no banco). Falha de rede deixa para a próxima vez."""
    global _assets_try
    if not force and time.time() - _assets_try < ASSET_RETRY_S:
        return 0
    conn = conn_factory()
    try:
        ids = [int(r[0]) for r in conn.execute("SELECT appid FROM dream WHERE cover IS NULL LIMIT 100")]
    finally:
        conn.close()
    if not ids:
        return 0
    _assets_try = time.time()
    found = fetch_assets(ids, region, fetch)
    if not found:
        return 0
    conn = conn_factory()
    try:
        for a, v in found.items():
            conn.execute("UPDATE dream SET cover=?, header=? WHERE appid=?", (v["cover"], v["header"], a))
        conn.commit()
    finally:
        conn.close()
    return len(found)


def pending_ids(conn, appids: List[int], manual: bool = False) -> List[int]:
    """Da lista de desejos, os que ainda não estão no Meu Sonho (e que você não removeu), até caber no limite.
    A importação manual perdoa os removidos."""
    if manual:
        conn.execute("DELETE FROM dream_skip")
        conn.commit()
    have = {int(r[0]) for r in conn.execute("SELECT appid FROM dream")}
    owned = {int(r[0]) for r in conn.execute("SELECT appid FROM games WHERE appid IS NOT NULL AND platform = 'steam'")}  # já comprados
    skip = {int(r[0]) for r in conn.execute("SELECT appid FROM dream_skip")} | owned
    room = MAX_ITEMS - len(have)
    out: List[int] = []
    for a in appids:
        if a in have or a in skip:
            continue
        if len(out) >= room:
            break
        out.append(a)
    return out


def sync_wishlist(conn, appids: List[int]) -> int:
    """Espelha a lista de desejos: o que veio dela e saiu da lista sai do Meu Sonho (jogos que você adicionou à mão ficam).
    Registro antigo, sem origem gravada, conta como vindo da lista, a não ser que tenha preço-alvo.
    Os que já estão na lista são marcados como vindos dela. Lista vazia ou privada nunca remove nada."""
    ids = set(clean_ids(appids))
    if not ids:
        return 0
    for a in ids:
        conn.execute("UPDATE dream SET src='w' WHERE appid=?", (a,))
    rows = conn.execute("SELECT appid FROM dream WHERE src='w' OR (src IS NULL AND alert_price IS NULL)")
    gone = [int(r[0]) for r in rows if int(r[0]) not in ids]
    for a in gone:
        conn.execute("DELETE FROM dream WHERE appid=?", (a,))
        conn.execute("DELETE FROM dream_price WHERE appid=?", (a,))
    conn.commit()
    return len(gone)


def import_wishlist(conn, appids: List[int], names: Dict[int, str]) -> int:
    now = int(time.time())
    n = 0
    for a in clean_ids(appids):
        cur = conn.execute(
            "INSERT OR IGNORE INTO dream(appid, name, added_at, src) VALUES(?, ?, ?, 'w')", (a, names.get(a) or f"App {a}", now - n)
        )
        n += cur.rowcount
    # nomes que ficaram provisórios ("App 123") são completados quando a loja responde
    for a, nm in names.items():
        conn.execute("UPDATE dream SET name=? WHERE appid=? AND name LIKE 'App %'", (nm, a))
    conn.commit()
    return n


def last_ok(conn) -> int:
    """Hora da última atualização que o GG.deals respondeu sem erro (0 = nunca)."""
    r = conn.execute("SELECT MAX(checked_at) FROM dream WHERE error IS NULL AND url IS NOT NULL").fetchone()
    return int(r[0] or 0)
