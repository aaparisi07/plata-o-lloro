# Sprites

## Mapa: `personajes/<id>.png`
Hojas definitivas estilo Rojo Fuego (fuentes en `assets_src/personajes/`, ver `assets_src/README.md`).

| Archivo | Tamaño | Contenido |
|---|---|---|
| `personajes/<id>.png` | 48×128 | 3 columnas × 4 filas de 16×32 |
| `personajes/borja.png` | 72×192 | lo mismo, en fotogramas de 24×48 (Borja es más grande) |
| `personajes48/lobo.png` | 144×192 | lo mismo, en fotogramas de 48×48: el lobo con el carro delante (choca como 1 casilla) |
| `personajes/carrito.png` | 16×64 | el carrito de Joseja: 4 fotogramas de 16×16 |

- Filas, de arriba abajo: **abajo, izquierda, derecha, arriba**.
- Columnas: **quieto, paso 1, paso 2**. Al andar se reproduce quieto → paso 1 → quieto → paso 2.
- Todos se colocan apoyados por los pies (origen 0,5, 1) en la casilla en la que están.
- El carrito va siempre una casilla por delante de Joseja, hacia donde mira.

El juego carga la hoja nueva de cada id de `src/data/characters.json` y `src/data/npcs.json > looks` que la tenga
(la lista sale sola de la carpeta: `virtual:personajes` en `vite.config.js`). Los que aún no tienen hoja nueva usan
su placeholder `<id>_mapa.png` (96×128, fotogramas de 32×32, mismo orden de filas y columnas). Ahora mismo solo
queda el **conductor** del bus fallero.

## Combate
| Archivo | Tamaño | Contenido |
|---|---|---|
| `<id>_frente.png` | 96×96 | Combate, de frente |
| `<id>_espalda.png` | 96×96 | Combate, de espaldas |

Recuerda: las fotos reales solo en `public/assets/fotos/` y solo para los combates.
