# Minha Estante v0.17.9

- Configurar regras separado por função, cada parte com título e explicação:
  - Filtro automático (muda o estado sozinho): Jogando e Quero zerar, horas e janela do Jogando, dias de jogo novo.
  - Sugestões de Para decidir (só sugere): Zerei (HLTB e conquistas), Desisti e Desisti rápido, mínimo para avaliar, dias parado e horas máximas.
- Em Para decidir, "Configurar regras" mostra só as sugestões; na Visão geral mostra as duas partes.
- "Jogo novo" agora tem valor próprio em cada parte (padrão 15 dias): um para o estado automático e outro para a entrada em Para decidir.
- Guia prático em cada parte, com exemplos que usam os seus valores atuais.
- Cada parte tem "Restaurar padrões"; "Restaurar ignorados" fica em Para decidir.
- Testes: `test_v0179.py` e `v0179.test.cjs`.
