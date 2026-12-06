import { toaster } from "@decky/api";
import { saveVideoChunk } from "./api";
import { coverUrls } from "./cover";
import { renderCredits, uploadVideo } from "./credits";
import type { CreditBlock, CreditsData } from "./credits";
import { t } from "./i18n";
import { hoursNum } from "./logic";
import type { MusicId } from "./music";
import { SECTIONS, countFilled, finalScore, isComplete } from "./review";
import type { Review } from "./review";
import type { Game } from "./types";

/** Nome da conta Steam de quem está jogando (o "protagonista" dos créditos). */
export function steamName(): string {
  try {
    const w = window as any;
    const name =
      w.friendStore?.self?.display_name ||
      w.friendStore?.self?.m_strPlayerName ||
      w.App?.m_CurrentUser?.strAccountName;
    return name ? String(name) : "Você";
  } catch {
    return "Você";
  }
}

function dateText(ts: number): string {
  const d = new Date(ts * 1000);
  const mon = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase();
  return `${String(d.getDate()).padStart(2, "0")} · ${mon} · ${d.getFullYear()}`;
}

/** Monta o que aparece nos créditos a partir do que está salvo do jogo. */
export function buildCredits(game: Game, full: Review): CreditsData {
  const review = full.answers;
  const blocks: CreditBlock[] = [
    { label: "Protagonista", value: steamName() },
    { label: "Plataforma", value: t(`rib_${game.platform}`) },
    { label: "Tempo de jogatina", value: `${hoursNum(game.playtime_min)} horas` },
  ];
  if (game.ach_total) blocks.push({ label: "Conquistas", value: `${game.ach_unlocked ?? 0}/${game.ach_total}` });
  for (const s of SECTIONS) {
    const marked = review[s.id] ?? [];
    if (s.id === "nota" || !marked.length) continue;
    blocks.push({ label: s.title, value: marked.map((i) => s.options[i]).join(" · ") });
  }
  const score = finalScore(review);
  if (score !== null) {
    const stars = Math.max(1, Math.round(score / 2));
    blocks.push({ label: "Avaliação", value: "★".repeat(stars) + "☆".repeat(5 - stars) });
    blocks.push({
      label: "Veredito",
      value: score >= 8 ? "Recomendo" : score >= 5 ? "Recomendo com ressalvas" : "Não recomendo",
    });
  }
  if (full.note.trim()) blocks.push({ label: "Nota pessoal", value: full.note.trim() });
  const done = game.status === "finished" || game.status === "platinum";
  const subtitle =
    done && game.finished_at
      ? `${game.status === "platinum" ? "PLATINADO" : "ZERADO"} EM ${dateText(game.finished_at)}`
      : game.status
      ? t(`st_${game.status}`).toUpperCase()
      : "NA ESTANTE";
  return {
    title: game.name,
    subtitle,
    coverUrl: coverUrls(game)[0] ?? null,
    blocks,
  };
}

let busy = false;

const two = (n: number): string => String(n).padStart(2, "0");

/** Nome no padrão dos clipes do Steam: clip_<appid>_<data>_<hora>_<jogo>. */
function clipName(game: Game): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
  return `clip_${game.appid ?? 0}_${stamp}_${game.name}`;
}

/** Cria o vídeo em segundo plano (a navegação continua livre) e avisa quando terminar. */
export async function startVideoJob(game: Game, review: Review, music: MusicId): Promise<void> {
  if (!isComplete(review.answers)) {
    // o vídeo só sai com o Postar completo
    toaster.toast({ title: t("video_locked_title"), body: t("video_locked", { n: countFilled(review.answers), total: SECTIONS.length }) });
    return;
  }
  if (busy) {
    toaster.toast({ title: t("video_started"), body: t("video_started_body") });
    return;
  }
  busy = true;
  toaster.toast({ title: t("video_started"), body: t("video_started_body") });
  try {
    const blob = await renderCredits(buildCredits(game, review), music, () => undefined);
    const file = await uploadVideo(blob, clipName(game), saveVideoChunk);
    toaster.toast({ title: t("video_saved"), body: file });
    if (!file.toLowerCase().endsWith(".mp4")) toaster.toast({ title: t("video_webm_warn"), body: game.name });
  } catch (e) {
    console.warn("[Minha Estante] vídeo", e);
    toaster.toast({ title: t("video_error"), body: game.name });
  } finally {
    busy = false;
  }
}
