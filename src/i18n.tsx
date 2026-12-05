import { useEffect, useState } from "react";

export type Lang = "pt" | "en" | "es";
export type LangPref = "auto" | Lang;
type Dict = Record<string, string>;

const pt: Dict = {
  app: "Minha Estante", open_shelf: "Abrir estante", sync: "Sincronizar com a Steam",
  add_game: "Adicionar jogo", add: "Adicionar", game_name: "Nome do jogo", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", summary: "Resumo", total: "Jogos",
  hours_total: "Horas", playing_now: "Jogando agora", none_playing: "Nenhum jogo em andamento",
  actions: "Definir estado", remove: "Remover da estante", sort: "Ordem", filter: "Filtro",
  tab_all: "Todos", no_games: "Nenhum jogo aqui ainda.", synced: "Estante sincronizada",
  synced_body: "{added} novos, {updated} atualizados", sync_none: "Nada novo na biblioteca",
  sync_fail: "Não foi possível ler a biblioteca da Steam",
  sort_manual: "Minha ordem", sort_recent: "Recentes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sem estado",
  st_playing: "Jogando", st_finished: "Zerado", st_platinum: "Platinado",
  st_queue: "Quero zerar", st_dropped: "Desisti",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Outras",
};

const en: Dict = {
  app: "My Shelf", open_shelf: "Open shelf", sync: "Sync with Steam",
  add_game: "Add game", add: "Add", game_name: "Game name", platform: "Platform",
  language: "Language", lang_auto: "Automatic", summary: "Summary", total: "Games",
  hours_total: "Hours", playing_now: "Playing now", none_playing: "No game in progress",
  actions: "Set status", remove: "Remove from shelf", sort: "Sort", filter: "Filter",
  tab_all: "All", no_games: "No games here yet.", synced: "Shelf synced",
  synced_body: "{added} new, {updated} updated", sync_none: "Nothing new in the library",
  sync_fail: "Could not read the Steam library",
  sort_manual: "My order", sort_recent: "Recent", sort_az: "A–Z", sort_platform: "Platform",
  filter_all: "All", filter_none: "No status",
  st_playing: "Playing", st_finished: "Beaten", st_platinum: "Platinum",
  st_queue: "Backlog", st_dropped: "Dropped",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emulators", plat_other: "Other",
};

const es: Dict = {
  app: "Mi Estantería", open_shelf: "Abrir estantería", sync: "Sincronizar con Steam",
  add_game: "Añadir juego", add: "Añadir", game_name: "Nombre del juego", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", summary: "Resumen", total: "Juegos",
  hours_total: "Horas", playing_now: "Jugando ahora", none_playing: "Ningún juego en curso",
  actions: "Definir estado", remove: "Quitar de la estantería", sort: "Orden", filter: "Filtro",
  tab_all: "Todos", no_games: "Aún no hay juegos aquí.", synced: "Estantería sincronizada",
  synced_body: "{added} nuevos, {updated} actualizados", sync_none: "Nada nuevo en la biblioteca",
  sync_fail: "No se pudo leer la biblioteca de Steam",
  sort_manual: "Mi orden", sort_recent: "Recientes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sin estado",
  st_playing: "Jugando", st_finished: "Terminado", st_platinum: "Platino",
  st_queue: "Pendiente", st_dropped: "Abandonado",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Otras",
};

const DICTS: Record<Lang, Dict> = { pt, en, es };

let pref: LangPref = "auto";
const subs = new Set<() => void>();

function detect(): Lang {
  const steam = String((window as any).LocalizationManager?.m_rgLocalesToUse?.[0] ?? "").toLowerCase();
  const nav = (navigator.language || "").toLowerCase();
  const probe = steam || nav;
  if (probe.startsWith("en")) return "en";
  if (probe.startsWith("span") || probe.startsWith("latam") || probe.startsWith("es")) return "es";
  return "pt";
}

export function currentLang(): Lang {
  return pref === "auto" ? detect() : pref;
}

export function getLanguagePref(): LangPref {
  return pref;
}

export function setLanguagePref(next: LangPref): void {
  pref = next === "pt" || next === "en" || next === "es" ? next : "auto";
  subs.forEach((f) => f());
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = DICTS[currentLang()][key] ?? pt[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

export function useLang(): Lang {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return currentLang();
}

export function useT(): typeof t {
  useLang();
  return t;
}
