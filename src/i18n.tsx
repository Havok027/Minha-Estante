import { useEffect, useState } from "react";

export type Lang = "pt" | "en" | "es";
export type LangPref = "auto" | Lang;
type Dict = Record<string, string>;

const pt: Dict = {
  app: "Minha Estante", open_shelf: "Abrir estante", sync: "Sincronizar com a Steam",
  add_game: "Adicionar jogo", add: "Adicionar", game_name: "Nome do jogo", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", save: "Salvar", search: "Buscar",
  actions: "Definir estado", remove: "Remover da estante", sort: "Ordem", filter: "Filtro", overview: "Visão geral",
  no_games: "Nenhum jogo aqui ainda.", synced: "Estante sincronizada",
  synced_body: "{added} novos, {updated} atualizados", sync_none: "Nada novo na biblioteca",
  sync_fail: "Não foi possível ler a biblioteca da Steam",
  sort_manual: "Minha ordem", sort_recent: "Recentes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sem estado", filter_dropped: "Desisti",
  st_playing: "Jogando", st_finished: "Zerado", st_platinum: "Platinado",
  st_queue: "Quero zerar", st_dropped: "Desisti",
  q_playing: "Jogando", q_finished: "Zerei", q_dropped: "Desisti",
  ct_playing: "Jogando", ct_finished: "Zerados", ct_platinum: "Platinados",
  ct_queue: "Quero zerar", ct_dropped: "Desisti",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Outras",
  period_month: "Mês", period_year: "Ano", period_all: "Tudo",
  goal_month_title: "Meta de {month}", goal_year_title: "Meta de {year}", all_time: "Todos os tempos",
  goal_hint: "Defina quantos jogos quer zerar", goal_progress: "{n} de {goal} jogos",
  set_goal: "Definir meta", edit_goal: "Editar meta", goal_label: "Meta de jogos zerados",
  finished_word: "zerados", hours_played: "Horas jogadas", streak: "Sequência",
  streak_one: "1 mês", streak_many: "{n} meses",
  nothing_running: "Nada em andamento", add_to_queue: "Adicione jogos ao Quero zerar", confirm_threshold: "Confiança mínima",
  steam_time: "Steam", hltb_main: "História", hltb_full: "100%", hltb_none: "Sem dados no HLTB",
  hltb_loading: "Buscando no HLTB…", hltb_fix: "Corrigir HLTB", hltb_fetch: "Buscar tempos no HLTB",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Nome no HLTB", hltb_id: "ID do HLTB",
  hltb_use_id: "Usar este ID", hltb_error: "Falha ao consultar o HLTB: {msg}",
  hltb_linked: "Vinculado: {name}", hltb_no_results: "Nenhum resultado.",
  to_decide: "Para decidir", ct_decide: "Para decidir", tab_shelf: "Estante", tab_library: "Biblioteca",
  ranking: "Conquistas", ranking_empty: "Nenhum jogo com conquistas ainda.", ranking_row: "{u}/{t} · {pct}%",
  decide_title: "Escolha quais jogos entram na estante. Só os platinados entram sozinhos.",
  decide_empty: "Nenhum jogo para decidir.", decide_ignore: "Ignorar", off_shelf: "Tirar da estante", decide_suggested: "Sugerido",
  reason_hltb: "{h} h de {m} h ({pct}%)", reason_played: "{h} h jogadas", reason_ach: "Conquistas {u}/{t}",
  ago_days: "Última vez há {n} dias", ago_months: "Última vez há {n} meses", ago_years: "Última vez há {n} anos",
  mapped: "Mapeados", on_shelf: "Na estante", ach_label: "Conquistas", never_played: "Nunca jogado",
  platinum_auto_title: "Platinados na estante", platinum_auto_body: "{n} jogo(s) com 100% das conquistas entraram na estante",
  lib_empty: "Biblioteca vazia. Sincronize com a Steam.",
  post: "Postar", save_video: "Salvar", review_title: "Avaliação", review_multi: "marque quantas quiser",
  review_fill: "Preencha tudo para postar", review_copied: "Avaliação copiada", review_copied_body: "Cole na análise da Steam e publique.",
  review_copy_fail: "Não foi possível copiar",
  video_title: "Vídeo de créditos", video_music: "Música dos créditos", video_make: "Criar vídeo",
  video_recording: "Gravando… {pct}%", video_saving: "Salvando…", video_saved: "Vídeo salvo",
  video_error: "Não foi possível criar o vídeo.",
  review_note: "Nota pessoal", review_note_hint: "opcional: entra na postagem e nos créditos", review_note_ph: "Escreva aqui…",
  st_live: "Live service", q_live: "Live service", ct_live: "Live service", live_tag: "Live service",
  select_many: "Selecionar vários", select_cancel: "Cancelar", select_filter: "Filtro", select_apply: "Selecionar {n}",
  select_clear: "Limpar", select_title: "Selecionar por filtro", select_hold: "Segure um jogo para selecionar vários.",
  filter_active: "Filtros ativos", filter_none_active: "Nenhum filtro marcado",
  video_started: "Gerando o vídeo em segundo plano…", video_started_body: "Você pode continuar navegando.",
  video_preview: "Ouvindo prévia", download: "Baixar vídeo",
  sel_count: "{n} selecionado(s)", decide_multi_hint: "Segure um jogo para selecionar; toque nos outros e escolha a ação. B cancela.",
  view_covers: "Capas", view_spines: "Lombadas", drag_hint: "Segure um jogo e arraste para mudar a ordem.",
  reset: "Reiniciar progresso", reset_title: "Reiniciar progresso?",
  reset_desc: "Apaga estados, conquistas, tempos do HLTB e jogos adicionados à mão, e lê a Steam de novo. Metas, idioma e avaliações escritas ficam.",
  reset_ok: "Reiniciar", reset_done: "Progresso reiniciado",
  rib_steam: "Steam", rib_switch: "Switch", rib_playstation: "PlayStation", rib_xbox: "Xbox",
  rib_emulator: "Emulador", rib_other: "Outra",
  win_platform: "Plataforma", win_close: "Fechar", status_on: "{status} em {date}",
  help: "Ajuda", open_game: "Abrir jogo",
  conf_help_1: "É o quanto o plugin precisa ter de certeza para sugerir ★ Zerei em \"Para decidir\". Ele compara suas horas na Steam com o tempo da história principal no HLTB: perto de 95% do tempo da história dá uns 50%, bem acima disso a confiança sobe, e jogos tocados há pouco tempo perdem um pouco (podem estar em andamento).",
  conf_help_2: "Valor maior (90%): poucas sugestões, mais certas. Valor menor (50%): mais sugestões, com mais chance de errar. Jogos sem tempo no HLTB não entram nessa conta.",
  conf_help_3: "É só uma sugestão: você sempre escolhe o estado de cada jogo.",
  add_status: "Estado inicial", added_ok: "Jogo adicionado", add_error: "Não foi possível adicionar",
  video_locked_title: "Vídeo bloqueado", video_locked: "Complete o Postar para liberar o vídeo ({n}/{total})",
  video_ready: "Postar completo: vídeo liberado", video_webm_warn: "Este aparelho gravou em WebM, não em MP4",
  cover_btn: "Capa", cover_title: "Capa do jogo", cover_query: "Buscar capa por nome", cover_key: "Chave da API do SteamGridDB",
  cover_key_help: "Crie uma chave grátis em steamgriddb.com (Preferências > API) e cole aqui.",
  cover_change_key: "Trocar chave", cover_loading: "Buscando capas…", cover_none: "Nenhuma capa encontrada. Tente outro nome.",
  cover_bad_key: "Chave inválida. Confira e salve de novo.", cover_error: "Falha ao buscar capas: {msg}",
  cover_found: "Capas de {game}", cover_pick: "Escolha a capa", cover_remove: "Voltar à capa da Steam", cover_applied: "Capa atualizada",
  videos_manage: "Gerenciar vídeos", videos_empty: "Nenhum vídeo salvo em Vídeos/Minha Estante.", videos_total: "{n} vídeo(s) · {mb} MB",
  videos_delete: "Apagar", videos_delete_title: "Apagar vídeo?", videos_delete_desc: "\"{name}\" será apagado do aparelho.",
  video_name_label: "Nome nos créditos",
  done_label: "Zerados", games_count: "{n} jogos", view_side: "Lado", video_play: "Ver", video_pause: "Pausar", video_loading: "Carregando vídeo… {p}%", video_too_big: "Vídeo grande demais para o preview.",
  view_mode: "Modo de Visualização", view_now: "Visualização: {v}", actions_title: "Ações", settings_title: "Ajustes", search_game: "Buscar jogo...", games_word: "Jogos",
  video_theme: "Tema de fundo", th_classico: "Clássico", th_espaco: "Crawl espacial", th_neon: "Neon retrô", th_matrix: "Código verde", chart_title: "Horas jogadas", chart_total: "Total", chart_avg: "Média", chart_peak: "Pico", chart_empty: "Sem horas registradas ainda. O gráfico enche a cada sessão de jogo.", top_games: "Mais jogados", strip_title: "Jogos do período", strip_empty: "Nenhum jogo aqui.", per_day: "/dia", per_month: "/mês", now_playing: "Jogando agora", panel_title: "Painel", panel_edit: "Editar", panel_done: "Concluir", panel_add: "Adicionar widget", panel_reset: "Restaurar padrão", panel_none: "Todos os widgets já estão no painel.", open_panel: "Abrir visão geral", w_goal: "Meta", w_status: "Status dos jogos", w_resize: "Tamanho", w_remove: "Remover", w_left: "Mover antes", w_right: "Mover depois", th_aurora: "Aurora", th_pixels: "Pixels 8-bit", th_brasas: "Brasas", th_ondas: "Ondas", next_title: "Meu próximo jogo", next_sub: "{n} em Quero zerar", next_empty: "Adicione jogos ao Quero zerar", next_draw: "Sortear", next_drawing: "Sorteando…", next_again: "Sortear de novo", next_open: "Abrir jogo", chart_ma_day: "Média móvel · 7 dias", chart_ma_month: "Média móvel · 7 meses", chart_bars: "Horas jogadas", videos_widget: "Vídeos", videos_none: "Nenhum vídeo criado ainda.", prev_period: "Período anterior", next_period: "Próximo período", ratio_title: "Relação dos jogos", ratio_games: "jogos", goal_confirm: "Confirmar", video_phone_warn: "Sem ffmpeg no aparelho: o vídeo pode não abrir no celular",
  not_on_shelf: "Fora da estante", hltb_wait: "Buscando tempos…", sign: "by Havok027",

};

