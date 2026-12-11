import { DialogButton, Focusable, ModalRoot, TextField } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { getHardware, saveReview } from "./api";
import { t, useLang } from "./i18n";
import { postReview } from "./post";
import { SECTIONS, countFilled, displayOrder, filled, isComplete, toStored, toggle } from "./review";
import type { Answers, Review } from "./review";
import { CSS_ALL } from "./styles";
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
  const [hardware, setHardware] = useState("");
  const [armed, setArmed] = useState(false); // Reset pede um segundo toque para confirmar
  const armTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasSel = countFilled(answers) > 0;
  const hasData = hasSel || note.trim().length > 0;

  // linha de hardware: só aparece aqui e na postagem (nunca nos vídeos)
  useEffect(() => {
    let alive = true;
    void getHardware()
      .then((h) => alive && setHardware(h || ""))
      .catch(() => undefined);
    return () => {
      alive = false;
      clearTimeout(armTimer.current);
    };
  }, []);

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

  const reset = () => {
    if (!hasSel) return;
    if (!armed) {
      setArmed(true);
      clearTimeout(armTimer.current);
      armTimer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    clearTimeout(armTimer.current);
    setArmed(false);
    change({}); // limpa as marcações (a nota pessoal fica) e salva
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
    await postReview(game, { answers, note }, hardware);
    onPosted?.();
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS_ALL}</style>
      <div className="ms-rv ms-rvm ms-glass-scope">
        {hardware ? <div className="ms-rvm-hw">Hardware: {hardware}</div> : null}
        <div className="ms-rvm-grid">
          <Focusable className="ms-rvm-side" {...({ "flow-children": "vertical" } as any)}>
            <DialogButton className={complete ? "ms-own ms-rvb ms-rvb-post ms-ready" : "ms-own ms-rvb ms-rvb-post"} onClick={() => void post()}>
              {t("post")}
            </DialogButton>
            <DialogButton
              className={hasData ? "ms-own ms-rvb ms-rvb-save ms-has" : "ms-own ms-rvb ms-rvb-save"}
              onClick={() => {
                // salva e fecha sem postar (serve para preencher só para liberar o vídeo)
                pending.current = { answers, note };
                closeModal?.();
              }}
            >
              {t("save")}
            </DialogButton>
            <DialogButton className={armed ? "ms-own ms-rvb ms-rvb-reset ms-has ms-armed" : hasSel ? "ms-own ms-rvb ms-rvb-reset ms-has" : "ms-own ms-rvb ms-rvb-reset"} onClick={reset}>
              {armed ? t("review_reset_confirm") : t("review_reset")}
            </DialogButton>
            <DialogButton className="ms-own ms-rvb ms-rvb-close" onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
          <div className="ms-rvm-main">
            <div className="ms-rv-title">
              <b>{game.name}</b>
              <span>
                {t("review_title")} · {countFilled(answers)}/{SECTIONS.length}
              </span>
            </div>
            <div className="ms-rv-list">
              {SECTIONS.map((sec) => (
                <div key={sec.id} id={`rv-${sec.id}`} className={filled(answers, sec) ? "ms-rv-sec done" : "ms-rv-sec"}>
                  <div className="ms-rv-sh">
                    {filled(answers, sec) ? "■" : "□"} {sec.title}
                    {sec.id === "nota" && answers.nota?.length ? `: ${answers.nota[0] + 1}/10` : ""}
                    {sec.multi ? <small> · {t("review_multi")}</small> : null}
                  </div>
                  <Focusable className="ms-opts" {...({ "flow-children": "vertical" } as any)}>
                    {displayOrder(sec).map((i) => {
                      const on = (answers[sec.id] ?? []).includes(i);
                      return (
                        <DialogButton key={sec.options[i]} className={on ? "ms-own ms-rvo ms-on" : "ms-own ms-rvo"} onClick={() => change(toggle(answers, sec, i))}>
                          {on ? "■ " : "□ "}
                          {sec.options[i]}
                        </DialogButton>
                      );
                    })}
                  </Focusable>
                </div>
              ))}
              <div className={note.trim() ? "ms-rv-sec done" : "ms-rv-sec"}>
                <div className="ms-rv-sh">
                  {note.trim() ? "■" : "□"} {t("review_note")}
                  <small> · {t("review_note_hint")}</small>
                </div>
                <TextField value={note} placeholder={t("review_note_ph")} onChange={(e: { target: { value: string } }) => changeNote(e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalRoot>
  );
}
