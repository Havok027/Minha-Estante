import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import dream  # noqa: E402
import storetag  # noqa: E402


def fail(*_a):
    raise dream.DreamError("network")


class PlayersTest(unittest.TestCase):
    def test_count_and_failures(self):
        self.assertEqual(storetag.store_players(1, lambda *_a: {"response": {"result": 1, "player_count": 12345}}), 12345)
        self.assertIsNone(storetag.store_players(1, lambda *_a: {"response": {"result": 42}}))
        self.assertIsNone(storetag.store_players(1, fail))

    def test_script_formats_count(self):
        self.assertTrue(storetag.build_js([], "pt", None, 12345).endswith('"count": "12.345"});'))
        self.assertTrue(storetag.build_js([], "en", None, 12345).endswith('"count": "12,345"});'))


if __name__ == "__main__":
    unittest.main()
