/** Músicas dos créditos, sintetizadas na hora (sem arquivos de áudio, sem direitos autorais). */
export type MusicId = "padrao" | "vitoria" | "calmaria" | "epico" | "synthwave" | "aventura" | "lofi" | "misterio" | "chefao" | "nostalgia" | "festa" | "zen" | "arcade" | "cinematico" | "jazz" | "chuva" | "tropical" | "eletro" | "folk" | "espacial" | "faroeste" | "pradaria" | "costaoeste" | "noiteneon" | "trap" | "perseguicao" | "mundoaberto" | "arquivo" | "mudo";

export const MUSICS: { id: MusicId; label: string }[] = [
  { id: "padrao", label: "Padrão" },
  { id: "vitoria", label: "🏆 Vitória 8-bit" },
  { id: "calmaria", label: "🌙 Calmaria" },
  { id: "epico", label: "⚔️ Épico" },
  { id: "synthwave", label: "🌆 Synthwave" },
  { id: "aventura", label: "🗺️ Aventura 8-bit" },
  { id: "lofi", label: "☕ Lo-fi" },
  { id: "misterio", label: "🕯️ Mistério" },
  { id: "chefao", label: "👾 Chefão final" },
  { id: "nostalgia", label: "🎹 Nostalgia" },
  { id: "festa", label: "🎉 Festa" },
  { id: "zen", label: "🎋 Zen" },
  { id: "arcade", label: "🕹️ Arcade" },
  { id: "cinematico", label: "🎬 Cinemático" },
  { id: "jazz", label: "🎷 Jazz" },
  { id: "chuva", label: "🌧️ Chuva" },
  { id: "tropical", label: "🌴 Tropical" },
  { id: "eletro", label: "⚡ Eletrônica" },
  { id: "folk", label: "🪕 Folk" },
  { id: "espacial", label: "🚀 Espacial" },
  { id: "faroeste", label: "🤠 Faroeste" },
  { id: "pradaria", label: "🔥 Fogueira na pradaria" },
  { id: "costaoeste", label: "🌴 Costa oeste 90" },
  { id: "noiteneon", label: "🌃 Noite neon" },
  { id: "trap", label: "🚗 Trap urbano" },
  { id: "perseguicao", label: "🚨 Perseguição" },
  { id: "mundoaberto", label: "🏔️ Mundo aberto" },
  { id: "arquivo", label: "📁 Meu arquivo (MP3)" },
  { id: "mudo", label: "🔇 Sem música" },
];

/** Fonte da música: trilhas do plugin ou o MP3 do usuário (uma de cada vez). */
export type MusicSrc = "plugin" | "mp3";

/** Trilhas do plugin (sem a opção de arquivo próprio). */
export const TRACKS = MUSICS.filter((m) => m.id !== "arquivo");

export const isTrack = (id: string | undefined): id is MusicId => !!id && TRACKS.some((m) => m.id === id);

/** Fonte salva; sem ela, segue a última música (arquivo = MP3). */
export const initialSrc = (saved: string | undefined, music: string | undefined): MusicSrc =>
  saved === "mp3" || saved === "plugin" ? saved : music === "arquivo" ? "mp3" : "plugin";

/** Música que entra no vídeo: só a da fonte ativa. */
export const effectiveMusic = (src: MusicSrc, track: MusicId): MusicId => (src === "mp3" ? "arquivo" : isTrack(track) ? track : "padrao");

/** Em MP3 sem arquivo escolhido não dá para criar o vídeo (nada de trocar pela Padrão sem avisar). */
export const canMake = (src: MusicSrc, hasFile: boolean): boolean => src === "plugin" || hasFile;

const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

function tone(
  ac: AudioContext, out: AudioNode, midi: number, at: number, len: number,
  type: OscillatorType, vol: number, attack = 0.01, release = 0.08
): void {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.value = hz(midi);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + attack);
  g.gain.setValueAtTime(vol, at + Math.max(attack, len - release));
  g.gain.linearRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.05);
}

function kick(ac: AudioContext, out: AudioNode, at: number, vol: number): void {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.setValueAtTime(140, at);
  o.frequency.exponentialRampToValueAtTime(40, at + 0.18);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + 0.3);
}

