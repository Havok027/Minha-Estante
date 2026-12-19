"""Camada de banco (SQLite). Sem dependência do Decky, para ser testável."""
import json
import os
import sqlite3
import time
from typing import Any, Callable, Dict, List, Optional

import dream
import estimate

SCHEMA_VERSION = 10
STATUSES = ("playing", "finished", "platinum", "queue", "dropped", "live")
DONE_STATUSES = ("finished", "platinum")
# estados finais: o filtro automático e a platina automática nunca mexem neles
FINAL_STATUSES = DONE_STATUSES + ("live",)
PLATFORMS = ("steam", "switch", "playstation", "xbox", "emulator", "other")
ALLOWED_SETTINGS = ("language", "goal_month", "goal_year", "confirm_threshold", "shelf_view", "video_music",
                    "sgdb_key", "video_name", "video_theme", "dash_layout", "auto_off",
                    "rule_auto_play_h", "rule_auto_play_days", "rule_ignored_h", "rule_auto_drop_play_days", "rule_auto_drop_queue_days", "rule_live_idle_days", "rule_uninstall_drop_days", "rule_new_days", "rule_min_min", "rule_drop_days",
                    "rule_drop_h", "rule_decide_new_days", "video_music_src", "tab_order", "gg_region", "itad_key", "alert_on", "alert_min_cut", "alert_low1y", "qam_layout", "store_tag")
TAB_IDS = ("overview", "decide", "all", "library", "dream")  # ordem padrão das abas
RECENT_DAYS = 7
AUTO_PLAY_MIN = 120  # minutos jogados nos últimos 7 dias para ir sozinho a "Jogando"

TTL_FOUND = 30 * 86400
TTL_NONE = 7 * 86400
TTL_ACH_OPEN = 7 * 86400
TTL_ACH_NONE = 30 * 86400

SCHEMA = """
CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    appid INTEGER UNIQUE,
    name TEXT NOT NULL,
    platform TEXT NOT NULL DEFAULT 'steam',
    status TEXT,
    playtime_min INTEGER NOT NULL DEFAULT 0,
    last_played INTEGER NOT NULL DEFAULT 0,
    finished_at INTEGER,
    sort_order INTEGER NOT NULL DEFAULT 0,
    added_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS hours_log (
    day TEXT NOT NULL,
    game_id INTEGER NOT NULL,
    minutes INTEGER NOT NULL,
    PRIMARY KEY (day, game_id)
);
CREATE TABLE IF NOT EXISTS play_log (
    game_id INTEGER NOT NULL,
    ts INTEGER NOT NULL,
    minutes INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_play_log_game ON play_log(game_id, ts);
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_games_platform ON games(platform);
CREATE INDEX IF NOT EXISTS idx_games_last_played ON games(last_played);
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS hltb (
    game_id INTEGER PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
    hltb_id INTEGER,
    name TEXT,
    main_min INTEGER NOT NULL DEFAULT 0,
    extra_min INTEGER NOT NULL DEFAULT 0,
    full_min INTEGER NOT NULL DEFAULT 0,
    score REAL NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'auto',
    dismissed INTEGER NOT NULL DEFAULT 0,
    dismissed_at INTEGER NOT NULL DEFAULT 0,
    checked_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ach (
    game_id INTEGER PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
    total INTEGER NOT NULL DEFAULT 0,
    unlocked INTEGER NOT NULL DEFAULT 0,
    checked_at INTEGER NOT NULL DEFAULT 0,
    auto_applied INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS tags (
    appid INTEGER PRIMARY KEY,
    names TEXT NOT NULL DEFAULT '[]',
    live INTEGER NOT NULL DEFAULT 0,
    checked_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reviews (
    key TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS hltb_cache (
    key TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    fetched_at INTEGER NOT NULL
);
"""

GAME_SELECT = """
SELECT g.*, h.hltb_id AS hltb_id, h.name AS hltb_name,
       h.main_min AS hltb_main_min, h.extra_min AS hltb_extra_min,
       h.full_min AS hltb_full_min, h.source AS hltb_source,
       h.dismissed AS hltb_dismissed,
       a.total AS ach_total, a.unlocked AS ach_unlocked,
       tg.names AS tags_json, tg.live AS tag_live,
       CASE WHEN g.status = 'live' THEN 1 ELSE 0 END AS is_live,
       COALESCE(tg.live, 0) AS live_hint, CASE WHEN tg.appid IS NULL THEN 0 ELSE 1 END AS tags_read
FROM games g LEFT JOIN hltb h ON h.game_id = g.id
LEFT JOIN ach a ON a.game_id = g.id
LEFT JOIN tags tg ON tg.appid = g.appid
"""


