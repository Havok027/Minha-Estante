import asyncio
import os
import sys
import tempfile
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
        self.assertIn("Live service", names)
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

    def test_live_status_suggestion_and_counts(self):
        asyncio.run(tagsjob.enrich_tags(self.path, None, lambda a: {1: MMO, 2: SOLO}[a], delay=0))
        games = db.list_games(self.conn)
        now = 1_700_000_000 + 10 * 86400
        sug = {c["id"]: c["suggestion"] for c in estimate.candidates(games, 60, now)}
        by = {g["appid"]: g["id"] for g in games}
        self.assertEqual(sug[by[1]], "live")
        self.assertEqual(sug[by[2]], "playing")
        db.set_status(self.conn, by[1], "live")
        d = stats.dashboard(db.list_games(self.conn), "all", {})
        self.assertEqual(d["live"], 1)
        self.assertEqual(d["finished"], 0)


if __name__ == "__main__":
    unittest.main()
