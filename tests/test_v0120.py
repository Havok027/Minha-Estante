import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import covers  # noqa: E402
import sgdb  # noqa: E402

GAME = {"id": 1, "appid": 367520, "name": "Hollow Knight"}


def failing(code):
    def fetch(url, key):
        raise sgdb.SgdbError(code)

    return fetch


class OptionsTest(unittest.TestCase):
    def test_errors_keep_steam_cover(self):
        for code, status in (("bad_key", "bad_key"), ("network: x", "network"), ("http_500", "error")):
            r = covers.options("k", GAME, None, failing(code))
            self.assertEqual((r["status"], r["cdn"]), (status, covers.CDN.format(367520)))

    def test_no_key_short_and_not_found(self):
        self.assertEqual(covers.options("", GAME)["status"], "no_key")
        self.assertEqual(covers.options("k", GAME, "ab")["status"], "short")
        self.assertEqual(covers.options("k", GAME, None, lambda u, k: {"data": []})["status"], "not_found")

    def test_ok_with_grid_id(self):
        def fetch(url, key):
            if "autocomplete" in url:
                return {"data": [{"id": 5, "name": "Hollow Knight"}]}
            return {"data": [{"id": 1284, "url": "https://cdn2.steamgriddb.com/a.png"}]}

        r = covers.options("k", GAME, None, fetch)
        self.assertEqual((r["status"], r["grids"][0]["id"]), ("ok", 1284))


if __name__ == "__main__":
    unittest.main()
