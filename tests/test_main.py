import os
import sys
import tempfile
import types
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
if "decky" not in sys.modules:
    fake = types.ModuleType("decky")
    fake.DECKY_PLUGIN_SETTINGS_DIR = tempfile.gettempdir()
    fake.logger = types.SimpleNamespace(info=lambda *a, **k: None)
    sys.modules["decky"] = fake

import main  # noqa: E402


class EstanteDbTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "estante.db")
        main.init_db(self.path)
        self.conn = main.connect(self.path)

    def tearDown(self):
        self.conn.close()
        self.dir.cleanup()

    def items(self, minutes=100):
        return [
            {"appid": 10, "name": "Alpha", "playtime_min": minutes, "last_played": 1000},
            {"appid": 20, "name": "Beta", "playtime_min": 0, "last_played": 0},
        ]

    def test_sync_adds_then_is_incremental(self):
        self.assertEqual(main.sync_steam(self.conn, self.items())["added"], 2)
        r = main.sync_steam(self.conn, self.items())
        self.assertEqual((r["added"], r["updated"], r["total"]), (0, 0, 2))

    def test_sync_updates_playtime_only(self):
        main.sync_steam(self.conn, self.items())
        r = main.sync_steam(self.conn, self.items(minutes=250))
        self.assertEqual((r["added"], r["updated"]), (0, 1))
        alpha = [g for g in main.list_games(self.conn) if g["appid"] == 10][0]
        self.assertEqual(alpha["playtime_min"], 250)

    def test_sync_keeps_status_and_skips_bad_items(self):
        main.sync_steam(self.conn, self.items())
        gid = main.list_games(self.conn)[0]["id"]
        main.set_status(self.conn, gid, "queue")
        main.sync_steam(self.conn, self.items(minutes=300) + [{"appid": "x"}, {"name": "?"}])
        self.assertEqual(main.get_game(self.conn, gid)["status"], "queue")
        self.assertEqual(len(main.list_games(self.conn)), 2)

    def test_finished_uses_last_played_and_clears(self):
        main.sync_steam(self.conn, self.items())
        gid = [g for g in main.list_games(self.conn) if g["appid"] == 10][0]["id"]
        g = main.set_status(self.conn, gid, "finished")
        self.assertEqual(g["finished_at"], 1000)
        g = main.set_status(self.conn, gid, "platinum")
        self.assertEqual(g["finished_at"], 1000)
        g = main.set_status(self.conn, gid, None)
        self.assertIsNone(g["status"])
        self.assertIsNone(g["finished_at"])

    def test_invalid_status_and_missing_game(self):
        with self.assertRaises(ValueError):
            main.set_status(self.conn, 1, "foo")
        self.assertIsNone(main.set_status(self.conn, 999, "queue"))

    def test_manual_add_and_delete_rules(self):
        g = main.add_manual(self.conn, "  Zelda  ", "switch", "playing")
        self.assertEqual((g["name"], g["platform"], g["appid"]), ("Zelda", "switch", None))
        with self.assertRaises(ValueError):
            main.add_manual(self.conn, "", "switch")
        with self.assertRaises(ValueError):
            main.add_manual(self.conn, "X", "atari")
        main.sync_steam(self.conn, self.items())
        steam_id = [x for x in main.list_games(self.conn) if x["appid"] == 10][0]["id"]
        self.assertFalse(main.delete_game(self.conn, steam_id))
        self.assertTrue(main.delete_game(self.conn, g["id"]))

    def test_settings_whitelist(self):
        main.set_setting(self.conn, "language", "en")
        main.set_setting(self.conn, "language", "es")
        self.assertEqual(main.get_settings(self.conn), {"language": "es"})
        with self.assertRaises(ValueError):
            main.set_setting(self.conn, "schema_version", "9")


if __name__ == "__main__":
    unittest.main()
