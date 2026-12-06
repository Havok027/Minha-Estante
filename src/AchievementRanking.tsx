import { Focusable } from "@decky/ui";
import { openGameMenu } from "./GameMenu";
import { t, useLang } from "./i18n";
import { useRanking } from "./insights";
import { useGames } from "./store";

/** Sessão de conquistas: jogos mapeados ordenados pelo percentual de conquistas. */
export default function AchievementRanking() {
  useLang();
  const games = useGames();
  const rows = useRanking();
  const byId = new Map(games.map((g) => [g.id, g]));
  return (
    <div className="ms-scroll">
      {rows.length === 0 ? <div className="ms-empty">{t("ranking_empty")}</div> : null}
      {rows.map((r, i) => {
        const g = byId.get(r.id);
        if (!g) return null;
        return (
          <Focusable key={r.id} className="ms-rrow" onActivate={() => openGameMenu(g)}>
            <span className="ms-rpos">{i + 1}</span>
            <div className="ms-rmain">
              <b>
                {r.pct >= 100 ? "🏆 " : ""}
                {g.name}
              </b>
              <div className="ms-bar">
                <i style={{ transform: `scaleX(${r.pct / 100})` }} />
              </div>
            </div>
            <span className="ms-rtext">{t("ranking_row", { u: r.unlocked, t: r.total, pct: Math.round(r.pct) })}</span>
          </Focusable>
        );
      })}
    </div>
  );
}
