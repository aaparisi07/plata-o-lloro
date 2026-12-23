# PLATA O LLORO — Informe QA para corregir

> **Estado: FINAL de esta ronda de playtest (23-12-2026).** Playtest de ~2 h 45 min en 6 pasadas + auditoría de la guía en PDF. Los 10 protagonistas están probados en combate, las 4 zonas recorridas, una noche completa hasta LLORO, final en solitario, estanco, móvil, eventos principales y prueba de estrés. De los 9 minijuegos se completaron Las Rondas (ganada), Futbolín (perdido 0-4), Media maratón (meta 2:18:48) y Pasapalabra (5 aciertos); truc, paellas, bus fallero, Aparcar el i20 y Gran Premi de Catan quedaron sin completar por bloqueos concretos documentados en cada punto (softlock, temporizador, grupo que bloquea, control simultáneo), que son en sí mismos hallazgos. La sección 9 lista explícitamente lo no probado.
>
> Juego: https://aaparisi07.github.io/plata-o-lloro/
> Entorno: ventana vertical tipo móvil (540×1171), teclado (flechas/WASD, Enter/Z = A, Esc/X = B) + clics en botones táctiles A/B; la sexta pasada terminó en escritorio 1920×959 sin controles táctiles y con perfil nuevo (récords a «Sin récord» por cambio de navegador/perfil, no por pérdida del juego). Dato clave: **en escritorio los textos ya no se recortan por la derecha**; el recorte es un problema de ancho vertical/móvil. Sin login. **Sonido no verificado** en ninguna sesión.
>
> Convención: «confirmado» = observado en partida, con pasos. «Posible» = observado una vez o no reproducido limpiamente. Las hipótesis sobre la causa van marcadas como hipótesis, no como hechos.

---

## 0. Resumen ejecutivo: corregir primero esto

### P0 — Bloqueos y pérdida de progreso
1. **Softlock en el futbolín de la noche** (Borja): la bola puede quedar muerta en una esquina, no se repone, B no pausa ni sale y la única salida es recargar. Además hablar con Borja mete en el partido sin opción de cancelar.
2. **Recargar tras ganar un combate retrocede el guardado** a un checkpoint anterior y se pierde el combate ganado, la plata y el reloj. Reproducido 4 veces; otras veces sí guarda, así que el checkpoint no se escribe en todos los eventos.
3. **Sin salida con B/Esc** en Media maratón, Pasapalabra y Gran Premi de Catan (en vertical): solo se sale recargando. En el truc de la noche B abre el Historial y tampoco hay salida clara. Y **posible softlock en el truc suelto al responder a un envit falta** en vertical: QUIERO/NO QUIERO no registraron ninguna entrada (Enter, clic, botón A, Espacio) durante ~1 minuto.
4. **El Pack del Tinder no funciona contra Villa**, su objetivo declarado: «Esto no es para ti.», sin efecto y sin consumirse, dos veces en el mismo combate.

### P1 — Rompe la experiencia aunque no bloquee
5. **Textos recortados por la derecha en todas partes** (toasts, diálogos, frases de combate, descripciones de tienda) en ventana vertical: el jugador pierde información de eficacia, manías y objetos. En escritorio no se recortan: es un problema de ancho móvil.
6. **El chat del móvil abre por el principio** (mensajes de las 21:00) y bajar hasta los nuevos lleva decenas de pulsaciones. Sin salto a no leídos.
7. **Interceptación de la A**: NPC/objetos pegados al objetivo se quedan el diálogo (camarera sobre Erika, i20 sobre Gregor, Fu sobre Villa, Ra en el camino a Villa). Sin indicador de a quién vas a hablar.
8. **Joseja desaparece y no reaparece de forma comunicada**: sin indicador ni pista; no se puede provocar la 3ª/4ª aproximación a propósito.
9. **Machacar A salta pantallas importantes** (resumen final LLORO, pantallas finales de minijuegos) y **gasta RESPIRAR sin querer** por el cursor recordado del menú de combate. La A pulsada durante el juego se encola y confirma la pantalla siguiente.
10. **Minijuegos que se bloquean a sí mismos**: en Paellas la barra de cañas se vacía durante el propio diálogo de Fu antes de poder moverse; en Bus fallero el grupo de seguidores bloquea físicamente las garrafas y la subida al bus con el reloj corriendo; Aparcar el i20 y Gran Premi exigen dos entradas simultáneas (volante+avance, A+dirección), imposibles con un solo dedo/puntero en vertical; Gran Premi además entra con pantalla en negro ~5 s sin indicador de carga y B abre pausa cuando el texto dice que B salta el calentamiento.

### P2 — Claridad, balance y guía
11. La **ficha de personaje no lista ataques ni manías**, solo el especial; y el **especial no ha aparecido con nombre en ningún combate**: si es mecánica, no es descubrible.
12. Los **ataques son «pique a medida contra este rival»** (del rival, no del protagonista), contra lo que promete la guía de «3 ataques por personaje». Decidir si es diseño y actualizar guía/ficha, o bug.
13. **Balance irregular**: Cis hace −57 de un golpe; el primer combate accesible (Alex vs Alvarito) se perdió usando los 2 RESPIRAR; la Paciencia no se restaura entre combates; el reloj avanza tanto que bajar a los 9 parece muy justo o imposible sin ruta óptima.
14. Hay un **noveno minijuego (Gran Premi de Catan)** que la guía no menciona, y varias **discrepancias guía/juego** (sección 7) e **inconsistencias internas de la guía** (sección 8).

---

## 1. Bugs confirmados

### 1.1 [Alta] Futbolín de la noche: bola muerta sin reinicio y sin salida con B (softlock)
- **Pasos:** con Alvarito + Villa bajado, hablar con Borja en el casal → futbolín contra Gregor y Juan; jugar con A/flechas. Íbamos 0-3.
- **Esperado:** si la bola queda muerta, saque de nuevo; B abre pausa/salir como en el truc.
- **Real:** la bola quedó parada en la esquina inferior junto a mi defensa/portero. A, arriba/abajo y esperar 10 s repetidamente no la movió ni la repuso. B no hace nada. Solo se salió recargando; al volver, falla 21:45, plata intacta, sin recompensa ni castigo visibles.
- **Extra:** al volver a hablar con Borja entra directo a «¿Jugamos un futbolín?» sin opción de cancelar; B en la elección de pareja tampoco cancela. Reproducido en otra noche (Javi + Villa contra Félix + Alex): salir exigió recargar.
- **Sugerencia:** detección de bola muerta (velocidad ~0 durante X segundos fuera de alcance → saque), pausa/salida con B en todos los minijuegos, y opción «Ahora no» al hablar con Borja/Erika.

