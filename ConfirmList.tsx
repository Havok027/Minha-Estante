import { DialogButton, Focusable, showModal } from "@decky/ui";
import { useRef, useState } from "react";
import { t, useLang } from "./i18n";
import { useCandidates } from "./insights";
import { hoursNum } from "./logic";
import SelectModal from "./SelectModal";
import { changeLive, changeStatus, ignoreCandidate, useGames } from "./store";
import { useCover } from "./cover";
import RulesModal from "./RulesModal";
import { CSS_SEL } from "./styles";
import { BTN, BTN_ON, LIVE_COLOR, STATUS_COLORS, statusBtn, statusFg } from "./theme";
import type { Candidate, Game, Status } from "./types";

const CHOICES: Status[] = ["playing", "queue", "finished", "dropped"];
const LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  dropped: "q_dropped",
  queue: "st_queue",
  platinum: "st_platinum",
};
const HOLD_MS = 450;

function idleText(days: number | null): string {
  if (days === null) return t("never_played");
  if (days < 60) return t("ago_days", { n: days });
  if (days < 730) return t("ago_months", { n: Math.round(days / 30) });
  return t("ago_years", { n: Math.round(days / 365) });
}

function details(g: Game, c: Candidate): string {
  const h = hoursNum(g.playtime_min);
  const out = [g.hltb_main_min ? t("hltb_of", { h, m: hoursNum(g.hltb_main_min) }) : t("reason_played", { h })];
  out.push(g.ach_total ? t("reason_ach", { u: g.ach_unlocked ?? 0, t: g.ach_total }) : t("no_ach"));
  out.push(
    c.bought_days != null ? t("bought_ago", { n: c.bought_days }) : idleText(c.idle_days)
  );
  return out.join(" · ");
}

function badge(c: Candidate): string | null {
  if (c.bought_days != null) return `⏱ ${t("badge_new")}`;
  if (c.rule === "playing") return `🔥 ${t("q_playing")}`;
  return c.suggestion ? `⭐ ${t("decide_suggested")}: ${t(LABEL[c.suggestion])}` : null;
}

interface CardProps {
  g: Game;
  c: Candidate;
  selecting: boolean;
  selected: boolean;
  target: boolean;
  onTarget: (id: number) => void;
  onToggle: (id: number) => void;
  onHold: (id: number) => void;
}

