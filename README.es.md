# Mi Estantería (Minha Estante)

Plugin de seguimiento dinámico de juegos para [Decky Loader](https://decky.xyz) (SteamOS): qué estás jugando, qué terminaste, qué quieres terminar y qué abandonaste.

Idiomas: [English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

## Funciones (v0.1.0)
- Sincronización incremental de la biblioteca de Steam (bajo demanda y por evento, con debounce).
- Estantería con carátulas, una pestaña por plataforma (cambia con L1/R1), insignia, color y conteo.
- Estados: Jugando, Terminado, Platino, Pendiente, Abandonado. A abre el menú del juego, X ordena, Y filtra.
- Juegos manuales para otras plataformas (Switch, PlayStation, Xbox, emuladores).
- Panel en el menú rápido con resumen y juego en curso.
- Interfaz en Português, English y Español.

## Desarrollo
```
pnpm i
pnpm build
pnpm test
```

## Hoja de ruta
Estimación con HowLongToBeat, animación de cartucho, meta anual, línea de tiempo, cementerio y copia de seguridad JSON.
