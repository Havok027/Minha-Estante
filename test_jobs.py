import asyncio
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import jobs  # noqa: E402
from hltb import HltbEntry, HltbProvider, ProviderError  # noqa: E402


class Fake(HltbProvider):
    def __init__(self, fail_on=None, flaky_once=None):
        self.queries = []
        self.fail_on = fail_on
        self.flaky_once = flaky_once

    async def search(self, query):
        self.queries.append(query)
        if query == self.fail_on:
            raise ProviderError("bloqueado")
        if query == self.flaky_once:
            self.flaky_once = None
            raise ProviderError("instável")
        if query == "Alpha":
            return [HltbEntry(1, "Alpha", 600, 900, 1500), HltbEntry(2, "Alpha 2", 1, 1, 1)]
        return []

    async def detail(self, hltb_id):
        return None


def enrich(*a, **k):
    return asyncio.run(jobs.enrich(*a, delay=0, retry_delay=0, **k))


class JobsTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "e.db")
        db.init_db(self.path)
        db.run(self.path, db.sync_steam, [
            {"appid": 1, "name": "Alpha", "playtime_min": 900, "last_played": 5},
            {"appid": 2, "name": "Beta™", "playtime_min": 120, "last_played": 5},
            {"appid": 3, "name": "Gamma", "playtime_min": 60, "last_played": 5},
        ])
        self.events = []

    def tearDown(self):
        self.dir.cleanup()

    async def emit(self, name, payload):
        self.events.append((name, payload))

    def games(self):
        return {g["name"]: g for g in db.run(self.path, db.list_games)}

    def test_links_matches_and_marks_none(self):
        p = Fake()
        r = enrich(self.path, p, self.emit)
        self.assertEqual((r["done"], r["total"], r["error"]), (3, 3, None))
        g = self.games()
        self.assertEqual((g["Alpha"]["hltb_main_min"], g["Alpha"]["hltb_full_min"]), (600, 1500))
        self.assertEqual(g["Beta™"]["hltb_source"], "none")
        self.assertEqual(self.events[-1][0], "hltb_done")
        self.assertEqual(p.queries[0], "Alpha")  # mais jogado primeiro
        n = len(p.queries)
        self.assertEqual(enrich(self.path, p, self.emit)["total"], 0)
        self.assertEqual(len(p.queries), n)

    def test_retries_once_then_stops_without_writing_none(self):
        p = Fake(flaky_once="Alpha")
        self.assertEqual(enrich(self.path, p, self.emit)["error"], None)
        self.assertEqual(p.queries.count("Alpha"), 2)
        db.run(self.path, lambda c: (c.execute("DELETE FROM hltb"), c.execute("DELETE FROM hltb_cache"), c.commit()))
        p = Fake(fail_on="Beta™")
        r = enrich(self.path, p, self.emit)
        self.assertEqual((r["done"], r["error"]), (1, "bloqueado"))
        self.assertEqual(p.queries.count("Beta™"), 2)
        g = self.games()
        self.assertIsNone(g["Beta™"]["hltb_source"])
        self.assertIsNone(g["Gamma"]["hltb_source"])

    def test_search_cache_is_reused(self):
        p = Fake()
        enrich(self.path, p, self.emit)
        db.run(self.path, lambda c: (c.execute("DELETE FROM hltb"), c.commit()))
        n = len(p.queries)
        enrich(self.path, p, self.emit)
        self.assertEqual(len(p.queries), n)


if __name__ == "__main__":
    unittest.main()
