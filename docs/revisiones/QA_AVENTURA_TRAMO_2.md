# QA_AVENTURA_TRAMO_2 — PLATA O LLORO: La Historia

> Sesión en vertical (capturas 540×1171, formato móvil) durante unos 85 minutos reales, de los 90 máximos. No se ganó ni la 3ª ni la 4ª medalla: la mayor parte del tiempo se perdió orientándome entre Paterna, Burjassot, Benicalap y Marxalenes antes de encontrar la salida oeste de Paterna, y después buscando la puerta del gimnasio de Juan en Riba-roja. No hubo ningún atasco único de más de 10 minutos, pero sí desorientación acumulada muy alta.

## Partida preparada al empezar

URL: https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=2

Al cargar apareció literalmente: «Partida del tramo 2 cargada: 2 medallas, al salir del gimnasio de Félix. Se guarda». No preguntó por sustituir ninguna partida anterior.

- Ciudad inicial: Paterna, junto al gimnasio de Félix.
- Dinero inicial: 5.790 de plata.
- Equipo inicial, a PS completos: Fogueret Nv20 61/61; Mosquitigre Nv17 54/54; Rateta Nv18 51/51; Ratpenat Nv16 50/50; Petardet Nv15 40/40; Ninotet Nv14 38/38.
- Mochila inicial: Horchata ×5 (restaura 20 PS); Taronja ×7; Mandarina ×1 («Más fácil que la Taronja»); Medalla Cagalló; Medalla Careta; Caña; Valenbisi marcado «DESACTIVADO».
- Objetivo que da el juego: al abrir el móvil del grupo, Juan espera en Riba-roja con «preguntitas» e Isa da una pista sobre su tardanza. Fuera del móvil no se vio ningún objetivo permanente en pantalla; el icono del móvil tenía un punto rojo al empezar.

## 0. Resumen: los 5 problemas más graves, por orden

1. **Orientación insuficiente hacia el siguiente gimnasio.** El móvil dice que Juan está en Riba-roja, pero nada indica que la salida correcta es el oeste de Paterna por la Ruta 4. No hay objetivo permanente, el mapa solapa pin y etiquetas, las ciudades reutilizan la misma plantilla y las flechas naranjas de salida no siempre están en la fila intuitiva. Resultado: exploré Burjassot, Benicalap, Marxalenes y su parque este antes de encontrar la Ruta 4, y luego pasé de largo el gimnasio de Juan hasta el bancal/aeropuerto sin entrar. En 85 minutos no llegué a jugar ningún puzle de gimnasio.
2. **Raquel con Pilotàs Nv33 junto a Marxalenes sin aviso de peligro.** Con equipo Nv14–20, Placaje derrotó de un golpe a Fogueret Nv20 (61→0), Rateta Nv18 (51→0) y Mosquitigre Nv17 (54→0). Solo gané porque Ninotet era inmune a Placaje. Además el combate parecía salvaje: HUIR estaba en gris sin explicación y solo al intentar capturar salió «¡No se puede capturar el bicho de otro!».
3. **Ruta 4 como muro de desgaste en el primer intento.** Cinco entrenadores seguidos (Sergio, Nuria, Toni, Ximo y Pepa) con bichos Nv17–20, varios con dos bichos. Llegué a Pepa con cuatro bichos KO y perdí todo el equipo. En la revancha, curando antes en Paterna, Fogueret Nv21–22 derrotó a Taronjeta Nv20 y Abelleta Nv20 sin recibir daño: el salto entre «imposible por desgaste» y «trivial con ventaja de tipo» es muy brusco.
4. **Entradas encoladas/perdidas en menús de combate.** Pulsar Enter para avanzar texto a veces también seleccionaba LUCHAR o reabría la mochila tras usar un objeto; el cursor recuerda la última posición sin que se note; pulsaciones durante mensajes se pierden. Causó ataques y aperturas de menú no deseados en varias ocasiones.
5. **Recargar devuelve al último centro de bichos, no a la posición de campo.** Tras evolucionar Petardet→Masclet y Rateta→Ratassa en el bancal al norte de Riba-roja, recargué: la partida conservaba 2 medallas y 2 h 47 min, pero al continuar aparecí dentro del centro de bichos de Riba-roja, no donde estaba. Si es intencionado, no se avisa en ningún sitio.

