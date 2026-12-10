import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import stats  # noqa: E402


class AutoPlayingTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.path = os.path.join(self.dir, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        self.now = int(time.time())
        self.conn.executemany(
            "INSERT OR IGNORE INTO tags(appid, names, live, checked_at) VALUES(?, '[]', 0, 0)", [(i,) for i in range(1, 11)]
        )  # tags já lidas: o filtro automático espera por elas
        self.conn.commit()

    def tearDown(self):
        self.conn.close()

    def item(self, minutes, last=None):
        return [{"appid": 7, "name": "Jogo", "playtime_min": minutes, "last_played": last or self.now}]

    def game(self):
        return db.list_games(self.conn)[0]

    def test_unregistered_game_goes_to_playing_after_2h(self):
        db.sync_steam(self.conn, self.item(100))
        db.sync_steam(self.conn, self.item(190))  # +90 min
        self.assertIsNone(self.game()["status"])
        r = db.sync_steam(self.conn, self.item(230))  # +40 min = 130 min
        self.assertEqual(r["playing"], 1)
        self.assertEqual(self.game()["status"], "playing")

    def test_queue_and_dropped_also_switch(self):
        for st in ("queue", "dropped"):
            self.conn.execute("DELETE FROM games")
            self.conn.execute("DELETE FROM play_log")
            self.conn.commit()
            db.sync_steam(self.conn, self.item(100))
            db.set_status(self.conn, self.game()["id"], st)
            time.sleep(1.1)
            db.sync_steam(self.conn, self.item(230))
            self.assertEqual(self.game()["status"], "playing", st)

    def test_finished_and_platinum_never_change(self):
        for st in ("finished", "platinum"):
            self.conn.execute("DELETE FROM games")
            self.conn.commit()
            db.sync_steam(self.conn, self.item(100))
            db.set_status(self.conn, self.game()["id"], st)
            time.sleep(1.1)
            db.sync_steam(self.conn, self.item(400))
            self.assertEqual(self.game()["status"], st)

    def test_less_than_2h_does_not_switch(self):
        db.sync_steam(self.conn, self.item(100))
        db.sync_steam(self.conn, self.item(210))  # +110 min
        self.assertIsNone(self.game()["status"])

    def test_old_play_is_ignored(self):
        db.sync_steam(self.conn, self.item(100))
        db.sync_steam(self.conn, self.item(300))
        self.conn.execute("UPDATE games SET status=NULL")
        self.conn.execute("UPDATE play_log SET ts = ts - ?", (8 * 86400,))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])

    def test_manual_choice_is_not_undone(self):
        db.sync_steam(self.conn, self.item(100))
        db.sync_steam(self.conn, self.item(300))  # 200 min -> jogando
        self.assertEqual(self.game()["status"], "playing")
        time.sleep(1.1)
        db.set_status(self.conn, self.game()["id"], "dropped")
        r = db.sync_steam(self.conn, self.item(300))
        self.assertEqual(r["playing"], 0)
        self.assertEqual(self.game()["status"], "dropped")


class OffsetTest(unittest.TestCase):
    NOW = time.mktime((2026, 12, 7, 12, 0, 0, 0, 0, -1))

    def ts(self, y, m, d):
        return int(time.mktime((y, m, d, 12, 0, 0, 0, 0, -1)))

    def test_previous_month_and_year(self):
        games = [
            {"id": 1, "status": "finished", "finished_at": self.ts(2026, 12, 2)},
            {"id": 2, "status": "finished", "finished_at": self.ts(2026, 11, 20)},
            {"id": 3, "status": "dropped", "dropped_at": self.ts(2025, 5, 1)},
        ]
        rows = [{"day": "2026-11-20", "game_id": 2, "minutes": 90}]
        d = stats.dashboard(games, "month", {}, now=self.NOW, hours_log=rows, offset=-1)
        self.assertEqual(d["finished"], 1)
        self.assertEqual(d["ref"], {"year": 2026, "month": 11})
        self.assertEqual(len(d["series"]["points"]), 30)
        self.assertEqual(d["series"]["total"], 90)
        self.assertFalse(any(p["cur"] for p in d["series"]["points"]))
        d = stats.dashboard(games, "year", {}, now=self.NOW, offset=-1)
        self.assertEqual(d["ref"]["year"], 2025)
        self.assertEqual(d["ratio"]["dropped"], 1)
        self.assertEqual(d["finished"], 0)

    def test_offset_never_goes_to_future(self):
        d = stats.dashboard([], "month", {}, now=self.NOW, offset=3)
        self.assertEqual(d["ref"], {"year": 2026, "month": 12})


if __name__ == "__main__":
    unittest.main()
