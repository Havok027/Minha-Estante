"""Gravação dos vídeos de créditos enviados pela interface em pedaços (base64)."""
import base64
import os
import re
from typing import Optional

MAX_BYTES = 120 * 1024 * 1024


def safe_name(name: str) -> str:
    base = re.sub(r"[^\w\- ]+", "", str(name or ""), flags=re.UNICODE).strip().replace(" ", "_")
    return (base or "jogo")[:60]


def videos_dir(home: str, override: Optional[str] = None) -> str:
    """Pasta de vídeos do usuário: a escolhida em `video_dir`,
    senão XDG_VIDEOS_DIR de ~/.config/user-dirs.dirs, senão ~/Videos."""
    if override and os.path.isabs(override):
        return override
    try:
        with open(os.path.join(home, ".config", "user-dirs.dirs"), encoding="utf-8") as f:
            for line in f:
                m = re.match(r'\s*XDG_VIDEOS_DIR\s*=\s*"?([^"\n]+)"?', line)
                if m:
                    return m.group(1).replace("$HOME", home).strip()
    except OSError:
        pass
    return os.path.join(home, "Videos")


def write_chunk(
    folder: str, name: str, index: int, b64: str, owner_ref: Optional[str] = None, ext: str = "webm"
) -> str:
    """Grava um pedaço do vídeo (índice 0 recria o arquivo). Devolve o caminho."""
    os.makedirs(folder, exist_ok=True)
    ext = ext if ext in ("webm", "mp4") else "webm"
    path = os.path.join(folder, safe_name(name) + "." + ext)
    data = base64.b64decode(b64)
    mode = "wb" if int(index) == 0 else "ab"
    if mode == "ab" and os.path.exists(path) and os.path.getsize(path) + len(data) > MAX_BYTES:
        raise ValueError("vídeo grande demais")
    with open(path, mode) as f:
        f.write(data)
    if owner_ref:  # o Decky roda como root: devolve o arquivo ao dono da pasta pessoal
        try:
            st = os.stat(owner_ref)
            os.chown(path, st.st_uid, st.st_gid)
            os.chown(folder, st.st_uid, st.st_gid)
        except OSError:
            pass
    return path