## 1. Bugs confirmados

- **[Media] Retratos flotantes tras curar.** Dónde: centros de bichos de Marxalenes, Paterna y Riba-roja. Pasos: hablar con la enfermera/enfermero, curar y cerrar el diálogo. Esperado: el retrato desaparece con la caja de diálogo. Real: el retrato grande queda flotando en la esquina inferior derecha sin caja de diálogo; se repitió tras curar, tras reaparecer por derrota contra Pepa y en Riba-roja. La etiqueta del nombre se leía truncada («CIS» en Marxalenes).
- **[Media] Recarga sin conservar la posición de campo.** Dónde: bancal/aeropuerto al norte de Riba-roja → recarga. Pasos: evolucionar dos bichos en la ruta, recargar la página, menú → Historia → continuar. Esperado: volver al punto donde estabas o aviso de que vuelves al centro. Real: apareces dentro del centro de bichos de Riba-roja. El resto del progreso (medallas, tiempo 2 h 47 min) sí se conservó.
- **[Media] HUIR en gris sin explicación en combate de entrenadora.** Dónde: Raquel, parque este de Marxalenes. Pasos: entrar en combate contra Pilotàs Nv33. Esperado: que se vea que es combate de entrenadora o por qué no se puede huir. Real: HUIR en gris, sin nombre de entrenadora visible; solo al intentar capturar apareció «¡No se puede capturar el bicho de otro!».
- **[Media] Entradas encoladas en combate.** Dónde: varios combates (Pepa, Garrofó de Batiste, Pilotet de Iker). Pasos: pulsar Enter para avanzar el texto de fin de turno. Esperado: una pulsación, una acción. Real: la misma pulsación a veces también confirmaba LUCHAR o reabría la mochila tras usar una Horchata; en listas de bichos las pulsaciones durante mensajes se perdían y el cursor volvía al primer bicho.
- **[Baja] Texto cortado en objetos clave, en vertical.** Dónde: Mochila → objetos clave. «Valenbisi» y «DESACTIVADO» quedaban cortados por el borde inferior del marco.
- **[Baja] Móvil con textos cortados/solapados, en vertical.** Dónde: pausa → Móvil. El subtítulo del chat y un mensaje superior de Javi quedaban parcialmente cortados y solapados con los avatares. El objetivo de Juan sí pudo leerse.
- **[Baja] Descripción de ataque parcialmente tapada, en vertical.** Dónde: menú de ataques de Fogueret. Al seleccionar Rueda de fuego, la caja izquierda mostraba «Rueda en llamas. Puede quemar.» con el borde superior recortado y «FUEGO» pegado al borde inferior.
- **[Baja] Personaje tapado por tejados, árboles y hierba.** En varias ciudades y rutas el personaje quedaba casi invisible tras tejados/árboles y en hierba alta parecía desaparecer, lo que dificultó alinear casillas con puertas y salidas (salida oeste de Paterna, valla de la Ruta 1, puerta del gimnasio de Riba-roja).
- **[Baja] Tiles que no encajan.** En Paterna se vio un cuadrado verde liso sobre arena; en la Ruta 4, un rectángulo verde con un objeto dentro del río. No confirmé que fueran interactuables; visualmente parecían gráficos rotos.
- **[Baja] Compra con confirmación confusa y saldo con retraso.** Dónde: estanco de Burjassot. El selector de cantidad no se vio al principio; después apareció «¿Cuántos? 1» y «Total: 70 (2)». Pulsar Enter alternaba entre confirmar la compra y cerrar el mensaje, y en una compra de Mandarina el saldo siguió mostrando 5.790 antes de actualizarse. Gasto total observado: 5.790→5.470 (320 de plata en mandarinas y fartons).
- **[Baja] Carga lenta con pantalla negra.** Cada recarga tardó unos 12 segundos con pantalla negra y mensajes de carga de bichos antes del título «PLATA O LLORO / PULSA A». No es un cuelgue, pero sin barra de progreso parece que se ha colgado.

