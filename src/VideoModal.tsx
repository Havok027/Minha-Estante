import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { toaster } from "@decky/api";
import { useState } from "react";
import { saveVideoChunk } from "./api";
import { renderCredits, uploadVideo } from "./credits";
import type { CreditBlock, CreditsData } from "./credits";
import { t, useLang } from "./i18n";
import { hoursNum } from "./logic";
import { MUSICS } from "./music";
import type { MusicId } from "./music";
import { SECTIONS, finalScore } from "./review";
import type { Review } from "./review";
import { saveSetting, useSettings } from "./store";
import { CSS } from "./styles";
import { BTN, BTN_ON } from "./theme";
import type { Game } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

function dateText(ts: number): string {
  const d = new Date(ts * 1000);
  const mon = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase();
  return `${String(d.getDate()).padStart(2, "0")} · ${mon} · ${d.getFullYear()}`;
}

/** Monta o que aparece nos créditos a partir do que está salvo do jogo. */
export function buildCredits(game: Game, full: Review): CreditsData {
  const review = full.answers;
  const blocks: CreditBlock[] = [
    { label: "Protagonista", value: "Você" },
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
    coverUrl: game.appid !== null ? `${CDN}/${game.appid}/library_600x900.jpg` : null,
    blocks,
  };
}

interface Props {
  game: Game;
  review: Review;
  closeModal?: () => void;
}

/** "Salvar": escolhe a música e grava um vídeo de créditos com os dados do jogo. */
export default function VideoModal({ game, review, closeModal }: Props) {
  useLang();
  const settings = useSettings();
  const [music, setMusic] = useState<MusicId>((settings.video_music as MusicId) || "padrao");
  const [phase, setPhase] = useState<"idle" | "rec" | "save" | "done" | "error">("idle");
  const [pct, setPct] = useState(0);
  const [path, setPath] = useState("");
  const busy = phase === "rec" || phase === "save";

  const make = async () => {
    setPhase("rec");
    setPct(0);
    void saveSetting("video_music", music);
    try {
      const blob = await renderCredits(buildCredits(game, review), music, setPct);
      setPhase("save");
      const file = await uploadVideo(blob, game.name, saveVideoChunk);
      setPath(file);
      setPhase("done");
      toaster.toast({ title: t("video_saved"), body: file });
    } catch (e) {
      console.warn("[Minha Estante] vídeo", e);
      setPhase("error");
    }
  };

  return (
    <ModalRoot closeModal={busy ? undefined : closeModal} onCancel={busy ? undefined : closeModal}>
      <style>{CSS}</style>
      <div className="ms-rv">
        <div className="ms-rv-title">
          <b>{game.name}</b>
          <span>{t("video_title")}</span>
        </div>
        <div className="ms-rv-sh">{t("video_music")}</div>
        <Focusable className="ms-chips" {...({ "flow-children": "grid" } as any)}>
          {MUSICS.map((m) => (
            <DialogButton
              key={m.id}
              className="ms-own"
              disabled={busy}
              style={{ ...(music === m.id ? BTN_ON : BTN), fontSize: 14, flex: "none" }}
              onClick={() => setMusic(m.id)}
            >
              {m.label}
            </DialogButton>
          ))}
        </Focusable>
        {busy ? (
          <div style={{ marginTop: 14 }}>
            <div className="ms-win-line">
              {phase === "rec" ? t("video_recording", { pct: Math.round(pct * 100) }) : t("video_saving")}
            </div>
            <div className="ms-bar">
              <i style={{ transform: `scaleX(${phase === "rec" ? pct : 1})` }} />
            </div>
          </div>
        ) : null}
        {phase === "done" ? <div className="ms-win-line" style={{ marginTop: 14, wordBreak: "break-all" }}>{t("video_saved")}: {path}</div> : null}
        {phase === "error" ? <div className="ms-win-line" style={{ marginTop: 14 }}>{t("video_error")}</div> : null}
        <Focusable className="ms-win-row" style={{ marginTop: 14 }} {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own" disabled={busy} style={{ ...BTN_ON, flex: 1 }} onClick={() => void make()}>
            {t("video_make")}
          </DialogButton>
          <DialogButton className="ms-own" disabled={busy} style={{ ...BTN, flex: 1 }} onClick={() => closeModal?.()}>
            {t("win_close")}
          </DialogButton>
        </Focusable>
      </div>
    </ModalRoot>
  );
}