const en: Dict = {
  app: "My Shelf", open_shelf: "Open shelf", sync: "Sync with Steam",
  add_game: "Add game", add: "Add", game_name: "Game name", platform: "Platform",
  language: "Language", lang_auto: "Automatic", save: "Save", search: "Search",
  actions: "Set status", remove: "Remove from shelf", sort: "Sort", filter: "Filter", overview: "Overview",
  no_games: "No games here yet.", synced: "Shelf synced",
  synced_body: "{added} new, {updated} updated", sync_none: "Nothing new in the library",
  sync_fail: "Could not read the Steam library",
  sort_manual: "My order", sort_recent: "Recent", sort_az: "A–Z", sort_platform: "Platform",
  filter_all: "All", filter_none: "No status", filter_dropped: "Dropped",
  st_playing: "Playing", st_finished: "Beaten", st_platinum: "Platinum",
  st_queue: "Backlog", st_dropped: "Dropped",
  q_playing: "Playing", q_finished: "Beat it", q_dropped: "Dropped",
  ct_playing: "Playing", ct_finished: "Beaten", ct_platinum: "Platinum",
  ct_queue: "Backlog", ct_dropped: "Dropped",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emulators", plat_other: "Other",
  period_month: "Month", period_year: "Year", period_all: "All",
  goal_month_title: "{month} goal", goal_year_title: "{year} goal", all_time: "All time",
  goal_hint: "Set how many games you want to beat", goal_progress: "{n} of {goal} games",
  set_goal: "Set goal", edit_goal: "Edit goal", goal_label: "Beaten games goal",
  finished_word: "beaten", hours_played: "Hours played", streak: "Streak",
  streak_one: "1 month", streak_many: "{n} months",
  nothing_running: "Nothing in progress", add_to_queue: "Add games to your backlog", confirm_threshold: "Minimum confidence",
  steam_time: "Steam", hltb_main: "Story", hltb_full: "100%", hltb_none: "No HLTB data",
  hltb_loading: "Looking up HLTB…", hltb_fix: "Fix HLTB match", hltb_fetch: "Fetch HLTB times",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Name on HLTB", hltb_id: "HLTB ID",
  hltb_use_id: "Use this ID", hltb_error: "HLTB lookup failed: {msg}",
  hltb_linked: "Linked: {name}", hltb_no_results: "No results.",
  to_decide: "To decide", ct_decide: "To decide", tab_shelf: "Shelf", tab_library: "Library",
  ranking: "Achievements", ranking_empty: "No games with achievements yet.", ranking_row: "{u}/{t} · {pct}%",
  decide_title: "Choose which games go on the shelf. Only platinum games are added automatically.",
  decide_empty: "No games to decide.", decide_ignore: "Ignore", off_shelf: "Take off shelf", decide_suggested: "Suggested",
  reason_hltb: "{h} h of {m} h ({pct}%)", reason_played: "{h} h played", reason_ach: "Achievements {u}/{t}",
  ago_days: "Last played {n} days ago", ago_months: "Last played {n} months ago", ago_years: "Last played {n} years ago",
  mapped: "Mapped", on_shelf: "On shelf", ach_label: "Achievements", never_played: "Never played",
  platinum_auto_title: "Platinum games on the shelf", platinum_auto_body: "{n} game(s) with 100% achievements were added to the shelf",
  lib_empty: "Library is empty. Sync with Steam.",
  post: "Post", save_video: "Save", review_title: "Review", review_multi: "pick as many as you like",
  review_fill: "Fill everything to post", review_copied: "Review copied", review_copied_body: "Paste it in the Steam review and publish.",
  review_copy_fail: "Could not copy",
  video_title: "Credits video", video_music: "Credits music", video_make: "Create video",
  video_recording: "Recording… {pct}%", video_saving: "Saving…", video_saved: "Video saved",
  video_error: "Could not create the video.",
  review_note: "Personal note", review_note_hint: "optional: goes in the post and the credits", review_note_ph: "Write here…",
  st_live: "Live service", q_live: "Live service", ct_live: "Live service", live_tag: "Live service",
  select_many: "Select several", select_cancel: "Cancel", select_filter: "Filter", select_apply: "Select {n}",
  select_clear: "Clear", select_title: "Select by filter", select_hold: "Hold a game to select several.",
  filter_active: "Active filters", filter_none_active: "No filters selected",
  video_started: "Creating the video in the background…", video_started_body: "You can keep browsing.",
  video_preview: "Playing preview", download: "Download video",
  sel_count: "{n} selected", decide_multi_hint: "Hold a game to select it; tap more, then pick an action. B cancels.",
  view_covers: "Covers", view_spines: "Spines", drag_hint: "Hold a game and drag to change the order.",
  reset: "Reset progress", reset_title: "Reset progress?",
  reset_desc: "Clears statuses, achievements, HLTB times and manually added games, then reads Steam again. Goals and language stay.",
  reset_ok: "Reset", reset_done: "Progress reset",
  rib_steam: "Steam", rib_switch: "Switch", rib_playstation: "PlayStation", rib_xbox: "Xbox",
  rib_emulator: "Emulator", rib_other: "Other",
  win_platform: "Platform", win_close: "Close", status_on: "{status} on {date}",
  help: "Help", open_game: "Open game",
  conf_help_1: "How sure the plugin must be before it suggests ★ Finished in \"To decide\". It compares your Steam hours with the main-story time on HLTB: near 95% of the story time is about 50%, well above that confidence rises, and games played very recently lose a bit (they may still be in progress).",
  conf_help_2: "Higher (90%): fewer, more certain suggestions. Lower (50%): more suggestions, more chance of being wrong. Games without an HLTB time are not part of this.",
  conf_help_3: "It is only a suggestion: you always choose each game's state.",
  add_status: "Starting state", added_ok: "Game added", add_error: "Could not add the game",
  video_locked_title: "Video locked", video_locked: "Complete Post to unlock the video ({n}/{total})",
  video_ready: "Post complete: video unlocked", video_webm_warn: "This device recorded WebM, not MP4",
  cover_btn: "Cover", cover_title: "Game cover", cover_query: "Search cover by name", cover_key: "SteamGridDB API key",
  cover_key_help: "Create a free key at steamgriddb.com (Preferences > API) and paste it here.",
  cover_change_key: "Change key", cover_loading: "Searching covers…", cover_none: "No cover found. Try another name.",
  cover_bad_key: "Invalid key. Check it and save again.", cover_error: "Could not search covers: {msg}",
  cover_found: "Covers for {game}", cover_pick: "Pick a cover", cover_remove: "Back to the Steam cover", cover_applied: "Cover updated",
  videos_manage: "Manage videos", videos_empty: "No videos saved in Videos/Minha Estante.", videos_total: "{n} video(s) · {mb} MB",
  videos_delete: "Delete", videos_delete_title: "Delete video?", videos_delete_desc: "\"{name}\" will be deleted from the device.",
  video_name_label: "Name in the credits",
  done_label: "Finished", games_count: "{n} games", view_side: "Side", video_play: "View", video_pause: "Pause", video_loading: "Loading video… {p}%", video_too_big: "Video too large to preview.",
  view_mode: "View mode", view_now: "View: {v}", actions_title: "Actions", settings_title: "Settings", search_game: "Search game...", games_word: "Games",
  video_theme: "Background theme", th_classico: "Classic", th_espaco: "Space crawl", th_neon: "Retro neon", th_matrix: "Green code", chart_title: "Hours played", chart_total: "Total", chart_avg: "Average", chart_peak: "Peak", chart_empty: "No hours logged yet. The chart fills in after each play session.", top_games: "Most played", strip_title: "Games in period", strip_empty: "No games here.", per_day: "/day", per_month: "/mo", now_playing: "Now playing", panel_title: "Dashboard", panel_edit: "Edit", panel_done: "Done", panel_add: "Add widget", panel_reset: "Restore default", panel_none: "All widgets are already on the dashboard.", open_panel: "Open overview", w_goal: "Goal", w_status: "Game status", w_resize: "Size", w_remove: "Remove", w_left: "Move earlier", w_right: "Move later", th_aurora: "Aurora", th_pixels: "8-bit pixels", th_brasas: "Embers", th_ondas: "Waves", next_title: "My next game", next_sub: "{n} in Backlog", next_empty: "Add games to Backlog", next_draw: "Draw", next_drawing: "Drawing…", next_again: "Draw again", next_open: "Open game", chart_ma_day: "Moving avg · 7 days", chart_ma_month: "Moving avg · 7 months", chart_bars: "Hours played", videos_widget: "Videos", videos_none: "No videos created yet.", prev_period: "Previous period", next_period: "Next period", ratio_title: "Games ratio", ratio_games: "games", goal_confirm: "Confirm", video_phone_warn: "No ffmpeg on the device: the video may not open on a phone",
  not_on_shelf: "Not on shelf", hltb_wait: "Looking up times…", sign: "by Havok027",

};

