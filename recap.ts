import { toaster } from "@decky/api";
import { finishVideo, getAvatar, getCover, getRecap, saveVideoChunk, saveVideoThumb } from "./api";
import { coverUrls } from "./cover";
import { LOOKS, drawBackground, loadImage, recordCanvas, uploadVideo, videoCanvas } from "./credits";
import type { ThemeId } from "./credits";
import { t } from "./i18n";
import type { Recap } from "./insightLogic";
import { goalPct, recapTotals } from "./insightLogic";
import type { MusicId } from "./music";
import type { Game } from "./types";

const MAX_PER_SHELF = 18;
const SPEED = 130;

/** Foto do perfil Steam: tenta as fontes do cliente. */
async function avatarUrl(): Promise<string | null> {
  const w = window as any;
  const p = w.friendStore?.self?.persona;
  const direct = p?.avatar_url_full || p?.avatar_url;
  if (direct) return direct;
  if (p?.m_strAvatarHash) return `https://avatars.steamstatic.com/${p.m_strAvatarHash}_full.jpg`;
  try {
    const users: any[] = (await w.SteamClient?.User?.GetLoginUsers?.()) ?? [];
    return (users.find((u) => u?.bMostRecent) ?? users[0])?.avatarUrl || null;
  } catch {
    return null;
  }
}

type Draw = (ctx: CanvasRenderingContext2D, y: number) => void;

const W = 720;
const H = 1280;
const covers = new Map<number, HTMLImageElement>();
let photoCache: HTMLImageElement | null = null;

async function coverImg(g: Game): Promise<HTMLImageElement | null> {
  const hit = covers.get(g.id);
  if (hit) return hit;
  const src = (await getCover(g.id).catch(() => null)) ?? coverUrls(g)[0];
  const img = src ? await loadImage(src) : null;
  if (img) covers.set(g.id, img);
  return img;
}

async function avatarImg(): Promise<HTMLImageElement | null> {
  if (photoCache) return photoCache;
  const url = await avatarUrl();
  const steamid = String((window as any).App?.m_CurrentUser?.strSteamID ?? "");
  const photo = await getAvatar(url ?? "", steamid).catch(() => null);
  photoCache = photo ? await loadImage(photo) : null;
  return photoCache;
}

/** Minutos em horas inteiras (mínimo 1 quando houver tempo). */
const hrs = (m: number): number => (m > 0 ? Math.max(1, Math.round(m / 60)) : 0);

/** Cena do recap: a mesma função desenha o vídeo gravado e a prévia da tela. */
export interface Scene {
  frame: (ctx: CanvasRenderingContext2D, time: number) => void;
  seconds: number;
  scrollEnd: number;
}

