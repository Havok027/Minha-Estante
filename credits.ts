import { prepareMusic, scheduleMusic } from "./music";
import type { MusicId } from "./music";
import { drawGameFx } from "./fxGames";

export interface CreditBlock {
  label: string;
  value: string;
}

export type ThemeId = "classico" | "espaco" | "neon" | "matrix" | "aurora" | "pixels" | "brasas" | "ondas" | "neve" | "vagalumes" | "hiper" | "confete" | "sakura" | "chuva" | "bolhas" | "pulso" | "cometas" | "fogos" | "relampago" | "grade" | "galaxia" | "fundo" | "faroeste" | "tropneon" | "costa" | "noir" | "tatico" | "sombrio" | "glitch";
export const THEMES: ThemeId[] = ["classico", "espaco", "neon", "matrix", "aurora", "pixels", "brasas", "ondas", "neve", "vagalumes", "hiper", "confete", "sakura", "chuva", "bolhas", "pulso", "cometas", "fogos", "relampago", "grade", "galaxia", "fundo", "faroeste", "tropneon", "costa", "noir", "tatico", "sombrio", "glitch"];

export interface CreditsData {
  theme?: ThemeId;
  title: string;
  subtitle: string; // ex.: ZERADO EM 06 · DEZ · 2026
  coverUrl: string | null;
  blocks: CreditBlock[];
}

const W = 720;
const H = 1280;
const FPS = 30;
const SPEED = 95; // px por segundo
const GOLD = "#e8a33d";

export function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 6000);
    img.src = url;
  });
}

interface Item {
  kind: "cover" | "title" | "sub" | "block" | "end";
  y: number;
  block?: CreditBlock;
  lines?: string[];
}

/** Quebra o texto em linhas que cabem na largura (palavras longas são cortadas). */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW) {
        line = test;
        continue;
      }
      if (line) out.push(line);
      line = fitText(ctx, word, maxW);
    }
    out.push(line);
  }
  return out.length ? out.slice(0, 14) : [""];
}

function layout(
  d: CreditsData, hasCover: boolean, ctx: CanvasRenderingContext2D
): { items: Item[]; endY: number } {
  const items: Item[] = [];
  let y = H + 60;
  if (hasCover) {
    items.push({ kind: "cover", y });
    y += 420;
  }
  items.push({ kind: "title", y });
  y += 70;
  items.push({ kind: "sub", y });
  y += 150;
  ctx.font = "500 38px sans-serif";
  for (const b of d.blocks) {
    const lines = wrapLines(ctx, b.value, W - 90);
    items.push({ kind: "block", y, block: b, lines });
    y += 100 + lines.length * 48;
  }
  items.push({ kind: "end", y: y + 20 });
  return { items, endY: y + 20 };
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
  return s + "…";
}

interface Look {
  title: string;
  body: string;
  label: string;
  accent: string;
  shadow: boolean;
  crawl: boolean;
  /** Crawl profundo: o texto some num ponto de fuga, em perspectiva forte. */
  deep?: boolean;
}

