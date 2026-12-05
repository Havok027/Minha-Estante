import { Menu, MenuItem, showContextMenu } from "@decky/ui";
import { t } from "./i18n";
import { changeStatus, removeGame } from "./store";
import { STATUSES } from "./types";
import type { Game } from "./types";

export function openGameMenu(g: Game) {
  showContextMenu(
    <Menu label={g.name}>
      {STATUSES.map((s) => (
        <MenuItem
          key={s}
          onSelected={() => {
            void changeStatus(g.id, g.status === s ? null : s);
          }}
        >
          {(g.status === s ? "✓ " : "") + t(`st_${s}`)}
        </MenuItem>
      ))}
      {g.appid === null ? (
        <MenuItem
          onSelected={() => {
            void removeGame(g.id);
          }}
        >
          {t("remove")}
        </MenuItem>
      ) : null}
    </Menu>
  );
}
