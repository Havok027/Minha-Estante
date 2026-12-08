import { toaster } from "@decky/api";
import { finishVideo, getAvatar, getCover, getRecap, saveVideoChunk, saveVideoThumb } from "./api";
import { coverUrls } from "./cover";
import { LOOKS, drawBackground, loadImage, recordCanvas, uploadVideo, videoCanvas } from "./credits";
import type { ThemeId } from "./credits";
import { t } from "./i18n";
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

type Draw = (y: number) => void;

let busy = false;

/** Cria o vídeo "Recap do ano" em segundo plano. */
export async function startRecap(year: number, games: Game[], player: string, theme: ThemeId, music: MusicId): Promise<void> {
  if (busy) return;
  busy = true;
  const name = `Recap ${year}`;
  toaster.toast({ title: t("video_started"), body: t("video_started_body") });
  try {
    const data = await getRecap(year);
    const byId = new Map(games.map((g) => [g.id, g]));
    const url = await avatarUrl();
    const photo = url ? await getAvatar(url).catch(() => null) : null;
    const avatar = photo ? await loadImage(photo) : null;
    const { canvas, ctx } = videoCanvas();
    const W = canvas.width;
    const H = canvas.height;
    const look = LOOKS[theme];
    const items: { y: number; h: number; draw: Draw }[] = [];
    let end = H * 0.12;
    const add = (h: number, draw: Draw) => {
      items.push({ y: end, h, draw });
      end += h;
    };
    const text = (value: string, size: number, color: string, h = size * 1.6) =>
      add(h, (y) => {
        ctx.fillStyle = color;
        ctx.font = `700 ${size}px sans-serif`;
        ctx.fillText(value, W / 2, y + size, W - 60);
      });

    add(280, (y) => {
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
    text(t("recap_numbers", { p: data.platinum.length, f: data.finished.length, h: Math.round(data.minutes / 60) }), 32, look.body, 160);

    const shelves: [string, number[]][] = [
      [t("st_platinum"), data.platinum],
      [t("st_finished"), data.finished],
      [t("st_playing"), data.playing],
    ];
    for (const [label, ids] of shelves) {
      const list = ids.map((id) => byId.get(id)).filter((g): g is Game => !!g);
      if (!list.length) continue;
      text(`${label} · ${list.length}`, 44, look.accent, 100);
      const covers = await Promise.all(
        list.slice(0, MAX_PER_SHELF).map(async (g) => {
          const src = (await getCover(g.id).catch(() => null)) ?? coverUrls(g)[0];
          return { g, img: src ? await loadImage(src) : null };
        })
      );
      for (let i = 0; i < covers.length; i += 3) {
        const row = covers.slice(i, i + 3);
        add(330, (y) => {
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
    const frame = (time: number) => {
      const scroll = Math.max(0, Math.min(last, (time - 2) * SPEED)); // 2 s parado na abertura
      drawBackground(ctx, theme, time);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const it of items) {
        const y = it.y - scroll;
        if (y + it.h > 0 && y < H) it.draw(y);
      }
    };
    let poster = "";
    const blob = await recordCanvas(canvas, last / SPEED + 6, music, frame, () => undefined, (p) => (poster = p));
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
