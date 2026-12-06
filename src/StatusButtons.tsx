import { DialogButton, Focusable } from "@decky/ui";
import { t, useLang } from "./i18n";
import { changeStatus } from "./store";
import { STATUS_COLORS, statusFg } from "./theme";
import type { Game, Status } from "./types";

const LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  dropped: "q_dropped",
  platinum: "st_platinum",
  queue: "st_queue",
};

interface Props {
  game: Game;
  list: Status[];
  wrap?: boolean;
}

/** Botões coloridos de adição rápida: Jogando (azul), Zerei (verde), Desisti (vermelho), Platinado (platina). */
export default function StatusButtons({ game, list, wrap }: Props) {
  useLang();
  return (
    <Focusable className={wrap ? "ms-btnrow wrap" : "ms-btnrow"} {...({ "flow-children": "horizontal" } as any)}>
      {list.map((s) => {
        const active = game.status === s;
        const color = STATUS_COLORS[s];
        return (
          <DialogButton
            key={s}
            style={{
              flex: wrap ? "1 1 30%" : 1, minWidth: 0, width: "auto", padding: "8px 4px", fontSize: 13,
              border: `2px solid ${color}`,
              background: active ? color : `${color}26`,
              color: active ? statusFg(s) : "#fff",
              fontWeight: 700,
            }}
            onClick={() => void changeStatus(game.id, active ? null : s)}
          >
            {t(LABEL[s])}
          </DialogButton>
        );
      })}
    </Focusable>
  );
}