## 2. Posibles bugs

- **Ninotet recuperó PS de forma inesperada contra Pilotàs.** Estaba 12/38 y tras usar Sombra y recibir un Placaje sin efecto apareció 38/38, sin mensaje claro de curación o drenaje. Puede ser efecto de Sombra no explicado o bug de PS. Visto una vez, no reproducido.
- **Siestecita curó muy poco.** Ratpenat pasó de 2 a 5 PS en una ocasión. No confirmé si es el efecto previsto.
- **Sprite de Petardet casi invisible durante una animación** contra Taronjeta de Pepa: silueta muy tenue o desaparición momentánea durante Empujón. Puede ser parpadeo normal de animación.
- **NPC que no combaten.** Sara (Ruta 3), Amparo (Ruta 1) y el vigilante de la Ruta 1 dieron diálogo sin combate. El vigilante mencionó la Medalla Careta y dejó pasar. Puede ser intencionado o que ya estuvieran derrotados en la partida preparada.
- **Hueco de la valla de la Ruta 1 junto a Amparo.** La valla parecía continua y el personaje se enganchó repetidamente; al final crucé rodeando por el este. No confirmé bloqueo total: lo dejo como claridad/navegación.
- **Penalización por derrota no visible.** Tras perder contra Pepa y reaparecer en Marxalenes tenía 3.705 de plata; no pude separar premios acumulados de penalización porque varios mensajes de premio se avanzaron demasiado rápido.
- **PS máximos de Fogueret.** Al subir a Nv22 quedó 66/66 y más tarde, ya Nv23, 68 de máximo; durante un combate se vio 63/66 tras curar en Paterna, probablemente porque el máximo había subido al nivelar. No lo confirmo como bug.

## 3. UX y claridad

- **Sin objetivo visible fuera del móvil.** El único objetivo está dentro del chat del grupo; en el mapa no hay marcador ni recordatorio. Un jugador que no abra el móvil no sabe ni que debe ir a Riba-roja.
- **El mapa no orienta lo suficiente.** Muestra carreteras, pero el pin y las etiquetas se solapan; al principio parecía señalar Burjassot/Benicalap. No marca el gimnasio objetivo.
- **Ciudades demasiado parecidas.** Paterna, Burjassot, Benicalap, Marxalenes y Riba-roja reutilizan plantilla: centro de bichos, TABACOS, casas, carretera y edificio principal. Confundí ciudades y salidas varias veces. Riba-roja se distingue algo más por el molino.
- **Salidas poco legibles.** La salida oeste de Paterna funciona por una fila concreta de la carretera norte; probé acera norte, carretera y acera sur varias veces antes de salir. Lo mismo con la puerta del gimnasio de Riba-roja: la flecha naranja está en la acera, pero el personaje tapado por árboles y las farolas/carteles que bloquean la acera hacen muy costoso alinearse. Pasé de largo hasta el bancal y el aeropuerto.
- **Carteles confusos.** El de la Ruta 2 decía «RUTA 2 · Benicalap ⬅ Burjassot» con referencia a «Explanada»; durante la exploración la dirección resultó confusa.
- **NPC que orientan: pocos y tardíos.** El vecino de Riba-roja sí avisa de que Juan pregunta de todo antes de dejarte pasar, e Iker en el bancal orienta hacia Mislata, pero eso ya es pasada la zona del gimnasio 3. En Paterna nadie me indicó la salida oeste.
- **Combate de entrenador no identificado.** No se muestra claramente el nombre del entrenador rival en la pantalla de combate (Raquel, Iker): el Pilotet de Iker parecía salvaje hasta que intenté huir y salió «¡No puedes huir de un combate contra un entrenador!».
- **Cursor de combate con memoria silenciosa.** Recuerda LUCHAR/MOCHILA/HUIR y el ataque elegido entre turnos y combates; sin fijarse, Enter confirma cosas no deseadas. Los triángulos de eficacia junto a los ataques ayudan, pero no se explican.
- **Aprender ataque como cuarto ataque: claro.** Ninotet aprendió Cartón piedra a Nv15 teniendo 3 ataques y el proceso fue limpio. No llegué a ver la pantalla de aprender un ataque teniendo ya 4, así que no puedo valorar si muestra bien tipo, potencia, precisión y efecto de cada opción para decidir cuál olvidar. En el menú de ataques sí se ven tipo, POT, PREC y PP del ataque seleccionado (p. ej. Rueda de fuego: FUEGO, POT 60, PREC 100, PP 25; Mueca: NINOT, POT 30, PREC 100, PP 30, puede paralizar; Chispa: FUEGO, POT 40, PREC 100, PP 25, «Chispas. Puede quemar.»).