export const LOOKS: Record<ThemeId, Look> = {
  classico: { title: "#fff", body: "#fff", label: "#8a8a8a", accent: GOLD, shadow: false, crawl: false },
  espaco: { title: "#ffe066", body: "#ffe066", label: "#c9a93a", accent: "#ffd23f", shadow: true, crawl: true },
  neon: { title: "#fff", body: "#fdf2ff", label: "#e08bff", accent: "#ff5ec4", shadow: true, crawl: false },
  matrix: { title: "#e6ffe6", body: "#d7ffd7", label: "#5fe38a", accent: "#39ff7a", shadow: true, crawl: false },
  aurora: { title: "#fff", body: "#f2fff9", label: "#8fe3c8", accent: "#5ef2c0", shadow: true, crawl: false },
  pixels: { title: "#fff", body: "#f4f6ff", label: "#9db4ff", accent: "#ffd23f", shadow: true, crawl: false },
  brasas: { title: "#fff", body: "#fff4e6", label: "#e0a070", accent: "#ff9340", shadow: true, crawl: false },
  ondas: { title: "#fff", body: "#eaf6ff", label: "#8cc4f0", accent: "#5cc8ff", shadow: true, crawl: false },
  neve: { title: "#fff", body: "#f3f8ff", label: "#a9c1de", accent: "#bfe3ff", shadow: true, crawl: false },
  vagalumes: { title: "#fff", body: "#f6ffe8", label: "#a8c77a", accent: "#d9ff6b", shadow: true, crawl: false },
  hiper: { title: "#fff", body: "#eef1ff", label: "#93a4e8", accent: "#7fd4ff", shadow: true, crawl: false },
  confete: { title: "#fff", body: "#fff", label: "#d3b3ee", accent: "#ffd23f", shadow: true, crawl: false },
  sakura: { title: "#fff", body: "#fff1f7", label: "#e8a7c3", accent: "#ff9ec7", shadow: true, crawl: false },
  chuva: { title: "#fff", body: "#eafcff", label: "#7fcfe0", accent: "#58f3ff", shadow: true, crawl: false },
  bolhas: { title: "#fff", body: "#eefaff", label: "#8cc9e0", accent: "#7fe6ff", shadow: true, crawl: false },
  pulso: { title: "#fff", body: "#f8efff", label: "#bf9be0", accent: "#c77dff", shadow: true, crawl: false },
  cometas: { title: "#fff", body: "#fffbe8", label: "#d6c58a", accent: "#ffe27a", shadow: true, crawl: false },
  fogos: { title: "#fff", body: "#fff6ee", label: "#e6b48a", accent: "#ff8c5a", shadow: true, crawl: false },
  relampago: { title: "#fff", body: "#eef4ff", label: "#9bb4e6", accent: "#a9c8ff", shadow: true, crawl: false },
  grade: { title: "#fff", body: "#fff0fb", label: "#d99be0", accent: "#ff4fd8", shadow: true, crawl: false },
  galaxia: { title: "#ffd84a", body: "#ffd84a", label: "#c9a93a", accent: "#ffd84a", shadow: true, crawl: true, deep: true },
  fundo: { title: "#fff", body: "#fff", label: "#9aa3b5", accent: "#e8c46a", shadow: true, crawl: false },
  faroeste: { title: "#fff3dc", body: "#fff0d6", label: "#d9a066", accent: "#f0a64a", shadow: true, crawl: false },
  tropneon: { title: "#fff", body: "#fff0fa", label: "#ff9ad5", accent: "#ff6ec7", shadow: true, crawl: false },
  costa: { title: "#fff", body: "#f4ffe8", label: "#b7d98a", accent: "#9ae66e", shadow: true, crawl: false },
  noir: { title: "#fff", body: "#ececec", label: "#9a9a9a", accent: "#d8d8d8", shadow: true, crawl: false },
  tatico: { title: "#fff", body: "#f1fff4", label: "#8fd6a4", accent: "#ffb84d", shadow: true, crawl: false },
  sombrio: { title: "#fff6df", body: "#f6ecd2", label: "#b89c62", accent: "#e6c36a", shadow: true, crawl: false },
  glitch: { title: "#fff", body: "#f2f6ff", label: "#8fe9ff", accent: "#ff3b6b", shadow: true, crawl: false },
};

/** Número pseudo-aleatório fixo (0..1), para o fundo ser o mesmo a cada quadro. */
const rnd = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Escurece o fundo animado: garante contraste do texto dos créditos sobre qualquer efeito. */
function scrim(ctx: CanvasRenderingContext2D, a: number): void {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.fillRect(0, 0, W, H);
}


