import { DialogButton, DropdownItem, Focusable, ModalRoot, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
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
import { FaDownload } from "react-icons/fa";
import { changeLive, changePlatform, removeGame, useGames } from "./store";
import { CSS, CSS_FOCUS, CSS_GLASS, CSS_WIN } from "./styles";
import { BTN, BTN_ON, STATUS_COLORS, statusBtn } from "./theme";
import { PLATFORMS, platformColor } from "./types";
import type { Platform, Status } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";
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
  const src =
    game.appid === null || imgStep > 1
      ? null
      : `${CDN}/${game.appid}/${imgStep === 0 ? "library_600x900" : "header"}.jpg`;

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
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS + CSS_WIN + CSS_GLASS + CSS_FOCUS}</style>
      <div
        ref={root}
        className="ms-win"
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
          <div className="ms-glass-scope">
            <DropdownItem
              label={t("win_platform")}
              rgOptions={options}
              selectedOption={game.platform}
              onChange={(o: { data: unknown }) => void changePlatform(game.id, o.data as Platform)}
            />
          </div>
          <Focusable className="ms-win-row" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={
                complete
                  ? { ...statusBtn("#22c55e", true, "#fff"), flex: 4 }
                  : { ...BTN, flex: 4, opacity: 0.8 }
              }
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
              className="ms-own"
              style={{ ...BTN, flex: "none", width: 64, padding: "8px 0" }}
              aria-label={t("download")}
              onClick={() => showModal(<VideoModal game={game} review={review} />)}
            >
              <FaDownload />
            </DialogButton>
          </Focusable>
          <Focusable className="ms-win-row" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={{ ...(game.is_live ? BTN_ON : BTN), flex: 1 }}
              onClick={() => void changeLive(game.id, !game.is_live)}
            >
              {game.is_live ? "■ " : "□ "}♾️ {t("live_tag")}
            </DialogButton>
            <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => showModal(<ReviewModal game={game} initial={review} onSaved={setReview} onPosted={() => closeModal?.()} />)}>
              {t("review_title")}
            </DialogButton>
            <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => showModal(<HltbModal game={game} />)}>
              {t("hltb_fix")}
            </DialogButton>
            {game.appid === null ? (
              <DialogButton
                className="ms-own"
                style={{ ...BTN, flex: 1 }}
                onClick={() => {
                  void removeGame(game.id);
                  closeModal?.();
                }}
              >
                {t("remove")}
              </DialogButton>
            ) : null}
            <DialogButton className="ms-own" style={{ ...BTN, flex: 1 }} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
      </div>
    </ModalRoot>
  );
}
