## v0.1.0

- Primeira versão: esqueleto do plugin (Decky Loader, React/TypeScript + backend Python assíncrono).
- Sincronização incremental da biblioteca Steam (appid, nome, tempo de jogo, último jogado), sob demanda e por evento, com debounce.
- Estante em modo Capas, com abas por plataforma (L1/R1), selo, cor e contagem, e capas da Steam com fallback (header e placeholder).
- Estados: Jogando, Zerado, Platinado, Quero zerar e Desisti (A abre o menu do jogo). X ordena, Y filtra.
- Jogos de outras plataformas adicionados manualmente.
- Painel no menu rápido com resumo, jogo em andamento, sincronizar, adicionar e idioma.
- Idiomas: Português, English e Español.
- SQLite (WAL) no diretório de settings do plugin, com testes do backend (`pnpm test`).