/** Monta a cena (capas e foto são carregadas uma vez e ficam em cache). */
export async function buildScene(data: Recap, games: Game[], player: string, theme: ThemeId, year: number, goal = 0): Promise<Scene> {
  const byId = new Map(games.map((g) => [g.id, g]));
  const avatar = await avatarImg();
  const look = LOOKS[theme];
  const tot = recapTotals(data);
  const items: { y: number; h: number; draw: Draw }[] = [];
  let end = H * 0.12;
  const add = (h: number, draw: Draw) => {
    items.push({ y: end, h, draw });
    end += h;
  };
  const text = (value: string, size: number, color: string, h = size * 1.6) =>
    add(h, (ctx, y) => {
      ctx.fillStyle = color;
      ctx.font = `700 ${size}px sans-serif`;
      ctx.fillText(value, W / 2, y + size, W - 60);
    });

  add(280, (ctx, y) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, y + 130, 120, 0, Math.PI * 2);
    ctx.fillStyle = "#33406a";
    ctx.fill();
    ctx.clip();
    if (avatar) ctx.drawImage(avatar, W / 2 - 120, y + 10, 240, 240);
    ctx.restore();
  });
  text(player, 48, look.title);
  text(`RECAP ${year}`, 84, look.accent, 170);
  text(t("recap_numbers", { p: tot.platinum, f: tot.finished, h: Math.round(data.minutes / 60) }), 32, look.body, 70);
  if (data.hours) text(t("recap_split", { p: hrs(data.hours.platinum), f: hrs(data.hours.finished) }), 28, look.label, 70);
  const pct = goalPct(tot.finished, goal);
  if (pct !== null) text(t("recap_goal", { n: tot.finished, goal, pct }), 30, look.accent, 100);
  add(60, () => undefined);

  const shelves: [string, number[], number | undefined][] = [
    [t("st_platinum"), data.platinum, data.hours?.platinum],
    [t("st_finished"), data.finished, data.hours?.finished],
    [t("st_playing"), data.playing, data.hours?.playing],
    [t("st_live"), data.live ?? [], data.hours?.live],
  ];
  const gameMin = (g: Game): number => data.game_min?.[String(g.id)] ?? 0;
  for (const [label, ids, mins] of shelves) {
    const list = ids.map((id) => byId.get(id)).filter((g): g is Game => !!g);
    if (!list.length) continue;
    text(mins ? `${label} · ${list.length} · ${hrs(mins)} h` : `${label} · ${list.length}`, 44, look.accent, 100);
    const imgs = await Promise.all(list.slice(0, MAX_PER_SHELF).map(async (g) => ({ g, img: await coverImg(g) })));
    for (let i = 0; i < imgs.length; i += 3) {
      const row = imgs.slice(i, i + 3);
      add(330, (ctx, y) => {
        row.forEach((c, k) => {
          const x = 60 + k * 210;
          if (c.img) ctx.drawImage(c.img, x, y, 180, 270);
          else {
            ctx.fillStyle = "#2b3350";
            ctx.fillRect(x, y, 180, 270);
            ctx.fillStyle = "#fff";
            ctx.font = "600 20px sans-serif";
            ctx.fillText(c.g.name, x + 90, y + 135, 160);
          }
        });
        row.forEach((c, k) => {
          const m = gameMin(c.g);
          if (m < 60) return;
          // selo com as horas do jogo na base da capa
          const x = 60 + k * 210;
          ctx.fillStyle = "rgba(0,0,0,.72)";
          ctx.fillRect(x, y + 230, 180, 40);
          ctx.fillStyle = "#fff";
          ctx.font = "700 24px sans-serif";
          ctx.fillText(`${hrs(m)} h`, x + 90, y + 250, 170);
        });
        ctx.fillStyle = "#6b4a33"; // prateleira
        ctx.fillRect(30, y + 270, W - 60, 22);
      });
    }
    if (list.length > MAX_PER_SHELF) text(`+${list.length - MAX_PER_SHELF}`, 36, look.body);
  }
  if (data.top.length) {
    text(t("top_games"), 44, look.accent, 100);
    data.top.forEach((x, i) => text(`${i + 1}. ${byId.get(x.id)?.name ?? "?"} · ${Math.round(x.min / 60)} h`, 30, look.body));
  }
  if (data.genres.length) {
    text(t("recap_styles"), 44, look.accent, 120);
    data.genres.forEach((g, i) => text(`${["🥇", "🥈", "🥉"][i]} ${g}`, 40, look.body));
  }
  add(H / 2, () => undefined);
  text(t("recap_end", { year: year + 1 }), 46, look.title);

  const last = end - H * 0.6;
  return {
    seconds: last / SPEED + 6,
    scrollEnd: last,
    frame: (ctx, time) => {
      const scroll = Math.max(0, Math.min(last, (time - 2) * SPEED)); // 2 s parado na abertura
      drawBackground(ctx, theme, time);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const it of items) {
        const y = it.y - scroll;
        if (y + it.h > 0 && y < H) it.draw(ctx, y);
      }
    },
  };
}

/** Prévia ao vivo da cena (mesmo desenho do MP4), repetindo em laço. Devolve a função que para. */
export function playScene(canvas: HTMLCanvasElement, scene: Scene): () => void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  const start = performance.now();
  const tick = () => scene.frame(ctx, ((performance.now() - start) / 1000) % scene.seconds);
  tick();
  const timer = setInterval(tick, 50);
  return () => clearInterval(timer);
}

let busy = false;

/** Cria o vídeo "Recap do ano" em segundo plano. */
export async function startRecap(year: number, games: Game[], player: string, theme: ThemeId, music: MusicId, goal = 0, onProgress: (p: number) => void = () => undefined): Promise<void> {
  if (busy) return;
  busy = true;
  const name = `Recap ${year}`;
  toaster.toast({ title: t("video_started"), body: t("video_started_body") });
  try {
    const data = await getRecap(year);
    const scene = await buildScene(data, games, player, theme, year, goal);
    const { canvas, ctx } = videoCanvas();
    let poster = "";
    const blob = await recordCanvas(canvas, scene.seconds, music, (time) => scene.frame(ctx, time), onProgress, (p) => (poster = p));
    const file = await uploadVideo(blob, name, saveVideoChunk);
    const fin = await finishVideo(name, file.toLowerCase().endsWith(".mp4") ? "mp4" : "webm").catch(() => null);
    if (poster) await saveVideoThumb(name, poster).catch(() => undefined);
    toaster.toast({ title: t("video_saved"), body: fin?.converted ? fin.file : file });
  } catch (e) {
    console.warn("[Minha Estante] recap", e);
    toaster.toast({ title: t("video_error"), body: name });
  } finally {
    busy = false;
  }
}
