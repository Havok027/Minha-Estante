import { DialogButton, Focusable, ModalRoot, Navigation, TextField, showModal } from "@decky/ui";
import { useMemo, useState } from "react";
import { FaCog, FaDownload, FaHeart, FaPlus, FaSyncAlt, FaTrashAlt } from "react-icons/fa";
import { dreamSearch, dreamTest } from "./api";
import { coverUrls, wideUrls } from "./cover";
import InlineDropdown from "./dropdown";
import { DREAM_FILTERS, applyDreamFilter, atLow, filledMonths, formatMoney, keyshopCut, lowOf, monthlySeries, onSale, summary } from "./dreamLogic";
import type { DreamFilter, DreamItem } from "./dreamLogic";
import { addDream, dreamItem, importWishlist, refreshDream, removeDream, useDream, useDreamHistory } from "./dreamStore";
import { localeTag, t, useLang } from "./i18n";
import PriceChart from "./PriceChart";
import { saveSetting, useSettings } from "./store";
import { GButton, Skin } from "./ui";

const REGIONS = ["br", "us", "eu", "gb", "de", "fr", "es", "it", "pl", "ca", "au"];
const GG_HOME = "https://gg.deals/";
const GG_API_PAGE = "https://gg.deals/api/";

const KNOWN_ERRORS = ["bad_key", "rate_limit", "network", "no_key"];
/** Aviso discreto: a lista segue com o último preço guardado. */
export const errText = (e: string): string => t(`dream_err_${KNOWN_ERRORS.includes(e) ? e : "network"}`);

const WL_ERRORS = ["wishlist_empty", "no_steamid", "network"];
const clock = (ts: number) => new Date(ts * 1000).toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });

const money = (v: number | null, cur: string | null) => formatMoney(v, cur, localeTag());
const openWeb = (url: string) => {
  Navigation.CloseSideMenus?.();
  Navigation.NavigateToExternalWeb(url);
};

/** Capa com tentativas (retrato → cabeçalho); jogos do Meu Sonho não estão na biblioteca, então vão direto à CDN. */
function DreamCover({ appid, wide = false, name }: { appid: number; wide?: boolean; name: string }) {
  const urls = useMemo(() => (wide ? wideUrls : coverUrls)({ id: -appid, appid, cover_url: null }), [appid, wide]);
  const [step, setStep] = useState(0);
  const src = urls[step];
  return src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setStep((n) => n + 1)} /> : <span className="ms-ph">{name}</span>;
}

/** Linha "Oficial / Keyshop" com o desconto da Keyshop sobre a Oficial. */
function PriceLines({ it }: { it: DreamItem }) {
  const cut = keyshopCut(it);
  return (
    <div className="ms-dprice">
      <span>
        {t("dream_official")}: <b>{money(it.retail, it.currency)}</b>
        {(it.steam_discount ?? 0) > 0 ? <em className="ms-dcut sale">-{it.steam_discount}%</em> : null}
      </span>
      <span>
        {t("dream_keyshop")}: <b>{money(it.keyshop, it.currency)}</b>
        {cut !== null ? <em className={cut <= -20 ? "ms-dcut good" : "ms-dcut"}>{cut}%</em> : null}
      </span>
    </div>
  );
}

