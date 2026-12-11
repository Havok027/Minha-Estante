import { DialogButton, Focusable, Navigation, showModal } from "@decky/ui";
import InlineDropdown from "./dropdown";
import { useEffect, useRef, useState } from "react";
import { getReview } from "./api";
import HltbModal from "./HltbModal";
import { postReview } from "./post";
import ReviewModal from "./ReviewModal";
import { EMPTY_REVIEW, SECTIONS, countFilled, fromStored, isComplete } from "./review";
import type { Review } from "./review";
import VideoModal from "./VideoModal";
import { localeTag, t, useLang } from "./i18n";
import { formatHours, isAchPlatinum } from "./logic";
import StatusButtons from "./StatusButtons";
import { LIVE_COLOR } from "./theme";
import { FaDownload, FaLock } from "react-icons/fa";
import { toaster } from "@decky/api";
import { openCover } from "./GameMenu";
import { useCover } from "./cover";
import VideosModal from "./VideosModal";
import { DreamDetail } from "./DreamPage";
import { dreamItem, useDream } from "./dreamStore";
import { changePlatform, removeGame, takeOffShelf, useGames } from "./store";
import { CSS_ALL } from "./styles";
import { BTN, STATUS_COLORS, statusBtn } from "./theme";
import { PLATFORMS, platformColor } from "./types";
import type { Game, Platform, Status } from "./types";

const ALL: Status[] = ["playing", "finished", "platinum", "queue", "live", "dropped"];
const DONE: Status[] = ["finished", "platinum"];
const INTRO_MS = 2450;

interface Props {
  id: number;
  from?: { x: number; y: number };
  closeModal?: () => void;
}

function Poster({ game }: { game: Game }) {
  const { src, onError } = useCover(game);
  return src ? <img src={src} alt="" decoding="async" onError={onError} /> : <span className="ms-ph">{game.name}</span>;
}

/** Janela do jogo. Abre com a animação: o card sai da prateleira, a capa abre e o disco gira antes da página. */
export default function GameWindow({ id, from, closeModal: closeProp }: Props) {
  const closeModal = closeProp ?? (() => Navigation.NavigateBack());
  useLang();
  const game = useGames().find((g) => g.id === id);
  const root = useRef<HTMLDivElement>(null);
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
  const tint = game.is_live ? LIVE_COLOR : game.status ? STATUS_COLORS[game.status] : color;
  const dx = from ? from.x - window.innerWidth / 2 : 0;
  const dy = from ? from.y - window.innerHeight / 2 : 0;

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
        <Poster game={game} />
      </div>
    </>
  );

  return (
    <div className="ms-gamepage ms-glass-scope" style={{ marginTop: "40px", height: "calc(100% - 40px)" }}>
      <style>{CSS_ALL}</style>
      <div
        ref={root}
        className={game.is_live ? "ms-win ms-gp live ms-glass-scope" : "ms-win ms-gp ms-glass-scope"}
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

        <div className="ms-col">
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
            <div>
              {game.status ? <span className="ms-chip">{t(`st_${game.status}`)}</span> : null}
              {game.is_live && isAchPlatinum(game) ? <span className="ms-chip plat">🏆 {t("plat_tag")}</span> : null}
            </div>
          </div>
        </div>
        <div className="ms-win-panel">
          <span className="ms-gp-t">{t("game_state")}</span>
          <div className="ms-states">
            <StatusButtons game={game} list={ALL} wrap autoFocus />
          </div>
          <InlineDropdown
            label={t("win_platform")}
            options={options.map((o) => ({ data: o.data as Platform, label: o.label }))}
            selected={game.platform}
            onChange={(p) => void changePlatform(game.id, p)}
          />
          <DreamButton appid={game.appid} />
        </div>
        <Focusable className="ms-col" {...({ "flow-children": "vertical" } as any)}>
          <Focusable className="ms-win-row post" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={complete ? statusBtn("#22c55e", true, "#fff") : { ...BTN, opacity: 0.85 }}
              onClick={() =>
                complete
                  ? void postReview(game, review)
                  : showModal(<ReviewModal game={game} initial={review} onSaved={setReview} />)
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
            <DialogButton
              className="ms-own"
              style={BTN}
              onClick={() => showModal(<ReviewModal game={game} initial={review} onSaved={setReview} />)}
            >
              {t("review_title")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<HltbModal game={game} />)}>
              {t("hltb_fix")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => openCover(game.id)}>
              {t("cover_btn")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<VideosModal game={game} />)}>
              {t("manage_videos_btn")}
            </DialogButton>
            {game.appid !== null && game.status !== null ? (
              <DialogButton
                className="ms-own"
                style={BTN}
                onClick={() => {
                  void takeOffShelf(game.id);
                  closeModal?.();
                }}
              >
                {t("off_shelf")}
              </DialogButton>
            ) : null}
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
  );
}

/** Jogo também no Meu Sonho: abre os preços e o gráfico de 6 meses (Loja Oficial x Keyshop). */
function DreamButton({ appid }: { appid: number | null }) {
  useDream();
  const it = dreamItem(appid);
  if (!it) return null;
  return (
    <DialogButton className="ms-own" style={BTN} onClick={() => showModal(<DreamDetail appid={it.appid} />)}>
      {t("dream_prices")} · {t("tab_dream")}
    </DialogButton>
  );
}
