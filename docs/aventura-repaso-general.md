# Repaso general de la Aventura (24/12/2026)

Repaso de toda la Aventura, de la partida nueva al post-juego, jugando de verdad en el iPhone 13 simulado (390 × 844; el juego se ve a 320 × 378). Los recorridos andan, hablan, pelean y resuelven los puzles como un jugador. No usan teletransportes ni flags puestos a mano. Cada tramo empieza desde la partida que guardó el anterior.

## Cómo repetirlo

Con el preview en marcha (`npx vite build && npx vite preview --port 5181`), en este orden. Cada tramo lee la partida del anterior desde `scripts/pruebas/partidas/`:

| Tramo | Script | Desde → hasta | Guarda |
|---|---|---|---|
| 1a | `recorrido_acto1.cjs` | partida nueva, elegir inicial, iaia, Marz, Ruta 1-3, Burjassot, Fredy 3 | `acto1a.json` |
| 1b | `recorrido_acto1b.cjs` | cueva (roca y agujero), bar, gimnasio de Félix con el sofá | `acto1.json` |
| 2 | `recorrido_acto2.cjs` | Riba-roja y Juan (preguntas y mangueras), Ra y los penaltis, Fredy 4, la nave, Torrent, Joseja, aeropuerto | `acto2.json` |
| 3 | `recorrido_acto3.cjs` | Albufera, Fredy 5, Gregor (pesca, llave, pasarelas), horchatera, Villa (ritmo), Marxalenes, Alvarito (mascletà) | `acto3.json` |
| Liga | `recorrido_liga.cjs` | Catedral, Micalet y Javi, Ruta Victòria, Fredy 6, las cinco salas y Alex, créditos | `campeon.json` |
| Post | `recorrido_postjuego.cjs` | Sala de la fama, 8 revanchas, grupo entero, los 4 legendarios | `postjuego.json` |

Cada script, en cada mapa:
- comprueba que no hay NPCs tapando caminos o puertas, nada a menos de 2 casillas del borde y que las puertas tienen felpudo o flecha;
- guarda desde el móvil (B → GUARDAR), recarga y comprueba que todo sigue igual: el sitio, los combates ganados, los objetos y el estado del puzle;
- comprueba que los diálogos de una sola vez no se repiten y que los objetos clave se dan una vez.

Los combates se juegan de verdad. Si pierdes, el script vuelve del centro y lo intenta otra vez, como un jugador. Para no tardar horas en entrenar, el equipo sube de nivel entre tramos (`subeNivel`). Es lo único hecho a mano.

Pruebas sueltas nuevas:
- `textos_aventura.cjs`: los 2190 textos de la Aventura, a 390 y 360 px de ancho. Comprueba que ninguno se corta y que paginan bien.
- `gimnasios_pausa.cjs`: B, "Reiniciar la sala" con confirmación y estado al recargar, en los 8 gimnasios.
- `sofa_felix.cjs`: sigue pasando.
- `minis_viajes.cjs`, `penaltis_toques.cjs`: minijuegos con pausa, final que ignora la A 1 s y salida.
- `eventos_inevitables.cjs`: ningún evento de Fredy se puede rodear.
- `objetos_alcanzables.cjs`: se llega a los 46 objetos del suelo.
- `revancha_felix.cjs` y `legendario_derrota.cjs`.

## Partidas por tramos para el tester (`?tramo=N`)

`/historia/?tramo=1..5` carga una partida preparada (pregunta antes si ya hay una guardada) y la deja guardada como una normal. Sirve para que el tester de `docs/prompts-muse-aventura.md` empiece cada tramo sin jugar los anteriores. Allí está la tabla con el sitio, las medallas y el equipo de cada tramo.
- Se hacen con `node scripts/tramos_aventura.mjs`. La historia sale de las partidas de estos recorridos: `recorrido_acto2.cjs` guarda también `tras_ra.json` y `recorrido_acto3.cjs` guarda `tras_gregor.json`, y Breslavia y Baleares se suman con `VOLCADO=...`, que vuelca la partida al empezar y al acabar un recorrido. El equipo no es el subido a mano, sino el de un jugador normal de `sim_aventura.mjs` (`fotos=`), completado hasta 6.
- Prueba: `tramos.cjs`. En el iPhone 13, por tramo: cargar, confirmar, andar hasta una ruta, un combate, el móvil (equipo y mochila), guardar y recargar, y 5 minutos jugando. Pasa en los 5.

