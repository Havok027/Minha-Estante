import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
from test_v0150 import GAMES, NOW, ROWS, game  # noqa: E402


class StylesQueueTest(unittest.TestCase):
    def test_queue_counts_as_interest_in_any_period(self):
        games = GAMES + [game(5, "queue", ["RPG"], 0), game(6, "queue", ["Corrida"], 0)]
        for period in ("month", "year", "all"):
            r = analytics.genre_stats(games, ROWS, period, NOW)
            by = {g["name"]: g for g in r["items"]}
            self.assertEqual(by["RPG"]["queue"], 1, period)
            self.assertEqual(by["RPG"]["ids"]["queue"], [5], period)
            self.assertEqual(by["Corrida"]["queue"], 1, period)

    def test_queue_does_not_change_top3(self):
        base = analytics.genre_stats(GAMES, ROWS, "all", NOW)["top3"]
        more = analytics.genre_stats(GAMES + [game(7, "queue", ["Estratégia"], 0)], ROWS, "all", NOW)["top3"]
        self.assertEqual(base, more)

    def test_every_genre_has_queue_key(self):
        for g in analytics.genre_stats(GAMES, ROWS, "all", NOW)["items"]:
            self.assertIn("queue", g)
            self.assertIn("queue", g["ids"])

    def test_recap_still_works(self):
        r = analytics.recap(GAMES + [game(8, "queue", ["RPG"], 0)], ROWS, 2026, NOW)
        self.assertEqual(r["platinum"], [1])
        self.assertNotIn(8, r["playing"])


if __name__ == "__main__":
    unittest.main()
