import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import estimate  # noqa: E402

NOW = int(time.time())
DAY = 86400


class RuleParamsTest(unittest.TestCase):
    def test_defaults_and_clamp(self):
        p = estimate.rule_params({})
        self.assertEqual((p["auto_play_h"], p["auto_play_days"], p["new_days"], p["min_min"]), (2, 7, 15, 30))
        p = estimate.rule_params({"rule_new_days": "999", "rule_min_min": "abc", "rule_auto_play_h": "0"})
        self.assertEqual((p["new_days"], p["min_min"], p["auto_play_h"]), (90, 30, 1))


class NewGameWindowTest(unittest.TestCase):
    def game(self, bought_days):
        ts = NOW - bought_days * DAY
        return {"id": 1, "appid": 1, "name": "A", "status": None, "playtime_min": 0, "last_played": 0,
                "purchased_at": ts, "added_at": ts - 100 * DAY}

    def test_bought_15_days_ago_unopened_is_candidate(self):
        out = estimate.candidates([self.game(12), {**self.game(400), "id": 2, "appid": 2}], 60, now=NOW)
        self.assertIn(1, [c["id"] for c in out])  # 12 dias: novo (antes só valia até 10)

    def test_custom_new_days(self):
        g = self.game(12)
        out = estimate.candidates([g], 60, now=NOW, params={"decide_new_days": 7})
        self.assertEqual(out, [])

    def test_custom_min_minutes(self):
        old = NOW - 100 * DAY
        g = {"id": 1, "appid": 1, "name": "A", "status": None, "playtime_min": 10, "last_played": NOW - DAY,
             "purchased_at": old, "added_at": old}
        self.assertEqual(estimate.candidates([g], 60, now=NOW), [])
        self.assertEqual(len(estimate.candidates([g], 60, now=NOW, params={"min_min": 5})), 1)


class AutoPlayingParamsTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.path = os.path.join(self.dir, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        self.conn.executemany(
            "INSERT OR IGNORE INTO tags(appid, names, live, checked_at) VALUES(?, '[]', 0, 0)", [(i,) for i in range(1, 11)]
        )  # tags já lidas: o filtro automático espera por elas
        self.conn.commit()

    def tearDown(self):
        self.conn.close()

    def item(self, minutes, recent=0, last=None):
        return [{"appid": 7, "name": "Valheim", "playtime_min": minutes, "last_played": last or NOW,
                 "recent_min": recent}]

    def status(self):
        return db.list_games(self.conn)[0]["status"]

    def test_game_without_history_uses_two_weeks_playtime(self):
        # depois de reiniciar: o jogo volta com o total e sem registro, mas a Steam informa as últimas 2 semanas
        r = db.sync_steam(self.conn, self.item(900, recent=190))
        self.assertEqual(self.status(), "playing")
        self.assertEqual(r["playing"], 1)

    def test_without_two_weeks_info_stays_unset(self):
        db.sync_steam(self.conn, self.item(900))
        self.assertIsNone(self.status())

    def test_configurable_hours(self):
        db.set_setting(self.conn, "rule_auto_play_h", "5")
        db.sync_steam(self.conn, self.item(900, recent=190))
        self.assertIsNone(self.status())  # 3 h < 5 h

    def test_old_play_does_not_count(self):
        db.sync_steam(self.conn, self.item(900, recent=190, last=NOW - 20 * DAY))
        self.assertIsNone(self.status())


if __name__ == "__main__":
    unittest.main()
