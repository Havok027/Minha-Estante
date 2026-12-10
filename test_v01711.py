import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import analytics  # noqa: E402
import db  # noqa: E402
import estimate  # noqa: E402
import stats  # noqa: E402
import tagsjob  # noqa: E402


def data(cats, genres=()):
    return {"genres": [{"id": str(i), "description": f"G{i}"} for i in genres],
            "categories": [{"id": i, "description": f"C{i}"} for i in cats]}


class LiveTagsTest(unittest.TestCase):
    def live(self, cats, genres=()):
        return tagsjob.parse_tags(data(cats, genres))[1]

    def test_mmo_and_pvp_without_campaign_are_live(self):
        self.assertTrue(self.live([20]))
        self.assertTrue(self.live([], [20]))
        self.assertTrue(self.live([1, 36, 38]))  # PvP online + co-op, sem modo solo (ex.: Hunt)
        self.assertTrue(self.live([1, 49]))

    def test_campaign_coop_is_not_live(self):
        self.assertFalse(self.live([2, 1, 9, 38]))  # campanha + co-op online (ex.: Monster Hunter)
        self.assertFalse(self.live([2, 1, 36]))  # tem modo solo, mesmo com PvP
        self.assertFalse(self.live([1, 9, 38]))  # só co-op, sem PvP nem MMO: quem decide é o usuário
        self.assertFalse(self.live([2]))

    def test_live_service_is_not_a_tag_name(self):
        names, live = tagsjob.parse_tags(data([1, 36]))
        self.assertTrue(live)
        self.assertNotIn("Live service", names)


class ResetTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.path = os.path.join(self.dir, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        db.sync_steam(self.conn, [{"appid": 7, "name": "Jogo", "playtime_min": 100, "last_played": int(time.time())}])
        gid = db.list_games(self.conn)[0]["id"]
        self.conn.execute("INSERT INTO hours_log(day, game_id, minutes) VALUES('2026-12-01', ?, 60)", (gid,))
        self.conn.commit()

    def tearDown(self):
        self.conn.close()

    def hours(self):
        return self.conn.execute("SELECT COUNT(*) FROM hours_log").fetchone()[0]

    def test_progress_reset_keeps_hours(self):
        db.reset_all(self.conn)
        self.assertEqual(self.hours(), 1)
        self.assertEqual(db.list_games(self.conn), [])

    def test_full_reset_wipes_hours_and_sessions(self):
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(1, 1, 5)")
        db.reset_all(self.conn, wipe_hours=True)
        self.assertEqual(self.hours(), 0)
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM play_log").fetchone()[0], 0)
        self.assertEqual(stats.hours_series(db.hours_rows(self.conn), "all", time.time())["total"], 0)


class LiveHoursTest(unittest.TestCase):
    def test_live_minutes_are_split_in_the_chart(self):
        now = time.mktime((2026, 12, 9, 12, 0, 0, 0, 0, -1))
        rows = [{"day": "2026-12-03", "game_id": 1, "minutes": 120}, {"day": "2026-12-03", "game_id": 2, "minutes": 60},
                {"day": "2026-12-05", "game_id": 2, "minutes": 30}]
        d = analytics.hours_detail(rows, "month", now, 0, {1, 2}, {2})
        self.assertEqual(d["live_total"], 90)
        pt = {p["k"]: p for p in d["points"]}
        self.assertEqual((pt["2026-12-03"]["min"], pt["2026-12-03"]["live"]), (180, 60))
        s = stats.hours_series(rows, "month", now, None, {2})
        self.assertEqual(s["live_total"], 90)

    def test_dashboard_and_recap_count_live_apart(self):
        now = time.mktime((2026, 12, 9, 12, 0, 0, 0, 0, -1))
        games = [{"id": 1, "status": "live", "last_played": int(now), "playtime_min": 10},
                 {"id": 2, "status": "finished", "finished_at": int(now), "playtime_min": 10},
                 {"id": 3, "status": "playing", "last_played": int(now), "playtime_min": 10}]
        d = stats.dashboard(games, "month", {}, now)
        self.assertEqual((d["finished"], d["live"], d["counts"]["live"], d["counts"]["playing"]), (1, 1, 1, 1))
        self.assertEqual((d["ratio"]["live"], d["ratio"]["finished"], d["shelf"]), (1, 1, 3))
        r = analytics.recap(games, [], 2026, now)
        self.assertEqual((r["live"], r["playing"], r["finished"]), ([1], [3], [2]))


class DecideLiveTest(unittest.TestCase):
    def game(self, **kw):
        g = {"id": 1, "appid": 1, "name": "Hunt", "status": None, "playtime_min": 600, "last_played": 1_000_000,
             "added_at": 1, "purchased_at": 0, "live_hint": 1}
        g.update(kw)
        return g

    def test_hint_suggests_live_even_with_achievements(self):
        now = 1_000_000 + 3 * 86400
        c = estimate.candidates([self.game(ach_total=10, ach_unlocked=10)], 60, now)[0]
        self.assertEqual((c["suggestion"], c["rule"]), ("live", "live"))

    def test_abandoned_live_game_still_suggests_drop(self):
        now = 1_000_000 + 400 * 86400
        self.assertEqual(estimate.candidates([self.game(playtime_min=100)], 60, now)[0]["suggestion"], "dropped")

    def test_games_with_state_never_appear(self):
        for st in ("playing", "queue", "live", "finished", "dropped"):
            self.assertEqual(estimate.candidates([self.game(status=st, auto_status=1)], 60, 2_000_000), [], st)


class MigrationTest(unittest.TestCase):
    def test_idempotent(self):
        d = tempfile.mkdtemp()
        path = os.path.join(d, "t.db")
        db.init_db(path)
        conn = db.connect(path)
        db.sync_steam(conn, [{"appid": 3, "name": "Pvp", "playtime_min": 10, "last_played": 5}])
        db.save_tags(conn, 3, [], True)
        conn.execute("UPDATE games SET status='playing'")
        conn.execute("DELETE FROM settings WHERE key='live_status_migrated'")  # banco de uma versão antiga
        conn.commit()
        db.init_db(path)  # primeira passada: migra
        self.assertEqual(db.list_games(conn)[0]["status"], "live")
        db.set_status(conn, db.list_games(conn)[0]["id"], "playing")
        db.init_db(path)  # segunda passada: não mexe mais
        self.assertEqual(db.list_games(conn)[0]["status"], "playing")
        conn.close()


if __name__ == "__main__":
    unittest.main()
