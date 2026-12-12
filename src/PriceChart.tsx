import { useEffect, useRef, useState } from "react";
import { localeTag, t } from "./i18n";
import { formatMoney } from "./dreamLogic";
import type { ChartRange, MonthPoint } from "./dreamLogic";

export const C_PRICE = "#3ddc84";

const PAD = { l: 64, r: 14, t: 12, b: 26 };
const DUR = 420;
const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const FULL = 12;

/** Gráfico do melhor preço por mês. 6 m e 1 ano usam a mesma série de 12 meses: ao trocar, a janela "desliza" (o início
 *  do eixo e a escala de preços são animados), então a linha se transforma em vez de ser redesenhada. */
export default function PriceChart({ series, currency, compact = false, range = 6 }: { series: MonthPoint[]; currency: string | null; compact?: boolean; range?: ChartRange }) {
  const W = compact ? 460 : 560;
  const H = compact ? 150 : 190;
  const target = FULL - range; // primeiro mês visível: 0 (1 ano) ou 6 (6 meses)
  const [start, setStart] = useState(target);
  const from = useRef(target);
  const raf = useRef(0);
  useEffect(() => {
    const a = from.current;
    const b = target;
    if (a === b) return;
    const t0 = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / DUR);
      const v = a + (b - a) * ease(p);
      from.current = v;
      setStart(v);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target]);

  const all = series.length === FULL ? series : [...Array(Math.max(0, FULL - series.length)).fill({ key: "", price: null }), ...series].slice(-FULL);
  const vis = all.filter((m, i) => i >= Math.floor(start) && typeof m.price === "number").map((m) => m.price as number);
  if (!all.some((m) => typeof m.price === "number")) return <div className="ms-pc-empty">{t("dream_no_history")}</div>;
  let lo = Math.min(...(vis.length ? vis : [0]));
  let hi = Math.max(...(vis.length ? vis : [1]));
  if (hi - lo < 1) {
    hi += 5;
    lo = Math.max(0, lo - 5);
  }
  const span = hi - lo;
  lo = Math.max(0, lo - span * 0.12);
  hi += span * 0.12;
  const innerW = W - PAD.l - PAD.r;
  const x = (i: number) => PAD.l + ((i - start) * innerW) / (FULL - 1 - start);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (hi - lo));
  const month = (key: string) => {
    if (!key) return "";
    const [yy, mm] = key.split("-").map(Number);
    return new Date(yy, mm - 1, 1).toLocaleDateString(localeTag(), { month: "short" }).replace(".", "");
  };

  const segs: { i: number; v: number }[][] = [];
  let cur: { i: number; v: number }[] = [];
  all.forEach((m, i) => {
    if (typeof m.price === "number") cur.push({ i, v: m.price });
    else if (cur.length) {
      segs.push(cur);
      cur = [];
    }
  });
  if (cur.length) segs.push(cur);
  const clipId = compact ? "ms-pcclip-c" : "ms-pcclip";
  // rótulos do eixo X: todos no modo 6 m; de dois em dois no modo 1 ano (cabem em telas pequenas)
  const labelEvery = start < 3 ? 2 : 1;

  return (
    <div className="ms-pc">
      <div className="ms-pc-leg">
        <span><i style={{ background: C_PRICE }} />{t("dream_best_price")}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={compact ? "xMidYMid meet" : "none"} role="img" aria-label={t("dream_history_title")}>
        <defs>
          <clipPath id={clipId}>
            <rect x={PAD.l - 6} y={0} width={innerW + 12 + PAD.r} height={H - PAD.b + 6} />
          </clipPath>
        </defs>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.08)" />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="rgba(255,255,255,.6)">
              {formatMoney(Math.round(v), currency, localeTag()).replace(/[,.]00$/, "")}
            </text>
          </g>
        ))}
        <g clipPath={`url(#${clipId})`}>
          {all.map((_m, i) => (
            <line key={i} x1={x(i)} x2={x(i)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(255,255,255,.05)" />
          ))}
          {segs.map((sg, k) => {
            const d = sg.map((p, j) => `${j ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
            const fill = `${d} L${x(sg[sg.length - 1].i).toFixed(1)},${H - PAD.b} L${x(sg[0].i).toFixed(1)},${H - PAD.b} Z`;
            return (
              <g key={k}>
                {sg.length > 1 ? <path d={fill} fill={C_PRICE} opacity={0.14} /> : null}
                {sg.length > 1 ? <path d={d} fill="none" stroke={C_PRICE} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" /> : null}
                {sg.map((p) => (
                  <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={compact ? 3.4 : 4.2} fill={C_PRICE} stroke="#0d1420" strokeWidth={1.5} />
                ))}
              </g>
            );
          })}
        </g>
        {all.map((m, i) =>
          i >= start - 0.01 && (FULL - 1 - i) % labelEvery === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="rgba(255,255,255,.65)">
              {month(m.key)}
            </text>
          ) : null
        )}
      </svg>
    </div>
  );
}
