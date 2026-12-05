import asyncio
import os
import sqlite3
import time
from typing import Any, Dict, List, Optional

import decky  # type: ignore

DB_NAME = "estante.db"
SCHEMA_VERSION = 1
STATUSES = ("playing", "finished", "platinum", "queue", "dropped")
DONE_STATUSES = ("finished", "platinum")
PLATFORMS = ("steam", "switch", "playstation", "xbox", "emulator", "other")
ALLOWED_SETTINGS = ("language", "annual_goal", "sort_mode")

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
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_games_platform ON games(platform);
CREATE INDEX IF NOT EXISTS idx_games_last_played ON games(last_played);
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
"""


# ---------------------------------------------------------------- banco (puro)

def connect(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA synchronous=NORMAL")
    return conn


def init_db(path: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    conn = connect(path)
    try:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.executescript(SCHEMA)
        conn.execute(
            "INSERT OR IGNORE INTO settings(key, value) VALUES('schema_version', ?)",
            (str(SCHEMA_VERSION),),
        )
        conn.commit()
    finally:
        conn.close()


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
    row = conn.execute("SELECT * FROM games WHERE id=?", (game_id,)).fetchone()
    return dict(row) if row else None


def list_games(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    return [dict(r) for r in conn.execute("SELECT * FROM games ORDER BY sort_order, id")]


def sync_steam(conn: sqlite3.Connection, items: List[Dict[str, Any]]) -> Dict[str, int]:
    """Sincronização incremental: só grava o que mudou e nunca mexe no estado."""
    now = int(time.time())
    existing = {
        r["appid"]: r
        for r in conn.execute(
            "SELECT id, appid, playtime_min, last_played FROM games WHERE appid IS NOT NULL"
        )
    }
    order = _next_order(conn)
    added = updated = 0
    for it in items:
        try:
            appid = int(it["appid"])
            name = str(it.get("name") or "").strip()
            minutes = max(0, int(it.get("playtime_min") or 0))
            last = max(0, int(it.get("last_played") or 0))
        except (KeyError, TypeError, ValueError):
            continue
        if not name:
            continue
        row = existing.get(appid)
        if row is None:
            conn.execute(
                "INSERT INTO games(appid, name, platform, playtime_min, last_played, sort_order, added_at)"
                " VALUES(?, ?, 'steam', ?, ?, ?, ?)",
                (appid, name, minutes, last, order, now),
            )
            order += 1
            added += 1
        elif row["playtime_min"] != minutes or row["last_played"] != last:
            conn.execute(
                "UPDATE games SET playtime_min=?, last_played=? WHERE id=?",
                (minutes, last, row["id"]),
            )
            updated += 1
    conn.commit()
    total = conn.execute("SELECT COUNT(*) AS c FROM games").fetchone()["c"]
    return {"added": added, "updated": updated, "total": int(total)}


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
    conn.execute(
        "UPDATE games SET status=?, finished_at=? WHERE id=?", (status, finished_at, game_id)
    )
    conn.commit()
    return get_game(conn, game_id)


def delete_game(conn: sqlite3.Connection, game_id: int) -> bool:
    """Só remove jogos manuais; jogos da Steam voltariam na próxima sincronização."""
    cur = conn.execute("DELETE FROM games WHERE id=? AND appid IS NULL", (game_id,))
    conn.commit()
    return cur.rowcount > 0


def get_settings(conn: sqlite3.Connection) -> Dict[str, str]:
    return {
        r["key"]: r["value"]
        for r in conn.execute("SELECT key, value FROM settings")
        if r["key"] in ALLOWED_SETTINGS
    }


def set_setting(conn: sqlite3.Connection, key: str, value: str) -> bool:
    if key not in ALLOWED_SETTINGS:
        raise ValueError(f"configuração inválida: {key}")
    conn.execute(
        "INSERT INTO settings(key, value) VALUES(?, ?)"
        " ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        (key, str(value)),
    )
    conn.commit()
    return True


# ---------------------------------------------------------------- plugin Decky

class Plugin:
    def _db_path(self) -> str:
        return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, DB_NAME)

    def _call(self, fn, *args):
        conn = connect(self._db_path())
        try:
            return fn(conn, *args)
        finally:
            conn.close()

    async def _run(self, fn, *args):
        return await asyncio.to_thread(self._call, fn, *args)

    async def get_games(self):
        return await self._run(list_games)

    async def sync_steam(self, items):
        result = await self._run(sync_steam, items)
        if result["added"] or result["updated"]:
            decky.logger.info(f"sync: {result}")
        return result

    async def add_manual(self, name, platform, status=None):
        return await self._run(add_manual, name, platform, status)

    async def set_status(self, game_id, status=None):
        return await self._run(set_status, game_id, status)

    async def delete_game(self, game_id):
        return await self._run(delete_game, game_id)

    async def get_settings(self):
        return await self._run(get_settings)

    async def set_setting(self, key, value):
        return await self._run(set_setting, key, value)

    async def _main(self):
        await asyncio.to_thread(init_db, self._db_path())
        decky.logger.info("Minha Estante iniciado")

    async def _unload(self):
        decky.logger.info("Minha Estante descarregado")
