import { DialogButton, Focusable } from "@decky/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { coverUrls } from "./cover";
import { t, useLang } from "./i18n";
import { useGames } from "./store";
import { BTN, BTN_ON } from "./theme";
import type { Game } from "./types";

interface Props {
  onOpen: (g: Game) => void;
}

const ITEM_W = 64;
const GAP = 8;
const COUNT = 30; // capas na fita
const WIN_AT = 25; // posição do sorteado na fita
const SPIN_MS = 4200;

function Cover({ g, win }: { g: Game; win?: boolean }) {
  const urls = coverUrls(g);
  const [i, setI] = useState(0);
  return (
    <div className={`ms-next-it${win ? " win" : ""}`}>
      {urls[i] ? <img src={urls[i]} onError={() => setI(i + 1)} alt="" /> : <span>{g.name}</span>}
    </div>
  );
}

/** "Meu próximo jogo": passa as capas do Quero zerar e sorteia uma. */
export default function NextGame({ onOpen }: Props) {
  useLang();
  const games = useGames();
  const queue = useMemo(() => games.filter((g) => g.status === "queue"), [games]);
  const [strip, setStrip] = useState<Game[]>([]);
  const [phase, setPhase] = useState<"idle" | "prep" | "spin" | "done">("idle");
  const [run, setRun] = useState(0);
  const [shift, setShift] = useState(0);
  const view = useRef<HTMLDivElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winner = phase === "done" ? strip[WIN_AT] : undefined;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const spin = () => {
    if (!queue.length || phase === "spin" || phase === "prep") return;
    const pick = queue[Math.floor(Math.random() * queue.length)];
    const list: Game[] = [];
    for (let i = 0; i < COUNT; i++) {
      list.push(i === WIN_AT ? pick : queue[Math.floor(Math.random() * queue.length)]);
    }
    const w = view.current?.clientWidth ?? 280;
    const center = WIN_AT * (ITEM_W + GAP) + ITEM_W / 2;
    // pequeno desvio dentro da capa sorteada, para parecer natural
    const jitter = Math.floor((Math.random() - 0.5) * (ITEM_W - 16));
    // 1) volta a fita ao início sem transição; 2) só depois dispara a rolagem (senão a 2ª vez não anima)
    setStrip(list);
    setRun((r) => r + 1);
    setShift(0);
    setPhase("prep");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setPhase("spin");
        setShift(w / 2 - center + jitter);
      })
    );
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase("done"), SPIN_MS + 400);
  };

  const spinning = phase === "spin" || phase === "prep";
  const label = spinning ? t("next_drawing") : phase === "done" ? t("next_again") : t("next_draw");
  const idleList = queue.slice(0, 12);
  const show = phase === "idle" ? idleList : strip;

  return (
    <div className="ms-panel ms-next">
      <div className="ms-next-head">
        <span className="ms-ico">🎲</span>
        <div>
          <b>{t("next_title")}</b>
          <small>{queue.length ? t("next_sub", { n: queue.length }) : t("next_empty")}</small>
        </div>
      </div>
      {queue.length ? (
        <>
          <div className="ms-next-view" ref={view}>
            <div
              className="ms-next-strip"
              style={{
                transform: `translateX(${phase === "idle" ? 8 : shift}px)`,
                transition: phase === "spin" ? `transform ${SPIN_MS}ms cubic-bezier(.08,.6,.12,1)` : "none",
              }}
            >
              {show.map((g, i) => (
                <Cover key={`${phase === "idle" ? "i" : run}-${i}-${g.id}`} g={g} win={phase === "done" && i === WIN_AT} />
              ))}
            </div>
            {phase !== "idle" ? <div className="ms-next-mark" /> : null}
          </div>
          {winner ? <div className="ms-next-name">{winner.name}</div> : null}
          <Focusable className={`ms-next-btns${winner ? "" : " one"}`} {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own ms-glow"
              disabled={spinning}
              style={{ ...BTN, opacity: spinning ? 0.5 : 1 }}
              onClick={spin}
            >
              {label}
            </DialogButton>
            {winner ? (
              <DialogButton className="ms-own ms-glow ms-on" style={BTN_ON} onClick={() => onOpen(winner)}>
                {t("next_open")}
              </DialogButton>
            ) : null}
          </Focusable>
        </>
      ) : null}
    </div>
  );
}
