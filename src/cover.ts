import { useEffect, useState } from "react";
import { getCover } from "./api";
import type { Game } from "./types";

type CoverGame = Pick<Game, "id" | "appid" | "cover_url">;
const memo = new Map<string, string>(); // capas do cache local (data URL)
const keyOf = (g: CoverGame) => `${g.id}|${g.cover_url ?? ""}`;

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

/** Capas em ordem de tentativa: a escolhida no SteamGridDB, depois a da Steam (retrato e cabeçalho). */
export function coverUrls(g: CoverGame): string[] {
  const out: string[] = [];
  const local = memo.get(keyOf(g));
  if (local) out.push(local);
  if (g.cover_url) out.push(g.cover_url);
  if (g.appid !== null && g.appid !== undefined) {
    out.push(`${CDN}/${g.appid}/library_600x900.jpg`, `${CDN}/${g.appid}/header.jpg`);
  }
  return out;
}

/** Capa larga (cabeçalho da Steam) primeiro, para listas; cai nas demais se faltar. */
export function wideUrls(g: CoverGame): string[] {
  const all = coverUrls(g);
  const wide = all.filter((u) => u.endsWith("/header.jpg"));
  return [...wide, ...all.filter((u) => !wide.includes(u))];
}

/** Capa com cache offline: usa o endereço remoto até o backend devolver a cópia local. */
export function useCover(g: CoverGame): { src: string | null; onError: () => void } {
  const key = keyOf(g);
  const [state, setState] = useState({ key, step: 0 });
  const [, setLoaded] = useState("");
  useEffect(() => {
    if (memo.has(key)) return;
    let alive = true;
    getCover(g.id)
      .then((data) => {
        if (!data) return;
        if (memo.size >= 150) memo.delete(memo.keys().next().value as string);
        memo.set(key, data);
        if (alive) {
          setState({ key, step: 0 });
          setLoaded(key);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);
  const step = state.key === key ? state.step : 0;
  return { src: coverUrls(g)[step] ?? null, onError: () => setState({ key, step: step + 1 }) };
}
