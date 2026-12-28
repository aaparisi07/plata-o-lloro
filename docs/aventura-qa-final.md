# Aventura: arreglos de la QA final de Muse

Origen: `docs/revisiones/QA_AVENTURA_FINAL_12H.md` (nota 7/10) y los tramos 3, 4 y 5 y los repasos 1-2 de
`docs/revisiones/QA_MUSE_ACUMULADO.md`. Muse jugó en panorámico, con teclado y a pulsaciones sueltas. Por eso
cada arreglo de bloqueo tiene una prueba con pulsaciones sueltas, y nada de lo vertical o táctil se da por bueno
(eso lo mira Alex en el móvil: lista al final). Los diálogos coloquiales no se han tocado: no son fallos.

Pruebas nuevas, todas en `scripts/pruebas/`:

| Prueba | Tipo | Qué mira |
|---|---|---|
| `a_machacada.cjs` | navegador | punto 1 |
| `marz_camino.cjs` | navegador | punto 2 |
| `joseja_torre.cjs` | navegador | punto 3 |
| `pesca_ahora.cjs` | navegador | punto 5 |
| `villa_ritmo.cjs` | navegador | punto 6 |
| `mascleta_discreta.cjs` | navegador | punto 7 |
| `equilibrio_qa.cjs` | node | puntos 8-13 |
| `colisiones_mapas.cjs` | node | punto 19: barre los 92 mapas |
| `ids_visibles.cjs` | node | punto 17 |
| `qa_final_b3.cjs` | navegador | bloques 2 y 3 en el juego |

## Bloque 1: bloqueos de progreso

1. **A machacada en combate.**
   - Tras el último texto, los menús ignoran la A durante 350 ms y piden soltarla antes (`input.aCalma`). Vale para el menú de combate, la lista de ataques y la de bichos.
   - El cursor vuelve a LUCHAR en cada turno.
   - La lista de ataques recuerda el último ataque, pero nunca uno sin PP.
   - Al cambiar un bicho debilitado, el cursor salta al que no puede salir.
   - B y Esc salen de BICHOS y de MOCHILA.
   - Prueba: `a_machacada.cjs`. 30 A a 60 ms no eligen nada en ningún menú; una A tranquila sí elige.
2. **Gimnasio de Marz.**
   - Los entrenadores ganados, Pep incluido, se apartan a una casilla pegada a la pared, fuera de cualquier camino (`aparta`).
   - Los reflejos y los señuelos tampoco quedan en el camino (`marzSombras`).
   - Las paredes iluminadas llevan un borde claro (`bordesPared`).
   - Con la luz entera, una alfombra encendida marca el camino hasta Marz (`caminoLuz`).
   - Los textos amarillos de Marz van fijos a la pantalla y con salto de línea, así que no se salen por la derecha.
   - Prueba: `marz_camino.cjs`, que llega a Marz desde la entrada con pulsaciones sueltas.
3. **Torre de Joseja.**
   - Sin los carritos, la escalera dice «Joseja no baja hasta que le encuentres el carrito. Ha perdido tres: …», con pistas.
   - El objetivo de la pausa cambia tras la nave y con cada carrito (1/3, 2/3).
   - Marc deja de decir «Sube despacito» mientras falten carritos.
   - Con los tres carritos, la escalera lleva a Joseja.
   - Arreglado el atasco del mostrador del kebab: el mundo quedaba `busy` después de comprar.
   - Prueba: `joseja_torre.cjs`.
4. **Ruta 7** cerrada hasta la 5ª medalla, con el porqué (`ruta7Cerrada`). Lo cubren `joseja_torre.cjs` y `tramos.cjs`.
5. **Pesca de Gregor.**
   - Un «¡AHORA!» grande, con sonido.
   - Ventana de 1200 ms, y 1600 ms en modo fácil.
   - Una pulsación hasta 500 ms antes del aviso no cuenta como fallo.
   - El texto ya no se corta.
   - Prueba: `pesca_ahora.cjs`.
6. **Ritmo de Villa.**
   - Un aro grande marca el golpe.
   - La misma ventana en las 4 puertas: 160 ms, o 260 ms en fácil.
   - El portero explica el tempo, y las puertas abiertas se quedan abiertas.
   - Las 4 se pasan sin audio, mirando las baldosas.
   - Prueba: `villa_ritmo.cjs`.
7. **Mascletà de Alvarito.**
   - Una franja está roja 1,6 s antes de explotar.
   - No se puede entrar en una franja que ya está roja.
   - El «¡PUM!» ya no se come pulsaciones.
   - La cámara tiembla menos (0.0025), así que no se confunden las filas.
   - Prueba: `mascleta_discreta.cjs`, que cruza con pulsaciones cada 200 ms. La prueba solo cuenta «entrar en rojo» si la franja ya llevaba más de 80 ms roja, porque si se pone roja con el paso ya empezado es un empate de medida.

