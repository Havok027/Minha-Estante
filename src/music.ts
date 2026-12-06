/** Músicas dos créditos, sintetizadas na hora (sem arquivos de áudio, sem direitos autorais). */
export type MusicId = "padrao" | "vitoria" | "calmaria" | "epico" | "mudo";

export const MUSICS: { id: MusicId; label: string }[] = [
  { id: "padrao", label: "Padrão" },
  { id: "vitoria", label: "🏆 Vitória 8-bit" },
  { id: "calmaria", label: "🌙 Calmaria" },
  { id: "epico", label: "⚔️ Épico" },
  { id: "mudo", label: "🔇 Sem música" },
];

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

const CHORDS_C = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]; // C, Am, F, G (relativos)

/** Agenda a música inteira no AudioContext, com fade-out nos últimos 2 s. */
export function scheduleMusic(ac: AudioContext, dest: AudioNode, id: MusicId, seconds: number): void {
  if (id === "mudo") return;
  const t0 = ac.currentTime + 0.1;
  const master = ac.createGain();
  master.gain.setValueAtTime(0.9, t0);
  master.gain.setValueAtTime(0.9, t0 + Math.max(0, seconds - 2));
  master.gain.linearRampToValueAtTime(0.0001, t0 + seconds);
  master.connect(dest);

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
    scheduleMusic(ac, ac.destination, id, seconds);
    setTimeout(() => {
      if (previewCtx === ac) stopPreview();
    }, seconds * 1000 + 300);
  } catch (e) {
    console.warn("[Minha Estante] prévia sem áudio", e);
  }
}
