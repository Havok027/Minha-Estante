import { toaster } from "@decky/api";
import { finishVideo, saveVideoChunk, saveVideoThumb } from "./api";
import { coverUrls } from "./cover";
import { renderCredits, uploadVideo } from "./credits";
import type { ThemeId } from "./credits";
import type { CreditBlock, CreditsData } from "./credits";
import { t } from "./i18n";
import { hoursNum } from "./logic";
import type { MusicId } from "./music";
import { SECTIONS, countFilled, finalScore, isComplete } from "./review";
import type { Review } from "./review";
import type { Game } from "./types";

/** Nome do perfil Steam de quem está jogando (não o login da conta). Tenta várias fontes do cliente. */
export async function steamName(): Promise<string> {
  const w = window as any;
  const ok = (x: unknown): string => (typeof x === "string" && x.trim() ? x.trim() : "");
  try {
    const self = w.friendStore?.self;
    const direct = ok(self?.persona?.m_strPlayerName) || ok(self?.persona_name) || ok(self?.m_strPlayerName);
    if (direct) return direct;
  } catch {
    /* tenta a próxima */
  }
  try {
    const users: any[] = (await w.SteamClient?.User?.GetLoginUsers?.()) ?? [];
    const acc = ok(w.App?.m_CurrentUser?.strAccountName);
    const me = users.find((u) => acc && ok(u?.accountName) === acc) ?? users.find((u) => u?.bMostRecent) ?? users[0];
    const persona = ok(me?.personaName);
    if (persona) return persona;
  } catch {
    /* tenta a próxima */
  }
  try {
    return (
      ok(w.App?.m_CurrentUser?.strDisplayName) ||
      ok(w.friendStore?.self?.display_name) ||
      ok(w.App?.m_CurrentUser?.strAccountName) ||
      "Você"
    );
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
export function buildCredits(game: Game, full: Review, player: string, theme: ThemeId = "classico"): CreditsData {
  const review = full.answers;
  const blocks: CreditBlock[] = [
    { label: "Protagonista", value: player },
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
    theme,
  };
}

let busy = false;

/** Cria o vídeo em segundo plano (a navegação continua livre) e avisa quando terminar. */
export async function startVideoJob(game: Game, review: Review, music: MusicId, player: string, theme: ThemeId = "classico"): Promise<void> {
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
    let poster = "";
    const blob = await renderCredits(buildCredits(game, review, player, theme), music, () => undefined, (p) => (poster = p));
    const file = await uploadVideo(blob, game.name, saveVideoChunk);
    // reencoda para MP4 H.264/AAC (abre no celular); sem ffmpeg o arquivo fica como foi gravado
    const fin = await finishVideo(game.name, file.toLowerCase().endsWith(".mp4") ? "mp4" : "webm").catch(() => null);
    if (fin && !fin.converted) toaster.toast({ title: t("video_phone_warn"), body: game.name });
    if (poster) await saveVideoThumb(game.name, poster).catch(() => undefined);
    toaster.toast({ title: t("video_saved"), body: fin?.converted ? fin.file : file });
    if (!fin?.converted && !file.toLowerCase().endsWith(".mp4")) toaster.toast({ title: t("video_webm_warn"), body: game.name });
  } catch (e) {
    console.warn("[Minha Estante] vídeo", e);
    toaster.toast({ title: t("video_error"), body: game.name });
  } finally {
    busy = false;
  }
}
