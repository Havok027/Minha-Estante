import { DialogButton, Focusable } from "@decky/ui";
import { t, useLang } from "./i18n";
import { changeStatus } from "./store";
import { STATUS_COLORS, statusBtn, statusFg } from "./theme";
import type { Game, Status } from "./types";

const LABEL: Record<Status, string> = {
  playing: "q_playing",
  finished: "q_finished",
  dropped: "q_dropped",
  platinum: "st_platinum",
  queue: "st_queue",
  live: "q_live",
};

interface Props {
  game: Game;
  list: Status[];
  wrap?: boolean;
  /** 2 colunas x 2 linhas (menu rápido), para o nome não ser cortado */
  grid2?: boolean;
  autoFocus?: boolean;
}

/** Botões de estado, no mesmo formato em todas as telas. Platinado também conta como Zerei. */
export default function StatusButtons({ game, list, wrap, grid2, autoFocus }: Props) {
  useLang();
  return (
    <Focusable className={grid2 ? "ms-btnrow g2" : wrap ? "ms-btnrow wrap" : "ms-btnrow"} {...({ "flow-children": grid2 ? "grid" : "horizontal" } as any)}>
      {list.map((s, i) => {
        const active = game.status === s || (s === "finished" && game.status === "platinum");
        const color = STATUS_COLORS[s];
        return (
          <DialogButton
            key={s}
            className="ms-own"
            {...(autoFocus && i === 0 ? ({ autoFocus: true } as any) : {})}
            style={statusBtn(color, active, statusFg(s))}
            onClick={() => {
              if (s === "finished" && game.status === "platinum") return; // já zerado pela platina
              void changeStatus(game.id, active ? null : s);
            }}
          >
            {t(LABEL[s])}
          </DialogButton>
        );
      })}
    </Focusable>
  );
}
