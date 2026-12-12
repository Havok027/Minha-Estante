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


def deal(shop, amount, regular=199.9):
    cut = round((1 - amount / regular) * 100)
    return {"shop": {"id": 1, "name": shop}, "price": {"amount": amount, "currency": "BRL"}, "regular": {"amount": regular}, "cut": cut}


class FakeItad:
    def __init__(self):
        self.calls = []

    def __call__(self, url, headers=None, body=None):
        self.calls.append(url)
        if "appdetails" in url:
            return {}
        if "/games/lookup/v1" in url:
            if "appid=999" in url:
                return {"found": False}
            return {"found": True, "game": {"id": GID, "slug": "elden-ring", "title": "ELDEN RING"}}
        if "/games/prices/v3" in url:
            assert isinstance(body, list)
            return [{"id": g, "historyLow": {"y1": {"amount": 130.0}, "all": {"amount": 120.0}},
                     "deals": [deal("Steam", 199.9), deal("Nuuvem", 189.9), deal("Eneba", 134.5), deal("Kinguin", 140.0)]} for g in body]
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

    def test_pick_deals_keeps_only_the_best_price_with_store_name(self):
        best = dream.pick_deals([deal("Steam", 199.9), deal("Nuuvem", 189.9), deal("Eneba", 134.5), deal("Kinguin", 140.0)])
        self.assertEqual((best["retail"], best["retail_shop"], best["regular"], best["cut"], best["currency"]), (134.5, "Eneba", 199.9, 33, "BRL"))
        self.assertEqual(dream.pick_deals(None)["retail"], None)
        self.assertEqual(dream.pick_deals([deal("Steam", 0)])["retail"], None)

    def test_monthly_lows_is_a_single_12_month_series(self):
        ev = FakeItad()("/games/history/v2")
        lows = {(r["year"], r["month"]): r["price"] for r in dream.monthly_lows(ev, NOW)}
        self.assertEqual(lows[(2026, 7)], 199.9)  # preço de junho continua valendo em julho
        self.assertEqual(lows[(2026, 8)], 120.0)  # menor entre todas as lojas
        self.assertEqual(lows[(2026, 9)], 120.0)  # a keyshop segue valendo; a Steam em promoção (150) não é menor
        self.assertEqual(lows[(2026, 12)], 120.0)
        self.assertNotIn((2026, 5), lows)  # antes do primeiro registro não há preço
        self.assertEqual(len(dream.month_starts(NOW)), 12)

    def test_refresh_saves_best_price_link_and_12_month_history(self):
        dream.add(self.conn, 1245620, "ELDEN RING")
        net = FakeItad()
        res = dream.refresh(self.factory, "itadkey", "br", True, net)
        self.assertEqual(res["error"], None)
        it = dream.get_item(self.conn, 1245620)
        self.assertEqual((it["retail"], it["retail_shop"], it["keyshop"]), (134.5, "Eneba", None))
        self.assertEqual((it["regular"], it["cut"], it["low_1y"]), (199.9, 33, 130.0))
        self.assertEqual(it["url"], "https://isthereanydeal.com/game/elden-ring/info/")
        self.assertGreaterEqual(len(dream.history(self.conn, 1245620)), 6)
        self.assertTrue(all("price" in r for r in dream.history(self.conn, 1245620)))
        n = sum("/games/history/v2" in c for c in net.calls)
        dream.refresh(self.factory, "itadkey", "br", True, net)
        self.assertEqual(sum("/games/history/v2" in c for c in net.calls), n)  # histórico não repete em menos de 3 dias
        self.assertEqual(sum("/games/lookup/v1" in c for c in net.calls), 1)  # o id do jogo fica guardado

    def test_unknown_game_is_marked_and_not_looked_up_again(self):
        dream.add(self.conn, 999, "Sem página")
        net = FakeItad()
        dream.refresh(self.factory, "k", "br", True, net)
        self.assertEqual(self.conn.execute("SELECT itad_id FROM dream WHERE appid=999").fetchone()[0], "")
        self.conn.execute("UPDATE dream SET checked_at=0")
        self.conn.commit()
        dream.refresh(self.factory, "k", "br", True, net)
        self.assertEqual(sum("/games/lookup/v1" in c for c in net.calls), 1)

    def test_failure_keeps_last_price(self):
        dream.add(self.conn, 1245620, "ELDEN RING")
        dream.refresh(self.factory, "k", "br", True, FakeItad())
        self.conn.execute("UPDATE dream SET checked_at=0")
        self.conn.commit()

        def down(url, headers=None, body=None):
            if "appdetails" in url:
                return {}
            raise dream.DreamError("rate_limit")

        res = dream.refresh(self.factory, "k", "br", True, down)
        self.assertEqual(res["error"], "rate_limit")
        self.assertEqual(dream.get_item(self.conn, 1245620)["retail"], 134.5)

    def test_test_itad(self):
        self.assertEqual(dream.test_itad("", "br")["error"], "no_key")
        self.assertTrue(dream.test_itad("k", "br", FakeItad())["ok"])

    def test_setting_allowed(self):
        self.assertIn("itad_key", db.ALLOWED_SETTINGS)


if __name__ == "__main__":
    unittest.main()
