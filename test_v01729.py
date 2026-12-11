import os
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402


def gg_payload(ids):
    data = {}
    for i in ids:
        data[str(i)] = None if i == 999 else {
            "title": f"G{i}", "url": f"https://gg.deals/game/g{i}/",
            "prices": {"currentRetail": "199.90", "currentKeyshops": "134.50", "historicalRetail": "120.00",
                       "historicalKeyshops": "99.90", "currency": "BRL"},
        }
    return {"success": True, "data": data}


def steam_payload(ids):
    return {str(i): {"success": True, "data": {"price_overview": {"initial": 24990, "final": 19990, "discount_percent": 20, "currency": "BRL"}}} for i in ids}


class FakeNet:
    def __init__(self, fail_gg=None):
        self.calls = []
        self.fail_gg = fail_gg

    def __call__(self, url, headers=None):
        self.calls.append(url)
        if "api.gg.deals" in url:
            if self.fail_gg:
                raise dream.DreamError(self.fail_gg)
            ids = [int(x) for x in url.split("ids=")[1].split("&")[0].split("%2C")]
            return gg_payload(ids)
        if "appdetails" in url:
            ids = [int(x) for x in url.split("appids=")[1].split("&")[0].split("%2C")]
            return steam_payload(ids)
        if "storesearch" in url:
            return {"items": [{"id": 1245620, "name": "ELDEN RING", "type": "app"}, {"id": 5, "name": "DLC", "type": "dlc"}]}
        raise AssertionError(url)


class DreamTest(unittest.TestCase):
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

    def test_parsers(self):
        self.assertEqual(dream.money("91.99"), 91.99)
        self.assertIsNone(dream.money(None))
        self.assertIsNone(dream.money("x"))
        self.assertEqual(dream.norm_region("BR"), "br")
        self.assertEqual(dream.norm_region("zz"), "br")
        self.assertEqual(dream.clean_ids([3, "3", -1, "x", 7]), [3, 7])
        net = FakeNet()
        out = dream.fetch_gg([1, 999], "k", "br", net)
        self.assertEqual(out[1]["keyshop"], 134.5)
        self.assertNotIn(999, out)
        self.assertEqual(dream.fetch_gg([1], "", "br", net), {})  # sem chave: nada de rede
        st = dream.fetch_steam([1], "br", net)
        self.assertEqual((st[1]["steam_final"], st[1]["steam_discount"]), (199.9, 20))
        self.assertEqual([r["appid"] for r in dream.search_steam("elden", "br", net)], [1245620])

    def test_add_refresh_e_historico(self):
        dream.add(self.conn, 1245620, "ELDEN RING")
        net = FakeNet()
        res = dream.refresh(self.factory, "chave", "br", False, net)
        self.assertEqual(res, {"updated": 1, "error": None})
        it = dream.get_item(self.conn, 1245620)
        self.assertEqual((it["retail"], it["keyshop"], it["low_keyshop"], it["currency"]), (199.9, 134.5, 99.9, "BRL"))
        self.assertTrue(it["url"].startswith("https://gg.deals/"))
        self.assertEqual(len(dream.history(self.conn, 1245620)), 1)
        # TTL: logo em seguida nada é buscado
        n = len(net.calls)
        self.assertEqual(dream.refresh(self.factory, "chave", "br", False, net)["updated"], 0)
        self.assertEqual(len(net.calls), n)
        # um ponto por dia: a segunda atualização forçada no mesmo dia não duplica
        self.conn.execute("UPDATE dream SET checked_at = 0")
        self.conn.commit()
        dream.refresh(self.factory, "chave", "br", True, net)
        self.assertEqual(len(dream.history(self.conn, 1245620)), 1)

    def test_falha_do_gg_mantem_cache(self):
        dream.add(self.conn, 10, "A")
        dream.refresh(self.factory, "k", "br", False, FakeNet())
        self.conn.execute("UPDATE dream SET checked_at = 0")
        self.conn.commit()
        res = dream.refresh(self.factory, "k", "br", False, FakeNet(fail_gg="rate_limit"))
        self.assertEqual(res["error"], "rate_limit")
        it = dream.get_item(self.conn, 10)
        self.assertEqual(it["keyshop"], 134.5)  # cache preservado
        self.assertEqual(it["error"], "rate_limit")

    def test_sem_chave_usa_so_a_steam(self):
        dream.add(self.conn, 20, "B")
        dream.refresh(self.factory, "", "br", False, FakeNet())
        it = dream.get_item(self.conn, 20)
        self.assertEqual((it["retail"], it["keyshop"], it["steam_discount"]), (199.9, None, 20))

    def test_remover_e_limite(self):
        dream.add(self.conn, 30, "C")
        dream.save_prices(self.conn, {30: dream.merge({"retail": 10.0, "keyshop": 5.0}, None)})
        self.assertTrue(dream.remove(self.conn, 30))
        self.assertEqual(dream.history(self.conn, 30), [])
        with self.assertRaises(ValueError):
            dream.add(self.conn, "x", "")
        for i in range(1, dream.MAX_ITEMS + 1):
            dream.add(self.conn, i, f"J{i}")
        with self.assertRaises(ValueError):
            dream.add(self.conn, 5000, "extra")

    def test_historico_antigo_sai(self):
        dream.add(self.conn, 40, "D")
        old = time.strftime("%Y-%m-%d", time.localtime(time.time() - 300 * 86400))
        self.conn.execute("INSERT INTO dream_price VALUES(40, ?, 9, 9)", (old,))
        self.conn.commit()
        dream.save_prices(self.conn, {40: dream.merge({"retail": 10.0, "keyshop": 5.0}, None)})
        days = [r["day"] for r in dream.history(self.conn, 40, 400)]
        self.assertNotIn(old, days)

    def test_backend_ligado(self):
        self.assertIn("dream", db.TAB_IDS)
        self.assertIn("gg_key", db.ALLOWED_SETTINGS)
        src = open(os.path.join(ROOT, "main.py"), encoding="utf8").read()
        for k in ("async def dream_list", "async def dream_add", "async def dream_refresh", "asyncio.to_thread(dream.refresh"):
            self.assertIn(k, src)


if __name__ == "__main__":
    unittest.main()
