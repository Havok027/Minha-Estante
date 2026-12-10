import { DialogButton, Focusable, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { t, useLang } from "./i18n";
import { useCandidates } from "./insights";
import { groupCounts, hoursNum, libraryGroups } from "./logic";
import SelectModal from "./SelectModal";
import { changeStatus, ignoreCandidate, restoreIgnored, syncNow, useGames } from "./store";
import { useCover } from "./cover";
import RulesModal from "./RulesModal";
import { CSS_SEL } from "./styles";
import { BTN, BTN_ON, LIVE_ICON, STATUS_COLORS, statusBtn, statusFg } from "./theme";
import type { Candidate, Game, Status } from "./types";

const CHOICES: Status[] = ["playing", "queue", "finished", "live", "dropped"];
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
        <b className="ms-dname">{c.suggestion === "live" ? `${LIVE_ICON} ` : ""}{g.name}</b>
        <span className="ms-dreason">{details(g, c)}</span>
      </div>
      {mark ? <span className="ms-badge">{mark}</span> : null}
    </Focusable>
  );
}

/**
 * "Para decidir": lista à esquerda e ações à direita. Os botões de estado valem para o jogo em destaque ou,
 * no modo de seleção, para todos os marcados.
 */
export default function CandidateList() {
  useLang();
  const games = useGames();
  const list = useCandidates();
  const byId = new Map(games.map((g) => [g.id, g]));
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [shown, setShown] = useState<number[] | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  // quem já tem estado (até o que o filtro automático moveu) ou foi ignorado já foi decidido: não aparece aqui
  const all = list.flatMap((c) => {
    const g = byId.get(c.id);
    return g && g.status === null && !g.hltb_dismissed ? [{ g, c }] : [];
  });
  const pending = all.filter((x) => !x.c.auto);
  const counts = groupCounts(libraryGroups(games, list));
  const ignoredCount = games.filter((g) => !!g.hltb_dismissed).length;
  // o filtro também alcança o que fica fora da lista principal (ex.: nunca abertos há mais de 1 ano)
  const items = shown ? all.filter((x) => shown.includes(x.g.id)) : pending;
  const target = items.find((x) => x.g.id === focused) ?? items[0];
  const ids = selecting ? sel.filter((id) => items.some((x) => x.g.id === id)) : target ? [target.g.id] : [];
  const allPicked = items.length > 0 && ids.length === items.length;

  const cancel = () => {
    setSelecting(false);
    setSel([]);
    setShown(null);
  };
  // o filtro só some quando o usuário cancela ou quando não sobra nenhum jogo dele
  useEffect(() => {
    if (shown && items.length === 0) cancel();
  }, [shown, items.length]);
  const toggle = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const startWith = (next: number[]) => {
    setSelecting(true);
    setSel(next);
  };
  const openFilter = () =>
    showModal(
      <SelectModal
        items={all}
        onApply={(next) => {
          startWith(next);
          setShown(next);
        }}
      />
    );
  const apply = async (action: Status | "ignore") => {
    const chosen = items.filter((x) => ids.includes(x.g.id));
    if (!chosen.length) return;
    if (selecting) {
      if (shown) setSel([]); // filtro ativo: segue nele com o que sobrou
      else cancel();
    }
    for (const { g } of chosen) {
      if (action === "ignore") await ignoreCandidate(g.id); // só Baú, fora da coleção
      else await changeStatus(g.id, action);
    }
  };

  const back = selecting ? cancel : undefined;
  const off = ids.length ? 1 : 0.5;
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
        <div className="ms-hint">
          {selecting ? `✓ ${ids.length}/${items.length}` : shown ? t("games_count", { n: items.length }) : t("decide_title")}
        </div>
        {!selecting && !shown && games.length > 0 ? (
          <div className="ms-hint">{t("lib_breakdown", { total: games.length, ...counts })}</div>
        ) : null}
        {items.length === 0 ? (
          <div className="ms-empty ms-empty-rich">
            <span className="ms-empty-ico">🎮</span>
            <b>{t("decide_empty")}</b>
            <span>{t("decide_empty_sub")}</span>
            <Focusable className="ms-empty-btns" {...({ "flow-children": "horizontal" } as any)}>
              <DialogButton className="ms-own ms-glow" style={BTN_ON} onClick={() => void syncNow()}>
                🔄 {t("sync_btn")}
              </DialogButton>
              <DialogButton className="ms-own ms-glow" style={BTN} onClick={() => showModal(<RulesModal scope="decide" />)}>
                ⚙ {t("rules")}
              </DialogButton>
            </Focusable>
          </div>
        ) : null}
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
        <Focusable className="ms-grid2 ms-top" {...({ "flow-children": "horizontal" } as any)}>
          <DialogButton className="ms-own" style={shown ? BTN_ON : BTN} onClick={openFilter}>
            {t("filter")} ▾
          </DialogButton>
          <DialogButton
            className="ms-own"
            style={selecting ? BTN_ON : BTN}
            onClick={() => (selecting ? cancel() : startWith([]))}
          >
            {selecting ? `${t("select_cancel")} (${ids.length})` : `${t("select_many")} (${items.length})`}
          </DialogButton>
        </Focusable>
        <DialogButton
          className="ms-own"
          disabled={!items.length}
          style={{ ...(allPicked ? BTN_ON : BTN), opacity: items.length ? 1 : 0.5 }}
          onClick={() => (allPicked ? startWith([]) : startWith(items.map((x) => x.g.id)))}
        >
          {allPicked ? `☐ ${t("select_none")}` : `☑ ${t("select_all")} (${items.length})`}
        </DialogButton>
        <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<RulesModal scope="decide" />)}>
          ⚙ {t("rules")}
        </DialogButton>
        {ignoredCount > 0 ? (
          <DialogButton className="ms-own" style={BTN} onClick={() => void restoreIgnored()}>
            ↩ {t("restore_ignored", { n: ignoredCount })}
          </DialogButton>
        ) : null}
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
        </Focusable>
      </Focusable>
    </Focusable>
  );
}
