import { DialogButton, Focusable, ModalRoot, showModal } from "@decky/ui";
import InlineDropdown from "./dropdown";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getReview } from "./api";
import HltbModal from "./HltbModal";
import { postReview } from "./post";
import ReviewModal from "./ReviewModal";
import { EMPTY_REVIEW, SECTIONS, countFilled, fromStored, isComplete } from "./review";
import type { Review } from "./review";
import VideoModal from "./VideoModal";
import { localeTag, t, useLang } from "./i18n";
import { formatHours } from "./logic";
import StatusButtons from "./StatusButtons";
import { FaDownload, FaLock } from "react-icons/fa";
import { toaster } from "@decky/api";
import CoverModal from "./CoverModal";
import { coverUrls } from "./cover";
import { changeLive, changePlatform, removeGame, useGames } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON, STATUS_COLORS, statusBtn } from "./theme";
import { PLATFORMS, platformColor } from "./types";
import type { Platform, Status } from "./types";

const ALL: Status[] = ["playing", "finished", "platinum", "queue", "dropped"];
const DONE: Status[] = ["finished", "platinum"];
const INTRO_MS = 2450;

interface Props {
  id: number;
  from?: { x: number; y: number };
  closeModal?: () => void;
}

/** Janela do jogo. Abre com a animação: o card sai da prateleira, a capa abre e o disco gira antes da página. */
export default function GameWindow({ id, from, closeModal }: Props) {
  useLang();
  const game = useGames().find((g) => g.id === id);
  const root = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // Desenha a janela fora do box do modal (que limita tamanho/posição), mas DENTRO da árvore do modal do Steam:
    // fora dela o cliente bloqueia toque e controle. Sobe até o ancestral que cobre a tela inteira.
    const el0 = anchor.current;
    const doc = el0?.ownerDocument ?? document;
    const win = doc.defaultView ?? window;
    let best: HTMLElement | null = null;
    let top: HTMLElement | null = null;
    for (let el = el0?.parentElement ?? null; el && el !== doc.body && el !== doc.documentElement; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width >= win.innerWidth - 4 && r.height >= win.innerHeight - 4) best = el;
      const pos = win.getComputedStyle(el).position;
      if (pos === "fixed" || pos === "absolute") top = el;
    }
    setHost(best ?? top ?? el0?.parentElement ?? doc.body);
  }, []);
  const [imgStep, setImgStep] = useState(0);
  const [intro, setIntro] = useState(true);
  const [review, setReview] = useState<Review>(EMPTY_REVIEW);

  useEffect(() => {
    let alive = true;
    getReview(id)
      .then((r) => alive && setReview(fromStored(r)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => setImgStep(0), [game?.cover_url]);

  useEffect(() => {
    if (!game) closeModal?.();
  }, [game, closeModal]);

  useEffect(() => {
    const off = setTimeout(() => setIntro(false), INTRO_MS);
    // a página sempre abre no início (o foco não pode empurrar a rolagem para baixo)
    const top = () => {
      let el: HTMLElement | null = root.current;
      while (el) {
        if (el.scrollTop) el.scrollTop = 0;
        el = el.parentElement;
      }
    };
    const timers = [50, 300, 900, INTRO_MS + 50].map((ms) => setTimeout(top, ms));
    top();
    return () => {
      clearTimeout(off);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!game) return null;

  const color = platformColor(game.platform);
  const tint = game.status ? STATUS_COLORS[game.status] : color;
  const dx = from ? from.x - window.innerWidth / 2 : 0;
  const dy = from ? from.y - window.innerHeight / 2 : 0;
  const src = coverUrls(game)[imgStep] ?? null;

  const stamp = game.finished_at || game.last_played || game.added_at;
  const year = stamp ? new Date(stamp * 1000).getFullYear() : new Date().getFullYear();
  const when = game.finished_at
    ? new Date(game.finished_at * 1000).toLocaleDateString(localeTag(), {
        day: "2-digit", month: "short", year: "numeric",
      })
    : null;
  const main = game.hltb_main_min ?? 0;
  const full = game.hltb_full_min ?? 0;
  const loading = game.appid !== null && game.hltb_source === null && main === 0;
  const achTotal = game.ach_total ?? 0;
  const achUnlocked = game.ach_unlocked ?? 0;
  const achPct = achTotal > 0 ? achUnlocked / achTotal : 0;
  const complete = isComplete(review.answers);
  const options = PLATFORMS.map((p) => ({ data: p.id, label: t(`plat_${p.id}`) }));

  const cover = (
    <>
      <div className="ms-rib" style={{ background: color }}>
        {t(`rib_${game.platform}`)}
      </div>
      <div className="ms-cover" style={{ background: `linear-gradient(160deg, ${color}, #14181f)` }}>
        {src ? <img src={src} alt="" decoding="async" onError={() => setImgStep((n) => n + 1)} /> : null}
        {!src ? <span className="ms-ph">{game.name}</span> : null}
      </div>
    </>
  );

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal} {...({ bAllowFullSize: true, modalClassName: "ms-fullmodal" } as any)}>
      <span ref={anchor} />
      {host
        ? createPortal(
            <div className="ms-overlay ms-glass-scope">
      <style>{CSS_ALL}</style>
      <div
        ref={root}
        className="ms-win ms-glass-scope"
        style={{ ["--tint" as any]: tint, ["--tint-a" as any]: `${tint}88`, ["--dx" as any]: `${dx}px`, ["--dy" as any]: `${dy}px` }}
      >
        {intro ? (
          <div className="ms-intro" onClick={() => setIntro(false)}>
            <div className="ms-stage">
              <div className="ms-shelfline" />
              <div className="ms-case">
                <span className="ms-bigdisc">
                  <i />
                </span>
                <span className="ms-case-t">
                  {game.name} · {year}
                </span>
              </div>
              <div className="ms-front">{cover}</div>
            </div>
          </div>
        ) : null}

        <div className="ms-win-head">
          <div className="ms-win-cover">{cover}</div>
          <div className="ms-win-info">
            <span className="ms-win-plat">{t(`rib_${game.platform}`)}</span>
            <span className="ms-win-name">{game.name}</span>
            <span className="ms-win-sub">
              {game.status
                ? when && DONE.includes(game.status)
                  ? t("status_on", { status: t(`st_${game.status}`), date: when })
                  : t(`st_${game.status}`)
                : t("not_on_shelf")}
            </span>
            <span className="ms-win-line">
              {t("steam_time")}: {formatHours(game.playtime_min)}
            </span>
            {main > 0 ? (
              <span className="ms-win-line">
                {t("hltb_main")}: {formatHours(main)}
                {full > 0 ? ` · ${t("hltb_full")}: ${formatHours(full)}` : ""}
              </span>
            ) : (
              <span className="ms-win-line">
                {loading ? <i className="ms-disc" /> : null}
                {loading ? t("hltb_wait") : t("hltb_none")}
              </span>
            )}
            {achTotal > 0 ? (
              <>
                <span className="ms-win-line">
                  {t("ach_label")}: {achUnlocked}/{achTotal} ({Math.round(achPct * 100)}%)
                </span>
                <div className="ms-bar">
                  <i style={{ transform: `scaleX(${achPct})`, background: "#dfe6ee" }} />
                </div>
              </>
            ) : null}
          </div>
        </div>
        <div className="ms-win-panel">
          <StatusButtons game={game} list={ALL} wrap autoFocus />
          <InlineDropdown
            label={t("win_platform")}
            options={options.map((o) => ({ data: o.data as Platform, label: o.label }))}
            selected={game.platform}
            onChange={(p) => void changePlatform(game.id, p)}
          />
          <Focusable className="ms-win-row post" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={complete ? statusBtn("#22c55e", true, "#fff") : { ...BTN, opacity: 0.85 }}
              onClick={() =>
                complete
                  ? void postReview(game, review).then(() => closeModal?.())
                  : showModal(<ReviewModal game={game} initial={review} onSaved={setReview} onPosted={() => closeModal?.()} />)
              }
            >
              {t("post")}
              {complete ? "" : ` (${countFilled(review.answers)}/${SECTIONS.length})`}
            </DialogButton>
            <DialogButton
              className={complete ? "ms-own" : "ms-own ms-locked"}
              style={complete ? statusBtn("#22c55e", true, "#fff") : BTN}
              aria-label={t("download")}
              {...({ "aria-disabled": !complete } as any)}
              onClick={() =>
                complete
                  ? showModal(<VideoModal game={game} review={review} />)
                  : toaster.toast({
                      title: t("video_locked_title"),
                      body: t("video_locked", { n: countFilled(review.answers), total: SECTIONS.length }),
                    })
              }
            >
              {complete ? <FaDownload /> : <FaLock />}
            </DialogButton>
          </Focusable>
          <div className={complete ? "ms-win-hint ready" : "ms-win-hint"}>
            {complete
              ? `✓ ${t("video_ready")}`
              : t("video_locked", { n: countFilled(review.answers), total: SECTIONS.length })}
          </div>
          <Focusable className="ms-win-row actions" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={game.is_live ? BTN_ON : BTN}
              onClick={() => void changeLive(game.id, !game.is_live)}
            >
              <span className="ms-ico-live">♾️</span>
              <span>{t("live_tag")}</span>
            </DialogButton>
            <DialogButton
              className="ms-own"
              style={BTN}
              onClick={() => showModal(<ReviewModal game={game} initial={review} onSaved={setReview} onPosted={() => closeModal?.()} />)}
            >
              {t("review_title")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<HltbModal game={game} />)}>
              {t("hltb_fix")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<CoverModal gameId={game.id} />)}>
              {t("cover_btn")}
            </DialogButton>
            {game.appid === null ? (
              <DialogButton
                className="ms-own"
                style={BTN}
                onClick={() => {
                  void removeGame(game.id);
                  closeModal?.();
                }}
              >
                {t("remove")}
              </DialogButton>
            ) : null}
            <DialogButton className="ms-own" style={BTN} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
      </div>
            </div>,
            host
          )
        : null}
    </ModalRoot>
  );
}
