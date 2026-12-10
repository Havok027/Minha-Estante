import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402

NOW = time.mktime((2026, 12, 8, 12, 0, 0, 0, 0, -1))
TS = int(NOW)


def game(gid, status, minutes, **extra):
    return {"id": gid, "status": status, "playtime_min": minutes, "tags_json": "[]", **extra}


class RecapHoursTest(unittest.TestCase):
    def test_after_reset_uses_total_playtime(self):
        # depois de reiniciar o progresso, o histórico do ano só tem minutos recentes
        games = [
            game(1, "platinum", 3000, finished_at=TS),
            game(2, "finished", 1200, finished_at=TS),
            game(3, "playing", 5000, last_played=TS),
        ]
        rows = [{"day": "2026-12-07", "game_id": 1, "minutes": 20}, {"day": "2026-12-07", "game_id": 3, "minutes": 90}]
        r = analytics.recap(games, rows, 2026, NOW)
        self.assertEqual(r["hours"], {"platinum": 3000, "finished": 1200, "playing": 90, "live": 0})
        self.assertEqual(r["minutes"], 3000 + 1200 + 90)
        self.assertEqual(r["game_min"], {"1": 3000, "2": 1200, "3": 90})
        self.assertEqual([x["id"] for x in r["top"]], [1, 2, 3])

    def test_log_wins_when_bigger_and_orphans_ignored(self):
        games = [game(1, "finished", 100, finished_at=TS)]
        rows = [{"day": "2026-05-01", "game_id": 1, "minutes": 150}, {"day": "2026-05-01", "game_id": -7, "minutes": 999}]
        r = analytics.recap(games, rows, 2026, NOW)
        self.assertEqual((r["hours"]["finished"], r["minutes"]), (150, 150))


if __name__ == "__main__":
    unittest.main()