### 1.2 [Alta] Recargar retrocede el guardado de la noche tras ganar un combate
- **Pasos (ejemplo):** bajar a Alex con Alvarito (grupo 3/10, 22:25, plata 10) y recargar.
- **Esperado:** conservar el estado exacto, como sí ocurre al recargar en mapa/diálogo (en diálogo reanuda en el mismo diálogo, verificado con la camarera).
- **Real:** el menú dice «Sigue la noche de ALVARITO · 21:55 · 1 bajados» y al continuar: 21:55, grupo 2/10, plata 0, Alex sin bajar. Se perdieron combate, +10 de plata y 30 min de reloj.
- **Reproducido 4 veces:** Ra (2/10 → 21:00, 0 bajados), Juan (21:35, grupo 2/10, plata 30 → 21:05, 0 bajados, plata 20, Villa de vuelta en Rioja), Joseja (igual), Alvarito/Alex (arriba).
- **Pero a veces sí guarda:** Gregor (21:30, 1 bajado), Javi (00:00, 4 bajados), Cis tras perder (21:30, vuelta al parque) y Javi tras recargar en el futbolín (21:45, 1 bajado, objetos conservados).
- **Hipótesis:** el checkpoint se escribe en algunos eventos (perder/volver al parque, entrar en minijuego, ciertas horas) pero no al ganar un combate y cerrar su diálogo.
- **Sugerencia:** guardar tras cada combate ganado/perdido, compra y cambio de zona; y/o avisar al jugador de cuándo se guarda. Documentar el comportamiento.

### 1.3 [Alta] Sin salida con B/Esc en Media maratón, Pasapalabra y Gran Premi de Catan
- **Pasos:** entrar en cada uno desde MINIJUEGOS, jugar, pulsar Esc/X/botón B táctil.
- **Esperado:** pausa/salir como en truc/futbolín suelto.
- **Real:** sigue jugando (maratón avanzó del km 1,4 al 2,1); solo recargar. En Pasapalabra puede influir el foco del cuadro de texto, pero el botón B táctil tampoco salió.
- **Relacionado:** en el truc **de la noche** B abre el Historial, no pausa/salida; salir de ese truc no es evidente. En el futbolín **de la noche** B tampoco sale (1.1).

### 1.4 [Media] Textos recortados por la derecha, sistemático en ventana vertical
Ejemplos exactos observados:
- Toasts: «ALEX Al que no baje lo…», «Y mirad la hora, q…», «En el estanco de l…», «GREGOR ¡Me habéis dejado en leído!» (recortado), toast de Ra tras el «*PUF*» de Joseja.
- Diálogos: Cis «Pero un truquet sí que me...» (la frase no se ve entera ni avanzando); «JOSEJA se ha ido a Torr…»; línea de Fran sobre la bufanda.
- Combate: «¡Le recuerda que la cena de la fall...», «¡CIS está confuso! Se lía con su propio discur...», «CIS usa Seña con todo el descaro. Le ves la seña y to...», «¡FÉLIX esquiva el golpe! Se hace el remol...», «ALEX usa Lista de pagos. Te pasa la cuenta de la ce...», «VILLA se une al grupo. Ya sois…».
- Tienda/objetos: quiniela «La quiniela es sagrada. Si el Levante gana su par...» y «Si la quiniela sale, te llevas un pellizco. Y si no, a...» (el efecto exacto nunca se lee entero); RESPIRAR «Te queda 1 respiracion» (sin tilde y cortado).
- Pies de controles recortados por los bordes en Aparcar el i20 y Media maratón.
- **Hipótesis:** parte puede ser efecto máquina de escribir capturado a mitad, pero en varios casos el texto completo nunca cabe en el cuadro en vertical.
- **Sugerencia:** ajuste de línea con salto y/o fuente adaptable al ancho; revisar todos los cuadros a 540 px de ancho y en móvil real estrecho.

### 1.5 [Media] El chat del móvil abre por el principio y el desplazamiento es lentísimo
- **Pasos:** a las 23:40, abrir móvil → CHAT e intentar leer los mensajes nuevos (aviso «2 nuevos»).
- **Real:** siempre arranca en los mensajes de las 21:00 («¿A qué hora bajáis?»); bajar con flecha avanza de pocos en pocos y hacen falta decenas de pulsaciones. Sin salto al último ni a los no leídos. En la práctica impidió confirmar el mensaje de aparición de Javi de las 23:30.
- **Sugerencia:** abrir en el primer no leído o al final; salto rápido (mantener dirección / botón «ir al final»).

### 1.6 [Media] Interceptación de la A por NPC/objetos pegados al objetivo
- Camarera sobre Erika en Chino Carpa: junto a Erika, la A salta siempre a «¿Qué os pongo? La terraza está a tope.»; hubo que hablar a Erika desde su izquierda para conseguir el truc (la camarera intercepta desde el sur/este).
- i20 sobre Gregor en Bar Santi: desde el sur, la A repite el diálogo del coche («Mejor no tocarlo», «Es el i20 de Gregor. Ni se te ocurra rozarlo», «El hueco de Gregor. Como aparque otro, se lía»); solo desde el este, mirando al oeste, se accede a Gregor.
- También: Fu sobre Villa, Ra en el camino a Villa en Tkedas, mesa de terraza del Teu Lloc interceptando la entrada al bar final.
- **Esperado:** hablar con quien tienes delante o un indicador de objetivo.
- **Sugerencia:** indicador «A: Erika» sobre el NPC que va a responder, o prioridad al NPC con «!»/objetivo frente a decoración y secundarios.

