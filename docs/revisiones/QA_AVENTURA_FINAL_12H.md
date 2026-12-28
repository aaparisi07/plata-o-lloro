# QA_AVENTURA_FINAL_12H — PLATA O LLORO (Historia)

Juego probado: https://aaparisi07.github.io/plata-o-lloro/historia/ — prueba final encargada la noche del 25-12-2026, jugada por bloques entre el 25 y el 26-12-2026, de partida nueva (`?tramo=1`) al post-juego (`?tramo=5`), con saltos de tramo cuando un bloqueo superó los 20 minutos, según la regla de Alex. No se miró código. Los diálogos coloquiales no se cuentan como fallo.

**Limitación de formato, importante:** casi todo se jugó en ventana de escritorio 1920×959 con lienzo casi cuadrado centrado y teclado, no en vertical 400×850 ni con botones táctiles, que no aparecían en escritorio y quedan **sin validar**. El desplazamiento exige mantener tecla/botón; con pulsaciones discretas se avanza ~1 casilla cada 15-50 pulsaciones y mantener con ratón el botón táctil 4 s no movió al personaje en las primeras sesiones. La forma fiable encontrada fue pulsaciones largas en programa en tandas cortas en el mapa y pulsaciones cortas en menús. Eso puede ser limitación de la herramienta de entrada y no del juego con dedo o teclado real, pero condiciona navegación, puzles de ritmo y mascletà. Todo lo no visto va marcado NO PROBADO.

**Cobertura honesta en una frase:** ganadas jugando la 3ª medalla de Juan y la 4ª de Ra; sin probar en secuencia la 1ª de Marz, la 5ª de Joseja, la 6ª de Gregor, la 7ª de Villa, la 8ª de Alvarito, la Liga en secuencia ni el campeón; post-juego probado con revancha de Alvarito perdida, Sala de la fama, campanario de El Micalet y Liga repetida hasta la 3ª élite.

## 0. Resumen: los 15 problemas más graves y valoración general

1. **Escalera de la torre de Joseja sólida.** Con la nave del Team Visto despejada, Marc y Lucía vencidos y kebab comprado, en partida propia y en tramo 3, la escalera de caracol sureste no dispara el cambio de planta por ningún lado. Marc dice «Joseja está arriba. Sube despacito.» y el objetivo en pausa no se actualiza tras despejar la nave. Joseja y la 5ª medalla quedan sin probar.
2. **Gimnasio de Marz a oscuras: Pep bloquea el paso al líder.** Con la luz ya encendida («ya hay luz, figura»), Pep seguidor se coloca en el hueco del pasillo norte y también tapa el hueco de la valla sur de Ruta 1 al volver. Más de 20 minutos entre bloques sin llegar a Marz. La pausa ofrece «Reiniciar la sala», pero reiniciar no debería ser la salida normal.
3. **Puerta de ritmo 4 de Villa sin superar en más de 20 minutos.** Las puertas 1-3 cedieron a intervalos deducidos de ~620/560/500 ms; la 4, a ~440 ms esperados, no cedió con intervalos de 380-575 ms y desfases de 0-320 ms tras el destello. El indicador visual es casi invisible —las baldosas oscilan de brillo con periodo medido de ~1190 ms— y en la práctica es ritmo de audio: problema UX/accesibilidad serio si juegas sin sonido.
4. **Hacer pesas se acumula sin tope visible y rompe líderes.** El Pilotari Nv27 de Ra pasó a tumbar de un golpe a Ratpenat, Mosquitigre curado entero, Ratassa y Masclet; solo se ganó porque Ninotet es inmune a Patada/Empujón y desgastó a Pilotari y Pilotàs con ~25 Muecas sin recibir daño. Sin un bicho ninot, Ra parece casi imposible al nivel que se llega. Mismo patrón con Tirantàs del Team Visto.
5. **Picos de equilibrio en entrenadores y rival.** Mordisco BICHO pot80 con STAB a Nv27 tumbó de un golpe a Ratpenat 70/70 y Masclet 61/61 en un recluta corriente; Fredy a la salida de Mislata con Anguileta Nv31 pegando 44-51 PS por golpe justo tras un líder que deja el equipo destrozado; Dolçainot de ruta bajó a Cremàdrac de 108 a 41 de un golpe mientras Sombrilleta/Gavinot/Altaveuet caían de una Cremà.
6. **Revancha de Alvarito Nv55-60 contra equipo de tramo Nv41-50 y castigo sin aviso.** Se llegó al cuarto bicho gastando 3 Cremaets y 3 Cocas; Bengalàs Nv57 dejó a Orxatot de 168 a 7 PS de un golpe. Al perder, mitad del dinero: 32.717→16.358, sin aviso en la oferta «¿Revancha? Mis bichos van a nivel 55-60, campeón. ¿Seguro?». Además queda muy por encima de la propia Liga repetida Nv40-47: incoherencia de escalado post-juego.
7. **Post-juego sin explicar y legendarios sin pista.** Objetivo literal «Eres el campeón. Revanchas, legendarios y viajes te esperan.» sin lugares ni cantidades. En tramo 5, El Micalet ya viene capturado («El Micalet ha vuelto a su campanario. La campana tiembla un poco.») pero la Bichodex muestra las entradas 107-110 como «???» y 0/4 legendarios, con denominadores incoherentes: «De 110» y «Capturados 14/83».
8. **Colisiones y profundidad mal en todo el mundo.** El personaje camina sobre tejados de casas, Cis, nave y tienda, sobre fachada del Casal, carretilla, barriles, cajas, antorchas y espejos; farolas, carteles y carritos bloquean aceras y puertas; entrar en edificios exige paridad exacta de casilla con la flecha. Atasco junto al mostrador del kebab tras comprar, reproducible tres veces, resuelto recargando.
9. **Textos cortados, solapados y duplicados en casi cada pantalla.** Rótulos «CASAL DE LA FALLA» x2, «TORRENT» x2, «GIMNASIO DE VILLA» + «CLUB DE VILLA», «RUTA 6 · TORRENT» + «TORRENT», rótulos de objetivo dibujados dentro de interiores, «RUTA 7 · L'A…» recortado, ficha con título/cabeceras/ayuda recortados, «Ratpenat ReialNv41» solapado, nombres de la Sala de la fama desbordando tarjetas e IDs internos visibles: «PLAZA_CATEDRAL», «RUTA_VICTORIA», «CIUDAD_ARTES».
10. **Contadores que mienten.** Saldo de tienda una compra por detrás, confirmado en Mislata y Torrent; contador de Horchata/Bunyol/Cremaet que no baja tras usarlos; tiempo guardado «0h0» tras minutos jugados; pestaña MEDALLAS dice «8 de 8 medallas» pero solo se ven 4 iconos.
11. **Pausa/móvil con clic peligroso e iconos no seleccionables con teclado en interiores.** Clicar un icono actúa como A sobre la opción seleccionada: con SALIR seleccionado abrió «¿Salir al menú principal?» y en interior guardó la partida en vez de abrir la mochila. Los iconos sí se seleccionan con Izquierda/Derecha en la pausa normal y muestran etiqueta; en interior/gimnasio solo responden GUARDAR/SALIR.
12. **Diálogo de carga de tramo solapado con el menú.** Al cargar `?tramo=2..5`, el diálogo de sustitución tapa título y parte del texto; la primera línea queda cortada («tu partida (Vicent, 0 medallas). La tuya queda como copia. ¿Seguro?»). Al cargar tramo 5 el título seguía mostrando el guardado anterior de 6 medallas.
13. **Elección de inicial sin confirmación y nombre por defecto silencioso.** Avanzar diálogos con Enter en ráfaga elige el primer inicial sin ver su ficha; pulsar VALE sin escribir nombre te llama Vicent sin aviso. Mamá en casa sin diálogo al hablarle de frente y personaje oculto tras ella o tras el rótulo «MARXALENES».
14. **Sprites ausentes o reutilizados.** Cuadrados negros con diagonal verde en el título de escritorio y en el portero de los penaltis de Ra, que se estira al tirarse; sprite trasero del bicho activo que desaparece y deja el círculo vacío; sprite trasero de Fogueret/Masclet que es el frontal reutilizado; barra de PS rival en negro vacío con el bicho aún en pie un turno más; retratos enormes que tapan media pantalla y quedan semitransparentes tras cerrar.
15. **Sueño, parálisis y confusión reaplicados sin salida limpia.** Tila duerme a 4 bichos seguidos, la mochila de tramo 3 sin Agua de Valencia contra sueño reaplicado, Humareda de Fumarola haciendo fallar repetidamente y Siesta que cura pero duerme con el cursor volviendo a ella —usada por error 3 veces contra Claudia—. Agua/Bunyol son casi obligatorios y el bucle se hace repetitivo.

