import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402


class DecideWindowTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        path = os.path.join(self.tmp, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.a = db.add_manual(self.conn, "A", "steam")["id"]
        self.conn.execute("UPDATE games SET appid=1001 WHERE id=?", (self.a,))
        self.conn.commit()

    def test_ignore_goes_only_to_library(self):
        db.set_status(self.conn, self.a, "playing")
        self.conn.execute("UPDATE games SET auto_status=1 WHERE id=?", (self.a,))
        self.conn.commit()
        g = db.dismiss_candidate(self.conn, self.a)
        self.assertIsNone(g["status"])
        self.assertEqual(g["hltb_dismissed"], 1)

    def test_ignore_keeps_manual_status(self):
        db.set_status(self.conn, self.a, "finished")
        self.assertEqual(db.dismiss_candidate(self.conn, self.a)["status"], "finished")

    def test_ignored_not_moved_back_by_recent_play(self):
        db.dismiss_candidate(self.conn, self.a)
        now = int(time.time())
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(?,?,?)", (self.a, now, 300))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, now), [])
        self.assertIsNone(db.get_game(self.conn, self.a)["status"])

    def test_live_switch_follows_tags_until_changed(self):
        db.save_tags(self.conn, 1001, ["MMO"], True)
        self.assertEqual(db.get_game(self.conn, self.a)["is_live"], 1)  # mapeado pelas tags
        self.assertEqual(db.set_live(self.conn, self.a, False)["is_live"], 0)  # chave desligada
        g = db.set_live(self.conn, self.a, True)
        self.assertEqual(g["is_live"], 1)
        self.assertIsNone(g["live_flag"])  # voltou ao automático

    def test_live_manual_on_without_tag(self):
        g = db.set_live(self.conn, self.a, True)
        self.assertEqual((g["is_live"], g["live_flag"]), (1, 1))
        self.assertEqual(db.set_live(self.conn, self.a, False)["is_live"], 0)


class DecideSourceTest(unittest.TestCase):
    def test_component_logic(self):
        src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "ConfirmList.tsx"), encoding="utf-8").read()
        self.assertIn("liveNext", src)
        self.assertIn("every((x) => !!x.g.is_live)", src)
        self.assertNotIn("many ? true", src)


if __name__ == "__main__":
    unittest.main()
