import asyncio
import base64
import hashlib
import json
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import db  # noqa: E402
import dream  # noqa: E402
import storetag  # noqa: E402
from test_v0150 import NOW, TS, game  # noqa: E402


def run(coro):
    return asyncio.run(coro)


class OwnedLeavesDreamTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "t.db")
        db.init_db(self.path)
        self.conn = db.connect(self.path)
        dream.add(self.conn, 10, "Comprado")
        dream.add(self.conn, 20, "Falta")

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    def own(self, appid, platform="steam"):
        self.conn.execute("INSERT INTO games(appid, name, platform, added_at) VALUES(?, 'X', ?, 1)", (appid, platform))
        self.conn.commit()

    def test_owned_game_leaves_list_alerts_and_refresh(self):
        self.own(10)
        self.assertEqual([i["appid"] for i in dream.list_items(self.conn)], [20])
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM dream WHERE appid=10").fetchone()[0], 0)
        self.assertNotIn(10, dream.stale_ids(self.conn, True))

    def test_import_does_not_bring_it_back_but_manual_games_do_not_count(self):
        self.own(10)
        dream.list_items(self.conn)
        self.assertEqual(dream.pending_ids(self.conn, [10, 30]), [30])
        self.assertEqual(dream.pending_ids(self.conn, [10, 30], manual=True), [30])  # comprado segue de fora
        self.own(99, "switch")  # jogo de outra plataforma não é compra da Steam
        dream.add(self.conn, 99, "Outro")
        self.assertIn(99, [i["appid"] for i in dream.list_items(self.conn)])


class RiskTest(unittest.TestCase):
    def test_same_rule_as_styles_window(self):
        self.assertEqual(storetag.risk_of(3, 1)["level"], "low")
        self.assertEqual(storetag.risk_of(2, 1), {"level": "mid", "drop": 33, "closed": 3})
        self.assertEqual(storetag.risk_of(1, 1)["level"], "high")
        self.assertEqual(storetag.risk_of(0, 0), {"level": "none", "drop": None, "closed": 0})

    def test_average_of_the_game_tags(self):
        # Ação 50% (1 desistido de 2) e RPG 20% (1 de 5): jogo de Ação + RPG = média 35%
        games = [
            game(1, "dropped", ["Ação"], 30, dropped_at=TS),
            game(2, "finished", ["Ação"], 60, finished_at=TS),
            game(3, "dropped", ["RPG"], 20, dropped_at=TS),
        ] + [game(10 + i, "finished", ["RPG"], 600, finished_at=TS) for i in range(4)]
        table = storetag.risk_table(games, [], NOW)
        self.assertEqual((table["all"]["Ação"]["drop"], table["all"]["RPG"]["drop"]), (50, 20))
        segs = storetag.segments(["Ação", "RPG", "Casual"], table)  # Casual sem histórico não entra
        self.assertEqual([s["p"] for s in segs], ["month", "year", "all"])
        self.assertEqual((segs[2]["drop"], segs[2]["level"]), (35, "mid"))
        self.assertEqual([(t["name"], t["drop"]) for t in segs[2]["tags"]], [("Ação", 50), ("RPG", 20)])
        # uma tag só: é o valor dela; nenhuma com dados: sem risco
        self.assertEqual(storetag.segments(["RPG"], table)[2]["drop"], 20)
        none = storetag.segments(["Casual"], table)[2]
        self.assertEqual((none["level"], none["drop"], none["tags"]), ("none", None, []))
        # uma tag pequena e extrema não domina mais o resultado: Indie 100% com Ação 50% e RPG 20% → 57%
        table["all"]["Indie"] = storetag.risk_of(0, 1)
        self.assertEqual(storetag.segments(["Ação", "RPG", "Indie"], table)[2]["drop"], 57)