**Valoración general: 7/10 provisional.** El juego tiene identidad valenciana clarísima —fallas, casal, mascletà, horchata, nombres en valenciano, Team Visto de los mensajes sin contestar, kebab de Sam, torre-guardería de Joseja— y humor de grupo que funciona en los diálogos vistos, con objetivo siempre consultable en pausa, Bichodex de 110 y curva de niveles/dinero coherente en los equipos de tramo. Baja la nota que tres gimnasios seguidos se bloqueen por navegación o ritmo antes que por combate, los picos de equilibrio que se resuelven por inmunidad y paciencia más que por estrategia, y una presentación con textos cortados o solapados en casi cada pantalla. No puedo puntuar en secuencia Marz, Joseja, Gregor, Villa, Alvarito, Liga ni campeón porque no los jugué así.

## 1. Bugs confirmados

- **[Alta] Torre de Joseja, escalera sólida.** Dónde: torre de Joseja en Torrent, escalera de caracol sureste. Pasos: despejar la nave del Team Visto, vencer a Marc y Lucía, hablar con Marc («Joseja está arriba. Sube despacito.»), empujar la escalera por oeste, norte, este y sur, con pulsaciones largas y cortas, WASD y flechas, clic y Enter. Esperado: subir a la planta de Joseja. Real: ninguna casilla dispara el cambio de planta, sin mensaje ni condición señalizada; el kebab de Sam no es la llave ni aparece en la mochila; objetivo en pausa desactualizado.
- **[Alta] Gimnasio de Marz, Pep bloquea el pasillo norte.** Dónde: gimnasio a oscuras de Marxalenes tras vencer a Toni y encender antorchas. Pasos: entrar con Pep lejos, rodear por este y oeste oscuros, columna central, diagonales por la escalera de antorchas, hablar con el guía y recargar. Esperado: llegar a Marz. Real: Pep se coloca en el hueco, el suelo iluminado no distingue muro de suelo y los textos amarillos de Marz se cortan («Te espero arriba. O no. Tú no me has vis…»).
- **[Alta] Puerta de ritmo 4 de Villa.** Dónde: gimnasio de Villa en Benimaclet, planta 4. Pasos: «Pulsa A con el bombo: 4 veces seguidas» con clics sincronizados al destello, intervalos 380-575 ms y desfases 0-320 ms. Esperado: abrir como las puertas 1-3. Real: devolución a la planta anterior con mensajes «Eso no es ritmo, eso es un portazo. Vuelve atrás y escucha el bombazo», «Te has ido antes del bombo» y «Tarde y sin gracia…» aprox.
- **[Media] Clic en pausa/móvil actúa como A.** Dónde: pausa normal e interior. Pasos: seleccionar SALIR y clicar el icono de la huella; o clicar mochila en interior. Esperado: abrir el icono o nada. Real: «¿Salir al menú principal?» o guardar la partida.
- **[Media] Atasco tras comprar kebab.** Dónde: Kebab de Sam en Torrent. Pasos: comprar kebab mixto por 100 e intentar bajar. Esperado: salir. Real: atascado junto al mostrador, tres veces, resuelto recargando con guardado correcto.
- **[Media] Diálogo de tramo solapado.** Dónde: título al cargar `?tramo=2..5`. Esperado: un solo diálogo legible. Real: solape con CONTINUAR/NUEVA PARTIDA y primera línea cortada.
- **[Media] Colisiones/profundidad.** Dónde: Marxalenes, Riba-roja, Mislata, Torrent, nave, El Saler, Benimaclet, Liga. Real: personaje sobre tejados, fachadas, carretilla, barriles, cajas, antorchas y espejos; farolas y carteles bloqueando aceras; paridad exacta para entrar.
- **[Media] Portero de penaltis sin sprite y sprites que desaparecen.** Dónde: gimnasio de Ra y combates varios. Real: cuadrado negro con diagonal verde que se estira; círculo vacío al salir el bicho activo; barra de PS en negro con el rival en pie.
- **[Baja] Contadores y saldo con retraso.** Tienda: saldo una compra por detrás. Mochila: Horchata ×13 reales frente a contador anterior; Bunyol ×5 tras usarlo cuando tocaban 4; Cremaet y Bunyol en ×2 tras usarlos. Tiempo «0h0». Medallas 8/8 con 4 iconos.
- **[Baja] Rótulos duplicados, cortados e IDs internos.** «CASAL DE LA FALLA» x2, «TORRENT» x2, «GIMNASIO DE» cortado, «RUTA 7 · L'A…», «PLAZA_CATEDRAL», «RUTA_VICTORIA», «CIUDAD_ARTES», rótulo de objetivo dentro de interiores.
- **[Baja] Ficha y nombres recortados.** Título, «ATAQUE/ATAQUES» y ayuda «…otro bicho» recortados; «Humareda» cortada en Brasilla; «Ratpenat ReialNv41»; «Panerolassa» y «Ratpenat Reial» desbordando la Sala de la fama; tipo «Fuego» en Brasilla y «Foc» en Fogueret; debilidades solo con iconos sin nombre.
- **[Baja] Nombre vacío y mamá sin diálogo.** VALE sin escribir → Vicent sin aviso. Mamá junto a la librería sin respuesta de frente y personaje oculto tras ella.
- **[Baja] Bichodex incoherente en tramo 5.** «De 110» frente a «Capturados 14/83»; legendarios 107-110 en «???» pese al texto de El Micalet ya capturado.
- **[Baja] Fondo de combate de estadio en la calle** contra Fredy en Mislata; caja de texto vacía al presentarse entrenadores; sprite de Fredy recortado por la cintura flotando sobre la caja vacía; confirmación del kebab en «Sí, con todo» por defecto frente a «No» en tiendas; nombre «Antimosquits» partido e icono de Horchata recortado a franja vertical; cursor de tienda que envuelve de SALIR a Taronja sin aviso; Escape que no sale de forma fiable de selector de cantidad, catálogo ni pausa de interior.

