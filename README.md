# Plata o lloro

RPG de navegador al estilo Pokémon Blanco/Negro: un viernes en Marxalenes intentando que el grupo baje.

**Jugar:** https://aaparisi07.github.io/plata-o-lloro/

- Diseño: `docs/GDD.md`
- Personajes: `docs/personajes.md`
- Prototipo jugable (referencia de mecánicas): `prototipo/index.html`

## Desarrollo

Hace falta Node 20.19 o más nuevo.

```bash
npm install
npm run dev          # servidor local con recarga en caliente
npm run build        # genera dist/ (lo mismo que hace GitHub Actions)
npm run preview      # sirve dist/ en local
npm run sim          # simula miles de combates para comprobar el equilibrio
npm run placeholders # regenera sprites, tileset y mapa placeholder (¡sobrescribe el mapa!)
```

Cada push a `main` se publica solo en GitHub Pages (`.github/workflows/deploy.yml`).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Textos, ataques, eficacias, rivales, NPCs, misión | `src/data/*.json` |
| Números del combate (fallo, variación, Respirar...) | `src/data/balance.json` |
| Escenas (Boot, Title, Select, World, Battle, Dialog, End) | `src/scenes/` |
| Lógica de combate, sin Phaser | `src/systems/battle.js` |
| Teclado y controles táctiles | `src/systems/input.js` |
| Sprites | `public/assets/sprites/` (ver su README) |
| Mapa de Marxalenes (Tiled JSON) y tileset | `public/assets/maps/`, `public/assets/tiles/` |

Para cambiar un texto o un ataque no hace falta tocar las escenas: basta con editar el JSON.

## Controles

Flechas o WASD para moverte · Enter, Espacio o Z = A · Esc, X o Retroceso = B. En el móvil, cruceta y botones A/B; tocar la pantalla también es A.
