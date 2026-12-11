import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402


def items_payload(ids, hashed=True):
    out = []
    for a in ids:
        fmt = f"steam/apps/{a}/abc123/${{FILENAME}}?t=1" if hashed else f"steam/apps/{a}/${{FILENAME}}?t=1"
        out.append({"appid": a, "name": f"G{a}", "assets": {"asset_url_format": fmt, "library_capsule": "library_600x900.jpg", "header": "header.jpg"}})
    return {"response": {"store_items": out}}


class CoverTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def factory(self):
        return db.connect(self.path)

    def test_columns_exist_and_are_idempotent(self):
        dream.ensure(self.conn)
        dream.ensure(self.conn)
        cols = {r[1] for r in self.conn.execute("PRAGMA table_info(dream)")}
        self.assertTrue({"cover", "header"} <= cols)

    def test_fetch_assets_builds_hashed_urls(self):
        out = dream.fetch_assets([10, 20], "br", lambda url, h=None: items_payload([10, 20]))
        self.assertEqual(out[10]["cover"], "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/10/abc123/library_600x900.jpg?t=1")
        self.assertTrue(out[20]["header"].endswith("/20/abc123/header.jpg?t=1"))

    def test_network_failure_leaves_covers_for_next_time(self):
        def boom(url, h=None):
            raise dream.DreamError("network")

        self.assertEqual(dream.fetch_assets([10], "br", boom), {})

    def test_refresh_assets_saves_and_marks_missing(self):
        dream.add(self.conn, 10, "A")
        dream.add(self.conn, 30, "C")
        net = lambda url, h=None: items_payload([10])  # noqa: E731
        self.assertEqual(dream.refresh_assets(self.factory, "br", net, True), 2)
        it = dream.get_item(self.conn, 10)
        self.assertIn("/10/abc123/", it["cover"])
        self.assertEqual(dream.get_item(self.conn, 30)["cover"], "")  # a Steam respondeu sem capa: não repete
        self.assertEqual(dream.refresh_assets(self.factory, "br", net, True), 0)

    def test_failed_attempt_is_not_repeated_right_away(self):
        dream.add(self.conn, 10, "A")
        calls = []

        def boom(url, h=None):
            calls.append(url)
            raise dream.DreamError("network")

        dream._assets_try = 0.0
        dream.refresh_assets(self.factory, "br", boom)
        dream.refresh_assets(self.factory, "br", boom)
        self.assertEqual(len(calls), 1)
        self.assertIsNone(dream.get_item(self.conn, 10)["cover"])


if __name__ == "__main__":
    unittest.main()
