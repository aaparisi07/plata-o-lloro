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

## 7. Gimnasios 3 y 4

### Resumen de lo más grave

- Conseguida la 3ª medalla, la **Medalla Manega**, en el gimnasio de Juan de Riba-roja. No llegué al gimnasio 4 dentro de la hora: tras curar, el este de Ruta 4 me llevó a **Paterna**, no a Mislata; al volver y buscar la bajada a Mislata se acabó el tiempo de sesión. Por tanto, del gimnasio 4 no vi puzle, entrenadores, líder ni medalla, y no invento nada de él.
- Lo más grave es de guardado/posición: tras ganar a Juan recargué y reaparecí correctamente frente a Juan con 3 medallas; pero al recargar al final, estando en Ruta 4, el guardado decía literalmente «GIMNASIO DE JUAN» y reaparecí en la entrada del gimnasio de Juan. Se conservaron medallas, equipo, niveles, PS y plata, pero se perdió la posición en Ruta 4.
- El puzle de Juan es justo y se entiende si lees las pizarras antes de pisar cada puerta; si no, cada respuesta incorrecta te obliga a repetir el combate contra Salva y la pregunta cambia. Yo fallé 4 veces antes de leer bien la primera pizarra y tardé unos 14 minutos en cruzar las tres salas, combates incluidos.

### Verificación inicial del guardado

Entré en https://aaparisi07.github.io/plata-o-lloro/historia/ sin parámetros, sin cargar partida preparada y sin sustituir el guardado. En un primer navegador apareció otra partida («Tester / 1 medalla · 3 bichos / 1 h 19 min», 510 de plata, Brasilla Nv10, Rateta Nv4, Gatet Nv8); paré y, al reintentar en el navegador indicado por el creador, apareció la partida de Riba-roja: «CONTINUAR / 2 medallas · 6 bichos / 2 h 47 min», dentro del centro de bichos.

Diferencias literales frente al estado esperado al continuar en ese navegador: pausa con **4.065 de plata** y no 5.205; equipo tras curar **Fogueret Nv22 65/65, Mosquitigre Nv19 60/60, Rateta Nv19 55/55, Ratpenat Nv18 54/54, Petardet Nv17 45/45, Ninotet Nv18 46/46**, es decir, un nivel por debajo de lo descrito y todavía sin evolucionar Rateta→Ratassa ni Petardet→Masclet. Las 2 medallas y el tiempo 2 h 47 min sí coincidían. Lo dejo como hallazgo de guardado: el guardado recuperado era ligeramente anterior al descrito.

### Bugs confirmados