class JsAndTabsTest(unittest.TestCase):
    def test_js_is_idempotent_and_data_is_json(self):
        segs = [{"p": "month", "level": "none", "drop": None, "tags": []},
                {"p": "year", "level": "mid", "drop": 38, "tags": [{"name": "RPG", "drop": 38, "closed": 8}]},
                {"p": "all", "level": "high", "drop": 54, "tags": [{"name": "RPG", "drop": 54, "closed": 20}]}]
        js = storetag.build_js(segs, "pt")
        self.assertIn("ms-risk-tag", js)
        self.assertIn("getElementById(id)", js)
        self.assertIn("Risco de abandono", js)
        self.assertIn("Com base na sua estante", js)
        payload = js[js.rindex("})(") + 3:-2]
        self.assertEqual(json.loads(payload)["segs"][2]["drop"], 54)
        self.assertIn("Drop risk", storetag.build_js(segs, "en"))
        self.assertIn("Riesgo de abandono", storetag.build_js(segs, "es"))
        self.assertIn("Risco de abandono", storetag.build_js(segs, "xx"))  # idioma desconhecido cai no português
        self.assertIn("ms-risk-tag", storetag.remove_js())
        self.assertIn("analises", js)  # card fica acima do bloco Análises
        self.assertIn("insertBefore(el, anchor)", js)
        import shutil
        import subprocess
        if shutil.which("node"):
            with tempfile.TemporaryDirectory() as d:
                f = os.path.join(d, "x.js")
                with open(f, "w", encoding="utf-8") as fh:
                    fh.write("function f(){" + js + "}")
                self.assertEqual(subprocess.run(["node", "--check", f], capture_output=True).returncode, 0)

    def test_only_store_app_pages_count(self):
        targets = [
            {"type": "page", "id": "A", "url": "https://store.steampowered.com/app/1222670/The_Sims_4/", "webSocketDebuggerUrl": "ws://x/1"},
            {"type": "page", "id": "B", "url": "https://store.steampowered.com/", "webSocketDebuggerUrl": "ws://x/2"},
            {"type": "page", "id": "C", "url": "https://store.steampowered.com/app/5/", "webSocketDebuggerUrl": ""},
            {"type": "iframe", "id": "D", "url": "https://store.steampowered.com/app/7/", "webSocketDebuggerUrl": "ws://x/4"},
            "lixo",
        ]
        tabs = storetag.parse_tabs(targets)
        self.assertEqual([(t["id"], t["appid"]) for t in tabs], [("A", 1222670), ("C", 5)])  # C sem porta: entra para diagnosticar
        self.assertEqual(tabs[1]["ws"], "")
        self.assertEqual(storetag.parse_tabs(None), [])
        self.assertEqual(storetag.list_tabs("http://127.0.0.1:9/json", 0.2), [])  # depuração fora do ar
        self.assertEqual(storetag.scan("http://127.0.0.1:9/json", 0.2)["reachable"], False)