/** Efeitos novos (v0.16): pétalas, chuva neon, bolhas, pulso e cometas. Sempre sob um véu escuro, para o texto ficar legível. */
function drawFx(ctx: CanvasRenderingContext2D, theme: ThemeId, t: number): boolean {
  if (theme === "sakura") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1a0714");
    g.addColorStop(1, "#33102a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const sp = 28 + rnd(i + 5) * 40;
      const y = ((rnd(i + 1) * (H + 80) + t * sp) % (H + 80)) - 40;
      const x = rnd(i + 70) * W + Math.sin(t * (0.5 + rnd(i + 2)) + i) * 34;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (0.6 + rnd(i + 3)) + i);
      ctx.globalAlpha = 0.28 + 0.2 * rnd(i + 9);
      ctx.fillStyle = rnd(i + 12) > 0.4 ? "#ff9ec7" : "#ffd0e4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 + rnd(i + 8) * 4, 8 + rnd(i + 6) * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    scrim(ctx, 0.22);
    return true;
  }
  if (theme === "chuva") {
    ctx.fillStyle = "#04050f";
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const sp = 380 + rnd(i + 5) * 420;
      const y = ((rnd(i + 1) * (H + 200) + t * sp) % (H + 200)) - 100;
      const x = rnd(i + 70) * (W + 120) - 60 - y * 0.12;
      ctx.strokeStyle = rnd(i + 4) > 0.5 ? "rgba(88,243,255,.4)" : "rgba(255,94,196,.34)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y - 34 - rnd(i + 9) * 24);
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, H * 0.8, 0, H);
    g.addColorStop(0, "rgba(88,243,255,0)");
    g.addColorStop(1, "rgba(88,243,255,.14)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.8, W, H * 0.2);
    scrim(ctx, 0.18);
    return true;
  }
  if (theme === "bolhas") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#021a2b");
    g.addColorStop(1, "#04324d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const sp = 18 + rnd(i + 5) * 46;
      const y = H + 40 - ((rnd(i + 1) * (H + 80) + t * sp) % (H + 80));
      const x = rnd(i + 70) * W + Math.sin(t * (0.5 + rnd(i + 2)) + i) * 20;
      const r = 5 + rnd(i + 8) * 22;
      ctx.strokeStyle = `rgba(127,230,255,${0.18 + 0.2 * rnd(i + 3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.35, Math.max(1.5, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }
    scrim(ctx, 0.2);
    return true;
  }
  if (theme === "pulso") {
    ctx.fillStyle = "#08040f";
    ctx.fillRect(0, 0, W, H);
    const cols = ["199,125,255", "94,200,255", "255,94,196"];
    for (let k = 0; k < 5; k++) {
      const f = ((t / 4 + k / 5) % 1);
      ctx.strokeStyle = `rgba(${cols[k % 3]},${0.5 * (1 - f)})`;
      ctx.lineWidth = 2 + 4 * (1 - f);
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.45, 40 + f * 640, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const h = 20 + (0.5 + 0.5 * Math.sin(t * (2 + rnd(i + 3) * 3) + i)) * 90;
      ctx.fillStyle = "rgba(199,125,255,.3)";
      ctx.fillRect(i * (W / 24) + 4, H - h, W / 24 - 8, h);
    }
    scrim(ctx, 0.28);
    return true;
  }
  if (theme === "cometas") {
    ctx.fillStyle = "#03040c";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.15 + 0.3 * Math.max(0, Math.sin(t * (1 + rnd(i + 3) * 2) + i));
      ctx.fillStyle = "#fff";
      ctx.fillRect(rnd(i + 50) * W, rnd(i + 1) * H, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const f = (t * (0.12 + rnd(i + 5) * 0.1) + rnd(i + 1)) % 1;
      const x = W + 120 - f * (W + 420) - rnd(i + 2) * 80;
      const y = -120 + f * (H + 240) * (0.5 + rnd(i + 7) * 0.5);
      const g = ctx.createLinearGradient(x, y, x + 150, y - 100);
      g.addColorStop(0, "rgba(255,226,122,.7)");
      g.addColorStop(1, "rgba(255,226,122,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 150, y - 100);
      ctx.stroke();
    }
    scrim(ctx, 0.2);
    return true;
  }
  if (theme === "fogos") {
    ctx.fillStyle = "#050612";
    ctx.fillRect(0, 0, W, H);
    const cols = ["255,140,90", "255,226,122", "120,220,255", "255,120,200"];
    for (let k = 0; k < 6; k++) {
      const f = (t / 3.2 + rnd(k + 9)) % 1;
      const cx = 90 + rnd(k + 1) * (W - 180);
      const cy = 160 + rnd(k + 4) * H * 0.5;
      if (f < 0.25) {
        ctx.fillStyle = "rgba(255,230,180,.8)";
        ctx.fillRect(cx - 1.5, cy + (1 - f / 0.25) * 260, 3, 12);
        continue;
      }
      const e = (f - 0.25) / 0.75;
      ctx.fillStyle = `rgba(${cols[k % 4]},${1 - e})`;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const r = e * (90 + rnd(k * 7 + i) * 60);
        ctx.fillRect(cx + Math.cos(a) * r - 2, cy + Math.sin(a) * r + e * e * 50 - 2, 4, 4);
      }
    }
    scrim(ctx, 0.3);
    return true;
  }
  if (theme === "relampago") {
    ctx.fillStyle = "#04060f";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      const x = rnd(i + 1) * W;
      const y = ((t * (500 + rnd(i + 2) * 300) + rnd(i + 3) * H) % (H + 60)) - 30;
      ctx.strokeStyle = "rgba(150,190,255,.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 24);
      ctx.stroke();
    }
    const cyc = t % 5;
    if (cyc < 0.35) {
      ctx.fillStyle = `rgba(200,220,255,${0.22 * (1 - cyc / 0.35)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(230,240,255,${1 - cyc / 0.35})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let x = 120 + rnd(Math.floor(t / 5) + 1) * (W - 240);
      let y = 0;
      ctx.moveTo(x, y);
      for (let i = 0; i < 9; i++) {
        x += (rnd(Math.floor(t / 5) * 11 + i) - 0.5) * 90;
        y += H * 0.09;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    scrim(ctx, 0.3);
    return true;
  }
  if (theme === "grade") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#14052e");
    g.addColorStop(0.55, "#3b0a4f");
    g.addColorStop(1, "#08020f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const hz = H * 0.55;
    ctx.fillStyle = "rgba(255,79,216,.35)";
    ctx.beginPath();
    ctx.arc(W / 2, hz - 10, 150, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,79,216,.45)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const f = ((i + (t * 0.6) % 1) / 12) ** 2;
      const y = hz + f * (H - hz);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 14, hz);
      ctx.lineTo(W / 2 + i * 150, H);
      ctx.stroke();
    }
    scrim(ctx, 0.3);
    return true;
  }
  return false;
}
function drawBackgroundNew(ctx: CanvasRenderingContext2D, theme: ThemeId, t: number): boolean {
  if (drawGameFx(ctx, theme, t, W, H)) return true;
  if (drawFx(ctx, theme, t)) return true;
  if (theme === "aurora") {
    ctx.fillStyle = "#030812";
    ctx.fillRect(0, 0, W, H);
    const cols = ["94,242,192", "120,140,255", "190,110,255"];
    for (let b = 0; b < 3; b++) {
      const base = H * (0.22 + b * 0.2);
      const g = ctx.createLinearGradient(0, base - 120, 0, base + 220);
      g.addColorStop(0, `rgba(${cols[b]},0)`);
      g.addColorStop(0.45, `rgba(${cols[b]},.17)`);
      g.addColorStop(1, `rgba(${cols[b]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, base - 120);
      for (let x = 0; x <= W; x += 24) ctx.lineTo(x, base + Math.sin(x * 0.008 + t * (0.35 + b * 0.12) + b * 2) * 70 - 120);
      ctx.lineTo(W, base + 220);
      ctx.lineTo(0, base + 220);
      ctx.closePath();
      ctx.fill();
    }
    scrim(ctx, 0.3);
    return true;
  }
  if (theme === "pixels") {
    ctx.fillStyle = "#060616";
    ctx.fillRect(0, 0, W, H);
    const pal = ["#ff4d6d", "#ffd23f", "#4dd2ff", "#7cff6b", "#b46bff"];
    for (let i = 0; i < 70; i++) {
      const sz = 8 + Math.floor(rnd(i + 4) * 2) * 8;
      const sp = 14 + rnd(i + 20) * 40;
      const y = Math.floor(((rnd(i + 1) * H + t * sp) % (H + 40)) / 8) * 8 - 20;
      const x = Math.floor((rnd(i + 60) * W) / 8) * 8;
      ctx.globalAlpha = 0.14 + 0.1 * rnd(i + 9);
      ctx.fillStyle = pal[Math.floor(rnd(i + 33) * pal.length)];
      ctx.fillRect(x, y, sz, sz);
    }
    ctx.globalAlpha = 1;
    scrim(ctx, 0.25);
    return true;
  }
  if (theme === "brasas") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#080302");
    g.addColorStop(1, "#2a0e05");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) {
      const sp = 22 + rnd(i + 5) * 55;
      const y = H + 20 - ((rnd(i + 1) * (H + 40) + t * sp) % (H + 40));
      const x = rnd(i + 70) * W + Math.sin(t * (0.6 + rnd(i + 2)) + i) * 16;
      const r = 1 + rnd(i + 8) * 2.4;
      const fl = 0.5 + 0.5 * Math.sin(t * (2 + rnd(i + 3) * 3) + i);
      ctx.globalAlpha = (0.15 + 0.3 * fl) * (0.4 + 0.6 * (y / H));
      ctx.fillStyle = rnd(i + 12) > 0.5 ? "#ff8a2b" : "#ffc15e";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    scrim(ctx, 0.2);
    return true;
  }
  if (theme === "ondas") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#020a16");
    g.addColorStop(1, "#05213a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `rgba(92,200,255,${0.05 + i * 0.012})`;
      ctx.beginPath();
      const base = H * 0.18 + i * (H * 0.1);
      for (let x = 0; x <= W; x += 16) {
        const y = base + Math.sin(x * 0.012 + t * (0.5 + i * 0.05) + i * 1.7) * (14 + i * 2);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    scrim(ctx, 0.25);
    return true;
  }
  if (theme === "neve" || theme === "vagalumes" || theme === "hiper" || theme === "confete") {
    ctx.fillStyle = { neve: "#07111f", vagalumes: "#04100a", hiper: "#02020c", confete: "#12081f" }[theme];
    ctx.fillRect(0, 0, W, H);
    const pal = ["#ff4d6d", "#ffd23f", "#4dd2ff", "#7cff6b", "#b46bff"];
    for (let i = 0; i < 110; i++) {
      const sp = 25 + rnd(i + 5) * 60;
      const fall = (rnd(i + 1) * H + t * sp) % H;
      const x = rnd(i + 70) * W + Math.sin(t * (0.5 + rnd(i + 2)) + i) * 22;
      if (theme === "hiper") {
        const ang = rnd(i + 8) * Math.PI * 2;
        const f = (rnd(i + 1) + t * (0.12 + rnd(i + 5) * 0.2)) % 1;
        const d = f * f * 760;
        ctx.strokeStyle = `rgba(150,200,255,${0.6 * f})`;
        ctx.lineWidth = 1 + f * 2;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(ang) * d, H / 2 + Math.sin(ang) * d);
        ctx.lineTo(W / 2 + Math.cos(ang) * d * 1.18, H / 2 + Math.sin(ang) * d * 1.18);
        ctx.stroke();
      } else if (theme === "confete") {
        ctx.save();
        ctx.translate(x, fall);
        ctx.rotate(t * (1 + rnd(i + 3) * 2) + i);
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = pal[i % pal.length];
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
      } else {
        const fly = theme === "vagalumes";
        const y = fly ? rnd(i + 1) * H + Math.cos(t * (0.4 + rnd(i + 4)) + i) * 40 : fall;
        ctx.globalAlpha = fly ? 0.1 + 0.5 * Math.max(0, Math.sin(t * (1 + rnd(i + 3) * 2) + i)) : 0.5;
        ctx.fillStyle = fly ? "#d9ff6b" : "#fff";
        ctx.beginPath();
        ctx.arc(x, y, 1.5 + rnd(i + 8) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    scrim(ctx, 0.2);
    return true;
  }
  return false;
}

/** Fundos animados e discretos (ficam bem atrás do texto para não atrapalhar a leitura). */
export function drawBackground(ctx: CanvasRenderingContext2D, theme: ThemeId, t: number): void {
  drawBase(ctx, theme, t);
  drawSparks(ctx, theme, t);
}

/** Camada extra em todos os temas: halo que respira e faíscas na cor do tema, discretos atrás do texto. */
function drawSparks(ctx: CanvasRenderingContext2D, theme: ThemeId, t: number): void {
  ctx.save();
  ctx.fillStyle = LOOKS[theme].accent;
  ctx.globalAlpha = 0.025 + 0.02 * Math.sin(t * 1.4);
  for (const r of [420, 300, 190]) {
    ctx.beginPath();
    ctx.arc(W / 2, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 28; i++) {
    const a = Math.max(0, Math.sin(t * (1.2 + rnd(i + 3)) + i * 2));
    const x = rnd(i + 201) * W;
    const y = rnd(i + 301) * H;
    const s = 3 + 7 * a;
    ctx.globalAlpha = 0.45 * a;
    ctx.fillRect(x - s, y - 1, s * 2, 2);
    ctx.fillRect(x - 1, y - s, 2, s * 2);
  }
  ctx.restore();
}

function drawBase(ctx: CanvasRenderingContext2D, theme: ThemeId, t: number): void {
  if (drawBackgroundNew(ctx, theme, t)) return;
  if (theme === "classico") {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (theme === "espaco") {
    ctx.fillStyle = "#02030a";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 140; i++) {
      const sp = 4 + rnd(i + 9) * 10; // px/s: estrelas distantes andam mais devagar
      const y = (rnd(i + 1) * H + t * sp) % H;
      const x = rnd(i + 50) * W;
      const tw = 0.35 + 0.35 * Math.sin(t * (1 + rnd(i + 3) * 2) + i);
      ctx.globalAlpha = Math.max(0.1, tw);
      ctx.fillStyle = "#fff";
      const r = 0.6 + rnd(i + 7) * 1.2;
      ctx.fillRect(x, y, r, r);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (theme === "neon") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0d0221");
    g.addColorStop(0.6, "#2b0a4f");
    g.addColorStop(1, "#4a0f5c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // grade em perspectiva no chão, bem apagada
    const hy = H * 0.68;
    ctx.strokeStyle = "rgba(255,94,196,.28)";
    ctx.lineWidth = 2;
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 14, hy);
      ctx.lineTo(W / 2 + i * 120, H);
      ctx.stroke();
    }
    for (let k = 0; k < 9; k++) {
      const f = ((k + (t * 0.6) % 1) / 9) ** 2;
      const y = hy + f * (H - hy);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    return;
  }
  // matrix: chuva de caracteres bem fraca
  ctx.fillStyle = "#010a04";
  ctx.fillRect(0, 0, W, H);
  ctx.font = "600 20px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const chars = "01ｱｲｳｴｵｶｷｸｹｺ";
  for (let col = 0; col < 24; col++) {
    const x = col * 30 + 15;
    const sp = 60 + rnd(col) * 120;
    const head = (rnd(col + 40) * H + t * sp) % (H + 400);
    for (let k = 0; k < 14; k++) {
      const y = head - k * 24;
      if (y < -20 || y > H + 20) continue;
      ctx.globalAlpha = Math.max(0, 0.22 - k * 0.016);
      ctx.fillStyle = k === 0 ? "#b6ffd0" : "#2bd66a";
      ctx.fillText(chars[Math.floor(rnd(col * 31 + k + Math.floor(t * 3)) * chars.length)], x, y);
    }
  }
  ctx.globalAlpha = 1;
}

function draw(
  ctx: CanvasRenderingContext2D, d: CreditsData, cover: HTMLImageElement | null,
  items: Item[], scroll: number, t: number
): void {
  const theme: ThemeId = d.theme ?? "classico";
  const look = LOOKS[theme];
  drawBackground(ctx, theme, t);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = W / 2;
  for (const it of items) {
    const y = it.y - scroll;
    if (y < -300 || y > H + 300) continue;
    // "crawl": quanto mais alto na tela, menor (efeito de perspectiva, sem perder a leitura)
    const f = Math.max(0, Math.min(1, y / H));
    const s = look.deep ? 0.18 + 0.82 * Math.pow(f, 1.25) : look.crawl ? 0.6 + 0.4 * f : 1;
    ctx.save();
    if (look.deep) ctx.globalAlpha = Math.max(0, Math.min(1, (f - 0.06) / 0.3));
    ctx.translate(cx, y);
    // crawl profundo: além de diminuir, achata na vertical (o texto "deita" rumo ao horizonte)
    ctx.scale(s, look.deep ? s * (0.55 + 0.45 * f) : s);
    ctx.translate(-cx, -y);
    ctx.shadowColor = look.shadow ? "rgba(0,0,0,.85)" : "transparent";
    ctx.shadowBlur = look.shadow ? 8 : 0;
    if (it.kind === "cover" && cover) {
      const w = 260;
      const h = 390;
      ctx.shadowColor = "rgba(255,255,255,.18)";
      ctx.shadowBlur = 30;
      ctx.drawImage(cover, cx - w / 2, y, w, h);
    } else if (it.kind === "title") {
      ctx.fillStyle = look.title;
      ctx.font = "700 60px sans-serif";
      ctx.fillText(fitText(ctx, d.title, W - 80), cx, y);
    } else if (it.kind === "sub") {
      ctx.fillStyle = look.accent;
      ctx.font = "600 24px sans-serif";
      ctx.fillText(fitText(ctx, d.subtitle, W - 80), cx, y);
    } else if (it.kind === "block" && it.block) {
      ctx.fillStyle = look.label;
      ctx.font = "600 20px sans-serif";
      ctx.fillText(it.block.label.toUpperCase().split("").join("\u200A"), cx, y);
      ctx.fillStyle = look.body;
      ctx.font = "500 38px sans-serif";
      (it.lines ?? [it.block.value]).forEach((ln, i) => ctx.fillText(ln, cx, y + 52 + i * 48));
    } else if (it.kind === "end") {
      ctx.fillStyle = look.title;
      ctx.font = "700 54px sans-serif";
      ctx.fillText("Fim.", cx, y);
    }
    ctx.restore();
  }
  // desbotado no topo e na base
  for (const [y0, y1, a, b] of [[0, 190, 1, 0], [H - 190, H, 0, 1]] as const) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, `rgba(0,0,0,${b})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, y1 - y0);
  }
  ctx.fillStyle = "#777";
  ctx.font = "600 17px sans-serif";
  ctx.fillText("C R É D I T O S   F I N A I S", cx, 48);
}

/** Prévia animada do tema na janela de vídeo, com o mesmo desenho do vídeo final. Devolve a função que para. */
export function previewTheme(canvas: HTMLCanvasElement, d: CreditsData): () => void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  const { items, endY } = layout(d, false, ctx);
  const first = H * 0.65; // o texto já começa visível
  const start = performance.now();
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    draw(ctx, d, null, items, first + ((t * SPEED) % (endY - first)), t);
  };
  tick();
  const timer = setInterval(tick, 1000 / 20);
  return () => clearInterval(timer);
}