const es: Dict = {
  app: "Mi Estantería", open_shelf: "Abrir estantería", sync: "Sincronizar con Steam",
  add_game: "Añadir juego", add: "Añadir", game_name: "Nombre del juego", platform: "Plataforma",
  language: "Idioma", lang_auto: "Automático", save: "Guardar", search: "Buscar",
  actions: "Definir estado", remove: "Quitar de la estantería", sort: "Orden", filter: "Filtro", overview: "Resumen",
  no_games: "Aún no hay juegos aquí.", synced: "Estantería sincronizada",
  synced_body: "{added} nuevos, {updated} actualizados", sync_none: "Nada nuevo en la biblioteca",
  sync_fail: "No se pudo leer la biblioteca de Steam",
  sort_manual: "Mi orden", sort_recent: "Recientes", sort_az: "A–Z", sort_platform: "Plataforma",
  filter_all: "Todos", filter_none: "Sin estado", filter_dropped: "Abandonados",
  st_playing: "Jugando", st_finished: "Terminado", st_platinum: "Platino",
  st_queue: "Pendiente", st_dropped: "Abandonado",
  q_playing: "Jugando", q_finished: "Terminé", q_dropped: "Abandoné",
  ct_playing: "Jugando", ct_finished: "Terminados", ct_platinum: "Platinos",
  ct_queue: "Pendientes", ct_dropped: "Abandonados",
  plat_steam: "Steam", plat_switch: "Switch", plat_playstation: "PlayStation",
  plat_xbox: "Xbox", plat_emulator: "Emuladores", plat_other: "Otras",
  period_month: "Mes", period_year: "Año", period_all: "Todo",
  goal_month_title: "Meta de {month}", goal_year_title: "Meta de {year}", all_time: "Todo el tiempo",
  goal_hint: "Define cuántos juegos quieres terminar", goal_progress: "{n} de {goal} juegos",
  set_goal: "Definir meta", edit_goal: "Editar meta", goal_label: "Meta de juegos terminados",
  finished_word: "terminados", hours_played: "Horas jugadas", streak: "Racha",
  streak_one: "1 mes", streak_many: "{n} meses",
  nothing_running: "Nada en curso", add_to_queue: "Añade juegos a Pendientes", confirm_threshold: "Confianza mínima",
  steam_time: "Steam", hltb_main: "Historia", hltb_full: "100%", hltb_none: "Sin datos en HLTB",
  hltb_loading: "Buscando en HLTB…", hltb_fix: "Corregir HLTB", hltb_fetch: "Buscar tiempos en HLTB",
  hltb_progress: "HLTB: {done}/{total}", hltb_query: "Nombre en HLTB", hltb_id: "ID de HLTB",
  hltb_use_id: "Usar este ID", hltb_error: "Error al consultar HLTB: {msg}",
  hltb_linked: "Vinculado: {name}", hltb_no_results: "Sin resultados.",
  to_decide: "Por decidir", ct_decide: "Por decidir", tab_shelf: "Estantería", tab_library: "Biblioteca",
  ranking: "Logros", ranking_empty: "Aún no hay juegos con logros.", ranking_row: "{u}/{t} · {pct}%",
  decide_title: "Elige qué juegos van a la estantería. Solo los platino entran solos.",
  decide_empty: "No hay juegos por decidir.", decide_ignore: "Ignorar", off_shelf: "Sacar de la estantería", decide_suggested: "Sugerido",
  reason_hltb: "{h} h de {m} h ({pct}%)", reason_played: "{h} h jugadas", reason_ach: "Logros {u}/{t}",
  ago_days: "Última vez hace {n} días", ago_months: "Última vez hace {n} meses", ago_years: "Última vez hace {n} años",
  mapped: "Mapeados", on_shelf: "En la estantería", ach_label: "Logros", never_played: "Nunca jugado",
  platinum_auto_title: "Platinos en la estantería", platinum_auto_body: "{n} juego(s) con 100% de logros entraron en la estantería",
  lib_empty: "Biblioteca vacía. Sincroniza con Steam.",
  post: "Publicar", save_video: "Guardar", review_title: "Reseña", review_multi: "marca las que quieras",
  review_fill: "Completa todo para publicar", review_copied: "Reseña copiada", review_copied_body: "Pégala en la reseña de Steam y publica.",
  review_copy_fail: "No se pudo copiar",
  video_title: "Vídeo de créditos", video_music: "Música de los créditos", video_make: "Crear vídeo",
  video_recording: "Grabando… {pct}%", video_saving: "Guardando…", video_saved: "Vídeo guardado",
  video_error: "No se pudo crear el vídeo.",
  review_note: "Nota personal", review_note_hint: "opcional: va en la publicación y en los créditos", review_note_ph: "Escribe aquí…",
  st_live: "Live service", q_live: "Live service", ct_live: "Live service", live_tag: "Live service",
  select_many: "Seleccionar varios", select_cancel: "Cancelar", select_filter: "Filtro", select_apply: "Seleccionar {n}",
  select_clear: "Limpiar", select_title: "Seleccionar por filtro", select_hold: "Mantén un juego para seleccionar varios.",
  filter_active: "Filtros activos", filter_none_active: "Ningún filtro marcado",
  video_started: "Creando el vídeo en segundo plano…", video_started_body: "Puedes seguir navegando.",
  video_preview: "Reproduciendo vista previa", download: "Descargar vídeo",
  sel_count: "{n} seleccionado(s)", decide_multi_hint: "Mantén un juego para seleccionarlo; toca otros y elige la acción. B cancela.",
  view_covers: "Portadas", view_spines: "Lomos", drag_hint: "Mantén pulsado un juego y arrastra para cambiar el orden.",
  reset: "Reiniciar progreso", reset_title: "¿Reiniciar progreso?",
  reset_desc: "Borra estados, logros, tiempos de HLTB y juegos añadidos a mano, y vuelve a leer Steam. Metas e idioma se mantienen.",
  reset_ok: "Reiniciar", reset_done: "Progreso reiniciado",
  rib_steam: "Steam", rib_switch: "Switch", rib_playstation: "PlayStation", rib_xbox: "Xbox",
  rib_emulator: "Emulador", rib_other: "Otra",
  win_platform: "Plataforma", win_close: "Cerrar", status_on: "{status} el {date}",
  help: "Ayuda", open_game: "Abrir juego",
  conf_help_1: "Cuánta certeza necesita el plugin para sugerir ★ Terminado en \"Por decidir\". Compara tus horas en Steam con el tiempo de la historia principal en HLTB: cerca del 95% del tiempo de la historia da un 50%, muy por encima sube la confianza, y los juegos jugados hace poco pierden un poco (pueden seguir en curso).",
  conf_help_2: "Más alto (90%): pocas sugerencias, más seguras. Más bajo (50%): más sugerencias, con más riesgo de error. Los juegos sin tiempo en HLTB no entran en este cálculo.",
  conf_help_3: "Es solo una sugerencia: tú eliges siempre el estado de cada juego.",
  add_status: "Estado inicial", added_ok: "Juego añadido", add_error: "No se pudo añadir el juego",
  video_locked_title: "Vídeo bloqueado", video_locked: "Completa Publicar para liberar el vídeo ({n}/{total})",
  video_ready: "Publicar completo: vídeo liberado", video_webm_warn: "Este dispositivo grabó en WebM, no en MP4",
  cover_btn: "Portada", cover_title: "Portada del juego", cover_query: "Buscar portada por nombre", cover_key: "Clave de API de SteamGridDB",
  cover_key_help: "Crea una clave gratis en steamgriddb.com (Preferencias > API) y pégala aquí.",
  cover_change_key: "Cambiar clave", cover_loading: "Buscando portadas…", cover_none: "No se encontró portada. Prueba otro nombre.",
  cover_bad_key: "Clave inválida. Revísala y guarda de nuevo.", cover_error: "No se pudo buscar portadas: {msg}",
  cover_found: "Portadas de {game}", cover_pick: "Elige la portada", cover_remove: "Volver a la portada de Steam", cover_applied: "Portada actualizada",
  videos_manage: "Gestionar vídeos", videos_empty: "No hay vídeos en Vídeos/Minha Estante.", videos_total: "{n} vídeo(s) · {mb} MB",
  videos_delete: "Borrar", videos_delete_title: "¿Borrar vídeo?", videos_delete_desc: "\"{name}\" se borrará del dispositivo.",
  video_name_label: "Nombre en los créditos",
  done_label: "Terminados", games_count: "{n} juegos", view_side: "Lado", video_play: "Ver", video_pause: "Pausa", video_loading: "Cargando vídeo… {p}%", video_too_big: "Vídeo demasiado grande para la vista previa.",
  view_mode: "Modo de vista", view_now: "Vista: {v}", actions_title: "Acciones", settings_title: "Ajustes", search_game: "Buscar juego...", games_word: "Juegos",
  video_theme: "Tema de fondo", th_classico: "Clásico", th_espaco: "Crawl espacial", th_neon: "Neón retro", th_matrix: "Código verde", chart_title: "Horas jugadas", chart_total: "Total", chart_avg: "Promedio", chart_peak: "Pico", chart_empty: "Aún no hay horas registradas. El gráfico se llena con cada sesión de juego.", top_games: "Más jugados", strip_title: "Juegos del período", strip_empty: "Ningún juego aquí.", per_day: "/día", per_month: "/mes", now_playing: "Jugando ahora", panel_title: "Panel", panel_edit: "Editar", panel_done: "Listo", panel_add: "Añadir widget", panel_reset: "Restaurar predeterminado", panel_none: "Todos los widgets ya están en el panel.", open_panel: "Abrir resumen", w_goal: "Meta", w_status: "Estado de los juegos", w_resize: "Tamaño", w_remove: "Quitar", w_left: "Mover antes", w_right: "Mover después", th_aurora: "Aurora", th_pixels: "Píxeles 8-bit", th_brasas: "Brasas", th_ondas: "Olas", next_title: "Mi próximo juego", next_sub: "{n} en Pendientes", next_empty: "Añade juegos a Pendientes", next_draw: "Sortear", next_drawing: "Sorteando…", next_again: "Sortear de nuevo", next_open: "Abrir juego", chart_ma_day: "Media móvil · 7 días", chart_ma_month: "Media móvil · 7 meses", chart_bars: "Horas jugadas", videos_widget: "Vídeos", videos_none: "Aún no hay vídeos.", prev_period: "Período anterior", next_period: "Período siguiente", ratio_title: "Relación de juegos", ratio_games: "juegos", goal_confirm: "Confirmar", video_phone_warn: "Sin ffmpeg en el dispositivo: el vídeo puede no abrir en el móvil",
  not_on_shelf: "Fuera de la estantería", hltb_wait: "Buscando tiempos…", sign: "by Havok027",

};