### 1.7 [Media] Joseja desaparece y no reaparece de forma comunicada
- Verificado 2 aproximaciones: Joseja en el parque con carrito desaparece con «*PUF*» / «JOSEJA se ha ido a Torr…» y toast «JOSEJA escribiendo…».
- **Real:** tras desaparecer no hay indicador de objetivo de Joseja en el borde, la pestaña HORA no da pista, y ni esperar 15 min ni cambiar de zona lo devolvió a la vista en esa noche. No se pudo provocar la 3ª/4ª aproximación ni verificar que a la cuarta se queda.
- **Esperado (guía):** desaparece y sale en otro sitio 3 veces; a la cuarta se queda.
- **Sugerencia:** pista en chat/HORA de dónde reaparece, o indicador de objetivo como con el resto.

### 1.8 [Media] Machacar A salta pantallas importantes y gasta acciones sin querer
- En Las Rondas finales, pulsar A repetidamente para avanzar saltó la pantalla resumen/LLORO y aterrizó en «¿CON QUIÉN JUEGAS?» con Alex seleccionado; no se pudo leer el desenlace.
- En combate, el cursor recordado hace que machacar A repita el último ataque y consuma RESPIRAR sin intención (confirmado en dos combates: «Te queda 1 respiracion» sin querer). La A de «seguir leyendo» y la A de «confirmar acción» son la misma pulsación sin pausa.
- **Sugerencia:** pequeña ventana de ignorar A tras cambiar de pantalla/menú, o confirmación en pantallas de resumen/final; no recordar posición en RESPIRAR o pedir confirmación.

### 1.9 [Media] Colisiones invisibles/confusas en el Chalet de Juan
- **Pasos:** con Félix, bajar a Juan en la terraza y salir hacia Los bares por el borde sur.
- **Real:** valla/borde invisible a lo largo del borde sur de la piscina; bajar a la acera solo por el camino rojo o la columna de la escalera; la hierba de la derecha bloquea como muro invisible salvo en la fila de carretera/acera. Sin señal visual de qué casillas bloquean.

