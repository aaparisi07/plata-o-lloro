# QA_MUSE_ACUMULADO — PLATA O LLORO

Informes de QA acumulados de Muse (Ale). Cada informe nuevo se añade al final, bajo su propio título, y se suma una línea a este índice.

## Índice

- **TRAMO 3 — 25/12**: pico de dificultad brutal tras la 5ª medalla en la Albufera (jefe Tirantàs Nv37 contra equipo Nv26–29, tres derrotas y la mitad del dinero en cada una); además, la llave del gimnasio 6 no se consiguió pescando y no se alcanzó la 6ª medalla.
- **TRAMO 4 — 25/12**: puzle contrarreloj de la mascletà del gimnasio 8 no superado en esta sesión (las franjas rojas explotan antes de cruzarlas con pulsaciones discretas), con 7 medallas y sin llegar a la medalla 8, la Liga ni los créditos.
- **TRAMO 5 — 25/12**: el post-juego no se explica y la primera revancha (Alvarito Nv55-60 contra equipo Nv41-50) es un muro que cuesta la mitad del dinero; solo se capturó 1 de 4 legendarios y el combate secreto quedó sin desbloquear.

---

# TRAMO 3 — 25/12


> Partida probada: https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=3, cargada con 4 medallas sin continuar ninguna anterior. Sesión real: 10:20–12:10 CET del 25-12-2026, dentro del límite de 2 horas.
>
> **Limitación de la prueba:** el navegador disponible mostró el juego en panorámico 1920×959, no en vertical tipo móvil 400×850; por tanto no se han podido validar de verdad la cruceta/botones táctiles ni el encaje vertical. Los problemas de etiquetas, tejados y textos cortados se vieron en pantalla y se documentan como del juego. Los diálogos coloquiales no son un fallo.
>
> **Resultado:** se ganó la **5ª medalla** (Joseja, Torrent) tras perder una vez contra él, se superó la Albufera al tercer intento de la continuación y se llegó al Saler y al gimnasio 6 de Gregor. **No se ganó la 6ª medalla**: la llave de la caseta, que se pesca en los puestos con brillo, no se consiguió en el tiempo restante. Viajes de avión y barco, mochila, talaiot y «La noche entera» en Ibiza quedaron sin probar.

## 0. Resumen: los 5 problemas más graves, por orden

1. **Pico de dificultad brutal tras la 5ª medalla (Albufera).** Con el equipo a Nv26–29 recién salido del gimnasio 5, la Ruta 7 encadena entrenadores/reclutas Nv30–32 y un jefe Tirantàs **Nv37**. Resultado: tres derrotas completas en total, dinero 6105 → 3417 → 2078 → 1039 → 519 (se pierde la mitad en cada derrota). La victoria llegó al tercer intento de la continuación, sin objetos en combate, a base de tipos y de llegar a PS completos, dejando al jefe a un golpe en las dos derrotas anteriores porque actúa antes que el último bicho. Sin centro intermedio accesible ni aviso de nivel recomendado, el tramo se siente como un muro.
2. **La progresión del gimnasio 5 no se entiende sin tropezar con ella.** Los NPC de la torre dicen «Joseja está arriba. Sube despacito» y «Arriba, con la cuna. No hagas ruido», la escalera de caracol parece el camino, pero no produce transición ni responde a Enter/Z/clic; la solución real era salir y revisar tres carritos (puerta de la torre, parque y Kebab de Sam). Estuve más de 10 minutos atascado en la escalera y otros 10 buscando/entrado en la torre.
3. **La llave del gimnasio 6 no se consigue pescando en la práctica.** El guía explica que la llave está pescando en los puestos con brillo, pero en 5+ intentos en dos puestos el pez «se escapaba» siempre antes de poder reaccionar, también pulsando Z repetidamente tras lanzar, y sin ninguna señal clara de «¡ahora!». Además el texto de pesca se sale del cuadro («Lanzas la caña. Espera a que pique…» cortado por el borde), así que la instrucción completa no se lee. Esto bloqueó la 6ª medalla.
4. **Colisiones: se puede caminar sobre tejados y el personaje desaparece tras edificios, etiquetas y NPC.** Se caminó sobre el tejado de la Torre de Joseja, del kebab, del centro y de casas de Torrent/Mislata, y sobre un pilar interior y un banco. La etiqueta flotante «LA TORRE DE JOSEJA» tapaba la puerta; «EL SALER» tapaba la salida y al personaje; «GIMNASIO DE GREGOR» aparece dos veces solapado sobre la puerta y la mesa con el rótulo bloquea la casilla de entrada. Esto convierte puertas y salidas en un problema de alineación a ciegas.
5. **Gráficos/iconos rotos y textos cortados en muchas pantallas.** Cuadrados negros con diagonal verde en título/continuar, menús y mochila (icono de la Horchata); textos recortados por el marco en tienda, mochila («×13» tapado), aprender ataque («No aprender» y precisión cortados), diálogo de guardado («empiezas aq…»), pantalla de continuar cortada por ambos lados y nombre «Ratpenat Rei» solapado con el nivel («Ratpenat ReNv28»). En combate, al sacar un bicho su sprite a veces no aparece en la plataforma durante la entrada, y en la pantalla de aprender «Planear» para Ratpenat se mostraba el sprite de Llaunàs. Aparte, Fredy descompensado nada más empezar: Xufeta **Nv35** contra equipo Nv22–26, OHKO a Anguilot Nv26 (83→0); y su revancha en el Saler con Xufeta Nv38.

## 1. Bugs confirmados

