"""Selo sutil de risco de abandono na página do jogo na loja da Steam.

O Steam expõe as abas do navegador interno pela depuração remota do CEF (porta 8080, a mesma que o Decky usa).
Quando uma aba abre store.steampowered.com/app/<id>, escrevemos um selo pequeno abaixo do título do jogo com o
risco de abandono do(s) gênero(s) dele em Mês, Ano e Tudo, na mesma conta da janela Estilos de jogo
(desistidos ÷ (zerados + desistidos); alto a partir de 50%, médio a partir de 30%).
Sem dependências: o cliente WebSocket mínimo fica aqui.
"""
import asyncio
import base64
import hashlib
import json
import os
import re
import struct
import urllib.request
from typing import Any, Callable, Dict, List, Optional
from urllib.parse import urlparse

import analytics
import tagsjob

CEF_URL = "http://127.0.0.1:8080/json"
APP_RE = re.compile(r"^https?://store\.steampowered\.com/app/(\d+)")
PERIODS = ("month", "year", "all")
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

LABELS = {
    "pt": {"title": "Risco de abandono", "based": "Com base na sua estante", "tags": "Tags consideradas", "month": "Mês", "year": "Ano", "all": "Tudo", "none": "sem dados",
           "low": "baixo", "mid": "médio", "high": "alto"},
    "en": {"title": "Drop risk", "based": "Based on your shelf", "tags": "Tags counted", "month": "Month", "year": "Year", "all": "All", "none": "no data",
           "low": "low", "mid": "medium", "high": "high"},
    "es": {"title": "Riesgo de abandono", "based": "Según tu estante", "tags": "Tags consideradas", "month": "Mes", "year": "Año", "all": "Todo", "none": "sin datos",
           "low": "bajo", "mid": "medio", "high": "alto"},
}


def _level(drop: int) -> str:
    return "high" if drop >= 50 else "mid" if drop >= 30 else "low"


def risk_of(finished: int, dropped: int) -> Dict[str, Any]:
    """Mesma regra de insightLogic.risk: sem concluídos/desistidos não há risco calculável."""
    closed = int(finished) + int(dropped)
    if not closed:
        return {"level": "none", "drop": None, "closed": 0}
    drop = int(100 * int(dropped) / closed + 0.5)
    return {"level": _level(drop), "drop": drop, "closed": closed}


def risk_table(games: List[Dict[str, Any]], rows: List[Dict[str, Any]], now: float) -> Dict[str, Dict[str, Dict[str, Any]]]:
    """Por período (mês atual, ano atual, tudo), o risco de cada gênero/tag da estante."""
    out: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for p in PERIODS:
        data = analytics.genre_stats(games, rows, p, now)
        out[p] = {it["name"]: risk_of(it["finished"], it["dropped"]) for it in data["items"]}
    return out


