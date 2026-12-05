import { DialogButton, Focusable, showModal } from "@decky/ui";
import { memo } from "react";
import AddGameModal from "./AddGameModal";
import GameCard from "./GameCard";
import { t, useLang } from "./i18n";
import { syncNow } from "./store";
import type { Game } from "./types";

interface Props {
  games: Game[];
  onOpen: (g: Game) => void;
}

function ShelfBase({ games, onOpen }: Props) {
  const lang = useLang();
  return (
    <div className="ms-scroll">
      <Focusable className="ms-toolbar">
        <span className="ms-count">{games.length}</span>
        <DialogButton
          style={{ width: "auto", minWidth: 0, padding: "6px 14px" }}
          onClick={() => void syncNow()}
        >
          {t("sync")}
        </DialogButton>
        <DialogButton
          style={{ width: "auto", minWidth: 0, padding: "6px 14px" }}
          onClick={() => showModal(<AddGameModal />)}
        >
          {t("add_game")}
        </DialogButton>
      </Focusable>
      {games.length === 0 ? (
        <div className="ms-empty">{t("no_games")}</div>
      ) : (
        <div className="ms-grid" key={lang}>
          {games.map((g) => (
            <GameCard key={g.id} g={g} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

const Shelf = memo(ShelfBase);
export default Shelf;
