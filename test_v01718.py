import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
import media  # noqa: E402

NOW = time.mktime((2026, 12, 8, 12, 0, 0, 0, 0, -1))
TS = int(NOW)


class RecapLiveHoursTest(unittest.TestCase):
    def test_live_uses_total_playtime(self):
        games = [
            {"id": 1, "status": "live", "playtime_min": 6000, "last_played": TS, "tags_json": "[]"},
            {"id": 2, "status": "playing", "playtime_min": 900, "last_played": TS, "tags_json": "[]"},
        ]
        rows = [{"day": "2026-12-07", "game_id": 2, "minutes": 60}]
        r = analytics.recap(games, rows, 2026, NOW)
        self.assertEqual((r["hours"]["live"], r["hours"]["playing"]), (6000, 60))
        self.assertEqual(r["game_min"], {"1": 6000, "2": 60})


class MusicListTest(unittest.TestCase):
    def test_lists_audio_in_common_folders(self):
        home = tempfile.mkdtemp()
        for rel in ("Music/b.mp3", "Music/sub/a.MP3", "Downloads/c.ogg", "Downloads/nota.txt", "Music/.oculta/x.mp3", "Outros/z.mp3"):
            p = os.path.join(home, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "wb") as f:
                f.write(b"123")
        names = [f["name"] for f in media.list_music_files(home)]
        self.assertEqual(names, ["a.MP3", "b.mp3", "c.ogg"])
        self.assertEqual(media.list_music_files(tempfile.mkdtemp()), [])


if __name__ == "__main__":
    unittest.main()