## Bloque 2: equilibrio

Todo con su número en `equilibrio_qa.cjs`, que usa el motor de combate real.

8. **Hacer pesas y las mejoras:** tope de +2 por estadística, con «¡X ya no puede subir más!» (`reglas > etapas > maxSube`). Ra ya no pide un ninot inmune para no perder. Al Team Visto Tirantàs se le baja el nivel (punto 9).
9. **Fredy 1, Fredy 4 y 5, Mordisco, Dolçainot y Tirantàs.**
   - Fredy 1 baja de Nv3 a Nv2 con los tres iniciales, y queda en 74-93 % de victorias sin objetos.
   - Fredy 4 (después de Ra) y Fredy 5 (después de Gregor) quedan como mucho 2 niveles por encima del líder anterior.
   - Mordisco baja de potencia 80 a 65.
   - El Dolçainot de la Ruta 8 baja a Nv32 y sin Dulzainazo.
   - El Tirantàs de Javi baja de Nv37 a Nv32, y Gregor cura antes del combate.
10. **Juan.**
    - Repetir tras fallar ya no da exp ni plata: el vecino siempre va `sinPremio`.
    - Antes de la primera puerta, se explica la pizarra (`juan.pizarraAviso`).
    - Las opciones ya no se cortan.
11. **Huir de un entrenador:** «¡No se puede huir de un entrenador! Esto es contra Pescador ….» La Granoteta Nv18 de la Ruta 4 era del pescador, no salvaje. Además, ya no pueden arrancar dos combates a la vez (hierba más un entrenador que te ve).
12. **Sueño, parálisis y confusión:** tras curarse, 2 turnos de respiro antes de que se puedan volver a poner. La IA no gasta ataques de estado mientras dura el respiro. Las mochilas de tramo llevan Agua de Valencia.
13. **Post-juego.**
    - Primeras revanchas al nivel de la Liga repetida (42-47). La 2ª sube a 49-54 y desde la 3ª, 55-60.
    - La oferta avisa de que perder cuesta la mitad de la plata, y «No» sale marcado por defecto.
    - Los legendarios se cogen un 30 % de las veces con una Llimona en rojo.
    - El tramo 5 lleva 15 Llimonas.
    - El Micalet capturado sale en la Bichodex: se captura por el camino normal (`capturado()`). El «ha vuelto a su campanario» que vio Muse es el texto de antes del encuentro.

### Números, antes → después

| Qué | Antes | Después |
|---|---|---|
| Fredy 1: victorias de tu inicial Nv5, sin objetos | Brasilla 42 %, Anguileta 38 %, Xufeta 50 % | 74 %, 93 %, 90 % |
| Fredy 4: niveles (Ra va a Nv28) | Xufeta 35, Anguileta 31, Brasilla 30 | los tres Nv30 |
| Fredy 4: Anguileta a Fogueret Nv27 (79 PS) | 59-68 | 38-44 |
| Fredy 5: niveles (Gregor va a Nv35) | 39 / 38 | 37 / 37 |
| Mordisco: Mosquitigre Nv27 a Ratpenat Nv27 (78 PS) | 69-80 (de un golpe) | 57-66 |
| Dolçainot de la Ruta 8 a Cremàdrac Nv37 (105 PS) | 66-77 | 36-42 |
| Tirantàs de Javi a Ratassa Nv30 (101 PS) | 123-142 (de un golpe) | 64-74 |
| Tope de Hacer pesas y mejoras | +6 | +2 |
| Revanchas | 55-60 | 42-47, luego 49-54, luego 55-60 |
| Legendario con Llimona, en rojo / a tope | 2 % / 0,8 % | 30 % / 11 % |
| Agua de Valencia en las mochilas de tramo 2-5 | 0 | 4 / 5 / 6 / 8 |
| Llimonas en el tramo 5 | 3 | 15 |
| Juan: exp y plata al repetir con el vecino | la 1ª vez por sala, sí | nunca |

## Bloque 3: claridad, textos y pulido

