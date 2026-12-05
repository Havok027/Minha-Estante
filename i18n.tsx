import { useEffect, useState } from "react";

export type Lang = "pt" | "en" | "es";
export type LangPref = "auto" | Lang;
type Dict = Record<string, string>;

const pt: Dict = {
  app: "Minha Estante", open_shelf: "Abrir estante", sync: "Sincronizar com a Steam",
  add_game: "Adicionar jogo", add: "Adicionar", game_name: "Nome do jogo", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", save: "Salvar", search: "Buscar",
  actions: "Definir estado", remove: "Remover da estante", sort: "Ordem", filter: "Filtro",
  tab_all: "Todos", overview: "Visão geral", to_confirm: "Para confirmar",
  no_games: "Nenhum jogo aqui ainda.", synced: "Estante sincronizada",
  synced_body: "{added} novos, {updated} atualizados", sync_none: "Nada novo na biblioteca",
  sync_fail: "Não foi possível ler a biblioteca da Steam",
  sort_manual: "Minha ordem", sort_recent: "Recentes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sem estado",
  st_playing: "Jogando", st_finished: "Zerado", st_platinum: "Platinado",
  st_queue: "Quero zerar", st_dropped: "Desisti",
  q_playing: "Jogando", q_finished: "Zerei", q_dropped: "Desisti",
  ct_playing: "Jogando", ct_finished: "Zerados", ct_platinum: "Platinados",
  ct_queue: "Quero zerar", ct_dropped: "Desisti", ct_confirm: "Para confirmar",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Outras",
  period_month: "Mês", period_year: "Ano", period_all: "Tudo",
  goal_month_title: "Meta de {month}", goal_year_title: "Meta de {year}", all_time: "Todos os tempos",
  goal_hint: "Defina quantos jogos quer zerar", goal_progress: "{n} de {goal} jogos",
  set_goal: "Definir meta", edit_goal: "Editar meta", goal_label: "Meta de jogos zerados",
  finished_word: "zerados", hours_played: "Horas jogadas", streak: "Sequência",
  streak_one: "1 mês", streak_many: "{n} meses",
  nothing_running: "Nada em andamento", add_to_queue: "Adicione jogos ao Quero zerar",
  confirm_title: "Marque os jogos que você já zerou. Nada é marcado automaticamente.",
  confirm_reason: "{h} h de {m} h, {pct}%", confirm_yes: "Zerei", confirm_no: "Ainda não",
  confirm_empty: "Nenhum jogo para confirmar.", confirm_threshold: "Confiança mínima",
  steam_time: "Steam", hltb_main: "História", hltb_full: "100%", hltb_none: "Sem dados no HLTB",
  hltb_loading: "Buscando no HLTB…", hltb_fix: "Corrigir HLTB", hltb_fetch: "Buscar tempos no HLTB",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Nome no HLTB", hltb_id: "ID do HLTB",
  hltb_use_id: "Usar este ID", hltb_error: "Falha ao consultar o HLTB: {msg}",
  hltb_linked: "Vinculado: {name}", hltb_no_results: "Nenhum resultado.",
  not_synced: "Jogo ainda não está na estante. Sincronizando…",
};

const en: Dict = {
  app: "My Shelf", open_shelf: "Open shelf", sync: "Sync with Steam",
  add_game: "Add game", add: "Add", game_name: "Game name", platform: "Platform",
  language: "Language", lang_auto: "Automatic", save: "Save", search: "Search",
  actions: "Set status", remove: "Remove from shelf", sort: "Sort", filter: "Filter",
  tab_all: "All", overview: "Overview", to_confirm: "To confirm",
  no_games: "No games here yet.", synced: "Shelf synced",
  synced_body: "{added} new, {updated} updated", sync_none: "Nothing new in the library",
  sync_fail: "Could not read the Steam library",
  sort_manual: "My order", sort_recent: "Recent", sort_az: "A–Z", sort_platform: "Platform",
  filter_all: "All", filter_none: "No status",
  st_playing: "Playing", st_finished: "Beaten", st_platinum: "Platinum",
  st_queue: "Backlog", st_dropped: "Dropped",
  q_playing: "Playing", q_finished: "Beat it", q_dropped: "Dropped",
  ct_playing: "Playing", ct_finished: "Beaten", ct_platinum: "Platinum",
  ct_queue: "Backlog", ct_dropped: "Dropped", ct_confirm: "To confirm",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emulators", plat_other: "Other",
  period_month: "Month", period_year: "Year", period_all: "All",
  goal_month_title: "{month} goal", goal_year_title: "{year} goal", all_time: "All time",
  goal_hint: "Set how many games you want to beat", goal_progress: "{n} of {goal} games",
  set_goal: "Set goal", edit_goal: "Edit goal", goal_label: "Beaten games goal",
  finished_word: "beaten", hours_played: "Hours played", streak: "Streak",
  streak_one: "1 month", streak_many: "{n} months",
  nothing_running: "Nothing in progress", add_to_queue: "Add games to your backlog",
  confirm_title: "Mark the games you already beat. Nothing is marked automatically.",
  confirm_reason: "{h} h of {m} h, {pct}%", confirm_yes: "Beat it", confirm_no: "Not yet",
  confirm_empty: "No games to confirm.", confirm_threshold: "Minimum confidence",
  steam_time: "Steam", hltb_main: "Story", hltb_full: "100%", hltb_none: "No HLTB data",
  hltb_loading: "Looking up HLTB…", hltb_fix: "Fix HLTB match", hltb_fetch: "Fetch HLTB times",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Name on HLTB", hltb_id: "HLTB ID",
  hltb_use_id: "Use this ID", hltb_error: "HLTB lookup failed: {msg}",
  hltb_linked: "Linked: {name}", hltb_no_results: "No results.",
  not_synced: "Game not on the shelf yet. Syncing…",
};

