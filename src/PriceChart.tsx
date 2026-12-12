import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { domainFor, lerpDomain, monthLabel, nearestIndex, niceTicks } from "./chartMath";
import { formatMoney } from "./dreamLogic";
import type { ChartRange, MonthPoint } from "./dreamLogic";
import { localeTag, t } from "./i18n";

export const C_PRICE = "#3ddc84";

const PAD = { l: 64, r: 16, t: 14, b: 36 };
const DUR = 420;
const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const FULL = 12;

/** Gráfico do melhor preço por mês. Eixo Y acompanha os preços da janela visível; eixo X mostra cada mês (com o ano).
 *  Tocar (ou passar o mouse) mostra um balão com o preço do ponto mais próximo e ele some ao soltar.
 *  6 m e 1 ano usam a mesma série de 12 meses: ao trocar, a janela desliza e a escala de preços se ajusta. */
export default function PriceChart({ series, currency, compact = false, range = 6 }: { series: MonthPoint[]; currency: string | null; compact?: boolean; range?: ChartRange }) {
  const W = compact ? 460 : 560;
  const H = compact ? 160 : 210;
  const target = FULL - range; // primeiro mês visível: 0 (1 ano) ou 6 (6 meses)
  const a = useRef(target);
  const b = useRef(target);
  const [p, setP] = useState(1);
  const [sel, setSel] = useState<number | null>(null);
  const active = useRef(false);
  const svg = useRef<SVGSVGElement | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    setSel(null);
    const cur = a.current + (b.current - a.current) * ease(p);
    if (Math.abs(cur - target) < 0.001) return;
    a.current = cur;
    b.current = target;
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / DUR);
      setP(k);
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    setP(0);
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  const all: MonthPoint[] = series.length === FULL ? series : [...Array(Math.max(0, FULL - series.length)).fill({ key: "", price: null }), ...series].slice(-FULL);
  if (!all.some((m) => typeof m.price === "number")) return <div className="ms-pc-empty">{t("dream_no_history")}</div>;

  const e = ease(p);
  const start = a.current + (b.current - a.current) * e;
  const prices = all.map((m) => m.price);
  const dom = lerpDomain(domainFor(prices, Math.round(a.current)), domainFor(prices, Math.round(b.current)), e);
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + ((i - start) * innerW) / (FULL - 1 - start);
  const y = (v: number) => PAD.t + (1 - (v - dom.lo) / (dom.hi - dom.lo)) * innerH;
  const { ticks, step } = niceTicks(dom.lo, dom.hi, compact ? 3 : 4);
  const money = (v: number, fine = step < 1) => {
    const f = formatMoney(v, currency, localeTag());
    return fine ? f : f.replace(/[,.]00(?=\D*$)/, "");
  };
  const lang = localeTag().slice(0, 2);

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

  const pick = (ev: PointerEvent<SVGSVGElement>) => {
    const el = svg.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const k = Math.min(r.width / W, r.height / H) || 1;
    const vx = (ev.clientX - r.left - (r.width - W * k) / 2) / k;
    const i = nearestIndex(all.map((_m, j) => x(j)), prices, start, vx);
    setSel(i >= 0 ? i : null);
  };

  // balão: preço e mês do ponto tocado, acima dele (ou abaixo, se faltar espaço)
  let balloon = null;
  if (sel !== null && typeof all[sel]?.price === "number") {
    const px = x(sel);
    const py = y(all[sel].price as number);
    const label = monthLabel(all[sel].key, lang);
    const l1 = formatMoney(all[sel].price as number, currency, localeTag());
    const l2 = label ? `${label.name} ${label.year}` : "";
    const bw = Math.max(l1.length * 8.2, l2.length * 6.4) + 22;
    const bh = 42;
    const above = py - bh - 12 >= 2;
    const by = above ? py - bh - 10 : py + 12;
    const bx = Math.min(W - bw - 2, Math.max(2, px - bw / 2));
    const ax = Math.min(bx + bw - 10, Math.max(bx + 10, px));
    balloon = (
      <g pointerEvents="none">
        <line x1={px} x2={px} y1={PAD.t} y2={H - PAD.b} stroke="rgba(255,255,255,.35)" strokeDasharray="3 3" />
        <circle cx={px} cy={py} r={compact ? 6 : 7} fill="none" stroke="#fff" strokeWidth={2} />
        <circle cx={px} cy={py} r={compact ? 3.6 : 4.4} fill={C_PRICE} />
        <polygon points={above ? `${ax - 6},${by + bh} ${ax + 6},${by + bh} ${px},${py - 7}` : `${ax - 6},${by} ${ax + 6},${by} ${px},${py + 7}`} fill="#0f1a2b" stroke="rgba(255,255,255,.5)" />
        <rect x={bx} y={by} width={bw} height={bh} rx={9} fill="#0f1a2b" stroke="rgba(255,255,255,.5)" />
        <text x={bx + bw / 2} y={by + 18} textAnchor="middle" fontSize={14} fontWeight={800} fill={C_PRICE}>
          {l1}
        </text>
        <text x={bx + bw / 2} y={by + 34} textAnchor="middle" fontSize={11} fill="rgba(255,255,255,.75)">
          {l2}
        </text>
      </g>
    );
  }

  return (
    <div className="ms-pc">
      <div className="ms-pc-leg">
        <span><i style={{ background: C_PRICE }} />{t("dream_best_price")}</span>
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={t("dream_history_title")}
        onPointerDown={(ev) => {
          active.current = true;
          try {
            ev.currentTarget.setPointerCapture?.(ev.pointerId);
          } catch {
            /* sem captura: o movimento dentro do gráfico continua funcionando */
          }
          pick(ev);
        }}
        onPointerMove={(ev) => {
          if (active.current || ev.pointerType === "mouse") pick(ev);
        }}
        onPointerUp={(ev) => {
          active.current = false;
          if (ev.pointerType !== "mouse") setSel(null);
        }}
        onPointerCancel={() => {
          active.current = false;
          setSel(null);
        }}
        onPointerLeave={() => {
          if (!active.current) setSel(null);
        }}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={PAD.l - 8} y={0} width={innerW + 16 + PAD.r} height={H - PAD.b + 8} />
          </clipPath>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.09)" />
            <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="rgba(255,255,255,.65)">
              {money(v)}
            </text>
          </g>
        ))}
        <g clipPath={`url(#${clipId})`}>
          {all.map((_m, i) => (
            <line key={i} x1={x(i)} x2={x(i)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(255,255,255,.05)" />
          ))}
          {segs.map((sg, k) => {
            const d = sg.map((pt, j) => `${j ? "L" : "M"}${x(pt.i).toFixed(1)},${y(pt.v).toFixed(1)}`).join(" ");
            const fill = `${d} L${x(sg[sg.length - 1].i).toFixed(1)},${H - PAD.b} L${x(sg[0].i).toFixed(1)},${H - PAD.b} Z`;
            return (
              <g key={k}>
                {sg.length > 1 ? <path d={fill} fill={C_PRICE} opacity={0.14} /> : null}
                {sg.length > 1 ? <path d={d} fill="none" stroke={C_PRICE} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" /> : null}
                {sg.map((pt) => (
                  <circle key={pt.i} cx={x(pt.i)} cy={y(pt.v)} r={compact ? 3.4 : 4.2} fill={C_PRICE} stroke="#0d1420" strokeWidth={1.5} />
                ))}
              </g>
            );
          })}
        </g>
        {all.map((m, i) => {
          const lb = monthLabel(m.key, lang);
          if (!lb || i < start - 0.01) return null;
          const first = i === Math.ceil(start - 0.01) || m.key.endsWith("-01");
          return (
            <g key={i}>
              <text x={x(i)} y={H - 18} textAnchor="middle" fontSize={compact && range === 12 ? 9.5 : 11} fill="rgba(255,255,255,.75)">
                {lb.name}
              </text>
              {first ? (
                <text x={x(i)} y={H - 5} textAnchor="middle" fontSize={9.5} fill="rgba(255,255,255,.5)">
                  {lb.year}
                </text>
              ) : null}
            </g>
          );
        })}
        {balloon}
      </svg>
    </div>
  );
}