## 2. Posibles bugs

- Movimiento por toques cortos que no registra paso: puede ser sondeo de tecla mantenida y limitación de la herramienta, mismo patrón que la mascletà ya detectada en pruebas anteriores.
- Ninotet sobrevive a 1 PS ante golpes letales repetidos: ¿habilidad tipo aguante intencionada? NO PROBADO.
- Etiqueta de lugar guardada incoherente con la aparición del tramo (PATERNA/MISLATA apareciendo en Riba-roja/interior): puede ser último pueblo visitado y no aparición; si es intencionado, confunde.
- Persistencia/perfil: al reanudar el último bloque, el guardado cargado era antiguo (Vicent, 2 medallas, Riba-roja) y no el del campanario; recargar `?tramo=5` reinició el post-juego y se perdió el castigo de dinero y la captura de Sombrillot. A revisar si es perfil de navegador o guardado del juego.
- Objetos junto a bancos/templete/isla sin mensaje claro de recogida o inalcanzables a pie: contenido NO PROBADO.
- Una Cremà contra Mantàs pareció no bajar la barra en una captura: posible fallo, curación por sueño o lectura errónea, NO PROBADO.
- Tirantet Nv27 debilitó a Ratassa Nv27 92/92 en unos 3 golpes: posible crítico no señalado, NO PROBADO.
- Escalera de la torre como decoración o condición no señalizada: si exige otra condición, el juego no la dice.

## 3. Romper la secuencia