def average(genres: List[str], table: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    """Média simples do risco das tags do jogo que têm histórico na estante (ex.: Ação 50% e RPG 20% → 35%)."""
    tags = [{"name": g, "drop": table[g]["drop"], "closed": table[g]["closed"]}
            for g in genres if table.get(g) and table[g]["level"] != "none"]
    if not tags:
        return {"level": "none", "drop": None, "tags": []}
    drop = int(sum(t["drop"] for t in tags) / len(tags) + 0.5)
    return {"level": _level(drop), "drop": drop, "tags": tags}


def segments(genres: List[str], table: Dict[str, Dict[str, Dict[str, Any]]]) -> List[Dict[str, Any]]:
    return [{"p": p, **average(genres, table.get(p, {}))} for p in PERIODS]


def build_js(segs: List[Dict[str, Any]], lang: str = "pt") -> str:
    """Script que cria ou atualiza o selo (idempotente), logo abaixo do título; sem título, canto fixo da página."""
    lab = LABELS.get(lang) or LABELS["pt"]
    data = {"lab": lab, "segs": segs}
    return """(function(D){
  var id = 'ms-risk-tag', el = document.getElementById(id);
  function norm(s) { return (s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim().toLowerCase(); }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  var W = document.documentElement.clientWidth || window.innerWidth || 1;
  var want = /^(analises|analises de usuarios|reviews|user reviews|resenas|resenas de usuarios|avaliacoes)$/;
  var anchor = null, all = document.querySelectorAll('h1,h2,h3,h4,h5,div,span,a,b,strong');
  for (var i = 0; i < all.length && !anchor; i++) {
    var e = all[i];
    if (e.children.length > 1 || e.id === id || (el && el.contains(e))) continue;
    if (want.test(norm(e.textContent)) && vis(e)) anchor = e;
  }
  if (anchor) {
    var n = anchor;
    while (n.parentElement && n.parentElement !== document.body) {
      if (n.getBoundingClientRect().width >= W * 0.7) break;
      n = n.parentElement;
    }
    anchor = n;
  }
  var col = {low: '#86efac', mid: '#fcd34d', high: '#fca5a5', none: '#8f98a0'};
  var rank = {none: 0, low: 1, mid: 2, high: 3}, worst = 'none', tagsSeg = null;
  D.segs.forEach(function (s) { if (rank[s.level] > rank[worst]) worst = s.level; if (s.tags.length && (!tagsSeg || s.p === 'all')) tagsSeg = s; });
  if (!el) { el = document.createElement('div'); el.id = id; }
  el.style.cssText = anchor
    ? 'box-sizing:border-box;margin:10px 0;padding:10px 14px;border-radius:3px;border-left:4px solid ' + col[worst] + ';background:linear-gradient(90deg,rgba(103,193,245,.16),rgba(27,40,56,.55));font:14px/1.5 "Motiva Sans",Arial,sans-serif;color:#c6d4df;'
    : 'position:fixed;left:12px;bottom:12px;z-index:2147483647;box-sizing:border-box;padding:8px 12px;border-radius:6px;border-left:4px solid ' + col[worst] + ';background:rgba(10,14,24,.9);font:13px/1.5 Arial,sans-serif;color:#c6d4df;';
  while (el.firstChild) el.removeChild(el.firstChild);
  var head = document.createElement('div');
  head.style.cssText = 'font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#67c1f5;font-weight:700;margin-bottom:6px;';
  head.textContent = D.lab.title + ' \\u00b7 ' + D.lab.based;
  el.appendChild(head);
  var row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';
  D.segs.forEach(function (s) {
    var chip = document.createElement('span');
    chip.style.cssText = 'padding:3px 10px;border-radius:3px;background:rgba(0,0,0,.28);font-weight:700;color:' + (col[s.level] || col.none) + ';';
    chip.textContent = D.lab[s.p] + ': ' + (s.drop === null ? '\\u2014' : s.drop + '% ' + D.lab[s.level]);
    row.appendChild(chip);
  });
  el.appendChild(row);
  var sub = document.createElement('div');
  sub.style.cssText = 'margin-top:6px;font-size:12px;color:#8f98a0;';
  sub.textContent = tagsSeg
    ? D.lab.tags + ' (' + D.lab[tagsSeg.p] + '): ' + tagsSeg.tags.map(function (t) { return t.name + ' ' + t.drop + '%'; }).join(' \\u00b7 ')
    : D.lab.tags + ': ' + D.lab.none;
  el.appendChild(sub);
  if (anchor) { if (el.nextSibling !== anchor || el.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(el, anchor); }
  else if (el.parentNode !== document.body) document.body.appendChild(el);
  return anchor ? 'card' : 'fixed';
})(""" + json.dumps(data, ensure_ascii=True) + ");"


def remove_js() -> str:
    return "(function(){var e=document.getElementById('ms-risk-tag');if(e&&e.parentNode)e.parentNode.removeChild(e);})();"


def parse_tabs(targets: Any) -> List[Dict[str, Any]]:
    out = []
    for t in targets if isinstance(targets, list) else []:
        if not isinstance(t, dict) or t.get("type") in ("iframe", "worker", "service_worker", "shared_worker", "browser"):
            continue
        m = APP_RE.match(str(t.get("url") or ""))
        if m:
            out.append({"id": str(t.get("id") or ""), "url": str(t["url"]), "ws": str(t.get("webSocketDebuggerUrl") or ""), "appid": int(m.group(1))})
    return out


def scan(url: str = CEF_URL, timeout: float = 2.0) -> Dict[str, Any]:
    """Consulta a depuração do CEF: porta acessível, quantas abas existem e quais são páginas de jogo da loja."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            data = json.loads(r.read().decode("utf-8"))
    except Exception:  # depuração desligada ou Steam ainda abrindo
        return {"reachable": False, "targets": 0, "tabs": []}
    return {"reachable": True, "targets": len(data) if isinstance(data, list) else 0, "tabs": parse_tabs(data)}


def list_tabs(url: str = CEF_URL, timeout: float = 2.0) -> List[Dict[str, Any]]:
    return scan(url, timeout)["tabs"]


def store_genres(appid: int, fetch: Callable[[int], Optional[Dict[str, Any]]] = tagsjob.default_fetch) -> List[str]:
    """Gêneros de um jogo que não está na biblioteca, pelos mesmos nomes (pt-BR) usados em Estilos de jogo."""
    try:
        names, _live = tagsjob.parse_tags(fetch(appid))
    except tagsjob.FetchError:
        return []
    return [n for n in names if not analytics.NOT_STYLE.search(n)]


# ---- cliente WebSocket mínimo (texto, uma requisição)
def _frame(payload: bytes) -> bytes:
    mask = os.urandom(4)
    n = len(payload)
    head = bytes([0x81])
    head += bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack(">H", n) if n < 65536 else bytes([0x80 | 127]) + struct.pack(">Q", n)
    return head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(payload))


async def _read_frame(reader: asyncio.StreamReader) -> Dict[str, Any]:
    b1, b2 = await reader.readexactly(2)
    n = b2 & 0x7F
    if n == 126:
        n = struct.unpack(">H", await reader.readexactly(2))[0]
    elif n == 127:
        n = struct.unpack(">Q", await reader.readexactly(8))[0]
    mask = await reader.readexactly(4) if b2 & 0x80 else None
    data = await reader.readexactly(n) if n else b""
    if mask:
        data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
    return {"fin": bool(b1 & 0x80), "op": b1 & 0x0F, "data": data}


async def cef_eval(ws_url: str, expr: str, timeout: float = 5.0) -> Any:
    """Roda `expr` na aba (Runtime.evaluate) e devolve a resposta do CEF."""
    u = urlparse(ws_url)
    reader, writer = await asyncio.wait_for(asyncio.open_connection(u.hostname, u.port or 80), timeout)
    try:
        key = base64.b64encode(os.urandom(16)).decode()
        req = (f"GET {u.path} HTTP/1.1\r\nHost: {u.hostname}:{u.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n")
        writer.write(req.encode())
        await writer.drain()
        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout)
        want = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
        if b" 101 " not in head.split(b"\r\n", 1)[0] + b" " or want.encode() not in head:
            raise ConnectionError("handshake recusado")
        msg = {"id": 1, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}
        writer.write(_frame(json.dumps(msg).encode()))
        await writer.drain()
        text = b""
        while True:
            f = await asyncio.wait_for(_read_frame(reader), timeout)
            if f["op"] == 8:
                raise ConnectionError("conexão fechada")
            if f["op"] in (1, 0):
                text += f["data"]
                if f["fin"]:
                    obj = json.loads(text.decode("utf-8"))
                    text = b""
                    if obj.get("id") == 1:
                        return obj
    finally:
        writer.close()


class StoreTagger:
    """Mantém o selo nas abas da loja. `tick` é chamado a cada poucos segundos; `status` serve de diagnóstico."""

    def __init__(self, load: Callable[[], Any], scanner: Callable[[], Dict[str, Any]] = scan,
                 evaluator: Callable[[str, str], Any] = cef_eval, genre_fetch: Callable[[int], List[str]] = store_genres,
                 ttl: float = 60.0, clock: Callable[[], float] = None, log: Callable[[str], None] = None):
        import time
        self.load, self.scanner, self.evaluator, self.genre_fetch = load, scanner, evaluator, genre_fetch
        self.ttl = ttl
        self.clock = clock or time.time
        self.log = log or (lambda _m: None)
        self._table: Optional[Dict[str, Any]] = None
        self._table_at = 0.0
        self._genres: Dict[int, List[str]] = {}
        self._last = ""
        self.status: Dict[str, Any] = {"code": "port", "targets": 0, "appid": None, "detail": ""}

    async def _data(self) -> Dict[str, Any]:
        now = self.clock()
        if self._table is None or now - self._table_at > self.ttl:
            self._table = await self.load()
            self._table_at = now
        return self._table

    def _set(self, code: str, targets: int, appid: Optional[int] = None, detail: str = "") -> None:
        self.status = {"code": code, "targets": targets, "appid": appid, "detail": detail}
        line = f"{code}|{appid}|{detail}"
        if line != self._last:  # só registra mudanças, para não encher o log
            self._last = line
            self.log(f"selo da loja: {code} (abas vistas: {targets}, appid: {appid}) {detail}".strip())

    async def tick(self, enabled: bool = True) -> int:
        """Devolve quantas abas receberam o selo (ou foram limpas) neste ciclo."""
        found = await asyncio.to_thread(self.scanner)
        if not found["reachable"]:
            self._set("port", 0)
            return 0
        tabs = found["tabs"]
        if not tabs:
            self._set("none", found["targets"])
            return 0
        n = 0
        data = await self._data()
        for tab in tabs:
            appid = tab["appid"]
            try:
                if not tab["ws"]:
                    self._set("error", found["targets"], appid, "aba sem porta de depuração (outro depurador conectado?)")
                    continue
                if not enabled:
                    await self.evaluator(tab["ws"], remove_js())
                    self._set("off", found["targets"], appid)
                    n += 1
                    continue
                genres = data["genres"].get(appid) or None  # biblioteca sem tags lidas: busca na loja
                if genres is None:
                    if appid not in self._genres:
                        self._genres[appid] = await asyncio.to_thread(self.genre_fetch, appid)
                    genres = self._genres[appid]
                if not genres:
                    await self.evaluator(tab["ws"], remove_js())
                    self._set("nogenre", found["targets"], appid)
                else:
                    res = await self.evaluator(tab["ws"], build_js(segments(genres, data["table"]), data["lang"]))
                    result = (res or {}).get("result", {}) if isinstance(res, dict) else {}
                    if result.get("exceptionDetails"):
                        self._set("error", found["targets"], appid, str(result["exceptionDetails"].get("text", "erro no script")))
                    else:
                        self._set("ok", found["targets"], appid, str((result.get("result") or {}).get("value", "")))
                n += 1
            except Exception as e:  # aba fechou no meio ou o CEF recusou: o próximo ciclo tenta de novo
                self._set("error", found["targets"], appid, f"{type(e).__name__}: {e}")
        return n
