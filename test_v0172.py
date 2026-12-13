import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
from test_v0150 import GAMES, NOW, ROWS, TS, game  # noqa: E402


def by_name(r):
    return {g["name"]: g for g in r["items"]}


class StylesByPeriodTest(unittest.TestCase):
    def test_month_hours_finished_total_playing_from_the_log(self):
        r = by_name(analytics.genre_stats(GAMES, ROWS, "month", NOW))
        self.assertEqual(r["RPG"]["minutes"], 600)  # platinado: total; jogando sem sessão: 0
        self.assertEqual(by_name(analytics.genre_stats(GAMES, ROWS, "all", NOW))["RPG"]["minutes"], 720)

    def test_past_month_drops_current_period_games(self):
        r = analytics.genre_stats(GAMES, ROWS, "month", NOW, -1)
        self.assertEqual(r["items"], [])

    def test_year_offset_uses_that_year(self):
        r = by_name(analytics.genre_stats(GAMES, ROWS, "year", NOW, -1))
        self.assertEqual(r["Ação"]["minutes"], 60)
        self.assertEqual(r["Ação"]["finished"], 1)
        self.assertNotIn("RPG", r)

    def test_counts_match_ids_and_state_sum(self):
        for period in ("month", "year", "all"):
            for g in analytics.genre_stats(GAMES, ROWS, period, NOW)["items"]:
                for s in ("finished", "playing", "dropped", "played", "queue"):
                    self.assertEqual(g[s], len(g["ids"][s]))
                self.assertGreater(sum(g[s] for s in ("finished", "playing", "dropped", "played", "queue")), 0)

    def test_completion_rate_for_summary(self):
        games = GAMES + [game(9, "dropped", ["Ação"], 10, dropped_at=TS)]
        a = by_name(analytics.genre_stats(games, ROWS, "month", NOW))["Ação"]
        self.assertEqual((a["finished"], a["dropped"], a["rate"]), (0, 1, 0))


if __name__ == "__main__":
    unittest.main()