- **Este del primer mapa: bloqueado en esta versión.** Nota de Alex verificada: desde el Casal al este por acera norte, calzada y acera sur salta un vecino, «¡Alto, zagal! La Ruta 8 de Benimaclet está cortada por la carrera» / «…tendrás que dar un rodeo…», y no deja pasar; por el norte, árboles y seto cierran el paso junto al Casal. Rivales potentes al este: NO PROBADO porque no se puede llegar. Matiz: el diálogo se dispara por casilla invisible antes de llegar al vecino, que está en mitad de la calzada.
- **Ruta 7 abierta sin 5ª medalla.** La salida sur de Torrent está abierta con 4 medallas, sin aviso ni bloqueo: arrozales, canales, barracas con puerta sin respuesta, embarcadero, isla de arena con objeto naranja inalcanzable a pie y entrenadores Nv29-30. Es ruptura de secuencia de diseño si Joseja debería cerrar el paso.
- **Encierro práctico en Marz:** Pep en el pasillo entre antorchas moradas bajo el líder impide llegar a Marz; salida ofrecida «Reiniciar la sala» en pausa.
- **Encierro práctico en la torre de Joseja:** escalera sólida por los cuatro lados con Joseja arriba según Marc; sin salida señalizada.
- **Casa inicial:** se puede caminar por encima del sofá; el cartel «MARXALENES» oculta al personaje y la alfombra de salida.
- **Marxalenes:** hierba sur y cruzar fuera del paso de cebra sin impedimento; no se entró por la fachada/cartel del Casal ni hubo encierro ahí. El personaje entró caminando sobre la fachada del Casal en otro intento.
- **Puzzle de flechas de la nave:** personaje dentro/sobre jaulas y un punto junto a la pared de servidores donde izquierda no movía con suelo libre, probable Pep invisible, resuelto recargando.
- **No probado:** rodear entrenadores obligatorios en general, gimnasios antes de tiempo salvo Ruta 7, perder a propósito en combates importantes salvo rival inicial y revancha, salir de puzles/minijuegos a medias de forma sistemática, bordes de agua/vallas/esquinas en todos los mapas.

## 4. UX y claridad

Bien: objetivo actual en pausa con medallas, dinero y gemas; flecha de objetivo en pantalla; intro que explica torneo de fallas y campeón; elección «¿Has jugado ya a Pokémon?» con modo fácil confesado («vale, modo fácil: más objetos en la mochila y alguna ayuda extra»); iconos del móvil con etiqueta al seleccionarlos con Izquierda/Derecha en pausa normal; Pep avisando «Marz está ahí arriba»; guía de Marz que dice tipo y debilidad; carteles de Juan con las respuestas del examen; petardero de Alvarito explicando las tiras rojas; aviso de copia al sustituir partida.

Mal: post-juego sin lugares ni cantidades; objetivo desactualizado tras despejar la nave; carteles que parecen edificios; nombre por defecto silencioso; elección de inicial sin confirmación; debilidades solo con iconos; indicador de ritmo casi invisible; tiras rojas de la mascletà poco distinguibles en captura; rótulos duplicados que tapan al personaje; retratos enormes; pausa de interior distinta sin explicación; «Reiniciar la sala» como red de seguridad que en Marz se vuelve salida normal; castigo de mitad de dinero sin aviso antes de la revancha.

## 5. Equilibrio con números

- **Inicio:** Brasilla Nv5 20/20 perdió contra Anguileta Nv3 de Fredy usando Chispa, con turnos perdidos por doble paso de menú; perder no bloquea, Fredy cura y da 5 Tarjetas + 5 Horchatas. Toni Nv6 en Marz obliga a curar en combate con inicial Nv5; Amparo Nv4+Nv5 también obliga a Horchata si vas solo con el inicial. Capturas a mitad de PS: Rateta y Gatet a la primera Taronja, Mosquit a la segunda. EXP generosa: 128 por Toni, subida por combate de entrenador.
- **Ruta 4 y Juan:** entrenadores Nv17-19 exigentes con el principal tocado; sueño reaplicado durante muchísimos turnos; cambiar de bicho regala golpe de 8-16 PS; EXP de reparto muy generosa. Juan: Garrofó Nv22 duerme con Tila, Carxofeta Nv23 cae con 2 Ruedas y quemadura, Taronger Nv24 aguanta 4 Ruedas y pega 18-23 PS; gastadas 4 Aguas y 2 Fartons en el combate. Líder bien tenso, bucle sueño+Agua repetitivo. Nota provisional del gimnasio 7/10.
- **Ruta 5 y Ra:** entrenadores Nv21-23 pegan 16-27 PS; cambiar puede costar el bicho que entra. Ra: Mosquitigre Nv26, Pilotari Nv27 y Pilotàs Nv28 con Hacer pesas acumulativo; victoria solo por inmunidad de Ninotet y ~25 Muecas. Equipo al cerrar: solo Ninotet Nv22 en pie. Gimnasio 6/10 provisional; penaltis de azar puro.
- **Fredy, Ruta 6 y nave:** Fredy Anguileta Nv31, Colom de Plaça Nv24 y Bunyolàs Nv24 contra equipo Nv22-27; gastados 4 Fartons y 1 Bunyol. Jordi y Nelo Nv25-26 con EXP de reparto 321-334 por bicho. Reclutas Nv26-28; Mordisco pot80 con STAB OHKO a dos bichos; Tirantàs con Hacer pesas desgastado con ~25 Muecas de Ninotet a 1/60. Cremà de Fogueret Nv27-29 respuesta a casi todo en 2 golpes.
- **Ruta 7 sin 5ª medalla:** Barraqueta Nv30 con Hacer un hoyo tumbó a Fogueret Nv29 de 74/84 a 0; Garrofó Nv30 pegaba 22-40; Sardineta Nv29 29-31 por golpe; Musclet Nv29 25-29. Granoteta salvaje Nv31 capturada con 1 Taronja a ~82% de PS: muy fácil para su nivel.
- **Tramo 4, Ruta 8 y Villa:** Cremà de Cremàdrac Nv37-39 OHKO a Sombrilleta, Gavinot, Altaveuet x2 y Xirimiteta Nv33-35; Dolçainot Nv35 bajó a Cremàdrac de 108 a 41 de un golpe. Entrenadores de Villa flojos para el principal salvo Tabalet Nv34. Puertas de ritmo 1-3 a ~620/560/500 ms; puerta 4 sin superar.
- **Post-juego:** revancha de Alvarito Nv55-57 vista hasta el cuarto bicho contra equipo Nv41-50; EXP 1414 para Orxatot y 707 de reparto por Bunyolàs. Liga repetida Nv40-47, justa para equipo Nv41-52 pero con desgaste sin curación entre salas y sin Agua en mochila de tramo: se agotaron las 9 Cocas de llanda entre las dos primeras élites. Premios de élite 4200 y 4400. Dinero sobra en tramos (21.630 en tramo 4, 32.717 en tramo 5) y precios claros: Taronja 20, Mandarina 60, Horchata 30 (+20 PS), Fartó 70 (+50 PS), Bunyol 150 (cura al máximo/+120), Agua de Valencia 25, Cremaet 200, Antimosquits 35, Bitllet de metro 50, kebab 100.