- **[Alta] Colisiones de tejados/edificios — Mislata, Torrent y Ruta 7.** Pasos: acercarse a un edificio desde hierba o por detrás y seguir caminando. Esperado: el edificio bloquea. Real: el personaje camina sobre el tejado (Torre de Joseja, kebab, centro de Torrent, casas) o queda visualmente encima/oculto tras la fachada; también se subió a un pilar interior de la torre y a un banco del parque. Dificulta saber en qué casilla estás y encontrar puertas.
- **[Media] Texto de pesca cortado por el marco — gimnasio de Gregor.** Pasos: pescar en un puesto con brillo. Esperado: leer la instrucción completa de cómo conseguir la llave. Real: la instrucción se sale del cuadro de diálogo por la izquierda/derecha según el puesto («Lanzas la caña. Espera a que pique…» cortado) y no se lee entera.
- **[Media] Etiqueta de objetivo que tapa la puerta/salida — Torre de Joseja, Centro de Torrent y Saler.** Pasos: seguir la flecha hasta la torre. Esperado: ver la puerta y la alfombra. Real: la etiqueta «LA TORRE DE JOSEJA» cubre la puerta y a veces aparece duplicada/solapada; el rótulo del edificio se ve cortado («RRE DE JOSEJA»). Igual con «EL SALER» sobre la salida del centro y sobre el personaje, etiquetas «TORRENT» duplicadas junto a la nave y «GIMNASIO DE GREGOR» duplicado sobre la puerta con la mesa bloqueando la casilla de entrada.
- **[Media] Iconos rotos (cuadrados negros con diagonal verde) — título, continuar, menús, mochila.** Pasos: cargar el tramo, recargar la página, abrir la mochila. Esperado: iconos de bichos/objetos. Real: cuadrados negros en la pantalla de continuar (tres, junto a la partida) y en el icono de la Horchata; la cantidad «×12/×13» queda parcialmente tapada por el marco.
- **[Media] Textos cortados por el marco — tienda, mochila, aprender ataque, guardar, continuar, equipo.** Ejemplos literales: descripción de tienda partida tipo «Antim osqu its» y «Llevas…» cortado abajo; «Colom de Plaça» con la cedilla recortada; al aprender Hoja afilada, precisión y «No aprender» cortados; al guardar, «Guardado. Al continuar empiezas aq…» y fragmentos «empi»/«A»; en continuar, «4 h 58 min jugados · Centro de Torrent» y «5 h 13 min jugados · Gimnasio de Gregor» se salen del marco; «Ratpenat Rei» se dibuja encima del «Nv28» («Ratpenat ReNv28»).
- **[Media] Sprite equivocado/ausente en combate.** Pasos: ganar a Joseja y llegar a la pantalla de aprender ataque; sacar bichos en la Ruta 7. Esperado: sprite del bicho que aprende/entra. Real: «¡Ratpenat quiere aprender Planear!» mostraba el sprite de Llaunàs; al sacar a Mosquitigre/Taronger/Ratpenat/Llaunàs contra reclutas de la Albufera, la plataforma quedaba vacía durante la entrada (el nombre y los PS sí eran correctos).
- **[Baja] Retrato de diálogo que permanece sin texto — centros de curación y torre.** Pasos: curar con Cis y cerrar el diálogo. Esperado: retrato y cuadro desaparecen a la vez. Real: el retrato de Cis queda en pantalla sin cuadro y hay que pulsar Enter otra vez para recuperar el control; en Mislata el diálogo de curación apareció con retardo. Reproducido también con la enfermera del Centro del Saler.
- **[Baja] Cursor de sustitución sobre un bicho debilitado — combates.** Pasos: que te debiliten un bicho. Esperado: cursor en el primer bicho disponible. Real: el cursor empieza en Anguilot debilitado y al confirmar sale «Anguilot está debilitado. Elige otro bicho.»; hay que bajar manualmente cada vez. Relacionado: tras elegir bien, a veces la lista se reabre con el cursor reseteado.
- **[Baja] La mochila de combate no se cierra tras usar un objeto.** Pasos: usar un Buñol en Ratassa contra Joseja. Esperado: volver al combate. Real: la mochila queda abierta (Buñol ×6→×5 correcto) y hay que salir con Esc; el turno rival ya se había resuelto detrás.
- **[Baja] Pausa distinta dentro de gimnasios sin explicación.** Pasos: pulsar Esc dentro de la Torre de Joseja o del gimnasio de Gregor. Esperado: pausa normal con objetivo/equipo/mochila/guardar. Real: menú «Seguir / Reiniciar la sala / Abrir el móvil»; objetivo, equipo y guardado solo vía móvil. «Reiniciar la sala» avisa «¿Seguro? Vuelves a la entrada. Lo que ya has abierto se queda.» (se canceló con «No»).
- **[Baja] Objetivo sin actualizar tras encontrar a Joseja.** Pasos: encontrar a Joseja en el Kebab de Sam y abrir el móvil. Esperado: siguiente paso concreto (volver a la torre). Real: seguía «Ve a Torrent: Joseja y la nave del Team Visto».

## 2. Posibles bugs (vistos una vez o no reproducidos)

- **Pesca de la llave:** 5+ intentos en dos puestos sin éxito y sin ver ninguna señal clara de «¡ahora!» antes de que se escape. Si la ventana de reacción existe, no se percibe; conviene revisar si el aviso visual/sonoro se está mostrando, si hay que pulsar en un momento concreto que no se ve bien o si la llave está en un puesto concreto.
- **Captura muy variable:** Granoteta Nv29 capturada a la primera Taronja con mucha vida, frente a Panerolassa Nv26 que costó 3 Taronjas debilitado a ~30%. Puede ser suerte o ratio por especie, pero no hay ninguna pista en el juego.
- **Cambio de bicho aparentemente gratuito:** una vez, al cambiar en combate, el rival no atacó ese turno; en otras (recluta de la nave, Joseja) sí atacó al bicho entrante. Puede ser velocidad/regla intencionada.
- **Objetos sin respuesta:** cofre, cuna, vigilabebés, alfombra de juegos, caballito, biberón y carrito de Marc en la torre; jaulas y cajas azules de la nave del Team Visto; objeto brillante en la hierba junto a la nave (no recogido). Pueden ser decoración, requerir casilla/orientación exacta o pertenecer a un puzle no resuelto (flechas azules/plataformas naranjas de la nave no se completaron).
- **Puertas sin diálogo:** algunas responden «Está cerrado», otras (almacén junto a la nave, ciertas casas) no responden al interactuar; puede ser alineación.
- **Escalera de caracol:** no se encontró forma de usarla antes ni después de encontrar a Joseja (Joseja apareció en la planta baja al volver). Si es decoración, engaña; si se usa más tarde, no se probó.
- **Experiencia:** al principio no se apreciaron subidas tras Fredy pese a mensajes de 450 EXP; después se confirmó experiencia compartida (Anguilot +347 EXP sin ser el activo). Probablemente no es bug, sí falta de claridad.
- El sprite del bicho que entra en combate a veces tarda en aparecer en la plataforma (Mosquitigre, Ratassa, Llaunàs, Taronger); parece retardo de animación de entrada, no desaparición definitiva.

## 3. UX y claridad

- **Flecha de objetivo:** ayuda en dirección general (Mislata→Torrent, torre, «EL SALER» al sur/este, Albufera→Saler→gimnasio) y guió bien tras la escena de la Senyora de l'Albufera, pero no resuelve calle, rodeo, puerta exacta ni casilla de interacción. En Torrent la etiqueta tapa justo la puerta; en la Albufera la flecha lleva al este pero no avisa de la cadena de reclutas ni del jefe Nv37.
- **Gimnasio 5:** una vez descubierto el primer carrito, el contador «Solo está el carrito de Joseja. Hay una nota: «Vuelvo en 5 min».» / «Te quedan 2 sitios por mirar» / «Te queda 1 sitio por mirar» funciona muy bien, y preguntar a la iaia del parque y a la vecina da pistas coherentes. El problema es llegar ahí: todo empuja a la escalera.
- **Gimnasio 6:** el puzle de muelles y puentes sobre agua se entiende a medias: palancas en barriles, pescadores como entrenadores, caseta cerrada con «candado oxidado» y guía que dice que la llave se pesca en los puestos con brillo. Pero el texto de pesca cortado y la falta de señal al picar dejan el paso clave sin explicar en la práctica.
- **Nave del Team Visto:** no queda claro si hay que entrar antes o después de la torre, ni si las flechas azules/cajas son puzle obligatorio o recompensa. Derrotar a los dos reclutas no dio una señal clara de «hecho».
- **Edificios parecidos:** centro de curación, tienda/estanco y Kebab de Sam están pegados con puertas similares y mesas/postes/carritos bloqueando la casilla de entrada; entré en la tienda creyendo que era el centro y costó reconocer el kebab como lugar clave.
- **Combate:** las flechas de eficacia y la memoria del último ataque ayudan, pero avanzar diálogos con Enter acepta por defecto aprender ataques olvidando otro (Mordisco sustituyó a Picadura; Hoja afilada a Chupar) y puede repetir un ataque no deseado. La confirmación de compra empezando en «No» sí protege.
- **Mochila:** explica bien Coca de llanda («Recupera todos los PS») y Cremaet («Revive con la mitad de PS», verificado fuera de combate); el icono de la Horchata sigue roto.
- **Derrota:** perder la mitad del dinero cada vez (9570→4785→3417→2078→1039→519 en la cadena de derrotas) castiga mucho explorar el tramo nuevo; el juego no avisa del salto de nivel de la Albufera.

## 4. Equilibrio (con números)

