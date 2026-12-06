import { DialogButton, Focusable, showModal } from "@decky/ui";
import { useRef, useState } from "react";
import { t, useLang } from "./i18n";
import { useCandidates } from "./insights";
import { hoursNum } from "./logic";
import SelectModal from "./SelectModal";
import { changeStatus, ignoreCandidate, useGames } from "./store";
import { CSS_SEL } from "./styles";
import { BTN, BTN_ON, STATUS_COLORS, statusBtn, statusFg } from "./theme";
import type { Candidate, Game, Status } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";
const CHOICES: Status[] = ["playing", "finished", "dropped", "queue", "live"];
const LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  dropped: "q_dropped",
  queue: "st_queue",
  platinum: "st_platinum",
  live: "q_live",
};
const HOLD_MS = 450;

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
  selecting: boolean;
  selected: boolean;
  onToggle: (id: number) => void;
  onHold: (id: number) => void;
}

function Card({ g, c, selecting, selected, onToggle, onHold }: CardProps) {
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
        if (selecting) onToggle(g.id);
      }}
      onPointerDown={() => {
        stop();
        held.current = false;
        if (selecting) return;
        timer.current = setTimeout(() => {
          held.current = true;
          onHold(g.id);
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
        {!selecting ? (
          <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
            {CHOICES.map((s) => {
              const suggested = c.suggestion === s;
              return (
                <DialogButton
                  key={s}
                  className="ms-own"
                  style={{ ...statusBtn(STATUS_COLORS[s], suggested, statusFg(s)), fontSize: 12, padding: "8px 2px" }}
                  onClick={() => void changeStatus(g.id, s)}
                >
                  {suggested ? "★ " : ""}
                  {t(LABEL[s])}
                </DialogButton>
              );
            })}
            <DialogButton
              className="ms-own"
              style={{ ...BTN, flex: "none", padding: "8px 10px", fontSize: 12 }}
              onClick={() => void ignoreCandidate(g.id)}
            >
              {t("decide_ignore")}
            </DialogButton>
          </Focusable>
        ) : null}
      </div>
    </Focusable>
  );
}

/**
 * "Para decidir": cada card tem seus botões. Segurando um jogo (ou em "Selecionar vários") entra o modo de
 * seleção: toque nos outros, escolha a ação no topo e ela vale para todos. B cancela.
 */
export default function CandidateList() {
  useLang();
  const games = useGames();
  const list = useCandidates();
  const byId = new Map(games.map((g) => [g.id, g]));
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const items = list.flatMap((c) => {
    const g = byId.get(c.id);
    return g ? [{ g, c }] : [];
  });
  const visible = sel.filter((id) => list.some((c) => c.id === id));

  const cancel = () => {
    setSelecting(false);
    setSel([]);
  };
  const toggle = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const startWith = (ids: number[]) => {
    setSelecting(true);
    setSel(ids);
  };
  const apply = async (action: Status | "ignore") => {
    const ids = visible;
    cancel();
    for (const id of ids) {
      if (action === "ignore") await ignoreCandidate(id);
      else await changeStatus(id, action);
    }
  };

  const back = selecting ? cancel : undefined;
  return (
    <Focusable
      className="ms-scroll"
      {...({ onCancel: back, onCancelButton: back, onCancelActionDescription: back ? t("select_cancel") : undefined } as any)}
    >
      <style>{CSS_SEL}</style>
      <div className="ms-selbar">
        {selecting ? (
          <>
            <span className="ms-seltxt">{t("sel_count", { n: visible.length })}</span>
            <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
              {CHOICES.map((s) => (
                <DialogButton
                  key={s}
                  className="ms-own"
                  disabled={!visible.length}
                  style={{ ...statusBtn(STATUS_COLORS[s], false, statusFg(s)), fontSize: 12, padding: "8px 2px", opacity: visible.length ? 1 : 0.5 }}
                  onClick={() => void apply(s)}
                >
                  {t(LABEL[s])}
                </DialogButton>
              ))}
              <DialogButton
                className="ms-own"
                disabled={!visible.length}
                style={{ ...BTN, flex: "none", padding: "8px 10px", fontSize: 12, opacity: visible.length ? 1 : 0.5 }}
                onClick={() => void apply("ignore")}
              >
                {t("decide_ignore")}
              </DialogButton>
            </Focusable>
            <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
              <DialogButton
                className="ms-own"
                style={{ ...BTN_ON, flex: 1 }}
                onClick={() => showModal(<SelectModal items={items} onApply={startWith} />)}
              >
                {t("select_filter")}
              </DialogButton>
              <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={cancel}>
                {t("select_cancel")}
              </DialogButton>
            </Focusable>
          </>
        ) : (
          <Focusable className="ms-btnrow" style={{ alignItems: "center" }} {...({ "flow-children": "horizontal" } as any)}>
            <span className="ms-seltxt" style={{ flex: 1 }}>
              {t("select_hold")}
            </span>
            <DialogButton
              className="ms-own"
              style={{ ...BTN, flex: "none" }}
              onClick={() => showModal(<SelectModal items={items} onApply={startWith} />)}
            >
              {t("select_many")}
            </DialogButton>
          </Focusable>
        )}
      </div>
      <div className="ms-hint">{t("decide_title")}</div>
      {items.length === 0 ? <div className="ms-empty">{t("decide_empty")}</div> : null}
      {items.map(({ g, c }) => (
        <Card
          key={c.id}
          g={g}
          c={c}
          selecting={selecting}
          selected={visible.includes(c.id)}
          onToggle={toggle}
          onHold={(id) => startWith([id])}
        />
      ))}
    </Focusable>
  );
}