## 6. Lo que funciona bien, para no romperlo

Identidad y humor: «Pues a por las ocho medallas, figura», Pep como guía cómica, «TABACOS HUMONNOS», estanquero que despide «Gracias, no fumes» aprox., Ra hablando de LinkedIn al perder, Team Visto de los mensajes sin contestar y Javi escapando. Objetivo siempre consultable en pausa con medallas y dinero. Guardado persistente tras recarga en la mayoría de comprobaciones y aviso de copia al sustituir partida. Bichodex de 110 con vistos/capturados. Líneas evolutivas usadas en equipos de tramo. Fondo de combate del estadio al atardecer y de la Albufera con embarcadero, muy bonitos. Flechas de efectividad en ataques e inmunidades de tipo coherentes. Cremà como recompensa de nivel que cambia el combate. Examen de Juan con respuestas en carteles y mascletà de Alvarito legible por huecos. «Reiniciar la sala» como red de seguridad en puzles. Bloqueo del este del primer mapa con aviso y motivo.

## 7. Cobertura

| Zona / sistema | Probado de verdad | No probado |
|---|---|---|
| Título, modos, partida nueva tramo 1 | Intro, fallero/fallera, nombre, modo fácil/normal, casa, mamá, Marxalenes, Casal, inicial Brasilla, rival Fredy, pausa, recarga | Fichas de los otros dos iniciales |
| Marxalenes y este | Casal, Cis, tienda, bloqueo este Ruta 8, gimnasio de Marz parcial con Toni | Marz y 1ª medalla, gimnasio de Alvarito en secuencia |
| Ruta 1 | Capturas Rateta/Gatet/Mosquit, Amparo, Tupper de EXP, huida | Ruta 1 norte/Benicalap en partida propia |
| Tramo 2, Paterna, Ruta 4, Riba-roja | Ruta 4 completa, tienda y Cis, gimnasio de Juan completo y 3ª medalla | 2ª medalla en partida propia, interiores de Paterna |
| Ruta 5, Mislata, Ra | Ruta 5 completa, captura Llauneta, Cis, gimnasio de Ra completo y 4ª medalla | Tienda de Mislata en ese bloque (sí en el siguiente), casas |
| Fredy, Ruta 6, Torrent, nave | Fredy rival, Jordi, Nelo, nave 14 completa, Javi, Paella, Cis, kebab, estanco, torre con Marc/Lucía | Joseja y 5ª medalla, uso de kebab/Paella |
| Ruta 7 y Albufera parcial | Salida sin 5ª medalla, Granoteta capturada, agricultor y pescador | Albufera completa, Gregor y 6ª medalla, llave pescando, barracas por dentro |
| Tramo 4, Puerto, El Saler, Ruta 8, Benimaclet | Puerto y taquillera, El Saler exterior y casa, Ruta 8, Benimaclet exterior, Villa plantas 1-4 y puertas 1-3 | Viaje a Baleares, gimnasio de Gregor por dentro, tienda/Cis de Benimaclet, puerta 4, Villa y 7ª medalla |
| Tramo 5 post-juego | Casa, Casal, Marxalenes sur, gimnasio de Alvarito y mascletà cruzada, revancha perdida, Sala de la fama, carnet, Ruta Victoria, Catedral y campanario, Liga repetida hasta 3ª élite | Ganar revancha, otras revanchas, 4ª élite y campeón repetido, combate secreto, otros 3 legendarios |
| Sistemas | Captura, huida, evolución por reparto, aprender/olvidar ataques, tienda, objetos, pausa/móvil, Bichodex, mochila, medallas, guardado/recarga | Vertical 400×850, botones táctiles, tecla/botón mantenidos, pesca de llave, viajes avión/barco |

