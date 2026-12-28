Eres la sesión de la Aventura: trabajas solo en la rama `modo-historia` (desplegada en `/historia/`). Antes de nada, `git pull --rebase` y lee CLAUDE.md.

Muse ha terminado todas sus pasadas de la Aventura. Lee enteros, en este orden, estos informes de `docs/revisiones/`:
1. `QA_AVENTURA_FINAL_12H.md` (la pasada final de 12 h, de partida nueva al post-juego; nota provisional 7/10).
2. `QA_MUSE_ACUMULADO.md`, secciones `# TRAMO 3`, `# TRAMO 4`, `# TRAMO 5` y `# REPASO 1-2` (la sección de la Noche no es tuya, ignórala).

Muse jugó casi todo en panorámico con teclado y pulsaciones sueltas, no en vertical ni con el dedo. Por eso:
- Lo que dependa de mantener la tecla puede ser en parte culpa de su herramienta, pero arréglalo igual para que funcione **también** con pulsaciones sueltas: en móvil, mucha gente toca la cruceta a golpecitos.
- No des por bueno nada de vertical ni de táctil por sus informes: eso lo comprueba Alex en su móvil al final.
- Los diálogos coloquiales no son fallos.

Trabaja en tres bloques. Al acabar cada uno: pruebas que pasen, commit pequeño en español, `git pull --rebase` y push, para que quede desplegado y jugable. Para cada arreglo de bloqueo, añade una prueba en `scripts/pruebas/` que lo reproduzca **con pulsaciones discretas** (como jugó Muse) y compruebe que ya se pasa.

## Bloque 1 — Bloqueos de progreso y la A que se cuela (lo primero)

1. **Machacar A en combate sigue eligiendo ataque.** Lo ha visto Muse en todos los tramos, también después del arreglo anterior. Quiero esto:
   - Cuando acaba el último mensaje y aparece el menú LUCHAR/MOCHILA/BICHOS/HUIR, ignora la A durante unos 350 ms y exige soltar la tecla antes de aceptarla.
   - Lo mismo al abrir la lista de ataques y la lista de bichos.
   - El cursor del menú principal vuelve siempre a LUCHAR al empezar turno. La lista de ataques puede recordar el último ataque, pero nunca uno con 0 PP.
   - Prueba que lo reproduzca: machacar A 30 veces seguidas a 60 ms tras el último mensaje no debe elegir nada.
2. **Gimnasio de Marz, último tramo inalcanzable.** Muse no llegó a Marz en tres intentos de más de 10 minutos. Arréglalo así:
   - Los entrenadores ya vencidos (Pep incluido) se apartan a una casilla junto a la pared que no esté en ningún paso.
   - Los reflejos y señuelos no ocupan casillas de paso.
   - Los muros iluminados tienen un borde claro que no se confunda con las líneas del suelo.
   - Cuando ya hay luz completa, el camino hasta Marz es una línea evidente, por ejemplo una alfombra o antorchas marcando el pasillo.
   - Los textos amarillos de Marz no se salen por la derecha.
   - Prueba: desde la entrada, tras vencer a los 3, se llega a Marz con pulsaciones sueltas.
3. **Torre de Joseja (gimnasio 5).** La escalera de caracol parece el camino pero no hace nada. La solución real (revisar tres carritos: puerta de la torre, parque y Kebab de Sam) nadie la entiende.
   - Al tocar la escalera sin haberlo hecho, que salga un mensaje claro: «Joseja no baja hasta que le encuentres el carrito. Ha perdido tres: …», con las pistas de dónde.
   - El objetivo de la pausa se actualiza tras despejar la nave y con cada carrito (1/3, 2/3…).
   - Marc deja de decir «Sube despacito» mientras falten carritos.
   - Con los tres, la escalera funciona y lleva a Joseja.
   - Arregla también el atasco junto al mostrador del kebab tras comprar (reproducible 3 veces según Muse).
4. **Ruta 7 abierta sin la 5ª medalla.** Ciérrala con un vecino o barrera y un motivo hasta tener la medalla de Joseja, igual que el bloqueo del este de Marxalenes.
5. **Llave pescando del gimnasio 6 (Gregor).** El pez se escapa siempre antes de poder reaccionar.
   - Pon un aviso claro de «¡AHORA!» (texto grande más un sonido) y una ventana de al menos 1 segundo.
   - Que la pulsación encolada antes del aviso no cuente como fallo.
   - El texto de pesca no se corta por el marco.
