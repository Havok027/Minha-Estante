# My Shelf (Minha Estante)

A dynamic game tracker plugin for [Decky Loader](https://decky.xyz) (SteamOS): what you are playing, beat, want to beat and dropped.

Languages: [Português](README.md) · [English](README.en.md) · [Español](README.es.md)

## Features (v0.2.0)
- Incremental Steam library sync (on demand and event-driven, debounced).
- Overview: monthly/yearly goal, hours, streak, current game and counters.
- HowLongToBeat times (story and 100%) fetched in the background with cache and offline use; manual fix by name or ID.
- "To confirm": suggests games you probably beat; you decide, nothing is marked automatically.
- Quick access panel with the running game and colored buttons (Playing, Beat it, Dropped, Platinum).
- Shelf with covers, one tab per platform (L1/R1), X sorts, Y filters.
- Manual entries for other platforms. UI in Portuguese, English and Spanish.

## Development
```
pnpm i
pnpm build
pnpm test
```

## Roadmap
Cartridge animation, timeline, graveyard, Hall of Fame and JSON backup.
