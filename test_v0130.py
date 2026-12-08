import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import estimate  # noqa: E402

NOW = time.time()


def card(minutes, days, off=()):
    game = {"id": 1, "appid": 1, "status": None, "playtime_min": minutes,
            "last_played": int(NOW - days * 86400), "added_at": 0}
    return estimate.candidates([game], now=NOW, off=off)[0]


class SuggestionRulesTest(unittest.TestCase):
    def test_dropped_needs_less_than_7_hours(self):
        self.assertEqual(card(419, 400)["suggestion"], "dropped")
        self.assertIsNone(card(420, 400)["suggestion"])
        self.assertIsNone(card(420, 400)["rule"])

    def test_quick_rule(self):
        self.assertEqual(card(60, 200)["suggestion"], "dropped")
        self.assertIsNone(card(180, 200)["suggestion"])

    def test_rules_can_be_disabled(self):
        self.assertIsNone(card(60, 400, off=("dropped", "quick"))["suggestion"])


if __name__ == "__main__":
    unittest.main()
