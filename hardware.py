"""Linha de hardware para a postagem da avaliação (nunca entra nos vídeos).

Leituras pequenas de /proc e /sys, sem processos externos. Qualquer falha vira
texto vazio: a postagem simplesmente sai sem a linha.
"""
import os
import re
from typing import List, Optional

_GENERIC = {
    "", "none", "default string", "to be filled by o.e.m.", "system product name",
    "system version", "not applicable", "not specified", "not defined", "unknown",
    "o.e.m.", "oem", "n/a", "type1productconfigid",
}
# códigos internos conhecidos -> nome comercial
_KNOWN = {"jupiter": "Steam Deck", "galileo": "Steam Deck OLED"}
_RAM_SIZES = (4, 6, 8, 12, 16, 18, 24, 32, 36, 48, 64, 96, 128)


def _read(path: str, limit: int = 65536) -> str:
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read(limit)
    except OSError:
        return ""


def clean_cpu(name: str) -> str:
    """'AMD Ryzen(TM) Z1 Extreme w/ Radeon Graphics' -> 'AMD Ryzen Z1 Extreme'."""
    s = re.sub(r"\((?:R|TM|tm|r)\)", "", name or "")
    s = re.sub(r"\s+(?:w/|with)\s+Radeon.*$", "", s, flags=re.I)
    s = re.sub(r"\s+@\s*[\d.]+\s*GHz.*$", "", s, flags=re.I)
    s = re.sub(r"\b(?:Processor|CPU)\b", "", s, flags=re.I)
    return re.sub(r"\s+", " ", s).strip()


def cpu_name(root: str = "/") -> str:
    for line in _read(os.path.join(root, "proc/cpuinfo")).splitlines():
        if line.lower().startswith("model name"):
            return clean_cpu(line.split(":", 1)[-1])
    return ""


def _kib(text: str, key: str) -> int:
    m = re.search(rf"^{key}:\s+(\d+)\s*kB", text, flags=re.M)
    return int(m.group(1)) if m else 0


def _vram_carveout_gib(root: str) -> float:
    """Em APUs a VRAM é reservada da RAM e some do MemTotal: soma de volta (só com uma GPU AMD)."""
    base = os.path.join(root, "sys/class/drm")
    try:
        cards = [c for c in os.listdir(base) if re.fullmatch(r"card\d+", c)]
    except OSError:
        return 0.0
    sizes: List[int] = []
    for c in cards:
        raw = _read(os.path.join(base, c, "device/mem_info_vram_total"), 64).strip()
        if raw.isdigit():
            sizes.append(int(raw))
    if len(sizes) != 1:
        return 0.0
    return sizes[0] / 2 ** 30 if sizes[0] <= 8 * 2 ** 30 else 0.0


def ram_label(total_gib: float) -> str:
    """Arredonda para o tamanho comercial mais próximo acima (com 3% de folga)."""
    if total_gib <= 0:
        return ""
    for size in _RAM_SIZES:
        if size >= total_gib * 0.97:
            return f"{size}GB RAM"
    return f"{round(total_gib)}GB RAM"


def ram_text(root: str = "/") -> str:
    kib = _kib(_read(os.path.join(root, "proc/meminfo")), "MemTotal")
    if not kib:
        return ""
    return ram_label(kib / 2 ** 20 + _vram_carveout_gib(root))


def _usable(value: str, need_letter: bool = False) -> Optional[str]:
    v = (value or "").strip()
    if v.lower() in _GENERIC or len(v) < 2:
        return None
    if need_letter and not re.search(r"[A-Za-z]{3}", v):
        return None
    return v


def device_name(root: str = "/") -> str:
    """Nome do portátil pelo DMI: prefere o nome comercial (Lenovo: product_version = 'Legion Go S')."""
    d = os.path.join(root, "sys/class/dmi/id")
    name = _usable(_read(os.path.join(d, "product_name"), 256))
    if name and name.lower() in _KNOWN:
        return _KNOWN[name.lower()]
    version = _usable(_read(os.path.join(d, "product_version"), 256), need_letter=True)
    family = _usable(_read(os.path.join(d, "product_family"), 256), need_letter=True)
    return version or family or name or ""


def detect(root: str = "/") -> str:
    """'AMD Ryzen Z1 Extreme · 16GB RAM · Legion Go S' (partes que falharem ficam de fora)."""
    try:
        parts = [cpu_name(root), ram_text(root), device_name(root)]
    except Exception:  # noqa: BLE001 - nunca derruba a postagem
        return ""
    return " · ".join(p for p in parts if p)
