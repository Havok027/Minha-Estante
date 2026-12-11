import os
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402
import stats  # noqa: E402

SID = "76561198000000001"


def month_ts(y, m, d=15):
    return int(time.mktime((y, m, d, 12, 0, 0, 0, 0, -1)))


class DroppedMonthTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def game(self, name, last_played):
        g = db.add_manual(self.conn, name, "steam", None)
        self.conn.execute("UPDATE games SET last_played=? WHERE id=?", (last_played, g["id"]))
        self.conn.commit()
        return g["id"]

    def test_desisti_vai_para_o_mes_da_ultima_sessao(self):
        gid = self.game("A", month_ts(2026, 8))
        g = db.set_status(self.conn, gid, "dropped")
        self.assertEqual(g["dropped_at"], month_ts(2026, 8))
        now = month_ts(2026, 12)
        games = db.list_games(self.conn)
        self.assertEqual(stats.ratio(games, "month", now)["dropped"], 0)  # dezembro não conta
        self.assertEqual(stats.ratio(games, "month", month_ts(2026, 8, 20))["dropped"], 1)
        self.assertEqual(stats.ratio(games, "year", now)["dropped"], 1)

    def test_nunca_jogado_usa_o_dia_da_escolha(self):
        gid = self.game("B", 0)
        g = db.set_status(self.conn, gid, "dropped")
        self.assertAlmostEqual(g["dropped_at"], time.time(), delta=5)

    def test_migracao_corrige_quem_ja_estava_em_desisti(self):
        gid = self.game("C", month_ts(2026, 3))
        self.conn.execute("UPDATE games SET status='dropped', dropped_at=? WHERE id=?", (month_ts(2026, 12), gid))
        self.conn.execute("DELETE FROM settings WHERE key='dropped_lastplay_migrated'")
        self.conn.commit()
        self.conn.close()
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        self.assertEqual(db.get_game(self.conn, gid)["dropped_at"], month_ts(2026, 3))
        db.init_db(self.path)  # só roda uma vez
        self.conn.execute("UPDATE games SET dropped_at=? WHERE id=?", (month_ts(2026, 12), gid))
        self.conn.commit()
        db.init_db(self.path)
        self.assertEqual(db.get_game(self.conn, gid)["dropped_at"], month_ts(2026, 12))


class WishlistTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def net(self, url, headers=None):
        if "GetWishlist" in url:
            return {"response": {"items": [
                {"appid": 30, "priority": 0, "date_added": 100},
                {"appid": 10, "priority": 2, "date_added": 50},
                {"appid": 20, "priority": 1, "date_added": 10},
                {"appid": 20, "priority": 1, "date_added": 10},
            ]}}
        if "GetItems" in url:
            return {"response": {"store_items": [{"appid": 10, "name": "Dez"}, {"id": 20, "name": "Vinte"}]}}
        if "api.gg.deals" in url:
            return {"success": True, "data": {"220": {"title": "HL2", "url": "https://gg.deals/game/hl2/", "prices": {"currentRetail": "9.9", "currency": "BRL"}}}}
        raise AssertionError(url)

    def test_ordem_por_prioridade_e_sem_repetidos(self):
        self.assertEqual(dream.fetch_wishlist(SID, self.net), [20, 10, 30])
        with self.assertRaises(dream.DreamError):
            dream.fetch_wishlist("abc", self.net)

    def test_lista_privada_vem_vazia(self):
        self.assertEqual(dream.fetch_wishlist(SID, lambda u, h=None: {"response": {}}), [])

    def test_nomes_em_lote(self):
        self.assertEqual(dream.fetch_names([10, 20, 30], "br", self.net), {10: "Dez", 20: "Vinte"})

    def test_importa_so_o_que_falta_e_respeita_removidos(self):
        ids = dream.fetch_wishlist(SID, self.net)
        todo = dream.pending_ids(self.conn, ids)
        self.assertEqual(todo, [20, 10, 30])
        self.assertEqual(dream.import_wishlist(self.conn, todo, dream.fetch_names(todo, "br", self.net)), 3)
        names = {i["appid"]: i["name"] for i in dream.list_items(self.conn)}
        self.assertEqual((names[10], names[20], names[30]), ("Dez", "Vinte", "App 30"))
        self.assertEqual(dream.pending_ids(self.conn, ids), [])  # nada novo
        dream.remove(self.conn, 10)  # removido por você: a importação automática não traz de volta
        self.assertEqual(dream.pending_ids(self.conn, ids), [])
        self.assertEqual(dream.pending_ids(self.conn, ids, manual=True), [10])  # a manual perdoa
        # nome provisório é completado quando a loja responde
        dream.import_wishlist(self.conn, [], {30: "Trinta"})
        self.assertEqual({i["appid"]: i["name"] for i in dream.list_items(self.conn)}[30], "Trinta")

    def test_limite_de_100(self):
        ids = list(range(1, 151))
        todo = dream.pending_ids(self.conn, ids)
        self.assertEqual(len(todo), dream.MAX_ITEMS)

    def test_testar_chave(self):
        self.assertEqual(dream.test_key("", "br", self.net), {"ok": False, "error": "no_key"})
        r = dream.test_key("abc", "br", self.net)
        self.assertTrue(r["ok"] and r["found"])

        def bad(url, headers=None):
            raise dream.DreamError("bad_key")

        self.assertEqual(dream.test_key("abc", "br", bad), {"ok": False, "error": "bad_key"})

    def test_status_da_ultima_atualizacao(self):
        self.assertEqual(dream.last_ok(self.conn), 0)
        dream.add(self.conn, 220, "HL2")
        dream.save_prices(self.conn, {220: dream.merge({"retail": 9.9, "url": "https://gg.deals/game/hl2/"}, None)})
        self.assertGreater(dream.last_ok(self.conn), 0)
        dream.mark_error(self.conn, [220], "bad_key")
        self.assertEqual(dream.last_ok(self.conn), 0)  # com erro, não conta como conectado

    def test_main_ligado(self):
        src = open(os.path.join(ROOT, "main.py"), encoding="utf8").read()
        for k in ("async def dream_test", "async def dream_import", '"last_ok"'):
            self.assertIn(k, src)


if __name__ == "__main__":
    unittest.main()