- **[gravedad Alta] Recargar fuera de un interior devuelve al gimnasio de Juan.** Dónde: Ruta 4, tras salir de Riba-roja, curar, ir a Paterna, volver a Ruta 4 y pelear/huir de salvajes. Pasos: estar en Ruta 4 con 3 medallas, 6.705 de plata y equipo Fogueret Nv26 65/76, Mosquitigre Nv22 67/67, Ratassa Nv21 63/63, Ratpenat Nv20 0/60, Masclet Nv20 0/53, Ninotet Nv20 54/54; recargar la página; entrar en HISTORIA. Esperado: continuar en Ruta 4 o en un punto de guardado coherente con la posición. Real: la pantalla de continuar decía «Salva / 3 medallas · 10 bichos / 3 h 01 min / GIMNASIO DE JUAN» y reaparecí en la entrada del gimnasio de Juan, sobre la alfombra roja de salida. Medallas, equipo y plata se conservaron; la posición no.
- **[gravedad Media] El estado recuperado no era exactamente el estado final de la sesión anterior.** Dónde: centro de bichos de Riba-roja al continuar. Pasos: entrar sin parámetros y elegir CONTINUAR. Esperado según el encargo: 2 medallas, 5.205 de plata, equipo Nv18-23 con Ratassa y Masclet ya evolucionados. Real: 2 medallas y 2 h 47 min, pero 4.065 de plata y equipo Nv17-22 con Rateta y Petardet sin evolucionar. No bloqueó el tramo, porque los combates repetidos de Salva subieron niveles y provocaron las evoluciones, pero sí cambió el equilibrio inicial.
- **[gravedad Baja] Opciones del quiz recortadas/solapadas por la caja de Juan.** Dónde: puertas del gimnasio de Juan. Ejemplos literales vistos: «Gregor, con el i20» con el principio de la opción pegado al borde izquierdo; en la tercera puerta, «¿Quién conduce el domingo?» con opciones «Marz», «Ra» y «Joseja» parcialmente tapadas por la caja «JUAN (altavoz)». Esperado: leer las tres opciones completas. Real: hay que inferir alguna opción por el contexto de la pizarra.
- **[gravedad Baja] Textos de interfaz solapados en móvil y en aprendizaje de ataques.** Dónde: app CARNET y pantalla de aprender ataque con 4 ya aprendidos. Real: en CARNET se veían a la vez «A: compartir B: volver» y «A: elegir B: volver» solapados; al aprender «Hacer pesas»/«Cremà», las etiquetas «NUEVO» y «EL QUE OLVIDA» quedaban pegadas al marco/icono de tipo. La información importante sí se leía: tipo, PP, potencia, precisión y descripción del ataque nuevo y del olvidado.
- **[gravedad Baja] La descripción de ataque en combate tapa parte de la placa del bicho.** Dónde: combate, al seleccionar «Rueda de fuego». Real: la caja «Fuego · PP 15 · Pot 70 · Prec 100 / Rueda envuelta en llamas. Puede quemar.» se solapaba con la placa inferior izquierda. No impidió elegir.
- **[gravedad Baja] Parche verde en el río de Ruta 4.** Dónde: Ruta 4, río/acequia central. Real: un rectángulo verde liso con un pez rompía la textura del agua. Solo visual.
- **[gravedad Baja] Fartó no explica su efecto en combate.** Dónde: MOCHILA contra Juan, con Fogueret a 5/74. Pasos: abrir MOCHILA, bajar hasta «Fartó ×2» y usarlo. Real: el juego respondió «¡No hace nada!» sin que en la lista se viera descripción del objeto, a diferencia de «Horchata +20 PS ×5» y «Churro +10 PS ×3». Si Fartó es para revivir o para otro estado, la interfaz no lo dice ahí.

### Posibles bugs

- **[posible, gravedad Media] La manguera de los jardineros devuelve a la entrada de la sala sin dejar claro el radio seguro.** En la primera sala, cruzar por el centro me devolvió a la entrada con «¡La manguera te ha dado de lleno! ¡De vuelta a la entrada!»; rodear por el borde derecho funcionó. En la segunda sala, subir por el centro también me devolvió al inicio de esa sala; rodear por la derecha funcionó. No vi un indicador previo de línea de visión ni de alcance. Puede ser intencionado como puzle de sigilo, pero la primera vez se aprende solo fallando.
- **[posible, gravedad Baja] Evoluciones que se completan durante la espera sin pantalla final clara para mí.** Petardet empezó a evolucionar tras un combate con Salva y, al volver al mapa, ya era Masclet; Rateta evolucionó a Ratassa en otro combate repetido. No se perdió la evolución, pero en mi sesión la confirmación visual fue fácil de perder entre mensajes de EXP.
- **[posible, gravedad Baja] El tiempo mostrado avanza menos que el tiempo real de sesión.** Al continuar marcaba 2 h 47 min; tras ganar la medalla y recargar, 2 h 57 min; al final, 3 h 01 min. Mi sesión real fue de unos 46 minutos de juego efectivo dentro de la hora. Si el contador excluye combates/menús, no se indica.

### UX y claridad de los puzles

#### Gimnasio 3: Juan, en Riba-roja

El gimnasio es un invernadero de tres salas seguidas, cada una con una pizarra a la izquierda de la puerta, un jardinero/vecino que moja si cruzas su zona y una pregunta de Juan por altavoz al pisar la puerta. La guía que encontré dentro fue el NPC de la entrada, con texto literal: «¡Ey! Yo soy Vicent, el del invernadero. Juan pregunta en cada puerta. Si fallas, te pelea el vecino de la sala. Lee la pizarra, que Juan pregunta.» Ese texto explica la norma, pero yo lo leí tarde: primero fui a la puerta, fallé y repetí combates.

Las pizarras son la clave y están bien colocadas si las buscas: se leen situándote debajo y pulsando A mirando arriba. Textos literales que vi:

