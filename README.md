# Minha Estante

Plugin marcador dinâmico de jogos para o [Decky Loader](https://decky.xyz) (SteamOS): o que você está jogando, zerou, quer zerar e largou.

Idiomas: [Português](README.md) · [English](README.en.md) · [Español](README.es.md)

## Recursos (v0.3.0)
- Mapeia toda a biblioteca Steam (tempo de jogo, último jogado e conquistas); só entra na estante o que você escolher.
- "Para decidir": cards com horas x tempo do HowLongToBeat, conquistas e última vez jogado, com sugestão (★). Você escolhe Jogando, Zerei, Desisti ou Quero zerar.
- Conquistas: ranking por percentual; 100% das conquistas = platinado = zerado, e entra sozinho na estante.
- Visão geral: meta do mês/ano, horas, sequência, jogo em andamento e contadores.
- Menu rápido com a tela do jogo aberto e botões coloridos (Jogando, Zerei, Desisti, Platinado).
- Estante com capas, uma aba por plataforma (L1/R1), X ordena, Y filtra; Biblioteca com todos os jogos mapeados.
- Jogos manuais para outras plataformas. Interface em Português, English e Español.

## Desenvolvimento
```
pnpm i
pnpm build
pnpm test
```

## Roteiro
Animação de cartucho, linha do tempo, cemitério, Hall da Fama e backup em JSON.
