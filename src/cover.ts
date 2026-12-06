import type { Game } from "./types";

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

/** Capas em ordem de tentativa: a escolhida no SteamGridDB, depois a da Steam (retrato e cabeçalho). */
export function coverUrls(g: Pick<Game, "appid" | "cover_url">): string[] {
  const out: string[] = [];
  if (g.cover_url) out.push(g.cover_url);
  if (g.appid !== null && g.appid !== undefined) {
    out.push(`${CDN}/${g.appid}/library_600x900.jpg`, `${CDN}/${g.appid}/header.jpg`);
  }
  return out;
}
