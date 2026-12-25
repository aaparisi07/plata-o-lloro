# QA_NOCHE_2 — PLATA O LLORO: Modo Noche (segunda pasada)

> Juego: https://aaparisi07.github.io/plata-o-lloro/ (noche y minijuegos; no se tocó la Aventura de `/historia/`). Sesión total aproximada: 5 h 58 min de juego entre la 01:21 y las 07:19 del 25-12-2026, por bloques: noches completas, 9 minijuegos, Rajarse, estrés/guía y pasadas de cierre de huecos, con propuestas de diálogos y vida recogidas durante todo el juego.
>
> **Limitación de formato, importante:** se empezó en vertical tipo móvil, pero la sesión quedó en apaisado de escritorio 1920×959 con teclado durante la mayor parte del tiempo, sin cruceta ni botones táctiles. Por tanto, lo visto en apaisado **no** se da por probado en vertical 400×850: la pasada vertical completa y el control táctil quedan como hueco explícito en la cobertura. Los diálogos coloquiales no se han tratado como fallo.

## 0. Resumen: los 10 problemas más graves, por orden

1. **El «Ahora no» de Erika no cancela el truc y abandonarlo cuesta 30 minutos.** En el Chino Carpa, elegir «Ahora no» dos veces mete igualmente en un truc contra Gregor y Villa a las 21:42, antes incluso de que Gregor llegue a las 22:00, y salir con B → «Dejarlo» consume 30 min como si se hubiera jugado y perdido.
2. **El reloj del estanco no es fiable y regala tiempo.** Hablar dentro adelanta el reloj de tienda y al salir retrocede: 23:44→23:39 y 23:36→23:31 conservando compras y saldo; en otra visita la tienda marcaba 22:00 y al continuar la noche el HUD volvió a 21:20, y al recargar en el estanco pasó de 22:00 a 21:05 conservando compras, posición y saldo. Explotable para planificar la noche con tiempo gratis.
3. **El lobo ronda e intercepta desde las 21:00, no desde las 23:00.** Visto con carro y etiqueta a las 21:00-21:17, 21:15, 22:12 y 22:34 en Los Bares/Mini Rioja, bloqueando repetidamente el paso hacia Villa/Fu y pidiendo piti sin tabaco. El aviso formal llegó a las 23:04 en una noche. Si puede salir antes, ni el aviso ni la guía lo cuentan.
4. **Los seguidores pisan el césped de Juan y disparan su combate**, aunque el protagonista vaya por el camino: −8 de Paciencia y Pereza inflada de Juan (177 con equipo de 3, 207 con equipo de 4), dos veces. La fila de seguidores también bloquea aceras, puertas y pasos estrechos, y en el Bus fallero tapa las garrafas junto a la palmera, con la etiqueta «A: BANCO» interceptando la interacción.
5. **El balance de la noche es muy justo y el final PLATA exige ruta casi perfecta.** Cada amigo cuesta 25 min (hablar 5 + pique ganado 20); bajar a los 9 son 225 de 300 min, con 75 de margen para tienda, truc de Erika (30), lobo sin piti (15), Rajarse, derrotas (12), NPC secundarios (5 cada uno) y navegación. En la mejor noche llegué a 4/9; a las 23:31 con 3/9 ya era matemáticamente imposible llegar a 9. No vi final PLATA en ninguna noche.
6. **Las Rondas duplica al protagonista.** Jugando con Alvarito había un NPC «ALVARITO» pujando en la mesa además de mi mano, y el comodín también era Alvarito, tanto en la noche como desde MINIJUEGOS.
7. **Pantallas finales que se saltan machacando A.** Al acabar Truc, Futbolín, Las Rondas, Bus y varios retos de Rajarse, seguir pulsando A reinicia la partida, entra en otro reto o vuelve al menú sin dejar leer el resultado. También la noche 0/9 saltó a una noche nueva y Truc encadenó a un futbolín sin confirmación.
8. **Récords que no se guardan o engañan.** Tras partidas completas, Truc, Futbolín, Paellas, Bus y Aparcar siguieron «Sin récord»; solo guardaron Las Rondas («1 ganada»), Media («2:00:49» y luego «1:58:17»), Pasapalabra («1 acierto») y Gran Premi. Y el récord de Gran Premi tras terminar NORMAL en 15:03.8 se leía «6º · 6:44.0», que no era mi tiempo ni mi mejor vuelta (8:02).
9. **Paellas es opaco y no llegué a cocinar en ninguna pasada.** El HUD alterna «Falta: conejo/garrofó/azafrán» sin decir quién tiene cada ingrediente, las flechas mezclan NPC y salidas de zona, y cada ingrediente lo da un NPC con quiz de datos internos del grupo. Máximo 2/6 ingredientes.
10. **Recargar a mitad de minijuego pierde el progreso** (Paellas y Truc devuelven a la pantalla de título; la noche guardada sí se conserva), y la guía «Cómo se juega» no cuenta media noche: no menciona minijuegos, Rajarse, el lobo, el césped de Juan, el estanco como tienda ni nombra los finales PLATA/LLORO.

## 1. Bugs confirmados