Object.assign(pt, {
  decide_title: "Escolha quais jogos entram na estante. Sugestões baseadas em tempo e atividade.",
  cover_net: "Sem conexão ou tempo esgotado. Tente de novo.",
  sf_title: "Auto-filtro inteligente",
  sf_playing: "Jogando (ativos)",
  sf_queue: "Quero zerar (<10 dias)",
  sf_dropped: "Desisti (>1 ano parado)",
  rules: "Configurar regras",
  rules_hint: "Zerado e Platinado nunca mudam. Vale na próxima sincronização.",
  rule_playing: "Jogando: 2 h em 7 dias, ou novo já aberto",
  rule_queue: "Quero zerar: novo (<10 dias) sem abrir",
  rule_dropped: "Desisti: sem estado e 1 ano sem abrir",
  badge_new: "Novo",
  bought_ago: "Comprado há {n} dias",
  last_time: "Última vez: {when}",
  no_ach: "Sem conquistas",
  hltb_of: "{h} h de {m} h (HLTB)",
  manage_videos_btn: "Gerenciar vídeos",
  game_state: "Estado do jogo",
  on: "Ligado",
  off: "Desligado",
});
Object.assign(en, {
  decide_title: "Pick which games go to the shelf. Suggestions based on time and activity.",
  cover_net: "No connection or timed out. Try again.",
  sf_title: "Smart auto-filter",
  sf_playing: "Playing (active)",
  sf_queue: "Want to beat (<10 days)",
  sf_dropped: "Dropped (>1 year idle)",
  rules: "Set up rules",
  rules_hint: "Beaten and Platinum never change. Applies on next sync.",
  rule_playing: "Playing: 2 h in 7 days, or new and opened",
  rule_queue: "Want to beat: new (<10 days), unopened",
  rule_dropped: "Dropped: no status, 1 year unopened",
  badge_new: "New",
  bought_ago: "Bought {n} days ago",
  last_time: "Last played: {when}",
  no_ach: "No achievements",
  hltb_of: "{h} h of {m} h (HLTB)",
  manage_videos_btn: "Manage videos",
  game_state: "Game status",
  on: "On",
  off: "Off",
});
Object.assign(es, {
  decide_title: "Elige qué juegos van al estante. Sugerencias según tiempo y actividad.",
  cover_net: "Sin conexión o tiempo agotado. Inténtalo de nuevo.",
  sf_title: "Autofiltro inteligente",
  sf_playing: "Jugando (activos)",
  sf_queue: "Quiero terminar (<10 días)",
  sf_dropped: "Abandoné (>1 año parado)",
  rules: "Configurar reglas",
  rules_hint: "Terminado y Platino nunca cambian. Se aplica en la próxima sincronización.",
  rule_playing: "Jugando: 2 h en 7 días, o nuevo ya abierto",
  rule_queue: "Quiero terminar: nuevo (<10 días) sin abrir",
  rule_dropped: "Abandoné: sin estado y 1 año sin abrir",
  badge_new: "Nuevo",
  bought_ago: "Comprado hace {n} días",
  last_time: "Última vez: {when}",
  no_ach: "Sin logros",
  hltb_of: "{h} h de {m} h (HLTB)",
  manage_videos_btn: "Gestionar vídeos",
  game_state: "Estado del juego",
  on: "Activado",
  off: "Desactivado",
});