14. **Lista del campeón en la pausa:** revanchas x/8, legendarios x/4 con su pista, viajes y el combate secreto. La flecha ▶ marca el siguiente que falta (`grupo.js > listaCampeon`). Prueba: `qa_final_b3.cjs`.
15. **Metro:** el primer Bitllet explica cómo funciona, y vale cualquier casilla a 2 o menos de la puerta del centro.
16. **Bichodex:** un solo total (110), y las cuentas cuadran porque un bicho capturado cuenta como visto (`cuentaDex`). Lo usan la Bichodex, el carnet y el diploma. Prueba: `qa_final_b3.cjs`.
17. **IDs internos:** todos los mapas tienen nombre visible (Plaza de la Catedral, Ruta Victòria, Ciudad de las Artes, la recepción de la Liga, el campanario…). Lo usan el guardado, las señales, la placa de las puertas, el banner y el objetivo. Prueba: `ids_visibles.cjs`.
18. **Rótulos.**
    - El nombre del objetivo ya no se dibuja cuando se ve el sitio, porque ya lleva su rótulo. Solo sale con la flecha en el borde de la pantalla, y nunca en un interior. Así se acaban CASAL ×2, GIMNASIO + CLUB DE VILLA, GREGOR ×2 y TORRENT ×2, y deja de tapar puertas y al prota.
    - Las señales de salida ya no se pisan entre ellas (BENIMACLET y ALBORAYA en la Ruta 8).
    - Los rótulos de los edificios no se salen del mapa («RRE DE JOSEJA»).
19. **Colisiones.**
    - Hay 1.134 casillas tapadas por tejados, fachadas, cajas, barriles, espejos, pilares, bancos y el sofá. Se han marcado como sólidas en la lista `tapados` de cada mapa, calculada sin cortar ningún camino a puertas, NPC, carteles ni eventos (contando a los NPC como obstáculos).
    - En 17 mapas quedan 32 casillas en `pisable`: taparlas cortaría el único paso. En el gimnasio de Marz no se tapa la sala de arriba, y en el de Alvarito (la mascletà) nada, para no tocar sus caminos. Fuera de eso, casi todas son los bordes de la mesa del comedor de las casas, que es por donde se llega a quien está sentado; las demás son la tele de casa, un farol de la cueva, el sillón de Félix, esquinas de casas en Riba-roja, Benicalap y Breslavia, los chiringuitos de Cullera e Ibiza, y la horchatería.
    - Una partida guardada encima de una casilla que ahora está tapada aparece en la libre más cercana.
    - Las puertas de los edificios entran también empujando la fachada desde la casilla de al lado.
    - Prueba: `colisiones_mapas.cjs` (los 92 mapas) y `qa_final_b3.cjs` (Torrent y la puerta de Gregor).
20. **Contadores al momento:** la plata de la tienda, las cantidades de la mochila y la hora del guardado. Antes salía «0h0» porque el tiempo solo contaba en el mapa; ahora cuenta en cualquier escena de la Aventura. Las medallas de la mochila iban a 0.75 y la segunda fila tapaba la primera («8/8 enseña 4»); ahora van a 0.5.
21. **Pausa.**
    - Tocar un icono abre ese icono.
    - Izquierda y derecha desde la lista de abajo vuelven a las apps.
    - En la pausa de interiores y gimnasios (Seguir, Reiniciar la sala…), izquierda y derecha también mueven.
    - Prueba: `qa_final_b3.cjs`.
22. **Inicio.**
    - Confirmación del inicial: la ficha se esconde mientras sale el Sí/No, y vuelve con No.
    - El tipo y los fuertes/débiles se ven en texto.
    - VALE sin nombre pregunta antes («Vale, así» / «Escribir uno»).
    - Al cargar un tramo, el menú y el resumen del título se esconden mientras se pregunta, y el resumen hace salto de línea.
23. **Gráficos.**
    - El portero de los penaltis era un cuadrado negro: la hoja que pedía no se cargaba nunca, así que ahora usa la del entrenador.
    - El retrato de la enfermera ya no se queda flotando: un retrato sin nadie hablando se quita solo.
    - Los retratos grandes se escalan.
    - La Llimona lanzada ya no es una Taronja: el mismo dibujo con el tono girado (`reglas > objetos > tono`). El tono solo se ve con WebGL.
24. **Textos cortados.**
    - «Ratpenat ReialNv41»: el nombre se estrecha para caber en 80 px.
    - Los nombres de la Sala de la fama, igual.
    - «Antimosquits» ya no se parte, en la mochila y en la tienda.
    - «EL QUE OLVIDA» pasa a «OLVIDA», y «No aprender» a «Ninguno» en la lista de olvidar.
    - El resumen del título («8 h 2 min…») hace salto de línea.
    - Ya no sale «¡DJ DJ Nando»: si el nombre ya empieza por la clase, no se repite.
    - Fuego y Foc: el tipo es «Fuego» en todos los datos. «Foc» solo queda en el nombre del ataque «Nit del Foc», que es un nombre propio.
25. **Varios.**
    - La persiana de Alvarito ya tenía su mensaje («Volved con 7 medallas»). El problema era acertar la casilla de la puerta, y se arregla con el punto 19.
    - La Orxata se llama ahora «Granissat», para que no se confunda con la Horchata (+20).
    - El cursor de la sustitución por KO está arreglado (punto 1).
    - La primera vez que se abre el carnet con fama, se explica «ARRIBA: fama».
