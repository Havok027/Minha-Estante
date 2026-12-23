import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import storetag  # noqa: E402
from test_v01740 import TaggerTest, run  # noqa: E402


def fake_fetch(url, headers=None, timeout=15, body=None):
    if "lookup" in url:
        return {"found": True, "game": {"id": "u1", "slug": "dayz"}}
    deal = {"shop": {"name": "GOG"}, "price": {"amount": 76.05, "currency": "BRL"},
            "regular": {"amount": 169, "currency": "BRL"}, "cut": 55}
    return [{"id": "u1", "deals": [deal], "historyLow": {"y1": {"amount": 70, "currency": "BRL"}}}]


class StorePriceTest(unittest.TestCase):
    def test_price_and_links(self):
        p = storetag.store_price(221100, "k", "br", fake_fetch)
        self.assertEqual((p["state"], p["price"], p["shop"], p["cut"], p["low1y"]),
                         ("ok", "R$ 76,05", "GOG", 55, "R$ 70,00"))
        self.assertEqual(p["url"], "https://isthereanydeal.com/game/dayz/info/")
        nokey = storetag.store_price(221100, "", "br", fake_fetch)
        self.assertEqual((nokey["state"], nokey["url"]), ("nokey", "https://gg.deals/steam/app/221100/"))

    def test_two_columns_js_is_valid(self):
        js = storetag.build_js([], "pt", storetag.store_price(1, "k", "br", fake_fetch))
        self.assertIn("Checar promo\\u00e7\\u00e3o", js)
        self.assertIn("data-ms", js)
        if shutil.which("node"):
            with tempfile.TemporaryDirectory() as d:
                f = os.path.join(d, "x.js")
                with open(f, "w", encoding="utf-8") as fh:
                    fh.write("function f(){" + js + "}")
                self.assertEqual(subprocess.run(["node", "--check", f]).returncode, 0)

    def test_price_is_cached_between_ticks(self):
        tagger, calls, _ = TaggerTest().make(TaggerTest.TAB, genres_lib={77: ["RPG"]})
        asked = []
        tagger.price_fetch = lambda *a: asked.append(a) or {"state": "nodeal", "url": "u", "site": "s"}
        run(tagger.tick())
        run(tagger.tick())
        self.assertEqual(len(asked), 1)
        self.assertIn('"nodeal"', calls[-1][1])


if __name__ == "__main__":
    unittest.main()