/** Aba "Meu Sonho": grade de capas com preços e o painel lateral (resumo, filtros e ações). */
export default function DreamPage() {
  useLang();
  const d = useDream();
  const [filter, setFilter] = useState<DreamFilter>("all");
  const list = useMemo(() => applyDreamFilter(d.items, filter), [d.items, filter]);
  const sum = useMemo(() => summary(d.items), [d.items]);
  const counts: Record<DreamFilter, number> = {
    all: d.items.length,
    sale: d.items.filter(onSale).length,
    low: d.items.filter(atLow).length,
  };
  const R = 40;
  const C = 2 * Math.PI * R;
  // confirmação de que a API responde: chave, última atualização com sucesso e a importação da lista de desejos
  const ggOk = d.has_key && !d.error && d.last_ok > 0;
  const ggLine = !d.has_key
    ? t("dream_st_nokey")
    : d.error
    ? `⚠ ${errText(d.error)}`
    : d.last_ok
    ? t("dream_st_ok", { time: clock(d.last_ok) })
    : d.busy
    ? t("dream_updating")
    : t("dream_st_wait");
  const wl = d.wishlist;
  const wlWarn = !!wl && !wl.running && !!wl.error;
  const wlLine = !wl
    ? ""
    : wl.running
    ? t("dream_wl_running")
    : wl.error
    ? t(`dream_wl_${WL_ERRORS.includes(wl.error) ? wl.error : "network"}`)
    : wl.added > 0
    ? t("dream_wl_added", { n: wl.added })
    : t("dream_wl_synced", { n: wl.total });

  return (
    <div className="ms-split">
      <div className="ms-main">
        {!d.has_key ? (
          <div className="ms-dwarn">
            {t("dream_need_key")}{" "}
            <DialogButton className="ms-own ms-glow ms-dlink" onClick={() => showModal(<DreamSettingsModal />)}>
              {t("dream_settings")}
            </DialogButton>
          </div>
        ) : d.error ? (
          <div className="ms-dwarn">{errText(d.error)}</div>
        ) : null}
        {list.length ? (
          <Focusable className="ms-grid ms-dgrid" {...({ "flow-children": "grid" } as any)}>
            {list.map((it) => (
              <div className="ms-cell" key={it.appid}>
                <Focusable
                  className="ms-card ms-dcard"
                  onActivate={() => showModal(<DreamDetail appid={it.appid} />)}
                  onOKActionDescription={t("dream_prices")}
                >
                  <div className="ms-cover">
                    <DreamCover appid={it.appid} name={it.name} />
                  </div>
                  <span className="ms-drib">{t("tab_dream")}</span>
                  <PriceLines it={it} />
                </Focusable>
              </div>
            ))}
          </Focusable>
        ) : (
          <div className="ms-empty ms-dempty">{d.loaded ? (d.items.length ? t("dream_none_filter") : t("dream_empty")) : "…"}</div>
        )}
      </div>
      <aside className="ms-side ms-sidecard">
        <div className="ms-dhead">
          <FaHeart /> <b>{t("tab_dream")} (GG.deals)</b>
        </div>
        <div className="ms-dsum">
          <div className="ms-dsum-t">{t("dream_best_today")}</div>
          <div className="ms-gring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <g transform="rotate(-90 50 50)" fill="none" strokeWidth="9" strokeLinecap="round">
                <circle cx="50" cy="50" r={R} stroke="rgba(120,120,90,.28)" />
                {sum.ratio > 0 ? <circle cx="50" cy="50" r={R} stroke="#e0b860" strokeDasharray={`${C * Math.min(1, sum.ratio * 2)} ${C}`} /> : null}
              </g>
            </svg>
            <div className="ms-gring-txt">
              <div className="ms-gring-n">
                <b className="ms-dtotal">{sum.priced ? money(sum.total, sum.currency) : "—"}</b>
              </div>
              <div className="ms-gring-m">{t("dream_savings")}</div>
              <div className="ms-dsave">{money(sum.savings, sum.currency)}</div>
            </div>
          </div>
        </div>
        <div className="ms-side-rule" />
        <div className="ms-dsub">{t("dream_filters")}</div>
        <Focusable className="ms-dchips" {...({ "flow-children": "horizontal" } as any)}>
          {DREAM_FILTERS.map((f) => (
            <DialogButton key={f} className={filter === f ? "ms-own ms-dchip ms-on" : "ms-own ms-dchip"} onClick={() => setFilter(f)}>
              {t(`dream_f_${f}`)} ({counts[f]})
            </DialogButton>
          ))}
        </Focusable>
        <div className="ms-dstatus">
          <span className={ggOk ? "ok" : d.has_key && !d.error ? "" : "warn"}>{ggLine}</span>
          {wlLine ? <span className={wlWarn ? "warn" : "ok"}>{wlLine}</span> : null}
        </div>
        <div className="ms-side-rule" />
        <GButton tone="primary" icon={<FaPlus />} onClick={() => showModal(<DreamAddModal />)}>
          {t("dream_add")}
        </GButton>
        <GButton icon={<FaDownload />} disabled={!!wl?.running} onClick={() => void importWishlist(true)}>
          {wl?.running ? t("dream_wl_running") : t("dream_import")}
        </GButton>
        <GButton tone="blue" icon={<FaSyncAlt />} disabled={d.busy} onClick={() => void refreshDream(true)}>
          {d.busy ? t("dream_updating") : t("dream_refresh")}
        </GButton>
        <GButton icon={<FaCog />} onClick={() => showModal(<DreamSettingsModal />)}>
          {t("dream_settings")}
        </GButton>
        <DialogButton className="ms-own ms-dattr" onClick={() => openWeb(GG_HOME)}>
          {t("dream_attrib")}
        </DialogButton>
      </aside>
    </div>
  );
}

/** Janela de preços: atuais, menores e gráfico de 6 meses (Loja Oficial x Keyshop). */
export function DreamDetail({ appid, closeModal }: { appid: number; closeModal?: () => void }) {
  useLang();
  useDream();
  const it = dreamItem(appid);
  const { points, failed } = useDreamHistory(appid);
  const [armed, setArmed] = useState(false);
  if (!it) {
    return (
      <ModalRoot closeModal={closeModal} onCancel={closeModal}>
        <Skin>
          <div className="ms-res">{t("dream_gone")}</div>
          <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
        </Skin>
      </ModalRoot>
    );
  }
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <DreamPriceBlock it={it} points={points} failed={failed} />
        <Focusable className="ms-row" {...({ "flow-children": "horizontal" } as any)}>
          {it.url ? <GButton onClick={() => openWeb(it.url as string)}>{t("dream_open_gg")}</GButton> : null}
          <GButton
            icon={<FaTrashAlt />}
            tone={armed ? "warn" : undefined}
            onClick={() => {
              if (!armed) return setArmed(true);
              void removeDream(appid);
              closeModal?.();
            }}
          >
            {armed ? t("dream_remove_confirm") : t("dream_remove")}
          </GButton>
          <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
        </Focusable>
      </Skin>
    </ModalRoot>
  );
}

