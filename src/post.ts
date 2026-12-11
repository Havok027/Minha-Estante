import { Navigation } from "@decky/ui";
import { toaster } from "@decky/api";
import { t } from "./i18n";
import { buildText } from "./review";
import type { Review } from "./review";
import type { Game } from "./types";

/** Copia o texto para a área de transferência (com plano B para o navegador embutido da Steam). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** Copia a avaliação preenchida e abre a página do jogo na Steam, onde é só colar e publicar. */
export async function postReview(game: Game, review: Review, hardware = ""): Promise<void> {
  const ok = await copyText(buildText(review.answers, review.note, hardware));
  toaster.toast({
    title: ok ? t("review_copied") : t("review_copy_fail"),
    body: ok ? t("review_copied_body") : game.name,
  });
  if (game.appid !== null) {
    Navigation.NavigateToExternalWeb(`https://store.steampowered.com/app/${game.appid}/#app_reviews_hash`);
  }
}
