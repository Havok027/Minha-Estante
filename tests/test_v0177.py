import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import estimate  # noqa: E402
import stats  # noqa: E402

NOW = int(time.time())


class DashboardScopeTest(unittest.TestCase):
    def games(self):
        return [
            {"id": 1, "status": "playing", "is_live": 1},
            {"id": 2, "status": "dropped", "is_live": 1},
            {"id": 3, "status": "finished", "finished_at": 1000},
            {"id": 4, "status": "platinum", "finished_at": 1000},
            {"id": 5, "status": "queue"},
            {"id": 6, "status": None, "is_live": 1},
        ]

    def test_shelf_and_live_exclude_dropped_and_no_state(self):
        d = stats.dashboard(self.games(), "month", {}, NOW)
        self.assertEqual(d["shelf"], 4)
        self.assertEqual(d["live"], 1)
        self.assertEqual(d["mapped"], 6)

    def test_all_time_totals_ignore_period(self):
        d = stats.dashboard(self.games(), "month", {}, NOW)
        self.assertEqual((d["finished"], d["platinum"]), (0, 0))
        self.assertEqual((d["finished_all"], d["platinum_all"]), (2, 1))


class PendingVsAutoTest(unittest.TestCase):
    def test_unopened_old_game_is_auto_and_not_pending(self):
        old = NOW - 400 * 86400
        games = [
            {"id": 1, "appid": 1, "name": "A", "status": None, "playtime_min": 0, "last_played": 0,
             "purchased_at": old, "added_at": old},
            {"id": 2, "appid": 2, "name": "B", "status": None, "playtime_min": 600, "last_played": NOW - 86400,
             "added_at": old},
        ]
        out = estimate.candidates(games, 60, now=NOW)
        by = {c["id"]: c for c in out}
        self.assertTrue(by[1]["auto"])
        self.assertFalse(by[2]["auto"])
        self.assertEqual(len([c for c in out if not c["auto"]]), 1)


class RestoreDismissedTest(unittest.TestCase):
    def test_restore_brings_ignored_games_back(self):
        d = tempfile.mkdtemp()
        path = os.path.join(d, "t.db")
        db.init_db(path)
        conn = db.connect(path)
        g = db.add_manual(conn, "Jogo", "steam")
        db.dismiss_candidate(conn, g["id"])
        self.assertTrue(db.get_game(conn, g["id"])["hltb_dismissed"])
        self.assertEqual(db.restore_dismissed(conn), 1)
        self.assertFalse(db.get_game(conn, g["id"])["hltb_dismissed"])
        self.assertEqual(db.restore_dismissed(conn), 0)
        conn.close()


if __name__ == "__main__":
    unittest.main()
