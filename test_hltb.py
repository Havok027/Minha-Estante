import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import hltb  # noqa: E402

SEARCH = json.dumps({"data": [
    {"game_id": 1, "game_name": "Hades", "comp_main": 72000, "comp_plus": 108000, "comp_100": 180000},
    {"game_id": 2, "game_name": "", "comp_main": 1},
    {"nope": True},
]}).encode()

PAGE = (
    '<html><script id="__NEXT_DATA__" type="application/json">'
    + json.dumps({"props": {"pageProps": {"game": {"data": {"game": [
        {"game_id": 5, "game_name": "Celeste", "comp_main": 28800, "comp_plus": 36000, "comp_100": 90000}
    ]}}}}})
    + "</script></html>"
)


class FakeProvider(hltb.HowLongToBeatProvider):
    def __init__(self, script):
        super().__init__(min_interval=0)
        self._sleep = lambda s: None
        self.script = script
        self.calls = []

    def _http(self, method, url, headers, body=None):
        self.calls.append((method, url))
        return self.script(method, url, headers, body)


class HltbTest(unittest.TestCase):
    def test_parse_search_converts_seconds_to_minutes(self):
        e = hltb.parse_search(SEARCH)
        self.assertEqual(len(e), 1)
        self.assertEqual((e[0].main_min, e[0].extra_min, e[0].full_min), (1200, 1800, 3000))
        with self.assertRaises(hltb.ProviderError):
            hltb.parse_search(b"<html>")
        with self.assertRaises(hltb.ProviderError):
            hltb.parse_search(b'{"x": 1}')

    def test_parse_game_page(self):
        e = hltb.parse_game_page(PAGE)
        self.assertEqual((e.id, e.name, e.main_min, e.full_min), (5, "Celeste", 480, 1500))
        self.assertIsNone(hltb.parse_game_page("<html></html>"))

    def test_search_falls_back_over_endpoints_and_remembers(self):
        def script(method, url, headers, body):
            if "/api/search/site" in url:
                return 404, b""
            if url.startswith(hltb.BASE + "/api/search/init"):
                return 200, b'{"token": "abc", "hpKey": "k", "hpVal": "v"}'
            if url == hltb.BASE + "/api/search":
                assert headers["x-auth-token"] == "abc" and headers["x-hp-key"] == "k"
                assert json.loads(body)["k"] == "v"
                return 200, SEARCH
            return 404, b""

        p = FakeProvider(script)
        self.assertEqual(p.search("hades")[0].name, "Hades")
        n = len(p.calls)
        p.search("hades")
        self.assertEqual(p.calls[n][1], hltb.BASE + "/api/search")  # lembra o endpoint (token em cache)

    def test_search_refreshes_token_on_403_then_fails_clearly(self):
        def script(method, url, headers, body):
            if "/init" in url:
                return 200, b'{"token": "t"}'
            return 403, b""

        p = FakeProvider(script)
        with self.assertRaises(hltb.ProviderError) as cm:
            p.search("x")
        self.assertIn("403", str(cm.exception))

    def test_network_error_retries_then_raises(self):
        def script(*a):
            raise hltb.ProviderError("rede: off")

        p = FakeProvider(script)
        with self.assertRaises(hltb.ProviderError):
            p.search("x")
        self.assertEqual(len(p.calls), 3)  # 3 tentativas no primeiro /init

    def test_detail(self):
        p = FakeProvider(lambda m, u, h, b: (200, PAGE.encode()))
        self.assertEqual(p.detail(5).name, "Celeste")
        p = FakeProvider(lambda m, u, h, b: (404, b""))
        self.assertIsNone(p.detail(5))


if __name__ == "__main__":
    unittest.main()
