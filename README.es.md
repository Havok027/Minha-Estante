# Mi Estantería (Minha Estante)

Plugin de seguimiento dinámico de juegos para [Decky Loader](https://decky.xyz) (SteamOS): qué estás jugando, qué terminaste, qué quieres terminar y qué abandonaste.

Idiomas: [Português](README.md) · [English](README.en.md) · [Español](README.es.md)

## Funciones (v0.2.0)
- Sincronización incremental de la biblioteca de Steam (bajo demanda y por evento, con debounce).
- Resumen: meta del mes/año, horas, racha, juego en curso y contadores.
- Tiempos de HowLongToBeat (historia y 100%) en segundo plano, con caché y uso sin conexión; corrección manual por nombre o ID.
- "Por confirmar": sugiere juegos que probablemente terminaste; tú decides, nada se marca automáticamente.
- Panel rápido con el juego abierto y botones de colores (Jugando, Terminé, Abandoné, Platino).
- Estantería con carátulas, una pestaña por plataforma (L1/R1), X ordena, Y filtra.
- Juegos manuales para otras plataformas. Interfaz en Português, English y Español.

## Desarrollo
```
pnpm i
pnpm build
pnpm test
```

## Hoja de ruta
Animación de cartucho, línea de tiempo, cementerio, Salón de la Fama y copia JSON.
