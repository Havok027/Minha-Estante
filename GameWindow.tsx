import { ButtonItem, DialogButton, DropdownItem, ModalRoot, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import HltbModal from "./HltbModal";
import { localeTag, t, useLang } from "./i18n";
import { formatHours } from "./logic";
import StatusButtons from "./StatusButtons";
import { changePlatform, removeGame, useGames } from "./store";
import { CSS_WIN } from "./styles";
import { STATUS_COLORS } from "./theme";
import { PLATFORMS, platformColor } from "./types";
import type { Platform, Status } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";
const ALL: Status[] = ["playing", "finished", "platinum", "queue", "dropped"];
const DONE: Status[] = ["finished", "platinum"];

interface Props {
  id: number;
  from?: { x: number; y: number };
  closeModal?: () => void;
}

/** Janela do jogo: abre com a animação do card saindo da estante; permite trocar estado e plataforma. */
export default function GameWindow({ id, from, closeModal }: Props) {
  useLang();
  const game = useGames().find((g) => g.id === id);
  const [imgStep, setImgStep] = useState(0);
  useEffect(() => {
    if (!game) closeModal?.();
  }, [game, closeModal]);
  if (!game) return null;

  const color = platformColor(game.platform);
  const tint = game.status ? STATUS_COLORS[game.status] : color;
  const dx = from ? from.x - window.innerWidth / 2 : 0;
  const dy = from ? from.y - window.innerHeight / 2 : 0;
  const src =
    game.appid === null || imgStep > 1
      ? null
      : `${CDN}/${game.appid}/${imgStep === 0 ? "library_600x900" : "header"}.jpg`;

  const when = game.finished_at
    ? new Date(game.finished_at * 1000).toLocaleDateString(localeTag(), {
        day: "2-digit", month: "short", year: "numeric",
      })
    : null;
  const main = game.hltb_main_min ?? 0;
  const full = game.hltb_full_min ?? 0;
  const loading = game.appid !== null && game.hltb_source === null && main === 0;
  const achTotal = game.ach_total ?? 0;
  const options = PLATFORMS.map((p) => ({ data: p.id, label: t(`plat_${p.id}`) }));

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_WIN}</style>
      <div
        className="ms-win"
        style={{ ["--tint" as any]: tint, ["--tint-a" as any]: `${tint}88`, ["--dx" as any]: `${dx}px`, ["--dy" as any]: `${dy}px` }}
      >
        <div className="ms-win-head">
          <div className="ms-win-cover">
            <div className="ms-rib" style={{ background: color }}>
              {t(`rib_${game.platform}`)}
            </div>
            <div className="ms-cover">
              {src ? <img src={src} alt="" decoding="async" onError={() => setImgStep((n) => n + 1)} /> : null}
              {!src ? <span className="ms-ph">{game.name}</span> : null}
            </div>
          </div>
          <div className="ms-win-info">
            <span className="ms-win-plat">{t(`rib_${game.platform}`)}</span>
            <span className="ms-win-name">{game.name}</span>
            <span className="ms-win-sub">
              {game.status
                ? when && DONE.includes(game.status)
                  ? t("status_on", { status: t(`st_${game.status}`), date: when })
                  : t(`st_${game.status}`)
                : t("not_on_shelf")}
            </span>
            <span className="ms-win-line">
              {t("steam_time")}: {formatHours(game.playtime_min)}
            </span>
            {main > 0 ? (
              <span className="ms-win-line">
                {t("hltb_main")}: {formatHours(main)}
                {full > 0 ? ` · ${t("hltb_full")}: ${formatHours(full)}` : ""}
              </span>
            ) : (
              <span className="ms-win-line">
                {loading ? <i className="ms-disc" /> : null}
                {loading ? t("hltb_wait") : t("hltb_none")}
              </span>
            )}
            {achTotal > 0 ? (
              <span className="ms-win-line">
                {t("ach_label")}: {game.ach_unlocked ?? 0}/{achTotal}
              </span>
            ) : null}
          </div>
        </div>
        <div className="ms-win-body">
          <StatusButtons game={game} list={ALL} wrap />
          <DropdownItem
            label={t("win_platform")}
            rgOptions={options}
            selectedOption={game.platform}
            onChange={(o) => void changePlatform(game.id, o.data as Platform)}
          />
          <ButtonItem layout="below" onClick={() => showModal(<HltbModal game={game} />)}>
            {t("hltb_fix")}
          </ButtonItem>
          {game.appid === null ? (
            <ButtonItem
              layout="below"
              onClick={() => {
                void removeGame(game.id);
                closeModal?.();
              }}
            >
              {t("remove")}
            </ButtonItem>
          ) : null}
          <DialogButton onClick={() => closeModal?.()}>{t("win_close")}</DialogButton>
        </div>
      </div>
    </ModalRoot>
  );
}
