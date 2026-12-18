import { DialogButton, Focusable, ModalRoot, Navigation, TextField, showModal } from "@decky/ui";
import { useMemo, useState } from "react";
import { FaBell, FaCog, FaCopy, FaDownload, FaFilter, FaHeart, FaMinus, FaPlus, FaSortAmountDown, FaSyncAlt, FaTrashAlt } from "react-icons/fa";
import { dreamSearch, dreamTest } from "./api";
import DreamCover from "./DreamCover";
import InlineDropdown from "./dropdown";
import { DREAM_FILTERS, DREAM_SORTS, applyDreamFilter, atLow, bestCut, filledMonths, discordLink, formatMoney, lowOf, monthlySeries, onSale, shareUrl, sortDream, topDeals } from "./dreamLogic";
import type { ChartRange, DreamFilter, DreamItem, DreamSort } from "./dreamLogic";
import { addDream, dreamItem, importWishlist, refreshDream, removeDream, setDreamTarget, useDream, useDreamHistory } from "./dreamStore";
import { localeTag, t, useLang } from "./i18n";
import PriceChart from "./PriceChart";
import { copyText } from "./post";
import type { FooterKeys } from "./shelfKeys";
import { saveSetting, useSettings } from "./store";
import { GButton, Skin } from "./ui";

const REGIONS = ["br", "us", "eu", "gb", "de", "fr", "es", "it", "pl", "ca", "au"];
const ITAD_HOME = "https://isthereanydeal.com/";
const ITAD_API_PAGE = "https://isthereanydeal.com/apps/my/";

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

/** Preço do card: nome da loja em destaque, preço em verde e o preço normal riscado quando há desconto. */
function PriceLines({ it }: { it: DreamItem }) {
  const cut = bestCut(it);
  return (
    <div className="ms-dprice">
      <span className="ms-dshop">{it.retail_shop || (it.retail !== null ? "Steam" : "—")}</span>
      <div className="ms-dprow">
        {cut > 0 && it.regular ? <s>{money(it.regular, it.currency)}</s> : <span />}
        <b>{money(it.retail, it.currency)}</b>
      </div>
    </div>
  );
}

/** Aba "Meu Sonho": grade de capas com preços e o painel lateral (resumo, filtros e ações). */
interface DreamPageProps {
  sort: DreamSort;
  onSort: (s: DreamSort) => void;
  filter: DreamFilter;
  onFilter: (f: DreamFilter) => void;
  /** X (ordem) e Y (filtro) com o foco dentro da aba. */
  footer?: FooterKeys;
}

