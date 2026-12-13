import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
from test_v0150 import NOW, TS, game  # noqa: E402


def by_name(r):
    return {g["name"]: g for g in r["items"]}


class StylesHoursAndIgnoredTest(unittest.TestCase):
    def test_done_and_dropped_use_total_in_last_session_period(self):
        games = [
            game(1, "finished", ["RPG"], 600, finished_at=TS - 400 * 86400, last_played=TS),
            game(2, "dropped", ["RPG"], 30, dropped_at=TS - 400 * 86400, last_played=TS),
            game(3, "platinum", ["RPG"], 90, finished_at=TS),  # sem última sessão: usa a data de conclusão
        ]
        rows = [{"day": "2026-12-01", "game_id": 1, "minutes": 10}]
        for period in ("month", "year"):
            r = analytics.genre_stats(games, rows, period, NOW)
            self.assertEqual(by_name(r)["RPG"]["minutes"], 720)
            self.assertEqual(r["mins"], {1: 600, 2: 30, 3: 90})
        past = analytics.genre_stats(games, rows, "month", NOW, -1)
        self.assertEqual(past["items"], [])

    def test_playing_and_live_only_count_logged_sessions(self):
        games = [
            game(1, "playing", ["RPG"], 120, last_played=TS),
            game(2, "live", ["RPG"], 181 * 60, last_played=TS),
        ]
        r = analytics.genre_stats(games, [], "month", NOW)
        self.assertEqual(by_name(r)["RPG"]["minutes"], 0)
        rows = [{"day": "2026-12-01", "game_id": 1, "minutes": 30}, {"day": "2026-12-02", "game_id": 2, "minutes": 45}]
        for period in ("month", "year"):
            r = analytics.genre_stats(games, rows, period, NOW)
            self.assertEqual(by_name(r)["RPG"]["minutes"], 75)
        self.assertEqual(by_name(analytics.genre_stats(games, rows, "all", NOW))["RPG"]["minutes"], 120 + 181 * 60)

    def test_ignored_games_never_count(self):
        games = [
            game(1, None, ["Ação"], 500, hltb_dismissed=1),
            game(2, None, ["Ação"], 300),
            game(3, "playing", ["Ação"], 100, last_played=TS, hltb_dismissed=1),  # estado manual fica
        ]
        r = analytics.genre_stats(games, [], "all", NOW)
        self.assertEqual(r["total"], 2)
        self.assertEqual(sorted(by_name(r)["Ação"]["ids"]["played"] + by_name(r)["Ação"]["ids"]["playing"]), [2, 3])
        for period in ("month", "year"):
            ids = [i for g in analytics.genre_stats(games, [{"day": "2026-12-01", "game_id": 1, "minutes": 60}], period, NOW)["items"]
                   for s in g["ids"].values() for i in s]
            self.assertNotIn(1, ids)


if __name__ == "__main__":
    unittest.main()