- Pizarra 1: «QUEDADA / viernes a las 22:30 en el Rioja. Viene Gregor con el i20.» y después «Si alguien no puede, que avise en el grupo.»
- Pizarra 2: «QUEDADA / sábado a las 13:00, paella en el chalet de Villa. El coche lo lleva Ra. Félix se queda el coche el domingo.»
- Pizarra 3: «QUEDADA / domingo a las 18:00, futbolín en el bar de Riba-roja. Conduce Joseja.» y «Quien pierda paga la ronda.»

Preguntas que me salieron, con respuesta correcta según pizarra:

- «¿A qué hora es la cena del viernes?» Opciones: «A las 22:00», «A las 22:30», «A las 23:00». Respondí 22:00 y fallé; la correcta era 22:30.
- «¿Dónde es la cena del viernes?» Opciones: «En el casal», «En el Mercadona», «En el Rioja». Respondí «En el casal» y fallé; la correcta era Rioja.
- «¿Quién trae el coche el viernes?» Opciones vistas: «Gregor, con el i20», «Alvarito», «Nadie, en metro». Respondí Alvarito y fallé; la correcta era Gregor.
- Segunda puerta: «¿Dónde es la paella del sábado?» Opciones: «En la playa», «En el chalet de Villa», «En el casal». Acerté «En el chalet de Villa», aunque llegué a la puerta antes de leer la pizarra 2; luego volví a leerla para documentarla.
- Tercera puerta: primero «¿Quién conduce el domingo?» con opciones «Marz», «Ra», «Joseja»; respondí Marz y fallé, porque la pizarra 3 dice Joseja. Después de leerla, me salió «¿A qué hora es el futbolín del domingo?» con «A las 17:00», «A las 19:00», «A las 18:00»; respondí 18:00 y pasé.

Cuando aciertas, Juan dice literalmente: «¡Eso es! Pasa.» Cuando fallas: «No. A hablar con el vecino.» y el vecino de la sala te pelea. Tras ganar ese combate, vuelves a quedar ante la puerta y Juan hace otra pregunta del mismo bloque; no se abre la puerta por ganar el combate. Esto es justo si has leído la pizarra, porque las tres respuestas de cada sala están en ella; pero es duro si entras a la puerta sin leerla, porque B no cancela la pregunta y el castigo es repetir un combate completo con reparto de EXP mensaje a mensaje.

No encontré softlock: siempre pude volver a la pizarra tras el combate, leerla y reintentar. Tampoco tuve que recargar ni usar «Reiniciar la sala» de la pausa del gimnasio, aunque esa opción existe junto a «Seguir» y «Abrir el móvil». El riesgo no es bloquearse, sino farmear sin querer: Salva se puede pelear repetidamente fallando preguntas, y eso subió mi equipo varios niveles antes de Juan.

Tiempo en el puzle: entré en el gimnasio hacia las 22:40 y crucé la tercera puerta hacia las 22:54. Unos 14 minutos, con 4 respuestas incorrectas y 4 combates contra Salva. Sin esos fallos, leyendo las tres pizarras antes de cada puerta, el puzle debería ser de pocos minutos.

#### Mapa y ruta a Mislata

Tras la medalla curé en el centro de Riba-roja y salí al este por Ruta 4. En Ruta 4 vi a Pepa en el camino, que dice literalmente: «Yo soy Pepa. ¿Vas al gimnasio de Juan? Está en Riba-roja, el invernadero grande. Lleva agua, que pregunta mucho.» No conseguí hablar con Iker en el bancal dentro del tiempo; sí vi al NPC con sombrero de paja dentro del bancal, pero entre cercas, hierba alta y salvajes no llegué a activar su diálogo.

El este de Ruta 4 me llevó a Paterna. Solo al pulsar B y abrir el mapa del móvil vi literalmente «Estás en: Paterna». El mapa ayudó a entender que Mislata quedaba al sur/sureste y que Paterna no era el destino, pero sus etiquetas del norte se solapan: se leía «PAT…NA» con el pin encima, y también «BURJASSOT / BENICALAP» y «BENIMACLET / ALBORAYA» muy pegados. El pin rojo de posición se ve, pero en la zona de Paterna tapa parte del nombre.

