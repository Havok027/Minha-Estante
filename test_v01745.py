import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import dream  # noqa: E402
import estimate  # noqa: E402

DAY = 86400


def item(appid, installed=None, last_ago=1, minutes=600):
    it = {"appid": appid, "name": f"G{appid}", "playtime_min": minutes, "last_played": int(time.time()) - last_ago * DAY}
    if installed is not None:
        it["installed"] = installed
    return it


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.now = int(time.time())

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def gid(self, appid):
        r = self.conn.execute("SELECT id FROM games WHERE appid=?", (appid,)).fetchone()
        return r["id"] if r else None

    def game(self, appid):
        return db.get_game(self.conn, self.gid(appid))


class RefundTest(Base):
    def test_missing_in_two_reads_is_removed_once(self):
        base = [item(a) for a in range(1, 31)]
        db.sync_steam(self.conn, base)
        db.set_status(self.conn, self.gid(7), "playing")
        less = [i for i in base if i["appid"] != 7]
        r1 = db.sync_steam(self.conn, less)
        self.assertEqual(r1["removed"], 0)  # 1ª leitura sem o jogo: só anota
        self.assertIsNotNone(self.gid(7))
        r2 = db.sync_steam(self.conn, less)
        self.assertEqual(r2["removed"], 1)
        self.assertIsNone(self.gid(7))

    def test_back_in_the_next_read_is_kept(self):
        base = [item(a) for a in range(1, 31)]
        db.sync_steam(self.conn, base)
        db.sync_steam(self.conn, [i for i in base if i["appid"] != 7])
        db.sync_steam(self.conn, base)  # voltou
        db.sync_steam(self.conn, [i for i in base if i["appid"] != 7])
        self.assertIsNotNone(self.gid(7))  # a contagem recomeçou

    def test_partial_read_never_wipes_the_shelf(self):
        base = [item(a) for a in range(1, 41)]
        db.sync_steam(self.conn, base)
        tiny = base[:10]  # leitura parcial: faltam 30
        db.sync_steam(self.conn, tiny)
        r = db.sync_steam(self.conn, tiny)
        self.assertEqual(r["removed"], 0)
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM games").fetchone()[0], 40)

    def test_manual_and_other_platform_games_stay_and_dream_skip_is_cleared(self):
        db.sync_steam(self.conn, [item(a) for a in range(1, 31)])
        db.add_manual(self.conn, "Manual", "switch")
        self.conn.execute("INSERT OR IGNORE INTO dream_skip(appid) VALUES(7)")
        self.conn.commit()
        keep = [item(a) for a in range(1, 31) if a != 7]
        db.sync_steam(self.conn, keep)
        db.sync_steam(self.conn, keep)
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM games WHERE name='Manual'").fetchone()[0], 1)
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM dream_skip WHERE appid=7").fetchone()[0], 0)


class UninstallTest(Base):
    def make(self, last_ago, status="playing", n=2):
        base = [item(a, installed=1) for a in range(1, 9)]
        base[0] = item(1, installed=1, last_ago=last_ago)
        db.sync_steam(self.conn, base)
        db.set_status(self.conn, self.gid(1), status)
        self.conn.execute("UPDATE games SET status_at = ? WHERE appid = 1", (self.now - 400 * DAY,))
        self.conn.execute("UPDATE settings SET value = ? WHERE key = 'auto_drop_since'", (str(self.now - 400 * DAY),))
        self.conn.commit()
        return base

    def uninstall(self, base, times=2, appid=1):
        for _ in range(times):
            rows = [dict(i, installed=0) if i["appid"] == appid else i for i in base]
            db.sync_steam(self.conn, rows)

    def test_default_and_setting(self):
        self.assertEqual(estimate.rule_params({})["uninstall_drop_days"], 40)
        self.assertIn("rule_uninstall_drop_days", db.ALLOWED_SETTINGS)

    def test_old_goes_to_dropped_recent_goes_to_queue(self):
        base = self.make(last_ago=60)
        self.uninstall(base)
        self.assertEqual(self.game(1)["status"], "dropped")
        self.assertTrue(self.game(1)["auto_status"])
        self.conn.execute("DELETE FROM games")
        self.conn.commit()
        base = self.make(last_ago=10)
        self.uninstall(base)
        self.assertEqual(self.game(1)["status"], "queue")  # depois segue as regras de Quero zerar

    def test_needs_two_reads_and_other_states_stay(self):
        base = self.make(last_ago=60)
        self.uninstall(base, times=1)
        self.assertEqual(self.game(1)["status"], "playing")  # 1 leitura só: pode ser oscilação
        self.uninstall(base, times=2)
        self.assertEqual(self.game(1)["status"], "dropped")
        self.conn.execute("DELETE FROM games")
        self.conn.commit()
        base = self.make(last_ago=60, status="finished")
        self.uninstall(base)
        self.assertEqual(self.game(1)["status"], "finished")

    def test_reinstall_resets_and_unknown_state_does_nothing(self):
        base = self.make(last_ago=60)
        self.uninstall(base, times=1)
        db.sync_steam(self.conn, base)  # reinstalou
        self.assertEqual(self.game(1)["uninst_n"], 0)
        self.uninstall(base, times=1)
        self.assertEqual(self.game(1)["status"], "playing")
        for _ in range(3):
            db.sync_steam(self.conn, [dict(i, installed=None) if False else {k: v for k, v in i.items() if k != "installed"} for i in base])
        self.assertEqual(self.game(1)["status"], "playing")

    def test_library_offline_is_ignored_and_rule_can_be_off(self):
        base = self.make(last_ago=60)
        for _ in range(3):  # todos desinstalados de uma vez: biblioteca indisponível (cartão SD fora)
            db.sync_steam(self.conn, [dict(i, installed=0) for i in base])
        self.assertEqual(self.game(1)["status"], "playing")
        self.conn.execute("INSERT OR REPLACE INTO settings(key, value) VALUES('auto_off', 'uninstalled')")
        self.conn.commit()
        self.uninstall(base, times=3)
        self.assertEqual(self.game(1)["status"], "playing")


class WishlistSyncTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def appids(self):
        return sorted(int(r[0]) for r in self.conn.execute("SELECT appid FROM dream"))

    def test_leaving_the_wishlist_leaves_the_dream_tab(self):
        dream.import_wishlist(self.conn, [1, 2, 3], {1: "A", 2: "B", 3: "C"})
        dream.add(self.conn, 99, "Manual")  # adicionado à mão: fica
        self.assertEqual(dream.sync_wishlist(self.conn, [1, 3]), 1)
        self.assertEqual(self.appids(), [1, 3, 99])
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM dream_price WHERE appid=2").fetchone()[0], 0)

    def test_old_rows_are_marked_when_still_in_the_list_and_empty_list_removes_nothing(self):
        self.conn.execute("INSERT INTO dream(appid, name, added_at) VALUES(5, 'Velho', 1)")
        self.conn.commit()
        self.assertEqual(dream.sync_wishlist(self.conn, [5, 6]), 0)
        self.assertEqual(self.conn.execute("SELECT src FROM dream WHERE appid=5").fetchone()[0], "w")
        self.assertEqual(dream.sync_wishlist(self.conn, []), 0)  # lista vazia/privada
        self.assertEqual(self.appids(), [5])
        self.assertEqual(dream.sync_wishlist(self.conn, [7]), 1)  # 5 saiu da lista
        self.assertEqual(self.appids(), [])


if __name__ == "__main__":
    unittest.main()