class FakeCef:
    """Servidor WebSocket mínimo que imita a aba do CEF."""

    def __init__(self):
        self.received = []

    async def handle(self, reader, writer):
        head = await reader.readuntil(b"\r\n\r\n")
        key = [l for l in head.decode().split("\r\n") if l.lower().startswith("sec-websocket-key")][0].split(":")[1].strip()
        accept = base64.b64encode(hashlib.sha1((key + storetag.GUID).encode()).digest()).decode()
        writer.write(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n".encode())
        await writer.drain()
        f = await storetag._read_frame(reader)
        msg = json.loads(f["data"])
        self.received.append(msg)
        noise = json.dumps({"method": "Runtime.consoleAPICalled"}).encode()
        for payload in (noise, json.dumps({"id": msg["id"], "result": {"result": {"type": "undefined"}}}).encode()):
            writer.write(bytes([0x81, len(payload)]) + payload if len(payload) < 126 else bytes([0x81, 126]) + len(payload).to_bytes(2, "big") + payload)
        await writer.drain()
        writer.close()


class CefClientTest(unittest.TestCase):
    def test_evaluate_over_websocket(self):
        async def go():
            fake = FakeCef()
            server = await asyncio.start_server(fake.handle, "127.0.0.1", 0)
            port = server.sockets[0].getsockname()[1]
            res = await storetag.cef_eval(f"ws://127.0.0.1:{port}/devtools/page/ABC", "1+1" + " " * 200)
            server.close()
            return fake, res

        fake, res = run(go())
        self.assertEqual(fake.received[0]["method"], "Runtime.evaluate")
        self.assertTrue(fake.received[0]["params"]["expression"].startswith("1+1"))  # payload > 125 bytes também passa
        self.assertEqual(res["id"], 1)


class TaggerTest(unittest.TestCase):
    def make(self, tabs, genres_lib=None, fetched=None):
        calls = []
        fetches = []

        async def load():
            games = [game(1, "dropped", ["RPG"], 30, dropped_at=TS), game(2, "finished", ["RPG"], 60, finished_at=TS)]
            return {"table": storetag.risk_table(games, [], NOW), "lang": "pt", "genres": genres_lib or {}}

        async def ev(ws, js):
            calls.append((ws, js))
            return {"id": 1, "result": {"result": {"type": "string", "value": "host"}}}

        def fetch(appid):
            fetches.append(appid)
            return fetched if fetched is not None else ["RPG"]

        scan = tabs if isinstance(tabs, dict) else {"reachable": True, "targets": 3, "tabs": tabs}
        tagger = storetag.StoreTagger(load, lambda: scan, ev, fetch)
        return tagger, calls, fetches

    TAB = [{"id": "A", "url": "https://store.steampowered.com/app/77/", "ws": "ws://x/A", "appid": 77}]

    def test_injects_for_library_game_without_fetching(self):
        tagger, calls, fetches = self.make(self.TAB, genres_lib={77: ["RPG"]})
        self.assertEqual(run(tagger.tick()), 1)
        self.assertEqual(fetches, [])
        self.assertIn("ms-risk-tag", calls[0][1])
        self.assertIn('"drop": 50', calls[0][1])
        self.assertEqual(tagger.status, {"code": "ok", "targets": 3, "appid": 77, "detail": "host"})

    def test_fetches_unknown_game_once_and_removes_when_no_genre(self):
        tagger, calls, fetches = self.make(self.TAB)
        run(tagger.tick())
        run(tagger.tick())
        self.assertEqual(fetches, [77])  # cache da sessão
        tagger2, calls2, _ = self.make(self.TAB, fetched=[])
        run(tagger2.tick())
        self.assertIn("removeChild", calls2[0][1])

    def test_diagnostics_for_port_none_and_script_error(self):
        t1, _, _ = self.make({"reachable": False, "targets": 0, "tabs": []})
        self.assertEqual(run(t1.tick()), 0)
        self.assertEqual(t1.status["code"], "port")
        t2, _, _ = self.make({"reachable": True, "targets": 5, "tabs": []})
        run(t2.tick())
        self.assertEqual((t2.status["code"], t2.status["targets"]), ("none", 5))
        logs = []
        t3, calls, _ = self.make(self.TAB, genres_lib={77: ["RPG"]})
        t3.log = logs.append

        async def boom(ws, js):
            raise ConnectionError("recusado")

        t3.evaluator = boom
        run(t3.tick())
        run(t3.tick())
        self.assertEqual(t3.status["code"], "error")
        self.assertIn("recusado", t3.status["detail"])
        self.assertEqual(len(logs), 1)  # só registra quando o estado muda
        t4, _, _ = self.make([{"id": "A", "url": "https://store.steampowered.com/app/77/", "ws": "", "appid": 77}], genres_lib={77: ["RPG"]})
        run(t4.tick())
        self.assertEqual(t4.status["code"], "error")

    def test_disabled_removes_and_no_tabs_is_cheap(self):
        tagger, calls, _ = self.make(self.TAB, genres_lib={77: ["RPG"]})
        run(tagger.tick(False))
        self.assertIn("removeChild", calls[0][1])
        self.assertEqual(tagger.status["code"], "off")
        empty, calls3, _ = self.make([])
        self.assertEqual(run(empty.tick()), 0)
        self.assertEqual(calls3, [])


if __name__ == "__main__":
    unittest.main()
