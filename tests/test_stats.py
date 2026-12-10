import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import stats  # noqa: E402


def ts(y, m, d=15):
    return int(time.mktime((y, m, d, 12, 0, 0, 0, 0, -1)))


NOW = ts(2026, 12, 5)


def g(i, status, fin=None, played=60, last=0):
    return {"id": i, "status": status, "finished_at": fin, "playtime_min": played, "last_played": last}


class StatsTest(unittest.TestCase):
    def test_streak(self):
        self.assertEqual(stats.streak_months([], NOW), 0)
        self.assertEqual(stats.streak_months([ts(2026, 12)], NOW), 1)
        self.assertEqual(stats.streak_months([ts(2026, 11), ts(2026, 10), ts(2026, 8)], NOW), 2)  # mês atual vazio não quebra
        self.assertEqual(stats.streak_months([ts(2026, 12), ts(2026, 10)], NOW), 1)
        self.assertEqual(stats.streak_months([ts(2025, 12), ts(2026, 1), ts(2026, 2)], ts(2026, 2, 20)), 3)

    def test_period_counts_and_hours(self):
        games = [
            g(1, "finished", ts(2026, 12), 600),
            g(2, "platinum", ts(2026, 12), 1200),
            g(3, "finished", ts(2026, 3), 300),
            g(4, "playing", None, 100, 50),
            g(5, "playing", None, 100, 90),
            g(6, "queue"), g(7, "dropped"), g(8, None, None, 40),
        ]
        m = stats.dashboard(games, "month", {"goal_month": "4"}, NOW)
        self.assertEqual((m["finished"], m["platinum"], m["goal"], m["hours_min"]), (2, 1, 4, 1800))
        self.assertEqual(m["counts"], {"playing": 2, "queue": 1, "dropped": 1, "live": 0})
        self.assertEqual(m["current_id"], 5)
        y = stats.dashboard(games, "year", {"goal_year": "12"}, NOW)
        self.assertEqual((y["finished"], y["goal"], y["hours_min"]), (3, 12, 2100))
        a = stats.dashboard(games, "all", {}, NOW)
        self.assertEqual((a["finished"], a["goal"], a["hours_min"]), (3, 0, 2460))

    def test_mapped_shelf_and_ranking(self):
        games = [
            {"id": 1, "status": "platinum", "ach_total": 10, "ach_unlocked": 10},
            {"id": 2, "status": None, "ach_total": 50, "ach_unlocked": 10},
            {"id": 3, "status": "playing", "ach_total": 20, "ach_unlocked": 10},
            {"id": 4, "status": None, "ach_total": 0, "ach_unlocked": 0},
            {"id": 5, "status": None, "ach_total": 30, "ach_unlocked": 0},
            {"id": 6, "status": None},
        ]
        d = stats.dashboard(games, "all", {}, NOW)
        self.assertEqual((d["mapped"], d["shelf"]), (6, 2))
        r = stats.ranking(games)
        self.assertEqual([x["id"] for x in r], [1, 3, 2])
        self.assertEqual((r[0]["pct"], r[1]["pct"], r[2]["pct"]), (100.0, 50.0, 20.0))

    def test_bad_period_and_goal(self):
        with self.assertRaises(ValueError):
            stats.dashboard([], "week", {}, NOW)
        self.assertEqual(stats.dashboard([], "month", {"goal_month": "abc"}, NOW)["goal"], 0)


if __name__ == "__main__":
    unittest.main()
