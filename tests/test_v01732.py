import os
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402

GID = "018d0000-0000-7000-8000-000000000001"
NOW = int(time.mktime((2026, 12, 11, 12, 0, 0, 0, 0, -1)))


def iso(y, m, d):
    return f"{y:04d}-{m:02d}-{d:02d}T12:00:00+00:00"


def deal(shop, amount):
    return {"shop": {"id": 1, "name": shop}, "price": {"amount": amount, "amountInt": int(amount * 100), "currency": "BRL"}}


class FakeItad:
    def __init__(self):
        self.calls = []

    def __call__(self, url, headers=None, body=None):
        self.calls.append(url)
        if "/games/lookup/v1" in url:
            if "appid=999" in url:
                return {"found": False}
            return {"found": True, "game": {"id": GID, "slug": "elden-ring", "title": "ELDEN RING"}}
        if "/games/prices/v3" in url:
            assert isinstance(body, list)
            return [{"id": g, "deals": [deal("Steam", 199.9), deal("Nuuvem", 189.9), deal("Eneba", 134.5), deal("Kinguin", 140.0)]} for g in body]
        if "/games/history/v2" in url:
            return [
                {"timestamp": iso(2026, 6, 20), "shop": {"name": "Steam"}, "deal": {"price": {"amount": 199.9}}},
                {"timestamp": iso(2026, 9, 5), "shop": {"name": "Steam"}, "deal": {"price": {"amount": 150.0}}},
                {"timestamp": iso(2026, 9, 25), "shop": {"name": "Steam"}, "deal": {"price": {"amount": 199.9}}},
                {"timestamp": iso(2026, 8, 10), "shop": {"name": "Eneba"}, "deal": {"price": {"amount": 120.0}}},
            ]
        raise AssertionError(url)


class ItadTest(unittest.TestCase):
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

    def test_pick_deals_separates_official_and_keyshop_with_names(self):
        best = dream.pick_deals([deal("Steam", 199.9), deal("Nuuvem", 189.9), deal("Eneba", 134.5), deal("Kinguin", 140.0)])
        self.assertEqual((best["retail"], best["retail_shop"]), (189.9, "Nuuvem"))
        self.assertEqual((best["keyshop"], best["keyshop_shop"]), (134.5, "Eneba"))
        self.assertEqual(best["currency"], "BRL")
        self.assertEqual(dream.pick_deals(None)["retail"], None)

    def test_monthly_lows_carry_the_price_in_force(self):
        ev = FakeItad()(  "/games/history/v2")
        lows = {(r["year"], r["month"]): r for r in dream.monthly_lows(ev, NOW)}
        self.assertEqual(lows[(2026, 7)]["retail"], 199.9)  # preço de junho continua valendo em julho
        self.assertEqual(lows[(2026, 9)]["retail"], 150.0)  # a promoção do mês
        self.assertEqual(lows[(2026, 10)]["retail"], 199.9)
        self.assertEqual(lows[(2026, 8)]["keyshop"], 120.0)
        self.assertEqual(lows[(2026, 12)]["keyshop"], 120.0)  # sem mudança, o último preço segue valendo
        self.assertEqual(len(lows), 6)

    def test_refresh_with_itad_saves_shops_history_and_link(self):
        dream.add(self.conn, 1245620, "ELDEN RING")
        net = FakeItad()

        def fetch(url, headers=None, body=None):
            if "appdetails" in url:
                return {"1245620": {"success": True, "data": {"price_overview": {"initial": 24990, "final": 19990, "discount_percent": 20, "currency": "BRL"}}}}
            return net(url, headers, body)

        res = dream.refresh(self.factory, "", "br", True, fetch, "itadkey")
        self.assertEqual(res["error"], None)
        it = dream.get_item(self.conn, 1245620)
        self.assertEqual((it["retail"], it["retail_shop"], it["keyshop"], it["keyshop_shop"]), (189.9, "Nuuvem", 134.5, "Eneba"))
        self.assertEqual(it["url"], "https://isthereanydeal.com/game/elden-ring/info/")
        self.assertEqual(it["itad_id"], GID)
        self.assertGreaterEqual(len(dream.history(self.conn, 1245620)), 5)  # 6 meses de histórico logo de início
        n = sum("/games/history/v2" in c for c in net.calls)
        dream.refresh(self.factory, "", "br", True, fetch, "itadkey")
        self.assertEqual(sum("/games/history/v2" in c for c in net.calls), n)  # histórico não repete em menos de 3 dias
        self.assertEqual(sum("/games/lookup/v1" in c for c in net.calls), 1)  # o id do jogo fica guardado

    def test_unknown_game_is_marked_and_not_looked_up_again(self):
        dream.add(self.conn, 999, "Sem página")
        net = FakeItad()
        dream.refresh(self.factory, "", "br", True, lambda u, h=None, body=None: {} if "appdetails" in u else net(u, h, body), "k")
        self.assertEqual(self.conn.execute("SELECT itad_id FROM dream WHERE appid=999").fetchone()[0], "")
        self.conn.execute("UPDATE dream SET checked_at=0")
        self.conn.commit()
        dream.refresh(self.factory, "", "br", True, lambda u, h=None, body=None: {} if "appdetails" in u else net(u, h, body), "k")
        self.assertEqual(sum("/games/lookup/v1" in c for c in net.calls), 1)

    def test_test_itad(self):
        self.assertEqual(dream.test_itad("", "br")["error"], "no_key")
        self.assertTrue(dream.test_itad("k", "br", FakeItad())["ok"])

        def bad(url, headers=None, body=None):
            raise dream.DreamError("bad_key")

        self.assertEqual(dream.test_itad("k", "br", bad), {"ok": False, "error": "bad_key"})

    def test_setting_allowed(self):
        self.assertIn("itad_key", db.ALLOWED_SETTINGS)


if __name__ == "__main__":
    unittest.main()
