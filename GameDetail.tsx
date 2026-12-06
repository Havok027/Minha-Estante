import { DialogButton, Focusable, Navigation, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import HltbModal from "./HltbModal";
import { t, useLang } from "./i18n";
import { formatHours } from "./logic";
import StatusButtons from "./StatusButtons";
import { startHltbJob } from "./store";
import { BTN } from "./theme";
import type { Game, Status } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";
const QUICK: Status[] = ["playing", "finished", "dropped"];

/** Tela do jogo em execução (menu rápido): dados, tempos do HLTB e adição rápida. */
export default function GameDetail({ game }: { game: Game }) {
  useLang();
  const [imgOk, setImgOk] = useState(true);
  const needsHltb = game.appid !== null && game.hltb_source === null;

  useEffect(() => {
    if (needsHltb) void startHltbJob([game.id]);
  }, [game.id, needsHltb]);

  const openPage = () => {
    if (game.appid === null) return;
    Navigation.CloseSideMenus();
    Navigation.Navigate(`/library/app/${game.appid}`); // página do jogo na biblioteca da Steam
  };

  const main = game.hltb_main_min ?? 0;
  const full = game.hltb_full_min ?? 0;
  const pct = main > 0 ? Math.min(1, game.playtime_min / main) : 0;
  const achTotal = game.ach_total ?? 0;
  const achUnlocked = game.ach_unlocked ?? 0;
  const achPct = achTotal > 0 ? achUnlocked / achTotal : 0;
  const list: Status[] = game.status === "finished" || game.status === "platinum" ? [...QUICK, "platinum"] : QUICK;

  return (
    <div className="ms-detail">
      <div className="ms-detail-head">
        {game.appid !== null && imgOk ? (
          <Focusable style={{ flex: "none" }} onActivate={openPage} onClick={openPage}>
            <img
              src={`${CDN}/${game.appid}/library_600x900.jpg`}
              alt=""
              decoding="async"
              onError={() => setImgOk(false)}
            />
          </Focusable>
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
      </div>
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
      <StatusButtons game={game} list={list} />
      <DialogButton
        style={{ ...BTN, padding: "6px 10px", fontSize: 13, width: "100%" }}
        onClick={() => showModal(<HltbModal game={game} />)}
      >
        {t("hltb_fix")}
      </DialogButton>
    </div>
  );
}
