import os
import sqlite3
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import db  # noqa: E402


class V040Test(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "estante.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        self.now = int(time.time())

    def tearDown(self):
        self.conn.close()
        self.dir.cleanup()

    def items(self):
        return [
            {"appid": 1, "name": "Recente", "playtime_min": 60, "last_played": self.now - 86400},
            {"appid": 2, "name": "Antigo", "playtime_min": 60, "last_played": self.now - 30 * 86400},
            {"appid": 3, "name": "Fila", "playtime_min": 60, "last_played": self.now - 2 * 86400},
        ]

    def test_recent_goes_to_playing_once(self):
        gid3 = None
        db.sync_steam(self.conn, self.items()[:2])
        r = db.sync_steam(self.conn, self.items())
        self.assertEqual(r["playing"], 1)  # só o "Fila" é novo e recente
        by = {g["appid"]: g for g in db.list_games(self.conn)}
        self.assertEqual(by[1]["status"], "playing")
        self.assertIsNone(by[2]["status"])
        self.assertEqual(by[3]["status"], "playing")
        db.set_status(self.conn, by[1]["id"], None)  # escolha do usuário vale
        self.assertEqual(db.sync_steam(self.conn, self.items())["playing"], 0)
        self.assertIsNone(db.get_game(self.conn, by[1]["id"])["status"])
        self.assertIsNone(gid3)

    def test_recent_does_not_touch_dropped(self):
        db.sync_steam(self.conn, [self.items()[2]])
        gid = db.list_games(self.conn)[0]["id"]
        db.set_status(self.conn, gid, "dropped")
        self.conn.execute("UPDATE games SET auto_playing=0 WHERE id=?", (gid,))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])

    def test_set_platform(self):
        db.sync_steam(self.conn, self.items()[:1])
        gid = db.list_games(self.conn)[0]["id"]
        self.assertEqual(db.set_platform(self.conn, gid, "emulator")["platform"], "emulator")
        with self.assertRaises(ValueError):
            db.set_platform(self.conn, gid, "atari")

    def test_reorder_keeps_other_slots(self):
        db.sync_steam(self.conn, self.items())
        ids = [g["id"] for g in db.list_games(self.conn)]  # ordem 1,2,3
        db.reorder(self.conn, [ids[2], ids[0]])  # só dois jogos trocam de lugar
        order = [g["id"] for g in db.list_games(self.conn)]
        self.assertEqual(order, [ids[2], ids[1], ids[0]])

    def test_reset_all_keeps_settings(self):
        db.sync_steam(self.conn, self.items())
        db.set_setting(self.conn, "goal_month", "4")
        gid = db.list_games(self.conn)[0]["id"]
        db.save_ach(self.conn, [{"appid": 1, "total": 5, "unlocked": 5}])
        self.assertEqual(db.reset_all(self.conn), 3)
        self.assertEqual(db.list_games(self.conn), [])
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM ach").fetchone()[0], 0)
        self.assertEqual(db.get_settings(self.conn)["goal_month"], "4")
        self.assertEqual(db.sync_steam(self.conn, self.items())["added"], 3)
        self.assertIsNotNone(gid)

    def test_ach_pending_exclude_lets_others_through(self):
        db.sync_steam(self.conn, self.items())
        first = db.ach_pending(self.conn, limit=1)
        rest = db.ach_pending(self.conn, limit=5, exclude=[first[0]["id"]])
        self.assertEqual(len(rest), 2)
        self.assertNotIn(first[0]["id"], [r["id"] for r in rest])

    def test_migration_adds_column_to_old_db(self):
        old = os.path.join(self.dir.name, "old.db")
        c = sqlite3.connect(old)
        c.execute(
            "CREATE TABLE games (id INTEGER PRIMARY KEY AUTOINCREMENT, appid INTEGER UNIQUE,"
            " name TEXT NOT NULL, platform TEXT NOT NULL DEFAULT 'steam', status TEXT,"
            " playtime_min INTEGER NOT NULL DEFAULT 0, last_played INTEGER NOT NULL DEFAULT 0,"
            " finished_at INTEGER, sort_order INTEGER NOT NULL DEFAULT 0, added_at INTEGER NOT NULL)"
        )
        c.commit()
        c.close()
        db.init_db(old)
        conn = db.connect(old)
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(games)")}
        conn.close()
        self.assertIn("auto_playing", cols)


if __name__ == "__main__":
    unittest.main()
