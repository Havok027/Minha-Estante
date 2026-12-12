"""Detalhes do gráfico de horas, estilos de jogo (gêneros) e recap anual."""
import json
import re
import time
from typing import Any, Dict, List, Optional

import stats

# modos de jogo e rótulos de loja não são "estilo"
NOT_STYLE = re.compile(
    r"jogador|cooperativ|jxj|pvp|tela |multiplataforma|live service|^mmo|indie|gratuito|free to play|acesso antecipado",
    re.I,
)
PLAYED_MIN = 60  # em "Tudo", jogo sem estado conta como jogado a partir de 1 h


def genres_of(game: Dict[str, Any]) -> List[str]:
    try:
        names = json.loads(game.get("tags_json") or "[]")
    except (TypeError, ValueError):
        return []
    return [n for n in names if isinstance(n, str) and not NOT_STYLE.search(n)]


def hours_detail(rows: List[Dict[str, Any]], period: str, now: float, offset: int = 0,
                 known: Optional[set] = None, live_ids: Optional[set] = None) -> Dict[str, Any]:
    series = stats.hours_series(rows, period, now, stats.ref_time(period, now, offset), live_ids)
    cut = 10 if series["unit"] == "day" else 7
    per: Dict[str, Dict[int, int]] = {p["k"]: {} for p in series["points"]}
    for r in rows:
        bucket = per.get(str(r.get("day") or "")[:cut])
        if bucket is not None:
            gid = int(r["game_id"])
            if known is not None and gid not in known:
                gid = 0
            bucket[gid] = bucket.get(gid, 0) + int(r.get("minutes") or 0)
    for p in series["points"]:
        p["games"] = [{"id": g, "min": m} for g, m in sorted(per[p["k"]].items(), key=lambda kv: -kv[1]) if m > 0]
    return {"unit": series["unit"], "points": series["points"], "live_total": series["live_total"]}


def _minutes(rows: List[Dict[str, Any]], prefix: str) -> Dict[int, int]:
    out: Dict[int, int] = {}
    for r in rows:
        if str(r.get("day") or "").startswith(prefix):
            gid = int(r["game_id"])
            out[gid] = out.get(gid, 0) + int(r.get("minutes") or 0)
    return out


def genre_stats(
    games: List[Dict[str, Any]], rows: List[Dict[str, Any]], period: str, now: float, offset: int = 0
) -> Dict[str, Any]:
    """Por gênero: zerados, quero zerar, jogando, desisti, outros jogados e horas no período.
    Destaque (score): metade horas e metade conclusão, só com zerados e jogando."""
    ref = stats.ref_time(period, now, offset)
    t = time.localtime(ref)
    if period == "all":
        mins = {g["id"]: int(g.get("playtime_min") or 0) for g in games}
    else:
        mins = _minutes(rows, f"{t.tm_year:04d}-{t.tm_mon:02d}" if period == "month" else f"{t.tm_year:04d}-")
    log_empty = period != "all" and not mins  # sem nenhuma hora anotada no período (log vazio ou reiniciado)
    used: Dict[int, int] = {}
    table: Dict[str, Dict[str, Any]] = {}
    total = tagged = 0
    for g in games:
        status, m = g.get("status"), mins.get(g["id"], 0)
        if not status and g.get("hltb_dismissed"):
            continue  # Ignorados ficam só na Biblioteca, em qualquer período (mesmo critério de libraryGroups)
        state: Optional[str] = None
        if status in stats.DONE and stats._in_period(g.get("finished_at"), period, ref):
            state = "finished"
        elif status in ("playing", "live") and (m > 0 or stats._in_period(g.get("last_played") or None, period, ref)):
            state = "playing"
        elif status == "dropped" and stats._in_period(g.get("dropped_at"), period, ref):
            state = "dropped"
        elif status == "queue" and (period == "all" or not offset):
            state = "queue"  # "Quero zerar": interesse atual, não entra em períodos passados
        elif m >= (PLAYED_MIN if period == "all" else 1):
            state = "played"
        if state is None:
            continue
        if period != "all" and m == 0:
            # sem horas anotadas no período: mesma base do Recap e dos cards do Painel (tempo total da Steam)
            # concluído, desistido e Live service sempre; Jogando só quando o período inteiro está sem log
            if state in ("finished", "dropped") or (state == "playing" and (status == "live" or log_empty)):
                m = int(g.get("playtime_min") or 0)
        used[g["id"]] = m
        total += 1
        names = genres_of(g)
        tagged += bool(names)
        for name in names:
            row = table.setdefault(name, {"name": name, "minutes": 0, "good_min": 0,
                                          "ids": {"finished": [], "playing": [], "dropped": [], "played": [], "queue": []}})
            row["ids"][state].append(g["id"])
            row["minutes"] += m
            if state in ("finished", "playing"):
                row["good_min"] += m
    items = list(table.values())
    for r in items:
        for k in ("finished", "playing", "dropped", "played", "queue"):
            r[k] = len(r["ids"][k])
        closed = r["finished"] + r["dropped"]
        r["rate"] = round(100 * r["finished"] / closed) if closed else None
    top_min = max((r["good_min"] for r in items), default=0) or 1
    top_done = max((r["finished"] + r["playing"] / 2 for r in items), default=0) or 1
    for r in items:
        r["score"] = round(50 * r["good_min"] / top_min + 50 * (r["finished"] + r["playing"] / 2) / top_done, 1)
    items.sort(key=lambda r: (-r["score"], -r["minutes"], r["name"]))
    return {"items": items, "mins": {g: m for g, m in used.items() if m > 0}, "total": total, "tagged": tagged,
            "top3": [r["name"] for r in items if r["score"] > 0][:3]}


