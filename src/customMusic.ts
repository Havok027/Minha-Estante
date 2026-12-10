import { callable } from "@decky/api";
import * as deckyApi from "@decky/api";
import { clearCustomMusic, setCustomMusicLoader } from "./music";

export interface MusicFile {
  name: string;
  size: number;
}

const importMusic = callable<[path: string], MusicFile>("import_music");
const musicInfo = callable<[], { file: MusicFile | null; start: string }>("get_music_info");
const listFiles = callable<[], { path: string; name: string; folder: string; size: number }[]>("list_music_files");
const readMusicChunk = callable<[offset: number], { data: string; size: number }>("read_music_chunk");

/** Lê o MP3 guardado na pasta do plugin, em pedaços (base64). */
async function loadBytes(): Promise<ArrayBuffer | null> {
  const info = await musicInfo();
  if (!info.file) return null;
  let out = new Uint8Array(0);
  let offset = 0;
  for (let guard = 0; guard < 64; guard++) {
    const c = await readMusicChunk(offset);
    if (!out.length) out = new Uint8Array(c.size);
    const bin = atob(c.data);
    if (!bin.length) break;
    for (let i = 0; i < bin.length && offset + i < out.length; i++) out[offset + i] = bin.charCodeAt(i);
    offset += bin.length;
    if (offset >= c.size) break;
  }
  return out.buffer as ArrayBuffer;
}

setCustomMusicLoader(loadBytes);

export async function getMusicFile(): Promise<MusicFile | null> {
  try {
    return (await musicInfo()).file;
  } catch {
    return null;
  }
}

/** Abre o seletor de arquivos do Decky e copia o MP3 escolhido para a pasta do plugin. */
export async function chooseMusicFile(): Promise<MusicFile> {
  const pick = (deckyApi as any).openFilePicker;
  if (typeof pick !== "function") throw new Error("seletor de arquivos indisponível");
  const { start } = await musicInfo();
  // 0 = arquivo; mostra pastas e só os formatos de áudio (dá para ver todos no próprio seletor)
  const res = await pick(0, start, true, true, undefined, ["mp3", "ogg", "wav", "m4a"], false, true);
  const path: string = res?.realpath || res?.path || "";
  if (!path) throw new Error("nenhum arquivo");
  const file = await importMusic(path);
  clearCustomMusic();
  return file;
}

export interface FoundMusic {
  path: string;
  name: string;
  folder: string;
  size: number;
}

/** Arquivos de áudio achados em Músicas, Downloads e Área de trabalho. */
export async function listMusicFiles(): Promise<FoundMusic[]> {
  try {
    return await listFiles();
  } catch {
    return [];
  }
}

/** Usa um arquivo da lista (copia para a pasta do plugin). */
export async function pickMusicPath(path: string): Promise<MusicFile> {
  const file = await importMusic(path);
  clearCustomMusic();
  return file;
}
