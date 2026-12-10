import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import db  # noqa: E402


class DecideWindowTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        path = os.path.join(self.tmp, "t.db")
        db.init_db(path)
        self.conn = db.connect(path)
        self.a = db.add_manual(self.conn, "A", "steam")["id"]
        self.conn.execute("UPDATE games SET appid=1001 WHERE id=?", (self.a,))
        self.conn.commit()

    def test_ignore_goes_only_to_library(self):
        db.set_status(self.conn, self.a, "playing")
        self.conn.execute("UPDATE games SET auto_status=1 WHERE id=?", (self.a,))
        self.conn.commit()
        g = db.dismiss_candidate(self.conn, self.a)
        self.assertIsNone(g["status"])
        self.assertEqual(g["hltb_dismissed"], 1)

    def test_ignore_keeps_manual_status(self):
        db.set_status(self.conn, self.a, "finished")
        self.assertEqual(db.dismiss_candidate(self.conn, self.a)["status"], "finished")

    def test_ignored_not_moved_back_by_recent_play(self):
        db.dismiss_candidate(self.conn, self.a)
        now = int(time.time())
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(?,?,?)", (self.a, now, 300))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, now), [])
        self.assertIsNone(db.get_game(self.conn, self.a)["status"])

    def test_live_is_a_status_and_tags_only_suggest(self):
        db.save_tags(self.conn, 1001, ["MMO"], True)
        g = db.get_game(self.conn, self.a)
        self.assertEqual((g["live_hint"], g["is_live"]), (1, 0))  # as tags sugerem, mas não decidem
        g = db.set_status(self.conn, self.a, "live")
        self.assertEqual((g["status"], g["is_live"], g["finished_at"]), ("live", 1, None))
        self.assertEqual(db.set_status(self.conn, self.a, "finished")["is_live"], 0)  # zerado não é live service

    def test_live_status_is_never_moved_by_the_filter(self):
        db.set_status(self.conn, self.a, "live")
        now = int(time.time())
        self.conn.execute("INSERT INTO play_log(game_id, ts, minutes) VALUES(?,?,?)", (self.a, now, 300))
        self.conn.commit()
        self.assertEqual(db.apply_recent_playing(self.conn, now), [])
        self.assertEqual(db.get_game(self.conn, self.a)["status"], "live")


class DecideSourceTest(unittest.TestCase):
    def src(self, name):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        return open(os.path.join(root, "src", name), encoding="utf-8").read()

    def test_live_is_a_status_button_not_a_toggle(self):
        src = self.src("ConfirmList.tsx")
        self.assertIn('"live", "dropped"]', src)  # Live service é um botão de estado como os outros
        self.assertNotIn("changeLive", src)
        self.assertNotIn("LiveSwitch", self.src("GameWindow.tsx"))

    def test_filter_survives_apply_and_resets_when_empty(self):
        src = self.src("ConfirmList.tsx")
        self.assertIn("if (shown && items.length === 0) cancel()", src)  # reseta só quando acaba
        self.assertIn("if (shown) setSel([])", src)  # aplicar não derruba o filtro
        self.assertIn("g.status === null && !g.hltb_dismissed", src)  # quem já tem estado não aparece

    def test_select_all_button(self):
        src = self.src("ConfirmList.tsx")
        self.assertIn('t("select_all")', src)
        self.assertIn("startWith(items.map((x) => x.g.id))", src)


class V01711SourceTest(unittest.TestCase):
    def src(self, name):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        return open(os.path.join(root, "src", name), encoding="utf-8").read()

    def test_tab_names(self):
        i18n = self.src("i18n.tsx")
        for name in ("Painel", "Sala de decisão", "Minha coleção", "Baú"):
            self.assertIn(name, i18n)
        self.assertNotIn("Para decidir", i18n)

    def test_two_reset_buttons(self):
        a = self.src("Actions.tsx")
        self.assertIn("resetAll(false)", a)
        self.assertIn("resetAll(true)", a)

    def test_qam_settings_at_the_bottom(self):
        q = self.src("QamPanel.tsx")
        self.assertIn("openSettings", q)
        self.assertLess(q.index('a.group !== "settings"'), q.index("{openSettings ? ("))

    def test_live_in_charts_and_shelf(self):
        self.assertIn("STATUS_COLORS.live", self.src("HoursChart.tsx"))
        self.assertIn("ratio.live", self.src("RatioChart.tsx"))
        self.assertIn('"queue", "live"]', self.src("logic.ts"))
        self.assertIn("isAchPlatinum", self.src("GameCard.tsx"))
        self.assertIn("data.live", self.src("recap.ts"))


if __name__ == "__main__":
    unittest.main()
