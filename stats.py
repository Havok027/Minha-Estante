"""Números do painel (visão geral): meta, horas, sequência e contadores."""
import time
from typing import Any, Dict, List, Optional

DONE = ("finished", "platinum")


def _month_index(ts: float) -> int:
    t = time.localtime(ts)
    return t.tm_year * 12 + (t.tm_mon - 1)


def _in_period(ts: Optional[int], period: str, now: float) -> bool:
    if period == "all":
        return True  # "Tudo": todo jogo concluído conta, mesmo sem data de conclusão
    if ts is None:
        return False
    t, n = time.localtime(ts), time.localtime(now)
    if period == "year":
        return t.tm_year == n.tm_year
    return t.tm_year == n.tm_year and t.tm_mon == n.tm_mon


def streak_months(done_ts: List[int], now: float) -> int:
    """Meses seguidos com pelo menos um jogo zerado. O mês atual vazio não quebra a sequência."""
    months = {_month_index(ts) for ts in done_ts}
    cur = _month_index(now)
    if cur not in months:
        cur -= 1
    count = 0
    while cur in months:
        count += 1
        cur -= 1
    return count


def _int(value: Any) -> int:
    try:
        return max(0, int(value))
    except (TypeError, ValueError):
        return 0


def dashboard(
    games: List[Dict[str, Any]],
    period: str,
    settings: Dict[str, str],
    now: Optional[float] = None,
) -> Dict[str, Any]:
    if period not in ("month", "year", "all"):
        raise ValueError(f"período inválido: {period}")
    now = time.time() if now is None else now
    done = [g for g in games if g.get("status") in DONE]
    in_period = [g for g in done if _in_period(g.get("finished_at"), period, now)]
    hours_src = games if period == "all" else in_period
    playing = [g for g in games if g.get("status") == "playing"]
    current = max(playing, key=lambda g: g.get("last_played") or 0) if playing else None
    goal = _int(settings.get("goal_month")) if period == "month" else (
        _int(settings.get("goal_year")) if period == "year" else 0
    )
    return {
        "period": period,
        "finished": len(in_period),
        "platinum": sum(1 for g in in_period if g.get("status") == "platinum"),
        "goal": goal,
        "hours_min": sum(int(g.get("playtime_min") or 0) for g in hours_src),
        "streak": streak_months([g["finished_at"] for g in done if g.get("finished_at")], now),
        "counts": {
            "playing": len(playing),
            "queue": sum(1 for g in games if g.get("status") == "queue"),
            "dropped": sum(1 for g in games if g.get("status") == "dropped"),
        },
        "live": sum(1 for g in games if g.get("status") and g.get("is_live")),
        "current_id": current["id"] if current else None,
        "mapped": len(games),
        "shelf": sum(1 for g in games if g.get("status")),
    }


def ranking(games: List[Dict[str, Any]], limit: int = 200) -> List[Dict[str, Any]]:
    """Ranking de conquistas: jogos com pelo menos 1 conquista, do mais completo ao menos."""
    rows = []
    for g in games:
        total = _int(g.get("ach_total"))
        unlocked = min(total, _int(g.get("ach_unlocked")))
        if total <= 0 or unlocked <= 0:
            continue
        rows.append({
            "id": g["id"],
            "total": total,
            "unlocked": unlocked,
            "pct": round(100.0 * unlocked / total, 1),
        })
    rows.sort(key=lambda r: (-r["pct"], -r["unlocked"], r["id"]))
    return rows[:limit]