## 4. Equilibrio (con números)

- **Rutas de retroceso triviales.** Ruta 1 y alrededores: salvajes Nv2–5 (Panerola Nv3, Colomet Nv5, Rateta Nv2, Gatet Nv5) contra equipo Nv14–20. Experiencia mínima; huir fue fácil. Hamaqueta salvaje Nv12 en la Ruta 3 estaba más acorde, pero una Mandarina a vida completa falló la captura.
- **Raquel (parque este de Marxalenes): desproporcionada.** Pilotàs Nv33 contra equipo Nv14–20. Placaje: Fogueret 61→0, Rateta 51→0 («muy eficaz»), Mosquitigre 54→0. Empujón dejó a Ratpenat Nv16 en 2/50. Solo Ninotet Nv14, inmune a Placaje, ganó con Mueca/Sombra y parálisis. Sin aviso previo de peligro junto a una ciudad temprana.
- **Ruta 4, primer intento (sin curar en Paterna): derrota total.** Sergio (Pilotet Nv17), Nuria (Mosquit Nv17, Colomet Nv18), Toni (Carxofeta, Caragol Nv18), Ximo (Granoteta Nv19, Musclet Nv19) y Pepa (Taronjeta Nv20, Abelleta Nv20). Fogueret bajó 61→47→38→21 (subiendo a Nv21) y cayó contra Ximo; llegué a Pepa con Fogueret, Rateta, Mosquitigre y Ratpenat KO, y Petardet Nv17 y Ninotet Nv17 cayeron contra Taronjeta/Abelleta. Reaparecí en Marxalenes, último centro usado, no en Paterna.
- **Ruta 4, revancha (curando en Paterna): trivial.** Fogueret Nv21 derrotó a Taronjeta Nv20 de una Rueda de fuego, subió a Nv22 (66/66) y derrotó a Abelleta Nv20 de otra, sin recibir daño. Premio: 360 de plata. Los entrenadores ya derrotados (Sergio, Nuria, Toni, Ximo) no volvieron a combatir al repasar la ruta.
- **Bancal/aeropuerto al norte de Riba-roja: duro pero justo con ventaja de tipo.** Batiste: Garrofó Nv22 aguantó tres Ruedas de fuego subiéndose la defensa (Fogueret Nv22 bajó 66→55→51→40→30; usé 1 Horchata, +20 PS; premio no anotado; 565 de experiencia). Rubén: Pilotet Nv22 y Mosquitigre Nv23, ambos cayeron con Rueda de fuego y quemadura (Fogueret acabó 32/68 ya Nv23). Iker: Pilotet Nv23 cayó de una Rueda de fuego (591 de experiencia). Salvajes del bancal: Pilotet Nv22 y Nv23.
- **Experiencia generosa y repartida.** Hay reparto a todo el equipo: subieron bichos que no atacaban. En la sesión: Fogueret 20→23, Mosquitigre 17→20, Rateta 18→20 (evolucionó a Ratassa), Ratpenat 16→19, Petardet 15→18 (evolucionó a Masclet), Ninotet 14→19. Las dos evoluciones se vieron completas y fueron claras.
- **Dinero: sobra.** Empecé con 5.790, gasté 320 en Burjassot, tras la derrota contra Pepa tenía 3.705 y acabé con 5.205 de plata sin farmear. Precios del estanco de Burjassot: Taronja 20, Mandarina 60, Horchata 30, Fartó 70, Agua 25, Cremaet 200, Antimosquits 35, Bitllet de metro 50. Con esos precios, el dinero no limita nada en este tramo.
- **Curaciones en centro: 4** (Marxalenes tras Raquel, reaparición tras Pepa en Marxalenes, Paterna antes de la revancha y Riba-roja al llegar). Objetos de curación en combate: 1 Horchata. Capturas intentadas: 1 Mandarina fallida contra Hamaqueta Nv12 a vida completa; ninguna captura conseguida en el tramo.