6. **Puerta 4 del ritmo de Villa (gimnasio 7).** Muse no la pasó en más de 20 minutos, y el indicador visual es casi invisible: hoy es un puzle de oído.
   - Marca visual grande en cada golpe de bombo (destello de pantalla o un círculo que se cierra), visible sin sonido.
   - Una ventana de acierto igual de generosa en las 4 puertas, aunque el tempo suba.
   - Que el portero explique el tempo («cada puerta va un poco más rápida») y que las puertas abiertas se queden abiertas al retroceder.
   - Las 4 puertas tienen que poder pasarse sin audio.
7. **Mascletà del gimnasio 8 (Alvarito).** Con pulsaciones sueltas no se cruza.
   - Da más tiempo de aviso antes de que explote una franja (que se vea roja al menos 1,5 s).
   - Que la franja en la que entras no esté ya roja.
   - Que el diálogo «¡PUM!» no se coma pulsaciones.
   - Que la cámara no desplace las filas de forma que no sepas en cuál estás.
   - Prueba: se cruza con pulsaciones sueltas a 200 ms.

## Bloque 2 — Equilibrio (con números en el resumen)

8. **Hacer pesas y mejoras acumulativas:** tope de +2 niveles por stat, y un mensaje visible «¡Ya no puede subir más!». Ra no debe exigir un ninot inmune. Repasa el Tirantàs del Team Visto.
9. **Picos a suavizar:**
   - Fredy 1 sigue duro para ser el primer combate (Anguileta Nv3 pega 8-12 a una Brasilla de 20 PS): objetivo, que un jugador sin objetos gane ~70 %.
   - Fredy tras Ra (Anguileta Nv31) y Fredy del tramo 3 (Xufeta Nv35, OHKO): alinéalos con el nivel del líder anterior +2 como mucho.
   - Mordisco pot80 con STAB en reclutas de mitad de juego: bájalo o quítalo de los reclutas.
   - Dolçainot de ruta.
   - Jefe Tirantàs Nv37 en la Ruta 7: bájalo a ~Nv32 y pon una curación o un centro antes.
10. **Juan:** fallar una pregunta y repetir con el vecino **no da EXP ni dinero** en las repeticiones (sigue dando, Rateta evolucionó así). Explica antes de la primera puerta que hay que leer la pizarra, y que las opciones de la pregunta no se corten.
11. **Huir de un salvaje** a veces dice «¡No se puede huir de un entrenador!» (Granoteta Nv18, Ruta 4). Arréglalo.
12. **Sueño, parálisis y confusión:** que no se puedan reaplicar al mismo bicho hasta 2 turnos después de curarse. Que las partidas de tramo lleven Agua de Valencia.
13. **Post-juego:**
    - Escala las revanchas de líderes por debajo o en línea con la Liga repetida (Nv40-47), no Nv55-60 de entrada; puedes subirlas en una segunda revancha.
    - En la oferta de revancha, avisa de que perder cuesta la mitad del dinero.
    - Ratio de captura de legendarios: en rojo, una Llimona debería dar ~30 %.
    - La partida del tramo 5 trae Llimonas de sobra.
    - Si El Micalet viene capturado en el tramo 5, que salga en la Bichodex.

## Bloque 3 — Claridad, textos y pulido

