# Plata o lloro

RPG de navegador al estilo Pokémon Blanco/Negro: un viernes en Marxalenes intentando que el grupo baje.

**Jugar:** https://aaparisi07.github.io/plata-o-lloro/

- Diseño: `docs/GDD.md`
- Fase 2 (rivales, equipo, móvil y horas): `docs/fase2.md`
- Personajes: `docs/personajes.md`
- Prototipo jugable (referencia de mecánicas): `prototipo/index.html`

## Desarrollo

Hace falta Node 20.19 o más nuevo.

```bash
npm install
npm run dev          # servidor local con recarga en caliente
npm run build        # genera dist/ (lo mismo que hace GitHub Actions)
npm run preview      # sirve dist/ en local
npm run sim          # simula noches completas jugando al azar (objetivo: ganar el 50-70% de combates)
npm run sim -- duelos # tabla 1 contra 1 de cada personaje contra cada rival
npm run mapas        # regenera los 4 mapas (public/assets/maps/*.json) con los tiles, edificios y objetos
npm run placeholders # regenera los sprites placeholder que falten (¡sobrescribe los de combate!)
```

Cada push a `main` se publica solo en GitHub Pages (`.github/workflows/deploy.yml`).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Textos, ataques, eficacias, rivales, NPCs, misión | `src/data/*.json` |
| Ataques de cada duelo (los 45 piques, con eficacia y fx) y rimas de Villa | `src/data/duels.json` |
| Mensajes del grupo de WhatsApp y chats privados | `src/data/chat.json` |
| Truquet de Cis (baraja y jerarquía) | `src/data/truc.json` |
| Números del combate y del reloj (fallo, Respirar, Pereza por amigo, minutos...) | `src/data/balance.json` |
| Escenas (Boot, Title, Select, World, Battle, Truc, Phone, Dialog, End) | `src/scenes/` |
| Lógica de combate, sin Phaser | `src/systems/battle.js` |
| Estado de la partida y reloj | `src/systems/state.js` |
| Avisos de la partida y chat del grupo | `src/systems/events.js`, `src/systems/chat.js` |
| Teclado y controles táctiles | `src/systems/input.js` |
| Sprites | `public/assets/sprites/` (ver su README) |
| Mapa de Marxalenes (Tiled JSON, generado con `scripts/mapas.mjs`), tiles, edificios y objetos | `public/assets/maps/`, `tiles/`, `edificios/`, `objetos/` |
| Material de trabajo de los gráficos (scripts e imágenes originales, fuera del build) | `assets_src/` |

Para cambiar un texto o un ataque no hace falta tocar las escenas: basta con editar el JSON.

## Controles

Flechas o WASD para moverte · Enter, Espacio o Z = A · Esc, X o Retroceso = B (en el mapa, B abre el móvil). En el móvil, cruceta y botones A/B; tocar la pantalla también es A.