Estuve más de 10 minutos sin saber a dónde ir entre salir de Riba-roja, llegar a Paterna, volver a Ruta 4 y buscar la bajada a Mislata. Estaba exactamente en Ruta 4 y en Paterna, probando salidas este/oeste y huecos entre árboles al sur; el sur de Ruta 4 y el sur de Riba-roja me parecieron cerrados por árboles/acequia, y no encontré la bajada a Mislata antes de que se acabara la hora. Lo dejo constancia como problema de orientación de esta sesión, sin reabrir lo ya apuntado en el informe anterior.

#### Gimnasio 4

No llegué a Mislata ni al gimnasio 4. No vi su puzle, ni carteles, ni guía, ni entrenadores, ni líder, ni medalla. Cobertura de esta parte: no realizada por falta de tiempo tras el desvío a Paterna y la búsqueda de la ruta sur.

### Equilibrio con números

#### Entrenador repetido de las puertas: Salva

Equipo de Salva visto: **Bajoqueta Nv18** y **Carxofeta Nv18**, ambos con icono de planta. En un combate intermedio también apareció **Taronjeta Nv18** en pantalla durante una secuencia de mensajes, pero en los combates completos que pude seguir con calma Salva cerraba con Bajoqueta y Carxofeta; no afirmo un equipo de tres porque esa aparición pudo venir de encadenar mensajes entre combates.

Mi equipo al entrar al gimnasio, tras curar: Fogueret Nv22 65/65, Mosquitigre Nv19 60/60, Rateta Nv19 55/55, Ratpenat Nv18 54/54, Petardet Nv17 45/45, Ninotet Nv18 46/46.

Combate tipo contra Salva: Fogueret usó «Rueda de fuego» (Fuego, PP 15, Pot 70, Prec 100) y debilitó a Bajoqueta Nv18 de un golpe; Carxofeta Nv18 cayó también con un golpe fuerte de fuego en la mayoría de repeticiones, aunque una vez «Chispa» lo dejó casi debilitado y recibió daño de vuelta. Fogueret apenas bajó: en una repetición quedó 66/68 antes de subir de nivel y curarse al subir. Recompensa observada: unos 200 de plata por combate ganado a Salva, porque la plata pasó de 4.065 a 4.465 tras dos victorias; EXP compartida a todo el equipo, con mensajes individuales por bicho.

Efecto de repetirlo 4 veces: Mosquitigre aprendió «Hacer pesas» olvidando «Telaraña»; Ratpenat aprendió «Mareo» olvidando «Empujón»; Petardet evolucionó a Masclet; Rateta evolucionó a Ratassa; Fogueret llegó a Nv25 antes de Juan. Es decir, fallar el quiz no solo castiga con tiempo: también farmea niveles y deja el equipo más fuerte para el líder.

#### Líder Juan

Equipo de Juan visto: **Garrofo Nv22** (planta), **Carxofeta Nv23** (planta) y **Taronger Nv24** (icono naranja; no vi el nombre del tipo en texto). Mi equipo al entrar contra Juan ya iba inflado por las repeticiones: Fogueret Nv25 70/74 al salir, y el resto curado salvo daños de los combates previos; no usé objetos antes de Juan.

Desarrollo con números aproximados de barra/PS:

- Garrofo Nv22: primera «Rueda de fuego» lo dejó a un tercio de PS; Garrofo bajó a Fogueret de 70/74 a 63/74. Segunda «Rueda de fuego» lo debilitó.
- Carxofeta Nv23: cayó de un golpe de fuego.
- Taronger Nv24: fue el salto de dificultad. Primera «Rueda de fuego» solo lo dejó en torno al 70-75% de PS; Taronger respondió y bajó a Fogueret de 63/74 a 35/74, además de dejarlo atrapado en la arena. La arena quitó unos 4 PS por turno. Usé 1 «Horchata» (+20 PS) en Fogueret, pero Taronger lo dejó a 9/74 y luego a 5/74 con la arena.
- Cambié a Ratpenat Nv20 60/60; al entrar recibió 29 de daño y quedó 31/60. «Aletazo» fue muy eficaz y dejó a Taronger en torno al 55%, pero Ratpenat bajó a 8/60 y al turno siguiente Taronger usó «Pedrada» y lo debilitó.
- Saqué a Masclet Nv20 53/53; su ataque «Masclet» (Petardo, Pot 65) dejó a Taronger en torno al 35%, pero Masclet quedó 9/53 y cayó al siguiente intercambio.
- Saqué a Mosquitigre Nv22 67/67; «Zumbido» debilitó a Taronger.