- **[Alta] Erika: «Ahora no» mete en el truc.** Dónde: Chino Carpa, noche Cis 21:37. Pasos: hablar con Erika → «Ahora no» → pregunta de pareja → «Ahora no» otra vez. Esperado: cancelar sin coste. Real: entra en truc contra GREGOR y VILLA a las 21:42, antes de la llegada de Gregor a las 22:00; salir con B → «Dejarlo» cuesta 30 min (21:42→22:12) y Erika lo trata como jugado/perdido.
- **[Media] Reloj del estanco retrocede al salir y al recargar.** Dónde: estanco de La Falla. Pasos: hablar con el estanquero (el reloj de tienda avanza), comprar, salir o recargar y continuar. Esperado: conservar la hora. Real: 23:44 dentro → 23:39 fuera y 23:36 → 23:31, conservando objetos y dinero; tienda a 22:00 → HUD 21:20 al salir con tabaco y quiniela comprados y saldo 0€; recarga en tienda 22:00 → 21:05, 0/9, 7€, posición y compras conservadas y badge «7 nuevos» otra vez. Repetible y explotable.
- **[Media] Lobo antes de las 23:00 e interceptando.** Dónde: Los Bares/Mini Rioja. Visto a las 21:00-21:17, 21:15, 22:12 y 22:34 con carro y etiqueta «EL LOBO», bloqueando el paso hacia Villa/Fu y pidiendo piti sin tabaco. Esperado según encargo: ronda desde las 23:00. El aviso formal llegó a las 23:04 en una noche. Sin tabaco penalizó −15 min en una ocasión («Sin piti no se pasa. Esto es una aduana»); con tabaco lo consumió sin coste; en encuentros tempranos no siempre se confirmó la penalización exacta.
- **[Media] Seguidores disparan el césped de Juan.** Dónde: Chalet de Juan. Pasos: llegar con equipo de 3-4 por el camino central sin pisar césped. Esperado: solo cuenta el protagonista. Real: un seguidor cruza el césped, Juan viene («¡¿QUÉ HACES PISÁNDOME EL CÉSPED?!»), −8 Paciencia y combate forzado con Pereza 177 (equipo de 3) y 207 (equipo de 4). Pasó dos veces. La fila también bloquea aceras, puertas y pasos estrechos.
- **[Media] Las Rondas: protagonista duplicado.** Dónde: Las Rondas en la noche y desde MINIJUEGOS eligiendo Alvarito. Pasos: elegir Alvarito, mesa de 6. Esperado: 5 rivales distintos. Real: NPC «ALVARITO» pujando además de mi mano; en la ronda de la frente el comodín también era Alvarito. Al final el resumen solo listaba Alvarito y Cis, con Alex eliminado antes sin que se viera cuándo.
- **[Media] Finales que se saltan al machacar A.** Truc: tras cerrar las dos camas, seguir con A empezó otra partida 0-0 sin ver la final. Futbolín: las flechas/A sacaron al menú o reiniciaron partido 0-1. Las Rondas: machacar A reinició partida. Bus: tras «¡Se ha ido el bus sin nadie!», A reinició el minijuego. Rajarse: al terminar Alvarito y al pasar de reto en reto, A extra entra en el siguiente reto o en otra elección de lata. Noche 0/9: machacar Z saltó a noche nueva con otro protagonista. Esperado: la final espera una pulsación deliberada o tiene bloqueo temporal breve. Media y Pasapalabra aguantaron mejor en algunas pasadas.
- **[Media] Récords que no se guardan.** Antes: los 9 minijuegos «Sin récord», incluso Las Rondas pese a haberla jugado en la noche. Después de partidas completas: Las Rondas «1 ganada», Media «2:00:49» y luego «1:58:17», Pasapalabra «1 acierto», Gran Premi «FÁCIL · 6º · 7:14.9». Truc a dos camas, Futbolín completo, Aparcar 3 niveles con 0 puntos, Bus con derrota y Paellas sin terminar siguieron «Sin récord». En Aparcar puede ser que 0 no cuente; en Truc/Futbolín no hay explicación visible.
- **[Media] Récord de Gran Premi engañoso.** Tras terminar NORMAL 6.º en 15:03.8 con mejor vuelta 8:02, el menú leía «6º · 6:44.0», tiempo de parrilla de otro piloto, no mi tiempo ni mi mejor vuelta.
- **[Media] Bus: diálogo bloquea la salida y seguidores bloquean garrafas.** Pasos: coger garrafas y dejar el diálogo abierto con el temporizador a 0:00. Esperado: el bus espera o el diálogo se cierra solo. Real: nada avanza hasta cerrar el diálogo; al cerrarlo, «¡Se ha ido el bus sin nadie!» y derrota pese a tener las garrafas. La fila de seguidores en columna/fila tapa el paso a las garrafas junto a la palmera y la etiqueta «A: BANCO» intercepta la A junto a ellas. Con grupo de 9: «Sale en 2:43 · Vasos 0/9», 0 vasos al irse. Regresión anterior no arreglada del todo.
- **[Media] Recarga en minijuego pierde el progreso.** Paellas con Cis 1/6 y Truc en su intro: recargar devuelve a la pantalla de título/menú. La noche guardada y los récords previos sí se conservan, pero el progreso del minijuego se pierde sin aviso.
- **[Media] Guía «Cómo se juega» incompleta.** Menú, 6 páginas. Dice literalmente: «Son las 21:00 de un viernes en Marxalenes. Tienes hasta las 02:00 para bajar a tus 9 amigos», «Hablar cuesta 5 minutos. Un pique, 20», «A las 22:00 llegan Gregor, Cis y Félix. Javi a las 23:30», «A las 02:00 se acaba: todos al Teu Lloc a jugar Las Rondas. Quien gane, se lleva la plata». Falta: minijuegos, Rajarse, lobo que pide piti, césped de Juan, estanco/precios, bonobús, finales PLATA/LLORO con esos nombres y qué pasa si no bajas a los 9. Además, con 0 bajados no hubo Las Rondas: «TE VAS A CASA SOLO», «Ni Las Rondas ni nada. Lloro en casa, que sale más barato», que la guía no cuenta.
- **[Media] EQUIPO en combate con solape.** Con 3 miembros en vertical, el texto «PISTA» se superpone a la lista CIS/ALVARITO/ALEX en la pantalla de cambio.
- **[Media] Pesca con Gregor desbalanceada (Rajarse).** Gregor llegó a 10-0 en la primera pasada completa mientras yo no pesqué ninguno moviendo el anzuelo y recogiendo con A; en pasadas posteriores tampoco pesqué. Su ritmo de captura no deja margen real.
- **[Media] Bebé de Joseja: petición poco legible y fallos por tiempo (Rajarse).** La petición aparece pequeña junto al bebé y se pierde entre el ritmo de observación; dos pasadas perdidas por 3 llantos eligiendo entre biberón/chupete/sonajero/pañal sin ver bien qué pedía. La intro dice darle lo que pide y que con 3 llantos se va.
- **[Media] Historia de Juan sin regla clara (Rajarse).** Escuchar la historia con paella/presidente/paraguas/tele y responder «¡Ya te lo he dicho!» o «Pues…»: ambas respuestas fallaron en pasadas distintas sin que el juego explique qué detalle había que recordar. Sin victoria clara en dos pasadas.
- **[Media] Gran Premi: «mantén B» no salta como dice el texto.** «B: saltar calentamiento» y «Párate y mantén B: saltarla» no se ejecutaron con X ni X repetida parado/en marcha en varias entradas; en cambio una X en la intro de clasificación sí la saltó a parrilla, dejando a Alex 6.º «sin tiempo» pese a haber conducido el calentamiento. Salir de carrera tampoco es claro con B/Esc: hubo que clicar el icono de pausa. No hubo pantalla negra de ~5 s al entrar, regresión aparentemente arreglada.
- **[Media] Navegación nocturna opaca en apaisado.** Carteles «ALVARITO ▶», «FÉLIX vuelvo 22:00», «GREGOR vuelvo 22:00», «RA ◀» y flechas de zona se confunden con NPC presentes; sprites parecidos (Borja calvo, Fu de rojo, Villa de gris, Alex, estanquero calvo) y protagonista a veces tras HUD, árboles o palmeras. En la pasada larga no bajé a nadie en la noche pese a ruta eficiente y tabaco pronto. No es softlock, pero consume el reloj real y el de la noche.
- **[Baja] Machacar A selecciona ataque por defecto.** Los mensajes de combate sí esperan a la A uno a uno y ya no se gasta RESPIRAR, pero al agotarse los mensajes las siguientes A entran en ATACAR y el primer pique, que puede ser débil (▼).
- **[Baja] Descripción fija de pique.** El pique seleccionado muestra «Pique a medida contra este rival» aunque su icono sea = o ▼. Los iconos ▲/=/▼ aparecen tras descubrir la eficacia, pero la descripción no cambia y las fichas no dan estadísticas numéricas para comparar protagonistas.
- **[Baja] Textos cortados en apaisado.** Truc «ALVARITO» como «LVARITO» e intro «Truc a dos camas. Las señas de tu compañero se ven cont...» cortada por la derecha; controles de Aparcar pegados/cortados por abajo; Bus «…sin nadi»; Gran Premi «CLASIFICACIÓN» saliéndose por arriba, intro y podio cortados por abajo. En vertical no verificado.
- **[Baja] Excel de Alex anuncia 4 preguntas y son 3 (Rajarse).** Intro de 4 preguntas; la pasada ganada fue 3/3 con F4, BUSCARV y «=» a 8 s por pregunta.
- **[Baja] Animales de Ra: selección inicial poco clara (Rajarse).** Rinoceronte/gallina, pulsar izquierda y A: quedó marcada la correcta en verde pero contó fallo con X sobre gallina; en otra, A sin mover eligió la izquierda por defecto. Cursor inicial poco visible.
- **[Baja] Pausa inconsistente en Félix (Rajarse).** X durante el reto no abrió pausa útil y consumió intentos; Esc sí abrió «Seguir / Salir al menú». X/Esc deberían equivaler como B.
- **[Baja] Pasapalabra: Z escribe en la respuesta.** Salir por pausa y pulsar Z escribe «z» en el campo de respuesta; hubo que recargar. Además hay preguntas de datos internos del grupo imposibles para un jugador externo, también en Paellas y en el rosco.
- **[Baja] Solape de menús en apaisado.** «Continuar la noche / Empezar otra noche / Volver» se superponía sobre la parrilla de MINIJUEGOS en una entrada.
- **[Baja] Hablar con NPC secundarios cuesta reloj sin aviso.** Camarera, Fu y Sandra sumaron +5 min cada uno (21:00→21:15 sin bajar a nadie); con el margen de 75 min para el 9, hablar por curiosidad arruina la ruta PLATA. La guía no lo distingue de hablar con amigos.

