import { DialogButton, Focusable } from "@decky/ui";
import { useMemo, useState } from "react";
import { coverUrls } from "./cover";
import { localeTag, t, useLang } from "./i18n";
import { formatHours } from "./logic";
import { BTN, BTN_ON, STATUS_COLORS } from "./theme";
import type { Game, Period } from "./types";

type Tab = "finished" | "platinum" | "dropped";
const TABS: Tab[] = ["finished", "platinum", "dropped"];
const MAX_SHOWN = 40;

interface Props {
  games: Game[];
  period: Period;
  onOpen: (g: Game) => void;
}

function inPeriod(ts: number | null | undefined, period: Period): boolean {
  if (period === "all") return true; // "Tudo" inclui também os jogos sem data
  if (!ts) return false;
  const d = new Date(ts * 1000);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && (period === "year" || d.getMonth() === n.getMonth());
}

function Thumb({ g }: { g: Game }) {
  const urls = coverUrls(g);
  const [i, setI] = useState(0);
  return (
    <div className="ms-gs-cover">
      {urls[i] ? <img src={urls[i]} onError={() => setI(i + 1)} alt="" /> : <span>{g.name}</span>}
    </div>
  );
}

/** Jogos zerados, platinados ou desistidos do período escolhido, em capas que abrem a página do jogo. */
export default function GamesStrip({ games, period, onOpen }: Props) {
  useLang();
  const [tab, setTab] = useState<Tab>("finished");
  const lists = useMemo(() => {
    const done = games.filter((g) => g.status === "finished" || g.status === "platinum");
    const by = (g: Game) => (tab === "dropped" ? g.dropped_at : g.finished_at) ?? 0;
    const pick = (tb: Tab): Game[] => {
      const base =
        tb === "finished" ? done : tb === "platinum" ? done.filter((g) => g.status === "platinum") : games.filter((g) => g.status === "dropped");
      return base.filter((g) => inPeriod(tb === "dropped" ? g.dropped_at : g.finished_at, period));
    };
    const out: Record<Tab, Game[]> = { finished: pick("finished"), platinum: pick("platinum"), dropped: pick("dropped") };
    out[tab] = [...out[tab]].sort((a, b) => by(b) - by(a));
    return out;
  }, [games, period, tab]);
  const shown = lists[tab].slice(0, MAX_SHOWN);
  const dateOf = (g: Game): string => {
    const ts = tab === "dropped" ? g.dropped_at : g.finished_at;
    return ts ? new Date(ts * 1000).toLocaleDateString(localeTag(), { day: "2-digit", month: "short" }).replace(".", "") : "";
  };

  return (
    <div className="ms-panel ms-gs">
      <div className="ms-gs-head">
        <b>{t("strip_title")}</b>
        <Focusable className="ms-gs-tabs" {...({ "flow-children": "horizontal" } as any)}>
          {TABS.map((k) => (
            <DialogButton
              key={k}
              className="ms-own ms-glow"
              style={{ ...(k === tab ? BTN_ON : BTN), borderLeft: `3px solid ${STATUS_COLORS[k]}` }}
              onClick={() => setTab(k)}
            >
              {t(`ct_${k}`)} ({lists[k].length})
            </DialogButton>
          ))}
        </Focusable>
      </div>
      {shown.length ? (
        <Focusable className="ms-gs-row" {...({ "flow-children": "horizontal" } as any)}>
          {shown.map((g) => (
            <Focusable key={g.id} className="ms-gs-item" onActivate={() => onOpen(g)} onClick={() => onOpen(g)} onOKActionDescription={t("open_game")}>
              <Thumb g={g} />
              <span className="ms-gs-name">{g.name}</span>
              <small>{[dateOf(g), formatHours(g.playtime_min)].filter(Boolean).join(" · ")}</small>
            </Focusable>
          ))}
        </Focusable>
      ) : (
        <div className="ms-gs-empty">{t("strip_empty")}</div>
      )}
    </div>
  );
}