Object.assign(pt, {
  cover_sub: "Busca de capas · SteamGridDB / Steam CDN",
  cover_tab: "Buscar capa",
  api_ok: "API conectada (600x900)",
  api_error: "Erro na API do SteamGridDB.",
  cover_short: "Digite ao menos 3 letras.",
  cover_steam: "Steam CDN (padrão)",
  cover_count: "{game} · {n} capas",
  cover_apply: "Aplicar capa selecionada",
  cover_other: "Buscar outro jogo",
  cover_offline: "Baixar para offline",
  cover_cached: "Capa salva para uso offline.",
  cover_zoom: "Ver ampliado",
});
Object.assign(en, {
  cover_sub: "Cover search · SteamGridDB / Steam CDN",
  cover_tab: "Find cover",
  api_ok: "API connected (600x900)",
  api_error: "SteamGridDB API error.",
  cover_short: "Type at least 3 letters.",
  cover_steam: "Steam CDN (default)",
  cover_count: "{game} · {n} covers",
  cover_apply: "Apply selected cover",
  cover_other: "Search another game",
  cover_offline: "Save for offline",
  cover_cached: "Cover saved for offline use.",
  cover_zoom: "Enlarge",
});
Object.assign(es, {
  cover_sub: "Búsqueda de portadas · SteamGridDB / Steam CDN",
  cover_tab: "Buscar portada",
  api_ok: "API conectada (600x900)",
  api_error: "Error en la API de SteamGridDB.",
  cover_short: "Escribe al menos 3 letras.",
  cover_steam: "Steam CDN (predeterminada)",
  cover_count: "{game} · {n} portadas",
  cover_apply: "Aplicar portada",
  cover_other: "Buscar otro juego",
  cover_offline: "Guardar sin conexión",
  cover_cached: "Portada guardada sin conexión.",
  cover_zoom: "Ampliar",
});

