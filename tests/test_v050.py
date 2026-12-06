import base64
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402
import media  # noqa: E402


class V050Test(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "estante.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        db.sync_steam(self.conn, [{"appid": 7, "name": "A", "playtime_min": 10, "last_played": 1}])
        self.gid = db.list_games(self.conn)[0]["id"]

    def tearDown(self):
        self.conn.close()
        self.dir.cleanup()

    def test_review_roundtrip_and_validation(self):
        self.assertIsNone(db.get_review(self.conn, self.gid))
        out = db.save_review(self.conn, self.gid, {"graficos": [2], "publico": [2, 0, 2]})
        self.assertEqual(out, {"graficos": [2], "publico": [0, 2]})
        self.assertEqual(db.get_review(self.conn, self.gid), out)
        with self.assertRaises(ValueError):
            db.save_review(self.conn, self.gid, {"x": "texto"})
        with self.assertRaises(ValueError):
            db.save_review(self.conn, 9999, {})

    def test_personal_note(self):
        out = db.save_review(self.conn, self.gid, {"nota": [7], "_note": "  curti muito  "})
        self.assertEqual(out["_note"], "curti muito")
        self.assertEqual(db.save_review(self.conn, self.gid, {"_note": "   "}), {})
        with self.assertRaises(ValueError):
            db.save_review(self.conn, self.gid, {"_note": 5})

    def test_review_survives_reset(self):
        db.save_review(self.conn, self.gid, {"nota": [7]})
        db.reset_all(self.conn)
        db.sync_steam(self.conn, [{"appid": 7, "name": "A", "playtime_min": 10, "last_played": 1}])
        new_id = db.list_games(self.conn)[0]["id"]
        self.assertEqual(db.get_review(self.conn, new_id), {"nota": [7]})

    def test_video_chunks(self):
        folder = os.path.join(self.dir.name, "v")
        p = media.write_chunk(folder, "Jogo: Teste/1", 0, base64.b64encode(b"abc").decode())
        media.write_chunk(folder, "Jogo: Teste/1", 1, base64.b64encode(b"def").decode())
        self.assertTrue(p.endswith(".webm"))
        self.assertEqual(open(p, "rb").read(), b"abcdef")
        self.assertNotIn("/", os.path.basename(p))


if __name__ == "__main__":
    unittest.main()
