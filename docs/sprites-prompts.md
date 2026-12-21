# Prompts para los sprites (estilo Pokémon Blanco/Negro)

Los prompts van en inglés porque las IA de imágenes funcionan mejor así. La forma de trabajar:
1. Genera primero un personaje y quédate con el que más te guste.
2. Usa esa imagen como referencia de estilo para todos los demás (en Midjourney con `--sref`; en otras herramientas, adjuntando la imagen). Así salen coherentes entre sí.
3. Pasa los PNG por un quitafondos si hace falta y déjalos en `public/assets/sprites/`.

Para cada personaje hacen falta tres cosas:
- **Hoja del mapa:** 4 direcciones (abajo, izquierda, derecha y arriba) × 3 fotogramas de andar, a 32×32 px por fotograma.
- **Combate de frente:** 96×96 px.
- **Combate de espaldas:** 96×96 px.

Las IA no suelen clavar la cuadrícula. Genera en grande, recorta y escala con "vecino más cercano", o pídele a Code un script que lo haga.

## Prompt base (va siempre delante)
```
Pokemon Black and White (Nintendo DS, 2010) pixel art sprite style, clean 1px dark outline, limited palette, soft cel shading, chibi proportions (big head, small body), transparent background, game asset, no text, no watermark
```

## Variantes
- **Mapa:**
```
overworld character sprite sheet, 4 rows (walking down, left, right, up) x 3 frames, 32x32 pixels per frame, evenly spaced grid
```
- **Combate de frente:**
```
battle sprite, front view, full body, dynamic confident pose, 96x96
```
- **Combate de espaldas:**
```
battle sprite, back view from behind and slightly above, full body, 96x96
```

## Descripción de cada personaje (se añade al final)
| Personaje | Descripción |
|---|---|
| Alex | young Spanish man, short light-brown hair, light stubble, wearing a blue t-shirt and a blue-and-red striped football scarf, friendly organised look |
| Alvarito | young Spanish man, dark brown hair with a straight fringe, short dark beard, olive green jacket, holding a smartphone and looking at it, a can of energy drink in the other hand |
| Ra | young Spanish man, dark hair combed to the side, goatee, red football training jacket, smug sarcastic smile, holding a phone showing a video |
| Villa | young Spanish man, very short buzz-cut fade, short beard, small gold hoop earring, gold chain, white oversized t-shirt, reggaeton style, cheeky grin |
| Juan | tall slim young Spanish man, long face, big nose, short brown hair, light t-shirt, Roman gladiator sandals, curious questioning expression, one finger raised |
| Cis | tall slim young Spanish man, light-brown hair styled in a quiff, teal nurse scrubs, tired but competitive expression, holding playing cards |
| Joseja | big burly young Spanish man, thick full dark beard, purple t-shirt, carrying a baby in a baby carrier on his chest |
| Gregor | young Spanish man, long pointed dark-brown beard, green fishing vest, fishing rod on his shoulder, car keys in hand |
| Javi | strong muscular young Spanish man, brown hair, orange tank top, flexing his biceps, relaxed carefree expression |
| Félix | young Spanish man, clear-frame glasses, beard, grey hoodie, lazy unimpressed half-closed eyes, hands in pockets |
| Marz (easter egg) | young Spanish man, curly dark hair, short beard, ear plug, yellow t-shirt, peeking out from behind a tree |
| Erika | young Spanish woman, long dark hair, pink top |
| Irene | young Spanish woman, shoulder-length dark hair, round glasses |
| Marta | young Spanish woman, gold-rimmed glasses |
| Sandra | young Spanish woman, red hair, glasses |
| Isa | young Spanish woman, long wavy blonde hair |
| Nerea | young Spanish woman, long brown hair |
| Sonia | young Spanish woman, very curly black hair |
| Claudia | young Spanish woman, hair with blonde highlights |
| Fu | middle-aged bar owner, short black hair, white apron, behind a bar counter |

## Escenario (tileset)
```
Pokemon Black and White style top-down tileset, 16x16 tiles, Spanish neighbourhood at night: narrow street with zebra crossings, terraces with small round tables, ground-floor bars with warm lit windows and signs, a stone arcade walkway (portico), a park with trees and benches, a red-and-white striped festival tent, street lamps casting warm light, night blue palette
```

Los rótulos de los bares (Chino Carpa, Tkedas, Rioja, Teu Lloc, Szaciro, Los Arcos) se ponen como texto en el juego, no en la imagen.