Object.assign(pt, { th_neve: "Neve", th_vagalumes: "Vagalumes", th_hiper: "Hiperespaço", th_confete: "Confete" });
Object.assign(en, { th_neve: "Snow", th_vagalumes: "Fireflies", th_hiper: "Hyperspace", th_confete: "Confetti" });
Object.assign(es, { th_neve: "Nieve", th_vagalumes: "Luciérnagas", th_hiper: "Hiperespacio", th_confete: "Confeti" });

Object.assign(pt, {
  suggested: "Sugeridos",
  sf_finished: "Zerei",
  rules_hint: "Zerado e Platinado nunca mudam. Sugestões não movem jogos.",
  rule_playing: "Automático · Jogando: 2 h em 7 dias, ou novo já aberto",
  rule_queue: "Automático · Quero zerar: novo sem abrir",
  rule_finished: "Sugerir Zerei: horas perto da história (HLTB)",
  rule_ach: "Sugerir Zerei: 85% ou mais das conquistas",
  rule_dropped: "Sugerir Desisti: menos de 7 h e 1 ano sem abrir",
  rule_quick: "Sugerir Desisti: menos de 2 h e 6 meses sem abrir",
});
Object.assign(en, {
  suggested: "Suggested",
  sf_finished: "Beaten",
  rules_hint: "Beaten and Platinum never change. Suggestions never move games.",
  rule_playing: "Automatic · Playing: 2 h in 7 days, or new and opened",
  rule_queue: "Automatic · Want to beat: new, unopened",
  rule_finished: "Suggest Beaten: hours near story length (HLTB)",
  rule_ach: "Suggest Beaten: 85% or more achievements",
  rule_dropped: "Suggest Dropped: under 7 h and 1 year unopened",
  rule_quick: "Suggest Dropped: under 2 h and 6 months unopened",
});
Object.assign(es, {
  suggested: "Sugeridos",
  sf_finished: "Terminado",
  rules_hint: "Terminado y Platino nunca cambian. Las sugerencias no mueven juegos.",
  rule_playing: "Automático · Jugando: 2 h en 7 días, o nuevo ya abierto",
  rule_queue: "Automático · Quiero terminar: nuevo sin abrir",
  rule_finished: "Sugerir Terminado: horas cerca de la historia (HLTB)",
  rule_ach: "Sugerir Terminado: 85% o más de logros",
  rule_dropped: "Sugerir Abandoné: menos de 7 h y 1 año sin abrir",
  rule_quick: "Sugerir Abandoné: menos de 2 h y 6 meses sin abrir",
});

