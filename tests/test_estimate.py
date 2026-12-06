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

    def test_candidates_only_open_played_and_not_ignored(self):
        base = {"playtime_min": 2400, "last_played": NOW - 90 * DAY, "hltb_main_min": 2400,
                "hltb_dismissed": 0, "status": None}
        games = [
            {"id": 1, **base},
            {"id": 2, **base, "status": "finished"},
            {"id": 3, **base, "status": "dropped"},
            {"id": 4, **base, "hltb_dismissed": 1},
            {"id": 5, **base, "playtime_min": 20},
        ]
        out = estimate.candidates(games, 60, NOW)
        self.assertEqual([c["id"] for c in out], [1])
        self.assertEqual(out[0]["suggestion"], "finished")

    def test_candidate_suggestions(self):
        def g(i, played, idle, main=0, ach=None):
            d = {"id": i, "status": None, "playtime_min": played, "last_played": NOW - idle * DAY,
                 "hltb_main_min": main, "hltb_dismissed": 0}
            if ach:
                d["ach_total"], d["ach_unlocked"] = ach
            return d

        games = [
            g(1, 600, 20),                 # jogado há 20 dias, sem HLTB -> jogando
            g(2, 120, 500),                # parado há mais de 1 ano -> desisti
            g(3, 2400, 120, main=2400),    # passou do tempo da história -> zerei
            g(4, 300, 200),                # sem sinal
            g(5, 300, 200, ach=(20, 18)),  # 90% das conquistas -> zerei
        ]
        by = {c["id"]: c for c in estimate.candidates(games, 60, NOW)}
        self.assertEqual(
            {i: by[i]["suggestion"] for i in by},
            {1: "playing", 2: "dropped", 3: "finished", 4: None, 5: "finished"},
        )
        self.assertEqual(by[5]["ach_pct"], 90)
        self.assertIsNone(by[1]["confidence"])
        order = [c["id"] for c in estimate.candidates(games, 60, NOW)]
        self.assertEqual(order, [5, 3, 1, 2, 4])  # zerei > jogando > desisti > sem sugestão
        self.assertEqual(
            {c["id"]: c["suggestion"] for c in estimate.candidates(games, 101, NOW)}[3], None
        )


if __name__ == "__main__":
    unittest.main()