## 2. Posibles bugs

- Badge de chat: en una partida heredada seguía «4 nuevos» tras abrir el chat y tras recargar en el estanco reapareció «7 nuevos»; en otra noche abrirlo sí limpió el badge. Puede que no llegara al final del hilo o que el guardado fuera anterior a abrirlo.
- Mechero con Alvarito: mensaje de fallo por manía pero Villa bajó 89→81 (−8); daño exacto no aislado. Un ataque de Alex contra Villa dejó la Pereza en 151/151 sin explicación visible en la captura; pudo ser fallo/manía entre mensajes.
- «FRIEND'S» sigue rotulado en el bar de la zona El Cedro, junto a «EL CEDRO · CLUB DE LA BIRRA»; Sam estaba allí en una pasada con Marz tras los setos, pero no conseguí hablar con él en ninguna.
- Enter funcionó en menús pero no cerró algún diálogo de intro; Z sí. En apaisado no hay controles táctiles.
- Al usar bonobús los seguidores desaparecen un instante y reaparecen al moverse; sin pérdida de equipo.
- Quiniela al Levante sin pago ni mensaje de resultado al final de la noche 0/9 con saldo 0€, pese al texto «La quiniela paga +30€ si acierta tu equipo». Puede ser no acierto, pero no se anuncia.
- Alvarito «Sin ganar» en la parrilla de Rajarse tras haber ganado antes, mientras Ra/Félix/Cis mostraban 2 ganadas: posible inconsistencia de récord o de perfil entre sesiones, a reverificar en la misma sesión.
- Félix (Rajarse): el objeto correcto parece aleatorio entre conjuntos distintos (móvil tras masclet/gallo; cubo de agua; cacerola/bocina/cohete/despertador). Si es azar puro con 3 intentos entre 8 objetos, es injusto; si hay pistas, no se ven.
- Cis (Rajarse): elegir el nombre inventado entre tres funciona mecánicamente, pero el contenido es muy de nicho y puede resultar incómodo o imposible para un externo.
- Alvarito (Rajarse): la barra de ritmo verde/amarillo/rojo no se explica; machacar A funcionó para ir por delante y ganar una pasada, sin quedar claro si hay que parar en rojo.
- Media maratón: pasé el km 15 (vi 16,5 «Jardín del Turia» con «Ra te saca 3 min» y 17,6 km) sin evento especial aislable; puede ser solo ritmo/animación. La final aguantó pulsaciones en una pasada y se saltó/reinició al machacar A en otra.
- Paellas: la barra de cañas durante el diálogo de Fu no apareció en las pasadas de cierre («¿El conejo? Lo tiene Sonia, eso seguro»); como no llegué a cocinar, la regresión original queda no reproducida y no cerrada del todo.
- Manías por personaje en minijuegos: se ven en fichas (Cis eléctrico en Gran Premi, Javi en Media), pero no medí diferencias numéricas entre personajes en el mismo minijuego.
- Sonido: se detectó audio/música en el menú de minijuegos; efectos y carro del lobo no verificados. No se marca como fallo.

## 3. UX y claridad

- La etiqueta «A: NOMBRE» funciona bien y arregla la interceptación anterior: VILLA con Fu pegado, ERIKA con la camarera cerca, RA, CIS, ESTANQUERO, MINI RIOJA, EL I20, TEU LLOC, «A: FU». Quedan casos pegados: Gregor junto al i20 daba «EL I20» desde el lado del coche y hay que rodearlo; en el Bus, «A: BANCO» intercepta junto a las garrafas.
- Señales de cambio de zona y flechas con nombres de amigos ayudan mucho (LOS BARES, CHALET DE JUAN, LA FALLA, PARQUE DE MARXALENES, TEU LLOC), pero los carteles «vuelvo 22:00» y flechas con nombres se confunden con el NPC presente, y la flecha cambia de sentido según la zona. Llegar al Teu Lloc a las 02:00 con la fila bloqueando aceras fue de lo más frustrante.
- El chat se abre en el separador de no leídos y fue rápido a las 21:00, regresión arreglada. Fichas de los 10 protagonistas con ESPECIAL, PIQUES y MANÍA, regresión arreglada, pero sin estadísticas numéricas.
- «Texto rápido» existe en la pausa del combate y se puede activar; aun así un turno exige unas 6-10 pulsaciones entre frases, eficacia, manías y especiales. El tutorial dice pique +20 min; la derrota observada cuesta 12 min y convendría que lo dijera.
- Joseja desaparece con aviso («¡Puf! Joseja se ha esfumado») y reaparece en otra zona con pista en el chat; Javi llega tras las 23:30 con aviso; Cis/Félix/Gregor a las 22:00 con notificaciones. No probé Javi viniendo al bajar a 5 ni Joseja quedándose definitivo.
- Selección de personaje por minijuego con «Cambiar gente» y manía visible: clara. Truc: señas, envit/truc y marcador por camas se entienden, pero la partida a dos camas es larga machacando A. Futbolín: delantero/defensa claro y «Saque de centro» resuelve la bola muerta. Las Rondas: pujas y bazas claras, partida completa muy larga y eliminaciones no siempre anunciadas.
- Paellas es lo menos claro: faltaría que el HUD dijera quién tiene cada ingrediente o una flecha solo al objetivo. Bus: temporizador 3:00 visible y llenar garrafas manteniendo A funciona con teclado, con ratón mantenido no llenó. Aparcar: hueco y temporizador claros, controles cortados. Media: alternar ←/→, km y ritmo claros. Pasapalabra: rosco, 150 s, campo de texto y botón PASAPALABRA claros, con preguntas internas imposibles para un externo. Gran Premi: calentamiento/clasificación/carrera y dificultades claras, minimapa y línea verde ayudan, eventos de piloto vistos de Alex, Cis, Joseja y Félix.
- Rajarse: parrilla de 9 retos clara con intro corta por reto. Rimas, animales, Excel y Cis dan feedback inmediato. Pesca, bebé de Joseja e historia de Juan son los injustos/opacos. Récords solo «1 ganada» por personaje, sin puntuación fina ni historial.

