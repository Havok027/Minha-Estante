import json
import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402

NOW = time.mktime((2026, 12, 8, 12, 0, 0, 0, 0, -1))
TS = int(NOW)


def game(gid, status, genres, minutes=0, **extra):
    return {"id": gid, "status": status, "playtime_min": minutes, "tags_json": json.dumps(genres), **extra}


GAMES = [
    game(1, "platinum", ["RPG", "Um jogador"], 600, finished_at=TS),
    game(2, "dropped", ["Corrida"], 30, dropped_at=TS),
    game(3, "playing", ["RPG", "Ação"], 120, last_played=TS),
    game(4, "finished", ["Ação"], 60, finished_at=TS - 400 * 86400),
]
ROWS = [{"day": "2026-12-01", "game_id": 1, "minutes": 90}, {"day": "2025-03-01", "game_id": 4, "minutes": 60}]


class AnalyticsTest(unittest.TestCase):
    def test_genres_and_top(self):
        r = analytics.genre_stats(GAMES, ROWS, "all", NOW)
        by = {g["name"]: g for g in r["items"]}
        self.assertNotIn("Um jogador", by)
        self.assertEqual(r["top3"][0], "RPG")
        self.assertNotIn("Corrida", r["top3"])
        self.assertEqual((by["Corrida"]["dropped"], by["Corrida"]["rate"]), (1, 0))

    def test_hours_detail(self):
        d = analytics.hours_detail(ROWS, "month", NOW)
        self.assertEqual(d["points"][0]["games"], [{"id": 1, "min": 90}])

    def test_recap_by_year(self):
        r = analytics.recap(GAMES, ROWS, 2026, NOW)
        self.assertEqual((r["platinum"], r["finished"], r["playing"], r["minutes"]), ([1], [], [3], 600))  # v0.17.17: platinado conta o tempo total do jogo
        old = analytics.recap(GAMES, ROWS, 2025, NOW)
        self.assertEqual((old["finished"], old["minutes"]), ([4], 60))
        self.assertEqual(old["years"], [2025, 2026])




class BackendMethodsTest(unittest.TestCase):
    def test_new_methods_run(self):
        import asyncio
        import tempfile
        import types

        noop = lambda *a, **k: None  # noqa: E731
        fake = sys.modules.get("decky") or types.ModuleType("decky")
        if "decky" not in sys.modules:
            fake.DECKY_PLUGIN_SETTINGS_DIR = tempfile.mkdtemp()
            fake.DECKY_PLUGIN_DIR = "."
            fake.logger = types.SimpleNamespace(info=noop, warning=noop, error=noop)
            sys.modules["decky"] = fake
        import db
        import main

        plugin = main.Plugin()
        db.init_db(plugin._db_path())

        async def run():
            self.assertIn("points", await plugin.get_hours_detail("month", 0))
            self.assertIn("items", await plugin.get_genres("all", 0))
            self.assertIn("years", await plugin.get_recap(0))
            self.assertIsNone(await plugin.get_avatar("https://example.com/a.jpg"))

        asyncio.run(run())
