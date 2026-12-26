import asyncio
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402
from test_main import main  # noqa: E402  (decky falso)


class WishlistAndRefundTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def ids(self):
        return sorted(i["appid"] for i in dream.list_items(self.conn))

    def test_wishlist_mirror_keeps_manual_games(self):
        dream.add(self.conn, 1, "À mão")
        dream.import_wishlist(self.conn, [2, 3], {})
        self.assertEqual(dream.sync_wishlist(self.conn, []), 0)  # lista vazia não remove
        self.assertEqual(dream.sync_wishlist(self.conn, [2]), 1)
        self.assertEqual(self.ids(), [1, 2])

    def test_legacy_rows_follow_the_wishlist(self):
        for a, target in ((1, None), (2, 10.0)):
            self.conn.execute("INSERT INTO dream(appid, name, added_at, alert_price) VALUES(?, 'x', 0, ?)", (a, target))
        dream.add(self.conn, 3, "À mão")
        self.assertEqual(dream.sync_wishlist(self.conn, [9]), 1)
        self.assertEqual(self.ids(), [2, 3])

    def test_import_reports_removed(self):
        dream.import_wishlist(self.conn, [2, 3], {2: "A", 3: "B"})
        plugin = main.Plugin()

        async def run_db(fn, *a):
            return fn(self.conn, *a)

        async def cfg():
            return "", "br"

        plugin._run, plugin._dream_cfg = run_db, cfg
        old = dream.valid_steamid, dream.fetch_wishlist
        dream.valid_steamid, dream.fetch_wishlist = (lambda s: s), (lambda s: [2])
        try:
            res = asyncio.run(plugin.dream_import("76561190000000000"))
        finally:
            dream.valid_steamid, dream.fetch_wishlist = old
        self.assertEqual((res["removed"], res["error"]), (1, None))

    def test_refunded_game_leaves_after_two_reads(self):
        items = [{"appid": a, "name": str(a), "playtime_min": 0} for a in (1, 2)]
        db.sync_steam(self.conn, items)
        self.assertEqual(db.sync_steam(self.conn, items[:1])["removed"], 0)
        self.assertEqual(db.sync_steam(self.conn, items[:1])["removed"], 1)


if __name__ == "__main__":
    unittest.main()