## 4. Equilibrio (con números)

### Noche, reloj y dinero
- Hablar: +5 min, también NPC secundarios. Combate ganado: +20. Perdido: +12. Ganar amigo: +10€. Inicio: 20€. Noche: 21:00-02:00, 300 min.
- Bajar a los 9: 9 × 25 = 225 min, margen 75. Truc de Erika abandonado: 30. Lobo sin piti: −15. Derrota: 12. Tres NPC secundarios: 15. En la noche Alvarito: Alex 21:30, Villa 21:55, Ra al tercer intento 23:06 y se rajó (2/9), Cis 23:31, Juan 23:56 (4/9); derrotas Ra ×2 y Juan ×1; a las 00:08, tras perder con Ra de 216 de Pereza, quedaban 5 amigos y 112 min: imposible. Final 4/9 con Las Rondas en el Teu Lloc, sin rotular «LLORO» explícito en lo visto. Noche Alex y noche Ra: 0/9 a las 02:00, final en solitario sin Las Rondas. No vi PLATA ni acabar con exactamente 1 amigo.
- RESPIRAR: +25 Paciencia. Tabaco en combate: +20 exactos (57→77). Pack del Tinder contra Villa: −32 (83→51) y −33 en otro uso; regresión arreglada.
- Pereza escala con el equipo: Villa 94 solo, 124 equipo de 2, 151 equipo de 3. Alex 144 solo, 179 equipo de 2. Ra 163 equipo de 3, 216 equipo de 5. Juan 113 solo con penalización de césped, 177 equipo de 3, 207 equipo de 4. Golpes enemigos repetidos de −30/−35. La Paciencia no se restaura entre combates: Cis cayó contra Alex y empezó contra Villa con 32; Alvarito 81. Tras perder, el equipo vuelve a 100.
- Estanco, catálogo total 103€: bonobús 15, tabaco 10, vaper 12, mechero 5, Monster de sardina 8, pipas 6, chicles 7, rasca 5, quiniela 10, Pack del Tinder 15, sobre de cromos 5. Con +10€ por amigo, comprar de todo exige bajar a casi todos o que el rasca pague (observado rasca 5€ → +10€). Quiniela: «paga +30€ si acierta tu equipo», sin pago ni mensaje visibles al final en la noche probada.

### Minijuegos
- Truc: marcadores 7-8, 8-8, segunda cama 4-9 en una partida completa; segunda partida Gregor+Cis primera cama para nosotros con 9-6 intermedio y envit de Gregor 32, segunda cama 0-0 bazas 1-1. Récord no guardado.
- Futbolín: 1-0, pausa a 1-1; dos partidos perdidos 0-4 («Perdéis 0-4. A pagar la ronda. A para salir»). Récord no guardado. Contra Borja en la noche: no probado.
- Las Rondas: mesa de 6, incluida ronda de la frente, eliminaciones de Cis y Alvarito, récord «1 ganada», protagonista duplicado.
- Paellas: 1/6 al empezar, 2/6 tras Sonia (conejo); Irene tenía azafrán con quiz interno; Fu confirma que Sonia tiene el conejo. Sin cocinar en ninguna pasada.
- Bus fallero: 3:00 para garrafas y subir; garrafas 2 de 3 y 3 de 3 llenadas en una pasada, derrota por bus ido; con grupo de 9, «Vasos 0/9» y 0 vasos al irse. Paradas y puntos por subir: no probados.
- Aparcar i20: niveles «El hueco y el cono», «En batería» y «Junto a la carpa» hasta agotar el reloj interno a las 22:00, 0 puntos en cada uno, 0 roces en el nivel 1, total 0. Sin aparcar bien en ninguna pasada.
- Media maratón: meta 21,1 km en 2:00:49 con Javi y 1:58:17 con Ra (HUD 1:55:17 + 3 min de penalización por parar), km 15 pasado, récord guardado.
- Pasapalabra: 150 s, 1 acierto (agua de valencia), récord «1 acierto».
- Gran Premi: FÁCIL terminada 6.º en 15:54.2, mejor vuelta 7:14.9, podio Ra 6:53.1, Gregor 6:53.8, Juan 6:55.0, Joseja 6:59.0, Cis 7:00.2. NORMAL terminada 6.º en 15:03.8, mejor 8:02, +414 s y luego +550 s, ganador Villa. Clasificación sin saltar atascada en hierba/curvas con 2:10.4 y 3:52 sin cerrar vuelta. DIFÍCIL: solo parrilla vista, carrera no terminada. Eventos de piloto vistos: Alex, Cis, Joseja y Félix.

### Rajarse
- Gregor pesca: 10-0 en la primera pasada, sin pescar ninguno en pasadas posteriores. Ra animales: 1ª 0/2 derrota; 2ª avestruz, berrendo, tortuga marina y cocodrilo, victoria 4/4. Alex Excel/Tricount: 8 s por pregunta, 1ª victoria 3/3, 2ª derrota 1/3. Villa rimas: 1ª derrota 1/3, 2ª victoria 4/5. Juan historia: dos pasadas sin victoria clara. Alvarito Monster: 1ª larga con salida por pausa tras reinicio al machacar A, 2ª victoria yendo por delante. Joseja bebé: dos pasadas perdidas por 3 llantos. Félix despertar: 1ª victoria en el último intento con móvil, 2ª con cubo de agua, tercera entrada parcial. Cis real o inventado: 1ª victoria 3/3, 2ª victoria.
- Ganar en MINIJUEGOS guarda «1 ganada» en la parrilla; perder no cambia el texto. En modo suelto no se vieron dinero ni reloj afectados.
- Rajarse dentro de la noche, evidencia del Bloque 1: Alex quiz ganado y se quedó sin coste de reloj observado; Cis se quedó; Ra perdió preguntas rápidas y se fue, bajados 3→2; Villa al dejarlo desde pausa se perdió sin coste de reloj, bajados 3→2. No se provocó de nuevo con ambas ramas y consecuencias exactas en bloques posteriores por falta de seguidores.

## 5. Lo que funciona bien

- Regresiones arregladas frente al informe anterior: Pack del Tinder contra Villa hace efecto y se consume; chat se abre en lo no leído y rápido; fichas con ESPECIAL, PIQUES y MANÍA; mensajes de combate esperan a la A sin gastar RESPIRAR; «Texto rápido» en la pausa del combate; señales de cambio de zona; etiqueta «A: NOMBRE»; césped de Juan dispara a Juan; futbolín sin softlock desde MINIJUEGOS con «Saque de centro» y pausa con B; Gran Premi sin pantalla negra de entrada; recarga tras ganar y en mapa conserva hora, bajados, dinero y posición.
- Joseja desaparece con aviso y reaparece con pista en el chat; Javi, Cis, Félix y Gregor llegan con avisos; lobo con tabaco lo consume sin coste de tiempo, sin piti penaliza y escaparse funciona.
- Cambio automático al caer un amigo, cambio manual consumiendo turno y EQUIPO en solitario («Solo estás tú. No hay nadie a quien sacar») sin consumir turno.
- Móvil entero usable: CHAT, EQUIPO, HORA con «Esperar 15 min» avanzando el reloj, MOCHILA y ÁLBUM; sobre de cromos dando SAM nuevo; bonobús a Chalet de Juan llegando en 5 min; camarera del Chino Carpa con diálogo propio.
- Pausa con B/Esc y botón de pausa en Truc, Futbolín, Pasapalabra, Gran Premi, Bus y Paellas; salir con confirmación en los probados. Media y Pasapalabra completos hasta pantalla final con récord; Las Rondas completa incluida la frente; Gran Premi FÁCIL y NORMAL terminadas con récord; Bus anuncia la derrota y las garrafas cuentan al llenarlas.
- Rajarse: parrilla clara, intros cortas, feedback inmediato en rimas, animales, Excel y Cis, récords «1 ganada» persistentes y sin softlock total.
- El humor, los nombres locales y los diálogos coloquiales funcionan y no se han tratado como fallos.