export default function DreamPage({ sort, onSort, filter, onFilter, footer }: DreamPageProps) {
  useLang();
  const d = useDream();
  const list = useMemo(() => sortDream(applyDreamFilter(d.items, filter), sort), [d.items, filter, sort]);
  const [focusId, setFocusId] = useState<number | null>(null);
  const feat = list.find((x) => x.appid === focusId) ?? topDeals(list, 1)[0] ?? list[0] ?? null;
  const counts: Record<DreamFilter, number> = {
    all: d.items.length,
    sale: d.items.filter(onSale).length,
    low: d.items.filter(atLow).length,
  };
  const promoN = d.items.filter((x) => x.promo).length;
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
          <Focusable className="ms-grid ms-dmgrid" {...({ "flow-children": "grid" } as any)}>
            {list.map((it) => (
              <div className="ms-cell" key={it.appid}>
                <Focusable
                  className="ms-card ms-dmcard"
                  onActivate={() => showModal(<DreamDetail appid={it.appid} />)}
                  onGamepadFocus={() => setFocusId(it.appid)}
                  onOKActionDescription={t("dream_prices")}
                >
                  <div className="ms-cover">
                    <DreamCover it={it} />
                  </div>
                  {bestCut(it) > 0 || it.promo ? (
                    <span className="ms-dcutrib">
                      {it.promo ? "🔔 " : ""}
                      {bestCut(it) > 0 ? `-${bestCut(it)}%` : ""}
                    </span>
                  ) : null}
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
          <FaHeart /> <b>{t("tab_dream")}</b>
        </div>
        <div className="ms-dsum">
          <div className="ms-dsum-t">{t("dream_featured")}</div>
          {feat ? (
            <>
              <div className="ms-dfeat-name">{feat.name}</div>
              <div className="ms-dfeat-price">{money(feat.retail, feat.currency)}</div>
              <div className="ms-dfeat-row">
                {feat.retail !== null ? <span className="ms-dfeat-shop">{feat.retail_shop || "Steam"}</span> : null}
                {bestCut(feat) > 0 ? <span className="ms-dfeat-cut">-{bestCut(feat)}%</span> : null}
              </div>
            </>
          ) : (
            <div className="ms-dmuted">—</div>
          )}
        </div>
        {promoN > 0 ? <div className="ms-dpromo">🔔 {t("dream_promo_count", { n: promoN })}</div> : null}
        <div className="ms-side-rule" />
        <div className="ms-tools">
          <InlineDropdown
            options={DREAM_SORTS.map((o) => ({ data: o, label: t(`dream_s_${o}`) }))}
            selected={sort}
            onChange={onSort}
            icon={<FaSortAmountDown />}
            footer={footer}
          />
          <InlineDropdown
            options={DREAM_FILTERS.map((f) => ({ data: f, label: `${t(`dream_f_${f}`)} (${counts[f]})` }))}
            selected={filter}
            onChange={onFilter}
            icon={<FaFilter />}
            footer={footer}
          />
        </div>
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
        <GButton icon={<FaBell />} onClick={() => showModal(<DreamAlertsModal />)}>
          {t("dream_alerts")}
        </GButton>
        <GButton icon={<FaCog />} onClick={() => showModal(<DreamSettingsModal />)}>
          {t("dream_settings")}
        </GButton>
        <DialogButton className="ms-own ms-dattr" onClick={() => openWeb(ITAD_HOME)}>
          {t("dream_attrib_itad")}
        </DialogButton>
      </aside>
    </div>
  );
}

/** Janela de preços: melhor preço de hoje, menores e gráfico de 6 meses / 1 ano; preço-alvo do alerta. */
export function DreamDetail({ appid, closeModal }: { appid: number; closeModal?: () => void }) {
  useLang();
  useDream();
  const it = dreamItem(appid);
  const { points, failed } = useDreamHistory(appid);
  const [armed, setArmed] = useState(false);
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  /** Copia "[Jogo por R$ 134,50 (-33%) na Eneba](link)", pronto para colar no Discord. */
  const copyLink = async (g: DreamItem) => {
    const cut = bestCut(g);
    const label = t("dream_share_text", { name: g.name, price: money(g.retail, g.currency), cut: cut > 0 ? ` (-${cut}%)` : "", shop: g.retail_shop || "Steam" });
    const ok = await copyText(discordLink(label, shareUrl(g)));
    setCopied(ok ? "ok" : "fail");
    setTimeout(() => setCopied(null), 2500);
  };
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
        <TargetRow it={it} />
        <Focusable className="ms-row" {...({ "flow-children": "horizontal" } as any)}>
          {it.url ? (
            <GButton
              onClick={() => {
                closeModal?.(); // a janela não fica por cima do navegador
                openWeb(it.url as string);
              }}
            >
              {t("dream_open_itad")}
            </GButton>
          ) : null}
          <GButton
            onClick={() => {
              closeModal?.();
              openWeb(`https://store.steampowered.com/app/${it.appid}/`);
            }}
          >
            {t("dream_open_steam")}
          </GButton>
          <GButton icon={<FaCopy />} onClick={() => void copyLink(it)}>
            {copied === "ok" ? t("dream_copied") : copied === "fail" ? t("dream_copy_fail") : t("dream_copy_discord")}
          </GButton>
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

/** Alternador 6 meses / 1 ano do gráfico. */
function RangeToggle({ range, onChange }: { range: ChartRange; onChange: (r: ChartRange) => void }) {
  return (
    <Focusable className="ms-drange" {...({ "flow-children": "horizontal" } as any)}>
      {([6, 12] as ChartRange[]).map((r) => (
        <DialogButton key={r} className={range === r ? "ms-own ms-dchip ms-on" : "ms-own ms-dchip"} onClick={() => onChange(r)}>
          {t(`dream_r${r}`)}
        </DialogButton>
      ))}
    </Focusable>
  );
}

/** Bloco de preços + gráfico, usado na janela do jogo e no widget do Painel. */
export function DreamPriceBlock({ it, points, failed, compact = false }: { it: DreamItem; points: { day: string; price: number | null }[]; failed: boolean; compact?: boolean }) {
  const [range, setRange] = useState<ChartRange>(6);
  const hasKey = useDream().has_key;
  const series = monthlySeries(points, new Date(), it.retail, 12);
  const shown = series.slice(-range);
  const lowRange = lowOf(shown);
  const months = filledMonths(shown);
  const cut = bestCut(it);
  const low1y = it.low_1y ?? it.low12 ?? null;
  return (
    <div className={compact ? "ms-dblock compact" : "ms-dblock"}>
      <div className="ms-dblock-head">
        <div className="ms-dblock-cover">
          <DreamCover it={it} wide />
        </div>
        <div className="ms-dblock-info">
          <b>{it.name}</b>
          <div className="ms-dpills">
            <span className="ms-dpill key">{it.retail_shop || "Steam"}: {money(it.retail, it.currency)}</span>
            {cut > 0 ? <span className="ms-dpill cut">-{cut}%</span> : null}
          </div>
          <div className="ms-dpills">
            <span className="ms-dpill low">{t(range === 12 ? "dream_low1y" : "dream_low6")}: {money(range === 12 ? low1y ?? lowRange : lowRange, it.currency)}</span>
          </div>
          {!compact && it.low_retail !== null ? (
            <span className="ms-dmuted">{t("dream_low_all")}: {money(it.low_retail, it.currency)}</span>
          ) : null}
        </div>
      </div>
      <div className="ms-dchart">
        <div className="ms-dchart-h">
          <div className="ms-dchart-t">{t("dream_history_title")}</div>
          <RangeToggle range={range} onChange={setRange} />
        </div>
        <PriceChart series={series} currency={it.currency} compact={compact} range={range} />
        {failed ? <div className="ms-dmuted">{t("dream_cache_note")}</div> : !hasKey && months < range ? <div className="ms-dmuted">{t("dream_building", { n: months, m: range })}</div> : null}
      </div>
    </div>
  );
}

/** Preço-alvo do jogo: o aviso chega quando o preço chegar nele ou abaixo. */
function TargetRow({ it }: { it: DreamItem }) {
  const [v, setV] = useState(it.target ? String(it.target).replace(".", ",") : "");
  const [saved, setSaved] = useState(false);
  const save = async () => {
    const n = Number(v.replace(",", "."));
    await setDreamTarget(it.appid, Number.isFinite(n) && n > 0 ? n : null);
    setSaved(true);
  };
  return (
    <Focusable className="ms-row ms-dtarget" {...({ "flow-children": "horizontal" } as any)}>
      <div className="ms-dtarget-f">
        <TextField value={v} placeholder={`${t("dream_target")}: ${t("dream_target_ph")}`} onChange={(e: { target: { value: string } }) => { setV(e.target.value); setSaved(false); }} />
      </div>
      <GButton icon={<FaBell />} onClick={() => void save()}>
        {saved ? t("dream_target_saved") : t("dream_target_save")}
      </GButton>
    </Focusable>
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

/** Chave do IsThereAnyDeal (gratuita, uso pessoal) e região dos preços. */
function DreamSettingsModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const settings = useSettings();
  const [itad, setItad] = useState(settings.itad_key ?? "");
  const [region, setRegion] = useState(settings.gg_region || "br");
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const runTest = async () => {
    if (!itad.trim()) return setTest({ ok: false, text: t("dream_test_no_key") });
    setTesting(true);
    setTest(null);
    try {
      const r = await dreamTest(itad.trim(), region);
      setTest(r.ok ? { ok: true, text: t("dream_test_ok") } : { ok: false, text: errText(r.error ?? "network") });
    } catch {
      setTest({ ok: false, text: errText("network") });
    } finally {
      setTesting(false);
    }
  };
  const save = async () => {
    await saveSetting("itad_key", itad.trim());
    await saveSetting("gg_region", region);
    void refreshDream(true);
    closeModal?.();
  };
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <Skin>
        <div className="ms-modal-label">{t("dream_settings")}</div>
        <div className="ms-res">{t("dream_itad_help")}</div>
        <GButton onClick={() => openWeb(ITAD_API_PAGE)}>{t("dream_get_itad")}</GButton>
        <TextField value={itad} placeholder={t("dream_itad_key")} bIsPassword onChange={(e: { target: { value: string } }) => setItad(e.target.value)} />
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

/** Regras dos alertas de promoção, configuráveis pelo usuário (botão próprio na aba Meu Sonho). */
function DreamAlertsModal({ closeModal }: { closeModal?: () => void }) {
  useLang();
  const settings = useSettings();
  const on = settings.alert_on !== "0";
  const low1y = settings.alert_low1y !== "0";
  const cutRaw = Number(settings.alert_min_cut);
  const cut = Number.isFinite(cutRaw) && cutRaw >= 5 ? Math.min(90, cutRaw) : 30;
  const setCut = (v: number) => void saveSetting("alert_min_cut", String(Math.min(90, Math.max(5, v))));
  const close = () => {
    void refreshDream(false); // reavalia as regras (selos da aba) sem buscar preços de novo
    closeModal?.();
  };
  return (
    <ModalRoot closeModal={close} onCancel={close}>
      <Skin>
        <div className="ms-modal-label">{t("dream_alerts_title")}</div>
        <div className="ms-res">{t("dream_alerts_help")}</div>
        <GButton tone={on ? "primary" : undefined} icon={<FaBell />} onClick={() => void saveSetting("alert_on", on ? "0" : "1")}>
          {t("dream_alerts_master")}: {on ? t("dream_al_on") : t("dream_al_off")}
        </GButton>
        {on ? (
          <>
            <div className="ms-modal-label">{t("dream_al_cut")}</div>
            <div style={{ fontSize: 12, opacity: 0.7, margin: "0 0 6px", lineHeight: 1.35 }}>{t("dream_al_cut_d")}</div>
            <Focusable className="ms-stepper ms-compact" {...({ "flow-children": "horizontal" } as any)}>
              <GButton label="-" onClick={() => setCut(cut - 5)} disabled={cut <= 5}>
                <FaMinus />
              </GButton>
              <div className="ms-stepper-val">
                {cut}
                <small>%</small>
              </div>
              <GButton label="+" onClick={() => setCut(cut + 5)} disabled={cut >= 90}>
                <FaPlus />
              </GButton>
            </Focusable>
            <div style={{ fontSize: 12, opacity: 0.7, margin: "10px 0 6px", lineHeight: 1.35 }}>{t("dream_al_low_d")}</div>
            <GButton tone={low1y ? "primary" : undefined} onClick={() => void saveSetting("alert_low1y", low1y ? "0" : "1")}>
              {t("dream_al_low")}: {low1y ? t("dream_al_on") : t("dream_al_off")}
            </GButton>
            <div className="ms-res">{t("dream_al_target_hint")}</div>
          </>
        ) : null}
        <GButton
          onClick={() => {
            void saveSetting("alert_on", "1");
            void saveSetting("alert_min_cut", "30");
            void saveSetting("alert_low1y", "1");
          }}
        >
          {t("dream_al_defaults")}
        </GButton>
        <GButton onClick={close}>{t("win_close")}</GButton>
      </Skin>
    </ModalRoot>
  );
}
