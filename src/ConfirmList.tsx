import { DialogButton, Focusable } from "@decky/ui";
import { t, useLang } from "./i18n";
import { useConfirmations } from "./insights";
import { hoursNum } from "./logic";
import { changeStatus, dismissConfirm, useGames } from "./store";
import { STATUS_COLORS } from "./theme";

/** Jogos que provavelmente foram zerados. O usuário escolhe; nada é marcado sozinho. */
export default function ConfirmList() {
  useLang();
  const games = useGames();
  const list = useConfirmations();
  const byId = new Map(games.map((g) => [g.id, g]));

  return (
    <div className="ms-scroll">
      <div className="ms-hint">{t("confirm_title")}</div>
      {list.length === 0 ? <div className="ms-empty">{t("confirm_empty")}</div> : null}
      {list.map((c) => {
        const g = byId.get(c.id);
        if (!g) return null;
        return (
          <Focusable key={c.id} className="ms-crow">
            <div className="ms-ctext">
              <b>{g.name}</b>
              <span>
                {t("confirm_reason", {
                  h: hoursNum(g.playtime_min),
                  m: hoursNum(g.hltb_main_min ?? 0),
                  pct: c.confidence,
                })}
              </span>
            </div>
            <DialogButton
              style={{
                width: "auto", minWidth: 0, padding: "6px 16px", fontWeight: 700,
                background: STATUS_COLORS.finished, color: "#fff",
              }}
              onClick={() => void changeStatus(c.id, "finished")}
            >
              {t("confirm_yes")}
            </DialogButton>
            <DialogButton
              style={{ width: "auto", minWidth: 0, padding: "6px 16px" }}
              onClick={() => void dismissConfirm(c.id)}
            >
              {t("confirm_no")}
            </DialogButton>
          </Focusable>
        );
      })}
    </div>
  );
}