14. **Post-juego explicado:** al ser campeón, una lista en la pausa con revanchas x/8, legendarios x/4 (con una pista de zona cada uno), viajes y cómo se desbloquea el combate secreto. La flecha de objetivo apunta a lo siguiente de esa lista.
15. **Metro:** explícalo cuando se compra el primer Bitllet o al ser campeón. Marca la casilla desde la que sale, o deja usarlo desde cualquier casilla pegada a la puerta del centro.
16. **Bichodex coherente:** un solo denominador (110), y que los capturados cuadren.
17. **IDs internos visibles:** en carteles (`PLAZA_CATEDRAL`, `RUTA_VICTORIA`, `CIUDAD_ARTES`, «7·TORRENT») y en guardado (`liga_recepcion`, `micalet3`). Busca en todo el proyecto cualquier ID que llegue a pantalla y pásalo a nombre bonito.
18. **Rótulos:**
    - Uno por edificio.
    - El rótulo de objetivo no tapa puertas ni al jugador y no se dibuja dentro de interiores.
    - Sin duplicados («CASAL DE LA FALLA» ×2, «TORRENT» ×2, «GIMNASIO DE VILLA» + «CLUB DE VILLA», «GIMNASIO DE GREGOR» ×2).
    - Los carteles de cruce no se solapan (BENIMACLET/ALBORAYA).
    - La mesa del rótulo de Gregor no bloquea la entrada.
19. **Colisiones y profundidad:**
    - Nada de caminar sobre tejados, fachadas, cajas, barriles, antorchas, espejos, pilares, bancos ni el sofá de casa.
    - Las puertas no exigen paridad exacta: vale cualquier casilla de la alfombra.
    - Añade una prueba que recorra los 92 mapas buscando casillas de tejado pisables.
20. **Contadores al instante:** dinero en la cabecera de la tienda tras comprar, cantidades de la mochila tras usar (Horchata, Paella, Bunyol, Cremaet), tiempo «0h0» en el guardado e iconos de medallas (8/8 enseña 4).
21. **Pausa y móvil:** un clic sobre un icono abre ese icono, no actúa como A sobre lo seleccionado (hoy puede sacarte al menú o guardar). En interiores y gimnasios los iconos también se eligen con izquierda/derecha. B/Esc vuelve en BICHOS/MOCHILA de combate.
22. **Inicio:**
    - Confirmación al elegir inicial, con la caja Sí/No sin tapar la ficha.
    - Nombres de tipo y de fuerte/débil en texto, no solo iconos.
    - Al pulsar VALE sin nombre, avisar en vez de llamarte Vicent en silencio.
    - Mamá con diálogo.
    - El diálogo de cargar tramo no se solapa con el menú, y el título se actualiza al cargar el tramo.
23. **Sprites:**
    - Portero de penaltis (sale como cuadrado negro).
    - Casilla negra junto a la antorcha alta de Marz.
    - Sprite trasero que desaparece al sacar un bicho.
    - Traseros que son el frontal reutilizado (Fogueret, Masclet).
    - Barra de PS del rival negra con el bicho en pie.
    - Retrato de la enfermera que se queda flotando tras curar.
    - Retratos enormes de entrenador.
    - La Llimona lanzada se dibuja igual que la Taronja.
24. **Textos cortados:**
    - «Ratpenat ReialNv41» pegado.
    - Nombres en la Sala de la fama.
    - Pestañas de la mochila en combate.
    - «Antimosquits» partido.
    - «EL QUE OLVIDA» y «No aprender».
    - Hora «8 h 2 min» en continuar.
    - Caja de guardado del título en panorámico.
    - «¡DJ DJ Nando».
    - Tipo «Fuego»/«Foc» mezclado: elige uno.
25. **Varios:**
    - La persiana del gimnasio de Alvarito sin bichos da mensaje, como Marz.
    - Que se distinga «Horchata» (+20) de «Orxata» (la grande): cambia el nombre de una.
    - El cursor de sustitución tras un KO no se queda en el bicho debilitado.
    - Explica la Sala de la fama («ARRIBA: fama») la primera vez que se abre el carnet.
26. **Diálogos:** mete las propuestas de diálogo de los informes que encajen, en `src/data`, nunca en las escenas. En especial las de la sección 8.4 del informe final, como la de Marc junto a la escalera, la de Villa en la puerta de ritmo o el aviso de la revancha. Respeta las reglas de contenido de CLAUDE.md.

## Al terminar

Escribe `docs/aventura-qa-final.md` con:
- qué has arreglado, punto por punto, con la prueba que lo cubre;
- los números de equilibrio antes y después;
- lo que no has podido arreglar o has decidido no tocar, y por qué;
- la lista de cosas que Alex tiene que comprobar a mano en su móvil, en vertical y con el dedo, ordenadas por tramo, para usarlas con `?tramo=1..5`.

Pásame un resumen corto al final.
