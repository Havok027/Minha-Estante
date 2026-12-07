import { useMemo } from "react";
import { localeTag, t, useLang } from "./i18n";
import { formatHours } from "./logic";
import type { HoursSeries } from "./types";

interface Props {
  series: HoursSeries;
  /** Menu rápido: gráfico baixo e sem as estatísticas laterais. */
  compact?: boolean;
}

function monthShort(k: string): string {
  const [y, m] = k.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(localeTag(), { month: "short" }).replace(".", "");
}

/** Gráfico de barras das horas jogadas (por dia no mês, por mês no ano). Desenhado em SVG, sem bibliotecas. */
export default function HoursChart({ series, compact }: Props) {
  useLang();
  const W = compact ? 300 : 640;
  const H = compact ? 92 : 170;
  const padL = 6;
  const padR = 6;
  const padT = 14;
  const padB = 20;
  const pts = series.points;
  const n = pts.length;
  const max = Math.max(1, ...pts.map((p) => p.min));
  const curIdx = Math.max(0, pts.findIndex((p) => p.cur));
  const stats = useMemo(() => {
    const elapsed = pts.slice(0, curIdx + 1);
    const total = pts.reduce((a, p) => a + p.min, 0);
    const avg = elapsed.length ? total / elapsed.length : 0;
    const peak = pts.reduce((a, p) => (p.min > a.min ? p : a), pts[0] ?? { k: "", min: 0, cur: false });
    return { total, avg, peak };
  }, [pts, curIdx]);

  const bw = (W - padL - padR) / n;
  const barW = Math.max(2, bw * 0.68);
  const chartH = H - padT - padB;
  const id = compact ? "msg-c" : "msg-w";
  const every = series.unit === "day" ? (compact ? 7 : 5) : 1;
  const label = (k: string): string | null => {
    if (series.unit === "day") {
      const d = Number(k.slice(8, 10));
      return d === 1 || d % every === 0 ? String(d) : null;
    }
    const s = monthShort(k);
    return compact ? s.slice(0, 1).toUpperCase() : s;
  };
  const peakLabel =
    series.unit === "day" ? `${Number(stats.peak.k.slice(8, 10))}` : monthShort(stats.peak.k);

  return (
    <div className={compact ? "ms-chart compact" : "ms-chart"}>
      {!compact ? (
        <div className="ms-chart-stats">
          <div>
            <small>{t("chart_total")}</small>
            <b>{formatHours(stats.total)}</b>
          </div>
          <div>
            <small>{t("chart_avg")}</small>
            <b>
              {formatHours(stats.avg)}
              <i>{series.unit === "day" ? t("per_day") : t("per_month")}</i>
            </b>
          </div>
          <div>
            <small>{t("chart_peak")}</small>
            <b>
              {stats.peak.min > 0 ? formatHours(stats.peak.min) : "–"}
              {stats.peak.min > 0 ? <i>{peakLabel}</i> : null}
            </b>
          </div>
        </div>
      ) : null}
      {stats.total === 0 ? <div className="ms-chart-empty">{t("chart_empty")}</div> : null}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t("chart_title")}>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#4b6bff" />
            <stop offset="100%" stopColor="#b45cff" />
          </linearGradient>
          <linearGradient id={`${id}-cur`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#7f9bff" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1={padL}
            x2={W - padR}
            y1={padT + chartH * (1 - f)}
            y2={padT + chartH * (1 - f)}
            stroke="rgba(255,255,255,.10)"
            strokeDasharray={f === 0 ? undefined : "3 5"}
          />
        ))}
        {!compact ? (
          <text x={padL} y={padT - 4} fontSize="10" fill="rgba(255,255,255,.55)">
            {formatHours(max)}
          </text>
        ) : null}
        {pts.map((p, i) => {
          const h = p.min > 0 ? Math.max(3, (p.min / max) * chartH) : 0;
          const x = padL + i * bw + (bw - barW) / 2;
          const future = i > curIdx;
          const lab = label(p.k);
          return (
            <g key={p.k}>
              <rect x={x} y={padT} width={barW} height={chartH} rx={Math.min(4, barW / 2)} fill="rgba(255,255,255,.05)" />
              {h > 0 ? (
                <rect
                  x={x}
                  y={padT + chartH - h}
                  width={barW}
                  height={h}
                  rx={Math.min(4, barW / 2)}
                  fill={p.cur ? `url(#${id}-cur)` : `url(#${id})`}
                  opacity={future ? 0.4 : 1}
                />
              ) : null}
              {p.cur ? <rect x={x - 1} y={padT + chartH + 3} width={barW + 2} height={2} rx={1} fill="#b45cff" /> : null}
              {lab ? (
                <text
                  x={x + barW / 2}
                  y={H - 6}
                  fontSize={compact ? 9 : 10}
                  textAnchor="middle"
                  fill={p.cur ? "#fff" : "rgba(255,255,255,.55)"}
                  fontWeight={p.cur ? 700 : 400}
                >
                  {lab}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
