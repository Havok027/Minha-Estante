import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import stats  # noqa: E402


class RatioTest(unittest.TestCase):
    NOW = time.mktime((2026, 12, 7, 12, 0, 0, 0, 0, -1))

    def ts(self, y, m, d):
        return int(time.mktime((y, m, d, 12, 0, 0, 0, 0, -1)))

    def games(self):
        return [
            {"id": 1, "status": "finished", "finished_at": self.ts(2026, 12, 2), "last_played": 0},
            {"id": 2, "status": "platinum", "finished_at": self.ts(2026, 3, 2), "last_played": 0},
            {"id": 3, "status": "finished", "finished_at": None, "last_played": 0},
            {"id": 4, "status": "playing", "finished_at": None, "last_played": self.ts(2026, 12, 5)},
            {"id": 5, "status": "playing", "finished_at": None, "last_played": self.ts(2026, 1, 5)},
            {"id": 6, "status": "dropped", "dropped_at": self.ts(2026, 12, 1), "last_played": 0},
            {"id": 7, "status": "dropped", "dropped_at": None, "last_played": 0},
            {"id": 8, "status": "queue", "last_played": self.ts(2026, 12, 5)},
        ]

    def test_month(self):
        r = stats.ratio(self.games(), "month", self.NOW)
        self.assertEqual(r, {"finished": 1, "platinum": 0, "playing": 1, "live": 0, "dropped": 1})

    def test_year(self):
        r = stats.ratio(self.games(), "year", self.NOW)
        self.assertEqual(r, {"finished": 2, "platinum": 1, "playing": 2, "live": 0, "dropped": 1})

    def test_all_counts_undated(self):
        r = stats.ratio(self.games(), "all", self.NOW)
        self.assertEqual(r, {"finished": 3, "platinum": 1, "playing": 2, "live": 0, "dropped": 2})

    def test_dashboard_has_ratio(self):
        d = stats.dashboard(self.games(), "all", {}, now=self.NOW)
        self.assertEqual(d["ratio"]["finished"], d["finished"])


if __name__ == "__main__":
    unittest.main()