Objetos usados contra Juan: 1 Horchata. Bichos debilitados míos: Ratpenat y Masclet. Fogueret sobrevivió con 5/74. Recompensa: **Medalla Manega** y **2 Bunyols**. Juan dijo literalmente al perder: «Vale, vale. Te has ganado la medalla.» y al entregarla: «Toma: la Medalla Manega. Y dos bunyols, que hoy me siento generoso.»

Equilibrio: Garrofo y Carxofeta son fáciles para un Fogueret Nv25 con fuego; Taronger Nv24 es mucho más duro, pega unos 28-38 por golpe a bichos Nv20-25 y obliga a cambiar o curar. Sin el farmeo previo de Salva, con el equipo inicial Nv17-22, Taronger probablemente habría sido un muro mayor. Con el farmeo, fue un combate justo pero tenso: gané con dos bichos caídos y Fogueret a 5 PS.

#### Salvajes de Ruta 4 y aprendizaje de ataques

En Ruta 4 vi Caragol Nv19, Abelleta Nv17 y Abelleta Nv19. Huir falló una vez contra Abelleta Nv19; Fogueret la debilitó con «Chispa» y subió a Nv26, aprendiendo «Cremà» (Fuego, PP 10, Pot 90, Prec 100, «Puede quemar») olvidando «Chispa» (Fuego, PP 25, Pot 40, Prec 100). La pantalla de aprender con 4 ataques ya aprendidos sí muestra bien qué hace cada ataque: nombre, tipo, PP, potencia, precisión y descripción del nuevo y del que se olvida, con confirmación «¿Seguro que quieres que olvide…?».

### Lo que funciona bien

- La idea del puzle de Juan es clara y temática: tres quedadas de fin de semana escritas en pizarras y preguntas por altavoz en cada puerta. Si lees, aciertas; si no lees, peleas.
- Las pizarras están junto a cada puerta y se pueden releer tras fallar; no hay softlock ni necesidad de recargar.
- La pausa del gimnasio ofrece «Reiniciar la sala», aunque no tuve que usarla.
- El mapa del móvil dice literalmente dónde estás («Estás en: Paterna», «Estás en: Ruta 4») y eso me sacó del error de creer que Paterna era Mislata.
- La recarga tras ganar a Juan conservó medalla, equipo y posición frente a Juan.
- Aprender ataques con 4 ya aprendidos se entiende: compara nuevo y olvidado con datos completos y pide confirmación.
- Taronger como as de Juan da un final de gimnasio con tensión real sin ser imposible.

### Cobertura y estado exacto final para reanudar

Cobertura: centro de bichos de Riba-roja, gimnasio de Juan completo con sus tres salas, pizarras, preguntas, combates contra Salva, líder Juan, Medalla Manega, recarga tras la medalla, salida a Ruta 4, llegada a Paterna, vuelta a Ruta 4, mapa del móvil, salvajes de Ruta 4 y aprendizaje de «Cremà». No cubierto: diálogo con Iker en el bancal, llegada a Mislata, tienda de Mislata, gimnasio 4, su puzle, sus entrenadores, su líder, su medalla y la recarga tras esa medalla.

Estado exacto al parar, tras la recarga final: mapa **Gimnasio de Juan, entrada de la primera sala**, sobre la alfombra roja de salida; medallas **3**; plata **6.705**; tiempo mostrado **3 h 01 min**; equipo **Fogueret Nv26 65/76, Mosquitigre Nv22 67/67, Ratassa Nv21 63/63, Ratpenat Nv20 0/60, Masclet Nv20 0/53, Ninotet Nv20 54/54**. Objetivo siguiente: salir del gimnasio, curar en el centro de Riba-roja porque Ratpenat y Masclet están debilitados, y buscar la ruta correcta a Mislata sin tomar el este de Ruta 4 hasta Paterna como si fuera Mislata; usar el mapa con B en cada duda.