function pickMime(): string {
  const list = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4",
    "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm",
  ];
  const R: any = (window as any).MediaRecorder;
  return list.find((m) => R?.isTypeSupported?.(m)) ?? "video/webm";
}

/** Desenha os créditos subindo (como o "Rolar os créditos" do app), grava com a música escolhida e devolve o vídeo. */
export async function renderCredits(
  d: CreditsData, music: MusicId, onProgress: (p: number) => void, onPoster?: (b64: string) => void
): Promise<Blob> {
  const cover = d.coverUrl ? await loadImage(d.coverUrl) : null;
  const { canvas, ctx } = videoCanvas();
  const { items, endY } = layout(d, !!cover, ctx);
  const endScroll = endY - H / 2;
  const frame = (t: number) => draw(ctx, d, cover, items, Math.min(endScroll, t * SPEED), t);
  return recordCanvas(canvas, endScroll / SPEED + 3.5, music, frame, onProgress, onPoster);
}

export function videoCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  return { canvas, ctx };
}

/** Grava o canvas com a música; frame(t) desenha o instante t (segundos). */
export async function recordCanvas(
  canvas: HTMLCanvasElement, seconds: number, music: MusicId, frame: (t: number) => void,
  onProgress: (p: number) => void, onPoster?: (b64: string) => void
): Promise<Blob> {
  const stream: MediaStream = (canvas as any).captureStream(FPS);

  let ac: AudioContext | null = null;
  if (music !== "mudo") {
    try {
      const Ctor = (window as any).AudioContext ?? (window as any).webkitAudioContext;
      ac = new Ctor() as AudioContext;
      const dest = ac.createMediaStreamDestination();
      await prepareMusic(ac, music);
      scheduleMusic(ac, dest, music, seconds);
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    } catch (e) {
      console.warn("[Minha Estante] sem áudio no vídeo", e);
      ac = null;
    }
  }

  const rec = new MediaRecorder(stream, { mimeType: pickMime(), videoBitsPerSecond: 2_500_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || "video/webm" }));
    rec.onerror = () => reject(new Error("falha ao gravar"));
  });

  let posterDone = false;
  const snapshot = () => {
    // miniatura (JPEG pequeno) do quadro de abertura, para o gerenciador de vídeos
    try {
      const small = document.createElement("canvas");
      small.width = 135;
      small.height = Math.round((135 * H) / W);
      small.getContext("2d")?.drawImage(canvas, 0, 0, small.width, small.height);
      onPoster?.(small.toDataURL("image/jpeg", 0.7).split(",")[1]);
    } catch {
      /* sem miniatura */
    }
  };

  const start = performance.now();
  rec.start(500);
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      frame(t);
      if (!posterDone && t >= 1.2) {
        posterDone = true;
        snapshot();
      }
      onProgress(Math.min(1, t / seconds));
      if (t >= seconds) {
        clearInterval(timer);
        resolve();
      }
    };
    const timer = setInterval(tick, 1000 / FPS);
    tick();
  });
  rec.stop();
  const blob = await done;
  stream.getTracks().forEach((tr) => tr.stop());
  void ac?.close();
  return blob;
}

/** Envia o vídeo ao backend em pedaços (base64) e devolve o caminho do arquivo salvo. */
export async function uploadVideo(
  blob: Blob, name: string, send: (name: string, index: number, b64: string, ext: string) => Promise<string>
): Promise<string> {
  const ext = blob.type.includes("mp4") ? "mp4" : "webm";
  const buf = new Uint8Array(await blob.arrayBuffer());
  const STEP = 3 * 65536; // múltiplo de 3: cada pedaço vira base64 sem sobras
  let path = "";
  for (let i = 0, n = 0; i < buf.length; i += STEP, n++) {
    const slice = buf.subarray(i, i + STEP);
    let bin = "";
    for (let k = 0; k < slice.length; k += 8192) bin += String.fromCharCode(...slice.subarray(k, k + 8192));
    path = await send(name, n, btoa(bin), ext);
  }
  return path;
}
