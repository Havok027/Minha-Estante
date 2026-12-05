"""Acesso ao HowLongToBeat. Não existe API oficial: o site muda o endpoint de tempos em
tempos, então tudo fica isolado atrás de HltbProvider (fácil de trocar ou consertar)."""
import json
import re
import time
import urllib.error
import urllib.request
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Optional, Tuple

BASE = "https://howlongtobeat.com"
ENDPOINTS = ("/api/search/site", "/api/search", "/api/find", "/api/s")
USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/124.0 Safari/537.36"
)


class ProviderError(Exception):
    """Falha de rede, bloqueio ou mudança no site (o job para e tenta de novo depois)."""


@dataclass
class HltbEntry:
    id: int
    name: str
    main_min: int = 0
    extra_min: int = 0
    full_min: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @staticmethod
    def from_dict(d: Dict[str, Any]) -> "HltbEntry":
        return HltbEntry(
            id=int(d["id"]),
            name=str(d.get("name") or ""),
            main_min=int(d.get("main_min") or 0),
            extra_min=int(d.get("extra_min") or 0),
            full_min=int(d.get("full_min") or 0),
        )


def _minutes(seconds: Any) -> int:
    try:
        return max(0, round(float(seconds) / 60))
    except (TypeError, ValueError):
        return 0


def _entry_from_raw(raw: Dict[str, Any]) -> Optional[HltbEntry]:
    try:
        gid = int(raw["game_id"])
    except (KeyError, TypeError, ValueError):
        return None
    name = str(raw.get("game_name") or "").strip()
    if not name:
        return None
    return HltbEntry(
        id=gid,
        name=name,
        main_min=_minutes(raw.get("comp_main")),
        extra_min=_minutes(raw.get("comp_plus")),
        full_min=_minutes(raw.get("comp_100")),
    )


def parse_search(data: bytes) -> List[HltbEntry]:
    try:
        payload = json.loads(data.decode("utf-8", "replace"))
    except ValueError as e:
        raise ProviderError(f"resposta inválida: {e}")
    rows = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(rows, list):
        raise ProviderError("formato de resposta inesperado")
    return [e for e in (_entry_from_raw(r) for r in rows if isinstance(r, dict)) if e]


_NEXT_DATA = re.compile(
    r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', re.S
)


def parse_game_page(html: str) -> Optional[HltbEntry]:
    """Lê os tempos da página /game/<id> (dados embutidos, não exige token)."""
    m = _NEXT_DATA.search(html)
    if not m:
        return None
    try:
        data = json.loads(m.group(1))
        game = data["props"]["pageProps"]["game"]["data"]["game"][0]
    except (ValueError, KeyError, IndexError, TypeError):
        return None
    return _entry_from_raw(game) if isinstance(game, dict) else None


class HltbProvider(ABC):
    @abstractmethod
    def search(self, query: str) -> List[HltbEntry]:
        """Busca por nome. Levanta ProviderError em falha de rede/bloqueio."""

    @abstractmethod
    def detail(self, hltb_id: int) -> Optional[HltbEntry]:
        """Busca por ID do HLTB. None se não existir."""


