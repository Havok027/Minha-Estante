import asyncio
import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import estimate  # noqa: E402
import stats  # noqa: E402
import tagsjob  # noqa: E402

MMO = {"genres": [{"id": "1", "description": "Ação"}, {"id": "20", "description": "Multijogador Massivo"}],
       "categories": [{"id": "1", "description": "Multijogador"}, {"id": "22", "description": "Conquistas"}]}
SOLO = {"genres": [{"id": "3", "description": "RPG"}], "categories": [{"id": "2", "description": "Um jogador"}]}
PVP = {"genres": [{"id": "1", "description": "Ação"}], "categories": [{"id": "36", "description": "PvP online"}]}


class V060Test(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "estante.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        db.sync_steam(self.conn, [
            {"appid": 1, "name": "Mmo", "playtime_min": 600, "last_played": 1_700_000_000},
            {"appid": 2, "name": "Solo", "playtime_min": 300, "last_played": 1_700_000_000},
        ])

    def tearDown(self):
        self.conn.close()
        self.dir.cleanup()

    def test_parse_tags(self):
        names, live = tagsjob.parse_tags(MMO)
        self.assertTrue(live)
        self.assertNotIn("Live service", names)  # live service é estado, não tag
        self.assertNotIn("Conquistas", names)
        self.assertEqual(tagsjob.parse_tags(SOLO), (["RPG", "Um jogador"], False))
        self.assertTrue(tagsjob.parse_tags(PVP)[1])
        self.assertEqual(tagsjob.parse_tags(None), ([], False))

    def test_job_saves_and_games_carry_tags(self):
        data = {1: MMO, 2: SOLO}
        calls = []

        def fetch(appid):
            calls.append(appid)
            return data[appid]

        r = asyncio.run(tagsjob.enrich_tags(self.path, None, fetch, delay=0))
        self.assertEqual(r["done"], 2)
        games = {g["appid"]: g for g in db.list_games(self.conn)}
        self.assertEqual(games[1]["tag_live"], 1)
        self.assertIn("RPG", games[2]["tags_json"])
        self.assertEqual(db.tags_targets(self.conn), [])

    def test_job_stops_on_network_error(self):
        def fetch(appid):
            raise tagsjob.FetchError("429")

        r = asyncio.run(tagsjob.enrich_tags(self.path, None, fetch, delay=0))
        self.assertEqual((r["done"], r["error"]), (0, "429"))
        self.assertEqual(len(db.tags_targets(self.conn)), 2)

    def test_live_hint_suggests_but_never_decides(self):
        asyncio.run(tagsjob.enrich_tags(self.path, None, lambda a: {1: MMO, 2: SOLO}[a], delay=0))
        games = db.list_games(self.conn)
        by = {g["appid"]: g for g in games}
        self.assertEqual((by[1]["live_hint"], by[2]["live_hint"]), (1, 0))
        self.assertEqual((by[1]["is_live"], by[1]["status"]), (0, None))  # nada vai para a estante sozinho
        now = 1_700_000_000 + 10 * 86400
        sug = {c["id"]: c["suggestion"] for c in estimate.candidates(games, 60, now)}
        self.assertEqual(sug[by[1]["id"]], "live")
        # escolhido pelo usuário, vira estado próprio e não conta como zerado
        db.set_status(self.conn, by[1]["id"], "live")
        d = stats.dashboard(db.list_games(self.conn), "all", {})
        self.assertEqual((d["finished"], d["live"], d["counts"]["live"]), (0, 1, 1))

    def test_filter_skips_live_hint_and_waits_for_tags(self):
        now = int(time.time())
        db.sync_steam(self.conn, [{"appid": 1, "name": "Mmo", "playtime_min": 900, "last_played": now}])
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) SELECT id, ?, 300 FROM games WHERE appid=1", (now,))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, now), [])  # tags ainda não lidas: espera
        db.save_tags(self.conn, 1, ["MMO"], True)
        self.assertEqual(db.apply_recent_playing(self.conn, now), [])  # parece live service: só sugere
        db.save_tags(self.conn, 1, ["RPG", "Um jogador"], False)
        self.assertEqual(len(db.apply_recent_playing(self.conn, now)), 1)  # campanha: segue a regra normal

    def test_old_flag_is_migrated_to_status(self):
        asyncio.run(tagsjob.enrich_tags(self.path, None, lambda a: {1: MMO, 2: SOLO}[a], delay=0))
        for appid, status in ((1, "playing"), (2, "playing")):
            self.conn.execute("UPDATE games SET status=? WHERE appid=?", (status, appid))
        self.conn.execute("DELETE FROM settings WHERE key='live_status_migrated'")
        self.conn.commit()
        db.init_db(self.path)
        by = {g["appid"]: g for g in db.list_games(self.conn)}
        self.assertEqual((by[1]["status"], by[1]["is_live"]), ("live", 1))
        self.assertEqual(by[2]["status"], "playing")

    def test_done_games_are_not_migrated_to_live(self):
        asyncio.run(tagsjob.enrich_tags(self.path, None, lambda a: {1: MMO, 2: SOLO}[a], delay=0))
        self.conn.execute("UPDATE games SET status='finished' WHERE appid=1")
        self.conn.execute("DELETE FROM settings WHERE key='live_status_migrated'")
        self.conn.commit()
        db.init_db(self.path)
        self.assertEqual({g["appid"]: g["status"] for g in db.list_games(self.conn)}[1], "finished")

    def test_bought_recently_goes_to_queue(self):
        import time as _t
        now = int(_t.time())
        for appid in (5, 6):
            db.save_tags(self.conn, appid, [], False)  # tags lidas: o filtro automático pode decidir
        db.sync_steam(self.conn, [
            {"appid": 5, "name": "Novo", "playtime_min": 0, "last_played": 0, "purchased": now},
            {"appid": 6, "name": "Velho", "playtime_min": 0, "last_played": 0, "purchased": now - 90 * 86400},
        ])
        by = {g["appid"]: g for g in db.list_games(self.conn)}
        self.assertEqual(by[5]["status"], "queue")
        self.assertIsNone(by[6]["status"])


if __name__ == "__main__":
    unittest.main()
