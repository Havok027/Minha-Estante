import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import covers  # noqa: E402
import db  # noqa: E402
import estimate  # noqa: E402
import sgdb  # noqa: E402

DAY = 86400
JPG = b"\xff\xd8\xff123"


def item(appid, minutes=0, last=0, bought=0):
    return {"appid": appid, "name": f"J{appid}", "playtime_min": minutes, "last_played": last, "purchased": bought}


class AutoRulesTest(unittest.TestCase):
    def setUp(self):
        self.path = os.path.join(tempfile.mkdtemp(), "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        self.now = int(time.time())
        self.conn.executemany(
            "INSERT OR IGNORE INTO tags(appid, names, live, checked_at) VALUES(?, '[]', 0, 0)", [(i,) for i in range(1, 11)]
        )  # tags já lidas: o filtro automático espera por elas
        self.conn.commit()

    def tearDown(self):
        self.conn.close()

    def by(self):
        return {g["appid"]: g for g in db.list_games(self.conn)}

    def test_priorities(self):
        n = self.now
        db.sync_steam(self.conn, [
            item(1, 20, n, n - 2 * DAY),      # novo e aberto
            item(2, 0, 0, n - 2 * DAY),       # novo sem abrir
            item(3, 90, n - 400 * DAY),       # parado há mais de 1 ano
            item(4, 0, 0, n - 400 * DAY),     # nunca aberto há mais de 1 ano
            item(5, 90, 0),                   # sem datas: não mexe
            item(6),                          # primeira importação sem datas: não é novo
        ])
        got = {a: g["status"] for a, g in self.by().items()}
        self.assertEqual(got, {1: "playing", 2: "queue", 3: None, 4: None, 5: None, 6: None})
        cards = {c["id"]: c for c in estimate.candidates(db.list_games(self.conn))}
        for appid, hidden in ((3, False), (4, True)):
            c = cards[self.by()[appid]["id"]]
            self.assertEqual((c["suggestion"], c["rule"], c["auto"]), ("dropped", "dropped", hidden))

    def test_manual_choice_and_done_are_kept(self):
        old = self.now - 400 * DAY
        db.sync_steam(self.conn, [item(1, 90, old)])
        gid = self.by()[1]["id"]
        for status in (None, "finished", "platinum"):
            db.set_status(self.conn, gid, status)
            db.apply_recent_playing(self.conn)
            self.assertEqual(self.by()[1]["status"], status)

    def test_rule_can_be_disabled(self):
        db.set_setting(self.conn, "auto_off", "queue")
        db.sync_steam(self.conn, [item(1, 0, 0, self.now - DAY)])
        self.assertIsNone(self.by()[1]["status"])

    def test_old_auto_dropped_is_restored_but_manual_is_kept(self):
        db.sync_steam(self.conn, [item(1, 90, self.now - 400 * DAY), item(2, 90, self.now - 400 * DAY)])
        db.set_status(self.conn, self.by()[2]["id"], "dropped")
        self.conn.execute("UPDATE games SET status='dropped', auto_status=1 WHERE appid=1")
        self.conn.commit()
        db.init_db(self.path)
        self.assertEqual((self.by()[1]["status"], self.by()[2]["status"]), (None, "dropped"))

    def test_first_session_counts_for_queue(self):
        db.sync_steam(self.conn, [item(1, 0, 0, self.now - DAY)])
        time.sleep(1.1)
        db.sync_steam(self.conn, [item(1, 130, int(time.time()), self.now - DAY)])
        self.assertEqual(self.by()[1]["status"], "playing")

    def test_game_with_state_leaves_candidates(self):
        db.sync_steam(self.conn, [item(1, 0, 0, self.now - DAY)])
        self.assertEqual(self.by()[1]["status"], "queue")  # o filtro automático já decidiu
        self.assertEqual(estimate.candidates(db.list_games(self.conn)), [])  # então não volta em Para decidir


class CoverTest(unittest.TestCase):
    GAME = {"id": 1, "appid": 10, "name": "Jogo: Subtítulo", "cover_url": None}

    def fetch_json(self, url, key):
        if "autocomplete" in url:
            if "%3A" in url:
                return {"data": []}
            return {"data": [{"id": 1, "name": "Outro"}, {"id": 2, "name": "JOGO"}]}
        self.assertIn("/grids/game/2?dimensions=600x900", url)
        u = "https://cdn2.steamgriddb.com/"
        return {"data": [{"url": u + "a.jpg", "thumb": u + "t.jpg"}]}

    def test_fallback_and_offline_cache(self):
        folder = tempfile.mkdtemp()
        got = covers.get(folder, self.GAME, "k", lambda u: JPG if u.endswith("t.jpg") else None, self.fetch_json)
        self.assertTrue(got.startswith("data:image/jpeg"))
        self.assertEqual(covers.get(folder, self.GAME, "", lambda u: None), got)

    def test_cdn_first_without_key(self):
        urls = []
        covers.get(tempfile.mkdtemp(), self.GAME, "", lambda u: urls.append(u) or JPG)
        self.assertEqual(urls, [covers.CDN.format(10)])

    def test_short_term_is_not_searched(self):
        self.assertEqual(sgdb.search("ab", "k", lambda u, k: self.fail()), [])


if __name__ == "__main__":
    unittest.main()
