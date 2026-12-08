import { ModalRoot, TextField } from "@decky/ui";
import { useEffect, useState } from "react";
import { getRecap } from "./api";
import { THEMES } from "./credits";
import type { ThemeId } from "./credits";
import { t, useLang } from "./i18n";
import type { Recap } from "./insightLogic";
import { MUSICS } from "./music";
import type { MusicId } from "./music";
import { startRecap } from "./recap";
import { useGames } from "./store";
import { GButton, Skin } from "./ui";
import { steamName } from "./videoJob";

/** Escolha do ano, nome, tema e música do vídeo de recap. */
export default function RecapModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const games = useGames();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<Recap | null>(null);
  const [player, setPlayer] = useState("");
  const [theme, setTheme] = useState<ThemeId>("confete");
  const [music, setMusic] = useState<MusicId>("festa");
  useEffect(() => {
    void steamName().then(setPlayer);
  }, []);
  useEffect(() => {
    setData(null);
    void getRecap(year).then(setData);
  }, [year]);
  const years = data?.years ?? [year];
  const at = years.indexOf(year);
  const next = <T,>(list: T[], cur: T) => list[(list.indexOf(cur) + 1) % list.length];
  const count = data ? data.platinum.length + data.finished.length + data.playing.length : 0;

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-rv-title">
          <b>🎬 {t("recap_btn")}</b>
          <span>{data ? t("recap_numbers", { p: data.platinum.length, f: data.finished.length, h: Math.round(data.minutes / 60) }) : "…"}</span>
        </div>
        <GButton on onClick={() => setYear(years[(at + 1) % years.length])}>
          📅 {year}
        </GButton>
        <div className="ms-rv-sh">{t("video_name_label")}</div>
        <TextField value={player} onChange={(e: { target: { value: string } }) => setPlayer(e.target.value)} />
        <GButton onClick={() => setTheme(next(THEMES, theme))}>🎨 {t(`th_${theme}`)}</GButton>
        <GButton onClick={() => setMusic(next(MUSICS.map((m) => m.id), music))}>{MUSICS.find((m) => m.id === music)?.label}</GButton>
        <GButton
          on
          onClick={() => {
            if (!count && !data?.minutes) return;
            void startRecap(year, games, player.trim() || "Você", theme, music);
            closeModal?.();
          }}
        >
          {count || data?.minutes ? t("recap_create") : t("recap_empty")}
        </GButton>
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