## Lo que había mal (y está arreglado)

1. **Fredy 2, 3, 4 y 5 se podían rodear.**
   - El problema: el evento era una sola casilla, y había caminos que no pasaban por ella. Fredy 3 en Burjassot no salía nunca en el recorrido, y te saltabas ese trozo de historia.
   - El arreglo: ahora los eventos pueden ser una tira (`hasta_x` / `hasta_y`) que cubre todo el paso.
2. **El xiquet de Burjassot seguía llorando** después de devolverle el Petardet, hasta salir del mapa. Ahora cambia en el momento.
3. **El fallero de la Ruta 2 tapaba el paso** entre los pinos. Se ha movido una casilla.
4. **La horchata del suelo de Marxalenes** estaba a 1 casilla del borde. Ahora está a 2.
5. **Félix no ofrecía revancha.**
   - El problema: su charla de líder iba antes que la del post-juego, así que nunca llegaba a preguntar. Además, sin `rev_felix` **el reto del grupo entero no se podía abrir nunca**.
   - El arreglo: de campeón, Félix pregunta como los otros siete.
6. **Perder contra un legendario lo gastaba.**
   - El problema: al perder, el combate pendiente del legendario (`legPend`) no se borraba. El siguiente combate salvaje que ganaras, en cualquier ruta, decía "se ha ido hasta la próxima Liga". Y si capturabas ese salvaje, daba el legendario por capturado sin tenerlo.
   - El arreglo: el combate lleva el id del legendario hasta el resultado, y perder borra el pendiente. Lo comprueba `legendario_derrota.cjs`.
7. **El texto de "¿Seguro?" tocaba la cenefa de arriba** en la pausa de las salas, cuando ocupaba 3 líneas. Ahora tiene 4 px de margen.
8. **Botones táctiles que no hacían nada.** La entrada de Phaser está apagada en todo el juego, así que los botones con `setInteractive` no recibían el toque: tocar la pantalla era solo pulsar A. En la mochila del avión, tocar GIRAR o la bolsa metía la pieza; los botones de los penaltis y el de la Valenbisi no hacían nada. Ahora usan `input.tocado`.
9. **Gimnasios sin pausa.**
   - Antes: solo el talaiot tenía pausa en B y "Reiniciar la sala".
   - Ahora: los 8 gimnasios la tienen, con confirmación, y con el estado guardado al recargar.
   - El sofá-trampa de Félix sigue pasando su prueba.
10. **Los penaltis de Ra** no tenían pausa ni salida, y la pantalla final se saltaba con la A. Ahora tienen pausa en B, un final que ignora la A 1 s, y se puede salir sin romper la partida.
11. **Los minijuegos del viaje a Asturias** (karts y los demás) tenían el mismo problema. Arreglado igual.

## Comprobado y bien

- Textos: los 2190 textos de la Aventura caben y paginan bien a 390 y a 360 px (`textos_aventura.cjs`), y los de los menús también (`textos_caben.cjs` con `MOVIL=360`). No ha hecho falta cambiar ninguno.
- Las puertas de todos los mapas recorridos tienen felpudo o flecha.
- No hay atascos:
  - la roca de la cueva se queda donde la dejas y siempre se puede volver;
  - los gimnasios se pueden reiniciar;
  - de la Liga se sale ganando o perdiendo (te avisa antes de la puerta de cristal);
  - hay curación cerca de cada gimnasio, y la Liga tiene la suya en la recepción.
- Guardar y recargar funciona:
  - a mitad de cada puzle de gimnasio: el sofá, las preguntas de Juan, la pesca y las pasarelas de Gregor, las puertas de Villa, la mascletà;
  - entre combates de la Liga: después de Sonia y de Sandra, sigues en la sala y con las mismas ganadas;
  - en cada mapa importante.
- Los diálogos de una sola vez no se repiten: la pizarra de la Operació Silenci, el Cremaet del camarero, la horchatera, el aviso de mamá en el post-juego, la mascletà.
- Post-juego:
  - la Sala de la fama, desde el carnet (ARRIBA);
  - las 8 revanchas, una por día;
  - el grupo entero se abre después de las 8;
  - se pueden encontrar y capturar los cuatro legendarios: Micalet, Tirant, Dama d'Elx y la Senyora (pescando desde la punta del muelle).
