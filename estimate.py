"""Lógica pura da estimativa de zerado: normalização, match fuzzy e confiança."""
import difflib
import math
import re
import time
import unicodedata
from typing import Any, Dict, Iterable, List, Optional, Tuple

MIN_PLAYTIME_MIN = 30  # abaixo disso o jogo só fica mapeado, sem card
ACH_FINISHED_PCT = 85  # conquistas a partir daqui sugerem "zerei"
DROPPED_DAYS = 365  # sem jogar há mais de 1 ano sugere "desisti"...
DROPPED_MAX_MIN = 7 * 60  # ...só com menos de 7 h jogadas
QUICK_DAYS = 180  # testou (menos de 2 h) e parou há 6 meses
QUICK_MAX_MIN = 120
PLAYING_DAYS = 60  # jogado nos últimos 60 dias sugere "jogando"
NEW_DAYS = 15  # "novo": comprado/adicionado há menos de 15 dias
RECENT_OPEN_DAYS = 10  # aberto há menos de 10 dias: selo "Jogando" em Para decidir
RULE_DEFAULTS = {
    "auto_play_h": 2,  # horas jogadas na janela para ir sozinho a Jogando
    "auto_play_days": 7,  # tamanho da janela, em dias
    "auto_drop_play_days": 30,  # Jogando sem abrir por tantos dias vai a Desisti
    "auto_drop_queue_days": 60,  # Quero zerar sem abrir por tantos dias vai a Desisti
    "uninstall_drop_days": 40,  # Jogando desinstalado: sem abrir há mais que isso vai a Desisti; senão volta a Quero zerar
    "live_idle_days": 40,  # Live service sem abrir por tantos dias sai da estante e vai a Ignorados (Baú)
    "ignored_h": 2,  # horas na janela (depois de ignorar) para o jogo sair de Ignorados e ir a Jogando
    "new_days": NEW_DAYS,  # filtro automático (muda o estado)
    "decide_new_days": NEW_DAYS,  # Para decidir (entrada com o selo Novo)
    "min_min": MIN_PLAYTIME_MIN,  # abaixo disso o jogo só fica mapeado
    "drop_days": DROPPED_DAYS,
    "drop_h": DROPPED_MAX_MIN // 60,
}
RULE_LIMITS = {
    "auto_play_h": (1, 24), "auto_play_days": (1, 30), "ignored_h": (1, 24), "auto_drop_play_days": (10, 365), "auto_drop_queue_days": (15, 730), "live_idle_days": (10, 365), "uninstall_drop_days": (10, 365), "new_days": (1, 90), "decide_new_days": (1, 90),
    "min_min": (0, 600), "drop_days": (30, 1500), "drop_h": (1, 200),
}
_ORDER = {"finished": 0, "live": 1, "playing": 1, "dropped": 2, None: 3}

_NOISE = re.compile(
    r"\b(the|goty|game of the year( edition)?|definitive edition|complete edition|"
    r"deluxe edition|enhanced edition|ultimate edition|standard edition|special edition|"
    r"anniversary edition|remastered|remaster|directors? cut)\b"
)


def rule_params(settings: Optional[Dict[str, str]] = None) -> Dict[str, int]:
    """Valores das regras ajustáveis em \"Configurar regras\" (configuração \"rule_<nome>\"), sempre dentro dos limites."""
    settings = settings or {}
    out: Dict[str, int] = {}
    for key, default in RULE_DEFAULTS.items():
        lo, hi = RULE_LIMITS[key]
        try:
            value = int(str(settings.get(f"rule_{key}", "")).strip())
        except ValueError:
            value = default
        out[key] = max(lo, min(hi, value))
    return out


def normalize_name(name: str) -> str:
    s = re.sub(r"[™®©℠]", " ", name or "")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = s.replace("&", " and ").replace("'", "").replace("’", "")
    s = re.sub(r"[^a-z0-9]+", " ", s)
    s = _NOISE.sub(" ", s)
    return re.sub(r"\s+", " ", s).strip()


def similarity(a: str, b: str) -> float:
    na, nb = normalize_name(a), normalize_name(b)
    if not na or not nb:
        return 0.0
    if na == nb:
        return 1.0
    ratio = difflib.SequenceMatcher(None, na, nb).ratio()
    ta, tb = set(na.split()), set(nb.split())
    jaccard = len(ta & tb) / len(ta | tb)
    return round(0.6 * ratio + 0.4 * jaccard, 4)


def best_match(
    name: str, candidates: Iterable[Dict[str, Any]], threshold: float = 0.82
) -> Tuple[Optional[Dict[str, Any]], float]:
    best: Optional[Dict[str, Any]] = None
    best_score = 0.0
    for c in candidates:
        score = similarity(name, str(c.get("name") or ""))
        if score > best_score:
            best, best_score = c, score
    if best is not None and best_score >= threshold:
        return best, best_score
    return None, best_score