Object.assign(pt, { egg_title: "Acordo fechado!", egg_text: "A ideia foi do pato. O pinguim faz a versão para o Legion Go S.", egg_alt: "Um pato e um pinguim apertando as mãos" });
Object.assign(en, { egg_title: "Deal!", egg_text: "The duck had the idea. The penguin builds the Legion Go S version.", egg_alt: "A duck and a penguin shaking hands" });
Object.assign(es, { egg_title: "¡Trato hecho!", egg_text: "La idea fue del pato. El pingüino hace la versión para Legion Go S.", egg_alt: "Un pato y un pingüino dándose la mano" });

Object.assign(pt, {
  expand: "Expandir",
  styles_title: "Estilos de jogo",
  styles_empty: "Ainda sem dados de gênero neste período.",
  styles_cover: "{n} de {total} jogos com gênero identificado",
  styles_rate: "Conclusão: {n}% (zerados ÷ zerados + desisti)",
  gs_finished: "Zerados",
  gs_playing: "Jogando",
  gs_dropped: "Desisti",
  gs_played: "Outros",
  by_hours: "Por horas",
  by_games: "Por jogos",
  hours_hint: "Toque numa barra para ver o dia ou mês, e num jogo para filtrar.",
  recap_btn: "Recap anual",
  recap_numbers: "{p} platinados · {f} zerados · {h} h",
  recap_styles: "Seus estilos",
  recap_end: "Que venha {year}!",
  recap_create: "Criar vídeo",
  recap_empty: "Sem jogos neste ano",
});
Object.assign(en, {
  expand: "Expand",
  styles_title: "Game styles",
  styles_empty: "No genre data for this period yet.",
  styles_cover: "{n} of {total} games with a genre",
  styles_rate: "Completion: {n}% (beaten ÷ beaten + dropped)",
  gs_finished: "Beaten",
  gs_playing: "Playing",
  gs_dropped: "Dropped",
  gs_played: "Other",
  by_hours: "By hours",
  by_games: "By games",
  hours_hint: "Tap a bar to see that day or month, and a game to filter.",
  recap_btn: "Year recap",
  recap_numbers: "{p} platinum · {f} beaten · {h} h",
  recap_styles: "Your styles",
  recap_end: "Bring on {year}!",
  recap_create: "Create video",
  recap_empty: "No games this year",
});
Object.assign(es, {
  expand: "Ampliar",
  styles_title: "Estilos de juego",
  styles_empty: "Aún no hay datos de género en este período.",
  styles_cover: "{n} de {total} juegos con género",
  styles_rate: "Finalización: {n}% (terminados ÷ terminados + abandonados)",
  gs_finished: "Terminados",
  gs_playing: "Jugando",
  gs_dropped: "Abandonados",
  gs_played: "Otros",
  by_hours: "Por horas",
  by_games: "Por juegos",
  hours_hint: "Toca una barra para ver el día o mes, y un juego para filtrar.",
  recap_btn: "Resumen anual",
  recap_numbers: "{p} platinos · {f} terminados · {h} h",
  recap_styles: "Tus estilos",
  recap_end: "¡A por {year}!",
  recap_create: "Crear vídeo",
  recap_empty: "Sin juegos este año",
});

Object.assign(pt, {
  th_sakura: "Sakura", th_chuva: "Chuva neon", th_bolhas: "Bolhas", th_pulso: "Pulso", th_cometas: "Cometas", th_fogos: "Fogos", th_relampago: "Relâmpago", th_grade: "Grade retrô", decide_empty_sub: "Sua estante está atualizada ou não há novas sugestões.", sync_btn: "Sincronizar com a Steam",
  gs_queue: "Quero zerar", empty_in: "Nada em {p}.", day_word: "Dia",
  hours_unknown: "Antes do reinício", n_game_one: "{n} jogo", n_game_many: "{n} jogos",
  hl_played: "Mais jogado", hl_done: "Maior conclusão", hl_drop: "Mais desistidos",
  hl_done_sub: "{n}% concluídos · {h}", hl_drop_sub: "{n} desistidos · {h}",
  styles_list: "Gêneros e estilos", styles_detail: "Detalhes: {name}", styles_total: "Total: {h} jogadas · {n}",
  styles_rate2: "Conclusão: {n}% ({f} zerados de {c} concluídos/desistidos)", styles_norate: "Ainda sem zerados ou desistidos neste estilo.",
  risk_line: "Risco de abandono: {lvl} ({n}% desistência)", risk_none: "Sem base para medir o abandono", risk_low: "Baixo", risk_mid: "Médio", risk_high: "Alto",
  adv_avoid: "Evite comprar: você costuma desistir deste estilo", adv_careful: "Só em promoção: a desistência é considerável",
  adv_good: "Boa aposta: você costuma zerar este estilo", adv_neutral: "Poucos dados para decidir a compra",
  styles_interest: "Interesse: {q} na fila · {p} jogando", styles_top: "Principais jogos ({name})",
  recap_year: "Ano", recap_year_of: "Ano de {year}", recap_top: "Principais jogos de {year}", recap_played: "jogadas",
  recap_goal: "Meta de zerados: {n}/{goal} ({pct}%)", recap_nogoal: "Defina a meta do ano na Visão geral", recap_preview: "Preview", recap_making: "Gerando… {pct}%",
});

Object.assign(en, {
  th_sakura: "Sakura", th_chuva: "Neon rain", th_bolhas: "Bubbles", th_pulso: "Pulse", th_cometas: "Comets", th_fogos: "Fireworks", th_relampago: "Lightning", th_grade: "Retro grid", decide_empty_sub: "Your shelf is up to date or there are no new suggestions.", sync_btn: "Sync with Steam",
  gs_queue: "Backlog", empty_in: "Nothing in {p}.", day_word: "Day",
  hours_unknown: "Before reset", n_game_one: "{n} game", n_game_many: "{n} games",
  hl_played: "Most played", hl_done: "Best completion", hl_drop: "Most dropped",
  hl_done_sub: "{n}% completed · {h}", hl_drop_sub: "{n} dropped · {h}",
  styles_list: "Genres and styles", styles_detail: "Details: {name}", styles_total: "Total: {h} played · {n}",
  styles_rate2: "Completion: {n}% ({f} beaten of {c} finished/dropped)", styles_norate: "No beaten or dropped games in this style yet.",
  risk_line: "Drop risk: {lvl} ({n}% dropped)", risk_none: "Not enough data for drop risk", risk_low: "Low", risk_mid: "Medium", risk_high: "High",
  adv_avoid: "Skip it: you usually drop this style", adv_careful: "Only on sale: you drop it quite often",
  adv_good: "Good bet: you usually beat this style", adv_neutral: "Too little data to decide a purchase",
  styles_interest: "Interest: {q} in backlog · {p} playing", styles_top: "Top games ({name})",
  recap_year: "Year", recap_year_of: "Year {year}", recap_top: "Top games of {year}", recap_played: "played",
  recap_goal: "Beaten goal: {n}/{goal} ({pct}%)", recap_nogoal: "Set the yearly goal in Overview", recap_preview: "Preview", recap_making: "Creating… {pct}%",
});

