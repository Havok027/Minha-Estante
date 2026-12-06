import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402


class DbTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "estante.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)

    def tearDown(self):
        self.conn.close()
        self.dir.cleanup()

    def items(self, minutes=100):
        return [
            {"appid": 10, "name": "Alpha", "playtime_min": minutes, "last_played": 1000},
            {"appid": 20, "name": "Beta", "playtime_min": 0, "last_played": 0},
        ]

    def test_sync_adds_then_is_incremental(self):
        self.assertEqual(db.sync_steam(self.conn, self.items())["added"], 2)
        r = db.sync_steam(self.conn, self.items())
        self.assertEqual((r["added"], r["updated"], r["total"]), (0, 0, 2))

    def test_sync_updates_playtime_and_keeps_status(self):
        db.sync_steam(self.conn, self.items())
        gid = db.list_games(self.conn)[0]["id"]
        db.set_status(self.conn, gid, "queue")
        r = db.sync_steam(self.conn, self.items(minutes=250) + [{"appid": "x"}, {"name": "?"}])
        self.assertEqual((r["added"], r["updated"]), (0, 1))
        g = db.get_game(self.conn, gid)
        self.assertEqual((g["status"], g["playtime_min"]), ("queue", 250))

    def test_finished_uses_last_played_and_clears(self):
        db.sync_steam(self.conn, self.items())
        gid = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        self.assertEqual(db.set_status(self.conn, gid, "finished")["finished_at"], 1000)
        self.assertEqual(db.set_status(self.conn, gid, "platinum")["finished_at"], 1000)
        g = db.set_status(self.conn, gid, None)
        self.assertEqual((g["status"], g["finished_at"]), (None, None))

    def test_invalid_status_and_missing_game(self):
        with self.assertRaises(ValueError):
            db.set_status(self.conn, 1, "foo")
        self.assertIsNone(db.set_status(self.conn, 999, "queue"))

    def test_manual_and_delete_rules(self):
        g = db.add_manual(self.conn, "  Zelda  ", "switch", "playing")
        self.assertEqual((g["name"], g["platform"], g["appid"]), ("Zelda", "switch", None))
        with self.assertRaises(ValueError):
            db.add_manual(self.conn, "", "switch")
        with self.assertRaises(ValueError):
            db.add_manual(self.conn, "X", "atari")
        db.sync_steam(self.conn, self.items())
        steam_id = [x for x in db.list_games(self.conn) if x["appid"] == 10][0]["id"]
        self.assertFalse(db.delete_game(self.conn, steam_id))
        db.save_hltb(self.conn, g["id"], {"id": 1, "name": "Z", "main_min": 60}, "manual")
        self.assertTrue(db.delete_game(self.conn, g["id"]))
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM hltb").fetchone()[0], 0)

    def test_settings_whitelist(self):
        db.set_setting(self.conn, "goal_month", "4")
        db.set_setting(self.conn, "goal_month", "5")
        self.assertEqual(db.get_settings(self.conn), {"goal_month": "5"})
        with self.assertRaises(ValueError):
            db.set_setting(self.conn, "schema_version", "9")

    def test_hltb_link_join_and_dismiss_survives_relink(self):
        db.sync_steam(self.conn, self.items())
        gid = db.list_games(self.conn)[0]["id"]
        db.dismiss_candidate(self.conn, gid)
        db.save_hltb(
            self.conn, gid,
            {"id": 7, "name": "Alpha", "main_min": 600, "extra_min": 900, "full_min": 1500},
            "auto", 0.9,
        )
        g = db.get_game(self.conn, gid)
        self.assertEqual((g["hltb_main_min"], g["hltb_full_min"], g["hltb_dismissed"]), (600, 1500, 1))
        self.assertEqual(g["hltb_source"], "auto")

    def test_targets_only_played_open_and_respect_ttl(self):
        db.sync_steam(self.conn, self.items())
        alpha = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        t = db.hltb_targets(self.conn, now=10_000_000)
        self.assertEqual([x["id"] for x in t], [alpha])  # Beta tem 0 min
        db.save_hltb(self.conn, alpha, {"id": 1, "name": "Alpha", "main_min": 60}, "auto", 1)
        self.assertEqual(db.hltb_targets(self.conn), [])
        far = 2_000_000_000
        self.assertEqual(len(db.hltb_targets(self.conn, now=far)), 1)
        db.set_status(self.conn, alpha, "finished")
        self.assertEqual(db.hltb_targets(self.conn, now=far), [])
        self.assertEqual(len(db.hltb_targets(self.conn, now=far, only_ids=[alpha])), 1)

    def test_manual_link_is_never_refreshed(self):
        db.sync_steam(self.conn, self.items())
        alpha = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        db.save_hltb(self.conn, alpha, {"id": 1, "name": "Alpha", "main_min": 60}, "manual", 1)
        self.assertEqual(db.hltb_targets(self.conn, now=2_000_000_000), [])

    def test_cache_ttl(self):
        db.cache_put(self.conn, "q:a", "[1]")
        self.assertEqual(db.cache_get(self.conn, "q:a"), "[1]")
        self.assertIsNone(db.cache_get(self.conn, "q:a", now=2_000_000_000))
        self.assertIsNone(db.cache_get(self.conn, "q:missing"))

    def test_achievements_pending_and_ttl(self):
        db.sync_steam(self.conn, self.items())
        alpha = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        self.assertEqual([x["appid"] for x in db.ach_pending(self.conn)], [10])  # Beta tem 0 min
        self.assertEqual(db.save_ach(self.conn, [{"appid": 10, "total": 20, "unlocked": 5}, {"appid": 99, "total": 1}]), 1)
        self.assertEqual(db.ach_pending(self.conn), [])
        self.assertEqual(len(db.ach_pending(self.conn, now=2_000_000_000)), 1)
        g = db.get_game(self.conn, alpha)
        self.assertEqual((g["ach_total"], g["ach_unlocked"]), (20, 5))
        db.save_ach(self.conn, [{"appid": 10, "total": 20, "unlocked": 20}])
        self.assertEqual(db.ach_pending(self.conn, now=2_000_000_000), [])  # 100%: nunca mais relê

    def test_auto_platinum_once_and_respects_user(self):
        db.sync_steam(self.conn, self.items())
        alpha = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        db.save_ach(self.conn, [{"appid": 10, "total": 10, "unlocked": 9}])
        self.assertEqual(db.apply_auto_platinum(self.conn), [])
        db.save_ach(self.conn, [{"appid": 10, "total": 10, "unlocked": 10}])
        self.assertEqual(db.apply_auto_platinum(self.conn), [alpha])
        g = db.get_game(self.conn, alpha)
        self.assertEqual((g["status"], g["finished_at"]), ("platinum", 1000))
        db.set_status(self.conn, alpha, None)  # o usuário tira da estante
        self.assertEqual(db.apply_auto_platinum(self.conn), [])
        self.assertIsNone(db.get_game(self.conn, alpha)["status"])

    def test_auto_platinum_skips_dropped_and_total_zero(self):
        db.sync_steam(self.conn, self.items())
        alpha = [g for g in db.list_games(self.conn) if g["appid"] == 10][0]["id"]
        db.set_status(self.conn, alpha, "dropped")
        db.save_ach(self.conn, [{"appid": 10, "total": 5, "unlocked": 5}, {"appid": 20, "total": 0}])
        self.assertEqual(db.apply_auto_platinum(self.conn), [])
        self.assertEqual(db.get_game(self.conn, alpha)["status"], "dropped")


if __name__ == "__main__":
    unittest.main()
