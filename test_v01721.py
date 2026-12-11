import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402


class TabOrderTest(unittest.TestCase):
    def test_normalize(self):
        d = list(db.TAB_IDS)
        self.assertEqual(db.normalize_tab_order(None), d)
        self.assertEqual(db.normalize_tab_order("lixo{"), d)
        self.assertEqual(db.normalize_tab_order([]), d)
        self.assertEqual(db.normalize_tab_order(["library", "overview"]), ["library", "overview", "decide", "all", "dream"])
        self.assertEqual(db.normalize_tab_order(["all", "all", "x", 3, "decide"]), ["all", "decide", "overview", "library", "dream"])
        self.assertEqual(db.normalize_tab_order(json.dumps(["library", "all", "decide", "overview"])), ["library", "all", "decide", "overview", "dream"])

    def test_persistencia(self):
        self.assertIn("tab_order", db.ALLOWED_SETTINGS)
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "t.db")
            db.init_db(path)
            conn = db.connect(path)
            self.assertEqual(db.set_tab_order(conn, ["library", "bad", "overview"]), ["library", "overview", "decide", "all", "dream"])
            self.assertEqual(json.loads(db.get_settings(conn)["tab_order"]), ["library", "overview", "decide", "all", "dream"])
            db.set_setting(conn, "tab_order", "corrompido")  # valor inválido cai no padrão
            self.assertEqual(json.loads(db.get_settings(conn)["tab_order"]), list(db.TAB_IDS))
            conn.execute("UPDATE settings SET value='x' WHERE key='tab_order'")
            self.assertEqual(json.loads(db.get_settings(conn)["tab_order"]), list(db.TAB_IDS))
            conn.close()

    def test_main_async(self):
        src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "main.py"), encoding="utf8").read()
        self.assertIn("async def set_tab_order", src)


if __name__ == "__main__":
    unittest.main()