Object.assign(es, {
  th_sakura: "Sakura", th_chuva: "Lluvia neón", th_bolhas: "Burbujas", th_pulso: "Pulso", th_cometas: "Cometas", th_fogos: "Fuegos", th_relampago: "Relámpago", th_grade: "Rejilla retro", decide_empty_sub: "Tu estantería está al día o no hay sugerencias nuevas.", sync_btn: "Sincronizar con Steam",
  gs_queue: "Pendientes", empty_in: "Nada en {p}.", day_word: "Día",
  hours_unknown: "Antes del reinicio", n_game_one: "{n} juego", n_game_many: "{n} juegos",
  hl_played: "Más jugado", hl_done: "Mayor finalización", hl_drop: "Más abandonados",
  hl_done_sub: "{n}% terminados · {h}", hl_drop_sub: "{n} abandonados · {h}",
  styles_list: "Géneros y estilos", styles_detail: "Detalles: {name}", styles_total: "Total: {h} jugadas · {n}",
  styles_rate2: "Finalización: {n}% ({f} terminados de {c} cerrados/abandonados)", styles_norate: "Aún sin terminados ni abandonados en este estilo.",
  risk_line: "Riesgo de abandono: {lvl} ({n}% abandono)", risk_none: "Sin datos para medir el abandono", risk_low: "Bajo", risk_mid: "Medio", risk_high: "Alto",
  adv_avoid: "Evita comprarlo: sueles abandonar este estilo", adv_careful: "Solo en oferta: abandonas bastante",
  adv_good: "Buena apuesta: sueles terminar este estilo", adv_neutral: "Pocos datos para decidir la compra",
  styles_interest: "Interés: {q} pendientes · {p} jugando", styles_top: "Juegos principales ({name})",
  recap_year: "Año", recap_year_of: "Año {year}", recap_top: "Juegos principales de {year}", recap_played: "jugadas",
  recap_goal: "Meta de terminados: {n}/{goal} ({pct}%)", recap_nogoal: "Define la meta del año en Resumen", recap_preview: "Vista previa", recap_making: "Creando… {pct}%",
});

Object.assign(pt, {
  lib_breakdown: "Biblioteca {total} = Estante {shelf} + Desisti {dropped} + Para decidir {decide} + Nunca abertos {auto} + Ignorados {ignored} + Pouco jogados {low} + Nunca jogados {never}. Veja cada grupo no filtro da Biblioteca.",
  restore_ignored: "Restaurar ignorados ({n})",
  grp_decide: "Para decidir", grp_auto: "Nunca abertos (+1 ano)", grp_ignored: "Ignorados", grp_low: "Pouco jogados", grp_never: "Nunca jogados",
  rule_playing: "Jogando: horas jogadas na janela, ou novo já aberto",
  rule_queue: "Quero zerar: novo (comprado há poucos dias) sem abrir",
  rule_dropped: "Desisti: sem estado e muito tempo sem abrir",
  rules_values: "Valores das regras", rules_defaults: "Restaurar padrões",
  rule_p_play_h: "Jogando automático: horas jogadas", rule_p_play_days: "Jogando automático: janela (dias)",
  rule_p_new_days: "Jogo novo: dias desde a compra", rule_p_min_min: "Mínimo para avaliar (minutos jogados)",
  rule_p_drop_days: "Desisti sugerido: dias parado", rule_p_drop_h: "Desisti sugerido: máximo de horas jogadas",
});
Object.assign(en, {
  lib_breakdown: "Library {total} = Shelf {shelf} + Dropped {dropped} + To decide {decide} + Never opened {auto} + Ignored {ignored} + Barely played {low} + Never played {never}. See each group in the Library filter.",
  restore_ignored: "Restore ignored ({n})",
  grp_decide: "To decide", grp_auto: "Never opened (1y+)", grp_ignored: "Ignored", grp_low: "Barely played", grp_never: "Never played",
  rule_playing: "Playing: hours played in the window, or new and opened",
  rule_queue: "Want to finish: new (bought a few days ago) and unopened",
  rule_dropped: "Dropped: no state and unopened for a long time",
  rules_values: "Rule values", rules_defaults: "Restore defaults",
  rule_p_play_h: "Auto Playing: hours played", rule_p_play_days: "Auto Playing: window (days)",
  rule_p_new_days: "New game: days since purchase", rule_p_min_min: "Minimum to evaluate (minutes played)",
  rule_p_drop_days: "Suggested Dropped: days idle", rule_p_drop_h: "Suggested Dropped: max hours played",
});
Object.assign(es, {
  lib_breakdown: "Biblioteca {total} = Estantería {shelf} + Abandoné {dropped} + Por decidir {decide} + Nunca abiertos {auto} + Ignorados {ignored} + Poco jugados {low} + Nunca jugados {never}. Mira cada grupo en el filtro de la Biblioteca.",
  restore_ignored: "Restaurar ignorados ({n})",
  grp_decide: "Por decidir", grp_auto: "Nunca abiertos (+1 año)", grp_ignored: "Ignorados", grp_low: "Poco jugados", grp_never: "Nunca jugados",
  rule_playing: "Jugando: horas jugadas en la ventana, o nuevo ya abierto",
  rule_queue: "Quiero terminar: nuevo (comprado hace pocos días) sin abrir",
  rule_dropped: "Abandoné: sin estado y mucho tiempo sin abrir",
  rules_values: "Valores de las reglas", rules_defaults: "Restaurar valores",
  rule_p_play_h: "Jugando automático: horas jugadas", rule_p_play_days: "Jugando automático: ventana (días)",
  rule_p_new_days: "Juego nuevo: días desde la compra", rule_p_min_min: "Mínimo para evaluar (minutos jugados)",
  rule_p_drop_days: "Abandoné sugerido: días parado", rule_p_drop_h: "Abandoné sugerido: máximo de horas jugadas",
});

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