## 6. Cobertura

| Punto del encargo | Estado | Detalle |
|---|---|---|
| Noches completas 21:00-02:00, al menos 5 protagonistas | Parcial | Alvarito completa 4/9 con Las Rondas; Alex 0/9; Ra 0/9 final en solitario; Cis parcial 3/9 perdida por cambio de navegador. Protagonistas jugados: Alex, Cis, Alvarito, Ra. No 5 ni 10. |
| Bajar a los 9 y final PLATA ganando Las Rondas | No | Máximo 4/9; cálculo 225/300 documentado. |
| Final LLORO | Parcial | 4/9 mandó a Las Rondas sin rotular LLORO explícito; 0/9 final solo sin Rondas. |
| Acabar con exactamente 1 amigo | No | Noches cerradas 4/9 y 0/9. |
| Combates contra los 10 | Parcial | Villa, Juan, Alvarito, Alex, Ra y Cis con eficacias, RESPIRAR, objetos, EQUIPO y cambio automático. Joseja, Gregor, Félix y Javi sin combate cerrado. |
| Estanco: comprar y usar cada objeto | Parcial | Comprados tabaco, vaper, mechero, Monster, pipas, chicles, rasca, quiniela, Pack, sobre y bonobús. Usados tabaco, mechero, rasca, Pack, sobre, bonobús a Chalet y Monster/mechero en combate. Pipas, chicles y vaper no usados en combate; quiniela sin pago visible; bonobús solo a Chalet, no a Los Bares ni El Cedro. |
| Móvil entero | Sí | CHAT, EQUIPO, HORA con «Esperar 15 min», MOCHILA, ÁLBUM; chat en no leídos. |
| Joseja desaparece/reaparece/se queda | Parcial | Dos desapariciones comunicadas y reapariciones con pista; sin combate ni quedarse definitivo. |
| Javi 23:30 o al bajar a 5 | Parcial | Llegada tras 23:30 con aviso; sin combate y sin bajar a 5 para adelantarlo. |
| Cis con truc previo | Parcial | Truc forzado por Erika y abandonado; no jugado con Cis como puerta. |
| Félix y Gregor desde 22:00 | Parcial | Llegadas, avisos y localización; sin combate. Gregor junto al i20 con etiqueta del coche. |
| Sam en Friend's de El Cedro | Parcial | Localizado en una pasada y cromo nuevo; no hablado. |
| Lobo con tabaco, sin tabaco, con mechero y escaparse | Parcial | Escapar sí; sin tabaco −15; con tabaco consume sin coste; con mechero sin tabaco no aislado. Aparece desde las 21:00. |
| Césped de Juan | Sí | Dispara a Juan, también por seguidores. |
| Señales de zona y etiqueta «A: NOMBRE» | Sí | Funcionan, con casos pegados documentados. |
| Camarera del Chino Carpa | Sí | Hablada, diálogo propio, +5 min. |
| Chat en no leído, mensajes esperando A, Texto rápido | Sí | Verificados; machacar A tras mensajes entra en ATACAR. |
| Truc hasta dos camas, dos veces, personajes distintos | Parcial | Una partida completa a dos camas y segunda con Gregor hasta segunda cama; récord no guardado, final saltada. |
| Futbolín dos veces y contra Borja en la noche | Parcial | Varias pasadas desde MINIJUEGOS, bola muerta y pausa; Borja nocturno no probado. |
| Las Rondas incluida frente, dos veces | Sí | Dos pasadas con Alvarito, duplicado confirmado, récord «1 ganada». |
| Paellas 6 ingredientes y cocinar | No | Máximo 2/6; Sonia conejo, Irene azafrán, Fu pista sin barra visible; sin cocinar. |
| Bus garrafas, subir, paradas y puntos | Parcial | Garrafas llenadas en una pasada, bus perdido por diálogo y con grupo de 9 a 0 vasos; paradas/puntos no probados. |
| Aparcar i20 3 niveles aparcando bien | Parcial | 3 niveles jugados, 0 puntos, sin aparcar bien; táctil no probado. |
| Media maratón incluido km 15 | Sí | Completada dos veces, 2:00:49 y 1:58:17, km 15 pasado sin evento aislable. |
| Pasapalabra | Sí | Completado 1 acierto en 150 s y segunda entrada con pausa; récord guardado. |
| Gran Premi calentamiento/clasificación/carrera FÁCIL, NORMAL, DIFÍCIL y eventos | Parcial | FÁCIL y NORMAL terminadas 6.º; DIFÍCIL solo parrilla; eventos Alex, Cis, Joseja y Félix. |
| Pausa B, salir, récords y final sin saltar en cada minijuego | Parcial | Pausa/salir en la mayoría; récords fallan en varios; finales se saltan al machacar A en Truc, Futbolín, Rondas, Bus y Rajarse. |
| Minijuegos dentro de la noche | Parcial | Truc forzado por Erika abandonado; Borja y truc de Cis como puerta no cerrados; Rajarse nocturno sí en Bloque 1. |
| Rajarse en la noche, ambas ramas | Parcial | Alex y Cis se quedaron; Ra y Villa se bajaron 3→2. Sin reverificar reloj/dinero exactos después. |
| Rajarse 9 retos dos veces cada uno | Sí, con matices | Los 9 al menos dos veces salvo Gregor segunda salida por pausa y Félix tercera entrada parcial. Juan y Joseja sin victoria; Gregor sin pescar. |
| Recargas en mapa, combate, tienda, minijuegos y Rajarse | Parcial | Mapa y tras ganar conservan; estanco retrocede reloj; minijuego pierde progreso; combate y Rajarse no repetidas en bloque de estrés. |
| Estrés: machacar, entrar/salir, grupo de 9 | Parcial | Sin softlock nuevo; finales saltadas; grupo de 9 visto en Bus bloqueando; en noche máximo 4 bajados siguiendo. |
| Textos en vertical y pasada en escritorio | Parcial | Escritorio apaisado revisado con cortes menores; vertical 400×850 y táctiles no probados por la sesión en apaisado. |
| Sonido | Parcial | Audio/música detectado en menú; efectos y carro del lobo no verificados. |
| Guía «Cómo se juega» | Sí | Leída entera, 6/6 páginas, incompleta según lo citado. |
| Propuestas de diálogos y vida | Sí | Sección 7, ordenada por zona y personaje, ★ en las 10 favoritas. |


## 7. Propuestas de diálogos y de vida

