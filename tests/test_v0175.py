import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402


def read(name):
    with open(os.path.join(ROOT, "src", name), encoding="utf-8") as f:
        return f.read()


class TakeOffShelfTest(unittest.TestCase):
    def setUp(self):
        path = os.path.join(tempfile.mkdtemp(), "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.gid = db.add_manual(self.conn, "A", "steam", "finished")["id"]
        self.conn.execute("UPDATE games SET appid=7 WHERE id=?", (self.gid,))
        self.conn.commit()

    def test_manual_status_goes_to_library_only(self):
        db.set_status(self.conn, self.gid, None)  # o que takeOffShelf faz no app
        g = db.dismiss_candidate(self.conn, self.gid)
        self.assertIsNone(g["status"])
        self.assertIsNone(g["finished_at"])
        self.assertEqual(g["hltb_dismissed"], 1)

    def test_ui_wiring_and_texts(self):
        win, store, i18n = read("GameWindow.tsx"), read("store.ts"), read("i18n.tsx")
        self.assertIn("takeOffShelf(game.id)", win)
        self.assertIn("game.appid !== null && game.status !== null", win)
        self.assertIn("changeStatus(id, null)", store)
        self.assertEqual(i18n.count("off_shelf:"), 3)


if __name__ == "__main__":
    unittest.main()
