import { t, useLang } from "./i18n";
import { STATUS_COLORS } from "./theme";
import type { Dashboard } from "./types";

/** Relação Zerados / Jogando / Live service / Desisti do período: rosca proporcional + contagem e % de cada estado. */
export default function RatioChart({ ratio }: { ratio: Dashboard["ratio"] }) {
  useLang();
  const rows = [
    { key: "finished", label: t("ct_finished"), value: ratio.finished, color: STATUS_COLORS.finished, note: ratio.platinum > 0 ? `🏆 ${ratio.platinum} ${t("ct_platinum")}` : "" },
    { key: "playing", label: t("ct_playing"), value: ratio.playing, color: STATUS_COLORS.playing, note: "" },
    { key: "live", label: t("ct_live"), value: ratio.live ?? 0, color: STATUS_COLORS.live, note: "" },
    { key: "dropped", label: t("ct_dropped"), value: ratio.dropped, color: STATUS_COLORS.dropped, note: "" },
  ];
  const total = rows.reduce((a, r) => a + r.value, 0);
  const R = 44;
  const C = 2 * Math.PI * R;
  let acc = 0;

  return (
    <div className="ms-ratio">
      <svg viewBox="0 0 120 120" role="img" aria-label={t("ratio_title")}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="14" />
        {total > 0
          ? rows.map((r) => {
              if (r.value <= 0) return null;
              const len = (r.value / total) * C;
              const off = -acc;
              acc += len;
              return (
                <circle
                  key={r.key}
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  stroke={r.color}
                  strokeWidth="14"
                  strokeDasharray={`${Math.max(0, len - (rows.filter((x) => x.value > 0).length > 1 ? 1.5 : 0))} ${C}`}
                  strokeDashoffset={off}
                  transform="rotate(-90 60 60)"
                />
              );
            })
          : null}
        <text x="60" y="58" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">
          {total}
        </text>
        <text x="60" y="74" textAnchor="middle" fontSize="9" fill="rgba(255,255,255,.6)">
          {t("ratio_games")}
        </text>
      </svg>
      <div className="ms-ratio-list">
        {rows.map((r) => (
          <div key={r.key} className="ms-ratio-row">
            <i style={{ background: r.color }} />
            <span className="ms-ratio-name">
              {r.label}
              {r.note ? <small>{r.note}</small> : null}
            </span>
            <b style={{ color: r.color }}>{r.value}</b>
            <span className="ms-ratio-pct">{total > 0 ? Math.round((r.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
