import { Navigation } from "@decky/ui";
import { COVER_ROUTE, GAME_ROUTE } from "./types";
import type { Game } from "./types";

let currentId: number | null = null;

/** Jogo mostrado na página do jogo. */
export function getGameId(): number | null {
  return currentId;
}

/** Abre a página do jogo (tela cheia, como uma tela normal do Steam). */
export function openGameMenu(g: Game, _from?: { x: number; y: number }) {
  currentId = g.id;
  Navigation.Navigate(GAME_ROUTE);
}

/** Abre a página "Buscar capa" do jogo. */
export function openCover(id: number) {
  currentId = id;
  Navigation.Navigate(COVER_ROUTE);
}