Ordenadas por zona y por personaje. Cada una con dónde, quién y la frase o idea concreta, escrita en el tono del grupo: castellano coloquial de Marxalenes con alguna palabra en valenciano y piques entre colegas. ★ marca las 10 favoritas.

### Los Bares / Mini Rioja / T'Kedas / Chino Carpa

- ★ Dónde: al pasar con 3 o más seguidores por Mini Rioja. Quién: Villa. Frase: «Si entramos todos, Fu nos cobra por respirar cerca de la barra.»
- Dónde: Fu, si te sigue Villa y pasas por Mini Rioja. Quién: Fu. Frase: «Villa, ni se te ocurra pedir otra ronda. Que la última la pagué yo y aún me duele el bolsillo más que la resaca.»
- Dónde: Fu después de las 00:00. Quién: Fu. Frase: «A esta hora el barrio ya no perdona, nano. O bajamos a alguien o nos baja la persiana a nosotros.»
- Dónde: Fu si hablas con él antes de bajar a Villa. Quién: Fu. Frase: «Cinco minutos hablando conmigo y ya vais tarde. Esto en el Tricount cuenta como ronda perdida.»
- Dónde: Fu si llevas pipas. Quién: Fu. Frase: «Pipas en mi terraza no, que luego el suelo parece el campo del Levante en agosto.»
- Dónde: camarera del Chino Carpa si Erika está al lado. Quién: camarera. Frase: «Erika, deja de liar a la gente con el truc, que luego me piden la cuenta a mí.»
- Dónde: camarera si ya hiciste el truc una vez. Quién: camarera. Frase: «Erika ha dicho que hoy no fía ni al truc. Y mira que fía hasta perdiendo.»
- Dónde: camarera si el lobo te acaba de pillar. Quién: camarera. Frase: «El del carro otra vez, ¿eh? Aquí pide pitis como quien pide la cuenta: sin prisa y sin pagar.»
- Dónde: camarera si pierdes un combate y vuelves. Quién: camarera. Frase: «Esa cara es de que te han bajado a ti. Siéntate, que el barrio no se acaba en un pique.»
- Dónde: Erika si ya hiciste el truc una vez. Quién: Erika. Frase: «¿Otra manita? Venga, pero esta vez sin llorar si te toca de pareja el que ronca.»
- Dónde: Erika en Paellas sin ingrediente. Quién: Erika. Frase: «Conejo no tengo, pero si quieres truc te hago una cama y te vas contento.»
- Dónde: Sara si llevas 0 bajados a las 23:00. Quién: Sara. Frase: «¿Ninguno todavía? Mi prima con dos cubatas ya ha hecho más grupo que tú esta noche.»
- Dónde: Sara si te sigue Alex. Quién: Sara. Frase: «Alex, deja el Excel, que estamos de viernes y tu Tricount ya debe dinero emocional.»
- Dónde: Fran si ya hablaste con él. Quién: Fran. Frase: «Otra vez tú. ¿Vienes a por consejo o a esconderte del lobo?»
- Dónde: Fran tras perder un combate. Quién: Fran. Frase: «Has perdido, pero con estilo. Como el Valencia fuera de casa, pero con estilo.»
- Dónde: Sandra si llevas 0 bajados a las 23:00. Quién: Sandra. Frase: «Tres horas y cero bajados. Ni en Fallas tardáis tanto en encontraros.»
- Dónde: Sandra a las 21:15 con 0 bajados. Quién: Sandra. Frase: «Quince minutos y cero amigos. Ni el lobo os respeta ya, que os cobra peaje a las nueve.»
- Dónde: Sonia en Paellas al dar el conejo. Quién: Sonia. Frase: «Toma, y que conste que la paella sin socarrat es arroz con cosas y una discusión.»
- Dónde: cartel interactuable en T'Kedas. Idea: «Menú del día: bocadillo, caña y no preguntar por el partido de ayer.»

### Chalet de Juan / césped

- ★ Dónde: un seguidor pisa el césped y no tú. Quién: Juan. Frase: «¡El césped no, collons! Que lo tengo mejor que el Mestalla y con menos presupuesto.»
- Dónde: Juan si llegas sin pisar nada. Quién: Juan. Frase: «Milagro: has entrado como una persona. Casi me da pena bajarte. Casi.»
- Dónde: Juan si llegas por el camino. Quién: Juan. Frase: «Así sí. Por el camino, como la gente que no quiere dormir en el sofá.»
- Dónde: cartel junto a la piscina. Idea: «Prohibido tirarse de bomba. Juan está mirando.»
- Dónde: cartel del chalet. Idea: «Prohibido pisar. Prohibido también decir que es solo hierba.»
- Dónde: seguidor que te acompaña al entrar. Quién: un seguidor. Frase: «Este chalet tiene más normas que la comunidad de vecinos de mi abuela.»
- Dónde: Alvarito siguiendo cerca del chalet. Quién: Alvarito. Frase: «Yo no piso, pero si hay Monster de sardina en la nevera, negociamos.»

### La Falla / estanco / Borja

- ★ Dónde: estanquero si compras bonobús. Quién: estanquero. Frase: «Bonobús para Marxalenes. Tú a pie tardas menos, pero bueno, cada uno con su plata.»
- Dónde: estanquero si compras tabaco después de que el lobo te lo quite. Quién: estanquero. Frase: «¿Otro paquete? El lobo te tiene fichado, nano. Esto ya es un impuesto revolucionario.»
- Dónde: estanquero si compras la quiniela. Quién: estanquero. Frase: «¿Levante o Valencia? Piénsalo bien, que aquí se rompen amistades por menos.»
- Dónde: estanquero al comprar quiniela al Levante. Quién: estanquero. Frase: «Al Levante, ¿eh? Valiente. Eso en Marxalenes cuenta como personalidad.»
- Dónde: estanquero si compras sobre de cromos repetido. Quién: estanquero. Frase: «Si te sale repe, no me mires así. El álbum es como el amor: a veces toca el mismo.»
- Dónde: Borja junto al futbolín si llevas equipo grande. Quién: Borja. Frase: «Trae a todo el barrio si quieres, pero al futbolín entras tú solo. Y sin rodillo, que nos conocemos.»
- Dónde: Borja al retar. Quién: Borja. Frase: «Una partida y te bajas. Si pierdes, no digas que la bola estaba muerta, que te he visto.»
- Dónde: Borja si cancelas. Quién: Borja. Frase: «¿Te rajas antes de jugar? Eso en Rajarse cuenta como derrota moral.»
- Dónde: Sonia en la plaza si llevas muchos bajados. Quién: Sonia. Frase: «Madre mía, ya casi está todo el barrio. Solo falta que baje hasta el de la falla.»
- Dónde: Ra en La Falla con seguidores. Quién: Ra. Frase: «Si viene el lobo, le digo que el piti lo tiene el berrendo. A ver si corre.»
- Dónde: falla interactuable. Idea: «Alguien ha dejado una nota: no tocar, que este año sí que ganamos algo.»
- Dónde: vecina nueva en un balcón de la plaza a las 00:00, solo ambiente. Frase: «¡A ver si bajáis la voz, que mañana hay mascletà y yo madrugo!»

### Parque de Marxalenes / Joseja / Gregor