- **Inicio:** equipo Nv22–26 (Anguilot 26, Ratassa 26, Mosquitigre 25, Taronger 24, Llauneta 23, Ratpenat 22), dinero 8190. Precios: Horchata 30 (cura 20 PS), Buñol 150 (cura 120 PS). Compré Horchata ×10 y Buñol ×5 y aún quedaban 7860: sobra dinero para básicos al principio.
- **Fredy (Mislata):** Xufeta Nv35 (OHKO a Anguilot), Colom de Plaça Nv24, Bunyolàs Nv24. Victoria con 3 debilitados y 3 a 10–13 PS; +720 de dinero (8190→8910 antes de compras).
- **Ruta a Torrent:** Jordi (Rateta Nv25) y Nelo (Garrofó Nv26) exigentes pero razonables; cayeron Anguilot y Ratassa contra Nelo. Captura: Panerolassa salvaje Nv26 debilitado a ~30% requirió 3 Taronjas; Granoteta Nv29 cayó a la primera Taronja con mucha vida (muestra pequeña).
- **Marc (torre):** Colomet Nv26, Fartonet Nv27; acorde al equipo Nv23–27.
- **Nave:** recluta Llauneta Nv27 (Mascletà dejó a Ratassa 92→2 PS) y Tirantet Nv26. Dinero tras la nave: 9570.
- **Joseja (gimnasio 5):** Fartó Nv29 (se cura con Almorzar), Ratassa Nv29, Colom de Plaça Nv30, Gatàs Nv32. Primera vez: derrota con todo el equipo debilitado pese a usar 1 Buñol en combate; dinero 9570→4785. En la revancha, con Llauneta evolucionada a Llaunàs Nv26, victoria por los pelos: Llaunàs terminó a 2/73 PS; dinero 4785→6105 y 5ª medalla. Líder duro pero ganable con objetos y tipos; el salto respecto a Marc es grande.
- **Ruta 7 / Albufera (tras la 5ª medalla):** Batiste Granota Nv30; reclutas Tirantàs Nv31, Barraqueta Nv30, Garrofó Nv30, Llaunàs Nv32; jefe de escena Tirantàs **Nv37** contra equipo Nv26–29. Tres derrotas completas dejando al jefe a un golpe; victoria al tercer intento de la continuación: Anguilot cayó tras bajar a Tirantàs a ~55% con Gota fría, Ratpenat Nv27 metió dos Ventolera (muy eficaz) hasta ~15% antes de caer y Llaunàs remató con Mascletà quedándose a 25 PS, sin usar Coca ni Cremaet en el combate. Recompensa +1200 (519→1719). Aquí el equilibrio se rompe: +5 a +11 niveles sobre el equipo sin zona de entrenamiento/curación intermedia clara.
- **Fredy revancha (Saler):** Xufeta Nv38, Colom de Plaça Nv33, Gatàs Nv33, obligatoria al entrar y sin centro previo en la ruta. Ganada con Anguilot, Mosquitigre, Ratassa y Llaunàs debilitados o muy tocados (Llaunàs a 12 PS). Dinero tras Fredy y el centro: 2619.
- **Gimnasio 6:** primer pescador Sardineta Nv30 + Musclet Nv30, razonable para equipo Nv28–30, aunque Gota fría de Anguilot no tuvo efecto sobre Sardineta y Taronger y Llaunàs cayeron. Tras ganarlo, Ratpenat evolucionó a Ratpenat Rei Nv28. Llave no conseguida pescando.
- **Dinero:** 8190 inicial → 9570 tras la nave → 4785 tras perder con Joseja → 6105 tras la 5ª medalla → 519 tras la cadena de derrotas de la Albufera → 1719 tras el jefe → 2619 tras Fredy → **2979** al final.
- **Curaciones en centro:** 9 en total (Mislata tras Fredy; Torrent antes de la torre; Torrent tras la nave; tres despertares tras perder contra Joseja, contra el recluta Llaunàs Nv32 y contra Tirantàs Nv37; dos despertares más en Torrent en la continuación; una curación en el Saler). Objetos usados en todo el tramo: Buñol ×4, Horchata ×5, Cremaet ×2 fuera de combate (revive a mitad de PS, correcto), Taronja ×4. Coca de llanda ×1 sin usar.

## 5. Lo que funciona bien

- La partida `?tramo=3` carga con 4 medallas, equipo completo y objetivo claro en pausa/móvil; la pantalla de tipos es útil.
- Combate por turnos sólido: eficacias con flechas, estados (sueño, parálisis), clima (chaparrón/lluvia), habilidades (Ritmo de Llauneta) y ataques con personalidad (Mascletà, Almorzar, Ventolera, Panzazo, Pedrada).
- Captura con Taronjas funciona y el envío al Trastero también; las evoluciones Llauneta→Llaunàs y Ratpenat→Ratpenat Rei se registraron y ayudaron.
- Guardado/recarga fiables en varias pruebas (Mislata, torre, Centro de Torrent y dentro del gimnasio de Gregor): medallas, lugar, nº de bichos (11→12→13→15) y tiempo se conservaron.
- Tienda con cantidades y confirmación en «No»; curación gratuita; experiencia compartida que mantiene al equipo parejo; Cremaet revive a mitad de PS como dice su descripción.
- Búsqueda de carritos, una vez activada: contador de sitios y pistas de NPC muy en el tono del juego. Diálogos coloquiales constantes, como se pidió, no son fallo.
- Mapa del móvil con pueblos y estrella de objetivo (Burjassot, Benicalap/Marxalenes, Riba-roja, Paterna, Mislata, Torrent, Albufera); flecha de objetivo guiando bien en dirección general, incluida Albufera→Saler→gimnasio.

## 6. Cobertura

