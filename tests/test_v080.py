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
        self.assertTrue(calls[0].startswith(sgdb.API + "/search/autocomplete/PEAK"))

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


class VideoManagerTest(unittest.TestCase):
    def test_thumb_list_delete(self):
        import base64
        folder = os.path.join(tempfile.mkdtemp(), "v")
        os.makedirs(folder)
        media.write_chunk(folder, "Meu Jogo", 0, base64.b64encode(b"abc").decode(), None, "mp4")
        media.save_thumb(folder, "Meu Jogo", base64.b64encode(b"jpg").decode())
        vids = media.list_videos(folder)
        self.assertEqual(len(vids), 1)
        self.assertEqual(vids[0]["file"], "Meu_Jogo.mp4")
        self.assertTrue(vids[0]["thumb"].startswith("data:image/jpeg"))
        r = media.read_chunk(folder, "Meu_Jogo.mp4", 1, 5)
        self.assertEqual(base64.b64decode(r["data"]), b"bc")
        self.assertEqual(r["size"], 3)
        with self.assertRaises(ValueError):
            media.read_chunk(folder, "../x.mp4", 0)
        with self.assertRaises(ValueError):
            media.delete_video(folder, "../x.mp4")
        with self.assertRaises(ValueError):
            media.delete_video(folder, "a.txt")
        self.assertTrue(media.delete_video(folder, "Meu_Jogo.mp4"))
        self.assertEqual(media.list_videos(folder), [])
        self.assertFalse(os.path.exists(os.path.join(folder, ".thumbs", "Meu_Jogo.jpg")))


class PhoneMp4Test(unittest.TestCase):
    def _setup(self):
        folder = tempfile.mkdtemp()
        with open(os.path.join(folder, "Jogo.webm"), "wb") as f:
            f.write(b"webm")
        return folder

    def test_no_ffmpeg_keeps_file(self):
        folder = self._setup()
        old = media.find_ffmpeg
        media.find_ffmpeg = lambda: None
        try:
            r = media.to_phone_mp4(folder, "Jogo", "webm")
        finally:
            media.find_ffmpeg = old
        self.assertFalse(r["converted"])
        self.assertEqual(r["reason"], "no_ffmpeg")
        self.assertTrue(os.path.exists(os.path.join(folder, "Jogo.webm")))

    def test_converts_and_replaces(self):
        folder = self._setup()

        class R:
            returncode = 0

        def fake(cmd, **kw):
            with open(cmd[-1], "wb") as f:
                f.write(b"mp4data")
            return R()

        r = media.to_phone_mp4(folder, "Jogo", "webm", ffmpeg="/x/ffmpeg", run=fake)
        self.assertTrue(r["converted"])
        self.assertEqual(r["file"], "Jogo.mp4")
        self.assertFalse(os.path.exists(os.path.join(folder, "Jogo.webm")))
        self.assertTrue(os.path.exists(os.path.join(folder, "Jogo.mp4")))


if __name__ == "__main__":
    unittest.main()
