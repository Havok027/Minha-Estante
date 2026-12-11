import os
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402

TODAY = lambda: time.strftime("%Y-%m-%d")  # noqa: E731


class HoursRetroTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        path = os.path.join(self.tmp.name, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def sync(self, minutes, recent=None, last=None):
        item = {"appid": 892970, "name": "Valheim", "playtime_min": minutes, "last_played": last or int(time.time())}
        if recent is not None:
            item["recent_min"] = recent
        db.sync_steam(self.conn, [item])

    def logged(self):
        return sum(r["minutes"] for r in db.hours_rows(self.conn, 30))

    def test_limite_puro(self):
        self.assertEqual(db.loggable_minutes(900, 60), 60)
        self.assertEqual(db.loggable_minutes(40, 60), 40)
        self.assertEqual(db.loggable_minutes(900, -1), 900)  # campo ausente: como antes
        self.assertEqual(db.loggable_minutes(900, 0), 0)  # nada nas duas semanas: tudo retroativo

    def test_salto_retroativo_nao_entra_no_dia(self):
        self.sync(60, recent=60)
        self.sync(960, recent=80)  # +15 h de uma vez, mas a Steam só viu 80 min em duas semanas
        self.assertLessEqual(self.logged(), 80 + db.TRIM_TOL_MIN)

    def test_sessao_normal_continua_inteira(self):
        self.sync(60, recent=60)
        self.sync(150, recent=150)
        self.assertEqual(self.logged(), 90)

    def test_corrige_horas_ja_gravadas(self):
        self.sync(60, recent=60)
        gid = self.conn.execute("SELECT id FROM games").fetchone()["id"]
        self.conn.execute("INSERT INTO hours_log(day, game_id, minutes) VALUES(?, ?, 900)", (TODAY(), gid))
        self.conn.commit()
        self.sync(960, recent=80)
        self.assertEqual(self.logged(), 80 + db.TRIM_TOL_MIN)

    def test_sem_campo_nada_muda(self):
        self.sync(60)
        self.sync(960)
        self.assertEqual(self.logged(), 900)

    def test_api_manda_menos_um_sem_campo(self):
        src = open(os.path.join(ROOT, "src", "api.ts"), encoding="utf8").read()
        self.assertIn("minutes_playtime_last_two_weeks == null ? -1", src)


if __name__ == "__main__":
    unittest.main()
