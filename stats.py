"""Números do painel (visão geral): meta, horas, sequência e contadores."""
import calendar
import time
from typing import Any, Dict, List, Optional

DONE = ("finished", "platinum")
SHELF = ("playing", "finished", "platinum", "queue", "live")  # estados da Estante (Desisti só na Biblioteca)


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


def ref_time(period: str, now: float, offset: int = 0) -> float:
    """Um instante dentro do mês/ano escolhido (offset negativo = períodos anteriores; nunca no futuro)."""
    offset = min(0, int(offset or 0))
    if period == "all" or offset == 0:
        return now
    lt = time.localtime(now)
    if period == "year":
        return time.mktime((lt.tm_year + offset, 6, 15, 12, 0, 0, 0, 0, -1))
    idx = lt.tm_year * 12 + (lt.tm_mon - 1) + offset
    return time.mktime((idx // 12, idx % 12 + 1, 15, 12, 0, 0, 0, 0, -1))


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


def hours_series(
    rows: List[Dict[str, Any]], period: str, now: float, ref: Optional[float] = None,
    live_ids: Optional[set] = None,
) -> Dict[str, Any]:
    """Horas jogadas por dia (mês atual) ou por mês (ano atual / últimos 12 meses) e os jogos mais jogados."""
    nl = time.localtime(now)  # hoje (marca a barra atual)
    lt = time.localtime(now if ref is None else ref)  # mês/ano exibido
    if period == "month":
        n = calendar.monthrange(lt.tm_year, lt.tm_mon)[1]
        keys = [f"{lt.tm_year:04d}-{lt.tm_mon:02d}-{d:02d}" for d in range(1, n + 1)]
        cur, cut, unit = f"{nl.tm_year:04d}-{nl.tm_mon:02d}-{nl.tm_mday:02d}", 10, "day"
    elif period == "year":
        keys = [f"{lt.tm_year:04d}-{m:02d}" for m in range(1, 13)]
        cur, cut, unit = f"{nl.tm_year:04d}-{nl.tm_mon:02d}", 7, "month"
    else:
        idx = lt.tm_year * 12 + (lt.tm_mon - 1)
        keys = [f"{(i // 12):04d}-{(i % 12) + 1:02d}" for i in range(idx - 11, idx + 1)]
        cur, cut, unit = keys[-1], 7, "month"
    per: Dict[str, int] = {k: 0 for k in keys}
    per_live: Dict[str, int] = {k: 0 for k in keys}  # parte das horas que veio de jogos Live service
    per_game: Dict[int, int] = {}
    for r in rows:
        day = str(r.get("day") or "")
        key = day[:cut]
        mins = int(r.get("minutes") or 0)
        if key in per:
            per[key] += mins
            if live_ids and int(r["game_id"]) in live_ids:
                per_live[key] += mins
        if key in per or period == "all":  # "Tudo": o ranking considera todo o histórico registrado
            gid = int(r["game_id"])
            per_game[gid] = per_game.get(gid, 0) + mins
    points = [{"k": k, "min": per[k], "live": per_live[k], "cur": k == cur} for k in keys]
    top = sorted(per_game.items(), key=lambda kv: kv[1], reverse=True)[:5]
    return {
        "unit": unit,
        "points": points,
        "top": [{"id": gid, "min": m} for gid, m in top if m > 0],
        "total": sum(per.values()),
        "live_total": sum(per_live.values()),
    }


def ratio(games: List[Dict[str, Any]], period: str, now: float) -> Dict[str, int]:
    """Relação Zerados / Jogando / Live service / Desisti no período.
    Zerados (inclui platinados) usa a data de conclusão; Desisti, a data em que foi para Desisti;
    Jogando e Live service, o último dia jogado. Em "Tudo" entram todos, mesmo sem data."""
    def pick(status, field):
        return [g for g in games if g.get("status") in status and _in_period(g.get(field) or None, period, now)]

    done = pick(DONE, "finished_at")
    playing = pick(("playing",), "last_played")
    dropped = pick(("dropped",), "dropped_at")
    live = pick(("live",), "last_played")
    return {
        "finished": len(done),
        "platinum": sum(1 for g in done if g.get("status") == "platinum"),
        "playing": len(playing),
        "live": len(live),
        "dropped": len(dropped),
    }


def dashboard(
    games: List[Dict[str, Any]],
    period: str,
    settings: Dict[str, str],
    now: Optional[float] = None,
    hours_log: Optional[List[Dict[str, Any]]] = None,
    offset: int = 0,
) -> Dict[str, Any]:
    if period not in ("month", "year", "all"):
        raise ValueError(f"período inválido: {period}")
    now = time.time() if now is None else now
    real_now = now
    now = ref_time(period, real_now, offset)  # filtros por mês/ano usam o período escolhido
    rl = time.localtime(now)
    done = [g for g in games if g.get("status") in DONE]
    in_period = [g for g in done if _in_period(g.get("finished_at"), period, now)]
    hours_src = games if period == "all" else in_period
    playing = [g for g in games if g.get("status") == "playing"]
    current = max(playing, key=lambda g: g.get("last_played") or 0) if playing else None
    goal = _int(settings.get("goal_month")) if period == "month" else (
        _int(settings.get("goal_year")) if period == "year" else 0
    )
    live_ids = {g["id"] for g in games if g.get("status") == "live"}
    series = hours_series(hours_log or [], period, real_now, now, live_ids)
    known = {g["id"] for g in games}
    series["top"] = [x for x in series["top"] if x["id"] in known]
    played = sum(int(g.get("playtime_min") or 0) for g in games) if period == "all" else series["total"]
    return {
        "period": period,
        "ref": {"year": rl.tm_year, "month": rl.tm_mon},
        "series": series,
        "played_min": played,
        "finished": len(in_period),
        "platinum": sum(1 for g in in_period if g.get("status") == "platinum"),
        "finished_all": len(done),  # sem período: o mesmo universo da Estante
        "platinum_all": sum(1 for g in done if g.get("status") == "platinum"),
        "goal": goal,
        "hours_min": sum(int(g.get("playtime_min") or 0) for g in hours_src),
        "streak": streak_months([g["finished_at"] for g in done if g.get("finished_at")], real_now),
        "counts": {
            "playing": len(playing),
            "queue": sum(1 for g in games if g.get("status") == "queue"),
            "dropped": sum(1 for g in games if g.get("status") == "dropped"),
            "live": len(live_ids),
        },
        "ratio": ratio(games, period, now),
        "live": len(live_ids),
        "current_id": current["id"] if current else None,
        "mapped": len(games),
        "shelf": sum(1 for g in games if g.get("status") in SHELF),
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