/** Bloco de preços + gráfico, usado na janela do jogo e no widget do Painel. */
export function DreamPriceBlock({ it, points, failed, compact = false }: { it: DreamItem; points: { day: string; retail: number | null; keyshop: number | null }[]; failed: boolean; compact?: boolean }) {
  const series = monthlySeries(points, new Date(), { retail: it.retail, keyshop: it.keyshop });
  const low6 = lowOf(series);
  const months = filledMonths(series);
  return (
    <div className={compact ? "ms-dblock compact" : "ms-dblock"}>
      <div className="ms-dblock-head">
        <div className="ms-dblock-cover">
          <DreamCover appid={it.appid} wide name={it.name} />
        </div>
        <div className="ms-dblock-info">
          <b>{it.name}</b>
          <div className="ms-dpills">
            <span className="ms-dpill off">{t("dream_official")}: {money(it.retail, it.currency)}</span>
            <span className="ms-dpill key">{t("dream_keyshop")}: {money(it.keyshop, it.currency)}</span>
          </div>
          <span className="ms-dpill low">{t("dream_low6")}: {money(low6, it.currency)}</span>
          {!compact && (it.low_retail !== null || it.low_keyshop !== null) ? (
            <span className="ms-dmuted">
              {t("dream_low_all")}: {money(it.low_retail, it.currency)} · {money(it.low_keyshop, it.currency)}
            </span>
          ) : null}
        </div>
      </div>
      <div className="ms-dchart">
        <div className="ms-dchart-t">{t("dream_history_title")}</div>
        <PriceChart series={series} currency={it.currency} compact={compact} />
        {failed ? <div className="ms-dmuted">{t("dream_cache_note")}</div> : months < 6 ? <div className="ms-dmuted">{t("dream_building", { n: months })}</div> : null}
      </div>
    </div>
  );
}

/** Busca na loja Steam e adiciona ao Meu Sonho. */
function DreamAddModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const [term, setTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ appid: number; name: string }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    if (term.trim().length < 2 || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await dreamSearch(term.trim());
      setRes(r.items);
      if (r.error) setErr(r.error);
    } catch {
      setErr("network");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("dream_add")}</div>
        <TextField value={term} placeholder={t("search_game")} onChange={(e: { target: { value: string } }) => setTerm(e.target.value)} />
        <GButton tone="primary" disabled={busy || term.trim().length < 2} onClick={() => void go()}>
          {busy ? "…" : t("search")}
        </GButton>
        {err ? <div className="ms-res">{errText(err)}</div> : null}
        {res && !res.length ? <div className="ms-res">{t("dream_no_results")}</div> : null}
        {(res ?? []).map((r) => (
          <GButton
            key={r.appid}
            wide
            disabled={!!dreamItem(r.appid)}
            onClick={async () => {
              await addDream(r.appid, r.name);
              closeModal?.();
            }}
          >
            {r.name}
            {dreamItem(r.appid) ? ` · ${t("dream_already")}` : ""}
          </GButton>
        ))}
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}

/** Chave do GG.deals (gratuita, uso pessoal) e região dos preços. */
function DreamSettingsModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const settings = useSettings();
  const [key, setKey] = useState(settings.gg_key ?? "");
  const [region, setRegion] = useState(settings.gg_region || "br");
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const runTest = async () => {
    if (!key.trim()) return setTest({ ok: false, text: t("dream_test_no_key") });
    setTesting(true);
    setTest(null);
    try {
      const r = await dreamTest(key.trim(), region);
      setTest(r.ok ? { ok: true, text: t("dream_test_ok") } : { ok: false, text: errText(r.error ?? "network") });
    } catch {
      setTest({ ok: false, text: errText("network") });
    } finally {
      setTesting(false);
    }
  };
  const save = async () => {
    await saveSetting("gg_key", key.trim());
    await saveSetting("gg_region", region);
    void refreshDream(true);
    closeModal?.();
  };
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("dream_settings")}</div>
        <div className="ms-res">{t("dream_key_help")}</div>
        <GButton onClick={() => openWeb(GG_API_PAGE)}>{t("dream_get_key")}</GButton>
        <TextField value={key} placeholder={t("dream_key")} bIsPassword onChange={(e: { target: { value: string } }) => setKey(e.target.value)} />
        <InlineDropdown
          label={t("dream_region")}
          options={REGIONS.map((r) => ({ data: r, label: r.toUpperCase() }))}
          selected={region}
          onChange={setRegion}
        />
        <GButton disabled={testing} onClick={() => void runTest()}>
          {testing ? t("dream_testing") : t("dream_test")}
        </GButton>
        {test ? <div className={test.ok ? "ms-dtest ok" : "ms-dtest warn"}>{test.ok ? "✓ " : "⚠ "}{test.text}</div> : null}
        <GButton tone="primary" onClick={() => void save()}>
          {t("save")}
        </GButton>
        <GButton onClick={() => closeModal?.()}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
