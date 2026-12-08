"""Dependências Python empacotadas (py_modules/vendor): o Decky não instala requirements.txt,
então o build do CI baixa tudo (só wheels puras) para dentro do plugin."""
import os
import sys
from typing import Any, Optional


def _patch_html(plugin_dir: str, log: Any) -> None:
    # O Python embutido no Decky traz um pacote `html` podado, sem html.parser (usado pelo
    # BeautifulSoup). Estende o __path__ para achar a cópia empacotada.
    try:
        import html

        shim = os.path.join(plugin_dir, "py_modules", "stdlib_shims", "html")
        if os.path.isdir(shim) and shim not in html.__path__:
            html.__path__.append(shim)
    except Exception as e:  # noqa: BLE001
        if log:
            log.error(f"falha ao ajustar o pacote html: {e}")


def _patch_ssl(log: Any) -> None:
    # O Python do Decky não acha o conjunto de certificados do sistema: troca o contexto SSL
    # já em cache do aiohttp por um baseado no certifi empacotado.
    try:
        import ssl

        import certifi  # type: ignore

        # urllib (SteamGridDB, capas e tags) usa este contexto
        ssl._create_default_https_context = lambda *a, **k: ssl.create_default_context(cafile=certifi.where())
        import aiohttp.connector as connector  # type: ignore
        connector._SSL_CONTEXT_VERIFIED = ssl.create_default_context(cafile=certifi.where())
    except Exception as e:  # noqa: BLE001
        if log:
            log.error(f"falha ao configurar certificados SSL: {e}")


def setup(plugin_dir: str, log: Optional[Any] = None) -> bool:
    """Habilita as dependências empacotadas. False se a pasta vendor não existir."""
    vendor = os.path.join(plugin_dir, "py_modules", "vendor")
    if not os.path.isdir(vendor):
        if log:
            log.warning(f"dependências não encontradas em {vendor}; HLTB indisponível")
        return False
    if vendor not in sys.path:
        sys.path.insert(0, vendor)
    _patch_html(plugin_dir, log)
    _patch_ssl(log)
    return True