Probado de verdad: carga del tramo 3; pausa/objetivo/equipo/mochila/mensajes/mapa/tipos; Mislata y Fredy; tienda (compras) y curación; guardado+recarga en Mislata, en la torre, en el Centro de Torrent y dentro del gimnasio de Gregor; ruta a Torrent (Jordi, Nelo); captura de Panerolassa Nv26 y Granoteta Nv29 y huida de Panerolassa Nv28; Torrent, centro, torre, Marc, nota «Vuelvo en 5 min», Lucía; nave del Team Visto y sus dos reclutas; uso de Buñol/Horchata fuera y dentro de combate y de Cremaet fuera de combate; aprendizaje de Mordisco y Hoja afilada; búsqueda de Joseja en tres carritos y Kebab de Sam; combate completo contra Joseja dos veces (derrota y victoria, 5ª medalla); evolución a Llaunàs; Ruta 7/Albufera (Batiste, reclutas Nv30–32, escena de la Senyora de l'Albufera y jefe Tirantàs Nv37, tres derrotas y victoria); llegada al Saler, revancha con Fredy, Centro del Saler, entrada al gimnasio 6, su puzle de muelles/palancas/caseta, guía del gimnasio, primer pescador, pesca en dos puestos y evolución a Ratpenat Rei.

NO probado / no alcanzado: conseguir la llave y completar el puzle del gimnasio 6, Gregor y la 6ª medalla; viaje en avión y minijuego de la mochila; viaje en barco, puzle de las piedras del talaiot y «La noche entera» en Ibiza; planta superior de la torre (si existe como mapa); resolución completa del puzle de flechas/cajas de la nave; objeto brillante junto a la nave; uso de la Coca en combate; controles táctiles en vertical real 400×850 (el navegador fue panorámico).

## Estado final exacto

- **Medallas:** 5.
- **Equipo:** Anguilot Nv28 0/89 PS (debilitado); Ratassa Nv29 98/98; Mosquitigre Nv30 88/88; Taronger Nv29 0/88 (debilitado); Llaunàs Nv29 45/80; Ratpenat Rei Nv28 81/81.
- **Dinero:** 2979.
- **Tiempo de partida:** 5 h 13 min.
- **Total de bichos:** 15.
- **Partida guardada en:** Gimnasio de Gregor (El Saler), verificado recargando: «Vicent · 5 medallas · 15 bichos · 5 h 13 min jugados · Gimnasio de Gregor».
- **Objetivo siguiente:** «Gana a Gregor en su gimnasio» (pendiente: pescar la llave de la caseta).

---

# TRAMO 4 — 25/12

> Partida probada: https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=4, cargada con 6 medallas de vuelta de los viajes, sin continuar ninguna anterior y sustituyendo el guardado. Sesión real: 12:54–14:38 CET del 25-12-2026, dentro del límite de 2 horas.
>
> **Limitación de la prueba:** no se pudo mantener la ventana vertical tipo móvil de unos 400×850: la ventana empezó panorámica 1920×959, cambió sola a vertical 500×845 durante un combate y volvió a panorámica sin forma de forzar el tamaño. En panorámico los botones táctiles inferiores se ven parcialmente recortados y no hay cruceta usable. Es una limitación de la prueba, no un fallo confirmado del juego. Los diálogos coloquiales no son un fallo.
>
> **Resultado:** se ganó la **7ª medalla** (Villa, Benimaclet). **No se llegó a campeón ni a créditos**: la sesión se quedó bloqueada en el puzle contrarreloj del gimnasio 8 (Alvarito, Marxalenes), con 7 medallas. La franja en la que está el personaje se pone roja y explota antes de poder cruzarla con las pulsaciones discretas disponibles en este navegador; no se puede afirmar que un jugador humano, manteniendo la dirección en un móvil real, tenga el mismo problema. Aun así, para esta prueba fue un bloqueo de progreso prolongado y repetido.

## 0. Resumen: los 5 problemas más graves, por orden

1. **Puzle contrarreloj del gimnasio 8 no superado en esta sesión.** Banner: «¡MASCLETÀ! Llega a la mesa de Alvarito antes de la traca», contador de 60. El petardero explica: «La mascletà va por franjas: la que se pone roja, en un segundo explota…» y «Corre por las que no echan humo». En la práctica, al entrar en la primera franja y observar un instante, el suelo bajo el personaje ya estaba rojo con el contador en 58 y explotó antes de poder salir: «¡PUM!» / «Vuelves al principio». Con WASD, flechas, Shift+WASD, Shift+flechas, programas de pulsaciones y la ruta completa en un solo lote sin parar a observar, el personaje fue alcanzado una y otra vez, normalmente en la segunda franja, durante el tramo este, o al oeste al sur de la fila central. Mejor intento: primera franja superada, al oeste al sur de la fila central con el contador en 43 y la franja roja ya explotada detrás; la pausa para leer la pantalla bastó para que la siguiente franja explotara. Una pulsación Shift+flecha avanza ~1 casilla y Shift+letra ~1,5-2 con desplazamiento irregular; mantener ratón, arrastrar, clic y doble clic no mueven al personaje de forma continua en panorámico. No llegué a la mesa de Alvarito, ni al combate, ni a la medalla 8, ni a la Liga.
2. **Puzle rítmico del gimnasio 7 muy opaco.** El portero dice que hay 4 puertas y que hay que pulsar A 4 veces seguidas con el bombo, ni antes ni después, pero no se explica el tempo, la ventana de acierto ni si cambia por puerta. Las puertas 1-3 se abrieron con pulsaciones de unos 590 ms; la 4 falló repetidamente a ese tempo y se abrió a unos 520 ms. Puede ser diseño intencionado, pero el juego no lo comunica. El contador de aciertos aparece arriba, lejos del personaje.
3. **Derrota total con castigo y desplazamiento confusos.** Al caer todo el equipo en la Ruta 8 o en el gimnasio 8 de Marxalenes, el juego cura en el CIS de El Saler y quita la mitad del dinero. No siempre quedó claro dónde se había despertado, y volver obliga a rehacer una Ruta 8 con entrenadores que vuelven a desgastar al equipo. Hubo varias caídas totales y el dinero bajó de 24.410 a unos pocos miles en la rama anterior a la recarga.
4. **Entrenadores del gimnasio 8 muy duros para el equipo de entrada.** La fallera tiene Fumarola Nv39 fuego/fantasma: los movimientos normales no le afectan, el fuego es poco eficaz y quema; en un intento sin objetos en combate derrotó a todo el equipo. Vicent tiene Bunyolàs Nv38 y Bengalàs Nv38 y dejó al equipo con Cremàdrac y Granota debilitados y Penyal a 18 PS. Antes de Alvarito tuve que gastar 2 Paellas y 1 Bunyol solo para dejar el equipo entero.
5. **Etiquetas, carteles y marcos tapan información clave.** La etiqueta de objetivo tapó al personaje en la entrada del Club de Villa, en la salida sur de Benimaclet y en Marxalenes. Los carteles «BENIMACLET» y «ALBORAYA» se solapaban. En la mochila, el marco recortaba la primera y última filas visibles. En la pantalla de olvidar movimiento, «EL QUE OLVIDA» y el tipo PETARDO quedaban recortados o solapados. En el gimnasio 8, el banner y el contador tapan parte de las filas superiores. En Continuar, el tiempo «8 h 2 min» se veía recortado por la izquierda.

## 1. Bugs confirmados

- **[Media] Texto duplicado en combate.** Dónde: gimnasio 7, Club de Villa, entrenador DJ Nando. Pasos: entrar en combate contra él. Esperado: «¡DJ Nando…». Real: se leyó «¡DJ DJ Nando». Su bicho fue Altaveuet Nv34.
- **[Media] Contador de dinero de la tienda actualizado con retraso.** Dónde: tienda «Estanco de El Saler». Pasos: comprar 10 Bunyols por 1.500 con 6.102. Esperado: ver 4.602 al terminar. Real: la pantalla siguió mostrando 6.102 y bajó a 4.602 después; tras comprar 5 Cocas por 1.500 siguió mostrando 4.602 en esa captura. La compra sí se aplicó.
- **[Media] Cantidad de Paella en mochila no se actualiza al momento.** Dónde: mochila dentro del gimnasio 8. Pasos: usar Paella ×2 en Cremàdrac debilitado; mensaje «¡Cremàdrac ha revivido con los PS al máximo!», pero la lista seguía mostrando Paella ×2. Usar la segunda en Granota; mensaje «¡Granota ha revivido con los PS al máximo!» y la lista pasó a Paella ×1. Esperado: ×1 tras el primer uso y ×0 o desaparición tras el segundo. Real: el contador va un uso por detrás en pantalla; no sé si es solo visual o si queda una Paella real.
- **[Media] Guardado restaura un estado anterior al último momento jugado si no se guardó a mano.** Dónde: gimnasio 8. La pestaña se cerró sola una vez; al reabrir y Continuar, la partida mostró 7 medallas, 11 bichos, 7h26, «Gimnasio de Alvarito», anterior a varios combates de la Ruta 8 y a una caída ante la fallera. No se perdió la medalla 7 ni el progreso principal, pero sí el avance no guardado. No está claro si el cierre fue del juego, del navegador o de la herramienta.
- **[Media] Botones táctiles recortados en panorámico.** Dónde: ventana 1920×959. Los botones táctiles inferiores se ven parcialmente recortados en el borde del marco y no hay cruceta usable visible; clic, doble clic, mantener pulsado y arrastrar en el lienzo no mueven al personaje. En vertical real no verificado.
- **[Baja] Puerta del gimnasio 8 visualmente semicerrada.** Dónde: Marxalenes, entrada al gimnasio de Alvarito. La puerta se ve como persiana semicerrada y el personaje queda tapado por carteles/etiqueta; costó varios intentos norte/oeste/este hasta alinear y entrar. No bloqueó del todo.
- **[Baja] Personaje sobre tejado en Benimaclet.** Al salir del Club de Villa, el personaje se vio parcialmente detrás/sobre el tejado de una casa amarilla, con aspecto de caminar por el tejado. No impidió moverse.
- **[Baja] Tiempo recortado en Continuar.** «8 h 2 min» se veía parcialmente recortado por la izquierda en la pantalla de continuar.

## 2. Posibles bugs (vistos una vez o no reproducidos)

- **Sprites propios invisibles o casi transparentes en combate** durante un turno: se vio con Cremadrac, Panerolassa, Granota, Pilotàs y Penyal en distintos momentos. En al menos un caso el bicho apareció después; puede ser animación de entrada o transparencia temporal. No reproducido de forma controlada.
- **La cuarta puerta rítmica exige otro tempo** (590 ms en puertas 1-3, 520 ms en la 4). Puede ser diseño, pero no se explica; si es diseño, falta comunicación.
- **Huida fallida repetida** contra Colom Nv33 salvaje con Granota paralizado y con pocos PS. No se confirmó si fue parálisis, velocidad o azar.
- **«Fartons ×6»** pareció verse en la mochila al principio, pero en revisiones posteriores la lista pasaba de Horchata a Bunyol sin Fartons. Puede ser mala lectura inicial; no lo afirmo como bug.
- **Bichodex:** «Vistos 74 · Capturados 11 · de 110». En otra pantalla se anotó 11/75; puede ser mala lectura del carnet. No confirmado.
- **Nit del Foc a 0 PP sigue propuesto por el cursor** de combate porque recuerda la última opción; avanzar Enter sin mirar puede perder turnos. Es más UX que bug.

## 3. UX y claridad

- La flecha de objetivo ayudó en general y el objetivo textual en pausa reorienta bien: por ejemplo, «Vuelve a Marxalenes: Alvarito y la mascletà». Pero en la terminal del Puerto la flecha apuntaba a la salida dentro y hacia la terminal fuera, creando sensación de bucle; en salidas de Benimaclet/Ruta 8 también indujo a probar puertas equivocadas.
- La escalera de la Liga en la Ruta 8 se puede intentar subir antes de tener 8 medallas; el aviso de que hacen falta las 8 medallas es claro y no bloquea.
- Gimnasio 7: falta explicar tempo, ventana de acierto, diferencia entre castigos («Ni flow ni compás… Vuelve a la entrada…», «Te has quedado parado», «Tarde… Tres pasos atrás») y si las puertas abiertas se quedan abiertas al retroceder. Tras abrir una puerta hay que cerrar el diálogo con A antes de cruzar; si se intenta caminar con el diálogo abierto, no se avanza.
- Gimnasio 8: el banner y el contador de 60 son claros, y la explicación del petardero existe, pero la cámara desplaza las filas y cuesta saber en qué fila/hueco está el personaje. La sala tiene 5 filas de vallas: hueco central en la inferior y huecos alternos oeste/este subiendo, con cubos en extremos este de varias filas. El diálogo «¡PUM!» bloquea el movimiento hasta cerrarlo; las pulsaciones durante el diálogo no mueven.
- Pausa dentro de gimnasio: «Seguir», «Reiniciar la sala», «Abrir el móvil». Para equipo/mochila/guardar hay que entrar en el móvil; no es evidente la primera vez. Al guardar sí hay confirmación clara: «Partida guardada en Gimnasio de Alvarito. Al volver a jugar, empiezas aquí.»
- En centros CIS, hablar con la enfermera pregunta si curar; avanzar Enter sin mirar puede reabrir el diálogo al salir.

## 4. Equilibrio (con números)

- Equipo inicial del tramo, PS completos: Cremadrac Nv37, Panerolassa Nv35, Còdol Nv33, Granota Nv32, Pilotàs Nv31, Gatàs Nv30. Dinero inicial: 21.630; subió a 24.410 antes de la Ruta 8 dura.
- Gimnasio 7: DJ Nando Altaveuet Nv34; MC Quique Tabalet Nv34; Toni al salir con Xirimiteta y Tabalet Nv33. Villa: Dolçainot Nv34, Tabalàs Nv35, Traca Nv35, Altaveuàs Nv37. Victoria ajustada: 3 debilitados, sin objetos durante el combate de Villa, pero antes se usaron 4 Horchatas en Cremadrac dentro del gimnasio. Horchata cura +20, poco frente a PS máximos de 102-115; Bunyol +120 y Coca completa son mucho más útiles.
- Nit del Foc, movimiento principal de Cremàdrac, tiene 5 PP y se agotó en gimnasio/Ruta. Cremadrac subió a Nv38-39; Còdol evolucionó a Penyal.
- Ruta 8 tras la medalla 7: salvajes Nv33 (Altaveuet, Colom) y cadena de entrenadores Nv33-35 (Raquel, Jean, Martí, Xavi, Lucía, Pep) derrotaron varias veces a un equipo mermado sin curación intermedia clara. Cada caída total quita la mitad del dinero. En tienda de El Saler: Taronja 20, Mandarina 60, Llimona 120, Horchata 30, Fartó 70, Bunyol 150, Coca 300, Orxata 600, Agua 25, Cremaet 200, Antimosquits 35. Se compraron 10 Bunyols y 5 Cocas en la rama anterior a la recarga; tras recargar el guardado anterior, esa compra ya no estaba en la mochila.
- Gimnasio 8: fallera con Fumarola Nv39; Vicent con Bunyolàs Nv38 y Bengalàs Nv38. Tras vencerlos en la rama recargada, el equipo quedó: Cremàdrac Nv39 0/110, Panerolassa Nv36 102/102, Penyal Nv34 18/102, Granota Nv33 0/112, Pilotàs Nv32 105/105, Gatàs Nv31 109/109. Para dejarlo entero antes de Alvarito gasté 2 Paellas y 1 Bunyol.
- Liga: no alcanzada. No se probó el Alto Mando, ni el campeón, ni si puede hacerse de una tirada, ni cuántos objetos hacen falta. La Orxata gratuita de recepción de la Liga no se vio; no confundir con la Orxata de tienda a 600 ni con la Horchata pequeña +20.
- Curaciones y objetos en todo el tramo: Horchata ×4 dentro del gimnasio 7, Paella ×2 y Bunyol ×1 antes de Alvarito, más curaciones en CIS tras derrotas totales en Ruta 8/gimnasio 8. En la continuación de la mascletà no se usaron objetos. Dinero final: 13.135.

## 5. Lo que funciona bien

- La carga del tramo 4 con `?tramo=4` y la sustitución de la partida guardada fueron claras.
- El objetivo textual en pausa ayuda a reorientarse; la flecha de objetivo, con los fallos puntuales citados, guía en general.
- El gimnasio 7 tiene identidad temática fuerte: club, pista que pulsa, puertas rítmicas y diálogos de fallo con humor.
- El gimnasio 8 tiene identidad clara: vallas de mascletà, cubos, fallera, Vicent de la directiva, petardero que explica las franjas y contrarreloj con contador visible.
- Los combates de gimnasio exigen cambiar de bicho y usar tipos; la EXP compartida mantiene al equipo usable sin entrenar cada bicho por separado.
- Aprender movimientos, olvidar uno y evolucionar (Còdol a Penyal) funciona, aunque alguna pantalla se recorte.
- El guardado restauró posición, medallas, tiempo y objetivo tras recargar en Benimaclet y en el gimnasio 8; la confirmación de guardado manual es clara.
- La derrota total no bloquea: cura en CIS y permite seguir, aunque el castigo económico y el desplazamiento son duros.
- Comprar cantidades en tienda funciona con selector de cantidad y confirmación Sí/No.

## 6. Cobertura

Probado de verdad: carga del tramo 4 y sustitución de guardado; pausa, equipo, mochila, carnet, tipos de forma superficial, Bichodex y guardar; navegación Puerto → Ruta 8 → Benimaclet; intento anticipado de acceso a la Liga; gimnasio 7 completo con sus 4 puertas rítmicas, entrenadores y Villa, medalla 7; uso de Horchata, Bunyol y Paella fuera de combate; combates por turnos, cambios tras debilitamiento, quemadura/parálisis, subida de nivel, aprendizaje/olvido de movimiento, evolución y EXP compartida; recarga y continuación en Benimaclet y en gimnasio 8; Ruta 8 hacia Marxalenes con salvajes, huida fallida, entrenadores, derrotas totales, curación en CIS de El Saler y pérdida de dinero; objeto oculto Horchata junto al gimnasio de Marxalenes; tienda de El Saler con precios y compras; gimnasio 8 con fallera, Vicent, explicación del petardero y muchos intentos del puzle contrarreloj de 60 segundos, incluida la ruta completa en un solo lote de pulsaciones y medición de avance por pulsación.

No probado: superar el puzle contrarreloj del gimnasio 8; mesa y combate de Alvarito; medalla 8; camino completo a la Liga tras la medalla 8; recepción de la Liga y Orxata gratuita (nombre exacto, cantidad y efecto); Alto Mando; campeón; créditos; post-juego; captura de bichos; uso controlado de Coca, Cremaet y objetos en combate; exploración secundaria, NPC opcionales y casas; guardado tras gimnasio 8/Liga; rendimiento en ventana vertical estable 400×850.

## Estado final exacto

- **Medallas:** 7.
- **Equipo:** Cremàdrac Nv39, Panerolassa Nv36, Penyal Nv34, Granota Nv33, Pilotàs Nv32, Gatàs Nv31, curado tras 2 Paellas y 1 Bunyol; PS máximos conocidos 110, 102, 102, 112, 105 y 109 respectivamente. Antes de curar: 0/110, 102/102, 18/102, 0/112, 105/105 y 109/109.
- **Dinero:** 13.135.
- **Objetos de curación tras curar, según mochila:** Horchata ×1, Bunyol ×1, Coca de llanda ×1, Cremaet ×2, Paella ×1 en pantalla tras usar 2 (ver bug de contador), Taronja ×7.
- **Tiempo de partida:** 8 h 2 min al cargar el guardado en la continuación; el tiempo final exacto tras guardar de nuevo no se comprobó en pantalla.
- **Partida guardada en:** «Gimnasio de Alvarito», con confirmación «Partida guardada en Gimnasio de Alvarito. Al volver a jugar, empiezas aquí.»
- **Créditos:** no vistos.
- **Objetivo siguiente:** «Vuelve a Marxalenes: Alvarito y la mascletà»; en el gimnasio, «¡MASCLETÀ! Llega a la mesa de Alvarito antes de la traca». Post-juego: no alcanzado.

---

# TRAMO 5 — 25/12

> Partida probada: https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=5, partida de campeón recién acabados los créditos, sin continuar ninguna anterior y sustituyendo el guardado. Sesión real: 15:03–16:49 CET del 25-12-2026, dentro del límite de 2 horas.
>
> **Nota de sesión:** se jugó en vertical ~540×1171 hasta perder la revancha de Alvarito y llegar a la Liga; el navegador se cayó/cambió a uno en la nube en panorámico, la partida guardada no sobrevivió al cambio de perfil y hubo que recargar `?tramo=5` aceptando sustituir otra partida. En la segunda sesión se capturó a El Micalet y se siguió en panorámico sin cruceta/táctiles. Los datos de Alvarito/Liga son de la primera sesión; el estado final, de la última. El cambio de perfil es limitación de la prueba, no fallo del juego: recargando en el mismo perfil, el guardado persistió. Los diálogos coloquiales no son un fallo.
>
> **Resultado:** Sala de la fama probada, revancha de Alvarito intentada y perdida, **1 de 4 legendarios capturado** (El Micalet), revanchas **0/8** y combate secreto sin desbloquear. Los otros 3 legendarios no se localizaron.

## 0. Resumen: los 5 problemas más graves, por orden

1. **La primera revancha disponible es un muro.** Alvarito, en el gimnasio de Marxalenes, anuncia Nv55-60 con 6 bichos contra el equipo de campeón Nv41-50: perdí con todo el equipo debilitado pese a usar las 2 Paellas (revivir a tope), y la derrota quita la mitad del dinero (32717→16358, «Has perdido 16359 de plata»). La revancha de Villa también se anuncia Nv55-60; no parece haber revanchas «bajas» entre las comprobadas. Sin farmeo previo ni aviso de nivel recomendado antes de entrar al gimnasio, el post-juego arranca con un muro.
2. **Tras los créditos nadie explica el post-juego.** El objetivo en pausa es solo «Eres el campeón: revanchas, legendarios y viajes.», sin lista, contador (0/8, 0/4) ni lugares, y nada explica cómo se desbloquea el combate secreto. Las únicas pistas son mensajes del móvil (Fredy: «¿¿Habéis visto eso?? ¡Un bicho gigante saliendo del Micalet!») y la flecha naranja de objetivo, que a veces apunta a puertas/caminos sin decir por qué y a veces queda desactualizada (tras capturar a Micalet seguía apuntando a la puerta de la catedral/Ruta 8 de vuelta). Si no lees MENSAJES (punto rojo), no sabes ni lo del Micalet.
3. **Capturar legendarios cuesta más objetos de los que trae la partida.** El Micalet (Nv55) en rojo (~10% PS) se escapó de 3 Llimones y 7 Taronjas seguidas; solo cayó con la Taronja d'Or, gastada sin querer porque el orden de la mochila cambió al agotarse objetos. La partida de campeón trae solo Taronja×7, Mandarina×1, Llimona×3: insuficiente para 4 legendarios a ese ratio sin comprar antes, y nada te avisa. Con dinero de sobra comprar es fácil (Llimona 120), pero hay que saberlo antes de ir.
4. **Reaparición y guardado confusos tras perder.** Al perder contra Alvarito desperté curado, pero al salir de la «clínica» estaba en la Liga (recepción), no en Marxalenes: el punto de reaparición era `liga_recepcion`, heredado de la partida del tramo, sin que el juego lo diga. Guardar allí decía literalmente «Partida guardada en liga_recepcion. Al volver…» (ID interno), y en el campanario «Partida guardada en micalet3». Además estuve ~10 min sin encontrar la salida de la plaza de la Liga antes de resolverla: existe por el norte, pisando la casilla gris con flecha en la hierba junto al cartel RUTA_VICTORIA, confundible con decoración; sur y este están cerrados por árboles y el cartel CIUDAD_ARTES invita a buscar salida al sur, donde no la hay.
5. **Solapes y cortes constantes de UI/textos.** «Ratpenat ReialNv41» pegado en equipo y combate; nombres que desbordan tarjetas en la Sala de la fama (Panerolassa, Ratpenat Reial); pestañas de mochila en combate solapadas («CURAR/TARONJAS/ESTADO» ilegibles) y primer objeto cortado por el marco; carteles del mundo con IDs internos (PLAZA_CATEDRAL, MARXALENES, RUTA_VICTORIA, BENIMACLET, EL SALER, CIUDAD_ARTES) y carteles BENIMACLET/ALBORAYA solapados en la misma casilla; retrato de la enfermera flotando fuera del mapa tras curar; sprite del bicho propio cortado por el borde izquierdo en combate en vertical.

## 1. Bugs confirmados

- **[Media] Guardado con ID interno.** Dónde: clínica de la Liga y campanario. Pasos: pausa→GUARDAR. Esperado: nombre del lugar. Real: «Partida guardada en liga_recepcion» y «…en micalet3».
- **[Media] Carteles de zona con ID interno.** Plaza Catedral/Ruta 8/Liga: «▲ PLAZA_CATEDRAL», «◀ MARXALENES», «▲ RUTA_VICTORIA», «▲ BENIMACLET», «▼ EL SALER», CIUDAD_ARTES; nombres de ruta tipo «7·TORRENT», «RUTA6·MISLATA». Carteles BENIMACLET/ALBORAYA solapados en la misma casilla del cruce de Ruta 8.
- **[Media] B/Esc no vuelve en submenús de combate.** En BICHOS/MOCHILA el pie dice «B: volver» pero Esc no hace nada; X sí vuelve. En el mapa Esc sí abre/cierra pausa.
- **[Media] Flecha de objetivo desactualizada/ambigua.** Apuntaba a la puerta de casa al salir, a la catedral tras capturar a Micalet, de vuelta a Marxalenes en Ruta 8 y al este hacia Cullera en El Saler con el árbol de la playa bloqueando el paso directo, sin texto que explique el objetivo concreto ni salida clara.
- **[Media] Viaje rápido no explicado.** Existe Bitllet de metro (50 de plata), descubierto mirando la tienda; el post-juego no lo menciona. Funciona con condición estrecha: descripción literal «Desde la entrada de un centro de curación, viajas a cualquier pueblo que ya hayas visitado. Se gasta al usarlo.» Fuera de la casilla exacta con flecha frente a la puerta del Centro sale «El metro solo sale desde la entrada de un centro de curación. Acércate a la puerta y vuelve a intentarlo.» sin gastarse; estar al lado ya da el error y no hay marcador distinto de la flecha habitual. Al usarlo bien se abre el mapa con «¿A dónde vas?» y pie «◄ ► elegir · Z viajar · X cancelar», ciclando 9 destinos: Burjassot, Benicalap, Marxalenes, El Saler, Torrent, Mislata, Manises, Riba-roja y Paterna. Alboraya, Benimaclet y Meliana se ven en el mapa pero no son destino de metro. Viajes hechos Torrent→Benicalap y Benicalap→Marxalenes, 1 Bitllet cada uno.
- **[Media] En panorámico la caja de guardado del título se corta** por los lados («…llas · 11 bichos · 8h 5…») y desaparecen cruceta/botones táctiles; en vertical sí se veían. Texto de pesca desde la barca de la Albufera cortado por el borde inferior en panorámico («Lanzas la caña...»).
- **[Baja] Dinero en tienda desactualizado.** Tras comprar 30 Llimones por 3600 en la Liga, el encabezado seguía «Tienes 16358 de plata» hasta salir; en pausa sí era 12758.
- **[Baja] Solapes de texto.** Equipo «Ratpenat ReialNv41»; Sala de la fama nombres fuera de tarjeta; mochila en combate pestañas solapadas y primer ítem cortado; icono ZZZ solapa la placa de Orxatot.
- **[Baja] Retrato de enfermera queda flotando** en la esquina tras curar/perder, sobre el mapa; reproducido en Liga, El Saler y Torrent.
- **[Baja] Sprite propio recortado por la izquierda** en combate vertical (Llaunàs, Panerolassa, Pilotàs medio fuera de pantalla).
- **[Baja] Sprite de El Micalet tras capturarlo.** Justo después de la captura permanecía en el campanario y al hablarle decía «El Micalet ha vuelto a su campanario»; al volver en una pasada posterior ya había desaparecido y la campana no abre diálogo ni combate: una vez capturado no se puede recombatir ni recapturar.
- **[Baja] La Llimona lanzada se dibuja como bola naranja**, igual que la Taronja, sin distinción visual.
- **[Baja] «Horchata» y «Orxata» coexisten** en la mochila como objetos distintos de curación (posible duplicado de nombre).
- **[Baja] Bici dibujada dentro del agua** al noreste de la Albufera en una vista; posible colocación gráfica errónea, visto una vez. En la Torre de Joseja el personaje se dibujó sobre/tras la estructura de piedra del este y la escalera de caracol no dejó claro cómo subir; el personaje queda oculto tras árboles, carteles y edificios en varias zonas.

## 2. Posibles bugs (vistos una vez o no reproducidos)

- Panzazo de Ratassa contra Llaunàs rival (Nv58) hizo 0 daño sin mensaje de fallo que viera; pudo ser fallo de precisión no leído por el avance rápido de textos.
- La salida sur de la catedral (alfombra roja con flecha) no me dejó salir en varios intentos hasta alinearme en la casilla exacta de la derecha; puede ser solo precisión de casilla.
- El pescador Vicent de Ruta 8 me interceptó caminando y su primer bicho Polpàs Nv39 aguantó varios golpes supereficaces de Orxatot Nv50 (Tormenta de hojas apenas bajó la barra): posible desajuste de daño/efectividad, no reproducido con calma.
- En la Ruta 1 el paso sur por la valla, con un policía y el cartel BENICALAP junto al hueco, resultó confuso: varias pulsaciones hacia el sur no movían al personaje desde la casilla norte del camino y hubo que volver a Benicalap y usar otro Bitllet. No se confirma como bloqueo; pudo ser colisión con la valla/policía mal leída por la cámara.
- Mensajes de EXP: 6 mensajes por KO (uno por bicho) hacen los combates muy lentos; no es bug, pero cansa.
- Un primer intento con la enfermera de la Liga no curó por no completar la interacción; repitiendo paso a paso funcionó. No se afirma que esté rota.

## 3. UX y claridad

- **Post-juego sin explicación:** ni lista de revanchas/legendarios, ni contador (0/8, 0/4), ni dónde están, ni qué desbloquea el combate secreto de 10 seguidos. Solo objetivo genérico, flecha y mensajes crípticos del móvil.
- **Sala de la fama:** se entra desde CARNET pulsando ARRIBA («ARRIBA: fama» en el pie, letra pequeña). Funciona (Liga 1 de 1, equipo campeón, fecha 24/12/2026), pero es un gesto oculto.
- **Mapa:** estático, sin cursor libre ni leyenda; no explica iconos (gimnasios rojos, gota azul en la Albufera, cuadrados en Alboraya, playa este y costa sureste, campana en Catedral, trofeo en la Liga). El viaje rápido existe con Bitllet de metro pero no se menciona; Alboraya, Benimaclet y Meliana no son destino y hay que ir andando. En la mochila también están «Billete de barco» y «Trofeo Taronja d'Or» sin que se explique para qué sirve el barco.
- **Revancha:** Alvarito avisa «Revancha Nv 55-60» y puedes decir «Ahora no», bien; pero nada avisa antes de entrar al gimnasio ni de que perder cuesta la mitad del dinero. La oferta de Villa también anuncia Nv55-60.
- **Avanzar diálogos con Enter/Z encadena elecciones:** al pulsar de más para pasar textos de EXP, eliges LUCHAR y el primer ataque sin querer. Falta una pausa/confirmación entre fin de textos y menú.
- **Colisiones poco legibles:** farola+banco+árboles cierran pasos que parecen abiertos; sprites grandes ocultan al personaje tras árboles/carteles.
- **Legendarios:** el del Micalet se encuentra siguiendo el mensaje y la flecha, con presentación propia; los otros 3 no se localizaron siguiendo la gota azul por El Saler, la Albufera (muelle, barca, pescadores, puente oeste), Torrent y la Torre de Joseja —que resultó ser una guardería sin legendario visible— ni se llegó a Alboraya ni a la costa sureste/Cullera en el tiempo.
- Lo bueno: la flecha naranja, cuando apunta bien (escaleras a Plaza Catedral, puerta de la catedral, escalera de caracol, tienda), guía de verdad; los diálogos coloquiales se entienden y dan pistas.

## 4. Equilibrio (con números)

- **Equipo inicial campeón:** Orxatot Nv50 168 PS, Panerolassa 45/126, Ratassa 44/144 (subió a 45/147), Pilotàs 43/138, Llaunàs 42/112, Ratpenat Reial 41/152. Dinero 32717. Bichodex 14/83 al inicio y 15/84 al final pese a ser campeón. Tiempo ≈12h.
- **Revancha Alvarito:** Bunyolàs 55, Gambot 56, Fumarola 56, Bengalàs 57, Llaunàs 58 y un sexto Nv59-60 no visto. Derroté 4/6 usando 2 Paellas para revivir a Orxatot; Orxatot cayó 3 veces. Fumarola con Indulto (protección) repetido y Ratassa/Pilotàs con ataques normales/lucha inmunes contra fantasma: el juego marca la inmunidad con «x» en el menú, bien, pero el nivel manda: Ratpenat (41) cayó de un golpe, Pilotàs (43) antes de atacar. Derrota total y −16359 de plata.
- **Legendario El Micalet Nv55:** daño suyo bajo (3 PS el primer golpe, luego Empujón/Rima/Barrazo y Nana que durmió a Orxatot); lo dejé en rojo con 2 Gota fría de Orxatot. Captura: **3 Llimones + 7 Taronjas fallidas en rojo + 1 Taronja d'Or** que lo capturó. Orxatot quedó 38/168. Los otros 3 legendarios: no localizados, coste 0 en esta sesión.
- **Objetos y dinero:** iniciales insuficientes para legendarios (Taronja×7, Mandarina×1, Llimona×3, Taronja d'Or×1). Precios: Taronja 20, Mandarina 60, Llimona 120, Bitllet de metro 50, Coca de llanda 300, Orxata 600. Con 32717 sobra dinero para comprar; el problema es no saber que hay que hacerlo antes. Compras de la sesión: 30 y 26 Llimones en la primera parte, 10 Bitllets (500) y 20 Llimones (2400) en la ampliación. Al cerrar: Llimona ×48, Bitllet ×8, Coca ×9, Paella ×2.
- **Curaciones:** 1 derrota con curación automática en Liga; curaciones en clínicas de Marxalenes, Liga, El Saler y Torrent; Paellas usadas: 2 en la revancha perdida.
- **Entrenadores y salvajes post-juego, curva irregular:** pescador Vicent en Ruta 8 (Polpàs 39, Clòtxina 39, Sardinot 40), Kevin (Tirantàs 38, Gatàs 38, Llaunàs 40; Orxatot cayó) y Vicent en la Albufera (Barraqueta Nv30 vista; Orxatot cayó) muy por debajo del campeón, farmeo fácil pero lento por los mensajes de EXP. En contraste, salvajes Nv46-48 en túnel/Ruta Victoria con sueño/parálisis tumbaron a Orxatot Nv50 recién curado (Granota Nv47) y dejaron KO a Panerolassa/Ratassa/Pilotàs: entrenar allí es lento y arriesgado.
- **Combate secreto:** no desbloqueado, 0 combates; no se pudo evaluar si es justo.

## 5. Lo que funciona bien

- Sala de la fama desde el carnet: se abre, muestra equipo campeón y «Liga 1 de 1».
- La revancha existe, se ofrece con diálogo claro, nivel anunciado y opción de rechazar; el puzle de vallas del gimnasio sigue funcionando y los entrenadores ya vencidos no recombaten (Amparo solo da la pista).
- El legendario del Micalet se encuentra siguiendo el mensaje y la flecha, tiene presentación («¡El Micalet te mira desde arriba!») y combate propio; la captura, aunque dura, funciona y va al Trastero con oferta de mote. Una vez capturado no se puede recombatir, coherente.
- Guardado: recargué la página tras guardar en la Liga y la partida persistió (8 medallas, 14 bichos, 12h10) en el mismo sitio; recargas en Ruta 8 conservaron partida (8 medallas, 15 bichos, 12h12). El problema fue el cambio de perfil del navegador, no el juego.
- Tienda y clínica funcionan; comprar 26-30 Llimones y curar no dio errores salvo el dinero desactualizado en el encabezado.
- Bitllet de metro: barato (50), con mapa de destinos y gasto verificado por viaje; útil una vez descubierto.
- Indicadores de eficacia en ataques (▲▲ supereficaz, x inmune) ayudan mucho; tipos visibles en combate salvo legendario («?»).

## 6. Cobertura

Probado de verdad: arranque `?tramo=5` y sustitución de partida; pausa/objetivo/mensajes/mapa/mochila/carnet; Sala de la fama; revancha completa de Alvarito (derrota) y oferta de revancha de Villa rechazada; derrota y reaparición en Liga; salida norte de la plaza de la Liga y túnel Ruta Victoria; compra en tiendas de la Liga, El Saler y Torrent; guardado + recarga; salida de casa, Marxalenes, Plaza Catedral, catedral y campanario; captura de El Micalet (1/4) y comprobación de que no se puede recombatir; Benicalap, Ruta 1, Ruta 8 y pescador, entrenador Kevin, salvajes del túnel, Meliana, El Saler (playa, muelle, pesca, tienda, Centro, gimnasio de Gregor localizado), Albufera (barracas, muelle, barca/pesca, pescadores, puente oeste, entrenador Vicent), Torrent y Torre de Joseja por dentro, Ruta 6/Mislata y almacén-gimnasio con puzle de flechas entrado y salido sin resolverlo; uso completo del Bitllet de metro con 2 viajes; curaciones en Liga, Marxalenes, El Saler y Torrent.

NO probado / no dio tiempo: revanchas de Villa, Gregor y resto de líderes (0/8 ganadas); los otros 3 legendarios y su coste, incluidos Alboraya y costa sureste/Cullera; uso del Billete de barco; revancha con El Micalet en el equipo; el combate secreto de 10 seguidos sin curar (no desbloqueado); salida confirmada a Cullera.

## Estado final exacto

- **Campeón, 8 medallas.** Objetivo textual: «Eres el campeón: revanchas, legendarios y viajes.»
- **Equipo, a PS completos:** Orxatot Nv50 168/168, Panerolassa Nv46 128/128, Ratassa Nv45 147/147, Pilotàs Nv43 138/138, Llaunàs Nv42 112/112, Ratpenat Reial Nv41 152/152. El Micalet Nv55 sigue en el Trastero.
- **Dinero:** 28797 de plata.
- **Tiempo de partida:** 12h49 verificado en el carnet en la última pasada.
- **Guardado:** en el campanario de la catedral, mensaje literal «Partida guardada en micalet3».
- **Objetos clave:** Llimona ×48, Mandarina ×1, Bitllet de metro ×8, Coca de llanda ×9, Paella ×2.
- **Revanchas 0/8, legendarios 1/4, combate secreto 0 combates/no alcanzado.**
- **Objetivo siguiente:** ir andando de Benimaclet a Alboraya (sin metro) y probar el Billete de barco hacia Cullera para los legendarios restantes; sacar a El Micalet del Trastero antes de reintentar una revancha Nv55-60.
