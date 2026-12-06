import { DialogButton, Focusable, ModalRoot } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { saveReview } from "./api";
import { t, useLang } from "./i18n";
import { postReview } from "./post";
import { SECTIONS, countFilled, filled, isComplete, toggle } from "./review";
import type { Answers } from "./review";
import { CSS } from "./styles";
import { BTN, BTN_ON, statusBtn } from "./theme";
import type { Game } from "./types";
import { toaster } from "@decky/api";

interface Props {
  game: Game;
  initial: Answers;
  onSaved: (a: Answers) => void;
  closeModal?: () => void;
}

/** Formulário da avaliação: caixas de marcação fáceis de tocar; salva sozinho a cada marcação. */
export default function ReviewModal({ game, initial, onSaved, closeModal }: Props) {
  useLang();
  const [answers, setAnswers] = useState<Answers>(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const complete = isComplete(answers);

  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (next: Answers) => {
    setAnswers(next);
    onSaved(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveReview(game.id, next).catch(() => undefined), 350);
  };

  const post = async () => {
    if (!complete) {
      toaster.toast({ title: t("review_fill"), body: `${countFilled(answers)}/${SECTIONS.length}` });
      return;
    }
    await saveReview(game.id, answers).catch(() => undefined);
    closeModal?.();
    await postReview(game, answers);
  };

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <style>{CSS}</style>
      <div className="ms-rv">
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
            <DialogButton className="ms-own" style={BTN} onClick={() => closeModal?.()}>
              {t("win_close")}
            </DialogButton>
          </Focusable>
        </div>
        <div className="ms-rv-list">
          {SECTIONS.map((s) => (
            <div key={s.id} className={filled(answers, s) ? "ms-rv-sec done" : "ms-rv-sec"}>
              <div className="ms-rv-sh">
                {filled(answers, s) ? "■" : "□"} {s.title}
                {s.id === "nota" && answers.nota?.length ? `: ${answers.nota[0] + 1}/10` : ""}
                {s.multi ? <small> · {t("review_multi")}</small> : null}
              </div>
              <Focusable className="ms-chips" {...({ "flow-children": "grid" } as any)}>
                {s.options.map((o, i) => (
                  <DialogButton
                    key={o}
                    className="ms-own"
                    style={{ ...((answers[s.id] ?? []).includes(i) ? BTN_ON : BTN), fontSize: 13, padding: "6px 12px", flex: "none" }}
                    onClick={() => change(toggle(answers, s, i))}
                  >
                    {(answers[s.id] ?? []).includes(i) ? "■ " : "□ "}
                    {o}
                  </DialogButton>
                ))}
              </Focusable>
            </div>
          ))}
        </div>
      </div>
    </ModalRoot>
  );
}