def recap(games: List[Dict[str, Any]], rows: List[Dict[str, Any]], year: int, now: float) -> Dict[str, Any]:
    now_year = time.localtime(now).tm_year
    year = int(year or now_year)
    offset = min(0, year - now_year)
    ref = stats.ref_time("year", now, offset)
    mins = _minutes(rows, f"{year:04d}-")
    pick = lambda status: [g["id"] for g in games
                           if g.get("status") == status and stats._in_period(g.get("finished_at"), "year", ref)]
    active = lambda status: [g["id"] for g in games if g.get("status") == status
                             and (mins.get(g["id"]) or stats._in_period(g.get("last_played") or None, "year", ref))]
    playing = active("playing")
    live = active("live")
    years = {now_year}
    years.update(time.localtime(g["finished_at"]).tm_year for g in games if g.get("finished_at"))
    years.update(int(str(r["day"])[:4]) for r in rows if str(r.get("day") or "")[:4].isdigit())
    known = {g["id"] for g in games}
    platinum = pick("platinum")
    finished = pick("finished")
    # Zerados, platinados e Live service do ano contam o tempo total do jogo na Steam (não somem ao
    # reiniciar o progresso); Jogando e os demais usam as horas anotadas no ano.
    by_id = {g["id"]: g for g in games}
    done = set(platinum) | set(finished) | set(live)
    game_min: Dict[int, int] = {}
    for gid in done:
        game_min[gid] = max(int(by_id[gid].get("playtime_min") or 0), int(mins.get(gid, 0)))
    for gid, m in mins.items():
        if gid in known and gid not in done:
            game_min[gid] = int(m)
    part = lambda ids: sum(game_min.get(i, 0) for i in ids)
    hours = {"platinum": part(platinum), "finished": part(finished), "playing": part(playing), "live": part(live)}
    top = sorted(((g, m) for g, m in game_min.items() if m > 0), key=lambda kv: -kv[1])[:5]
    shown = done | set(playing) | set(live)
    return {
        "year": year,
        "years": sorted(years),
        "platinum": platinum,
        "finished": finished,
        "playing": playing,
        "live": live,
        "minutes": sum(game_min.values()),
        "hours": hours,
        "game_min": {str(g): m for g, m in game_min.items() if g in shown},
        "top": [{"id": g, "min": m} for g, m in top],
        "genres": genre_stats(games, rows, "year", now, offset)["top3"],
    }
