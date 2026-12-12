import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import dream  # noqa: E402


def deal(amount, cur, shop):
    return {"shop": {"name": shop}, "price": {"amount": amount, "currency": cur}}


class CurrencyTest(unittest.TestCase):
    def test_best_price_ignores_other_currencies(self):
        best = dream.pick_deals([deal(3.74, "USD", "X"), deal(19.49, "BRL", "Steam")], "br")
        self.assertEqual((best["retail"], best["currency"]), (19.49, "BRL"))

    def test_history_ignores_other_currencies(self):
        now = 1797000000
        ev = [{"timestamp": "2026-11-20T00:00:00+00:00", "shop": {"name": s}, "deal": deal(a, c, s)}
              for a, c, s in ((3.74, "USD", "X"), (17.50, "BRL", "Steam"))]
        lows = dream.monthly_lows(ev, now, region="br")
        self.assertTrue(lows)
        self.assertEqual({r["price"] for r in lows}, {17.50})

    def test_without_local_currency_uses_one_only(self):
        best = dream.pick_deals([deal(5, "EUR", "A"), deal(6, "EUR", "B"), deal(1, "USD", "C")], "se")
        self.assertEqual((best["retail"], best["currency"]), (5, "EUR"))


if __name__ == "__main__":
    unittest.main()
