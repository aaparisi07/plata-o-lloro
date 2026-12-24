# Fase 2: los 10 rivales, el equipo, el móvil y la noche

Complementa al GDD. Si hay algo que choque, manda este documento. Todo el contenido nuevo va en `src/data/*.json`.

## 1. Los 8 rivales que faltan
Hay que meter a Ra, Villa, Cis, Gregor, Félix, Javi, Joseja y Alex con sus ataques, eficacias y frases tal como están en GDD > "Rivales y eficacias". También sus mecánicas especiales:

- **Cis: el truquet antes del combate.** Es un mini-truc de una sola baza. Cada uno recibe 3 cartas, eliges una y gana la carta más alta según la jerarquía del truc valenciano:
  1. As de espadas
  2. As de bastos
  3. 7 de espadas
  4. 7 de oros
  5. treses
  6. doses
  7. ases falsos
  8. reyes
  9. caballos
  10. sotas
  11. 7 falsos
  12. seises
  13. cincos
  14. cuatros

  Si pierdes la baza, empiezas el combate con −20 de Paciencia. Si la ganas, Cis empieza "picado" y con +10% de daño, porque se pica.
- **Joseja: el escondite.** Aparece en un punto del mapa. Cuando te acercas a 2 casillas, desaparece con un efecto de humo y la frase "JOSEJA se ha ido a Torrent", y reaparece en otro punto. Los puntos posibles son el parque, la puerta del Rioja, Los Arcos y la plaza de la carpa. Al cuarto intento se queda quieto ("Vale, vale, 10 minutos, que el bebé duerme") y empieza el combate.
- **Javi: en visto.** No está en el mapa. Si abres su chat en el móvil, sale "✓✓ Visto a las 21:04". Aparece sin avisar al lado del jugador la primera vez que se cumpla una de dos condiciones: el reloj llega a las 23:30 o ya llevas 5 reclutados. Su frase al aparecer es "Ey.".
- **Alex: el cambio si juegas con él.** Si el jugador es Alex, la misión de Alex pasa a ser "JUAN, versión Valencia". Juan lleva la camiseta del Valencia, usa sus mismos ataques con +20 de Pereza y la misión es convencerle de que el Levante es mejor. Se activa cuando ya has reclutado al Juan normal.

## 2. Equipo y cambio de amigo en combate
- Los amigos reclutados forman tu **equipo** (el jugador más hasta 9). Cada uno tiene su propia Paciencia, que se guarda entre combates.
- **Menú de combate:** pasa a ser `ATACAR | EQUIPO | RESPIRAR`.
  - **ATACAR** abre los 3 ataques del amigo que está en pista.
  - **EQUIPO** muestra la lista de amigos con su Paciencia y permite cambiar. Cambiar gasta el turno y el rival ataca al que entra, como en Pokémon.
- **Si un amigo llega a 0 de Paciencia,** "se va a casa": sale de pista y no puede volver a usarse en ese combate. Tienes que elegir a otro.
- **El combate se pierde** solo cuando todo el equipo se ha ido a casa.
- **Respirar** sigue limitado a 2 usos por combate. Cura al amigo que está en pista.
- **Paciencia entre combates:** se arrastra de un combate a otro, pero al reclutar a un amigo nuevo todo el equipo recupera un 30% ("el grupo se anima").
- **Las tablas de eficacia** se miran por el amigo que ataca. Ya están por personaje, así que no hay que cambiar el formato de los datos.
- **Rivales que atacan a todos:** ninguno en esta fase. Se deja preparado en el código por si hace falta más adelante.
- **Equilibrio:** con el equipo el juego se vuelve más fácil. Ajusta la Pereza de los rivales según el orden en que salen, con este objetivo:
  - los primeros rivales (21:00) se ganan con 1 o 2 amigos;
  - los de las 23:30 piden cambiar de amigo para ganar.

  Compruébalo con `npm run sim`.

