import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import estimate  # noqa: E402

DAY = 86400
NOW = 1_800_000_000


class EstimateTest(unittest.TestCase):
    def test_normalize(self):
        self.assertEqual(estimate.normalize_name("The Witcher® 3: Wild Hunt – Game of the Year Edition"),
                         "witcher 3 wild hunt")
        self.assertEqual(estimate.normalize_name("Pokémon Café"), "pokemon cafe")
        self.assertEqual(estimate.normalize_name("Marvel's Spider-Man Remastered"), "marvels spider man")

    def test_similarity_and_best_match(self):
        cands = [
            {"id": 1, "name": "Hades II"},
            {"id": 2, "name": "Hades"},
            {"id": 3, "name": "Hadestown"},
        ]
        m, score = estimate.best_match("HADES", cands)
        self.assertEqual(m["id"], 2)
        self.assertEqual(score, 1.0)
        m, _ = estimate.best_match("Totally Different Game", cands)
        self.assertIsNone(m)
        m, _ = estimate.best_match("Elden Ring", [{"id": 9, "name": "Elden Ring: Shadow of the Erdtree"}], 0.9)
        self.assertIsNone(m)

    def test_estimate_curve(self):
        old = NOW - 90 * DAY
        self.assertIsNone(estimate.estimate(0, 600, old, NOW))
        self.assertIsNone(estimate.estimate(600, 0, old, NOW))
        low = estimate.estimate(300, 600, old, NOW)["confidence"]
        mid = estimate.estimate(600, 600, old, NOW)["confidence"]
        high = estimate.estimate(780, 600, old, NOW)["confidence"]
        self.assertLess(low, mid)
        self.assertLess(mid, high)
        self.assertGreaterEqual(high, 90)
        self.assertLess(low, 10)

    def test_recent_play_lowers_confidence(self):
        recent = estimate.estimate(660, 600, NOW - 1 * DAY, NOW)["confidence"]
        idle = estimate.estimate(660, 600, NOW - 90 * DAY, NOW)["confidence"]
        self.assertLess(recent, idle)

    def test_suggest_never_includes_closed_dismissed_or_unknown(self):
        base = {"playtime_min": 2400, "last_played": NOW - 90 * DAY, "hltb_main_min": 2400,
                "hltb_dismissed": 0, "status": None}
        games = [
            {"id": 1, **base},
            {"id": 2, **base, "status": "finished"},
            {"id": 3, **base, "status": "dropped"},
            {"id": 4, **base, "hltb_dismissed": 1},
            {"id": 5, **base, "hltb_main_min": 0},
            {"id": 6, **base, "playtime_min": 30},
            {"id": 7, **base, "status": "playing", "playtime_min": 3600},
        ]
        out = estimate.suggest(games, 60, NOW)
        self.assertEqual([x["id"] for x in out], [7, 1])
        self.assertEqual(estimate.suggest(games, 101, NOW), [])


if __name__ == "__main__":
    unittest.main()