## 8. Valoración de calidad

### 8.1 Los bichos

| Bicho | Tipo visto | Dónde sale / se vio | Capturado y usado |
|---|---|---|---|
| Brasilla | Fuego | Inicial en Casal | Sí, inicial Nv5-7 |
| Anguileta | Agua aprox. | Fredy rival | No |
| Rateta → Ratassa | Normal en Ratassa | Ruta 1, Ruta 6, equipos | Sí, Rateta capturada; Ratassa en equipos |
| Gatet | Sin confirmar | Ruta 1 | Sí, capturado |
| Mosquit → Mosquitigre | Bicho/Lucha en Mosquitigre | Ruta 1, equipos, recluta | Sí, Mosquit capturado |
| Ninotet | Ninot | Toni en Marz, equipos | En equipo de tramo, clave contra Ra |
| Fogueret → Cremàdrac | Foc / Fuego/Ninot | Equipos tramo 2 y 4 | Usado en tramo, principal |
| Ratpenat → Ratpenat Reial | Sin confirmar / aprox. | Equipos | Usado en tramo |
| Petardet → Masclet | Petardo aprox. | Equipos | Usado, evolucionó |
| Bajoqueta | Planta | Ruta 4 | Sí, capturada con 3 Taronjas |
| Llauneta → Llaunàs | Petardo/Lucha en Llaunàs | Ruta 5, nave, equipos | Sí, Llauneta capturada |
| Anguilot | Agua aprox. | Equipo tramo 3 | Usado en tramo |
| Taronger | Huerta aprox. | Equipo tramo 3, Juan | Usado/visto |
| Granoteta | Agua | Ruta 7, pescadores | Sí, capturada Nv31 |
| Barraqueta | Tierra/Huerta | Ruta 7 | Vista salvaje y de entrenador |
| Xufeta | Huerta | Fredy tramo 3 Nv35 | Vista |
| Tirantet / Tirantàs | Lucha / ? | Team Visto | Vistos |
| Colom de Plaça / Colomet | Normal/Volador | Fredy, Jordi, Marc | Vistos |
| Bunyolàs | ? tanque | Fredy, Alvarito revancha, Élite 1 | Visto |
| Carxofeta / Carxofa | Planta / ? | Juan, Nelo | Vistos |
| Garrofó | Huerta | Juan, Nelo, Ruta 7 | Visto |
| Pilotet / Pilotari / Pilotàs | Lucha en Pilotàs | Ra, Ruta 5, equipos | Pilotàs usado |
| Panerolassa | Bicho/Tierra | Dani, equipos | Usada |
| Còdol → Penyal | Sin confirmar | Equipo tramo 4 | Usado, evolucionó |
| Granota, Gatàs | Sin confirmar | Equipos | Usados en tramo |
| Sombrilleta, Gavinot, Altaveuet, Mantàs, Dolçainot, Xirimiteta, Tabalet | Música probable en varios | Ruta 8 y Villa | Vistos |
| Orxatot | Huerta/Agua | Equipo tramo 5 Nv50 | Usado en post-juego |
| Gambot, Fumarola, Bengalàs | Agua/Fuego, Fuego/Ninot, Petardo/Fuego | Revancha Alvarito | Vistos Nv56-57 |
| Sombrillot | Estrella/Agua aprox. | Ruta Victoria Nv46 | Sí, capturado en bloque anterior |
| Polpàs, Clòtxina, Sardinot, Tortugàs, Garsa Reial, Medusot, Traca, Sargantanot | Varios | Liga repetida | Vistos |
| El Micalet | Legendario campana | Campanario Catedral | Ya capturado en tramo 5, sin combate |

Diseño y nombres: excelentes en concepto valenciano —fogueret, ninotet, petardet, orxatot, panerolassa, pilotàs, ratpenat, xufeta, bunyolàs, carxofeta— y 110 en la Bichodex es ambicioso. Los mejores por lo jugado: Ninotet, porque su inmunidad decide combates enteros; Fogueret/Cremàdrac, porque Cremà cambia el juego; Orxatot, líder claro del equipo campeón. Los más flojos o de relleno en lo visto: entrenadores con un solo bicho que cae de una Cremà en Ruta 8/Villa y bichos de ruta que apenas se distinguen sin ficha de tipo clara. Tipos vistos en tabla: FUEGO, AGUA, HUERTA, PETARDO, TIERRA, VOLADOR, BICHO, LUCHA, MÚSICA, SIESTA, NINOT, NORMAL. Fuego fuerte contra Huerta/Bicho/Ninot y débil contra Agua/Tierra según la tabla. Sobran respuestas de fuego y falta cobertura mixta en varios sets; Ninot como inmunidad a Lucha/Normal aprox. es demasiado decisivo sin contrapeso claro. Iniciales: solo Brasilla jugada; Anguileta y Taronger vistos en rivales/equipos, equilibrio entre las tres NO PROBADO. Legendarios: El Micalet como campana-robot dorada tiene presencia, pero sin combate ni registro en Bichodex en tramo 5 no está a la altura como recompensa; los otros 3 sin pista. Variedad por zona suficiente sobre el papel, con repetición de Rateta/Colomet/Garrofó en varias rutas.

### 8.2 Los ataques

