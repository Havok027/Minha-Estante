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
fake.logger = types.SimpleNamespace(info=lambda *a, **k: None)
fake.emit = _emit
sys.modules["decky"] = fake

import main  # noqa: E402


class PluginSmokeTest(unittest.TestCase):
    def test_end_to_end_without_network(self):
        async def go():
            p = main.Plugin()
            await p._main()
            r = await p.sync_steam([{"appid": 5, "name": "Alpha", "playtime_min": 1200, "last_played": 100}])
            self.assertEqual(r["added"], 1)
            await p._job  # job em segundo plano (provider sem rede é trocado abaixo)
            return p

        class Offline(main.HltbProvider):
            def search(self, q):
                raise main.jobs.ProviderError("offline")

            def detail(self, i):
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
            self.assertEqual(await p.get_confirmations(), [])
            await p.set_setting("confirm_threshold", "50")
            await p.hltb_link_entry(games[0]["id"], {"id": 3, "name": "Alpha", "main_min": 1000, "extra_min": 0, "full_min": 2000})
            conf = await p.get_confirmations()
            self.assertEqual(len(conf), 1)
            g = await p.dismiss_confirmation(games[0]["id"])
            self.assertEqual(g["hltb_dismissed"], 1)
            self.assertEqual(await p.get_confirmations(), [])
            await p._unload()

        asyncio.run(run())


if __name__ == "__main__":
    unittest.main()
