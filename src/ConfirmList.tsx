import { DialogButton, Focusable } from "@decky/ui";
import { t, useLang } from "./i18n";
import { useCandidates } from "./insights";
import { hoursNum } from "./logic";
import { changeStatus, ignoreCandidate, useGames } from "./store";
import { STATUS_COLORS, statusFg } from "./theme";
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

function Card({ g, c }: { g: Game; c: Candidate }) {
  return (
    <Focusable className="ms-dcard">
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
        <Focusable className="ms-btnrow" {...({ "flow-children": "horizontal" } as any)}>
          {CHOICES.map((s) => {
            const color = STATUS_COLORS[s];
            const suggested = c.suggestion === s;
            return (
              <DialogButton
                key={s}
                style={{
                  flex: 1, minWidth: 0, width: "auto", padding: "8px 4px", fontSize: 13, fontWeight: 700,
                  border: `2px solid ${color}`,
                  background: suggested ? color : `${color}26`,
                  color: suggested ? statusFg(s) : "#fff",
                }}
                onClick={() => void changeStatus(g.id, s)}
              >
                {suggested ? "★ " : ""}
                {t(LABEL[s])}
              </DialogButton>
            );
          })}
          <DialogButton
            style={{ flex: "none", width: "auto", minWidth: 0, padding: "8px 12px", fontSize: 13 }}
            onClick={() => void ignoreCandidate(g.id)}
          >
            {t("decide_ignore")}
          </DialogButton>
        </Focusable>
      </div>
    </Focusable>
  );
}

/** Cards "Para decidir": jogos mapeados que o usuário escolhe pôr (ou não) na estante. */
export default function CandidateList() {
  useLang();
  const games = useGames();
  const list = useCandidates();
  const byId = new Map(games.map((g) => [g.id, g]));
  return (
    <div className="ms-scroll">
      <div className="ms-hint">{t("decide_title")}</div>
      {list.length === 0 ? <div className="ms-empty">{t("decide_empty")}</div> : null}
      {list.map((c) => {
        const g = byId.get(c.id);
        return g ? <Card key={c.id} g={g} c={c} /> : null;
      })}
    </div>
  );
}