def connect(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db(path: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    conn = connect(path)
    try:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.executescript(SCHEMA)
        dream.ensure(conn)  # Meu Sonho: lista e histórico de preços
        _migrate(conn)
        conn.execute(
            "INSERT INTO settings(key, value) VALUES('schema_version', ?)"
            " ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (str(SCHEMA_VERSION),),
        )
        conn.commit()
    finally:
        conn.close()


def _migrate(conn: sqlite3.Connection) -> None:
    """Acrescenta colunas novas em bancos criados por versões anteriores."""
    cols = {r["name"] for r in conn.execute("PRAGMA table_info(games)")}
    if "auto_playing" not in cols:
        conn.execute("ALTER TABLE games ADD COLUMN auto_playing INTEGER NOT NULL DEFAULT 0")
    if "purchased_at" not in cols:
        conn.execute("ALTER TABLE games ADD COLUMN purchased_at INTEGER NOT NULL DEFAULT 0")
    if "live_flag" not in cols:  # NULL = automático (pelas tags); 1/0 = escolha do usuário
        conn.execute("ALTER TABLE games ADD COLUMN live_flag INTEGER")
    if "cover_url" not in cols:  # capa escolhida no SteamGridDB (NULL = capa da Steam)
        conn.execute("ALTER TABLE games ADD COLUMN cover_url TEXT")
    if "dropped_at" not in cols:  # quando o jogo foi para "Desisti" (NULL = sem data)
        conn.execute("ALTER TABLE games ADD COLUMN dropped_at INTEGER")
    if "status_at" not in cols:  # quando o estado foi definido pela última vez (0 = nunca)
        conn.execute("ALTER TABLE games ADD COLUMN status_at INTEGER NOT NULL DEFAULT 0")
    if "auto_status" not in cols:  # 1 = estado definido pelo filtro automático
        conn.execute("ALTER TABLE games ADD COLUMN auto_status INTEGER NOT NULL DEFAULT 0")
    if "installed" not in cols:  # 1/0 = instalado neste aparelho; NULL = a Steam não informou
        conn.execute("ALTER TABLE games ADD COLUMN installed INTEGER")
    if "uninst_n" not in cols:  # leituras seguidas em que o jogo apareceu desinstalado (a regra espera 2)
        conn.execute("ALTER TABLE games ADD COLUMN uninst_n INTEGER NOT NULL DEFAULT 0")
    hcols = {r["name"] for r in conn.execute("PRAGMA table_info(hltb)")}
    if "dismissed_at" not in hcols:  # quando o jogo foi ignorado (as horas só contam depois disso)
        conn.execute("ALTER TABLE hltb ADD COLUMN dismissed_at INTEGER NOT NULL DEFAULT 0")
        # quem já estava ignorado começa a contar agora: nada muda sozinho na atualização
        conn.execute("UPDATE hltb SET dismissed_at = ? WHERE dismissed = 1", (int(time.time()),))
    # v0.17.25: Desisti automático por abandono. Os dias contam a partir daqui, para jogos que já estavam
    # em Jogando ou Quero zerar não irem todos a Desisti na atualização.
    conn.execute("INSERT OR IGNORE INTO settings(key, value) VALUES('auto_drop_since', ?)", (str(int(time.time())),))
    # a regra "Jogando" valia também para jogo novo já aberto; agora são duas chaves (playing e newopen)
    if conn.execute("SELECT 1 FROM settings WHERE key='auto_split_migrated'").fetchone() is None:
        row = conn.execute("SELECT value FROM settings WHERE key='auto_off'").fetchone()
        parts = [x for x in (row["value"] if row else "").split(",") if x]
        if "playing" in parts and "newopen" not in parts:
            conn.execute(
                "INSERT INTO settings(key, value) VALUES('auto_off', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                (",".join(parts + ["newopen"]),),
            )
        conn.execute("INSERT INTO settings(key, value) VALUES('auto_split_migrated', '1')")
    # "Desisti" automático (v0.11/0.12) volta a ficar sem estado, para o usuário escolher
    conn.execute(
        "UPDATE games SET status = NULL, dropped_at = NULL, status_at = 0, auto_status = 0"
        " WHERE auto_status = 1 AND status = 'dropped'"
    )
    # v0.17.11: "Live service" voltou a ser um estado próprio (igual a zerado, mas sem fim).
    # Quem estava Jogando ou Quero zerar e era live service (escolha do usuário ou tags) passa para o estado;
    # Zerei, Platinado e Desisti ficam como estão (jogo zerado não é live service).
    done = conn.execute("SELECT value FROM settings WHERE key='live_status_migrated'").fetchone()
    if done is None:
        conn.execute(
            "UPDATE games SET status = 'live', finished_at = NULL, dropped_at = NULL, auto_status = 0,"
            " status_at = ? WHERE status IN ('playing', 'queue')"
            " AND COALESCE(live_flag, (SELECT t.live FROM tags t WHERE t.appid = games.appid), 0) = 1",
            (int(time.time()),),
        )
        conn.execute("UPDATE games SET live_flag = NULL")
        # as regras de tags mudaram (PvP, sem modo solo): as tags são lidas de novo, dos jogos mais jogados
        conn.execute("UPDATE tags SET checked_at = 0")
        conn.execute("INSERT INTO settings(key, value) VALUES('live_status_migrated', '1')")
    # v0.17.30: quem já estava em Desisti passa a contar no mês da última sessão (antes valia o dia do toque)
    if conn.execute("SELECT value FROM settings WHERE key='dropped_lastplay_migrated'").fetchone() is None:
        conn.execute(
            "UPDATE games SET dropped_at = last_played WHERE status = 'dropped' AND last_played IS NOT NULL AND last_played > 0"
        )
        conn.execute("INSERT INTO settings(key, value) VALUES('dropped_lastplay_migrated', '1')")


def run(path: str, fn: Callable[..., Any], *args: Any) -> Any:
    """Abre uma conexão curta, executa fn(conn, *args) e fecha."""
    conn = connect(path)
    try:
        return fn(conn, *args)
    finally:
        conn.close()


# ------------------------------------------------------------------ jogos

def _next_order(conn: sqlite3.Connection) -> int:
    row = conn.execute("SELECT COALESCE(MAX(sort_order), 0) AS m FROM games").fetchone()
    return int(row["m"]) + 1


def _norm_status(status: Optional[str]) -> Optional[str]:
    if status in (None, ""):
        return None
    if status not in STATUSES:
        raise ValueError(f"status inválido: {status}")
    return status


def get_game(conn: sqlite3.Connection, game_id: int) -> Optional[Dict[str, Any]]:
    row = conn.execute(GAME_SELECT + " WHERE g.id=?", (game_id,)).fetchone()
    return dict(row) if row else None


def list_games(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    return [dict(r) for r in conn.execute(GAME_SELECT + " ORDER BY g.sort_order, g.id")]


def _log_hours(conn: sqlite3.Connection, game_id: int, delta: int, last: int, now: int) -> bool:
    """Soma o tempo jogado desde a última sincronização no dia de hoje (gráfico de horas).
    Se passou muito tempo sem sincronizar (mais de 12 h de uma vez), usa o dia do último jogo.
    Sempre devolve False para a condição de atualização do jogo continuar sendo avaliada."""
    if delta <= 0:
        return False  # aumento todo retroativo: nada entra no gráfico
    stamp = last if (delta > 720 and last > 0) else now
    day = time.strftime("%Y-%m-%d", time.localtime(stamp))
    conn.execute(
        "INSERT INTO hours_log(day, game_id, minutes) VALUES(?, ?, ?)"
        " ON CONFLICT(day, game_id) DO UPDATE SET minutes = minutes + excluded.minutes",
        (day, game_id, int(delta)),
    )
    # Registro com horário exato: base da regra "2 h nos últimos 7 dias" (filtro automático).
    conn.execute(
        "INSERT INTO play_log(game_id, ts, minutes) VALUES(?, ?, ?)", (game_id, int(stamp), int(delta))
    )
    return False


RECENT_DAYS = 13  # janela segura dentro das "últimas duas semanas" da Steam
TRIM_TOL_MIN = 30  # folga antes de cortar horas a mais


def loggable_minutes(delta: int, recent: int) -> int:
    """Quanto do aumento de tempo pode ir para o dia de hoje (gráfico de horas e regra do Jogando).

    O total da Steam pode saltar de uma vez (dado que chegou atrasado, jogo lido com 0 h, horas de outro
    aparelho ou de meses atrás). O que foi jogado de verdade agora nunca passa das horas das últimas
    duas semanas informadas pela Steam (recent; -1 = campo ausente no aparelho, aí nada muda).
    O resto é retroativo e não entra em nenhum dia."""
    out = max(0, int(delta))
    return min(out, recent) if recent >= 0 else out


def _trim_recent(conn: sqlite3.Connection, game_id: int, recent: int, now: int) -> int:
    """Corrige horas a mais já gravadas: nos últimos RECENT_DAYS dias, um jogo não pode somar mais
    do que a Steam diz que ele foi jogado em duas semanas. Corta o excesso a partir do dia com mais horas.
    Só reduz, nunca soma. Devolve os minutos cortados."""
    if recent < 0:
        return 0
    since_day = time.strftime("%Y-%m-%d", time.localtime(now - (RECENT_DAYS - 1) * 86400))
    rows = conn.execute(
        "SELECT day, minutes FROM hours_log WHERE game_id=? AND day >= ? ORDER BY minutes DESC, day DESC",
        (game_id, since_day),
    ).fetchall()
    excess = sum(int(r["minutes"]) for r in rows) - recent - TRIM_TOL_MIN
    if excess <= 0:
        return 0
    cut = 0
    for r in rows:
        if excess <= 0:
            break
        take = min(int(r["minutes"]), excess)
        conn.execute(
            "UPDATE hours_log SET minutes = minutes - ? WHERE game_id=? AND day=?", (take, game_id, r["day"])
        )
        excess -= take
        cut += take
    conn.execute("DELETE FROM hours_log WHERE game_id=? AND minutes <= 0", (game_id,))
    # mesma correção na base da regra do Jogando
    since_ts = now - RECENT_DAYS * 86400
    left = cut
    for r in conn.execute(
        "SELECT rowid, minutes FROM play_log WHERE game_id=? AND ts >= ? ORDER BY minutes DESC", (game_id, since_ts)
    ).fetchall():
        if left <= 0:
            break
        take = min(int(r["minutes"]), left)
        conn.execute("UPDATE play_log SET minutes = minutes - ? WHERE rowid=?", (take, r["rowid"]))
        left -= take
    conn.execute("DELETE FROM play_log WHERE game_id=? AND minutes <= 0", (game_id,))
    return cut


def hours_rows(conn: sqlite3.Connection, days: int = 400) -> List[Dict[str, Any]]:
    since = time.strftime("%Y-%m-%d", time.localtime(time.time() - days * 86400))
    return [
        dict(r)
        for r in conn.execute("SELECT day, game_id, minutes FROM hours_log WHERE day >= ?", (since,))
    ]


def sync_steam(conn: sqlite3.Connection, items: List[Dict[str, Any]]) -> Dict[str, int]:
    """Sincronização incremental: só grava o que mudou e nunca mexe no estado."""
    now = int(time.time())
    existing = {
        r["appid"]: r
        for r in conn.execute(
            "SELECT id, appid, platform, playtime_min, last_played, purchased_at, added_at FROM games WHERE appid IS NOT NULL"
        )
    }
    order = _next_order(conn)
    added = updated = 0
    present: set = set()
    # Instalado neste aparelho. Se TODOS os jogos (5 ou mais) chegarem como desinstalados, a biblioteca provavelmente
    # está indisponível (cartão SD fora, Steam carregando): o estado de instalação é ignorado nesta leitura.
    flags = [it.get("installed") for it in items if it.get("installed") in (0, 1, True, False)]
    trust_install = not (len(flags) >= 5 and not any(flags))

    window = estimate.rule_params(get_settings(conn))["auto_play_days"] * 86400
    for it in items:
        try:
            appid = int(it["appid"])
            name = str(it.get("name") or "").strip()
            minutes = max(0, int(it.get("playtime_min") or 0))
            last = max(0, int(it.get("last_played") or 0))
            bought = max(0, int(it.get("purchased") or 0))
            raw_recent = it.get("recent_min")
            recent = -1 if raw_recent is None else int(raw_recent)  # -1 = a Steam não informou
            recent = max(-1, recent)
        except (KeyError, TypeError, ValueError):
            continue
        if not name:
            continue
        present.add(appid)
        row = existing.get(appid)
        gid = int(row["id"]) if row is not None else 0
        grew = row is not None and minutes > row["playtime_min"]
        if row is None:
            cur = conn.execute(
                "INSERT INTO games(appid, name, platform, playtime_min, last_played, purchased_at,"
                " sort_order, added_at) VALUES(?, ?, 'steam', ?, ?, ?, ?, ?)",
                (appid, name, minutes, last, bought, order, now),
            )
            gid = int(cur.lastrowid)
            conn.execute("UPDATE hours_log SET game_id=? WHERE game_id=?", (gid, -appid))
            order += 1
            added += 1
        elif (
            minutes > row["playtime_min"]
            and (row["playtime_min"] > 0 or last >= row["added_at"] > 0)
            and _log_hours(
                conn, row["id"], loggable_minutes(minutes - row["playtime_min"], recent), last, now
            )
        ) or (
            row["playtime_min"] != minutes
            or row["last_played"] != last
            or (bought and row["purchased_at"] != bought)
        ):
            conn.execute(
                "UPDATE games SET playtime_min=?, last_played=?, purchased_at=? WHERE id=?",
                (minutes, last, bought or row["purchased_at"], row["id"]),
            )
            updated += 1
        inst = it.get("installed")
        if gid and trust_install and inst in (0, 1, True, False):
            conn.execute(
                "UPDATE games SET installed = ?, uninst_n = CASE WHEN ? = 0 THEN MIN(uninst_n + 1, 99) ELSE 0 END WHERE id = ?",
                (int(bool(inst)), int(bool(inst)), gid),
            )
        # Jogo sem histórico no plugin (recém-adicionado ou depois de reiniciar) mas jogado há pouco:
        # usa o tempo das últimas duas semanas informado pela Steam como base da regra "Jogando".
        if gid and recent >= 0:
            _trim_recent(conn, gid, recent, now)
        if recent > 0 and last and not grew and now - last <= window and not conn.execute(
            "SELECT 1 FROM play_log WHERE game_id=? LIMIT 1", (gid,)
        ).fetchone():
            conn.execute(
                "INSERT INTO play_log(game_id, ts, minutes) VALUES(?, ?, ?)", (gid, last, min(recent, minutes))
            )
    conn.commit()
    removed = _remove_missing(conn, existing, present)
    before = conn.total_changes
    playing = apply_recent_playing(conn, now)
    auto = conn.execute("SELECT COUNT(*) AS c FROM games WHERE auto_status = 1 AND status_at >= ?", (now,)).fetchone()["c"] if conn.total_changes != before else 0
    total = conn.execute("SELECT COUNT(*) AS c FROM games").fetchone()["c"]
    return {"added": added, "updated": updated, "total": int(total), "playing": len(playing), "auto": int(auto), "removed": removed}


def _remove_missing(conn: sqlite3.Connection, existing: Dict[Any, Any], present: set) -> int:
    """Jogo da Steam que sumiu da biblioteca (reembolso) sai do plugin. Só depois de faltar em duas leituras seguidas e
    só se faltarem poucos (leitura parcial da Steam nunca apaga a estante)."""
    if not present:
        return 0
    missing = sorted(a for a, r in existing.items() if a not in present and r["platform"] == "steam")
    row = conn.execute("SELECT value FROM settings WHERE key='lib_missing'").fetchone()
    try:
        prev = {int(x) for x in json.loads(row["value"])} if row else set()
    except (ValueError, TypeError):
        prev = set()
    ok = len(missing) <= max(5, len(existing) // 10)
    confirmed = [a for a in missing if a in prev] if ok else []
    for a in confirmed:
        gid = int(existing[a]["id"])
        conn.execute("DELETE FROM games WHERE id = ?", (gid,))  # hltb e conquistas saem junto (ON DELETE CASCADE)
        conn.execute("DELETE FROM hours_log WHERE game_id = ?", (gid,))
        conn.execute("DELETE FROM play_log WHERE game_id = ?", (gid,))
        conn.execute("DELETE FROM dream_skip WHERE appid = ?", (a,))  # se voltar à lista de desejos, o Meu Sonho aceita de novo
    conn.execute(
        "INSERT INTO settings(key, value) VALUES('lib_missing', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        (json.dumps([a for a in missing if a not in confirmed] if ok else []),),
    )
    conn.commit()
    return len(confirmed)


def apply_recent_playing(
    conn: sqlite3.Connection, now: Optional[int] = None, days: Optional[int] = None
) -> List[int]:
    """Filtro automático (só Steam; nunca mexe em Zerado ou Platinado; Live service só sai da estante pela regra de Live service parado). Devolve os que foram a Jogando.
    1) Jogando: não concluído com AUTO_PLAY_MIN ou mais nos últimos 7 dias (jogo ignorado: rule_ignored_h) (contados após a última
       definição de estado); ou novo, nunca definido e já aberto.
    2) Quero zerar: novo, nunca definido e ainda não aberto.
    3) Desisti: Jogando sem abrir há 30 dias, ou Quero zerar sem abrir há 60 (jogo ignorado fica de fora).
    4) Ignorados: Live service sem abrir há 40 dias (rule_live_idle_days).
    5) Jogando desinstalado: mais de 40 dias sem abrir vai a Desisti, senão a Quero zerar (rule_uninstall_drop_days)."""
    now = int(now if now is not None else time.time())
    settings = get_settings(conn)
    off = set(settings.get("auto_off", "").split(","))
    p = estimate.rule_params(settings)
    days = p["auto_play_days"] if days is None else days
    conn.execute("DELETE FROM play_log WHERE ts < ?", (now - 30 * 86400,))
    # Jogando por horas. Jogo ignorado segue a mesma regra, com o próprio mínimo de horas (rule_ignored_h)
    # contadas só depois que foi ignorado; ao passar, sai de Ignorados e vai a Jogando.
    recent = {
        int(r["id"])
        for r in conn.execute(
            "SELECT g.id FROM games g LEFT JOIN hltb h ON h.game_id = g.id WHERE g.appid IS NOT NULL"
            " AND (g.status IS NULL OR g.status NOT IN ('playing', 'finished', 'platinum', 'live'))"
            " AND (SELECT COALESCE(SUM(p.minutes), 0) FROM play_log p"
            "      WHERE p.game_id = g.id AND p.ts >= MAX(?, COALESCE(g.status_at, 0),"
            "        CASE WHEN COALESCE(h.dismissed, 0) = 1 THEN h.dismissed_at ELSE 0 END))"
            "     >= CASE WHEN COALESCE(h.dismissed, 0) = 1 THEN ? ELSE ? END",
            (now - days * 86400, p["ignored_h"] * 60, p["auto_play_h"] * 60),
        )
    }
    games = list_games(conn)
    first = estimate.first_import(games)
    row = conn.execute("SELECT value FROM settings WHERE key='auto_drop_since'").fetchone()
    drop_since = int(row["value"]) if row and str(row["value"]).isdigit() else now
    playing: List[int] = []
    if "live_idle" not in off:
        # Live service parado: sem abrir por N dias (contados da última abertura, da escolha do estado ou da atualização)
        # sai da estante e vai para Ignorados no Baú. Quem decide voltar é o usuário (muda o estado).
        for g in games:
            if g["appid"] is None or g["status"] != "live":
                continue
            ref = max(int(g["last_played"] or 0), int(g["status_at"] or 0), drop_since)
            if now - ref >= p["live_idle_days"] * 86400:
                set_status(conn, g["id"], None)
                dismiss_candidate(conn, g["id"])
    moved: set = set()
    if "uninstalled" not in off:
        # Jogando desinstalado (confirmado em 2 leituras): sem abrir há mais de N dias vai a Desisti; senão volta a
        # Quero zerar e segue as regras dele. Vale também para Jogando escolhido à mão.
        for g in games:
            if g["appid"] is None or g["status"] != "playing" or g.get("installed") != 0 or int(g.get("uninst_n") or 0) < 2:
                continue
            ref = max(int(g["last_played"] or 0), int(g["status_at"] or 0))
            set_status(conn, g["id"], "dropped" if now - ref > p["uninstall_drop_days"] * 86400 else "queue")
            conn.execute("UPDATE games SET auto_status = 1 WHERE id = ?", (g["id"],))
            moved.add(g["id"])
    for g in games:
        if g["appid"] is None or g["status"] in FINAL_STATUSES or g["id"] in moved:
            continue
        if not g["tags_read"] or g["live_hint"]:
            continue  # tags ainda não lidas, ou parece live service: quem decide é o usuário
        target = None
        rule = ""  # chave da regra em "auto_off"
        if g["id"] in recent:
            target = "playing"
            rule = "ignored" if g["hltb_dismissed"] else "playing"
        elif g["status"] is None and not g["hltb_dismissed"]:
            opened = g["playtime_min"] > 0 or g["last_played"] > 0
            if not g["status_at"] and estimate.new_days_ago(g, first, now, p["new_days"]) is not None:
                target = "playing" if opened else "queue"
                rule = "newopen" if opened else "queue"
        elif g["status"] in ("playing", "queue") and not g["hltb_dismissed"]:
            # abandono: sem abrir por N dias (a contagem parte da última abertura, da escolha do estado ou da atualização)
            limit = p["auto_drop_play_days"] if g["status"] == "playing" else p["auto_drop_queue_days"]
            ref = max(int(g["last_played"] or 0), int(g["status_at"] or 0), drop_since)
            if now - ref >= limit * 86400:
                target = "dropped"
                rule = "drop_play" if g["status"] == "playing" else "drop_queue"
        if target is None or rule in off:
            continue
        set_status(conn, g["id"], target)
        conn.execute("UPDATE games SET auto_status = 1 WHERE id = ?", (g["id"],))
        if g["hltb_dismissed"]:  # saiu de Ignorados
            conn.execute("UPDATE hltb SET dismissed = 0 WHERE game_id = ?", (g["id"],))
        if target == "playing":
            playing.append(int(g["id"]))
    conn.commit()
    return playing


def add_manual(
    conn: sqlite3.Connection, name: str, platform: str, status: Optional[str] = None
) -> Dict[str, Any]:
    name = (name or "").strip()
    if not name:
        raise ValueError("nome vazio")
    if platform not in PLATFORMS:
        raise ValueError(f"plataforma inválida: {platform}")
    status = _norm_status(status)
    now = int(time.time())
    finished_at = now if status in DONE_STATUSES else None
    cur = conn.execute(
        "INSERT INTO games(appid, name, platform, status, finished_at, sort_order, added_at)"
        " VALUES(NULL, ?, ?, ?, ?, ?, ?)",
        (name, platform, status, finished_at, _next_order(conn), now),
    )
    conn.commit()
    game = get_game(conn, int(cur.lastrowid))
    assert game is not None
    return game


def set_status(
    conn: sqlite3.Connection, game_id: int, status: Optional[str]
) -> Optional[Dict[str, Any]]:
    status = _norm_status(status)
    game = get_game(conn, game_id)
    if game is None:
        return None
    finished_at = game["finished_at"]
    if status in DONE_STATUSES:
        if finished_at is None:
            finished_at = game["last_played"] or int(time.time())
    else:
        finished_at = None
    # Desisti conta no mês da última sessão do jogo (não do dia em que o botão foi tocado);
    # sem nenhuma sessão registrada (nunca aberto), vale o dia da escolha
    dropped_at = (game.get("dropped_at") or game["last_played"] or int(time.time())) if status == "dropped" else None
    conn.execute(
        "UPDATE games SET status=?, finished_at=?, dropped_at=?, status_at=?, auto_status=0 WHERE id=?",
        (status, finished_at, dropped_at, int(time.time()), game_id),
    )
    conn.commit()
    return get_game(conn, game_id)


def set_platform(conn: sqlite3.Connection, game_id: int, platform: str) -> Optional[Dict[str, Any]]:
    """Troca a plataforma (a fita do card); serve para marcar emuladores, por exemplo."""
    if platform not in PLATFORMS:
        raise ValueError(f"plataforma inválida: {platform}")
    conn.execute("UPDATE games SET platform=? WHERE id=?", (platform, game_id))
    conn.commit()
    return get_game(conn, game_id)


BATCH_MAX = 1000


def _batch_ids(ids: Any) -> List[int]:
    """Ids únicos e positivos, na ordem recebida, até BATCH_MAX."""
    out: List[int] = []
    seen = set()
    for raw in ids or []:
        try:
            n = int(raw)
        except (TypeError, ValueError):
            continue
        if n > 0 and n not in seen:
            seen.add(n)
            out.append(n)
        if len(out) >= BATCH_MAX:
            break
    return out


def batch_update(conn: sqlite3.Connection, ids: Any, op: Optional[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Seleção em lote (Minha coleção e Baú): estado, plataforma ou "Tirar da estante" para vários jogos.

    op = {"status": str} e/ou {"platform": str}, ou {"off_shelf": True}. Tudo é validado antes de gravar:
    um valor inválido não muda nenhum jogo. Zerei não rebaixa um Platinado. Devolve os jogos alterados.
    """
    op = dict(op or {})
    game_ids = _batch_ids(ids)
    off = bool(op.get("off_shelf"))
    status = _norm_status(op.get("status")) if op.get("status") else None
    platform = op.get("platform") or None
    if platform is not None and platform not in PLATFORMS:
        raise ValueError(f"plataforma inválida: {platform}")
    if not game_ids or not (off or status or platform):
        return []
    out: List[Dict[str, Any]] = []
    for gid in game_ids:
        game = get_game(conn, gid)
        if game is None:
            continue
        if off:
            set_status(conn, gid, None)
            game = dismiss_candidate(conn, gid)  # igual ao "Tirar da estante" de um jogo só
        else:
            if status and not (status == "finished" and game.get("status") == "platinum"):
                game = set_status(conn, gid, status)
            if platform and game is not None and game.get("platform") != platform:
                game = set_platform(conn, gid, platform)
        if game is not None:
            out.append(game)
    return out


def set_cover(conn: sqlite3.Connection, game_id: int, url: Optional[str]) -> Optional[Dict[str, Any]]:
    """Guarda (ou remove, com None) o endereço da capa personalizada."""
    conn.execute("UPDATE games SET cover_url=? WHERE id=?", (url or None, game_id))
    conn.commit()
    return get_game(conn, game_id)


def reorder(conn: sqlite3.Connection, ids: List[int]) -> List[Dict[str, int]]:
    """Aplica a nova ordem aos jogos informados, reaproveitando as posições que eles já ocupavam
    (a posição relativa em relação aos demais jogos não muda)."""
    clean: List[int] = []
    for i in ids:
        try:
            n = int(i)
        except (TypeError, ValueError):
            continue
        if n not in clean:
            clean.append(n)
    if not clean:
        return []
    marks = ",".join("?" for _ in clean)
    found = {
        int(r["id"]): int(r["sort_order"])
        for r in conn.execute(f"SELECT id, sort_order FROM games WHERE id IN ({marks})", clean)
    }
    clean = [i for i in clean if i in found]
    slots = sorted(found[i] for i in clean)
    if len(set(slots)) != len(slots):  # posições repetidas: usa uma sequência nova
        base = min(slots) if slots else 0
        slots = [base + n for n in range(len(clean))]
    out = []
    for game_id, pos in zip(clean, slots):
        conn.execute("UPDATE games SET sort_order=? WHERE id=?", (pos, game_id))
        out.append({"id": game_id, "sort_order": pos})
    conn.commit()
    return out


def reset_all(conn: sqlite3.Connection, wipe_hours: bool = False) -> int:
    """Reinicia o progresso: apaga jogos, estados, conquistas e vínculos do HLTB.
    Metas, idioma, avaliações escritas e o cache de buscas do HLTB ficam.
    Com wipe_hours, o histórico de horas (gráficos) também é apagado; sem ele, as horas ficam guardadas
    pelo appid (negativo) até o jogo voltar na sincronização."""
    total = conn.execute("SELECT COUNT(*) AS c FROM games").fetchone()["c"]
    if wipe_hours:
        conn.execute("DELETE FROM hours_log")
    else:
        conn.execute("DELETE FROM hours_log WHERE game_id IN (SELECT id FROM games WHERE appid IS NULL)")
        conn.execute("UPDATE hours_log SET game_id = -(SELECT appid FROM games WHERE games.id = hours_log.game_id)"
                     " WHERE game_id IN (SELECT id FROM games)")
    conn.execute("DELETE FROM play_log")
    conn.execute("DELETE FROM ach")
    conn.execute("DELETE FROM hltb")
    conn.execute("DELETE FROM games")
    conn.commit()
    return int(total)


def delete_game(conn: sqlite3.Connection, game_id: int) -> bool:
    """Só remove jogos manuais; jogos da Steam voltariam na próxima sincronização."""
    cur = conn.execute("DELETE FROM games WHERE id=? AND appid IS NULL", (game_id,))
    conn.commit()
    return cur.rowcount > 0


# ------------------------------------------------------------- configurações

def normalize_tab_order(value: Any) -> List[str]:
    """Ordem das abas segura: aceita lista ou JSON; descarta ids inválidos/repetidos e completa o que faltar."""
    if isinstance(value, (str, bytes)):
        try:
            value = json.loads(value)
        except (ValueError, TypeError):
            return list(TAB_IDS)
    if not isinstance(value, (list, tuple)):
        return list(TAB_IDS)
    out: List[str] = []
    for item in value:
        if isinstance(item, str) and item in TAB_IDS and item not in out:
            out.append(item)
    out.extend(t for t in TAB_IDS if t not in out)
    return out


def get_settings(conn: sqlite3.Connection) -> Dict[str, str]:
    out = {
        r["key"]: r["value"]
        for r in conn.execute("SELECT key, value FROM settings")
        if r["key"] in ALLOWED_SETTINGS
    }
    if "tab_order" in out:  # valor corrompido nunca chega à tela
        out["tab_order"] = json.dumps(normalize_tab_order(out["tab_order"]))
    return out


def set_setting(conn: sqlite3.Connection, key: str, value: str) -> bool:
    if key not in ALLOWED_SETTINGS:
        raise ValueError(f"configuração inválida: {key}")
    if key == "tab_order":
        value = json.dumps(normalize_tab_order(value))
    conn.execute(
        "INSERT INTO settings(key, value) VALUES(?, ?)"
        " ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        (key, str(value)),
    )
    conn.commit()
    return True


# --------------------------------------------------------------------- HLTB

def save_hltb(
    conn: sqlite3.Connection,
    game_id: int,
    entry: Optional[Dict[str, Any]],
    source: str = "auto",
    score: float = 0.0,
) -> None:
    """Vincula o jogo a uma entrada do HLTB (ou marca 'none' quando não achou).
    Preserva a marca 'dismissed' escolhida pelo usuário."""
    if source not in ("auto", "manual", "none"):
        raise ValueError(f"fonte inválida: {source}")
    now = int(time.time())
    e = entry or {}
    conn.execute(
        "INSERT INTO hltb(game_id, hltb_id, name, main_min, extra_min, full_min, score, source, checked_at)"
        " VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)"
        " ON CONFLICT(game_id) DO UPDATE SET hltb_id=excluded.hltb_id, name=excluded.name,"
        " main_min=excluded.main_min, extra_min=excluded.extra_min, full_min=excluded.full_min,"
        " score=excluded.score, source=excluded.source, checked_at=excluded.checked_at",
        (
            game_id,
            e.get("id"),
            e.get("name"),
            int(e.get("main_min") or 0),
            int(e.get("extra_min") or 0),
            int(e.get("full_min") or 0),
            float(score),
            source if entry else ("manual" if source == "manual" else "none"),
            now,
        ),
    )
    conn.commit()


def dismiss_candidate(conn: sqlite3.Connection, game_id: int) -> Optional[Dict[str, Any]]:
    game = get_game(conn, game_id)
    if game is None:
        return None
    if game.get("auto_status") and game.get("status") in ("playing", "queue", "dropped"):
        # desfaz o estado que o filtro automático definiu: Ignorar manda só para a Biblioteca
        conn.execute(
            "UPDATE games SET status=NULL, finished_at=NULL, dropped_at=NULL, auto_status=0 WHERE id=?", (game_id,)
        )
    conn.execute(
        "INSERT INTO hltb(game_id, source, dismissed, dismissed_at, checked_at) VALUES(?, 'none', 1, ?, 0)"
        " ON CONFLICT(game_id) DO UPDATE SET dismissed=1, dismissed_at=excluded.dismissed_at",
        (game_id, int(time.time())),
    )
    conn.commit()
    return get_game(conn, game_id)


def restore_dismissed(conn: sqlite3.Connection) -> int:
    """Desfaz o Ignorar de todos os jogos: eles voltam a ser avaliados em Para decidir."""
    n = conn.execute("UPDATE hltb SET dismissed = 0 WHERE dismissed = 1").rowcount
    conn.commit()
    return int(n or 0)


def hltb_targets(
    conn: sqlite3.Connection,
    now: Optional[int] = None,
    limit: int = 300,
    only_ids: Optional[List[int]] = None,
) -> List[Dict[str, Any]]:
    """Jogos que ainda precisam de dados do HLTB (sem vínculo ou com cache vencido).
    Em modo automático só entram jogos da Steam já jogados e ainda em aberto."""
    now = int(now if now is not None else time.time())
    stale_found = now - TTL_FOUND
    stale_none = now - TTL_NONE
    need = (
        "(h.game_id IS NULL"
        " OR (h.source='auto' AND h.hltb_id IS NOT NULL AND h.checked_at < ?)"
        " OR (h.source='none' AND h.checked_at < ?))"
    )
    if only_ids:
        marks = ",".join("?" for _ in only_ids)
        sql = (
            "SELECT g.id, g.name, g.playtime_min FROM games g LEFT JOIN hltb h ON h.game_id=g.id"
            f" WHERE g.id IN ({marks}) AND {need} ORDER BY g.playtime_min DESC LIMIT ?"
        )
        params: List[Any] = [*only_ids, stale_found, stale_none, limit]
    else:
        sql = (
            "SELECT g.id, g.name, g.playtime_min FROM games g LEFT JOIN hltb h ON h.game_id=g.id"
            f" WHERE g.appid IS NOT NULL AND g.playtime_min > 0 AND {need}"
            " AND (g.status IS NULL OR g.status IN ('playing', 'queue') OR g.auto_status = 1)"
            " ORDER BY g.playtime_min DESC LIMIT ?"
        )
        params = [stale_found, stale_none, limit]
    return [dict(r) for r in conn.execute(sql, params)]


def cache_get(conn: sqlite3.Connection, key: str, now: Optional[int] = None) -> Optional[str]:
    now = int(now if now is not None else time.time())
    row = conn.execute("SELECT payload, fetched_at FROM hltb_cache WHERE key=?", (key,)).fetchone()
    if row is None:
        return None
    ttl = TTL_NONE if row["payload"] in ("[]", "") else TTL_FOUND
    return row["payload"] if now - row["fetched_at"] < ttl else None


def cache_put(conn: sqlite3.Connection, key: str, payload: str) -> None:
    conn.execute(
        "INSERT INTO hltb_cache(key, payload, fetched_at) VALUES(?, ?, ?)"
        " ON CONFLICT(key) DO UPDATE SET payload=excluded.payload, fetched_at=excluded.fetched_at",
        (key, payload, int(time.time())),
    )
    conn.commit()


# -------------------------------------------------------------- conquistas

def save_ach(conn: sqlite3.Connection, items: List[Dict[str, Any]]) -> int:
    """Grava o progresso de conquistas enviado pelo cliente Steam (total 0 = jogo sem conquistas)."""
    now = int(time.time())
    ids = {
        r["appid"]: r["id"]
        for r in conn.execute("SELECT id, appid FROM games WHERE appid IS NOT NULL")
    }
    saved = 0
    for it in items:
        try:
            appid = int(it["appid"])
            total = max(0, int(it.get("total") or 0))
            unlocked = min(total, max(0, int(it.get("unlocked") or 0)))
        except (KeyError, TypeError, ValueError):
            continue
        game_id = ids.get(appid)
        if game_id is None:
            continue
        conn.execute(
            "INSERT INTO ach(game_id, total, unlocked, checked_at) VALUES(?, ?, ?, ?)"
            " ON CONFLICT(game_id) DO UPDATE SET total=excluded.total,"
            " unlocked=excluded.unlocked, checked_at=excluded.checked_at",
            (game_id, total, unlocked, now),
        )
        saved += 1
    conn.commit()
    return saved


def ach_pending(
    conn: sqlite3.Connection,
    now: Optional[int] = None,
    limit: int = 40,
    exclude: Optional[List[int]] = None,
) -> List[Dict[str, Any]]:
    """Jogos já jogados cujas conquistas ainda precisam ser lidas (ou estão velhas).
    Jogos com 100% nunca são relidos."""
    now = int(now if now is not None else time.time())
    skip = [int(x) for x in (exclude or []) if str(x).lstrip("-").isdigit()]
    skip_sql = f" AND g.id NOT IN ({','.join('?' for _ in skip)})" if skip else ""
    sql = (
        "SELECT g.id, g.appid FROM games g LEFT JOIN ach a ON a.game_id = g.id"
        " WHERE g.appid IS NOT NULL AND g.playtime_min > 0 AND ("
        " a.game_id IS NULL"
        " OR (a.total = 0 AND a.checked_at < ?)"
        " OR (a.total > 0 AND a.unlocked < a.total AND a.checked_at < ?))"
        + skip_sql
        + " ORDER BY g.playtime_min DESC LIMIT ?"
    )
    params = [now - TTL_ACH_NONE, now - TTL_ACH_OPEN, *skip, limit]
    return [dict(r) for r in conn.execute(sql, params)]


def apply_auto_platinum(conn: sqlite3.Connection) -> List[int]:
    """Jogo com 100% das conquistas é platinado (e portanto zerado) e entra na estante sozinho.
    Acontece uma vez por jogo: se o usuário mudar o estado depois, a escolha dele vale."""
    rows = conn.execute(
        "SELECT g.id FROM games g JOIN ach a ON a.game_id = g.id"
        " WHERE a.total > 0 AND a.unlocked >= a.total AND a.auto_applied = 0"
        " AND (g.status IS NULL OR g.status IN ('playing', 'queue', 'finished')"
        " OR (g.status = 'dropped' AND g.auto_status = 1))"
    ).fetchall()
    promoted = [int(r["id"]) for r in rows]
    for game_id in promoted:
        set_status(conn, game_id, "platinum")
        conn.execute("UPDATE ach SET auto_applied = 1 WHERE game_id = ?", (game_id,))
    conn.execute(
        "UPDATE ach SET auto_applied = 1 WHERE total > 0 AND unlocked >= total"
        " AND game_id IN (SELECT id FROM games WHERE status = 'platinum')"
    )
    conn.commit()
    return promoted


# -------------------------------------------------------------- avaliações

MAX_REVIEW_KEYS = 40
MAX_NOTE = 2000


def _review_key(conn: sqlite3.Connection, game_id: int) -> Optional[str]:
    """Chave da avaliação: o appid (sobrevive ao reinício do progresso) ou o id do jogo manual."""
    row = conn.execute("SELECT appid FROM games WHERE id=?", (game_id,)).fetchone()
    if row is None:
        return None
    return f"a:{row['appid']}" if row["appid"] is not None else f"g:{game_id}"


def get_review(conn: sqlite3.Connection, game_id: int) -> Optional[Dict[str, Any]]:
    key = _review_key(conn, game_id)
    if key is None:
        return None
    row = conn.execute("SELECT data FROM reviews WHERE key=?", (key,)).fetchone()
    if row is None:
        return None
    try:
        data = json.loads(row["data"])
    except ValueError:
        return None
    return data if isinstance(data, dict) else None


def save_review(conn: sqlite3.Connection, game_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    """Guarda a avaliação: {seção: [índices marcados]} e, em "_note", a nota pessoal."""
    key = _review_key(conn, game_id)
    if key is None:
        raise ValueError("jogo não encontrado")
    if not isinstance(data, dict) or len(data) > MAX_REVIEW_KEYS:
        raise ValueError("avaliação inválida")
    clean: Dict[str, Any] = {}
    for k, v in data.items():
        if k == "_note":  # nota pessoal livre
            if not isinstance(v, str):
                raise ValueError("avaliação inválida")
            if v.strip():
                clean[k] = v.strip()[:MAX_NOTE]
            continue
        if not isinstance(k, str) or len(k) > 40 or not isinstance(v, list) or len(v) > 20:
            raise ValueError("avaliação inválida")
        clean[k] = sorted({int(i) for i in v if isinstance(i, int) and 0 <= i < 100})
    conn.execute(
        "INSERT INTO reviews(key, data, updated_at) VALUES(?, ?, ?)"
        " ON CONFLICT(key) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at",
        (key, json.dumps(clean, ensure_ascii=False), int(time.time())),
    )
    conn.commit()
    return clean


# -------------------------------------------------------------------- tags

TTL_TAGS = 90 * 86400
TTL_TAGS_EMPTY = 7 * 86400


def tags_targets(
    conn: sqlite3.Connection, now: Optional[int] = None, limit: int = 400
) -> List[Dict[str, Any]]:
    """Jogos da Steam sem tags (ou com tags velhas), dos mais jogados para os menos."""
    now = int(now if now is not None else time.time())
    sql = (
        "SELECT g.appid FROM games g LEFT JOIN tags t ON t.appid = g.appid"
        " WHERE g.appid IS NOT NULL AND (t.appid IS NULL"
        " OR (t.names != '[]' AND t.checked_at < ?) OR (t.names = '[]' AND t.checked_at < ?))"
        " ORDER BY g.playtime_min DESC LIMIT ?"
    )
    return [dict(r) for r in conn.execute(sql, (now - TTL_TAGS, now - TTL_TAGS_EMPTY, limit))]


def save_tags(conn: sqlite3.Connection, appid: int, names: List[str], live: bool) -> None:
    clean = [str(n)[:40] for n in names if str(n).strip()][:30]
    conn.execute(
        "INSERT INTO tags(appid, names, live, checked_at) VALUES(?, ?, ?, ?)"
        " ON CONFLICT(appid) DO UPDATE SET names=excluded.names, live=excluded.live,"
        " checked_at=excluded.checked_at",
        (int(appid), json.dumps(clean, ensure_ascii=False), 1 if live else 0, int(time.time())),
    )
    conn.commit()


def set_tab_order(conn: sqlite3.Connection, order: Any) -> List[str]:
    """Valida, grava (JSON em settings) e devolve a ordem final."""
    clean = normalize_tab_order(order)
    set_setting(conn, "tab_order", json.dumps(clean))
    return clean
