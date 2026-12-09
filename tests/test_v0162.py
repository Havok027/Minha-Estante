import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
import avatar  # noqa: E402
import db  # noqa: E402


class ResetKeepsHoursTest(unittest.TestCase):
    def test_history_follows_the_game(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "t.db")
            db.init_db(path)
            conn = db.connect(path)
            item = {"appid": 10, "name": "A", "playtime_min": 60, "last_played": 1}
            db.sync_steam(conn, [item])
            db.sync_steam(conn, [{**item, "playtime_min": 120}])
            db.reset_all(conn)
            db.sync_steam(conn, [{**item, "playtime_min": 120}])
            rows = db.hours_rows(conn)
            self.assertEqual([r["game_id"] for r in rows], [db.list_games(conn)[0]["id"]])
            self.assertEqual(rows[0]["minutes"], 60)
            conn.close()

    def test_orphans_are_grouped(self):
        rows = [{"day": "2026-12-01", "game_id": i, "minutes": 30} for i in (7, 8)]
        now = 1796800000
        d = analytics.hours_detail(rows, "month", now, 0, set())
        self.assertEqual(d["points"][0]["games"], [{"id": 0, "min": 60}])


class AvatarTest(unittest.TestCase):
    def test_reads_local_cache(self):
        with tempfile.TemporaryDirectory() as home:
            cfg = os.path.join(home, ".local/share/Steam/config")
            os.makedirs(os.path.join(cfg, "avatarcache"))
            sid = "76561198000000000"
            with open(os.path.join(cfg, "loginusers.vdf"), "w") as f:
                f.write('"users"{"%s"{"MostRecent" "1"}}' % sid)
            with open(os.path.join(cfg, "avatarcache", sid + ".png"), "wb") as f:
                f.write(b"\x89PNG....")
            self.assertTrue(avatar.local(home).startswith("data:image/png"))


if __name__ == "__main__":
    unittest.main()