function Card({ g, c, selecting, selected, target, onTarget, onToggle, onHold }: CardProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  const { src, onError } = useCover(g);
  const mark = badge(c);
  return (
    <Focusable
      className={`ms-dcard${selected ? " sel" : ""}${target ? " target" : ""}`}
      {...({ onGamepadFocus: () => onTarget(g.id) } as any)}
      onActivate={() => {
        if (held.current) {
          held.current = false; // o toque longo já selecionou
          return;
        }
        if (selecting) onToggle(g.id);
        else onTarget(g.id);
      }}
      onPointerDown={() => {
        stop();
        held.current = false;
        if (selecting) return;
        onTarget(g.id);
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
      {src ? <img className="ms-dcover" src={src} loading="lazy" decoding="async" alt="" onError={onError} /> : null}
      <div className="ms-dbody">
        <b className="ms-dname">{g.name}</b>
        <span className="ms-dreason">{details(g, c)}</span>
      </div>
      {mark ? <span className="ms-badge">{mark}</span> : null}
    </Focusable>
  );
}

type Entry = { g: Game; c: Candidate };

/** Filtros "Sugeridos" (dentro do botão Filtro). */
const SUGGESTED: { id: Status; key: string; test: (x: Entry) => boolean }[] = [
  { id: "playing", key: "sf_playing", test: (x) => x.c.rule === "playing" },
  { id: "queue", key: "sf_queue", test: (x) => x.c.rule === "queue" },
  { id: "finished", key: "sf_finished", test: (x) => !x.c.auto && x.c.suggestion === "finished" },
  { id: "dropped", key: "sf_dropped", test: (x) => x.c.suggestion === "dropped" },
];

/**
 * "Para decidir": lista à esquerda e ações à direita. Os botões de estado valem para o jogo em destaque ou,
 * no modo de seleção, para todos os marcados. Em Filtro > Sugeridos aparece também o que o filtro automático já moveu.
 */
export default function CandidateList() {
  useLang();
  const games = useGames();
  const list = useCandidates();
  const byId = new Map(games.map((g) => [g.id, g]));
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [shown, setShown] = useState<number[] | null>(null);
  const [rule, setRule] = useState<Status | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const all = list.flatMap((c) => {
    const g = byId.get(c.id);
    return g ? [{ g, c }] : [];
  });
  const pending = all.filter((x) => !x.c.auto);
  const active = SUGGESTED.find((s) => s.id === rule);
  const base = active ? all.filter(active.test) : pending;
  const items = shown ? base.filter((x) => shown.includes(x.g.id)) : base;
  const target = items.find((x) => x.g.id === focused) ?? items[0];
  const ids = selecting ? sel.filter((id) => items.some((x) => x.g.id === id)) : target ? [target.g.id] : [];

  const cancel = () => {
    setSelecting(false);
    setSel([]);
    setShown(null);
  };
  const toggle = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const startWith = (next: number[]) => {
    setSelecting(true);
    setSel(next);
  };
  const openFilter = () =>
    showModal(
      <SelectModal
        items={base}
        suggested={SUGGESTED.map((s) => ({ id: s.id, label: t(s.key), count: all.filter(s.test).length }))}
        activeSuggested={rule}
        onSuggested={(id) => {
          cancel();
          setRule(id as Status | null);
        }}
        onApply={(next) => {
          startWith(next);
          setShown(next);
        }}
      />
    );
  const apply = async (action: Status | "ignore" | "live") => {
    const chosen = items.filter((x) => ids.includes(x.g.id));
    const many = selecting;
    if (many) cancel();
    for (const { g, c } of chosen) {
      if (action === "ignore") {
        if (c.auto && g.status) await changeStatus(g.id, null); // desfaz o que o filtro automático definiu
        await ignoreCandidate(g.id);
      } else if (action === "live") await changeLive(g.id, many ? true : !g.is_live);
      else await changeStatus(g.id, action);
    }
  };

  const back = selecting ? cancel : undefined;
  const off = ids.length ? 1 : 0.5;
  const liveOn = !selecting && !!target?.g.is_live;
  return (
    <Focusable
      className="ms-dc"
      {...({
        "flow-children": "horizontal",
        onCancel: back,
        onCancelButton: back,
        onCancelActionDescription: back ? t("select_cancel") : undefined,
        onSecondaryButton: openFilter,
        onSecondaryActionDescription: t("filter"),
      } as any)}
    >
      <style>{CSS_SEL}</style>
      <Focusable {...({ "flow-children": "vertical" } as any)}>
        <div className="ms-hint">{shown || rule ? t("games_count", { n: items.length }) : t("decide_title")}</div>
        {items.length === 0 ? <div className="ms-empty">{t("decide_empty")}</div> : null}
        {items.map(({ g, c }) => (
          <Card
            key={c.id}
            g={g}
            c={c}
            selecting={selecting}
            selected={selecting && ids.includes(c.id)}
            target={!selecting && target?.g.id === c.id}
            onTarget={setFocused}
            onToggle={toggle}
            onHold={(id) => startWith([id])}
          />
        ))}
      </Focusable>
      <Focusable className="ms-side" {...({ "flow-children": "vertical" } as any)}>
        <Focusable className="ms-grid2" {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own" style={shown || active ? BTN_ON : BTN} onClick={openFilter}>
            {active ? t(active.key) : t("filter")} ▾
          </DialogButton>
          <DialogButton
            className="ms-own"
            style={selecting ? BTN_ON : BTN}
            onClick={() => (selecting ? cancel() : startWith([]))}
          >
            {selecting ? `${t("select_cancel")} (${ids.length})` : `${t("select_many")} (${items.length})`}
          </DialogButton>
        </Focusable>
        <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<RulesModal />)}>
          ⚙ {t("rules")}
        </DialogButton>
        <span className="ms-side-t">{t("actions")}</span>
        <Focusable className="ms-grid2" {...({ "flow-children": "grid" } as any)}>
          {CHOICES.map((s) => (
            <DialogButton
              key={s}
              className="ms-own"
              disabled={!ids.length}
              style={{ ...statusBtn(STATUS_COLORS[s], !selecting && target?.g.status === s, statusFg(s)), opacity: off }}
              onClick={() => void apply(s)}
            >
              {t(LABEL[s])}
            </DialogButton>
          ))}
          <DialogButton className="ms-own" disabled={!ids.length} style={{ ...BTN, opacity: off }} onClick={() => void apply("ignore")}>
            {t("decide_ignore")}
          </DialogButton>
          <DialogButton
            className="ms-own"
            disabled={!ids.length}
            style={{ ...statusBtn(LIVE_COLOR, liveOn, "#04201c"), opacity: off }}
            onClick={() => void apply("live")}
          >
            ♾️ {t("live_tag")}
          </DialogButton>
        </Focusable>
      </Focusable>
    </Focusable>
  );
}
