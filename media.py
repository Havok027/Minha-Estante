"""Gravação dos vídeos de créditos enviados pela interface em pedaços (base64)."""
import base64
import os
import re
from typing import Optional

MAX_BYTES = 120 * 1024 * 1024


def safe_name(name: str) -> str:
    base = re.sub(r"[^\w\- ]+", "", str(name or ""), flags=re.UNICODE).strip().replace(" ", "_")
    return (base or "jogo")[:60]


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


THUMBS = ".thumbs"
VIDEO_EXTS = (".webm", ".mp4")
MAX_THUMB = 400 * 1024


def _chown(path: str, owner_ref: Optional[str]) -> None:
    if owner_ref:
        try:
            st = os.stat(owner_ref)
            os.chown(path, st.st_uid, st.st_gid)
        except OSError:
            pass


def save_thumb(folder: str, name: str, b64: str, owner_ref: Optional[str] = None) -> str:
    """Miniatura (JPEG) do vídeo, em <pasta>/.thumbs/<nome>.jpg."""
    data = base64.b64decode(b64)
    if len(data) > MAX_THUMB:
        raise ValueError("miniatura grande demais")
    tdir = os.path.join(folder, THUMBS)
    os.makedirs(tdir, exist_ok=True)
    path = os.path.join(tdir, safe_name(name) + ".jpg")
    with open(path, "wb") as f:
        f.write(data)
    _chown(tdir, owner_ref)
    _chown(path, owner_ref)
    return path


def list_videos(folder: str) -> list:
    """Vídeos da pasta (mais novos primeiro), com a miniatura em data URI quando existir."""
    out = []
    if not os.path.isdir(folder):
        return out
    for fn in os.listdir(folder):
        stem, ext = os.path.splitext(fn)
        path = os.path.join(folder, fn)
        if ext.lower() not in VIDEO_EXTS or not os.path.isfile(path):
            continue
        st = os.stat(path)
        thumb = None
        tp = os.path.join(folder, THUMBS, stem + ".jpg")
        if os.path.isfile(tp) and os.path.getsize(tp) <= MAX_THUMB:
            with open(tp, "rb") as f:
                thumb = "data:image/jpeg;base64," + base64.b64encode(f.read()).decode()
        out.append({"file": fn, "name": stem.replace("_", " "), "size": st.st_size, "mtime": int(st.st_mtime), "thumb": thumb})
    out.sort(key=lambda v: -v["mtime"])
    return out


def delete_video(folder: str, file: str) -> bool:
    """Apaga um vídeo (e a miniatura). Só aceita nome simples de arquivo .webm/.mp4 dessa pasta."""
    if not file or os.path.basename(file) != file:
        raise ValueError("nome inválido")
    stem, ext = os.path.splitext(file)
    if ext.lower() not in VIDEO_EXTS:
        raise ValueError("nome inválido")
    path = os.path.join(folder, file)
    if not os.path.isfile(path):
        return False
    os.remove(path)
    tp = os.path.join(folder, THUMBS, stem + ".jpg")
    if os.path.isfile(tp):
        os.remove(tp)
    return True


def read_chunk(folder: str, file: str, offset: int, size: int = 1024 * 1024) -> dict:
    """Pedaço (base64) de um vídeo da pasta, para o preview na interface."""
    if not file or os.path.basename(file) != file or os.path.splitext(file)[1].lower() not in VIDEO_EXTS:
        raise ValueError("nome inválido")
    path = os.path.join(folder, file)
    total = os.path.getsize(path)
    with open(path, "rb") as f:
        f.seek(max(0, int(offset)))
        data = f.read(max(1, min(int(size), 2 * 1024 * 1024)))
    return {"data": base64.b64encode(data).decode(), "size": total}