26. **Frases propuestas, en `src/data`:**
    - Marc: «—Sube despacito, que el crío duerme y Joseja hace como que no.»
    - Villa: «—Si no oyes el bombo, mira las baldosas, figura, que para eso brillan.»
    - Revancha: «—Aviso: si pierdes, Cis te cura y te deja la cartera a dieta.»
    - Tienda: «—Xe, ¿tenéis horchata fría o de la de sufrir?»
    - Derrota: «—Nada, a curar y a fingir que ha sido estrategia.»
    - Albufera: «—Aquí el que no pesca, se moja. Literal.»

## Lo que no se ha arreglado, y por qué

- **Espaldas de Fogueret, Masclet, Bengaleta y Petardet:** son el mismo dibujo sin cara. Hace falta dibujarlas de nuevo, y eso es trabajo de gráficos, no de código.
- **La casilla negra junto a la antorcha de Marz, la barra de PS del rival en negro y la espalda que desaparece al sacar un bicho:** no las he reproducido en panorámico ni en el iPhone 13 del emulador. En `texturas_atlas.cjs` no hay texturas que falten. Quedan en la lista de Alex.
- **Pestañas de la mochila en combate:** el «ESTADO» que vio Muse ya no existe (las pestañas son CURAR, TARONJAS, CLAVE y MEDALLAS). A 320 px de ancho caben, pero hay que mirarlas en vertical.
- **«7·TORRENT» y «RUTA6·MISLATA»:** las señales tienen el texto entero en el mundo («RUTA 7 · TORRENT»). Lo que vio Muse es la señal cortada por el borde de la cámara en panorámico. Sin cambio.
- **32 casillas que se siguen pisando:** las de `pisable` en el punto 19, porque taparlas dejaría sin paso.
- **Commits por bloque:** los tres bloques se subieron en commits separados, pero en el mismo push. Los bloques 2 y 3 se escribieron mientras corría la batería del 1, y partir los ficheros compartidos después no merecía el riesgo.

## Lista para Alex (vertical y con el dedo), por tramos

Abre `/plata-o-lloro/historia/?tramo=N`.

**Tramo 1** (`?tramo=1`, partida nueva)
- [ ] Elegir inicial: la ficha no queda tapada por el Sí/No, y el tipo y los fuertes/débiles se leen.
- [ ] VALE sin nombre: pregunta antes.
- [ ] Mamá: hablarle de frente, y que el sofá y la tele no se pisen.
- [ ] Gimnasio de Marz con el dedo: bordes de pared, alfombra hasta Marz, Pep apartado y textos amarillos enteros.
- [ ] Combate: machacar A con el dedo no elige nada, y B sale de BICHOS y de MOCHILA.
- [ ] La Llimona/Taronja que se lanza (en el móvil, con WebGL, la Llimona sale amarilla).

**Tramo 2** (`?tramo=2`)
- [ ] Penaltis de Ra: el portero se ve (no es un cuadrado negro).
- [ ] Juan: el aviso de la pizarra y las opciones enteras en vertical.
- [ ] Mochila en combate: pestañas legibles y el primer objeto entero.
- [ ] Huir de un entrenador: el mensaje con su nombre.

**Tramo 3** (`?tramo=3`)
- [ ] Torre de Joseja: la escalera sin carritos, el objetivo 1/3 y 2/3, y Joseja con los tres.
- [ ] Kebab: comprar y seguir andando sin atascarse.
- [ ] Torrent: no se pisan tejados, y «TORRE DE JOSEJA» entera y sin tapar la puerta.
- [ ] Ruta 7 cerrada con su mensaje antes de la 5ª medalla.

**Tramo 4** (`?tramo=4`)
- [ ] Pesca de Gregor con el dedo: «¡AHORA!» grande y tiempo de sobra.
- [ ] Entrar en el gimnasio de Gregor desde cualquiera de las dos casillas del felpudo.
- [ ] Villa: el aro del golpe en vertical, las 4 puertas sin sonido y las abiertas que siguen abiertas.
- [ ] Ruta 8: las señales BENIMACLET y ALBORAYA separadas.

**Tramo 5** (`?tramo=5`)
- [ ] Mascletà con el dedo: rojo con tiempo, no se entra en rojo y la cámara no marea.
- [ ] Liga y campeón: la lista de la pausa (revanchas x/8, legendarios x/4, ▶ en el siguiente).
- [ ] Revancha: el aviso de la mitad de la plata, «No» por defecto y niveles 42-47.
- [ ] Legendario con Llimona en rojo (unas 3 de cada 10).
- [ ] Sala de la fama: nombres largos dentro de su tarjeta.
- [ ] Guardar en la Liga y en el campanario: el nombre del sitio, no el ID.
- [ ] Marz (antorcha) y combate: ¿se ve alguna casilla negra, la barra de PS del rival en negro o una espalda que desaparece? (no reproducido aquí)
