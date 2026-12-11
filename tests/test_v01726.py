import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402


class BatchUpdateTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.a = db.add_manual(self.conn, "A", "steam", "queue")["id"]
        self.b = db.add_manual(self.conn, "B", "steam", "platinum")["id"]
        self.c = db.add_manual(self.conn, "C", "switch", None)["id"]

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def status(self, gid):
        return db.get_game(self.conn, gid)["status"]

    def test_estado_e_plataforma(self):
        out = db.batch_update(self.conn, [self.a, self.c, self.a, "x", -3], {"status": "playing", "platform": "emulator"})
        self.assertEqual(sorted(g["id"] for g in out), sorted([self.a, self.c]))
        for gid in (self.a, self.c):
            g = db.get_game(self.conn, gid)
            self.assertEqual((g["status"], g["platform"], g["auto_status"]), ("playing", "emulator", 0))

    def test_zerei_nao_rebaixa_platinado(self):
        db.batch_update(self.conn, [self.a, self.b], {"status": "finished"})
        self.assertEqual(self.status(self.a), "finished")
        self.assertEqual(self.status(self.b), "platinum")

    def test_tirar_da_estante(self):
        out = db.batch_update(self.conn, [self.a, self.b], {"off_shelf": True})
        self.assertEqual(len(out), 2)
        for g in out:
            self.assertIsNone(g["status"])
            self.assertTrue(g["hltb_dismissed"])

    def test_invalido_nao_grava_nada(self):
        with self.assertRaises(ValueError):
            db.batch_update(self.conn, [self.a], {"status": "xyz"})
        with self.assertRaises(ValueError):
            db.batch_update(self.conn, [self.a], {"platform": "dreamcast"})
        self.assertEqual(self.status(self.a), "queue")
        self.assertEqual(db.batch_update(self.conn, [self.a], {}), [])
        self.assertEqual(db.batch_update(self.conn, [], {"status": "live"}), [])

    def test_limite(self):
        self.assertEqual(len(db._batch_ids(range(1, 5000))), db.BATCH_MAX)

    def test_main_async(self):
        src = open(os.path.join(ROOT, "main.py"), encoding="utf8").read()
        self.assertIn("async def batch_update", src)


if __name__ == "__main__":
    unittest.main()
