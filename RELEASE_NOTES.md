## v0.2.0

- Tempos do HowLongToBeat (história principal e 100%/platina) para os jogos da Steam, buscados em segundo plano, com cache longo, limite de requisições, novas tentativas e funcionamento offline.
- Correção manual do vínculo com o HLTB: busca por nome ou ID do HLTB.
- Nova aba "Para confirmar": jogos que provavelmente foram zerados, com o motivo (ex.: "42 h de 40 h, 92%"). Você escolhe Zerei ou Ainda não; nada é marcado sozinho. A confiança mínima é configurável.
- Nova "Visão geral" no estilo do app Android: meta (mês/ano), horas jogadas, sequência de meses, jogo em andamento e contadores. Toque em um contador para filtrar a estante.
- Ao abrir um jogo e abrir o plugin, o menu rápido mostra a tela do jogo com tempos e botões coloridos: Jogando (azul), Zerei (verde), Desisti (vermelho) e Platinado (platina).
- Código dividido em módulos (banco, HLTB, estimativa, estatísticas e tarefas) com testes.
