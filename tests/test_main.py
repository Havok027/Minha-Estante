import asyncio
import os
import sys
import tempfile
import types
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

_tmp = tempfile.mkdtemp()
_events = []


async def _emit(name, *args):
    _events.append((name, args))


fake = types.ModuleType("decky")
fake.DECKY_PLUGIN_SETTINGS_DIR = _tmp
fake.DECKY_PLUGIN_DIR = ROOT
_noop = lambda *a, **k: None  # noqa: E731
fake.logger = types.SimpleNamespace(info=_noop, warning=_noop, error=_noop)
fake.emit = _emit
sys.modules["decky"] = fake

import main  # noqa: E402


class PluginSmokeTest(unittest.TestCase):
    def test_end_to_end_without_network(self):
        class Offline(main.HltbProvider):
            async def search(self, q):
                raise main.jobs.ProviderError("offline")

            async def detail(self, i):
                return None

        async def run():
            p = main.Plugin()
            p._provider_obj = Offline()
            await p._main()
            await p.sync_steam([{"appid": 5, "name": "Alpha", "playtime_min": 1200, "last_played": 100}])
            await p._job
            games = await p.get_games()
            self.assertIsNone(games[0]["hltb_source"])  # falha de rede não grava 'none'
            g = await p.set_status(games[0]["id"], "playing")
            self.assertEqual(g["status"], "playing")
            d = await p.get_dashboard("all")
            self.assertEqual(d["counts"]["playing"], 1)
            self.assertEqual(await p.get_candidates(), [])  # já tem estado
            await p.set_status(games[0]["id"], None)
            await p.set_setting("confirm_threshold", "50")
            await p.hltb_link_entry(games[0]["id"], {"id": 3, "name": "Alpha", "main_min": 1000, "extra_min": 0, "full_min": 2000})
            cards = await p.get_candidates()
            self.assertEqual((len(cards), cards[0]["suggestion"]), (1, "finished"))
            g = await p.dismiss_candidate(games[0]["id"])
            self.assertEqual(g["hltb_dismissed"], 1)
            self.assertEqual(await p.get_candidates(), [])
            pend = await p.get_ach_pending()
            self.assertEqual([x["appid"] for x in pend], [5])
            r = await p.sync_achievements([{"appid": 5, "total": 12, "unlocked": 12}])
            self.assertEqual((r["saved"], r["promoted"]), (1, [games[0]["id"]]))
            self.assertEqual((await p.get_games())[0]["status"], "platinum")
            self.assertEqual((await p.get_ranking())[0]["pct"], 100.0)
            await p._unload()

        asyncio.run(run())


if __name__ == "__main__":
    unittest.main()
