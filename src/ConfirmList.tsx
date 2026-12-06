import { DialogButton, Focusable } from "@decky/ui";
import { useRef, useState } from "react";
import { t, useLang } from "./i18n";
import { useCandidates } from "./insights";
import { hoursNum } from "./logic";
import { changeStatus, ignoreCandidate, useGames } from "./store";
import { CSS_SEL } from "./styles";
import { BTN, STATUS_COLORS, statusBtn, statusFg } from "./theme";
import type { Candidate, Game, Status } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";
const CHOICES: Status[] = ["playing", "finished", "dropped", "queue"];
const LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  dropped: "q_dropped",
  queue: "st_queue",
  platinum: "st_platinum",
};
const HOLD_MS = 400;

function idleText(days: number | null): string {
  if (days === null) return t("never_played");
  if (days < 60) return t("ago_days", { n: days });
  if (days < 730) return t("ago_months", { n: Math.round(days / 30) });
  return t("ago_years", { n: Math.round(days / 365) });
}

function reasons(g: Game, c: Candidate): string[] {
  const out = [t("reason_played", { h: hoursNum(g.playtime_min) })];
  if (c.confidence !== null && g.hltb_main_min) {
    out[0] = t("reason_hltb", { h: hoursNum(g.playtime_min), m: hoursNum(g.hltb_main_min), pct: c.confidence });
  }
  if (g.ach_total) out.push(t("reason_ach", { u: g.ach_unlocked ?? 0, t: g.ach_total }));
  out.push(idleText(c.idle_days));
  return out;
}

interface CardProps {
  g: Game;
  c: Candidate;
  selected: boolean;
  onToggle: (id: number) => void;
}

function Card({ g, c, selected, onToggle }: CardProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  return (
    <Focusable
      className={selected ? "ms-dcard sel" : "ms-dcard"}
      onActivate={() => {
        if (held.current) {
          held.current = false; // o toque longo já selecionou
          return;
        }
        onToggle(g.id);
      }}
      onPointerDown={() => {
        stop();
        held.current = false;
        timer.current = setTimeout(() => {
          held.current = true;
          onToggle(g.id);
        }, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
    >
      {selected ? <span className="ms-check">✓</span> : null}
      {g.appid !== null ? (
        <img
          className="ms-dcover"
          src={`${CDN}/${g.appid}/library_600x900.jpg`}
          loading="lazy"
          decoding="async"
          alt=""
        />
      ) : null}
      <div className="ms-dbody">
        <b className="ms-dname">{g.name}</b>
        {reasons(g, c).map((r) => (
          <span key={r} className="ms-dreason">
            {r}
          </span>
        ))}
        {c.suggestion ? (
          <span className="ms-dsug">
            ★ {t("decide_suggested")}: {t(LABEL[c.suggestion])}
          </span>
        ) : null}
      </div>
    </Focusable>
  );
}

/** "Para decidir": segure um jogo para selecionar, toque nos outros e escolha a ação (vale para todos). B cancela. */
export default function CandidateList() {
  useLang();
  const games = useGames();
  const list = useCandidates();
  const byId = new Map(games.map((g) => [g.id, g]));
  const [sel, setSel] = useState<number[]>([]);
  const clear = () => setSel([]);
  const toggle = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const visible = sel.filter((id) => list.some((c) => c.id === id));

  const apply = async (action: Status | "ignore") => {
    const ids = visible;
    setSel([]);
    for (const id of ids) {
      if (action === "ignore") await ignoreCandidate(id);
      else await changeStatus(id, action);
    }
  };

  const cancel = visible.length ? clear : undefined;
  return (
    <Focusable
      className="ms-scroll"
      {...({ onCancel: cancel, onCancelButton: cancel, onCancelActionDescription: cancel ? "B" : undefined } as any)}
    >
      <style>{CSS_SEL}</style>
      <div className="ms-selbar">
        <span className="ms-seltxt">
          {visible.length ? t("sel_count", { n: visible.length }) : t("decide_multi_hint")}
        </span>
        <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
          {CHOICES.map((s) => (
            <DialogButton
              key={s}
              disabled={!visible.length}
              style={{ ...statusBtn(STATUS_COLORS[s], false, statusFg(s)), opacity: visible.length ? 1 : 0.5 }}
              onClick={() => void apply(s)}
            >
              {t(LABEL[s])}
            </DialogButton>
          ))}
          <DialogButton
            disabled={!visible.length}
            style={{ ...BTN, flex: "none", padding: "8px 12px", opacity: visible.length ? 1 : 0.5 }}
            onClick={() => void apply("ignore")}
          >
            {t("decide_ignore")}
          </DialogButton>
        </Focusable>
      </div>
      <div className="ms-hint">{t("decide_title")}</div>
      {list.length === 0 ? <div className="ms-empty">{t("decide_empty")}</div> : null}
      {list.map((c) => {
        const g = byId.get(c.id);
        return g ? <Card key={c.id} g={g} c={c} selected={visible.includes(c.id)} onToggle={toggle} /> : null;
      })}
    </Focusable>
  );
}
