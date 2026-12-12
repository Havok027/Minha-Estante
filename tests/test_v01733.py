import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402
from test_v01732 import FakeItad  # noqa: E402

NOW = 1_800_000_000
RULES = {"on": True, "min_cut": 30, "low1y": True}


class AlertTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        dream.add(self.conn, 10, "A")

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def price(self, p, cut, low1y=None, shop="Eneba"):
        self.conn.execute("UPDATE dream SET retail=?, cut=?, low_1y=?, retail_shop=?, regular=199.9, currency='BRL' WHERE appid=10", (p, cut, low1y, shop))
        self.conn.commit()

    def test_rules_from_settings_with_defaults_and_limits(self):
        self.assertEqual(dream.alert_rules({}), {"on": True, "min_cut": 30, "low1y": True})
        r = dream.alert_rules({"alert_on": "0", "alert_min_cut": "500", "alert_low1y": "0"})
        self.assertEqual(r, {"on": False, "min_cut": 90, "low1y": False})
        self.assertEqual(dream.alert_rules({"alert_min_cut": "abc"})["min_cut"], 30)

    def test_discount_rule(self):
        self.price(120.0, 29)
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW), [])
        self.price(120.0, 30)
        out = dream.evaluate_alerts(self.conn, RULES, NOW)
        self.assertEqual([(a["appid"], a["reasons"], a["shop"], a["cut"]) for a in out], [(10, ["cut"], "Eneba", 30)])
        self.assertEqual(self.conn.execute("SELECT promo FROM dream WHERE appid=10").fetchone()[0], 1)

    def test_low_one_year_rule_needs_a_discount(self):
        self.price(130.0, 10, low1y=130.0)
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW)[0]["reasons"], ["low1y"])
        self.conn.execute("UPDATE dream SET alert_price=NULL")
        self.price(130.0, 0, low1y=130.0)  # menor preço "de sempre" sem promoção não é promoção
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW), [])
        self.price(130.0, 10, low1y=130.0)
        self.assertEqual(dream.evaluate_alerts(self.conn, {**RULES, "low1y": False}, NOW), [])

    def test_target_price(self):
        self.price(100.0, 0)
        dream.set_target(self.conn, 10, "99,9".replace(",", "."))
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW), [])
        self.price(99.9, 0)
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW)[0]["reasons"], ["target"])
        self.assertIsNone(dream.set_target(self.conn, 10, 0))  # vazio/0 remove

    def test_no_repeat_until_lower_or_seven_days(self):
        self.price(120.0, 40)
        self.assertEqual(len(dream.evaluate_alerts(self.conn, RULES, NOW)), 1)
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW + 3600), [])  # mesmo preço: sem novo aviso
        self.assertEqual(self.conn.execute("SELECT promo FROM dream").fetchone()[0], 1)  # mas o selo continua
        self.price(110.0, 45)
        self.assertEqual(len(dream.evaluate_alerts(self.conn, RULES, NOW + 7200)), 1)  # preço caiu mais
        self.assertEqual(dream.evaluate_alerts(self.conn, RULES, NOW + 7200 + 3600), [])
        self.assertEqual(len(dream.evaluate_alerts(self.conn, RULES, NOW + 7200 + dream.ALERT_REPEAT_S)), 1)  # 7 dias depois

    def test_leaving_the_sale_resets_the_alert(self):
        self.price(120.0, 40)
        dream.evaluate_alerts(self.conn, RULES, NOW)
        self.price(199.9, 0)
        dream.evaluate_alerts(self.conn, RULES, NOW + 100)
        self.assertEqual(self.conn.execute("SELECT promo, alert_price FROM dream").fetchone()[:], (0, None))
        self.price(120.0, 40)
        self.assertEqual(len(dream.evaluate_alerts(self.conn, RULES, NOW + 200)), 1)  # voltou: avisa de novo

    def test_master_switch_off(self):
        self.price(100.0, 50)
        self.assertEqual(dream.evaluate_alerts(self.conn, {**RULES, "on": False}, NOW), [])
        self.assertEqual(self.conn.execute("SELECT promo FROM dream").fetchone()[0], 0)

    def test_refresh_returns_alerts_only_when_rules_are_given(self):
        net = FakeItad()
        dream.add(self.conn, 1245620, "ELDEN RING")
        factory = lambda: db.connect(self.path)  # noqa: E731
        res = dream.refresh(factory, "k", "br", True, net, RULES)
        self.assertEqual(sorted(a["appid"] for a in res["alerts"]), [10, 1245620])  # os dois com 33%
        self.assertEqual(res["alerts"][0]["reasons"], ["cut"])  # 134,50 > menor de 1 ano (130): só pelo desconto
        self.conn.execute("UPDATE dream SET checked_at=0")
        self.conn.commit()
        self.assertNotIn("alerts", dream.refresh(factory, "k", "br", True, net))

    def test_main_is_wired(self):
        src = open(os.path.join(ROOT, "main.py"), encoding="utf8").read()
        for k in ("dream_alert", "_dream_scheduler", "dream_set_target", "dream.alert_rules"):
            self.assertIn(k, src)
        for k in ("alert_on", "alert_min_cut", "alert_low1y"):
            self.assertIn(k, db.ALLOWED_SETTINGS)
        code = open(os.path.join(ROOT, "dream.py"), encoding="utf8").read()
        self.assertNotIn("fetch_gg", code)
        self.assertNotIn("api.gg.deals", code)


if __name__ == "__main__":
    unittest.main()