### 1.10 [Media] El seguidor bloquea pasillos estrechos y la fila se rompe
- Con Juan bajado, la fila se queda en la casilla de paso (escalera/pasillos del chalet, acera de Friend's) y bloquea al protagonista; hay que rodear o desatascar cambiando de dirección. En Friend's la fila impidió bajar hasta deshacer la columna. En la terraza del Teu Lloc, Cis quedó abajo en la carretera mientras el resto subía (se reagrupó al entrar, no se perdió).

### 1.11 [Media] Entrada al bar final poco señalizada
- Tras votar Teu Lloc, el HUD «IR: TEU LLOC <» ayuda, pero la puerta queda tras la fila de sombrillas de la terraza, sólida en bloque; el hueco de paso no se distingue y la mesa de terraza intercepta la A una y otra vez. Un jugador puede pensar que el bar no tiene interior.

### 1.12 [Media] EQUIPO en combate sin amigos dice «Ya está en pista»
- **Pasos:** primer combate sin nadie bajado → EQUIPO.
- **Real:** «Ya está en pista», que no explica el problema. Esperado: «Aún no has bajado a nadie» o similar.
- Relacionado: en EQUIPO del móvil, A sobre ti mismo no hace nada pese al pie «A abrir».

### 1.13 [Media] Javi aparece como rival en el truc de Erika antes de las 23:30
- Con Villa protagonista y Alvarito bajado, el truc de Erika fue Villa+Alvarito contra **Alex+Javi** en Chino Carpa, antes de las 23:30 y sin haber bajado a 5.
- La guía dice que Javi aparece a las 23:30 o al bajar a 5 y que «no está en el mapa». Como NPC en el mapa **no se le ha localizado** en ninguna pasada; solo se le vio ahí.
- Decidir: cameo intencionado (documentarlo) o fuga de personaje bloqueado.

### 1.14 [Baja] Marcadores «...» sin texto
- Pulsar A frente al cartel rojo de la entrada del chalet y frente al Club de la Birra en El Cedro (ambos con indicador «...») no muestra ningún texto legible. Contraste: la mesa de terraza del Teu Lloc sí da texto («Mesa de terraza. Aquí se ha decidido media historia del grupo.»). O el interactuable está vacío o exige una posición exacta no señalada.

### 1.15 [Baja] Cerrar el sobre de cromos cierra todo el móvil
- Al abrir un sobre en MOCHILA y cerrarlo, se cierra el móvil entero en vez de volver a MOCHILA.

### 1.16 [Baja] Récord de Pasapalabra con «0 aciertos»
- Dejar pasar los 150 s sin responder guarda récord «0 aciertos» en el menú. Un récord de cero no debería registrarse (o debería seguir «Sin récord»). Sí confirma que el récord se guarda tras completar. Los récords solo cuentan en modo MINIJUEGOS, no en la noche (coherente, pero conviene decirlo en el juego).

### 1.17 [Baja] Mensaje de combate con «A» duplicado
- Indicador de avance duplicado al final de línea («…cuidado. A / A») por salto de línea.

### 1.18 [Baja] Solapamiento con NPC
- Se puede caminar sobre la casilla de Juan en la terraza antes de hablarle; el protagonista se dibuja encima/en la misma casilla.

### 1.19 [Baja] Mechero sin uso visible e iconos sin leyenda
- El mechero (5) comprado no aparece en el menú OBJETO en combate y nada indica su uso en mapa (la guía promete que alguien te pide fuego y te da algo a cambio). Queda en mochila sin uso encontrado.
- Tras usar chicles aparecen dos iconitos sobre la barra de Paciencia sin leyenda que explique qué son.
- Claudia dice «Aquí en la barra mando yo» estando en la arena de la falla: el texto no encaja con su posición (¿diálogo pensado para interior?).
- Retratos de combate con un señor mayor detrás en Juan/Cis/Joseja/Gregor/Javi y fallera sobre la cabeza en Alex/Sandra/Sonia: si no es chiste interno intencionado, son recortes a revisar.

### 1.20 [Media/Alta] El Pack del Tinder no funciona contra Villa
- **Pasos:** Alex protagonista, Pack del Tinder x1 comprado antes de bajar a Villa; llegar a Villa en Mini Rioja rodeando Tkedas por la carretera; en combate OBJETO → Pack del Tinder (su descripción dice que Villa descubre el amor de esta noche y es súper eficaz).
- **Esperado (guía/tienda):** efecto sobre Villa, «El amor de esta noche», súper eficaz, objeto consumido.
- **Real, literal:** «Esto no es para ti.» Sin daño ni frase de eficacia y el Pack no se consumió (seguía x1). Reintentado una segunda vez en el mismo combate: mismo mensaje. Contra Alex también decía que solo le hace efecto a Villa (ver 2.8): es decir, no funciona ni contra Villa ni contra otro.
- **Hipótesis:** la comprobación mira al protagonista/usuario en vez de al rival, o el objeto está pensado para cuando Villa ya está en el equipo, contradiciendo su descripción de tienda.

### 1.21 [Alta, posible] Truc suelto: softlock al responder a un envit falta en vertical
- **Pasos:** Alex+Alvarito contra Villa+Ra; Alex con ENVIDO OBLIGADO (manía verificada en protagonista) envida; Villa responde «¡La falta!» («ENVIT: falta (12) · falta pendiente», «TRUC: 1 piedra»).
- **Real:** con QUIERO/NO QUIERO en pantalla, ninguna entrada confirmó la elección: Enter, clic directo en QUIERO y en NO QUIERO, botón A táctil y Espacio no registraron nada; el historial solo mostraba «Envido» y «¡La falta!», y Alvarito repetía «¡Quiere el envit, que ligo!». Tras ~1 minuto y abrir/cerrar historial, seguía igual.
- **Contraste:** en escritorio, otra partida (Gregor+Alex contra Alvarito+Cis), QUIERO con Enter tras un «¡Truco!» sí funcionó. No reproducido en escritorio; puede ser específico del envit falta o de la ventana vertical.
- Señas verificadas en esa partida: Alvarito «cierra los ojos: va ciego, cabezada: lleva envit»; Villa «cierra los ojos: va ciego, hincha los mofletes: ¡33! (pillada)».

### 1.22 [Media] Paellas: la barra de cañas se vacía durante el diálogo
- **Pasos:** Fu en Mini Rioja da dos cañas («Toma dos cañas. Llévaselas despacito, que se cae todo.») para llevar a Fran/Sara por el conejo.
- **Real:** la barra «CAÑAS» se vació durante el propio diálogo de Fu (antes de poder moverse), caminando rápido, paso a paso con pausas y por ruta sur. Al vaciarse: «¡Se te han caído las cañas! Otra vez a la barra.» Reintentado 5 veces sin conseguir recorrer los ~15 pasos; el árbol/contenedor al este del Rioja bloquea la ruta directa y el seguidor se interpone.
- **Sugerencia:** que la barra empiece al cerrar el diálogo y/o dure más; el reto no debe castigar leer. No verificado si con tecla mantenida por un humano da tiempo: con la latencia de esta sesión, no.
- Extra: Gregor se movió con las flechas mientras el diálogo de Erika seguía abierto (movimiento durante diálogo, baja/media).

### 1.23 [Media] Bus fallero: el grupo bloquea garrafas y subida al bus
- El grupo de seguidores se amontona sobre/bajo las garrafas y bloquea físicamente cogerlas con el reloj corriendo; rodeando y acercándose desde el norte se cogieron las 3 con ~2:00 restantes. Llenado verificado: «Garrafa 1 de 3. Mantén A y suelta justo en la marca.», capas ZUMO → GINEBRA, garrafa 2 VODKA; al terminar: «Ya están las tres garrafas. Al bus, que no espera.» e indicador «EL BUS >».
- La fila por la acera/carretera frena el avance al este (los seguidores se ponen delante); se llegó junto al bus con 0:52 y diálogo «EL BUS FALLERO. Ya huele a agua de Valencia.», pero no se encontró la puerta/subida antes de salir por pausa. Interior, promesa de Juan, guerra de cosas, paradas y puntos sin verificar.

### 1.24 [Media] Aparcar el i20 y Gran Premi exigen entradas simultáneas; Gran Premi entra en negro y B contradice su texto
- i20: girar exige volante + avance a la vez. En vertical con un solo puntero o pulsaciones secuenciales no se consigue combinar; ningún nivel aparcado, fin por tiempo con 0 puntos. En escritorio, alternar ▲+◀/▶ en pulsaciones rápidas sí gira mientras avanza (la instrucción dice «cruceta en diagonal giras y andas a la vez») y el coche llegó bajo el hueco del nivel 1, sin aparcar recto/dentro. Nivel 2: un coche azul invade el borde derecho del hueco. Nivel 3: el reloj no avanzó en una espera de 25 s sin tocar nada (posible pausa por inactividad, no confirmado). B abre pausa con salir.
- Gran Premi: pantalla en negro ~5 s al entrar, reproducida en vertical y escritorio (parece carga sin indicador). Calentamiento: «A o ▲: acelerar, B o ▼: frenar y atrás, ◀▶: girar. Mantén B parado para saltarla. A: correr, B: saltarla», pero pulsar B abre la pausa (Seguir jugando/Salir) en vez de saltar: conflicto B pausa vs B saltar. En escritorio B sí pausa; en vertical no salía (1.3). Girar exige A + dirección simultáneos, igual que el i20.

### 1.25 [Baja] Las Rondas: selector de apuesta y concordancia
- Con 3 jugadores (Alex + Alvarito + Ra) la partida se completó y se ganó. Último no puede cuadrar verificado literal: «No puedes decir 4: la suma daría 5.» Manías: Alex anuncia que lo óptimo es 0, Alvarito y Ra también apostaron 0.
- Pero en el selector de apuesta las flechas ◀▶▲▼ no cambian el número y el clic en 0 no lo seleccionaba cuando el cursor estaba en 1 (se confirmó 1 sin querer); el 0 solo se pudo apostar cuando venía preseleccionado. El clic en un número prohibido sí muestra el aviso.
- Pantallas finales literales: «¡Gana ALEX!» y «¡Has ganado! La ronda es tuya. Récord: 1 ganadas» (concordancia «1 ganadas» también en el menú).
- La de la frente no se vio: la partida se resolvió por eliminaciones en repartos de 5/4/3 antes del reparto de 1 carta.

### 1.26 [Baja] Futbolín suelto sí resuelve la bola muerta y sí pausa con B (inconsistencia con la noche)
- Futbolín suelto completado, perdido 0-4 en dos partidos (Alex+Alvarito contra Ra+Villa, sin elección delantero/defensa en suelto: se entra directo). Bola muerta en suelto: «Se ha quedado muerta. Saque de centro.» con A para sacar, repetido dos veces. B abre pausa en suelto.
- Contraste con el futbolín de la noche contra Borja: bola muerta sin reinicio y B sin pausa/salida (1.1). O la corrección solo está en suelto o son dos implementaciones distintas.
- Final literal sin tocar A al llegar a 0-3: «Perdéis 0-4. A pagar la ronda.» y «Has perdido. 0-4». Si sigues pulsando A durante el juego, la pantalla final se salta y aterrizas en la entrada del siguiente partido (ver 1.8).

---

## 2. Posibles bugs / no verificados del todo

1. **Callejón tras los bares:** pulsando arriba repetidamente desde la acera/carretera, Félix y Juan aparecieron en una fila trasera por encima de Teu Lloc/Bar Santi/Chino Carpa, con la bajada bloqueada por los edificios en varios puntos; se salió rodeando hacia Chino Carpa. Hipótesis: se atraviesan edificios o existe una fila trasera no prevista. No reproducido con pasos limpios.
2. **Especial de Alex cambiante entre visitas:** «La del pulpo» en una visita y «Levante>Valencia» / «El Levante es mejor que el Valencia» en otras. Si no es rotación intencionada, es inconsistencia de ficha. En ningún combate de ningún protagonista apareció un especial con nombre propio.
3. **Cis: el chat miente o el cartel miente.** A las 22:00 el chat anuncia que Cis va al Teu Lloc, pero hay cartel «CIS VUELVO A LAS 22:00» en la falla y Cis se encontró en la plaza de la falla (~23:45 y también localizable al este de la falla a las 22:20). La guía dice «Cis en la falla»: en el encuentro, la guía acertaba y el chat despistaba.
4. **Félix en Bar Santi:** no visible a las 22:20 en la primera visita y sí a las 23:05 (Gregor sí estaba desde las 22:00 junto al i20). Aparición escalonada no documentada o solape con el grupo, sin confirmar.
5. **«Nah, yo paso» vs «Ñah, yo paso»** según el rival (contra Alvarito apareció «Nah»). Posible inconsistencia tipográfica, relevante porque la guía insiste en que la Ñ importa en Pasapalabra.
6. **Inputs rápidos tragados en transiciones:** secuencias rápidas de teclas en menús/combate a veces se pierden (hay ventana de transición que traga inputs); Enter en opciones del truc a veces parece no responder hasta el siguiente instante (latencia de IA sin indicador claro).
7. **Cama del truc cerrada sin pantalla clara:** marcador 6-2 a favor y la cama se cerró reiniciando a 0-0 sin pantalla intermedia clara de «cama ganada» (posible salto al machacar A, ver 1.8).
8. **Pack del Tinder contra Alex:** primero muestra «¡Es súper eficaz!» y después «Esto no es para ti. El Pack del Tinder solo le hace efecto a Villa.» y no se consume. El resultado es correcto, la secuencia confunde. Su uso contra Villa aún no está verificado (quedó en mochila de Alex).
9. **Quiniela:** no aparece en la mochila tras comprarla (efecto pasivo/pendiente), el texto del premio queda recortado y no se ha verificado si paga +30 al final de la noche.
10. **Fallo del 10 %:** no apareció en ningún combate de las 4 pasadas. No se afirma que no exista; solo que no se observó. Igual con los especiales con nombre.

---

## 3. UX / claridad

- **Ficha de personaje sin ataques ni manías:** solo muestra el especial. No puedes decidir protagonista por sus ataques sin entrar en combate. Y como los ataques dependen del rival (sección 7), la ficha debería explicar el sistema «pique a medida» o mostrar ejemplos.
- **Barras de combate sin números:** PEREZA/PACIENCIA solo como barra; en cambio EQUIPO en combate sí muestra Paciencia numérica (Félix 22, Juan 42, Alvarito 100). Incoherencia menor: mostrar números también en combate ayudaría a decidir RESPIRAR/objetos.
- **Doble función de B:** en mapa abre el móvil (no «atrás»); en diálogo no hace nada (tampoco salta diálogos); en combate vuelve de submenús pero no huye (no hay opción de huir visible); en minijuegos pausa, abre Historial (truc) o no sale (1.3). Es aprendible, pero la primera vez esperas «salir» y abres el móvil. El tutorial debería delimitarlo por pantalla.
- **Sin objetivos sin abrir el móvil:** el chat y los marcadores de borde («RA ◀», «CIS» con flecha, «IR: TEU LLOC <») ayudan mucho, pero sin abrir el móvil no sabes dónde está cada uno. Positivo: indicadores de objetivo y pistas de horarios en HORA («Javi aparece a las 23:30») son excelentes y no están en la guía.
- **Diálogos repetidos sin variación:** camarera (2 frases siempre), Erika, Fu, estanquero, Fran, Sara, Sandra, Sonia, Claudia (alterna 2 líneas). Correcto pero plano; Sam en Friend's sí da pistas de sistema muy buenas («El orden de los ataques cambia en cada combate. Fíjate en las marcas ▲ = ▼», «Cis te reta a un truc antes de pelear. Si te gana la mano, empiezas con −20 de Paciencia») que el tutorial debería recoger.
- **Cambio automático de equipo no explicado:** cuando el de pista llega a Paciencia 0 entra el siguiente amigo bajado sin preguntar (verificado). Es un acierto, pero al no explicarse el jugador puede creer que ha perdido cuando el protagonista llega a 0.
- **Interiores:** no se encontró interior libre en Bar Santi, Chino Carpa, Rioja, Tkedas ni casal probando A en puertas/ventanas (solo fachadas/terrazas; Teu Lloc sí tiene interior en el final; el casal se entra vía Borja/futbolín; Santi dialoga en la puerta y su ventana muestra «XXX»). Si no hay interiores, que las puertas no parezcan puertas; si los hay por casilla exacta, señalizarla.
- **Letra pequeña** en chat/historial; en general legible y botones táctiles grandes y cómodos. Controles táctiles siempre visibles en vertical ocupando ~1/3 de pantalla; el pie «Flechas/WASD…» solo se ve en la carga.
- **«Esperar 15 min» sin advertencia:** permite saltar directamente a las 02:00 y forzar el final con grupo parcial sin un «¿seguro? Te quedan X por bajar».
- **Borja «vende cositas»** según su diálogo, pero hablarle lleva al futbolín, no a una tienda; no verificado si vende algo más.

---

## 4. Balance / dificultad / economía

- **Cis es un muro:** truc previo perdido = −20 Paciencia inicial; su «Seña con todo el descaro» hizo **−57** a Félix en un golpe (de ~79 a 22) y dejó a Alvarito a 1 de Paciencia. Se ganó rotando EQUIPO y con «Un piti en la puerta» ▲ de Alvarito. Sin amigos bajados antes, Cis parece casi imposible para Félix.
- **Primer combate duro:** Alex vs Alvarito se perdió usando los 2 RESPIRAR, con daños ~9-12 por golpe, curación rival (12) y eficacia desconocida al principio. Si Alvarito es «el fácil», la curva inicial castiga. Cis protagonista también perdió contra Villa sin objetos.
- **Curva irregular entre rivales:** Félix vs Juan/Alvarito fue fácil («Haber bajado», «Bueno, un rato sí»); Villa cayó con 5 protagonistas distintos; Cis es de otro nivel.
- **Paciencia no se restaura entre combates** (reconfirmado en varias noches): entras al siguiente combate ya tocado; la ruta larga depende de RESPIRAR/objetos/rotación.
- **Reloj:** caminar de Chino Carpa a la falla movió 22:50 → 23:00; el combate contra Cis con truc previo llevó ~23:45 → 00:20; perder un combate cuesta +30 min. Una noche buena (Javi) bajó a 4 en 3 horas de reloj interno. Con 5 horas de noche, **bajar a los 9 parece muy justo o imposible sin bonobús, eficacias conocidas y cero minijuegos**. Verificar si es intencionado y, si no, abaratar reloj o combates.
- **Economía:** empiezas con 20; ganar combate +10; el catálogo del estanco suma **99**. Una noche típica da 30-40 de plata: probar/comprar varios objetos exige ganar casi todos los combates y/o truc/futbolín. Perder no quita plata (bien), pero cuesta reloj.
- **Combate lento:** cada mensaje exige pulsar A; con daños ~10/turno y curaciones rivales, los combates se hacen largos y de mucho machaqueo (que además causa 1.8).

---

## 5. Lo que funciona bien (no romper)

- Tutorial integrado CÓMO SE JUEGA (6 páginas: objetivo, reloj, combate, móvil, estanco, minijuegos) y foco de teclado sin clic previo.
- Chat del grupo con pistas de ubicación y personalidad; móvil muy completo (CHAT/EQUIPO/HORA/MOCHILA/ÁLBUM) y «Esperar 15 min» como herramienta de eventos.
- Indicadores de objetivo con nombre/flecha y pistas de horarios en HORA.
- Guardado de noche, grupo, plata y álbum entre recargas (cuando el checkpoint se escribe; ver 1.2) y álbum persistente entre noches (2/20 tras reabrir).
- Final con grupo coherente de principio a fin: votación con 8 bares y votos visibles, desplazamiento con indicador, entrada conjunta, Las Rondas con los bajados y LLORO si gana otro. Final en solitario correcto («Te vas a casa solo»).
- Historial en el truc, descripciones en tienda y combate, salida con confirmación en la mayoría de minijuegos, manías visibles (Félix apuesta/tira al azar, Villa truc obligado, Cis truc previo).
- Sin ralentización apreciable en sesiones largas con grupo de 4 y muchos cambios de zona/móvil/combate; entrar/salir repetidamente de minijuegos, móvil y tienda sin cuelgues ni pantallas negras permanentes.
- Humor y textos con identidad; 9 minijuegos variados.

---

## 6. Cobertura: qué se ha probado de verdad

### Personajes (ficha / noche / móvil / combate protagonista / truc / rondas / futbolín)
| Personaje | Ficha | Noche | Móvil | Combate protagonista | Truc | Rondas | Futbolín |
|---|---|---|---|---|---|---|---|
| Alex | ✓ | ✓ | ✓ | ✓ derrota vs Alvarito y vs Ra | ✓ | – | ✓ |
| Alvarito | ✓ | ✓ | ✓ | ✓ victorias vs Villa y Alex | compañero | ✓ | ✓ noche 0-3 atasco |
| Ra | ✓ | ✓ | ✓ | ✓ victoria vs Villa | rival | ✓ | rival |
| Villa | ✓ | ✓ | ✓ | ✓ victoria vs Alvarito | rival, truc obligado ✓ | ✓ | – |
| Juan | ✓ | ✓ | ✓ | ✓ victoria vs Villa | – | ✓ final, ganó | – |
| Cis | ✓ | ✓ | ✓ | ✓ derrota vs Villa | ✓ 1v1 previo | ✓ final | – |
| Joseja | ✓ | ✓ | ✓ | ✓ victoria vs Villa | – | – | – |
| Gregor | ✓ | ✓ | ✓ | ✓ victoria vs Villa | – | – | rival; protagonista en Bus |
| Javi | ✓ | ✓ | ✓ | ✓ victoria vs Villa, noche hasta grupo 5/10 | rival en truc de Erika | – | – |
| Félix | ✓ | ✓ | ✓ | ✓ victorias vs Juan, Alvarito, Cis | ✓ carta al azar | ✓ azar + final | – |

Ningún protagonista apareció duplicado como NPC/rival en la zona inicial. Ataques registrados por pareja (ejemplos en sección 7).

### Zonas y noche
- 4 zonas recorridas: Chalet (terraza/piscina), Los bares (Teu Lloc a Tkedas), La falla (estanco, Friend's/Sam al este, plaza, arena), El Cedro (Club de la Birra, parque, vía bonobús). Cambios de zona por bordes, colisiones básicas, marcadores de objetivo.
- Noche completa con Félix hasta LLORO (grupo 4/10, plata 35); final 02:00 en solitario; votación y entrada al bar; Las Rondas finales completas hasta ver ganador.
- Eventos: Cis/Félix/Gregor desde las 22:00 con carteles «VUELVO A LAS 22:00»; truc previo de Cis; truc de Erika con pareja (una cama); futbolín de Borja (atasco); Joseja desapareciendo 2 veces; Javi solo como rival en truc.
- Estanco: precios según guía; comprados y usados tabaco (solo compra/descripción), sobre/álbum, rasca, quiniela (sin premio verificado), Pack del Tinder (contra Alex, no contra Villa), bonobús a El Cedro, vaper, pipas, chicles; mechero comprado sin uso. Comprar sin plata suficiente rechazado con precio en rojo. Plata llegó a 0 sin romperse.
- Estrés: machaqueo de A/B y direcciones en diálogos/combate/menús, entrar/salir repetidamente de zonas/móvil/tienda/minijuegos, recargas en mapa/diálogo/combate/minijuego, sesiones largas sin degradación apreciable.

### Minijuegos (6 pasadas; completados 4 de 9)
| Minijuego | Estado | Récord | Pantalla final literal |
|---|---|---|---|
| Truc | Jugado varias veces; 1v1 de Cis completo, truc de Erika hasta cerrar una cama, suelto con posible softlock en envit falta. No cerrado a 2 camas. | 0 ganadas | — |
| Futbolín | **Completado suelto, perdido 0-4**; noche hasta atasco 0-3 con softlock. | 0 ganadas | «Perdéis 0-4. A pagar la ronda.» |
| Las Rondas | **Completada suelta con 3 jugadores, ganada**; final de la noche completa hasta ganador. La de la frente no vista. | 1 ganadas | «¡Gana ALEX!» |
| Paellas | 1/6 ingredientes (arroz de Erika); bloqueado en cañas del conejo. Sin cocinar. | Sin récord | — |
| Bus fallero | 3 garrafas llenadas; sin subir al bus. | Sin récord | — |
| Aparcar el i20 | 3 niveles vistos, 0 aparcados, fin por tiempo. | Sin récord | — |
| Media maratón | **Completada hasta meta.** Km 15 mantener A no verificado. | 2:18:48 | «¡META! 2:18:48» |
| Pasapalabra | **Completado por tiempo jugando de verdad**: tildes ignoradas, una letra de perdón en 6+, Ñ obligatoria, Enter vacío = pasapalabra. | 5 aciertos | 5 aciertos, 3 fallos |
| Gran Premi de Catan | Calentamiento y carrera parcial; pantalla negra al entrar; B no sale en vertical. No está en la guía. | Sin récord | — |

Récords de maratón y Pasapalabra persisten tras recargar; «0 ganadas» también se registra tras jugar/salir sin ganar en truc, futbolín y rondas.

---

## 7. Discrepancias guía ↔ juego (decidir cuál manda y actualizar el otro)

1. **Ataques:** la guía promete 3 ataques fijos por personaje con daños (p. ej. Alex: Levante>Valencia 24, Hago las cuentas 18/confunde, Viaje de curro/esquiva). En el juego el menú dice «Pique a medida contra este rival» y los ataques dependen del rival: Alex contra Alvarito usa «Lista de PAGOS» ▼, «El Valencia desciende» ▲, «Esconder el Monster» =; contra Villa, cualquier protagonista tiene «¿Ya pasa de ti?» entre sus ataques. Ejemplos registrados: Félix→Juan «Haber bajado», «Tu derecha al alza», «Ñah, yo paso»; Félix→Alvarito «Puta Sevilla», «Bueno, un rato sí», «Nah, yo paso»; Félix→Cis «Ñah, yo paso», «Pizza Connection», «Apúntate a la 5K»; Alvarito→Villa «Un piti en la puerta», «Bajar la basura», «Poner los hielos»; Alvarito→Alex «Sí, sí, ahora bajo» ▲, «La pantalla del BMW» ▼, «El mechero que te dejé» =; Villa→Alvarito «Rima improvisada», «Te paso mi Tinder», «Tu abuela me quiere»; Ra→Villa «Un reel de la boda», «El vídeo de la mudanza», «La caña que me debes»; Juan→Alvarito «Pasar enlace al grupo» ▼, «Monster del Mercadona», «El del futbolín». La chuleta de eficacias de la guía queda inservible tal cual.
2. **Especiales:** la guía lista especial por personaje; la ficha del juego solo muestra el especial (y el de Alex cambia entre visitas); en combate no apareció ningún especial con nombre, solo gestos sin etiqueta («se peina la barba», «saca músculo», «se marca un ripio»).
3. **9 minijuegos, no 8:** Gran Premi de Catan no aparece en la guía.
4. **Contador de grupo:** HUD «GRUPO 1/10» contándote a ti al empezar, pero el final en solitario dice «0 de 9 bajados». La guía dice «Grupo X/10» sin aclarar si cuentas tú. Unificar criterio y texto.
5. **Cis a las 22:00:** guía y cartel dicen la falla; el chat del juego lo manda al Teu Lloc (ver 2.3).
6. **Sam y Friend's:** la guía pone a Sam en la fila de El Cedro pero «en la puerta del Friend's», que sitúa en la falla. En el juego Friend's está al este de la zona de la falla y Sam está ahí dando pistas. Corregir la guía.
7. **Móvil con pestaña HORA** y «Esperar 15 min», indicadores de objetivo y pistas de horarios: existen en el juego, la guía no los menciona. Añadirlos a la guía/tutorial.
8. **Inicio de la noche** en Parque de Marxalenes (Los bares) para todos; la guía no dice dónde empiezas.
9. **Tutorial CÓMO SE JUEGA** en el menú principal; la guía no lo menciona (bienvenido sea).
10. **Javi en el truc de Erika** antes de su aparición oficial (ver 1.13).
11. **Cambio automático de equipo** al caer el de pista: existe en el juego, la guía no lo describe.
12. **Pack del Tinder / «El amor de esta noche»:** la guía dice que ese ataque pasa a súper eficaz contra Villa, pero ese ataque no figura en la ficha de Villa de la guía ni se ha visto en el juego; «súper eficaz» tampoco se define frente a «muy eficaz ×2».

---

## 8. Inconsistencias y huecos internos de la guía (sin jugar: solo el PDF)

Auditoría completa con checklist de 256 puntos verificables en archivo aparte (`checklist_guia.md`). Lo más importante:

### Contradicciones claras
1. §1 remite a la «sección 4» para los minijuegos; son la sección 3 y no hay sección 4.
2. Sam en la fila de El Cedro pero «en la puerta del Friend's», que la guía sitúa en la falla (el juego lo resuelve en la falla).
3. Pack del Tinder potencia «El amor de esta noche», ataque inexistente en la ficha de Villa y en la chuleta; «súper eficaz» sin definir.
4. Javi «no está en el mapa» pero «aquí aparece» en la falla y se le puede hablar antes de tiempo para que deje en «visto», sin decir por qué canal.
5. Las Rondas del final con solo 1 amigo bajado serían 2 jugadores, por debajo del mínimo de 3 del modo suelto; caso no cubierto.
6. Paellas: aceite, tomate y agua se cocinan pero nadie te los da; Claudia quiere tofu pero se cocina «pollo y conejo»; la lista de Erika «queda apuntado en el móvil», pero el móvil descrito no tiene sección de notas.
7. Pasapalabra: «23 letras (sin K, X ni Y)» no cuadra; quitar K, X, Y del alfabeto español deja 24. Falta excluir una cuarta (¿la W?).
8. Media maratón: si eres Ra, el compañero es Alex, pero los textos del km 15 siguen hablando de que a Ra le da la pájara.
9. El estanquero «siempre intenta colocarte un décimo», pero no hay décimo en la tabla de productos.

### Ambigüedades clave para el jugador
- Doble función de B (atrás/móvil/PASAPALABRA) sin delimitar por pantalla.
- El reloj «avanza» sin cantidades por combate/minijuego (solo bonobús: 5 min).
- Sin máximos de Paciencia/Pereza ni magnitud/duración de efectos y curas; probabilidades de «puede fallar»/«a todo o nada»/«se cala» sin dar.
- No se describe cómo se elige personaje/compañero/rivales en MINIJUEGOS ni la métrica de récord de la mayoría de minijuegos.
- Truc: valores de envit/torno/falta y de rechazo sin dar; parda sin resolución; señas sin distinguir sietes fuertes/débiles; umbral de Cis para trucar vago.
- Objetos: objetivo y consumo ambiguos (tabaco/Monster ¿sobre tu equipo o sobre el rival?; porcentajes ¿sobre máximo o sobre lo perdido?; mechero ¿se consume y cómo se activa?; quiniela ¿quién decide el resultado y cuándo se cobra?).
- Álbum: repetidos sin uso descrito y recompensa vaga («alguien más escondido»).

---

## 9. No probado todavía (explícito, no dar por bueno)

- **Minijuegos sin completar:** truc a 2 camas (quatre/joc fora, trampa +3 piedras, glifo «&1» del marcador no reaparecido), la de la frente en Las Rondas, paellas completa (5 ingredientes, cocinar, socarrat), bus fallero interior/paradas/puntos, i20 aparcar bien/rozar/3 roces, Gran Premi carrera completa y clasificación, km 15 de la maratón (mantener/soltar A), rosco perfecto de Pasapalabra. Manías en truc/rondas/futbolín verificadas en Félix, Villa, Cis, Alex/Alvarito/Ra en parte; faltan varias.
- **Tabaco** dado a Alvarito antes del combate (−25 % Pereza) y tabaco en combate; **Monster de sardina** con Gregor/Alvarito y con otro; **bonobús** a Chalet y a Los bares; **premio de la quiniela** al final de la noche.
- **Joseja** 3ª/4ª aproximación y si se queda; **Javi NPC** (hablarle antes de tiempo, aparición 23:30 en mapa, aparición al bajar a 5).
- **Finales:** PLATA (ganar Las Rondas finales), final con solo 1 amigo bajado, votación ganada por un bar distinto al votado, bajar a los 9.
- **Irene** no localizada; diálogos completos de algunos secundarios de paellas; interiores libres (no encontrados, no descartada casilla exacta).
- **Especiales con nombre y fallo del 10 %:** no aparecieron en ningún combate.
- **Estrés pendiente:** recargar en tienda, mochila con muchos repetidos, grupo de 9 seguidores, rotar/redimensionar ventana, **sonido**.
- **Álbum completo** y personaje oculto.

---

## 10. Orden sugerido de corrección

1. Guardado tras combate ganado (1.2), salida/pausa con B en todos los minijuegos + bola muerta del futbolín de la noche + cancelar en Borja/Erika (1.1, 1.3), softlock del envit falta en el truc (1.21) y Pack del Tinder contra Villa (1.20).
2. Textos que quepan en vertical (1.4) y chat que abra en no leídos (1.5).
3. Indicador de objetivo de la A (1.6), reaparición comunicada de Joseja (1.7), ventana anti-machaqueo en resumen/menús (1.8).
4. Colisiones del chalet (1.9), seguidores que no bloquean (1.10), puerta del bar final (1.11), textos «Ya está en pista» (1.12) y marcadores «...» (1.14).
5. Decidir diseño de ataques/especiales y alinear ficha, tutorial y guía (sección 7); ficha con ataques/manías o explicación del sistema.
6. Balance: Cis, primer combate, Paciencia entre combates, reloj y bajar a los 9, economía del estanco (sección 4).
7. Actualizar la guía con lo que el juego ya hace bien (HORA, indicadores, tutorial, Gran Premi) y corregir sus contradicciones (sección 8).

*Informe generado tras el playtest del 23-12-2026 (6 pasadas, ~2 h 45 min de juego, más auditoría de la guía). Sustituye al provisional entregado durante la sesión. Lo no probado está listado en la sección 9 con su motivo; nada de eso debe darse por bueno sin probarlo.*
