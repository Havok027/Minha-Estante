import { Focusable } from "@decky/ui";
import { useMemo } from "react";
import { bestCut, filledMonths, formatMoney, monthlySeries, topDeals } from "./dreamLogic";
import { useDream, useDreamHistory } from "./dreamStore";
import { localeTag, t, useLang } from "./i18n";

const money = (v: number | null, cur: string | null) => formatMoney(v, cur, localeTag());

/** Mini gráfico de linha (menor preço de cada mês, 6 meses). Sem dados suficientes mostra um traço. */
function Spark({ values }: { values: (number | null)[] }) {
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  if (pts.length < 2) return <div className="ms-spark-empty">—</div>;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const span = max - min || 1;
  const W = 100;
  const H = 40;
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * W;
  const y = (v: number) => H - 4 - ((v - min) / span) * (H - 10);
  const last = pts[pts.length - 1];
  return (
    <svg className="ms-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke="#6fe3a8" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last.i)} cy={y(last.v)} r="3" fill="#6fe3a8" />
    </svg>
  );
}

/** Widget do menu rápido: melhor oferta do Meu Sonho com o histórico de preço dele. */
export default function DreamSpark({ size, onOpen }: { size: string; onOpen: () => void }) {
  useLang();
  const d = useDream();
  const it = useMemo(() => topDeals(d.items, 1)[0] ?? null, [d.items]);
  const { points } = useDreamHistory(it?.appid ?? null);
  const series = useMemo(() => monthlySeries(points, new Date(), it?.retail ?? null, 6), [points, it]);
  const row = size === "2x1";
  const cut = it ? bestCut(it) : 0;
  return (
    <Focusable className={`ms-panel ms-dsp ${row ? "row" : "col"} s${size}`} onActivate={onOpen} onClick={onOpen}>
      <div className="ms-dsp-txt">
        <div className="ms-dsp-title">🎯 {t("dream_short")}</div>
        {it ? (
          <>
            <div className="ms-dsp-name">{it.name}</div>
            <div className="ms-dsp-price">
              <b>{money(it.retail, it.currency)}</b>
              {cut > 0 ? <em>-{cut}%</em> : null}
            </div>
          </>
        ) : (
          <div className="ms-dsp-name">{t("dream_empty_short")}</div>
        )}
      </div>
      {it && filledMonths(series) >= 2 ? <Spark values={series.map((m) => m.price)} /> : null}
    </Focusable>
  );
}