## 3. El móvil: el grupo de WhatsApp como menú
- Con el botón **B** en el mapa se abre el móvil: una pantalla de chat con fondo de WhatsApp oscuro, burbujas y la hora arriba.
- **Pestañas:**
  - **Chat "Plata o lloro 🥈🍽":** mensajes que van apareciendo según lo que pasa en la partida. Sirve de diario de misiones y de pistas.
  - **Equipo:** quién lleva en el grupo y su Paciencia.
  - **Hora:** cuánto queda hasta las 02:00.
- **Mensajes:** definidos en `src/data/chat.json` como `{ "when": <evento>, "from": "RA", "text": "..." }`. Ejemplos de evento: `start`, `recruit:juan`, `hour:22`, `lose`, `javi_appears` o `joseja_seen:2`.
  - Ejemplos de mensajes:

| Evento | Quién | Mensaje |
|---|---|---|
| start | VILLA | Hoy falla o qué |
| start | JUAN | ¿A qué hora bajáis? ¿Dónde? |
| start | RA | Estoy en el Tkedas. Venid ya macarras |
| start | ALVARITO | (ha enviado un sticker) |
| hour:22 | CIS | Salgo del hospi. 12 horas hoy. Voy al Teu Lloc |
| hour:22 | GREGOR | Voy con el i20. Recién lavado, ojo |
| hour:22 | FÉLIX | Ñah |
| recruit:juan | JUAN | Ya bajo. ¿Y a qué hora volvemos? |
| recruit:alvarito | ALVARITO | ¿Un piti y nos vamos? |
| joseja_seen:1 | JOSEJA | (escribiendo...) |
| joseja_seen:2 | JOSEJA | (ha salido del grupo un momento) |
| lose | RA | Hermano nadie lee el grupo |
| javi_appears | JAVI | Ey |

  - Cuando llega un mensaje nuevo, en el mapa salen una notificación pequeña y un sonido. El chat guarda el historial.
  - Hay que escribir al menos 2 o 3 mensajes por rival. El tono es el del grupo, siguiendo las reglas de contenido del CLAUDE.md.

## 4. La noche avanza por horas
- **Disponibilidad:**
  - **21:00:** Juan, Alvarito, Ra, Villa, Alex y Joseja (este último en modo escondite).
  - **22:00:** Cis llega al Teu Lloc (sale del turno), Gregor aparca el i20 y Félix se asoma al Szaciro. Antes de esa hora sus sitios están vacíos o tienen un cartel ("Cis está de turno").
  - **23:30** o con 5 reclutados: aparece Javi.
- **El reloj avanza:**
  - andar no gasta reloj; +5 minutos la primera charla de la noche con cada uno;
  - +20 minutos por combate ganado;
  - +15 minutos por combate perdido, además de volver al punto de inicio.
- **A las 02:00** la noche se acaba con el grupo que tengas y sale el final según cuántos hayáis bajado:

| Reclutados | Final | Texto |
|---|---|---|
| 9 (todos) | Noche legendaria | "Esta va al grupo fijada." |
| 5–8 | Lo de siempre | "Ni tan mal." |
| 2–4 | Cuatro gatos | "Al final cenamos en casa." |
| 0–1 | Plata o lloro | "Lloro." |

- **Destino:** antes del final siempre se elige Chino Carpa o Cedro. Si ya están todos antes de las 02:00, la elección sale en ese momento.
- El HUD muestra la hora en rojo a partir de la 01:30.

## Criterios de "hecho"
- Los 10 rivales se pueden jugar con cualquiera de los 10 personajes, incluido el cambio de Alex.
- Funcionan el cambio de amigo, el móvil con el chat, el horario y los cuatro finales.
- `npm run sim` muestra que, un jugador normal baja a los 9 antes de las 02:00 más o menos el 40% de las noches (franjas de cada combate, en el GDD > Equilibrio).
- La versión está desplegada en GitHub Pages.
