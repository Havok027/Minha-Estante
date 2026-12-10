"""Gravação dos vídeos de créditos enviados pela interface em pedaços (base64)."""
import base64
import os
import re
import shutil
import subprocess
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


FFMPEG_PATHS = ("/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/home/deck/.local/bin/ffmpeg", "/opt/ffmpeg/ffmpeg")


def find_ffmpeg() -> Optional[str]:
    found = shutil.which("ffmpeg")
    if found:
        return found
    return next((p for p in FFMPEG_PATHS if os.path.isfile(p)), None)


def to_phone_mp4(folder: str, name: str, ext: str, owner_ref: Optional[str] = None,
                 ffmpeg: Optional[str] = None, run=subprocess.run) -> dict:
    """Reencoda o vídeo gravado (WebM ou MP4 fragmentado) para MP4 H.264/AAC com `faststart`,
    que abre em celulares e apps de mensagem. Sem ffmpeg, mantém o arquivo como está."""
    ext = ext if ext in ("webm", "mp4") else "webm"
    stem = safe_name(name)
    src = os.path.join(folder, f"{stem}.{ext}")
    dst = os.path.join(folder, f"{stem}.mp4")
    if not os.path.isfile(src):
        raise ValueError("vídeo não encontrado")
    ff = ffmpeg or find_ffmpeg()
    if not ff:
        return {"file": os.path.basename(src), "converted": False, "reason": "no_ffmpeg"}
    tmp = os.path.join(folder, f".{stem}.tmp.mp4")
    for vcodec, extra in (("libx264", ["-preset", "veryfast", "-crf", "23"]), ("libopenh264", ["-b:v", "2500k"])):
        cmd = [ff, "-y", "-i", src, "-c:v", vcodec, *extra, "-pix_fmt", "yuv420p", "-r", "30",
               "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", tmp]
        try:
            r = run(cmd, capture_output=True, timeout=180)
            ok = r.returncode == 0 and os.path.isfile(tmp) and os.path.getsize(tmp) > 0
        except (OSError, subprocess.SubprocessError):
            ok = False
        if ok:
            os.replace(tmp, dst)
            if src != dst:
                os.remove(src)
            _chown(dst, owner_ref)
            return {"file": os.path.basename(dst), "converted": True, "reason": ""}
        if os.path.isfile(tmp):
            os.remove(tmp)
    return {"file": os.path.basename(src), "converted": False, "reason": "ffmpeg_failed"}


# ---- música própria do usuário (MP3) para os vídeos
MUSIC_EXTS = (".mp3", ".ogg", ".wav", ".m4a")
MAX_MUSIC = 40 * 1024 * 1024
MUSIC_STEM = "custom"


def _music_file(folder: str) -> Optional[str]:
    if not os.path.isdir(folder):
        return None
    for ext in MUSIC_EXTS:
        p = os.path.join(folder, MUSIC_STEM + ext)
        if os.path.isfile(p):
            return p
    return None


def import_music(src: str, folder: str) -> dict:
    """Copia o arquivo de áudio escolhido para <pasta>/custom.<ext> (substitui o anterior)."""
    src = os.path.realpath(str(src or ""))
    ext = os.path.splitext(src)[1].lower()
    if ext not in MUSIC_EXTS:
        raise ValueError("formato não suportado")
    if not os.path.isfile(src):
        raise ValueError("arquivo não encontrado")
    size = os.path.getsize(src)
    if size <= 0 or size > MAX_MUSIC:
        raise ValueError("arquivo vazio ou grande demais")
    os.makedirs(folder, exist_ok=True)
    old = _music_file(folder)
    dest = os.path.join(folder, MUSIC_STEM + ext)
    shutil.copyfile(src, dest + ".tmp")
    if old and old != dest:
        os.remove(old)
    os.replace(dest + ".tmp", dest)
    name = os.path.basename(src)
    with open(os.path.join(folder, MUSIC_STEM + ".name"), "w", encoding="utf-8") as f:
        f.write(name)
    return {"name": name, "size": size}


def music_info(folder: str) -> Optional[dict]:
    p = _music_file(folder)
    if not p:
        return None
    name = os.path.basename(p)
    np = os.path.join(folder, MUSIC_STEM + ".name")
    if os.path.isfile(np):
        with open(np, encoding="utf-8") as f:
            name = f.read().strip() or name
    return {"name": name, "size": os.path.getsize(p)}


def read_music_chunk(folder: str, offset: int, size: int = 1024 * 1024) -> dict:
    p = _music_file(folder)
    if not p:
        raise ValueError("nenhuma música escolhida")
    total = os.path.getsize(p)
    with open(p, "rb") as f:
        f.seek(max(0, int(offset)))
        data = f.read(max(1, min(int(size), 2 * 1024 * 1024)))
    return {"data": base64.b64encode(data).decode(), "size": total}


def music_start_dir(home: str) -> str:
    """Pasta inicial do seletor: ~/Music (ou Músicas) se existir, senão a pasta pessoal."""
    for d in ("Music", "Músicas", "Downloads"):
        p = os.path.join(home, d)
        if os.path.isdir(p):
            return p
    return home


MUSIC_DIRS = ("Music", "Músicas", "Musicas", "Downloads", "Desktop", "Área de trabalho")
MAX_LISTED = 80


def list_music_files(home: str, depth: int = 3) -> list:
    """Arquivos de áudio nas pastas comuns do usuário (Músicas, Downloads, Área de trabalho), por nome."""
    out = []
    seen = set()
    for d in MUSIC_DIRS:
        root = os.path.join(home, d)
        if not os.path.isdir(root):
            continue
        base = root.rstrip(os.sep).count(os.sep)
        for cur, dirs, files in os.walk(root):
            if cur.count(os.sep) - base >= depth:
                dirs[:] = []
            dirs[:] = [x for x in dirs if not x.startswith(".")]
            for fn in files:
                if os.path.splitext(fn)[1].lower() not in MUSIC_EXTS:
                    continue
                p = os.path.join(cur, fn)
                real = os.path.realpath(p)
                if real in seen or not os.path.isfile(real):
                    continue
                seen.add(real)
                out.append({"path": p, "name": fn, "folder": os.path.relpath(cur, home), "size": os.path.getsize(real)})
                if len(out) >= MAX_LISTED * 3:
                    break
    out.sort(key=lambda f: f["name"].lower())
    return out[:MAX_LISTED]