- ★ Dónde: Joseja desaparece. Quién: un seguidor. Frase: «Joseja ha hecho puf otra vez. Ni el bus fallero desaparece tan rápido.»
- Dónde: Joseja al reaparecer. Quién: Joseja. Frase: «¿Me habéis echado de menos? He ido a por hielo. No, no traigo hielo. Pero he vuelto, que es lo importante.»
- Dónde: Joseja reaparece. Quién: Joseja. Frase: «Estaba aquí, solo que vosotros miráis como Alex busca una celda en Excel.»
- Dónde: Joseja si te sigue Alex. Quién: Joseja. Frase: «Alex, no me mires así. Desaparecer es mi cardio.»
- Dónde: Gregor junto al i20. Quién: Gregor. Frase: «El i20 no se toca. Aparcarlo ya es otro minijuego y perdéis siempre.»
- Dónde: pique entre seguidores al cruzar el parque. Quién: Villa y Alex. Frase: Villa: «Este parque de noche es otro barrio.» Alex: «Tú de noche también eres otro, y no mejor.»
- Dónde: Félix en el parque tras las 22:00. Quién: Félix. Frase: «He venido, que conste. Si me duermo, despertadme con algo que no sea un masclet.»
- Dónde: banco del parque interactuable. Idea: un seguidor dice: «Cinco minutos sentado y ya parece que estamos esperando a Javi en el metro.»
- Dónde: cartel en un banco. Idea: «Aquí se sentó el grupo a decidir si plata o lloro. Ganó el hambre.»
- Dónde: gato del barrio en una esquina aleatoria. Idea: si lo acaricias con A, un seguidor dice «Ya está, con esto la noche ya ha valido la pena» y el reloj suma 2 min por quedaros mirándolo.

### El Cedro / Friend's / Sam / Cis

- ★ Dónde: Sam en El Cedro. Quién: Sam. Frase: «Habéis tardado tanto que he aprendido a jugar a Las Rondas solo y voy ganando.»
- Dónde: Sam si llevas su cromo en el álbum. Quién: Sam. Frase: «¿Ese soy yo? Salgo fatal. Bueno, salgo como un viernes a las dos, tampoco es mentira.»
- Dónde: camarero del Friend's sin Sam visible. Quién: camarero. Frase: «Sam ha salido un momento. En Marxalenes eso puede ser cinco minutos o hasta las dos.»
- Dónde: Cis en su truc previo. Quién: Cis. Frase: «Una cama de truc y bajas. Si pierdes, no culpes a las señas, que las haces fatal.»
- Dónde: Marz si llegas con poca gente. Quién: Marz. Frase: «¿Solo venís estos? El Cedro sin grupo es como una horchata sin fartons: se puede, pero pa' qué.»
- Dónde: Claudia si te sigue Cis. Quién: Claudia. Frase: «Cis, deja de inventarte nombres, que luego en Pasapalabra nos hunden.»
- Dónde: seguidor al entrar en El Cedro. Quién: un seguidor. Frase: «Aquí huele a que alguien va a pedir la última y va a ser mentira.»
- Dónde: camarero de El Cedro, ambiente. Idea: «Aquí el agua de valencia se pide con respeto y se paga antes de discutir de fútbol.»
- Dónde: abuela con carrito distinta del lobo en El Cedro. Frase: «¿Vosotros sois los de la plata o los del lloro? Porque yo a vuestra edad ya estaba en casa… mintiendo.»

### El lobo

- ★ Dónde: el lobo te pilla con tabaco. Quién: el lobo. Frase: «Gracias, nano. Con esto paso la aduana y vosotros a seguir buscando amigos como si fueran cromos.»
- Dónde: lobo con mechero pero sin tabaco. Quién: el lobo. Frase: «¿Mechero sin piti? Eso es como llevar paraguas sin lluvia, nano. Vuelve cuando tengas lo importante.»
- Dónde: lobo si te pilla dos veces la misma noche. Quién: el lobo. Frase: «Otra vez tú. Ya somos casi familia. La familia se ayuda, ¿no? Pues un piti.»
- Dónde: Ra protagonista al ver al lobo a las 21:00. Quién: Ra. Frase: «¿Ya está el lobo? Ni he bajado a nadie y ya me quieren cobrar peaje en Marxalenes.»
- Dónde: Villa si el lobo bloquea el paso. Quién: Villa. Frase: «Déjale un piti o una rima, lo que salga más barato, que yo no me muevo de la terraza.»
- Dónde: seguidor al cruzarse con el lobo. Quién: Villa. Frase: «El del carro otra vez. Ese pide más que yo en el estanco un viernes.»
- Dónde: chat tras escapar del lobo. Quién: Joseja. Frase: «¿Os ha pillado el del carro? A mí me debe tres mecheros y una explicación.»

### Chat del móvil / reacciones

- ★ Dónde: chat al bajar al quinto amigo. Quién: Javi. Frase: «Ya bajo, que si no me dejáis fuera y luego lloráis en Las Rondas.»
- Dónde: chat al bajar a alguien. Quién: un seguidor. Frase: «Uno menos. Esto ya huele a plata, no lo gaféis.»
- Dónde: chat al ganar un combate. Quién: Ra. Frase: «Uno menos. A este ritmo llegamos a plata y todo, no me lo creo ni yo.»
- Dónde: chat al perder un combate. Quién: Alex. Frase: «Derrota registrada. No la meto en el Excel porque me da vergüenza la fórmula.»
- Dónde: chat al perder un combate. Quién: Cis. Frase: «Te han bajado a ti, ¿eh? Venga, agua, aire y a por otro, que la noche es larga.»
- Dónde: chat a las 23:30 si ya bajaste a 5. Quién: Javi. Frase: «¿Ya sois cinco? Pues bajo ya, que no me quiero perder el final.»
- Dónde: chat a la 01:30 si faltan muchos. Quién: Sandra. Frase: «Media hora y os faltan medio barrio. Plata no, pero lloro con coreografía sí.»
- Dónde: chat al pisar el césped de Juan. Quién: Juan. Frase: «Te he visto. No hace falta que corras, que el césped no olvida.»
- Dónde: chat tras ganar un Rajarse nocturno. Quién: el que se quedaba. Frase: «Me quedo. Pero la próxima ronda la paga el que me ha hecho sufrir.»
- Dónde: chat tras perder un Rajarse nocturno. Quién: el que se raja. Frase: «Me voy a casa, pero que conste que mañana bajo el primero y pido perdón con fartons.»
- Dónde: chat tras escapar del lobo. Quién: el grupo. Frase: «Hemos escapado del lobo. Que alguien lo apunte en el Tricount como victoria.»

### Minijuegos

