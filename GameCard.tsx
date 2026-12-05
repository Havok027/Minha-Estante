import { Focusable } from "@decky/ui";
import { memo, useState } from "react";
import { formatHours } from "./logic";
import { t } from "./i18n";
import { STATUS_COLORS, statusFg } from "./theme";
import { platformColor } from "./types";
import type { Game } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

function coverUrl(g: Game, step: number): string | null {
  if (g.appid === null) return null;
  if (step === 0) return `${CDN}/${g.appid}/library_600x900.jpg`;
  if (step === 1) return `${CDN}/${g.appid}/header.jpg`;
  return null;
}

interface Props {
  g: Game;
  onOpen: (g: Game) => void;
}

function GameCardBase({ g, onOpen }: Props) {
  const [step, setStep] = useState(g.appid === null ? 2 : 0);
  const src = coverUrl(g, step);
  const color = platformColor(g.platform);
  return (
    <div className="ms-cell">
      <Focusable
        className="ms-card"
        onActivate={() => onOpen(g)}
        onOKActionDescription={t("actions")}
      >
        <div className="ms-cover" style={{ background: `linear-gradient(160deg, ${color}, #14181f)` }}>
          {src ? (
            <img
              src={src}
              loading="lazy"
              decoding="async"
              alt=""
              onError={() => setStep((s) => s + 1)}
            />
          ) : (
            <span className="ms-ph">{g.name}</span>
          )}
          <span className="ms-badge" style={{ background: color }}>
            {t(`plat_${g.platform}`)}
          </span>
          {g.status ? (
            <span className="ms-status" style={{ background: STATUS_COLORS[g.status], color: statusFg(g.status) }}>
              {t(`st_${g.status}`)}
            </span>
          ) : null}
          <div className="ms-info">
            <span className="ms-title">{g.name}</span>
            <span className="ms-hours">{formatHours(g.playtime_min)}</span>
          </div>
        </div>
      </Focusable>
    </div>
  );
}

const GameCard = memo(
  GameCardBase,
  (a, b) =>
    a.onOpen === b.onOpen &&
    (a.g === b.g ||
      (a.g.id === b.g.id &&
        a.g.name === b.g.name &&
        a.g.status === b.g.status &&
        a.g.platform === b.g.platform &&
        a.g.playtime_min === b.g.playtime_min))
);

export default GameCard;
