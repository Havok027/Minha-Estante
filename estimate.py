"""Lógica pura da estimativa de zerado: normalização, match fuzzy e confiança."""
import difflib
import math
import re
import time
import unicodedata
from typing import Any, Dict, Iterable, List, Optional, Tuple

OPEN_STATUSES = (None, "playing", "queue")
MIN_PLAYTIME_MIN = 60

_NOISE = re.compile(
    r"\b(the|goty|game of the year( edition)?|definitive edition|complete edition|"
    r"deluxe edition|enhanced edition|ultimate edition|standard edition|special edition|"
    r"anniversary edition|remastered|remaster|directors? cut)\b"
)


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


def suggest(
    games: List[Dict[str, Any]], threshold: int = 60, now: Optional[float] = None
) -> List[Dict[str, Any]]:
    """Lista 'Para confirmar'. Nunca marca nada: só separa para o usuário escolher."""
    out: List[Dict[str, Any]] = []
    for g in games:
        if g.get("status") not in OPEN_STATUSES or g.get("hltb_dismissed"):
            continue
        main = int(g.get("hltb_main_min") or 0)
        played = int(g.get("playtime_min") or 0)
        if main <= 0 or played < MIN_PLAYTIME_MIN:
            continue
        est = estimate(played, main, int(g.get("last_played") or 0), now)
        if est and est["confidence"] >= threshold:
            out.append({"id": g["id"], **est})
    out.sort(key=lambda x: (-x["confidence"], x["id"]))
    return out
