import { DialogButton, Focusable, Navigation, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { coverUrls } from "./cover";
import { openGameMenu } from "./GameMenu";
import HltbModal from "./HltbModal";
import { t, useLang } from "./i18n";
import { formatHours } from "./logic";
import StatusButtons from "./StatusButtons";
import { startHltbJob } from "./store";
import { BTN } from "./theme";
import type { Game, Status } from "./types";

let lastOpen = 0;
const QUICK: Status[] = ["playing", "finished", "live", "dropped"];

/** Tela do jogo em execução (menu rápido): dados, tempos do HLTB e adição rápida. */
export default function GameDetail({ game }: { game: Game }) {
  useLang();
  const [step, setStep] = useState(0);
  const needsHltb = game.appid !== null && game.hltb_source === null;

  useEffect(() => setStep(0), [game.cover_url]);
  useEffect(() => {
    if (needsHltb) void startHltbJob([game.id]);
  }, [game.id, needsHltb]);

  // tocar no card abre a janela do jogo (a mesma da estante); ignora o toque duplo onActivate + onClick
  const openPage = () => {
    if (Date.now() - lastOpen < 600) return;
    lastOpen = Date.now();
    Navigation.CloseSideMenus();
    openGameMenu(game);
  };
  const src = coverUrls(game)[step] ?? null;

  const main = game.hltb_main_min ?? 0;
  const full = game.hltb_full_min ?? 0;
  const pct = main > 0 ? Math.min(1, game.playtime_min / main) : 0;
  const achTotal = game.ach_total ?? 0;
  const achUnlocked = game.ach_unlocked ?? 0;
  const achPct = achTotal > 0 ? achUnlocked / achTotal : 0;
  const list: Status[] = game.status === "finished" || game.status === "platinum" ? [...QUICK, "platinum"] : QUICK;

  return (
    <div className="ms-detail">
      <Focusable className="ms-detail-head" onActivate={openPage} onClick={openPage} onOKActionDescription={t("open_game")}>
        {src ? (
          <img src={src} alt="" decoding="async" onError={() => setStep((n) => n + 1)} />
        ) : null}
        <div className="ms-detail-info">
          <b>{game.name}</b>
          <span>
            {t("steam_time")}: {formatHours(game.playtime_min)}
          </span>
          {main > 0 ? (
            <>
              <span>
                {t("hltb_main")}: {formatHours(main)}
              </span>
              {full > 0 ? (
                <span>
                  {t("hltb_full")}: {formatHours(full)}
                </span>
              ) : null}
            </>
          ) : (
            <span>{needsHltb ? t("hltb_loading") : t("hltb_none")}</span>
          )}
          {achTotal > 0 ? (
            <span>
              {t("ach_label")}: {achUnlocked}/{achTotal} ({Math.round(achPct * 100)}%)
            </span>
          ) : null}
        </div>
      </Focusable>
      {main > 0 ? (
        <div className="ms-bar">
          <i style={{ transform: `scaleX(${pct})` }} />
        </div>
      ) : null}
      {achTotal > 0 ? (
        <div className="ms-bar">
          <i style={{ transform: `scaleX(${achPct})`, background: "#dfe6ee" }} />
        </div>
      ) : null}
      <StatusButtons game={game} list={list} grid2 />
      <DialogButton
        className="ms-own"
        style={BTN}
        onClick={() => showModal(<HltbModal game={game} />)}
      >
        {t("hltb_fix")}
      </DialogButton>
    </div>
  );
}
