import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import estimate  # noqa: E402

DAY = 86400


class AutoDropTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.now = int(time.time())
        # a atualização "aconteceu" há 400 dias: as contagens dependem só de last_played e status_at
        self.conn.execute("UPDATE settings SET value = ? WHERE key = 'auto_drop_since'", (str(self.now - 400 * DAY),))
        self.conn.commit()

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def add(self, appid, status, last_ago, status_ago=None, manual=False):
        status_at = self.now - (status_ago if status_ago is not None else 400) * DAY
        self.conn.execute(
            "INSERT INTO games(appid, name, platform, status, status_at, playtime_min, last_played, added_at)"
            " VALUES(?, ?, 'steam', ?, ?, 600, ?, ?)",
            (None if manual else appid, f"G{appid}", status, status_at, self.now - last_ago * DAY, self.now - 500 * DAY),
        )
        gid = self.conn.execute("SELECT id FROM games WHERE name = ?", (f"G{appid}",)).fetchone()["id"]
        if not manual:
            self.conn.execute("INSERT INTO tags(appid, names, live, checked_at) VALUES(?, '[]', 0, ?)", (appid, self.now))
        self.conn.commit()
        return gid

    def st(self, gid):
        return db.get_game(self.conn, gid)

    def test_params(self):
        p = estimate.rule_params({})
        self.assertEqual((p["auto_drop_play_days"], p["auto_drop_queue_days"]), (30, 60))
        self.assertEqual(estimate.rule_params({"rule_auto_drop_play_days": "1"})["auto_drop_play_days"], 10)
        self.assertIn("rule_auto_drop_play_days", db.ALLOWED_SETTINGS)
        self.assertIn("rule_auto_drop_queue_days", db.ALLOWED_SETTINGS)

    def test_playing_and_queue_thresholds(self):
        a = self.add(1, "playing", last_ago=31)
        b = self.add(2, "playing", last_ago=29)
        c = self.add(3, "queue", last_ago=500, status_ago=61)
        d = self.add(4, "queue", last_ago=500, status_ago=59)
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(a)["status"], "dropped")
        self.assertEqual(self.st(a)["auto_status"], 1)
        self.assertEqual(self.st(b)["status"], "playing")
        self.assertEqual(self.st(c)["status"], "dropped")
        self.assertEqual(self.st(d)["status"], "queue")

    def test_count_starts_at_state_choice(self):
        g = self.add(5, "playing", last_ago=200, status_ago=3)  # marcou Jogando há 3 dias
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(g)["status"], "playing")

    def test_count_starts_at_update(self):
        self.conn.execute("UPDATE settings SET value = ? WHERE key = 'auto_drop_since'", (str(self.now - 5 * DAY),))
        g = self.add(6, "playing", last_ago=300)
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(g)["status"], "playing")

    def test_exclusions(self):
        ign = self.add(7, "playing", last_ago=100)
        db.dismiss_candidate(self.conn, ign)  # ignorar tira o estado automático; força manual:
        self.conn.execute("UPDATE games SET status='playing', auto_status=0 WHERE id=?", (ign,))
        fin = self.add(8, "finished", last_ago=100)
        live = self.add(9, "live", last_ago=35)  # abaixo dos 40 dias da regra de Live service parado
        man = self.add(10, "playing", last_ago=100, manual=True)
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(ign)["status"], "playing")
        self.assertEqual(self.st(fin)["status"], "finished")
        self.assertEqual(self.st(live)["status"], "live")
        self.assertEqual(self.st(man)["status"], "playing")

    def test_custom_days_and_switches(self):
        g = self.add(11, "playing", last_ago=15)
        db.set_setting(self.conn, "rule_auto_drop_play_days", "10")
        db.set_setting(self.conn, "auto_off", "drop_play")
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(g)["status"], "playing")
        db.set_setting(self.conn, "auto_off", "")
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(g)["status"], "dropped")

    def test_returns_to_playing_with_2h_after_drop(self):
        g = self.add(12, "playing", last_ago=40)
        db.apply_recent_playing(self.conn, self.now)
        self.assertEqual(self.st(g)["status"], "dropped")
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(?, ?, 130)", (g, self.now + 60))
        self.conn.execute("UPDATE games SET last_played = ? WHERE id = ?", (self.now + 60, g))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, self.now + 120), [g])
        self.assertEqual(self.st(g)["status"], "playing")

    def test_split_migration(self):
        self.conn.execute("DELETE FROM settings WHERE key = 'auto_split_migrated'")
        self.conn.execute("INSERT INTO settings(key, value) VALUES('auto_off', 'playing') ON CONFLICT(key) DO UPDATE SET value='playing'")
        self.conn.commit()
        db._migrate(self.conn)
        off = self.conn.execute("SELECT value FROM settings WHERE key='auto_off'").fetchone()["value"].split(",")
        self.assertIn("newopen", off)


if __name__ == "__main__":
    unittest.main()