| Ataque | Tipo | Potencia | Precisión | Efecto / nota |
|---|---|---|---|---|
| Chispa | Fuego | 40 | 100 | PP25, inicial |
| Empujón | Normal | 40 | 100 | PP35 |
| Humareda | ? | NO PROBADO | NO PROBADO | Baja precisión en Fumarola |
| Cremà | Fuego | 90 | 100 | PP15, quema; aprendida Nv26 |
| Rueda de fuego | Fuego aprox. | NO PROBADO | NO PROBADO | Respuesta principal de Fogueret |
| Nit del Foc | Fuego | 110 | 85 | PP5, quema a menudo; daño no probado |
| Masclet | Fuego/Petardo aprox. | 70 | 90 | Puede retroceder/paralizar según contexto |
| Colp de foc | Foc | 55 | 100 | Fogueret |
| Cendra | Foc | — | 100 | Baja precisión |
| Mossegada / Mordisco | Normal / Bicho | 60 / 80 | 100 | Mordisco PP15, OHKO con STAB |
| Gota fría | Agua | 90 | 100 | PP15 |
| Ola | Agua | 60 | NO PROBADO | Anguilot |
| Hoja afilada | Huerta | 55 | 95 | PP25, sube críticos |
| Tila | ? | NO PROBADO | NO PROBADO | Duerme, reaplicable |
| Hacer pesas | Lucha | — | 100 | Sube ataque, acumulativo sin tope visible |
| Mueca | Ninot | 30 | NO PROBADO | Paraliza aprox.; desgasta inmunes |
| Indulto | Ninot | 80 | 100 | PP15, baja defensa a veces |
| Almorzar | Normal | — | 100 | PP10, cura la mitad |
| Trueno | Petardo | — | 90 | PP20, paraliza |
| Mareo | Siesta | 50 | 100 | PP25, confunde |
| Tormenta de hojas | Huerta | 90 | NO PROBADO | Orxatot |
| Sol de la huerta | Huerta aprox. | 120 | NO PROBADO | A 2 turnos |
| Vuelo en picado | Volador | 100 | NO PROBADO | Retroceso de 1/3 aprox. |
| Placaje | Lucha | 85 | NO PROBADO | Pilotàs |
| Traca final | Petardo | 120 | 90 | PP5 |
| Puñetazo | Lucha | 75 | NO PROBADO | Liga |

Nombres geniales: Masclet, Cremà, Cendra, Nit del Foc, Gota fría, Almorzar, Indulto. Flojos o genéricos: Empujón, Ola, Placaje, Puñetazo. Rotura clara: Hacer pesas acumulativo y Mordisco pot80 con STAB a mitad de juego; Cremà pot90 prec100 quema y se vuelve respuesta a casi todo. Efectos explicados en una línea y claros cuando la ficha no se corta. Variedad suficiente de estados, mejoras y curas, pero sueño/parálisis/confusión se reaplican demasiado y varios bichos aprenden casi todo de su tipo, así que la cobertura depende de llevar seis bichos distintos y no de sets mixtos.

### 8.3 Gimnasios y puzles

- **Marz, Marxalenes: 5/10 por lo visto.** Antorchas moradas y oscuridad con luz que se enciende es buena idea; Pep bloqueando el pasillo y suelo que no distingue muro de suelo lo arruinan. Arreglo: Pep sin colisión o apartado junto a la pared y borde claro de muro iluminado. Líder y equipo: NO PROBADOS.
- **Félix, 2ª medalla: sin nota.** No jugada en secuencia; solo fachada y equipo de tramo posterior.
- **Juan, Riba-roja: 7/10.** Invernadero de 3 salas, mangueras temporizadas y examen por altavoz con respuestas en carteles; fallar manda al vecino sin premio. Entrenadores flojos para el nivel y bucle sueño+Agua en el líder. Equipo Garrofó/Carxofeta/Taronger bien tenso.
- **Ra, Mislata: 6/10.** Campo de fútbol con benjamines y penaltis graciosos pero de azar puro y portero sin sprite. Líder roto por Hacer pesas acumulativo; sin ninot parece casi imposible.
- **Joseja, Torrent: sin nota.** Torre-guardería con mucha personalidad, pero escalera sólida impide llegar al líder.
- **Gregor, El Saler/Albufera: sin nota.** Edificio azul con cubierta de barco visto por fuera; interior, llave pescando y líder NO PROBADOS en esta prueba.
- **Villa, Benimaclet: sin nota cerrada.** Identidad visual muy buena —4 plantas, altavoces, notas, DJ Nando— y diálogos con tono («eso es un portazo»), pero puerta de ritmo con indicador casi invisible y ventana estrecha en la última puerta. Líder y equipo NO PROBADOS.
- **Alvarito, Marxalenes: identidad alta, sin nota de líder en secuencia.** Mascletà con vallas, huecos alternos, cubos de arena y petardero claro; cruzada en post-juego sin explosión. Revancha Nv55-60 muy por encima del equipo de tramo y de la Liga repetida.

### 8.4 Historia, personajes y diálogos

Lo visto engancha por tono: campeón de fallas, ocho medallas, Team Visto como amenaza de mensajes sin contestar, Villa con la música en Benimaclet, Joseja con carrito y kebab, Javi escapando por la puerta trasera y Fredy como rival fallero que reaparece. Pep funciona como guía cómica en Marz; Ra, Juan y Alvarito tienen personalidad visible en gimnasio y revancha; Cis cura gratis en todas partes y también quita la mitad del dinero al perder en post-juego. Diálogos que funcionan: «Pues a por las ocho medallas, figura», «Eso no es ritmo, eso es un portazo», «Joseja está arriba. Sube despacito.», «¿Revancha? Mis bichos van a nivel 55-60, campeón. ¿Seguro?» y «Cuando quieras la revancha de verdad, entra en la Liga y gana otra vez. Entonces hablamos.» Sobran o se repiten: rótulos de objetivo dentro de interiores, retratos enormes con texto cortado, objetivo post-juego vago y diálogos de entrenador que se presentan con caja vacía.

