import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
from test_v0150 import NOW, TS, game  # noqa: E402


def by_name(r):
    return {g["name"]: g for g in r["items"]}


class StylesHoursAndIgnoredTest(unittest.TestCase):
    def test_empty_log_falls_back_to_total_time(self):
        games = [
            game(1, "finished", ["RPG"], 600, finished_at=TS),
            game(2, "playing", ["RPG"], 120, last_played=TS),
            game(3, "dropped", ["RPG"], 30, dropped_at=TS),
        ]
        for period in ("month", "year"):
            r = analytics.genre_stats(games, [], period, NOW)
            self.assertEqual(by_name(r)["RPG"]["minutes"], 750)
            self.assertEqual(r["mins"], {1: 600, 2: 120, 3: 30})

    def test_log_wins_and_playing_stays_zero_when_log_has_data(self):
        games = [game(1, "finished", ["RPG"], 600, finished_at=TS), game(2, "playing", ["RPG"], 120, last_played=TS)]
        rows = [{"day": "2026-12-01", "game_id": 1, "minutes": 90}]
        r = analytics.genre_stats(games, rows, "month", NOW)
        self.assertEqual(by_name(r)["RPG"]["minutes"], 90)

    def test_finished_without_log_uses_total_even_with_other_logs(self):
        games = [game(1, "finished", ["RPG"], 600, finished_at=TS), game(2, "playing", ["RPG"], 120, last_played=TS)]
        rows = [{"day": "2026-12-01", "game_id": 2, "minutes": 45}]
        r = analytics.genre_stats(games, rows, "month", NOW)
        self.assertEqual(by_name(r)["RPG"]["minutes"], 645)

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
