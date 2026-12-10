# Minha Estante v0.17.11

**Live service virou um estado próprio**
- Mesma lógica de Zerei (fica na coleção até você remover), mas com identidade própria: cor ciano, ícone ♾️ e contagem separada no Painel, no menu rápido, nos filtros, nos gráficos de horas, no Recap e nos vídeos.
- Zerei e Live service são exclusivos: jogo zerado não é live service (ex.: Monster Hunter Wilds tem campanha; Hunt: Showdown não).
- Live service platinado continua Live service, com efeito de brilho no card e um selo 🏆 discreto.
- Quem estava em Jogando ou Quero zerar e era live service passou para o novo estado. Zerei, Platinado e Desisti ficam como estavam.

**Detecção por tags da Steam**
- Sugere Live service quando o jogo é MMO, ou tem PvP e não tem a tag "Um jogador". Campanha com co-op ou multiplayer, e jogo só co-op sem PvP, não são sugeridos.
- Nada entra na coleção sem você aprovar: o Jogando automático ignora quem parece live service (ele aparece na Sala de decisão com a sugestão) e espera as tags do jogo serem lidas antes de decidir.
- As tags dos seus jogos são lidas de novo em segundo plano depois da atualização, dos mais jogados para os menos.

**Sala de decisão (antiga Para decidir)**
- Jogo que já tem estado, inclusive os movidos pelo filtro automático, não aparece mais.
- O filtro não reseta mais ao aplicar: ele continua com o que sobrou e só some quando você cancela ou quando as opções dele acabam.
- Novo botão "Selecionar todos" (vira "Limpar seleção").

**Abas com nome novo:** Painel, Sala de decisão, Minha coleção e Baú.

**Horas e reinício**
- Gráfico de horas mostra a parte de Live service em ciano, com o total dela na legenda; o ranking marca os jogos live.
- Novo botão "Reiniciar tudo (zerar horas)" nos Ajustes: apaga também o histórico de horas. A Steam não informa o dia de cada hora, então não existe retroativo: o plugin volta a anotar nas próximas sessões. "Reiniciar progresso" continua guardando as horas.

**Menu rápido:** cards espaçados e sem textos cortados; Ajustes (limite de confiança, idioma e os reinícios) numa seção recolhível no fim.

- Testes: `v01711` (backend e código-fonte).
