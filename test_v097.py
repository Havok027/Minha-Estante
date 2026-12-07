import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import stats  # noqa: E402


def open_db():
    d = tempfile.mkdtemp()
    path = os.path.join(d, "t.db")
    db.init_db(path)
    return db.connect(path)


class HoursLogTest(unittest.TestCase):
    def test_sync_logs_only_the_increase(self):
        conn = open_db()
        db.sync_steam(conn, [{"appid": 1, "name": "A", "playtime_min": 100, "last_played": 10}])
        self.assertEqual(db.hours_rows(conn), [])  # primeira leitura é só a base
        db.sync_steam(conn, [{"appid": 1, "name": "A", "playtime_min": 160, "last_played": 20}])
        db.sync_steam(conn, [{"appid": 1, "name": "A", "playtime_min": 190, "last_played": 30}])
        rows = db.hours_rows(conn)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["minutes"], 90)
        db.sync_steam(conn, [{"appid": 1, "name": "A", "playtime_min": 190, "last_played": 30}])
        self.assertEqual(db.hours_rows(conn)[0]["minutes"], 90)  # sem mudança, nada novo

    def test_dropped_at(self):
        conn = open_db()
        db.sync_steam(conn, [{"appid": 1, "name": "A", "playtime_min": 10, "last_played": 1}])
        gid = db.list_games(conn)[0]["id"]
        g = db.set_status(conn, gid, "dropped")
        self.assertTrue(g["dropped_at"])
        g = db.set_status(conn, gid, "playing")
        self.assertIsNone(g["dropped_at"])


class SeriesTest(unittest.TestCase):
    NOW = time.mktime((2026, 12, 7, 12, 0, 0, 0, 0, -1))

    def rows(self):
        return [
            {"day": "2026-12-07", "game_id": 1, "minutes": 60},
            {"day": "2026-12-02", "game_id": 2, "minutes": 30},
            {"day": "2026-11-20", "game_id": 1, "minutes": 120},
            {"day": "2025-12-01", "game_id": 3, "minutes": 500},
        ]

    def test_month(self):
        s = stats.hours_series(self.rows(), "month", self.NOW)
        self.assertEqual(s["unit"], "day")
        self.assertEqual(len(s["points"]), 31)
        self.assertEqual(s["total"], 90)
        self.assertEqual([p["k"] for p in s["points"] if p["cur"]], ["2026-12-07"])
        self.assertEqual(s["top"][0], {"id": 1, "min": 60})

    def test_year_and_all(self):
        y = stats.hours_series(self.rows(), "year", self.NOW)
        self.assertEqual(len(y["points"]), 12)
        self.assertEqual(y["total"], 210)
        a = stats.hours_series(self.rows(), "all", self.NOW)
        self.assertEqual(len(a["points"]), 12)
        self.assertEqual(a["points"][-1]["k"], "2026-12")
        self.assertEqual(a["total"], 210)
        self.assertEqual(a["top"][0], {"id": 3, "min": 500})

    def test_dashboard_has_series(self):
        d = stats.dashboard([], "month", {}, now=self.NOW, hours_log=self.rows())
        self.assertEqual(d["played_min"], 90)
        self.assertEqual(d["series"]["unit"], "day")
        d2 = stats.dashboard([], "month", {}, now=self.NOW)
        self.assertEqual(d2["played_min"], 0)


if __name__ == "__main__":
    unittest.main()
