import asyncio
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import hltb  # noqa: E402


def lib_entry(gid, name, main=None, extra=None, full=None):
    return types.SimpleNamespace(game_id=gid, game_name=name, main_story=main,
                                 main_extra=extra, completionist=full)


class FakeLibModule:
    """Imita o howlongtobeatpy sem rede."""

    def __init__(self, results=None, error=None, by_id=None):
        self.calls = []
        outer = self

        class HowLongToBeat:
            def __init__(self, min_similarity=0.0):
                outer.min_similarity = min_similarity

            async def async_search(self, name, similarity_case_sensitive=True):
                outer.calls.append((name, similarity_case_sensitive))
                if error:
                    raise error
                return results

            async def async_search_from_id(self, gid):
                if error:
                    raise error
                return by_id

        self.module = types.ModuleType("howlongtobeatpy")
        self.module.HowLongToBeat = HowLongToBeat


class HltbTest(unittest.TestCase):
    def tearDown(self):
        sys.modules.pop("howlongtobeatpy", None)

    def install(self, **kw):
        fake = FakeLibModule(**kw)
        sys.modules["howlongtobeatpy"] = fake.module
        return fake

    def test_sanitize_query(self):
        self.assertEqual(hltb.sanitize_query("Dragon Quest XI S – Definitive Edition"),
                         "Dragon Quest XI S - Definitive Edition")
        self.assertEqual(hltb.sanitize_query("Call of Duty® Modern Warfare 3 (2011) ™"),
                         "Call of Duty Modern Warfare 3")
        self.assertEqual(hltb.sanitize_query("  "), "")

    def test_entry_conversion_hours_to_minutes(self):
        e = hltb.entry_from_lib(lib_entry(7, "Hades", 21.5, 33.0, 95.25))
        self.assertEqual((e.id, e.main_min, e.extra_min, e.full_min), (7, 1290, 1980, 5715))
        e = hltb.entry_from_lib(lib_entry(8, "Sem tempos", None, -1, "x"))
        self.assertEqual((e.main_min, e.extra_min, e.full_min), (0, 0, 0))
        self.assertIsNone(hltb.entry_from_lib(lib_entry(-1, "Ruim")))
        self.assertIsNone(hltb.entry_from_lib(lib_entry(5, "")))

    def test_search_uses_library_without_similarity_floor(self):
        fake = self.install(results=[lib_entry(1, "Hades", 20), lib_entry(0, "inválido")])
        res = asyncio.run(hltb.LibraryProvider().search("Hades™"))
        self.assertEqual([r.name for r in res], ["Hades"])
        self.assertEqual(fake.calls, [("Hades", False)])
        self.assertEqual(fake.min_similarity, 0.0)

    def test_search_none_means_no_results_and_errors_become_provider_error(self):
        self.install(results=None)
        self.assertEqual(asyncio.run(hltb.LibraryProvider().search("x")), [])
        self.install(error=RuntimeError("sem rede"))
        with self.assertRaises(hltb.ProviderError) as cm:
            asyncio.run(hltb.LibraryProvider().search("x"))
        self.assertIn("sem rede", str(cm.exception))

    def test_missing_library_is_a_clear_error(self):
        sys.modules["howlongtobeatpy"] = None  # força ImportError
        with self.assertRaises(hltb.ProviderError) as cm:
            asyncio.run(hltb.LibraryProvider().search("x"))
        self.assertIn("indisponível", str(cm.exception))

    def test_detail(self):
        self.install(by_id=lib_entry(5, "Celeste", 8, 10, 25))
        e = asyncio.run(hltb.LibraryProvider().detail(5))
        self.assertEqual((e.name, e.main_min, e.full_min), ("Celeste", 480, 1500))
        self.install(by_id=None)
        self.assertIsNone(asyncio.run(hltb.LibraryProvider().detail(5)))


if __name__ == "__main__":
    unittest.main()
