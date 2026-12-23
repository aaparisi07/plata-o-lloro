# Aventura de bichos — FASE 8 (hecha)

El clímax en la Catedral: con 8 medallas se sube al Micalet, se gana a Javi en el campanario y el Micalet sale volando. El Alto Mando aparece repartido por el mapa antes de la Liga. El código está en `src/scenes/aventura/final.js` (mixin de `AvWorldScene`, como los actos anteriores).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 8)
- **Ruta 8:** la escalinata de la Catedral pide 8 medallas. Ya no pone "Próximamente".
- **Plaza de la Catedral** 24×23: la Catedral (`exterior/catedral`), fuentes, farolas, bancos y palmeras.
  - La puerta de la Catedral está en (9,14), donde se ve la puerta en el dibujo. El cartel del Micalet está al lado.
  - **Fredy** espera en la plaza. Al pasar por la fila 19 te para y dice su frase del guion: "Si se quedan la campana, no habrá Liga. ¡Sube! Yo te guardo la escalera."
  - También hay una turista y una iaia.
- **El Micalet**, 3 tramos de escalera hechos con las piezas `interiores/micalet_*`. Tienen el fondo de combate `micalet` y la música `team_visto`, que deja de sonar al ganar a Javi (`musica_hasta`).
  - **Tramo 1** (13×14): dos reclutas.
  - **Tramo 2** (13×14): dos reclutas y la **pizarra de la Operació Silenci**. Al pasar por delante sale la escena `operacion_silencio` una vez.
  - **Tramo 3** (15×12): Javi arriba, con dos reclutas a los lados.
  - Las escaleras de caracol llevan de un tramo a otro, con felpudo y flecha en cada puerta.

## Combates
- **Reclutas de la escalera** (ia 0,4):
  - Tirantàs 38 · Fumarola 39
  - Mosquit 38 · Mosquitigre 39
  - Llauneta 38 · Llaunàs 39
  - Tirantàs 38 · Ratpenat Reial 39
- **Javi** (VS `visto`, música `team_visto`, ia 0,3): Tirantàs 41 · Llaunàs 42 · Mosquitigre 43.
  - Todos llevan Excavar. Si no, la Cremàdrac de Brasilla (Ninot) no recibe nada de Lucha y el combate es un paseo.
  - Con Brasilla, sus dos primeros bichos van 8 niveles más altos (`menos_inicial: {brasilla: -8}`, el as no cambia).
- **Al perder Javi:**
  1. Suena el sfx `notificaciones` y sale la escena `javi_notificaciones`, con la pantalla temblando y sus frases del guion ("Sí, voy." "Perdón, no lo había visto."...).
  2. Los reclutas se van.
  3. Suena el sfx `campana` y sale la escena `micalet_vuela`.
  4. Se ponen los flags `javiMicalet`, `javi_vencido` y `micaletLibre`. Este último sirve para el post-juego.
- **Grupo del chat:**
  - `micalet_subir`: mientras subes.
  - `javi_vencido`: al ganar a Javi.
  - `micalet_vuela`: después.

## El Alto Mando por el mapa (8 medallas, hasta ser campeón)
Cada una da pistas de su tipo sin decirlo del todo (`ui_aventura.json` > `npcs`).

| Quién | Dónde | Decisión |
|---|---|---|
| Erika | Marxalenes, acera (16,17) | No hay sprite de bus: está en "la parada del bus fallero". |
| Sonia | Burjassot, en la puerta de la facultad (3,9) | La "biblioteca" es la facultad del campus. |
| Claudia | El casal, junto a la barra | "En la falla" = el casal de tu falla. |
| Sandra | Parque de Torrent, con la jaula de la cobaya (`interiores/sandra_jaula_cobaya`) | La cobaya se puede mirar. |
| Irene | Meliana, casa de la pareja de la boda | |

## Otras decisiones
- Las escenas a pantalla completa (`escenas.js`) se bajan la primera vez que salen, para que no pesen en el arranque.
- La de `senyora_rodeada` ya sale en la Albufera (acto 3).
- Borja, en la Ruta 8, deja pasar al cauce con 8 medallas **y** con Javi vencido (si no, el Micalet sigue callado).
