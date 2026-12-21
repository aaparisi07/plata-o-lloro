# Sprites

Ahora mismo son placeholders generados con `npm run placeholders` (los mismos muñecos del prototipo).
Para poner los definitivos basta con sustituir el PNG con el mismo nombre y tamaño; no hay que tocar código.

| Archivo | Tamaño | Contenido |
|---|---|---|
| `<id>_mapa.png` | 96×128 | Hoja del mapa: 4 filas × 3 fotogramas de 32×32 |
| `<id>_frente.png` | 96×96 | Combate, de frente |
| `<id>_espalda.png` | 96×96 | Combate, de espaldas |

Filas de la hoja del mapa, de arriba abajo: **abajo, izquierda, derecha, arriba**.
Columnas: **paso 1, quieto, paso 2** (el orden habitual de las hojas de RPG). Al andar se reproduce 1-2-3-2.
En el mapa los pies del personaje se apoyan en la parte de abajo de su casilla de 16×16, así que el sprite sobresale hacia arriba, como en Blanco/Negro.

Los `<id>` son los de `src/data/characters.json` (alex, alvarito, ra, villa, juan, cis, joseja, gregor, javi, felix)
y los NPC de `src/data/npcs.json > looks` (erika, fu, marz), que solo tienen hoja de mapa.

Recuerda: nada de fotos reales en el repo, que es público.