## 5. Lo que funciona bien

- La partida preparada `?tramo=2` cargó correctamente con 2 medallas en Paterna y el mensaje de carga es claro.
- El guardado persiste tras recargar: medallas, equipo, evoluciones, entrenadores derrotados y tiempo se conservan (comprobado dos veces, la última con 2 h 47 min).
- Mantener pulsada la cruceta camina de forma continua y las flechas de teclado ayudan a alinearse casilla a casilla.
- El menú de pausa reúne equipo, mochila, mapa, móvil, tipos, carnet, guardar y salir; la pantalla de equipo muestra nivel, PS y barra de experiencia.
- En combate se ven nivel, barra de PS, PS numéricos propios, estado (parálisis, quemadura), mensajes de eficacia y, al elegir ataque, tipo/POT/PREC/PP.
- Hay reparto de experiencia y las evoluciones (Petardet→Masclet, Rateta→Ratassa) se presentan con claridad.
- Aprender un cuarto ataque (Cartón piedra) fue limpio.
- Los centros de bichos curan todo el equipo y restauran PP; la derrota devuelve al último centro usado conservando niveles y progreso.
- El humor, los nombres locales y los diálogos coloquiales funcionan y no se han tratado como fallos.

## 6. Cobertura y estado exacto final

Probado de verdad: partida preparada y objetivo del móvil; Paterna, Ruta 3, Burjassot, Ruta 2, Benicalap, Ruta 1, Marxalenes y su parque este (Raquel); compra en estanco; intento de captura; Ruta 4 completa con derrota y revancha contra Pepa; Riba-roja (centro de bichos, vecino, exterior del gimnasio); bancal/aeropuerto al norte de Riba-roja con Batiste, Rubén e Iker; dos evoluciones; aprendizaje de cuarto ataque; recargas de guardado en Marxalenes y tras las evoluciones.

NO probado por falta de tiempo: el interior y el puzle del gimnasio 3 de Juan (no conseguí entrar: me pasé al bancal y se acabó el tiempo), el gimnasio 4 y su puzle, la pantalla de aprender un ataque con 4 ya aprendidos, captura conseguida, cueva interior de la Ruta 3, metro/Valenbisi, pesca con la Caña, Liga y post-juego. Por tanto, no puedo valorar si los puzles de los gimnasios 3 y 4 se entienden o bloquean.

Estado exacto final para reanudar (tras la última recarga, dentro del centro de bichos de Riba-roja):

- Medallas: 2 (Cagalló y Careta). Dinero: 5.205 de plata. Tiempo de partida mostrado: 2 h 47 min (incluye el tiempo de la partida preparada).
- Equipo: Fogueret Nv23 21/68; Mosquitigre Nv20 62/62; Ratassa Nv20 57/57; Ratpenat Nv19 56/56; Masclet Nv18 47/47; Ninotet Nv19 48/48.
- Mochila aproximada: Horchata ×4, Fartó ×2, Taronja ×8 (encontré una en el bancal), Mandarina ×3, Caña, Valenbisi desactivado y las 2 medallas. No compré Bitllet de metro.
- Objetivo siguiente: curar en el centro de Riba-roja, entrar por fin al gimnasio de Juan (edificio al este/noreste de la ciudad, puerta con flecha naranja en la acera norte), resolver su puzle, ganar la 3ª medalla y recargar después para comprobar el guardado; después seguir hacia Mislata, que es hacia donde orienta Iker, en busca del gimnasio 4.