class HowLongToBeatProvider(HltbProvider):
    def __init__(self, min_interval: float = 1.5, retries: int = 3, timeout: float = 15.0):
        self.min_interval = min_interval
        self.retries = retries
        self.timeout = timeout
        self._sleep = time.sleep
        self._last = 0.0
        self._endpoint: Optional[str] = None
        self._tokens: Dict[str, Tuple[str, Optional[str], Optional[str], float]] = {}

    # ---- rede
    def _throttle(self) -> None:
        wait = self.min_interval - (time.monotonic() - self._last)
        if wait > 0:
            self._sleep(wait)
        self._last = time.monotonic()

    def _http(
        self, method: str, url: str, headers: Dict[str, str], body: Optional[bytes] = None
    ) -> Tuple[int, bytes]:
        self._throttle()
        req = urllib.request.Request(url, data=body, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read() or b""
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            raise ProviderError(f"rede: {e}")

    def _request(
        self, method: str, url: str, headers: Dict[str, str], body: Optional[bytes] = None
    ) -> Tuple[int, bytes]:
        last: Optional[ProviderError] = None
        for attempt in range(self.retries):
            try:
                status, data = self._http(method, url, headers, body)
            except ProviderError as e:
                last = e
                self._sleep(2 ** attempt)
                continue
            if status in (429, 500, 502, 503, 504):
                last = ProviderError(f"http {status}")
                self._sleep(2 ** attempt)
                continue
            return status, data
        raise last or ProviderError("falha de rede")

    # ---- token e busca
    def _base_headers(self) -> Dict[str, str]:
        return {
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/plain, */*",
            "Origin": BASE,
            "Referer": BASE + "/",
        }

    def _token(self, path: str, force: bool = False):
        cached = self._tokens.get(path)
        if cached and not force and time.time() - cached[3] < 300:
            return cached
        url = f"{BASE}{path}/init?t={int(time.time() * 1000)}"
        status, data = self._request("GET", url, self._base_headers())
        if status != 200:
            return None
        try:
            j = json.loads(data.decode("utf-8", "replace"))
            token = str(j["token"])
        except (ValueError, KeyError, TypeError):
            return None
        entry = (token, j.get("hpKey"), j.get("hpVal"), time.time())
        self._tokens[path] = entry
        return entry

    @staticmethod
    def _payload(query: str, hp_key: Optional[str], hp_val: Optional[str]) -> Dict[str, Any]:
        p: Dict[str, Any] = {
            "searchType": "games",
            "searchTerms": query.split(),
            "searchPage": 1,
            "size": 20,
            "searchOptions": {
                "games": {
                    "userId": 0,
                    "platform": "",
                    "sortCategory": "popular",
                    "rangeCategory": "main",
                    "rangeTime": {"min": None, "max": None},
                    "gameplay": {"perspective": "", "flow": "", "genre": "", "difficulty": ""},
                    "rangeYear": {"min": "", "max": ""},
                    "modifier": "",
                },
                "users": {"sortCategory": "postcount"},
                "lists": {"sortCategory": "follows"},
                "filter": "",
                "sort": 0,
                "randomizer": 0,
            },
            "useCache": True,
        }
        if hp_key:
            p[hp_key] = hp_val
        return p

    def search(self, query: str) -> List[HltbEntry]:
        query = (query or "").strip()
        if not query:
            return []
        paths = [self._endpoint] if self._endpoint else list(ENDPOINTS)
        last_error = "endpoint de busca não encontrado"
        for path in paths:
            for attempt in (0, 1):
                tok = self._token(path, force=attempt == 1)
                if tok is None:
                    break  # sem /init neste caminho: tenta o próximo
                token, hp_key, hp_val, _ = tok
                headers = {**self._base_headers(), "Content-Type": "application/json",
                           "x-auth-token": token}
                if hp_key:
                    headers["x-hp-key"] = str(hp_key)
                    headers["x-hp-val"] = str(hp_val)
                body = json.dumps(self._payload(query, hp_key, hp_val)).encode()
                status, data = self._request("POST", BASE + path, headers, body)
                if status == 200:
                    self._endpoint = path
                    return parse_search(data)
                if status in (401, 403):
                    self._tokens.pop(path, None)
                    last_error = f"acesso negado (http {status}) em {path}"
                    continue
                last_error = f"http {status} em {path}"
                break
        self._endpoint = None
        raise ProviderError(last_error)

    def detail(self, hltb_id: int) -> Optional[HltbEntry]:
        status, data = self._request("GET", f"{BASE}/game/{int(hltb_id)}", self._base_headers())
        if status == 404:
            return None
        if status != 200:
            raise ProviderError(f"http {status} na página do jogo")
        return parse_game_page(data.decode("utf-8", "replace"))
