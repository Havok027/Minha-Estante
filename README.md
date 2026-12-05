# Minha Estante

Plugin marcador dinâmico de jogos para o [Decky Loader](https://decky.xyz) (SteamOS): o que você está jogando, zerou, quer zerar e largou.

Idiomas: [Português](README.md) · [English](README.en.md) · [Español](README.es.md)

## Recursos (v0.2.0)
- Sincronização incremental da biblioteca Steam (sob demanda e por evento, com debounce).
- Visão geral: meta do mês/ano, horas, sequência, jogo em andamento e contadores.
- Tempos do HowLongToBeat (história e 100%) em segundo plano, com cache e uso offline; correção manual por nome ou ID.
- "Para confirmar": sugere jogos que provavelmente você zerou; você decide, nada é marcado sozinho.
- Menu rápido com a tela do jogo aberto e botões coloridos (Jogando, Zerei, Desisti, Platinado).
- Estante com capas, uma aba por plataforma (L1/R1), X ordena, Y filtra.
- Jogos manuais para outras plataformas. Interface em Português, English e Español.

## Desenvolvimento
```
pnpm i
pnpm build
pnpm test
```

## Roteiro
Animação de cartucho, linha do tempo, cemitério, Hall da Fama e backup em JSON.