/** Chiado curto (chimbal/ar): ruído filtrado com ataque e queda rápidos. */
function hat(ac: AudioContext, out: AudioNode, at: number, vol: number, len = 0.05): void {
  const n = Math.max(1, Math.floor(ac.sampleRate * len));
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 6500;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(f).connect(g).connect(out);
  src.start(at);
}

/** Caixa: ruído com faixa média e queda curta. */
function snare(ac: AudioContext, out: AudioNode, at: number, vol: number): void {
  const len = 0.16;
  const n = Math.max(1, Math.floor(ac.sampleRate * len));
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 1900;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  tone(ac, out, 50, at, 0.08, "triangle", vol * 0.5, 0.002, 0.06);
}

/** Nota que desliza de uma altura a outra (sintetizador "chorando", baixo 808). */
function glide(
  ac: AudioContext, out: AudioNode, from: number, to: number, at: number, len: number,
  type: OscillatorType, vol: number, slide = 0.12
): void {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz(from), at);
  o.frequency.exponentialRampToValueAtTime(hz(to), at + Math.min(len, slide));
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.02);
  g.gain.setValueAtTime(vol, at + Math.max(0.02, len - 0.1));
  g.gain.linearRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.05);
}

/** Arquivo de música escolhido pelo usuário (MP3): bytes vêm do backend e são decodificados uma vez. */
let customLoader: (() => Promise<ArrayBuffer | null>) | null = null;
let customBuffer: AudioBuffer | null = null;
let customTried = false;

export function setCustomMusicLoader(fn: () => Promise<ArrayBuffer | null>): void {
  customLoader = fn;
}

/** Esquece o arquivo decodificado (depois de trocar o MP3). */
export function clearCustomMusic(): void {
  customBuffer = null;
  customTried = false;
}

/** Antes de agendar: carrega e decodifica o MP3 do usuário. Sem arquivo, cai na música Padrão. */
export async function prepareMusic(ac: AudioContext, id: MusicId): Promise<void> {
  if (id !== "arquivo" || customBuffer || customTried || !customLoader) return;
  customTried = true;
  try {
    const bytes = await customLoader();
    if (bytes && bytes.byteLength) customBuffer = await ac.decodeAudioData(bytes.slice(0));
  } catch (e) {
    console.warn("[Minha Estante] não foi possível ler o arquivo de música", e);
    customBuffer = null;
  }
}

export const hasCustomMusic = (): boolean => !!customBuffer;

const CHORDS_C = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]; // C, Am, F, G (relativos)

/** Eco nas músicas: mais longo nas calmas, curto nas agitadas. */
function addEcho(ac: AudioContext, src: AudioNode, dest: AudioNode, id: MusicId): void {
  if (!ac.createDelay) return;
  const slow = ["calmaria", "zen", "misterio", "chuva", "cinematico", "nostalgia", "espacial", "pradaria"].includes(id);
  const delay = ac.createDelay(1);
  delay.delayTime.value = slow ? 0.45 : 0.18;
  const back = ac.createGain();
  back.gain.value = slow ? 0.35 : 0.2;
  const wet = ac.createGain();
  wet.gain.value = slow ? 0.3 : 0.18;
  src.connect(delay);
  delay.connect(back);
  back.connect(delay);
  delay.connect(wet);
  wet.connect(dest);
}

