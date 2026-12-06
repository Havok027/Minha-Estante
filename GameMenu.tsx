import { showModal } from "@decky/ui";
import GameWindow from "./GameWindow";
import type { Game } from "./types";

/** Abre a janela do jogo; `from` é a posição do card, de onde a animação parte. */
export function openGameMenu(g: Game, from?: { x: number; y: number }) {
  showModal(<GameWindow id={g.id} from={from} />);
}
