import { localeTag, t } from "./i18n";
import { formatMoney } from "./dreamLogic";
import type { MonthPoint } from "./dreamLogic";

export const C_RETAIL = "#4fb3ff";
export const C_KEYSHOP = "#3ddc84";

const PAD = { l: 64, r: 14, t: 12, b: 26 };

/** Linhas de 6 meses: Loja Oficial x Keyshop mais barata (SVG puro, sem biblioteca). Mês sem dado vira lacuna. */
export default function PriceChart({ series, currency, compact = false }: { series: MonthPoint[]; currency: string | null; compact?: boolean }) {
  const W = compact ? 460 : 560;
  const H = compact ? 150 : 190;
  const vals = series.flatMap((m) => [m.retail, m.keyshop]).filter((v): v is number => typeof v === "number");
  if (!vals.length) return <div className="ms-pc-empty">{t("dream_no_history")}</div>;
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi - lo < 1) {
    hi += 5;
    lo = Math.max(0, lo - 5);
  }
  const span = hi - lo;
  lo = Math.max(0, lo - span * 0.12);
  hi += span * 0.12;
  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / (series.length - 1);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (hi - lo));
  const month = (key: string) => {
    const [yy, mm] = key.split("-").map(Number);
    return new Date(yy, mm - 1, 1).toLocaleDateString(localeTag(), { month: "short" }).replace(".", "");
  };

  const line = (pick: (m: MonthPoint) => number | null, color: string, area: boolean) => {
    const segs: { i: number; v: number }[][] = [];
    let cur: { i: number; v: number }[] = [];
    series.forEach((m, i) => {
      const v = pick(m);
      if (typeof v === "number") cur.push({ i, v });
      else if (cur.length) {
        segs.push(cur);
        cur = [];
      }
    });
    if (cur.length) segs.push(cur);
    return segs.map((sg, k) => {
      const d = sg.map((p, j) => `${j ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
      const fill = `${d} L${x(sg[sg.length - 1].i).toFixed(1)},${H - PAD.b} L${x(sg[0].i).toFixed(1)},${H - PAD.b} Z`;
      return (
        <g key={`${color}${k}`}>
          {area && sg.length > 1 ? <path d={fill} fill={color} opacity={0.14} /> : null}
          {sg.length > 1 ? <path d={d} fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" /> : null}
          {sg.map((p) => (
            <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={compact ? 3.4 : 4.2} fill={color} stroke="#0d1420" strokeWidth={1.5} />
          ))}
        </g>
      );
    });
  };

  return (
    <div className="ms-pc">
      <div className="ms-pc-leg">
        <span><i style={{ background: C_RETAIL }} />{t("dream_official_store")}</span>
        <span><i style={{ background: C_KEYSHOP }} />{t("dream_keyshop_best")}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={compact ? "xMidYMid meet" : "none"} role="img" aria-label={t("dream_history_title")}>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.08)" />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="rgba(255,255,255,.6)">
              {formatMoney(Math.round(v), currency, localeTag()).replace(/[,.]00$/, "")}
            </text>
          </g>
        ))}
        {series.map((m, i) => (
          <g key={m.key}>
            <line x1={x(i)} x2={x(i)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(255,255,255,.05)" />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="rgba(255,255,255,.65)">
              {month(m.key)}
            </text>
          </g>
        ))}
        {line((m) => m.retail, C_RETAIL, true)}
        {line((m) => m.keyshop, C_KEYSHOP, true)}
      </svg>
    </div>
  );
}