const es: Dict = {
  app: "Mi Estantería", open_shelf: "Abrir estantería", sync: "Sincronizar con Steam",
  add_game: "Añadir juego", add: "Añadir", game_name: "Nombre del juego", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", save: "Guardar", search: "Buscar",
  actions: "Definir estado", remove: "Quitar de la estantería", sort: "Orden", filter: "Filtro",
  tab_all: "Todos", overview: "Resumen", to_confirm: "Por confirmar",
  no_games: "Aún no hay juegos aquí.", synced: "Estantería sincronizada",
  synced_body: "{added} nuevos, {updated} actualizados", sync_none: "Nada nuevo en la biblioteca",
  sync_fail: "No se pudo leer la biblioteca de Steam",
  sort_manual: "Mi orden", sort_recent: "Recientes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sin estado",
  st_playing: "Jugando", st_finished: "Terminado", st_platinum: "Platino",
  st_queue: "Pendiente", st_dropped: "Abandonado",
  q_playing: "Jugando", q_finished: "Terminé", q_dropped: "Abandoné",
  ct_playing: "Jugando", ct_finished: "Terminados", ct_platinum: "Platinos",
  ct_queue: "Pendientes", ct_dropped: "Abandonados", ct_confirm: "Por confirmar",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Otras",
  period_month: "Mes", period_year: "Año", period_all: "Todo",
  goal_month_title: "Meta de {month}", goal_year_title: "Meta de {year}", all_time: "Todo el tiempo",
  goal_hint: "Define cuántos juegos quieres terminar", goal_progress: "{n} de {goal} juegos",
  set_goal: "Definir meta", edit_goal: "Editar meta", goal_label: "Meta de juegos terminados",
  finished_word: "terminados", hours_played: "Horas jugadas", streak: "Racha",
  streak_one: "1 mes", streak_many: "{n} meses",
  nothing_running: "Nada en curso", add_to_queue: "Añade juegos a Pendientes",
  confirm_title: "Marca los juegos que ya terminaste. Nada se marca automáticamente.",
  confirm_reason: "{h} h de {m} h, {pct}%", confirm_yes: "Terminé", confirm_no: "Aún no",
  confirm_empty: "No hay juegos por confirmar.", confirm_threshold: "Confianza mínima",
  steam_time: "Steam", hltb_main: "Historia", hltb_full: "100%", hltb_none: "Sin datos en HLTB",
  hltb_loading: "Buscando en HLTB…", hltb_fix: "Corregir HLTB", hltb_fetch: "Buscar tiempos en HLTB",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Nombre en HLTB", hltb_id: "ID de HLTB",
  hltb_use_id: "Usar este ID", hltb_error: "Error al consultar HLTB: {msg}",
  hltb_linked: "Vinculado: {name}", hltb_no_results: "Sin resultados.",
  not_synced: "El juego aún no está en la estantería. Sincronizando…",
};

const DICTS: Record<Lang, Dict> = { pt, en, es };

let pref: LangPref = "auto";
const subs = new Set<() => void>();

function detect(): Lang {
  const steam = String((window as any).LocalizationManager?.m_rgLocalesToUse?.[0] ?? "").toLowerCase();
  const probe = steam || (navigator.language || "").toLowerCase();
  if (probe.startsWith("en")) return "en";
  if (probe.startsWith("span") || probe.startsWith("latam") || probe.startsWith("es")) return "es";
  return "pt";
}

export function currentLang(): Lang {
  return pref === "auto" ? detect() : pref;
}

export function localeTag(): string {
  const l = currentLang();
  return l === "pt" ? "pt-BR" : l === "es" ? "es-ES" : "en-US";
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
