"""Acesso ao HowLongToBeat pela biblioteca howlongtobeatpy (empacotada em py_modules/vendor).
Não existe API oficial, então tudo fica atrás de HltbProvider, fácil de trocar."""
import re
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Optional


class ProviderError(Exception):
    """Falha de rede, bloqueio ou dependência ausente (o job para e tenta de novo depois)."""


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


# O HLTB devolve ZERO resultados quando o nome tem travessão tipográfico, marcas registradas
# ou o ano entre parênteses; limpar antes de buscar evita falsos "sem dados".
_TRADEMARK = re.compile(r"[™®©℠]|\((?:tm|r|c)\)", re.IGNORECASE)
_YEAR = re.compile(r"\(\s*(?:19|20)\d{2}\s*\)")


def sanitize_query(name: str) -> str:
    s = (name or "").replace("–", "-").replace("—", "-")
    s = _TRADEMARK.sub("", s)
    s = _YEAR.sub("", s)
    return re.sub(r"\s+", " ", s).strip()


def _minutes(hours: Any) -> int:
    try:
        return max(0, round(float(hours) * 60))
    except (TypeError, ValueError):
        return 0


def entry_from_lib(e: Any) -> Optional[HltbEntry]:
    """Converte uma entrada do howlongtobeatpy (horas) para HltbEntry (minutos)."""
    try:
        gid = int(getattr(e, "game_id", 0))
    except (TypeError, ValueError):
        return None
    name = str(getattr(e, "game_name", "") or "").strip()
    if gid <= 0 or not name:
        return None
    return HltbEntry(
        id=gid,
        name=name,
        main_min=_minutes(getattr(e, "main_story", None)),
        extra_min=_minutes(getattr(e, "main_extra", None)),
        full_min=_minutes(getattr(e, "completionist", None)),
    )


class HltbProvider(ABC):
    @abstractmethod
    async def search(self, query: str) -> List[HltbEntry]:
        """Busca por nome. Levanta ProviderError em falha de rede/dependência."""

    @abstractmethod
    async def detail(self, hltb_id: int) -> Optional[HltbEntry]:
        """Busca por ID do HLTB. None se não existir."""


class LibraryProvider(HltbProvider):
    def __init__(self) -> None:
        self._client: Any = None

    def _lib(self) -> Any:
        if self._client is None:
            try:
                from howlongtobeatpy import HowLongToBeat  # type: ignore
            except Exception as e:  # noqa: BLE001
                raise ProviderError(f"biblioteca do HLTB indisponível: {e}")
            self._client = HowLongToBeat(0.0)  # sem corte: quem decide o match somos nós
        return self._client

    async def search(self, query: str) -> List[HltbEntry]:
        q = sanitize_query(query)
        if not q:
            return []
        lib = self._lib()
        try:
            results = await lib.async_search(q, similarity_case_sensitive=False)
        except Exception as e:  # noqa: BLE001
            raise ProviderError(f"{type(e).__name__}: {e}")
        return [x for x in (entry_from_lib(r) for r in (results or [])) if x][:20]

    async def detail(self, hltb_id: int) -> Optional[HltbEntry]:
        lib = self._lib()
        try:
            result = await lib.async_search_from_id(int(hltb_id))
        except Exception as e:  # noqa: BLE001
            raise ProviderError(f"{type(e).__name__}: {e}")
        return entry_from_lib(result) if result else None