- Dónde: Truc, Cis al ganar una mano. Quién: Cis. Frase: «Esto en mi pueblo se celebra. Aquí también, pero con menos vergüenza.»
- Dónde: Truc, Alex al perder el envit. Quién: Alex. Frase: «Me has leído la cara. La próxima vengo con gafas de sol y dignidad prestada.»
- Dónde: Truc segunda cama 0-0. Quién: Gregor. Frase: «Segunda cama, chavales. Aquí ya no vale hacerse el tonto con las señas.»
- Dónde: Truc al ganar una cama. Quién: Cis. Frase: «Cama nuestra. Ahora a ver si en la segunda no hacéis señas como semáforos.»
- Dónde: Futbolín, Borja si marcas de rodillo. Quién: Borja. Frase: «¡Eso en mi barrio es falta y en el tuyo también, no te hagas el sueco!»
- Dónde: Futbolín, Fu mirando. Quién: Fu. Frase: «Yo de portero no, que luego la culpa es mía y la ronda también.»
- Dónde: Las Rondas, Villa al quedarse sin bazas. Quién: Villa. Frase: «He venido a jugar a cartas y me voy con una lección de humildad. Gracias, eh.»
- Dónde: Paellas, Sonia al dar el conejo. Quién: Sonia. Frase: «Toma, y no me pongas chorizo, que te conozco y luego lloras tú solo.»
- Dónde: Paellas, Fran si tardas. Quién: Fran. Frase: «El arroz no espera, nano. Ni el arroz ni yo, que tengo hambre desde Fallas.»
- Dónde: Bus fallero, conductor al salir. Quién: conductor. Frase: «¡El que no esté, que corra! Esto es Marxalenes, no una agencia de viajes.»
- Dónde: Bus, seguidor al llenar garrafas. Quién: un seguidor. Frase: «Si se cae una gota, la recogemos entre todos. Aquí no se desperdicia ni la vergüenza.»
- Dónde: Bus, etiqueta «A: BANCO» junto a garrafas. Quién: Cis. Frase: «No, el banco no. Las garrafas. Que el bus no espera y nosotros estamos de tertulia.»
- Dónde: Bus cuando se va con 0 vasos. Quién: Cis. Frase: «El bus no espera a nadie. Ni a nueve personas con garrafas imaginarias.»
- Dónde: Bus al llenar garrafas. Quién: Joseja. Frase: «Garrafas llenas. Si el bus se va, me esfumo y aparezco en la parada siguiente.»
- Dónde: Aparcar, Gregor al rozar un coche. Quién: Gregor. Frase: «Eso ha sido un beso, no un golpe. En Valencia aparcar es un deporte de contacto.»
- Dónde: Aparcar nivel 1 con 0 puntos. Quién: Gregor. Frase: «El hueco estaba ahí. Yo he elegido no usarlo. Es una decisión, no un fallo.»
- Dónde: Media maratón km 15. Quién: Ra. Frase: «Quedan seis kilómetros. Si me ves sonreír es que estoy mintiendo muy bien.»
- Dónde: Media km 16,5. Quién: Ra. Frase: «Jardín del Turia. Si me paro ahora, que me recoja el lobo con el carro.»
- Dónde: Media, público en la meta. Quién: público. Frase: «¡Que viene el grupo! Preparad el agua y las excusas.»
- Dónde: Pasapalabra, Ra al fallar. Quién: Ra. Frase: «Esa me la sabía. Me la sabía ayer, hoy mi cerebro está de puente.»
- Dónde: Pasapalabra letra interna. Quién: Ra. Frase: «Esa solo la sabe el grupo. Si la fallas, no es fallo, es que no has venido a suficientes viernes.»
- Dónde: Gran Premi, Cis al adelantar. Quién: Cis. Frase: «Eléctrico y con prisa: así se entra en Marxalenes, sin pedir permiso.»
- Dónde: Gran Premi, Alex en boxes. Quién: Alex. Frase: «Cambiadme las ruedas y la suerte, que las dos van gastadas.»
- Dónde: Gran Premi clasificación atascado en hierba. Quién: Alex. Frase: «Esto en Excel sería una celda en rojo. En pista es vergüenza con minimapa.»
- Dónde: Gran Premi al quedar último a +8 minutos. Quién: Alex. Frase: «He hecho 15:54. El coche no corría, estaba haciendo turismo por Marxalenes.»
- Dónde: Gran Premi parrilla, Alex 6.º «sin tiempo». Quién: Alex. Frase: «Sin tiempo, dice. He dado la vuelta entera, lo que pasa es que iba de paseo.»
- Dónde: Gran Premi al salir último. Quién: Alex. Frase: «Último pero con telemetría. En el Excel eso cuenta como casi podio.»

### Rajarse

- ★ Dónde: Gregor al ganar la pesca. Quién: Gregor. Frase: «Diez a cero, nano. En el río Turia me tienen miedo hasta las carpas.»
- Dónde: Gregor al perder por fin. Quién: Gregor. Frase: «Vale, has pescado uno. No te vengas arriba, que el i20 sigue oliendo a sardina.»
- Dónde: Ra al retar animales. Quién: Ra. Frase: «Si fallas el berrendo, te bajas y te vas andando a Marxalenes, que está aquí al lado y aun así llegarás mañana.»
- Dónde: Alex al fallar Excel. Quién: Alex. Frase: «Eso en el Tricount lo apunto como deuda emocional, que también suma.»
- Dónde: Villa rimas al ganar. Quién: Villa. Frase: «Rimo mejor que tú y eso que vengo de perder al futbolín contra Fu.»
- Dónde: Juan historia al empezar. Quién: Juan. Frase: «Escucha, que luego decís que no avisé: la paella, el paraguas y ni se os ocurra pisar el césped.»
- ★ Dónde: Alvarito Monster al retar. Quién: Alvarito. Frase: «Una lata, sin respirar y sin hacer el ridículo en la terraza del Mini Rioja. Fàcil, ¿no?»
- Dónde: Joseja bebé al llorar. Quién: Joseja. Frase: «No llores, carinyo, que estos no saben ni pedir una horchata sin discutir.»
- Dónde: Félix al despertar. Quién: Félix. Frase: «¿Ya es hora? Decidme que el Levante ha ganado o me vuelvo a dormir hasta Fallas.»
- Dónde: Cis al retar. Quién: Cis. Frase: «Tres nombres, uno es mentira. Como cuando Alex dice que paga la siguiente ronda.»

### Eventos pequeños de la noche

- ★ Dónde: 00:00 en cualquier zona con 5 o más seguidores. Idea: todos miran el móvil y uno dice: «Medianoche y seguimos juntos. Esto ya es más serio que un grupo de WhatsApp de Fallas.»
- Dónde: farola que parpadea en Los Bares a la 01:00. Quién: un seguidor. Frase: «Esa farola lleva parpadeando desde Fallas. Es patrimonio del barrio ya.»
- Dónde: repartidor en bici cruzando La Falla, solo ambiente. Frase: «¡Permiso, que llevo una pizza y una reputación que mantener!»
- Dónde: lluvia breve de confeti en La Falla a las 23:15. Quién: un NPC. Frase: «No es Fallas, es que alguien ha ganado al truc y se ha venido arriba.»
- Dónde: cartel cambiante en Los Bares según bajados. Idea: con 0: «Hoy no baja nadie»; con 5: «Ya casi sois una mesa de Las Rondas»; con 9: «Plata o lloro, pero juntos.»
- Dónde: seguidor al cruzar zona, el último de la fila. Frase: «Esperadme, que voy detrás como el Levante en la clasificación, pero llego.»
- Dónde: final 0/9 en el parque. Quién: Ra protagonista. Frase: «Ni Las Rondas ni nada. Pues a casa, que mañana hay que fingir que soy una persona».
- Dónde: Ra al cruzar de Los Bares a La Falla otra vez. Quién: Ra. Frase: «Otra vez la misma calle. Si sigo así, bajo al lobo y que se venga a Las Rondas.»
