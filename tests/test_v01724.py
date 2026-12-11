import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import estimate  # noqa: E402

DAY = 86400


class IgnoredRuleTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.now = int(time.time())
        self.conn.execute("INSERT INTO games(appid, name, platform, playtime_min, last_played, added_at) VALUES(10, 'A', 'steam', 600, ?, ?)", (self.now, self.now - 200 * DAY))
        self.gid = self.conn.execute("SELECT id FROM games WHERE appid=10").fetchone()["id"]
        self.conn.execute("INSERT INTO tags(appid, names, live, checked_at) VALUES(10, '[]', 0, ?)", (self.now,))
        self.conn.commit()

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def play(self, minutes, ts=None):
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(?, ?, ?)", (self.gid, ts or self.now, minutes))
        self.conn.commit()

    def dismiss(self, ago=3600):
        db.dismiss_candidate(self.conn, self.gid)
        self.conn.execute("UPDATE hltb SET dismissed_at = ? WHERE game_id = ?", (self.now - ago, self.gid))
        self.conn.commit()

    def status(self):
        return db.get_game(self.conn, self.gid)

    def test_default_param(self):
        self.assertEqual(estimate.rule_params({})["ignored_h"], 2)
        self.assertEqual(estimate.rule_params({"rule_ignored_h": "99"})["ignored_h"], 24)
        self.assertIn("rule_ignored_h", db.ALLOWED_SETTINGS)

    def test_ignored_leaves_with_2h_after_ignoring(self):
        self.dismiss(ago=3 * 3600)
        self.play(130)  # depois de ignorar
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [self.gid])
        g = self.status()
        self.assertEqual(g["status"], "playing")
        self.assertFalse(g["hltb_dismissed"])
        self.assertEqual(g["auto_status"], 1)

    def test_hours_before_ignoring_do_not_count(self):
        self.play(300, ts=self.now - 2 * DAY)
        self.dismiss(ago=3600)
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])
        self.assertTrue(self.status()["hltb_dismissed"])

    def test_below_minimum_stays_ignored(self):
        self.dismiss()
        self.play(90)
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])
        self.assertTrue(self.status()["hltb_dismissed"])

    def test_custom_hours_and_off_switch(self):
        self.dismiss()
        self.play(130)
        db.set_setting(self.conn, "rule_ignored_h", "4")
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])
        db.set_setting(self.conn, "rule_ignored_h", "2")
        db.set_setting(self.conn, "auto_off", "ignored")
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [])
        self.assertTrue(self.status()["hltb_dismissed"])
        db.set_setting(self.conn, "auto_off", "")
        self.assertEqual(db.apply_recent_playing(self.conn, self.now), [self.gid])

    def test_migration_existing_ignored_starts_now(self):
        self.conn.execute("ALTER TABLE hltb RENAME TO hltb_old")
        self.conn.execute("CREATE TABLE hltb (game_id INTEGER PRIMARY KEY, hltb_id INTEGER, name TEXT, main_min INTEGER NOT NULL DEFAULT 0, extra_min INTEGER NOT NULL DEFAULT 0, full_min INTEGER NOT NULL DEFAULT 0, score REAL NOT NULL DEFAULT 0, source TEXT NOT NULL DEFAULT 'auto', dismissed INTEGER NOT NULL DEFAULT 0, checked_at INTEGER NOT NULL DEFAULT 0)")
        self.conn.execute("INSERT INTO hltb(game_id, source, dismissed) VALUES(?, 'none', 1)", (self.gid,))
        self.conn.commit()
        db._migrate(self.conn)
        row = self.conn.execute("SELECT dismissed_at FROM hltb WHERE game_id=?", (self.gid,)).fetchone()
        self.assertGreaterEqual(row["dismissed_at"], self.now - 5)


if __name__ == "__main__":
    unittest.main()