def estimate(
    steam_min: int, main_min: int, last_played: int, now: Optional[float] = None
) -> Optional[Dict[str, Any]]:
    """razão = horas na Steam / história principal; confiança logística em torno de 0,95,
    reduzida para jogos tocados recentemente (provavelmente ainda em andamento)."""
    if steam_min <= 0 or main_min <= 0:
        return None
    now = time.time() if now is None else now
    ratio = steam_min / main_min
    base = 1.0 / (1.0 + math.exp(-10.0 * (ratio - 0.95)))
    idle_days = max(0.0, (now - last_played) / 86400.0) if last_played else 90.0
    idle = min(1.0, idle_days / 60.0)
    confidence = base * (0.75 + 0.25 * idle)
    return {
        "ratio": round(ratio, 3),
        "confidence": int(round(confidence * 100)),
        "idle_days": int(idle_days),
    }


def first_import(games: Iterable[Dict[str, Any]]) -> int:
    """Data da primeira sincronização (jogos importados nela não contam como novos)."""
    return min((int(g.get("added_at") or 0) for g in games if g.get("appid") is not None), default=0)


def new_days_ago(g: Dict[str, Any], first: int, now: float, days_max: int = NEW_DAYS) -> Optional[int]:
    """Dias desde a compra, se for novo. Sem data da Steam, usa a entrada no plugin
    (só para o que apareceu depois da primeira sincronização)."""
    if g.get("appid") is None:
        return None
    ts = int(g.get("purchased_at") or 0)
    if not ts:
        added = int(g.get("added_at") or 0)
        ts = added if added > first + 86400 else 0
    days = (now - ts) / 86400.0
    return max(0, int(days)) if ts and days < days_max else None


def candidates(
    games: List[Dict[str, Any]], threshold: int = 60, now: Optional[float] = None, off: Iterable[str] = (),
    params: Optional[Dict[str, int]] = None,
) -> List[Dict[str, Any]]:
    """Cards "Para decidir": jogos mapeados e já jogados que ainda não estão na estante.
    Cada card traz uma sugestão (zerei, jogando, live service ou desisti), mas quem escolhe é o usuário.
    Jogos que já têm estado (inclusive os movidos pelo filtro automático) não entram: já foram decididos."""
    now = time.time() if now is None else now
    off = set(off)  # regras desligadas em "Configurar regras"
    p = {**RULE_DEFAULTS, **(params or {})}
    out: List[Dict[str, Any]] = []
    first = first_import(games)
    for g in games:
        status = g.get("status")
        auto = False  # jogo com estado (até o que o filtro automático moveu) já foi decidido: fora da lista
        if g.get("hltb_dismissed") or status is not None:
            continue
        played = int(g.get("playtime_min") or 0)
        bought = new_days_ago(g, first, now, p["decide_new_days"])
        since = int(g.get("purchased_at") or g.get("added_at") or 0)
        unopened = bool(
            "dropped" not in off and g.get("appid") is not None and not played and not g.get("last_played")
            and since and now - since > p["drop_days"] * 86400
        )
        if not auto and played < p["min_min"] and bought is None and not unopened:
            continue
        last = int(g.get("last_played") or 0)
        idle_days = int(max(0.0, now - last) / 86400) if last else None
        main = int(g.get("hltb_main_min") or 0)
        est = estimate(played, main, last, now) if main > 0 else None
        total = int(g.get("ach_total") or 0)
        ach_pct = round(100 * int(g.get("ach_unlocked") or 0) / total) if total > 0 else None

        suggestion: Optional[str] = None
        strength = 0
        stale = idle_days is not None and (
            ("dropped" not in off and idle_days > p["drop_days"] and played < p["drop_h"] * 60)
            or ("quick" not in off and idle_days > QUICK_DAYS and played < QUICK_MAX_MIN)
        )
        if "finished" not in off and est and est["confidence"] >= threshold:
            suggestion, strength = "finished", est["confidence"]
        elif "ach" not in off and ach_pct is not None and ach_pct >= ACH_FINISHED_PCT:
            suggestion, strength = "finished", ach_pct
        elif stale:
            suggestion = "dropped"
        elif idle_days is not None and idle_days <= PLAYING_DAYS:
            suggestion = "playing"
        # tags da Steam (MMO, PvP sem modo solo): sugere Live service, a menos que esteja abandonado
        live_hint = bool(g.get("live_hint")) and not auto
        if live_hint and suggestion != "dropped":
            suggestion = "live"
        rule: Optional[str] = status if auto else None
        if not auto:
            if idle_days is not None and idle_days < RECENT_OPEN_DAYS:
                rule = "playing"
            elif bought is not None:
                rule = "queue"
            elif suggestion == "dropped":
                rule = "dropped"
            if live_hint and suggestion == "live":
                rule = "live"
        if unopened:
            rule = suggestion = "dropped"
        out.append({
            "rule": rule,
            "auto": auto or unopened,  # fora da lista principal, só nos atalhos
            "bought_days": bought,
            "id": g["id"],
            "suggestion": suggestion,
            "confidence": est["confidence"] if est else None,
            "ratio": est["ratio"] if est else None,
            "idle_days": idle_days,
            "ach_pct": ach_pct,
            "_k": (_ORDER[suggestion], -strength, -played, g["id"]),
        })
    out.sort(key=lambda c: c["_k"])
    for c in out:
        del c["_k"]
    return out
