import asyncio
import os
import urllib.parse
import time
import sys
from typing import Any, Dict, List, Optional

import decky  # type: ignore

_HERE = getattr(decky, "DECKY_PLUGIN_DIR", None) or os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

import deps  # noqa: E402

deps.setup(_HERE, decky.logger)

import analytics  # noqa: E402
import avatar  # noqa: E402
import covers  # noqa: E402
import db  # noqa: E402
import estimate  # noqa: E402
import hardware  # noqa: E402
import jobs  # noqa: E402
import media  # noqa: E402
import dream  # noqa: E402
import sgdb  # noqa: E402
import stats  # noqa: E402
import storetag  # noqa: E402
import tagsjob  # noqa: E402
from hltb import HltbEntry, HltbProvider, LibraryProvider  # noqa: E402

DB_NAME = "estante.db"
DEFAULT_THRESHOLD = 60


class Plugin:
    _job: Optional["asyncio.Task[Any]"] = None
    _provider_obj: Optional[HltbProvider] = None
    _queued: Optional[set] = None
    _tags_job: Optional["asyncio.Task[Any]"] = None
    _cover_slots: Optional["asyncio.Semaphore"] = None
    _hardware: Optional[str] = None
    _dream_job: Optional["asyncio.Task[Any]"] = None
    _dream_sched: Optional["asyncio.Task[Any]"] = None

    # ---- infraestrutura
    def _db_path(self) -> str:
        return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, DB_NAME)

    def _provider(self) -> HltbProvider:
        if self._provider_obj is None:
            self._provider_obj = LibraryProvider()
        return self._provider_obj

    async def _run(self, fn, *args):
        return await asyncio.to_thread(db.run, self._db_path(), fn, *args)

    async def _job_loop(self, only_ids: Optional[List[int]]) -> None:
        await jobs.enrich(self._db_path(), self._provider(), decky.emit, only_ids)
        while self._queued:  # jogos adicionados enquanto a busca rodava
            ids = sorted(self._queued)
            self._queued = set()
            await jobs.enrich(self._db_path(), self._provider(), decky.emit, ids)

    def _start_job(self, only_ids: Optional[List[int]] = None) -> bool:
        if self._job is not None and not self._job.done():
            if only_ids:
                self._queued = (self._queued or set()) | {int(i) for i in only_ids}
                return True
            return False
        self._job = asyncio.create_task(self._job_loop(only_ids))
        return True

    def _start_tags(self) -> bool:
        if self._tags_job is not None and not self._tags_job.done():
            return False
        self._tags_job = asyncio.create_task(tagsjob.enrich_tags(self._db_path(), decky.emit))
        return True

    # ---- biblioteca
    async def get_games(self):
        return await self._run(db.list_games)

    async def sync_steam(self, items):
        result = await self._run(db.sync_steam, items)
        if result["added"] or result["updated"]:
            decky.logger.info(f"sync: {result}")
        self._start_job()
        self._start_tags()
        return result

    async def add_manual(self, name, platform, status=None):
        return await self._run(db.add_manual, name, platform, status)

    async def set_status(self, game_id, status=None):
        game = await self._run(db.set_status, game_id, status)
        # jogo que entra na estante já busca o HLTB (e a previsão) sozinho
        if game and status and game.get("appid") is not None and game.get("hltb_source") is None:
            self._start_job([int(game_id)])
        return game

    async def set_platform(self, game_id, platform):
        return await self._run(db.set_platform, game_id, platform)

    async def batch_update(self, ids, op=None):
        # seleção em lote: roda fora do loop (executor), a UI segue livre
        games = await self._run(db.batch_update, list(ids or []), dict(op or {}))
        need = [
            int(g["id"]) for g in games
            if g.get("status") and g.get("appid") is not None and g.get("hltb_source") is None
        ]
        if need and (op or {}).get("status"):
            self._start_job(need)  # quem entrou na estante já busca o HLTB, como no set_status
        return games

    async def reorder_games(self, ids):
        return await self._run(db.reorder, list(ids or []))

    async def reset_progress(self, wipe_hours=False):
        if self._job is not None and not self._job.done():
            self._job.cancel()
        self._queued = None
        return await self._run(db.reset_all, bool(wipe_hours))

    async def delete_game(self, game_id):
        return await self._run(db.delete_game, game_id)

    # ---- configurações
    async def get_settings(self):
        return await self._run(db.get_settings)

    async def set_setting(self, key, value):
        return await self._run(db.set_setting, key, value)

    async def set_tab_order(self, order):
        # valida no backend e devolve a ordem final (fallback seguro: ordem padrão)
        return await self._run(db.set_tab_order, order)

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
    async def get_ach_pending(self, limit=40, exclude=None):
        return await self._run(db.ach_pending, None, int(limit), list(exclude or []))

    async def sync_achievements(self, items):
        def work(conn):
            saved = db.save_ach(conn, items)
            return {"saved": saved, "promoted": db.apply_auto_platinum(conn)}

        return await self._run(work)

    # ---- avaliação e vídeo de créditos
    async def get_hardware(self):
        # só para a postagem da avaliação; lido uma vez (fora do loop de eventos) e guardado
        if Plugin._hardware is None:
            try:
                Plugin._hardware = await asyncio.to_thread(hardware.detect)
            except Exception:  # noqa: BLE001
                Plugin._hardware = ""
        return Plugin._hardware

    async def get_review(self, game_id):
        return await self._run(db.get_review, int(game_id))

    async def save_review(self, game_id, data):
        return await self._run(db.save_review, int(game_id), data)

    async def save_video_chunk(self, name, index, b64, ext="webm"):
        home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
        folder = os.path.join(home, "Videos", "Minha Estante")
        return await asyncio.to_thread(media.write_chunk, folder, name, int(index), b64, home, str(ext))

    def _video_folder(self):
        home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
        return os.path.join(home, "Videos", "Minha Estante"), home

    async def finish_video(self, name, ext="webm"):
        folder, home = self._video_folder()
        return await asyncio.to_thread(media.to_phone_mp4, folder, str(name), str(ext), home)

    async def save_video_thumb(self, name, b64):
        folder, home = self._video_folder()
        return await asyncio.to_thread(media.save_thumb, folder, name, b64, home)

    async def list_videos(self):
        folder, _ = self._video_folder()
        return await asyncio.to_thread(media.list_videos, folder)

    async def read_video_chunk(self, file, offset):
        folder, _ = self._video_folder()
        return await asyncio.to_thread(media.read_chunk, folder, str(file), int(offset))

    async def delete_video(self, file):
        folder, _ = self._video_folder()
        return await asyncio.to_thread(media.delete_video, folder, str(file))

    # ---- música própria (MP3) dos vídeos
    def _music_folder(self):
        return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "music")

    async def import_music(self, path):
        return await asyncio.to_thread(media.import_music, str(path), self._music_folder())

    async def get_music_info(self):
        home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
        info = await asyncio.to_thread(media.music_info, self._music_folder())
        return {"file": info, "start": media.music_start_dir(home)}

    async def list_music_files(self):
        home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
        return await asyncio.to_thread(media.list_music_files, home)

    async def read_music_chunk(self, offset):
        return await asyncio.to_thread(media.read_music_chunk, self._music_folder(), int(offset))

    # ---- capas (SteamGridDB)
    def _cover_folder(self):
        base = getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", None) or decky.DECKY_PLUGIN_SETTINGS_DIR
        return os.path.join(base, "covers")

    async def _game_and_key(self, game_id):
        def read(conn):
            return db.get_game(conn, int(game_id)), db.get_settings(conn).get("sgdb_key", "")

        game, key = await self._run(read)
        return game, key.strip()

    async def sgdb_find(self, game_id, query=None):
        game, key = await self._game_and_key(game_id)
        if game is None:
            raise ValueError("jogo não encontrado")
        return await asyncio.to_thread(covers.options, key, game, query)

    async def set_cover(self, game_id, url=None):
        """Aplica a capa só depois de salvar a cópia local (url None = capa da Steam)."""
        clean = sgdb.safe_cover_url(url) if url else None
        if url and not clean:
            raise ValueError("endereço de capa inválido")
        game, key = await self._game_and_key(game_id)
        if game is None:
            return None
        cached = await asyncio.to_thread(covers.get, self._cover_folder(), {**game, "cover_url": clean}, key)
        if clean and cached is None:
            raise ValueError("network")
        return await self._run(db.set_cover, int(game_id), clean)

    async def get_cover(self, game_id):
        game, key = await self._game_and_key(game_id)
        if game is None:
            return None
        if self._cover_slots is None:
            self._cover_slots = asyncio.Semaphore(3)
        async with self._cover_slots:
            return await asyncio.to_thread(covers.get, self._cover_folder(), game, key)

    # ---- horas detalhadas, estilos e recap
    async def _store_data(self):
        """Tabela de risco por gênero (Mês, Ano, Tudo), gêneros dos jogos da biblioteca e idioma, para o selo da loja."""
        def build(conn):
            games, rows = db.list_games(conn), db.hours_rows(conn, 3660)
            st = db.get_settings(conn)
            lang = str(st.get("language") or "pt")[:2]
            return {"itad_key": (st.get("itad_key") or "").strip(), "region": dream.norm_region(st.get("gg_region")),
                    "table": storetag.risk_table(games, rows, time.time()), "lang": lang if lang in storetag.LABELS else "pt",
                    "genres": {int(g["appid"]): analytics.genres_of(g) for g in games if g.get("appid")}}
        return await self._run(build)

    async def store_tag_check(self):
        """Roda um ciclo agora e devolve o diagnóstico (tela Ajustes do menu rápido)."""
        st = await self._run(db.get_settings)
        await self._tagger.tick(str(st.get("store_tag", "1")) != "0")
        return self._tagger.status

    async def _store_loop(self):
        tagger = self._tagger
        while True:
            try:
                await asyncio.sleep(5)
                st = await self._run(db.get_settings)
                await tagger.tick(str(st.get("store_tag", "1")) != "0")
            except asyncio.CancelledError:
                raise
            except Exception as e:  # nunca derruba o plugin por causa do selo
                decky.logger.warning(f"selo da loja: {e}")

    async def _with_data(self, fn):
        # o recap precisa de vários anos de histórico
        return await self._run(lambda conn: fn(db.list_games(conn), db.hours_rows(conn, 3660)))

    async def get_hours_detail(self, period="month", offset=0):
        return await self._with_data(
            lambda games, rows: analytics.hours_detail(
                rows, period, time.time(), int(offset or 0), {g["id"] for g in games},
                {g["id"] for g in games if g.get("status") == "live"}))

    async def get_genres(self, period="all", offset=0):
        return await self._with_data(
            lambda games, rows: analytics.genre_stats(games, rows, period, time.time(), int(offset or 0)))

    async def get_recap(self, year=0):
        return await self._with_data(lambda games, rows: analytics.recap(games, rows, int(year or 0), time.time()))

    async def get_avatar(self, url="", steamid=""):
        home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
        local = await asyncio.to_thread(avatar.local, home, str(steamid or ""))
        if local:
            return local
        host = urllib.parse.urlparse(str(url)).hostname or ""
        if not str(url).startswith("https://") or not host.endswith((".steamstatic.com", ".akamaihd.net")):
            return None
        return await asyncio.to_thread(lambda: covers.data_url(avatar.download(str(url))))

    # ---- cards, ranking e painel
    async def get_candidates(self):
        def work(conn):
            settings = db.get_settings(conn)
            raw = settings.get("confirm_threshold")
            threshold = int(raw) if raw and raw.isdigit() else DEFAULT_THRESHOLD
            off = settings.get("auto_off", "").split(",")
            return estimate.candidates(
                db.list_games(conn), threshold, off=off, params=estimate.rule_params(settings)
            )

        return await self._run(work)

    async def dismiss_candidate(self, game_id):
        return await self._run(db.dismiss_candidate, game_id)

    async def restore_dismissed(self):
        return await self._run(db.restore_dismissed)

    async def get_ranking(self):
        return await self._run(lambda conn: stats.ranking(db.list_games(conn)))

    async def get_dashboard(self, period="month", offset=0):
        def work(conn):
            return stats.dashboard(
                db.list_games(conn), period, db.get_settings(conn), hours_log=db.hours_rows(conn, 3660), offset=int(offset or 0)
            )

        return await self._run(work)

    # ---- Meu Sonho (preços: GG.deals + Steam)
    def _dream_cfg(self):
        def work(conn):
            st = db.get_settings(conn)
            return (st.get("itad_key") or "").strip(), dream.norm_region(st.get("gg_region"))

        return self._run(work)

    async def dream_list(self):
        items = await self._run(dream.list_items)
        key, region = await self._dream_cfg()
        busy = self._dream_job is not None and not self._dream_job.done()
        last = await self._run(dream.last_ok)
        return {"items": items, "has_key": bool(key), "source": "itad" if key else None, "region": region, "busy": busy, "last_ok": last}

    async def dream_add(self, appid, name):
        item = await self._run(dream.add, appid, name)
        self._dream_start(False)  # o jogo novo ainda não tem preço: busca já
        return item

    async def dream_test(self, key="", region=""):
        """Testa a chave (a digitada nas configurações ou a salva) sem gravar nada."""
        saved_key, saved_region = await self._dream_cfg()
        return await asyncio.to_thread(dream.test_itad, str(key or saved_key), dream.norm_region(region or saved_region))

    async def dream_set_target(self, appid, value=None):
        """Preço-alvo de um jogo: o aviso chega quando o preço atingir esse valor."""
        return await self._run(dream.set_target, appid, value)

    async def dream_import(self, steamid="", manual=False):
        """Traz a lista de desejos pública da Steam para o Meu Sonho (só o que falta e não foi removido)."""
        sid = dream.valid_steamid(steamid)
        if not sid:  # sem o id vindo da tela, usa o último perfil que entrou no Steam deste aparelho
            home = getattr(decky, "DECKY_USER_HOME", None) or os.path.expanduser("~")
            sid = next((s for s in (avatar.recent_id_at(home),) if s), "")
        _, region = await self._dream_cfg()
        try:
            ids = await asyncio.to_thread(dream.fetch_wishlist, sid)
            if not ids:
                return {"added": 0, "total": 0, "error": "wishlist_empty"}
            removed = await self._run(dream.sync_wishlist, ids)  # espelha o que saiu da lista de desejos
            todo = await self._run(dream.pending_ids, ids, bool(manual))
            names = await asyncio.to_thread(dream.fetch_names, todo, region) if todo else {}
            added = await self._run(dream.import_wishlist, todo, names) if todo else 0
        except dream.DreamError as e:
            return {"added": 0, "total": 0, "error": str(e)}
        if added:
            self._dream_start(False)  # preços dos jogos novos
        return {"added": added, "total": len(ids), "removed": removed, "error": None}

    async def dream_remove(self, appid):
        return await self._run(dream.remove, appid)

    async def dream_history(self, appid):
        return await self._run(dream.history, appid)

    async def dream_search(self, term):
        _, region = await self._dream_cfg()
        try:
            return {"items": await asyncio.to_thread(dream.search_steam, term, region), "error": None}
        except dream.DreamError as e:
            return {"items": [], "error": str(e)}

    async def dream_refresh(self, force=False):
        return {"started": self._dream_start(bool(force))}

    def _dream_start(self, force: bool) -> bool:
        if self._dream_job is not None and not self._dream_job.done():
            return False
        self._dream_job = asyncio.create_task(self._dream_loop(force))
        return True

    async def _dream_loop(self, force: bool, delay: float = 0) -> None:
        try:
            if delay:
                await asyncio.sleep(delay)
            key, region = await self._dream_cfg()
            path = self._db_path()
            rules = dream.alert_rules(await self._run(db.get_settings))
            res = await asyncio.to_thread(dream.refresh, lambda: db.connect(path), key, region, force, dream.default_fetch, rules)
            alerts = res.pop("alerts", None) or []
            await decky.emit("dream_updated", res)
            if alerts:
                await decky.emit("dream_alert", alerts)  # um aviso só, mesmo com vários jogos
        except asyncio.CancelledError:
            raise
        except Exception as e:  # noqa: BLE001  (rede, banco ocupado: a lista segue com o cache)
            decky.logger.error(f"Meu Sonho: falha ao atualizar preços: {e}")
            await decky.emit("dream_updated", {"updated": 0, "error": "internal"})

    async def _dream_scheduler(self) -> None:
        try:
            await asyncio.sleep(60)
            while True:
                if self._dream_start(False) and self._dream_job is not None:
                    await asyncio.gather(self._dream_job, return_exceptions=True)
                await asyncio.sleep(dream.TTL_S + 60)
        except asyncio.CancelledError:
            raise

    # ---- ciclo de vida
    async def _main(self):
        await asyncio.to_thread(db.init_db, self._db_path())
        # ~1 min depois de ligar (rede no ar) e a cada 6 h: preços vencidos + alertas de promoção
        self._dream_sched = asyncio.create_task(self._dream_scheduler())
        self._tagger = storetag.StoreTagger(self._store_data, log=decky.logger.info, price_fetch=storetag.store_price,
                                          players_fetch=storetag.store_players)
        self._store_task = asyncio.create_task(self._store_loop())
        decky.logger.info("Minha Estante iniciado")

    async def _unload(self):
        for job in (self._job, self._tags_job, self._dream_job, getattr(self, "_dream_sched", None), getattr(self, "_store_task", None)):
            if job is not None and not job.done():
                job.cancel()
        decky.logger.info("Minha Estante descarregado")