Propuestas concretas en el tono del grupo:
- Tienda: «—Xe, ¿tenéis horchata fría o de la de sufrir?»
- Derrota: «—Nada, a curar y a fingir que ha sido estrategia.»
- Albufera: «—Aquí el que no pesca, se moja. Literal.»
- Torre de Joseja, Marc junto a la escalera: «—Sube despacito, que el crío duerme y Joseja hace como que no.»
- Villa, puerta de ritmo: «—Si no oyes el bombo, mira las baldosas, figura, que para eso brillan.»
- Revancha: «—Aviso: si pierdes, Cis te cura y te deja la cartera a dieta.»

### 8.5 Mapas y mundo

Memorables: Marxalenes como barrio con casal, tienda, Cis y gimnasios; Torrent con kebab, torre-guardería y nave 14; Albufera/Ruta 7 con arrozales, canales y embarcadero; Benimaclet con plaza, iglesia y Club de Villa; Catedral y campanario de El Micalet; Liga y Ruta Victoria. Se confunden: pueblos con la misma estructura de calle y rótulos duplicados —Riba-roja, Mislata y Benimaclet se parecen demasiado en captura— y rutas con hierba alta y entrenadores que se repiten. Falta vida reactiva: NPCs que cambien de diálogo tras cada medalla, un ninot escondido con objeto por pueblo, carteles direccionales inequívocos que no parezcan edificios, vecinos que comenten al Team Visto tras despejar la nave y pistas de legendarios en el mundo. Secretos a añadir: objeto tras la barca de la Albufera, ninot en el campanario tras El Micalet, carrito de Joseja como objeto clave visible y una puerta de ritmo con modo accesible.

### 8.6 Las 20 mejoras que más subirían la calidad

1. Arreglar la escalera de la torre de Joseja y actualizar el objetivo tras despejar la nave.
2. Pep sin colisión en Marz y en huecos de paso; suelo iluminado que distinga muro de suelo.
3. Puertas de ritmo de Villa con indicador visual grande, cuenta o ventana clara y modo accesible sin audio.
4. Tope visible a Hacer pesas y a mejoras acumulativas; que Ra no exija un ninot inmune.
5. Suavizar picos: Mordisco pot80 con STAB, Fredy Nv31 tras Ra, Dolçainot de ruta y reclutas más duros que líderes.
6. Avisar antes de la revancha del castigo de mitad de dinero y escalar revanchas respecto a la Liga repetida.
7. Post-juego explicado al ser campeón: revanchas x/8, legendarios x/4 con pistas, viajes y combate secreto.
8. Bichodex coherente: denominador único y legendarios registrados o con pista si ya están capturados en tramo.
9. Colisiones y profundidad: nada de caminar sobre tejados, fachadas, cajas, antorchas o espejos; puertas sin paridad exacta.
10. Textos sin cortes ni solapes: fichas, rótulos, Sala de la fama, «Ratpenat ReialNv41» e IDs internos traducidos.
11. Contadores al instante: saldo de tienda, objetos de mochila, tiempo y iconos de medallas.
12. Pausa/móvil seguro: clic que no equivalga a A e iconos seleccionables con teclado también en interiores.
13. Diálogo de tramo sin solapar el menú y título que se actualice al cargar.
14. Confirmación al elegir inicial y aviso o exigencia de nombre; diálogo para mamá.
15. Sprites completos: portero de penaltis, traseros de bicho, barra de PS y retratos que no tapen media pantalla.
16. Sueño/parálisis/confusión con límite de reaplicación o Agua disponible en mochilas de tramo.
17. Sets de ataques con cobertura no monotipo y debilidades con nombre, no solo iconos; tipo siempre en el mismo idioma.
18. Carteles-señal claros y rótulos únicos por mapa, sin objetivo dibujado dentro de interiores.
19. NPCs que reaccionen a medallas y a la nave despejada; un secreto u objeto escondido por pueblo.
20. Guardado/persistencia revisado entre perfiles y recargas, con estado exacto visible antes de sustituir partida.

## Estado final exacto

Al cerrar el último bloque, sala de Claudia en la Liga tras ganarle en Liga repetida: medallas 8/8, gemas 8, dinero 47.057, objetivo «Eres el campeón. Revanchas, legendarios y viajes te esperan.» Equipo: Orxatot Nv52 debilitado y paralizado, Panerolassa Nv46 debilitada y paralizada, Ratassa Nv46 debilitada, Pilotàs Nv44 2/141, Llaunàs Nv43 debilitado, Ratpenat Reial Nv43 68/159. Bichodex: 14 capturados, denominador 110 en cabecera y 83 en contador; legendarios 107-110 en «???», 0/4 según Bichodex. Revanchas 0/8 ganadas, Alvarito intentada y perdida. Combate secreto no desbloqueado y NO PROBADO. Tiempo de carnet de tramo 12 h 23 min aprox., no tiempo de sesión. Objetos: Coca de llanda agotada, Bunyol y Fartó casi agotados, Horchata ×1 aprox., Cremaet ×8 sin usar en el último bloque.
