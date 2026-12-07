import { DialogButton, Focusable, ModalRoot, TextField } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { saveReview } from "./api";
import { t, useLang } from "./i18n";
import { postReview } from "./post";
import { SECTIONS, countFilled, filled, isComplete, toStored, toggle } from "./review";
import type { Answers, Review } from "./review";
import { CSS_ALL } from "./styles";
import { BTN, BTN_ON, statusBtn } from "./theme";
import type { Game } from "./types";
import { toaster } from "@decky/api";

interface Props {
  game: Game;
  initial: Review;
  onSaved: (r: Review) => void;
  /** Chamado depois de postar, para fechar também a janela do jogo. */
  onPosted?: () => void;
  closeModal?: () => void;
}

/** Formulário da avaliação: caixas de marcação fáceis de tocar; salva sozinho a cada marcação. */
export default function ReviewModal({ game, initial, onSaved, onPosted, closeModal }: Props) {
  useLang();
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [note, setNote] = useState(initial.note);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const complete = isComplete(answers);

  const pending = useRef<Review | null>(null);

  // ao sair da janela (B, Fechar ou qualquer outro motivo) grava o que ainda não foi salvo
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pending.current) void saveReview(game.id, toStored(pending.current)).catch(() => undefined);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const persist = (next: Review) => {
    onSaved(next);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      pending.current = null;
      void saveReview(game.id, toStored(next)).catch(() => undefined);
    }, 350);
  };
  const change = (next: Answers) => {
    setAnswers(next);
    persist({ answers: next, note });
  };
  const changeNote = (text: string) => {
    setNote(text);
    persist({ answers, note: text });
  };

  const post = async () => {
    if (!complete) {
      toaster.toast({ title: t("review_fill"), body: `${countFilled(answers)}/${SECTIONS.length}` });
      const first = SECTIONS.find((s) => !filled(answers, s));
      if (first) document.getElementById(`rv-${first.id}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    pending.current = null;
    await saveReview(game.id, toStored({ answers, note })).catch(() => undefined);
    closeModal?.();
    await postReview(game, { answers, note });
    onPosted?.();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rv ms-glass-scope">
        <div className="ms-rv-head">
          <div className="ms-rv-title">
            <b>{game.name}</b>
            <span>
              {t("review_title")} · {countFilled(answers)}/{SECTIONS.length}
            </span>
          </div>
          <Focusable className="ms-win-row" {...({ "flow-children": "horizontal" } as any)}>
            <DialogButton
              className="ms-own"
              style={complete ? { ...statusBtn("#22c55e", true, "#fff"), flex: "none" } : { ...BTN, opacity: 0.6 }}
              onClick={() => void post()}
            >
              {t("post")}
            </DialogButton>
            <DialogButton
              className="ms-own"
              style={BTN_ON}
              onClick={() => {
                // salva e fecha sem postar (serve para preencher só para liberar o vídeo)
                pending.current = { answers, note };
                closeModal?.();
              }}
            >
              {t("save")}
            </DialogButton>
            <DialogButton className="ms-own" style={BTN} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
        <div className="ms-rv-list">
          {SECTIONS.map((s) => (
            <div key={s.id} id={`rv-${s.id}`} className={filled(answers, s) ? "ms-rv-sec done" : "ms-rv-sec"}>
              <div className="ms-rv-sh">
                {filled(answers, s) ? "■" : "□"} {s.title}
                {s.id === "nota" && answers.nota?.length ? `: ${answers.nota[0] + 1}/10` : ""}
                {s.multi ? <small> · {t("review_multi")}</small> : null}
              </div>
              <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
                {s.options.map((o, i) => (
                  <DialogButton
                    key={o}
                    className="ms-own"
                    style={{ ...((answers[s.id] ?? []).includes(i) ? BTN_ON : BTN), width: "100%", fontSize: 14, padding: "8px 14px", textAlign: "left", justifyContent: "flex-start" }}
                    onClick={() => change(toggle(answers, s, i))}
                  >
                    {(answers[s.id] ?? []).includes(i) ? "■ " : "□ "}
                    {o}
                  </DialogButton>
                ))}
              </Focusable>
            </div>
          ))}
          <div className={note.trim() ? "ms-rv-sec done" : "ms-rv-sec"}>
            <div className="ms-rv-sh">
              {note.trim() ? "■" : "□"} {t("review_note")}
              <small> · {t("review_note_hint")}</small>
            </div>
            <TextField
              value={note}
              placeholder={t("review_note_ph")}
              onChange={(e: { target: { value: string } }) => changeNote(e.target.value)}
            />
          </div>
        </div>
      </div>
    </ModalRoot>
  );
}
