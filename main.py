import asyncio
import os
import sys
from typing import Any, Dict, List, Optional

import decky  # type: ignore

_HERE = getattr(decky, "DECKY_PLUGIN_DIR", None) or os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

import deps  # noqa: E402

deps.setup(_HERE, decky.logger)

import db  # noqa: E402
import estimate  # noqa: E402
import jobs  # noqa: E402
import stats  # noqa: E402
from hltb import HltbEntry, HltbProvider, LibraryProvider  # noqa: E402

DB_NAME = "estante.db"
DEFAULT_THRESHOLD = 60


class Plugin:
    _job: Optional["asyncio.Task[Any]"] = None
    _provider_obj: Optional[HltbProvider] = None

    # ---- infraestrutura
    def _db_path(self) -> str:
        return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, DB_NAME)

    def _provider(self) -> HltbProvider:
        if self._provider_obj is None:
            self._provider_obj = LibraryProvider()
        return self._provider_obj

    async def _run(self, fn, *args):
        return await asyncio.to_thread(db.run, self._db_path(), fn, *args)

    def _start_job(self, only_ids: Optional[List[int]] = None) -> bool:
        if self._job is not None and not self._job.done():
            return False
        self._job = asyncio.create_task(
            jobs.enrich(self._db_path(), self._provider(), decky.emit, only_ids)
        )
        return True

    # ---- biblioteca
    async def get_games(self):
        return await self._run(db.list_games)

    async def sync_steam(self, items):
        result = await self._run(db.sync_steam, items)
        if result["added"] or result["updated"]:
            decky.logger.info(f"sync: {result}")
        self._start_job()
        return result

    async def add_manual(self, name, platform, status=None):
        return await self._run(db.add_manual, name, platform, status)

    async def set_status(self, game_id, status=None):
        return await self._run(db.set_status, game_id, status)

    async def delete_game(self, game_id):
        return await self._run(db.delete_game, game_id)

    # ---- configurações
    async def get_settings(self):
        return await self._run(db.get_settings)

    async def set_setting(self, key, value):
        return await self._run(db.set_setting, key, value)

    # ---- HLTB
    async def start_hltb(self, only_ids=None):
        return self._start_job(only_ids or None)

    async def hltb_search(self, query):
        entries = await self._provider().search(query)
        return [e.to_dict() for e in entries]

    async def hltb_link_entry(self, game_id, entry):
        e = HltbEntry.from_dict(entry)
        await self._run(db.save_hltb, game_id, e.to_dict(), "manual", 1.0)
        return await self._run(db.get_game, game_id)

    async def hltb_link_id(self, game_id, hltb_id):
        e = await self._provider().detail(int(hltb_id))
        if e is None:
            raise ValueError("ID não encontrado no HLTB")
        await self._run(db.save_hltb, game_id, e.to_dict(), "manual", 1.0)
        return await self._run(db.get_game, game_id)

    # ---- conquistas
    async def get_ach_pending(self, limit=40):
        return await self._run(db.ach_pending, None, int(limit))

    async def sync_achievements(self, items):
        def work(conn):
            saved = db.save_ach(conn, items)
            return {"saved": saved, "promoted": db.apply_auto_platinum(conn)}

        return await self._run(work)

    # ---- cards, ranking e painel
    async def get_candidates(self):
        def work(conn):
            raw = db.get_settings(conn).get("confirm_threshold")
            threshold = int(raw) if raw and raw.isdigit() else DEFAULT_THRESHOLD
            return estimate.candidates(db.list_games(conn), threshold)

        return await self._run(work)

    async def dismiss_candidate(self, game_id):
        return await self._run(db.dismiss_candidate, game_id)

    async def get_ranking(self):
        return await self._run(lambda conn: stats.ranking(db.list_games(conn)))

    async def get_dashboard(self, period="month"):
        def work(conn):
            return stats.dashboard(db.list_games(conn), period, db.get_settings(conn))

        return await self._run(work)

    # ---- ciclo de vida
    async def _main(self):
        await asyncio.to_thread(db.init_db, self._db_path())
        decky.logger.info("Minha Estante iniciado")

    async def _unload(self):
        if self._job is not None and not self._job.done():
            self._job.cancel()
        decky.logger.info("Minha Estante descarregado")
