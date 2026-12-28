# Plata o lloro — instrucciones para Claude Code

RPG web al estilo Pokémon Blanco/Negro sobre un grupo de amigos de Marxalenes (Valencia).
Todo el diseño está en `docs/`. Léelo entero antes de tocar código:

- `docs/GDD.md`: diseño del juego (mecánicas, misiones, mapa, combates y eficacias).
- `docs/personajes.md`: ficha de cada personaje (aspecto, rasgos, ataques y frases).
- `docs/sprites-prompts.md`: prompts para generar los sprites con una IA de imágenes.
- `prototipo/index.html`: demo jugable hecha en canvas. Es la referencia de mecánicas y textos, no de arquitectura.

## Stack
- Phaser 3 + Vite + JavaScript (ES modules), sin TypeScript de momento.
- Mapas en Tiled (JSON), cargados con el tilemap de Phaser.
- Despliegue en GitHub Pages con GitHub Actions (`npm run build` → `dist/`). Pon `base` en vite.config para que funcione en `/<repo>/`.
- Mobile first: cruceta y botones A/B táctiles, más teclado (flechas/WASD, Enter/Z = A, Esc/X = B).

## Estructura
```
src/
  main.js           config de Phaser
  scenes/           Boot, Title, Select, World, Battle, Dialog (overlay), End
  systems/          battle.js (daño, eficacia, estados), dialog.js, input.js, save.js
  data/             characters.json, moves.json, effectiveness.json, rivals.json, npcs.json, missions.json
public/assets/      sprites/, tiles/, maps/, audio/
docs/
```
Todo el contenido (textos, ataques, eficacias, diálogos) va en `src/data/*.json`, nunca escrito a fuego en las escenas, para que se pueda retocar sin tocar lógica.

## Reglas de contenido (importantes)
- Idioma: español de Valencia, coloquial, tal como habla el grupo. Puede salir alguna palabra en valenciano.
- Tono: sin filtro entre amigos. Insultos de colegas, putadas, pique de fútbol y de política, picante. 
- Fuera del juego: la DANA, agresiones y fallecimientos. Las bromas sobre el curro de Cis en el hospital (sus horas, sus turnos) sí valen.
- Las fotos reales de los 10 personajes jugables están permitidas SOLO en public/assets/fotos/ y solo para los combates. Siguen prohibidos los datos personales (DNI, teléfonos, cuentas, apellidos). El repo es público.
- Marz es un easter egg: solo se desbloquea como personaje jugable secreto al completar el álbum de cromos.
- Música: solo temas originales (chiptune compuesto para el juego) o piezas de dominio público (por ejemplo el Himne de l'Exposició). Nada de versionar canciones con derechos (Feid, Bad Bunny, himnos de clubes, etc.).

## Forma de trabajar
- Ve por fases (ver "Hoja de ruta" en el GDD). Al acabar cada fase, el juego tiene que quedar jugable y desplegado.
- Mientras no haya sprites definitivos, usa placeholders con los colores de cada personaje y el mismo tamaño que los definitivos (hojas de 16×32 en el mapa, ver public/assets/sprites/README.md; 96×96 en combate), para que el cambio después sea solo sustituir el PNG.
- Commits pequeños y en español.
- Ninguna pantalla puede hacer zoom ni mover la página: todo juego nuevo pasa por src/systems/sinZoom.js.

## Dos sesiones de Code, una por rama
- **Aventura:** solo la rama `modo-historia` (desplegada en `/historia/`). Todo lo del modo historia: mapas, combates, gimnasios, Liga, viajes, post-juego y sus bugs. Docs: `docs/aventura-*.md` y `docs/prompt-*.md`.
- **Noche:** solo la rama `main` (desplegada en la raíz). El modo noche, los minijuegos y los combates de la noche, y sus bugs.
- Cada sesión trabaja solo en su rama y no toca la otra. Si una tarea pide juntar las ramas (por ejemplo, llevar la Aventura a `main`), la hace la sesión de la Aventura, avisando antes de empezar.
- Antes de cada push, `git pull --rebase` en tu rama: otros commits (gráficos y docs) llegan a menudo mientras trabajas.
