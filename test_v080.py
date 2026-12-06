import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import db  # noqa: E402
import media  # noqa: E402
import sgdb  # noqa: E402


def _grid(i, host="cdn2.steamgriddb.com"):
    return {"id": i, "url": f"https://{host}/grid/{i}.png", "thumb": f"https://{host}/thumb/{i}.png",
            "width": 600, "height": 900}


class SgdbTest(unittest.TestCase):
    def test_safe_cover_url(self):
        self.assertIsNotNone(sgdb.safe_cover_url("https://cdn2.steamgriddb.com/grid/a.png"))
        self.assertIsNone(sgdb.safe_cover_url("http://cdn2.steamgriddb.com/grid/a.png"))
        self.assertIsNone(sgdb.safe_cover_url("https://evil.com/steamgriddb.com/a.png"))
        self.assertIsNone(sgdb.safe_cover_url("https://notsteamgriddb.com/a.png"))
        self.assertIsNone(sgdb.safe_cover_url(None))

    def test_find_by_appid_then_name(self):
        calls = []

        def fetch(url, key):
            calls.append(url)
            if "/grids/steam/" in url:
                return {"success": True, "data": []}
            if "/search/autocomplete/" in url:
                return {"success": True, "data": [{"id": 7, "name": "PEAK"}]}
            return {"success": True, "data": [_grid(1), _grid(2, "evil.com")]}

        r = sgdb.find("k", 123, "PEAK", None, fetch)
        self.assertEqual(r["game"], "PEAK")
        self.assertEqual(len(r["grids"]), 1)  # a capa de host estranho é descartada
        self.assertTrue(calls[0].startswith(sgdb.API + "/grids/steam/123"))

    def test_manual_query_skips_appid(self):
        urls = []

        def fetch(url, key):
            urls.append(url)
            if "/search/" in url:
                return {"success": True, "data": [{"id": 9, "name": "X"}]}
            return {"success": True, "data": [_grid(3)]}

        sgdb.find("k", 123, "Y", "Outro nome", fetch)
        self.assertFalse(any("/grids/steam/" in u for u in urls))

    def test_no_key(self):
        with self.assertRaises(sgdb.SgdbError):
            sgdb.find("", None, "X", None, lambda u, k: {})


class CoverDbTest(unittest.TestCase):
    def test_set_and_clear_cover(self):
        path = os.path.join(tempfile.mkdtemp(), "t.db")
        db.init_db(path)

        def work(conn):
            g = db.add_manual(conn, "Jogo", "emulator", "finished")
            self.assertEqual(g["status"], "finished")
            self.assertIsNotNone(g["finished_at"])
            self.assertIsNone(g["cover_url"])
            g = db.set_cover(conn, g["id"], "https://cdn2.steamgriddb.com/grid/1.png")
            self.assertTrue(g["cover_url"].endswith("1.png"))
            g = db.set_cover(conn, g["id"], None)
            self.assertIsNone(g["cover_url"])
            db.set_setting(conn, "sgdb_key", "abc")
            self.assertEqual(db.get_settings(conn)["sgdb_key"], "abc")

        db.run(path, work)


class VideosDirTest(unittest.TestCase):
    def test_default_override_and_xdg(self):
        home = tempfile.mkdtemp()
        self.assertEqual(media.videos_dir(home), os.path.join(home, "Videos"))
        self.assertEqual(media.videos_dir(home, "/mnt/sd/Clips"), "/mnt/sd/Clips")
        os.makedirs(os.path.join(home, ".config"))
        with open(os.path.join(home, ".config", "user-dirs.dirs"), "w") as f:
            f.write('XDG_VIDEOS_DIR="$HOME/Filmes"\n')
        self.assertEqual(media.videos_dir(home), os.path.join(home, "Filmes"))


if __name__ == "__main__":
    unittest.main()
