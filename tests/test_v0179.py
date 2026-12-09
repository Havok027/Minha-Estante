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


def new_game(days, opened=False):
    ts = NOW - days * DAY
    return {"id": 1, "appid": 1, "name": "A", "status": None, "playtime_min": 60 if opened else 0,
            "last_played": ts if opened else 0, "purchased_at": ts, "added_at": ts - 100 * DAY}


class SeparatedNewDaysTest(unittest.TestCase):
    def test_decide_value_defaults_and_clamps(self):
        self.assertEqual(estimate.rule_params({})["decide_new_days"], 15)
        self.assertEqual(estimate.rule_params({"rule_decide_new_days": "500"})["decide_new_days"], 90)

    def test_decide_new_days_only_affects_para_decidir(self):
        g = new_game(12)
        p = estimate.rule_params({"rule_new_days": "3"})  # valor do filtro automático
        self.assertEqual(len(estimate.candidates([g], 60, now=NOW, params=p)), 1)
        p = estimate.rule_params({"rule_decide_new_days": "3"})
        self.assertEqual(estimate.candidates([g], 60, now=NOW, params=p), [])

    def test_auto_new_days_only_affects_automatic_state(self):
        d = tempfile.mkdtemp()
        path = os.path.join(d, "t.db")
        db.init_db(path)
        conn = db.connect(path)
        first = [{"appid": 9, "name": "Base", "playtime_min": 0, "last_played": 0}]
        db.sync_steam(conn, first)
        item = [{"appid": 7, "name": "Novo", "playtime_min": 0, "last_played": 0, "purchased": NOW - 12 * DAY}]
        db.set_setting(conn, "rule_new_days", "3")
        db.set_setting(conn, "rule_decide_new_days", "30")
        db.sync_steam(conn, first + item)
        novo = [g for g in db.list_games(conn) if g["appid"] == 7][0]
        self.assertIsNone(novo["status"])  # 12 dias > 3: não vira Quero zerar sozinho
        c = estimate.candidates(db.list_games(conn), 60, params=estimate.rule_params(db.get_settings(conn)))
        self.assertIn(novo["id"], [x["id"] for x in c])  # mas entra em Para decidir (12 < 30)
        conn.close()


if __name__ == "__main__":
    unittest.main()