/** Agenda a música inteira no AudioContext, com fade-out nos últimos 2 s. */
export function scheduleMusic(ac: AudioContext, dest: AudioNode, id: MusicId, seconds: number): void {
  if (id === "mudo") return;
  if (id === "arquivo" && !customBuffer) id = "padrao"; // sem arquivo escolhido: Padrão
  const t0 = ac.currentTime + 0.1;
  const master = ac.createGain();
  master.gain.setValueAtTime(0.9, t0);
  master.gain.setValueAtTime(0.9, t0 + Math.max(0, seconds - 2));
  master.gain.linearRampToValueAtTime(0.0001, t0 + seconds);
  master.connect(dest);
  if (id === "arquivo" && customBuffer) {
    // MP3 do usuário: toca do início, repete se o vídeo for mais longo e some no fim
    const src = ac.createBufferSource();
    src.buffer = customBuffer;
    src.loop = true;
    src.connect(master);
    src.start(t0);
    src.stop(t0 + seconds + 0.1);
    return;
  }
  addEcho(ac, master, dest, id);

  if (id === "padrao") {
    const beat = 60 / 96;
    for (let b = 0, n = Math.floor(seconds / (beat / 2)); b < n; b++) {
      const chord = CHORDS_C[Math.floor(b / 8) % 4];
      const note = 60 + chord[[0, 1, 2, 1][b % 4]] + (b % 8 >= 4 ? 12 : 0);
      tone(ac, master, note, t0 + b * (beat / 2), beat * 0.9, "triangle", 0.16);
      if (b % 8 === 0) tone(ac, master, 36 + chord[0], t0 + b * (beat / 2), beat * 3.6, "sine", 0.22, 0.03, 0.4);
    }
  } else if (id === "vitoria") {
    const beat = 60 / 150;
    const motif = [0, 4, 7, 12, 7, 12, 16, 19];
    for (let b = 0, n = Math.floor(seconds / (beat / 2)); b < n; b++) {
      const chord = CHORDS_C[Math.floor(b / 16) % 4];
      const note = 72 + chord[0] + motif[b % 8];
      tone(ac, master, note, t0 + b * (beat / 2), beat * 0.42, "square", 0.07, 0.005, 0.04);
      if (b % 2 === 0) tone(ac, master, 48 + chord[0], t0 + b * (beat / 2), beat * 0.9, "triangle", 0.2, 0.005, 0.05);
    }
  } else if (id === "calmaria") {
    const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
    for (let c = 0, n = Math.ceil(seconds / 4.5); c < n; c++) {
      for (const m of prog[c % 4]) tone(ac, master, m, t0 + c * 4.5, 5.2, "sine", 0.1, 1.2, 1.6);
      tone(ac, master, prog[c % 4][2] + 12, t0 + c * 4.5 + 1.6, 2.4, "sine", 0.05, 0.05, 1.8);
      tone(ac, master, prog[c % 4][1] + 24, t0 + c * 4.5 + 3.1, 2.2, "sine", 0.035, 0.05, 1.8);
    }
  } else if (id === "synthwave") {
    const beat = 60 / 108;
    const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am, F, C, G
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (const m of ch) tone(ac, master, m, at, beat * 4, "sawtooth", 0.035, 0.25, 0.5);
      for (let k = 0; k < 4; k++) kick(ac, master, at + k * beat, 0.32);
      for (let k = 0; k < 16; k++) {
        tone(ac, master, ch[0] - 24, at + k * beat * 0.25, beat * 0.22, "sawtooth", 0.07, 0.005, 0.05);
        if (k % 2 === 1) hat(ac, master, at + k * beat * 0.25, 0.05);
      }
      for (let k = 0; k < 8; k++) tone(ac, master, ch[k % 3] + 24, at + k * beat * 0.5, beat * 0.4, "square", 0.022, 0.01, 0.1);
    }
  } else if (id === "aventura") {
    const beat = 60 / 132;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16]; // pentatônica de Dó
    const melody = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 3];
    const bass = [48, 48, 43, 43, 45, 45, 41, 43];
    for (let b = 0, n = Math.floor(seconds / (beat / 2)); b < n; b++) {
      const at = t0 + b * (beat / 2);
      const bar = Math.floor(b / 8) % 8;
      tone(ac, master, 72 + scale[melody[b % 16]], at, beat * 0.45, "square", 0.06, 0.005, 0.05);
      if (b % 2 === 0) tone(ac, master, bass[bar], at, beat * 0.95, "triangle", 0.2, 0.005, 0.06);
      if (b % 4 === 2) tone(ac, master, bass[bar] + 12, at, beat * 0.4, "triangle", 0.09, 0.005, 0.05);
    }
  } else if (id === "lofi") {
    const beat = 60 / 76;
    const prog = [[50, 57, 60, 64], [55, 59, 62, 65], [48, 55, 59, 64], [45, 52, 57, 60]]; // Dm9, G13, Cmaj9, Am9 (aprox.)
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (const m of ch) tone(ac, master, m, at, beat * 3.6, "triangle", 0.07, 0.04, 0.9);
      tone(ac, master, ch[0] - 12, at, beat * 1.8, "sine", 0.2, 0.02, 0.3);
      tone(ac, master, ch[0] - 12, at + beat * 2.5, beat * 1.2, "sine", 0.16, 0.02, 0.3);
      kick(ac, master, at, 0.28);
      kick(ac, master, at + beat * 2.5, 0.2);
      for (let k = 0; k < 8; k++) hat(ac, master, at + k * beat * 0.5 + (k % 2 ? beat * 0.03 : 0), k % 2 ? 0.03 : 0.05, 0.04);
      const mel = [ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[2] + 12];
      [0.5, 1.5, 2.25, 3].forEach((p, i) => tone(ac, master, mel[i], at + p * beat, beat * 0.9, "sine", 0.05, 0.01, 0.5));
    }
  } else if (id === "misterio") {
    const beat = 60 / 60;
    const drone = [45, 45, 43, 41]; // Lá, Lá, Sol, Fá
    const bells = [69, 72, 76, 71, 67, 72];
    for (let c = 0, n = Math.ceil(seconds / (beat * 8)); c < n; c++) {
      const at = t0 + c * beat * 8;
      const d = drone[c % 4];
      tone(ac, master, d, at, beat * 8.4, "sine", 0.2, 1.5, 1.6);
      tone(ac, master, d + 7, at, beat * 8.4, "sine", 0.08, 2, 1.8);
      tone(ac, master, d + 12, at + beat * 0.5, beat * 7.6, "triangle", 0.04, 2, 1.8);
      for (let k = 0; k < 4; k++) {
        const m = bells[(c * 4 + k) % bells.length];
        tone(ac, master, m, at + beat * (1 + k * 1.9), beat * 2.4, "sine", 0.07, 0.005, 2.1);
        tone(ac, master, m + 12, at + beat * (1 + k * 1.9), beat * 1.6, "sine", 0.025, 0.005, 1.4);
      }
    }
  } else if (id === "chefao") {
    const beat = 60 / 160;
    const riff = [40, 40, 52, 40, 43, 40, 46, 45];
    for (let b = 0, n = Math.floor(seconds / (beat / 2)); b < n; b++) {
      const at = t0 + b * (beat / 2);
      tone(ac, master, riff[b % 8] + (Math.floor(b / 32) % 2), at, beat * 0.4, "sawtooth", 0.09, 0.005, 0.04);
      if (b % 2 === 0) kick(ac, master, at, 0.35);
      else hat(ac, master, at, 0.05);
      if (b % 16 === 0) for (const m of [64, 67, 70]) tone(ac, master, m, at, beat * 3, "square", 0.03, 0.01, 0.4);
    }
  } else if (id === "nostalgia") {
    const beat = 60 / 72;
    const prog = [[48, 52, 55], [47, 50, 55], [45, 48, 52], [41, 45, 48]]; // C, G/B, Am, F
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      tone(ac, master, ch[0] - 12, at, beat * 4, "sine", 0.18, 0.02, 1);
      [0, 1, 2, 1, 2, 1, 0, 1].forEach((k, i) => tone(ac, master, ch[k] + 12, at + i * beat * 0.5, beat * 1.2, "triangle", 0.09, 0.005, 0.9));
      tone(ac, master, ch[2] + 24, at, beat * 3, "sine", 0.06, 0.01, 1.5);
    }
  } else if (id === "festa") {
    const beat = 60 / 124;
    const prog = [[57, 60, 64], [60, 64, 67], [55, 59, 62], [53, 57, 60]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 4; k++) {
        kick(ac, master, at + k * beat, 0.42);
        hat(ac, master, at + (k + 0.5) * beat, 0.08);
        tone(ac, master, ch[0] - 24 + (k % 2) * 12, at + (k + 0.5) * beat, beat * 0.4, "square", 0.08);
        for (const m of ch) tone(ac, master, m + 12, at + (k + 0.5) * beat, beat * 0.25, "sawtooth", 0.025);
      }
    }
  } else if (id === "zen") {
    const notes = [62, 64, 69, 71, 74, 69, 66, 64];
    for (let c = 0, n = Math.ceil(seconds / 2.2); c < n; c++) {
      const at = t0 + c * 2.2;
      tone(ac, master, notes[c % 8], at, 3, "sine", 0.12, 0.02, 2.6);
      if (c % 4 === 0) tone(ac, master, 38, at, 9, "sine", 0.16, 2, 3);
      hat(ac, master, at + 1.1, 0.012, 0.8);
    }
  } else if (id === "arcade") {
    const beat = 60 / 170;
    const prog = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [3, 7, 10]];
    for (let b = 0, n = Math.floor(seconds / (beat / 4)); b < n; b++) {
      const at = t0 + b * (beat / 4);
      const ch = prog[Math.floor(b / 16) % 4];
      tone(ac, master, 72 + ch[b % 3] + (b % 8 >= 4 ? 12 : 0), at, beat * 0.2, "square", 0.05, 0.003, 0.03);
      if (b % 4 === 0) tone(ac, master, 40 + ch[0], at, beat * 0.9, "triangle", 0.2, 0.005, 0.05);
      if (b % 8 === 4) kick(ac, master, at, 0.3);
      if (b % 2 === 1) hat(ac, master, at, 0.03, 0.025);
    }
  } else if (id === "cinematico") {
    const beat = 60 / 70;
    const prog = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 8)); c < n; c++) {
      const at = t0 + c * beat * 8;
      const ch = prog[c % 4];
      for (const m of ch) tone(ac, master, m, at, beat * 8.5, "sawtooth", 0.03, beat * 3, beat * 2);
      tone(ac, master, ch[0] - 12, at, beat * 8.5, "sine", 0.22, 0.3, 1.2);
      kick(ac, master, at, 0.45);
      if (c % 2 === 1) kick(ac, master, at + beat * 4, 0.3);
      for (let k = 0; k < 8; k++) tone(ac, master, ch[k % 4] + 24, at + beat * k, beat * 1.4, "sine", 0.04, 0.02, 1);
    }
  } else if (id === "jazz") {
    const beat = 60 / 118;
    const prog = [[50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 59], [48, 52, 55, 59]]; // Dm7, G7, Cmaj7
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 4; k++) {
        tone(ac, master, ch[0] - 12 + [0, 4, 7, 5][k], at + k * beat, beat * 0.9, "triangle", 0.2, 0.01, 0.1);
        hat(ac, master, at + k * beat, 0.03, 0.05);
        hat(ac, master, at + (k + 0.66) * beat, 0.02, 0.04);
      }
      for (const m of ch) tone(ac, master, m + 12, at + beat * 1.5, beat * 0.6, "sine", 0.035, 0.01, 0.3);
      for (const k of [0, 2]) tone(ac, master, ch[(c + k) % 4] + 24, at + k * beat, beat * 1.6, "sine", 0.05, 0.01, 0.8);
    }
  } else if (id === "chuva") {
    const rain = [76, 74, 71, 69, 67];
    for (let c = 0, n = Math.ceil(seconds / 6); c < n; c++) {
      const at = t0 + c * 6;
      for (const m of [57, 64, 69]) tone(ac, master, m, at, 7, "sine", 0.06, 1.5, 2);
      tone(ac, master, rain[c % 5], at + 2.2, 2.4, "sine", 0.05, 0.02, 2);
    }
    for (let i = 0, n = Math.floor(seconds * 14); i < n; i++) hat(ac, master, t0 + i / 14 + ((i * 37) % 7) * 0.008, 0.01 + ((i * 13) % 5) * 0.003, 0.03);
  } else if (id === "tropical") {
    const beat = 60 / 100;
    const prog = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 8; k++) {
        hat(ac, master, at + k * beat * 0.5, 0.03, 0.03);
        if (k % 2 === 1) for (const m of ch) tone(ac, master, m + 12, at + k * beat * 0.5, beat * 0.25, "triangle", 0.03, 0.005, 0.1);
        tone(ac, master, 84 + [0, 2, 4, 7, 9, 7, 4, 2][(k + c) % 8] - 12, at + k * beat * 0.5, beat * 0.4, "triangle", 0.05, 0.005, 0.2);
      }
      tone(ac, master, ch[0] - 12, at, beat * 1.4, "sine", 0.22, 0.01, 0.2);
      tone(ac, master, ch[0] - 12, at + beat * 2.5, beat * 1.2, "sine", 0.18, 0.01, 0.2);
      kick(ac, master, at, 0.25);
    }
  } else if (id === "eletro") {
    const beat = 60 / 124;
    const prog = [[57, 60, 64], [55, 59, 62], [53, 57, 60], [55, 59, 62]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 4; k++) {
        kick(ac, master, at + k * beat, 0.4);
        hat(ac, master, at + k * beat + beat / 2, 0.04, 0.04);
      }
      for (let k = 0; k < 16; k++) tone(ac, master, ch[k % 3] + 12, at + k * beat * 0.25, beat * 0.2, "sawtooth", 0.03, 0.005, 0.05);
      tone(ac, master, ch[0] - 12, at, beat * 4, "sine", 0.22, 0.05, 0.3);
    }
  } else if (id === "folk") {
    const beat = 60 / 92;
    const prog = [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 8; k++) tone(ac, master, ch[[0, 1, 2, 1, 2, 1, 0, 1][k]] + 12, at + k * beat * 0.5, beat * 0.9, "triangle", 0.09, 0.004, 0.25);
      tone(ac, master, ch[0] - 12, at, beat * 1.8, "sine", 0.2, 0.01, 0.3);
      tone(ac, master, ch[2] - 12, at + beat * 2, beat * 1.8, "sine", 0.16, 0.01, 0.3);
    }
  } else if (id === "espacial") {
    const prog = [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]];
    for (let c = 0, n = Math.ceil(seconds / 6); c < n; c++) {
      const at = t0 + c * 6;
      for (const m of prog[c % 4]) tone(ac, master, m, at, 7, "sawtooth", 0.025, 2, 2);
      for (let k = 0; k < 6; k++) tone(ac, master, prog[c % 4][k % 3] + 36, at + k, 1.6, "sine", 0.035, 0.05, 1.2);
    }
  } else if (id === "faroeste") {
    // violão dedilhado, assobio, cascos e sino: Am, G, F, E
    const beat = 60 / 88;
    const prog = [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [40, 47, 52, 56]];
    const whistle = [76, 79, 81, 79, 76, 74, 72, 74, 76, 0, 72, 71, 69, 71, 72, 71];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      tone(ac, master, ch[0] - 12, at, beat * 1.9, "triangle", 0.2, 0.005, 0.4);
      tone(ac, master, ch[1] - 12, at + beat * 2, beat * 1.9, "triangle", 0.16, 0.005, 0.4);
      [1, 2, 3, 2, 1, 2, 3, 2].forEach((k, i) => tone(ac, master, ch[k], at + i * beat * 0.5, beat * 0.7, "triangle", 0.07, 0.003, 0.3));
      for (let k = 0; k < 4; k++) {
        hat(ac, master, at + k * beat, 0.05, 0.05);
        hat(ac, master, at + (k + 0.33) * beat, 0.03, 0.04);
      }
      kick(ac, master, at, 0.25);
      if (c % 2 === 1) {
        for (let k = 0; k < 4; k++) {
          const m = whistle[((c >> 1) * 4 + k) % whistle.length];
          if (m) tone(ac, master, m, at + k * beat, beat * 0.95, "sine", 0.09, 0.06, 0.3);
        }
      }
      if (c % 4 === 3) tone(ac, master, 84, at + beat * 3.5, beat * 2, "sine", 0.04, 0.002, 1.6);
    }
  } else if (id === "pradaria") {
    // balada de fogueira: violão lento, gaita suave e grilos
    const beat = 60 / 70;
    const prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]; // D, Bm, G, A
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      tone(ac, master, ch[0] - 12, at, beat * 3.8, "sine", 0.18, 0.01, 1);
      ch.forEach((m, i) => tone(ac, master, m, at + i * 0.05, beat * 3.6, "triangle", 0.05, 0.003, 1.2));
      [1, 2, 3, 2].forEach((k, i) => tone(ac, master, ch[k] + 12, at + (i + 0.5) * beat, beat * 0.9, "triangle", 0.05, 0.003, 0.6));
      if (c % 2 === 0) tone(ac, master, ch[2] + 12, at + beat, beat * 2.5, "sawtooth", 0.018, 0.4, 0.8);
      for (let k = 0; k < 6; k++) hat(ac, master, at + k * beat * 0.66 + 0.1, 0.008, 0.03);
    }
  } else if (id === "costaoeste") {
    // groove da costa oeste anos 90: baixo redondo, sintetizador agudo que desliza, palmas e chimbal balançado
    const beat = 60 / 92;
    const prog = [[48, 51, 55, 58], [53, 56, 60, 63], [46, 50, 53, 57], [53, 56, 60, 63]]; // Cm7, Fm7, Bb7, Fm7
    const lead = [[79, 82], [82, 80], [80, 77], [77, 75]];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      kick(ac, master, at, 0.45);
      kick(ac, master, at + beat * 1.75, 0.3);
      kick(ac, master, at + beat * 2.5, 0.4);
      snare(ac, master, at + beat, 0.16);
      snare(ac, master, at + beat * 3, 0.16);
      for (let k = 0; k < 8; k++) hat(ac, master, at + k * beat * 0.5 + (k % 2 ? beat * 0.08 : 0), k % 2 ? 0.025 : 0.045, 0.04);
      glide(ac, master, ch[0] - 22, ch[0] - 24, at, beat * 1.5, "sine", 0.28, 0.05);
      tone(ac, master, ch[0] - 24, at + beat * 2.5, beat * 0.9, "sine", 0.24, 0.01, 0.2);
      tone(ac, master, ch[0] - 12, at + beat * 3.5, beat * 0.45, "sine", 0.18, 0.01, 0.1);
      for (const m of ch) tone(ac, master, m + 12, at + beat * 0.5, beat * 0.3, "triangle", 0.03, 0.005, 0.15);
      const [a, b] = lead[c % 4];
      glide(ac, master, a - 2, a, at + beat * 0.5, beat * 1.4, "sine", 0.06, 0.15);
      glide(ac, master, a, b, at + beat * 2, beat * 1.8, "sine", 0.06, 0.4);
    }
  } else if (id === "noiteneon") {
    // synthpop noturno anos 80: acordes cortados, arpejo e solo de "sax"
    const beat = 60 / 112;
    const prog = [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 50, 55]]; // Em, C, Dm, G/B
    const sax = [71, 74, 76, 79, 76, 74, 71, 69];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      for (let k = 0; k < 4; k++) {
        kick(ac, master, at + k * beat, 0.34);
        if (k % 2 === 1) snare(ac, master, at + k * beat, 0.14);
        for (const m of ch) tone(ac, master, m + 12, at + k * beat + beat * 0.5, beat * 0.3, "sawtooth", 0.02, 0.005, 0.08);
      }
      for (let k = 0; k < 8; k++) {
        tone(ac, master, ch[0] - 12 + (k % 2 ? 12 : 0), at + k * beat * 0.5, beat * 0.4, "sawtooth", 0.06, 0.005, 0.05);
        tone(ac, master, ch[k % 3] + 24, at + k * beat * 0.5, beat * 0.3, "square", 0.018, 0.005, 0.1);
      }
      if (c % 2 === 1) [0, 1, 2, 3].forEach((k) => tone(ac, master, sax[(c * 2 + k) % 8], at + k * beat, beat * 0.9, "square", 0.035, 0.04, 0.2));
    }
  } else if (id === "trap") {
    // trap urbano: 808 que desliza, chimbal em rajadas e sinos escuros
    const beat = 60 / 140;
    const roots = [41, 41, 44, 39];
    const bell = [77, 80, 75, 77, 80, 82, 80, 75];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const r = roots[c % 4];
      kick(ac, master, at, 0.45);
      kick(ac, master, at + beat * 2.75, 0.35);
      snare(ac, master, at + beat * 2, 0.2);
      glide(ac, master, r + 5, r, at, beat * 1.6, "sine", 0.32, 0.12);
      glide(ac, master, r, r + 3, at + beat * 2.75, beat * 1.2, "sine", 0.28, 0.2);
      for (let k = 0; k < 8; k++) hat(ac, master, at + k * beat * 0.5, 0.04, 0.03);
      if (c % 2 === 1) for (let k = 0; k < 6; k++) hat(ac, master, at + beat * 3 + k * (beat / 6), 0.03, 0.02);
      for (let k = 0; k < 4; k++) tone(ac, master, bell[(c * 4 + k) % 8], at + k * beat, beat * 0.8, "sine", 0.05, 0.002, 0.6);
    }
  } else if (id === "perseguicao") {
    // perseguição: baixo em semicolcheias, cordas curtas e subida de tensão
    const beat = 60 / 150;
    const roots = [40, 40, 43, 38];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const r = roots[c % 4];
      for (let k = 0; k < 16; k++) tone(ac, master, r + (k % 4 === 3 ? 12 : 0), at + k * beat * 0.25, beat * 0.2, "sawtooth", 0.06, 0.003, 0.04);
      for (let k = 0; k < 4; k++) {
        kick(ac, master, at + k * beat, 0.38);
        hat(ac, master, at + k * beat + beat / 2, 0.05, 0.04);
      }
      snare(ac, master, at + beat, 0.15);
      snare(ac, master, at + beat * 3, 0.15);
      [0, 0.75, 1.5, 2.5, 3].forEach((p) => tone(ac, master, r + 24 + (c % 2 ? 3 : 0), at + p * beat, beat * 0.22, "sawtooth", 0.035, 0.003, 0.05));
      if (c % 4 === 3) glide(ac, master, r + 24, r + 36, at, beat * 4, "sawtooth", 0.025, beat * 4);
    }
  } else if (id === "mundoaberto") {
    // mundo aberto: trompas largas, tímpano e cordas que crescem
    const beat = 60 / 96;
    const prog = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64]]; // Dm, Bb, F, C
    const horn = [62, 65, 69, 67, 65, 62, 60, 62];
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const ch = prog[c % 4];
      const grow = Math.min(1, 0.5 + c * 0.08);
      for (const m of ch) tone(ac, master, m, at, beat * 4.2, "sawtooth", 0.022 * grow, beat, beat);
      tone(ac, master, ch[0] - 24, at, beat * 4, "sine", 0.24, 0.05, 0.5);
      kick(ac, master, at, 0.4 * grow);
      kick(ac, master, at + beat * 2, 0.25 * grow);
      kick(ac, master, at + beat * 3.5, 0.2 * grow);
      tone(ac, master, horn[(c * 2) % 8], at, beat * 1.9, "sawtooth", 0.04 * grow, 0.15, 0.4);
      tone(ac, master, horn[(c * 2 + 1) % 8], at + beat * 2, beat * 1.9, "sawtooth", 0.04 * grow, 0.15, 0.4);
      for (let k = 0; k < 8; k++) tone(ac, master, ch[k % 4] + 12, at + k * beat * 0.5, beat * 0.45, "triangle", 0.03 * grow, 0.005, 0.1);
    }
  } else {
    const beat = 60 / 84;
    const prog = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]; // Dm, Bb, F, C
    for (let c = 0, n = Math.ceil(seconds / (beat * 4)); c < n; c++) {
      const at = t0 + c * beat * 4;
      const grow = Math.min(1, 0.45 + c * 0.12);
      for (const m of prog[c % 4]) tone(ac, master, m, at, beat * 4, "sawtooth", 0.05 * grow, 0.3, 0.5);
      tone(ac, master, prog[c % 4][0] - 24, at, beat * 4, "sine", 0.25, 0.05, 0.3);
      for (let k = 0; k < 4; k++) kick(ac, master, at + k * beat, 0.5 * grow);
      for (let k = 0; k < 8; k++) tone(ac, master, prog[c % 4][k % 3] + 12, at + k * beat * 0.5, beat * 0.4, "square", 0.025 * grow, 0.01, 0.05);
    }
  }
}

let previewCtx: AudioContext | null = null;

/** Para a prévia que estiver tocando. */
export function stopPreview(): void {
  try {
    void previewCtx?.close();
  } catch {
    /* já fechado */
  }
  previewCtx = null;
}

/** Toca uns segundos da música escolhida, para ouvir antes de criar o vídeo. */
export function previewMusic(id: MusicId, seconds = 12): void {
  stopPreview();
  if (id === "mudo") return;
  try {
    const Ctor = (window as any).AudioContext ?? (window as any).webkitAudioContext;
    const ac = new Ctor() as AudioContext;
    previewCtx = ac;
    void prepareMusic(ac, id).then(() => {
      if (previewCtx === ac) scheduleMusic(ac, ac.destination, id, seconds);
    });
    setTimeout(() => {
      if (previewCtx === ac) stopPreview();
    }, seconds * 1000 + 300);
  } catch (e) {
    console.warn("[Minha Estante] prévia sem áudio", e);
  }
}
