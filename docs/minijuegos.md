# Minijuegos: Truc, Futbolín y Pasapalabra

Datos editables en `src/data/truc.json`, `src/data/futbolin.json` y `src/data/pasapalabra.json`. Este documento explica las reglas; si algo choca, manda el JSON.

---

## 1. TRUC (reglamento valenciano oficial)

### 1.1 Mesa y partida
- 4 jugadores, 2 contra 2. Los compañeros se sientan enfrente (uno sí, uno no). El jugador va abajo, su compañero arriba.
- Se juega a **12 piedras por cama**; gana la partida (**el coto**) quien gane **2 camas** (al mejor de 3).
- Lo que sobra al cerrar una cama no pasa a la siguiente.
- La pareja que pierde la **primera cama** dice siempre: **"La primera es la de los niños."**
- El "mà" (el que sale primero) rota cada mano en sentido antihorario. El último en jugar es el "peu".
- Se reparten 3 cartas a cada uno, de una en una, empezando por el mà.

### 1.2 La baraja (22 cartas)
- Oros y copas: 3, 4, 5, 6, 7. Espadas y bastos: As, 3, 4, 5, 6, 7.
- Orden de mayor a menor:
  1. As de espadas (la major)
  2. As de bastos (el bast)
  3. 7 de espadas (manilla d'espases)
  4. 7 de oros (manilla d'ors)
  5. Los cuatro treses (valen igual)
  6. 7 de copas y 7 de bastos (sets dolents)
  7. Los 6, luego los 5, luego los 4
- Cartas del mismo valor empatan: es **parda**.

### 1.3 Bazas y pardas
- Se juegan hasta 3 bazas; gana la mano del truc quien gane 2.
- Sale primero quien ganó la baza anterior.
- Si la primera baza es parda, gana quien gane la segunda.
- Si las dos primeras son pardas, gana quien gane la tercera.
- Si la primera la gana alguien y la segunda es parda, la mano es de quien ganó la primera ("la primera vale por dos").
- Si las tres son pardas, gana la pareja del mà.

### 1.4 Envit
- Dos cartas del mismo palo "ligan": suman su número **+20**. El as vale 1.
  - Mínimo ligado: as + 3 = **24**. Máximo: 6 + 7 = **33** ("el gordo").
- Si tienes 3 del mismo palo, cuentan las 2 mejores.
- Sin ligar, tu envit es tu carta más alta por número (máximo 7).
- En pareja cuenta el envit más alto de los dos. Si hay empate, gana el más cercano al mà.
- **Solo puedes envidar antes de tirar tu primera carta.** Cuando alguien ha envidado, los demás pueden subir aunque ya hayan tirado.
- Las piedras del envit se cuentan **al final de la mano**: ahí se enseñan las cartas.
- Siempre se envida antes de trucar. Si te trucan en la primera baza y nadie ha envidado, puedes **envidar antes de contestar** (ENVIDO, TORNO o FALTA), aunque ya hayas tirado carta; se resuelve el envit y luego contestas al truc. Si el truc se quiere (o se sube) sin envidar, ya no hay envit en esa mano. Alex y Alvarito, si ligan y les trucan, están obligados a envidar antes. Abrir con TORNO vale 4, y 1 si no se quiere. Prueba: `npm run prueba:truc`.

**Piedras del envit**

| Secuencia | No quiero | Quiero |
|---|---|---|
| Envido | 1 | 2 |
| Envido → Torno a envidar | 2 | 4 |
| Envido → La falta | 2 | la falta |
| Envido → Torno → La falta | 4 | la falta |
| La falta directa | 1 | la falta |

"La falta" vale las piedras que le faltan para cerrar la cama a la pareja que va por delante.

### 1.5 Truc

| Secuencia | No quiero | Quiero |
|---|---|---|
| Truque | 1 | 2 |
| Retruque | 2 | 3 |
| Quatre val | 3 | 4 |
| Joc fora | 4 | **el coto entero** (fin de partida) |

- El joc fora querido gana la partida entera, aunque se haya echado la falta en el envit.
- Solo puede subir la pareja que acaba de recibir la apuesta.

### 1.6 Señas
- Al principio de cada mano, tu compañero te hace una seña con un globo sobre su cabeza, según su mejor carta.
  - As de espadas: mira al cielo. As de bastos: guiña un ojo. 7 de espadas: lengua a la derecha. 7 de oros: lengua a la izquierda. Treses: se muerde el labio. Sin nada: cierra los ojos ("va ciego").
  - Envit: cabezada. Con 33: hincha los mofletes.
- Tú también puedes hacerle una seña con un botón SEÑA, que solo se puede pulsar antes de tirar.
- Hay un **25%** de probabilidad de "pillar" la seña de un rival. Sale en gris con el texto "(la has pillado)".
- Ra puede hacer señas falsas. Cis nunca.

### 1.7 Controles
- Flechas o toque para elegir carta; A para tirarla.
- Botones contextuales: **ENVIDO / TORNO / FALTA**, **TRUQUE / RETRUQUE / QUATRE VAL / JOC FORA**, **QUIERO / NO QUIERO**, **SEÑA**.
- Marcador de piedras arriba, con las camas como palitos.

### 1.8 Quién juega y cómo
- **Saben jugar:** Alex, Ra, Villa, Javi, Gregor, Cis, Alvarito.
- **Juan, Joseja y Félix** también juegan, pero **no saben**:
  - siempre tiran una carta aleatoria y apuestan al azar (20%);
  - su compañero se enfada y los rivales se ríen (frases en `lines`).

**Las reglas "obligado" (`forced` en truc.json) se aplican SIEMPRE**, lleve al personaje la IA o el jugador. Con el jugador se aplican con los botones:
- el botón obligado lleva la etiqueta **OBLIGADO**;
- los botones que no se pueden usar salen **en gris**;
- al bloquear algo (o al pulsar un botón gris) sale la frase del personaje.

| Personaje | Regla | Con la IA | Con el jugador |
|---|---|---|---|
| Alex, Alvarito | `envitSiLiga` | Si liga (envit de 24 o más), envida en su primer turno y quiere siempre el envit. Sin ligar, juega libre. | Si liga: en su primer turno solo puede **ENVIDO** (o subir si ya han envidado). Si le envidan, **NO QUIERO** está bloqueado. Sin ligar, todo libre. |
| Villa, Javi | `trucSiempre` | Truca en su primer turno de carta y quiere siempre el truc. Retruca un 50%. | Puede envidar antes, pero en su primer turno de carta está obligado a **TRUQUE**. Si le trucan, **NO QUIERO** está bloqueado. Frase: **"Por los jajas."** |
| Cis | `nuncaMiente` | Solo envida con 30 o más y solo truca con buena mano (`trucMinPower`). | **ENVIDO** solo se activa con 30 o más de envit y **TRUQUE** solo con buena mano: nunca puede farolear. El 60% de buenas manos también vale con el jugador. |
| Gregor | `calma` | Piensa 1 s y sube como máximo un nivel por mano, sin faroles. | Como máximo **una subida por mano**, y los botones de apuesta aparecen tras **1,8 s**. |
| Ra | `mentiraCadaMano` | Con mano floja farolea; con mano buena hace una seña falsa o se hace el muerto. | Indicador **MENTIRA PENDIENTE** en cada mano hasta que mienta. Con mano floja (por debajo de los umbrales de la IA base) está obligado a apostar algo (envido, torno, truque o retruque) antes de tirar su última carta. Con mano buena está obligado a hacer una **seña falsa** (el botón SEÑA le deja elegir cualquier seña) o a **pasar** en su primera ocasión de apostar. |
| Juan, Joseja, Félix | `cartaAleatoria` | Carta aleatoria siempre y apuestas al azar. | El jugador **no elige carta**: al pulsar A sale una al azar, con las frases de enfado del compañero y de risa de los rivales. Las apuestas sí las controla el jugador. |

Al enseñar las cartas, si Ra iba de farol: "Ra no llevaba NADA". Si Cis apuesta, lo lleva, y se ve al final.

**IA base** (decisiones no forzadas): fuerza de la mano = suma de los `power` de sus cartas.
- Truca con 22 o más; quiere si su mano es parecida o mejor que lo que indica la apuesta rival.
- Envida con 29 o más.
- Farolea un 12% de las veces.
- Tiene en cuenta las señas de su compañero.

**Simulación:** `npm run sim -- truc` juega 1000 partidas IA contra IA con las reglas forced activas y comprueba que ninguna personalidad que sabe jugar gane más del 70% ni menos del 30%, y que Juan, Joseja y Félix pierdan la mayoría.

### 1.9 Dónde y cuándo
- Se puede jugar en el **Rioja**, el **Tkedas** y la **carpa de la falla**. El NPC del sitio pregunta "¿Echamos un truc?".
- Hace falta llevar **al menos un amigo reclutado**:
  - tu compañero es el amigo del equipo que tú elijas;
  - la pareja rival son dos personajes que aún no has reclutado, con preferencia por los 7 que saben jugar. Si no hay suficientes, salen los que no saben.
- Cada partida gasta **30 minutos** del reloj.
- Solo se puede jugar **una vez por sitio y noche**.

### 1.10 Trampa de Cis (misión 4)
- Sustituye el truquet antiguo, que usaba orden argentino y baraja de 40.
- Ahora es **una mano de truc 1 contra 1** con el motor nuevo: envit y truc, con Cis usando su IA.
- Premios y castigos: los de `cisTruquet` en el JSON (igual que antes).
- Las reglas forced de tu personaje también se aplican aquí.

---

## 2. FUTBOLÍN

### 2.1 Partida
- 2 contra 2 en la carpa de la falla. Cada pareja tiene **delantero** y **portero**; el jugador elige compañero y posición.
- Futbolín **en tiempo real**: gana el primero que llegue a **4 goles** (`golesParaGanar`).
- Juegan todos los personajes.

### 2.2 Cómo se juega
- **Mesa vista desde arriba**, en horizontal: tú defiendes la portería de la izquierda (rojos) y ellos la de la derecha (azules).
- **Barras** de cada equipo: portero (1 muñeco), defensa (2) y delantero (3). Las del portero y la defensa llevan la cara del portero de la pareja; la del delantero, la del delantero.
- **Mover**: cruceta arriba/abajo, o arrastrar el dedo por la pantalla. Todas tus barras se mueven a la vez, como cuando agarras dos barras.
- **Golpe**: A (o tocar la pantalla) hace girar todas tus barras un momento.
  - Si la pelota toca un muñeco tuyo mientras gira, sale disparada hacia la portería rival. El ángulo depende de dónde le da, más un poco de azar.
  - Sin golpe, la pelota rebota en el muñeco sin fuerza.
- **Pelota**:
  - Rebota en las bandas y en los muñecos, con algo de azar en el ángulo.
  - Tiene rozamiento y una velocidad mínima, así que nunca se para del todo.
  - Si se queda atascada unos segundos, saque desde el centro.
- **Gol**: si entra en la portería. Después de cada gol, saque desde el centro hacia el que lo ha encajado.
- **El rival** lo lleva la IA:
  - Ve la pelota con un poco de retraso y apunta con algo de error. El error cambia cada rato.
  - Mueve sus barras a una velocidad limitada y golpea cuando la tiene a tiro (no siempre).
- La mesa ocupa todo el ancho. Al empezar sale una tarjeta con las instrucciones y luego los avisos duran un momento; tus barras van en amarillo, con ▲▼ los primeros segundos. Con el jugador normal se gana más o menos la mitad (de 8 de cada 10 a la pareja floja a 4 de cada 10 a la de Juan y Joseja).
- Los tiros del rival van más flojos (`ia.factorChute`) para que siempre dé tiempo a reaccionar.
- Todos los números (mesa, portería, velocidades, rozamiento, golpe y error de la IA) están en `src/data/futbolin.json`. `npm run sim:futbolin` juega cientos de partidos con un jugador torpe, uno normal y uno bueno contra varias parejas.

### 2.3 Stats
- **Chute**: fuerza del golpe en las barras de ese personaje (`golpe.efectoChute`).
- **Defensa**: lo bien que sigue la pelota la IA cuando ese personaje es el portero rival (menos error y menos retraso, `ia.efectoDefensa`). El chute del delantero rival hace que golpee más a menudo.
- **Desvío**: Javi lleva `desvio` 22, así que dispara cañonazos sin puntería.

| Personaje | Chute | Defensa | Nota |
|---|---|---|---|
| Juan | 75 | 60 | El que más pega |
| Javi | 70 | 40 | Cañonazos sin puntería |
| Cis | 55 | 50 | |
| Alvarito | 55 | 45 | |
| Villa | 50 | 40 | |
| Ra | 50 | 50 | |
| Alex | 45 | 50 | |
| Gregor | 40 | 60 | |
| Joseja | 40 | 55 | |
| Félix | 30 | 35 | |

### 2.4 Dónde y cuándo
- Se juega en la **carpa de la falla**, con al menos un amigo reclutado. La pareja rival son dos personajes no reclutados.
- Gasta **15 minutos**. Se juega **una vez por noche**.

---

## 3. PREMIOS (truc y futbolín)

| Resultado | Premio |
|---|---|
| Ganar | El equipo recupera un **40% de Paciencia**. El siguiente combate empieza con **"moral alta"**: el primer ataque hace ×1,5. Mensaje de pique en el chat del grupo. |
| Ganar con **joc fora** | Paciencia **llena** para todo el equipo, moral alta y mensaje **legendario** en el chat. |
| Perder | Solo pierdes el tiempo. Los ganadores vacilan en el chat. |

**Mensajes de chat (ejemplos, en `chat.json`):**
- Ganar el truc: "{ganador}: 12-4 y a casa. La primera es la de los niños 😎".
- Joc fora: "{ganador}: JOC FORA QUERIDO. Enmarcad esto 🖼️".
- Ganar el futbolín: "{ganador}: 4-1 al futbolín. Ni Juan nos para".
- Perder: "{rival}: Gracias por la ronda, chavales 🍺".

---

## 4. EL MENÚ DE MINIJUEGOS

El menú (`modos.json > minis.juegos`) tiene: truc, futbolín, las rondas, concurso de paellas, bus fallero, aparcar el i20, media maratón y Pasapalabra; y debajo, el apartado Rajarse (sección 6). El detalle de cada uno está en `docs/fase5.md`.

- **Gran Premi de Marxalenes:** carrera de coches vista desde arriba (diseño, números y dificultad en `docs/karts.md`). Calentamiento y clasificación (se pueden saltar), 2 vueltas y podio; cada uno con su coche, su manía y su suceso (el «Ñah, yo paso» de Félix, piedra, papel o tijera, el balonazo de Ra, el embrague…). Récord: mejor vuelta y mejor puesto.
- **Carrera de karts (flotadores):** fuera del menú, la sustituye el Gran Premi. Su escena se queda para el karting de Asturias del modo HISTORIA.
- **Media maratón:** dura unos 60-70 s jugando bien (antes 2-3 minutos).

---

## 5. PASAPALABRA

### 5.1 Datos
- **Preguntas:** `src/data/pasapalabra.json`. 23 letras (sin K, X ni Y); cada letra tiene una lista de preguntas con:
  - `tipo`: `"empieza"` ("EMPIEZA POR A") o `"contiene"` ("CONTIENE LA Ñ");
  - `pista`;
  - `respuestas`: todas las válidas. Si fallas, se enseña la primera.
- En cada partida sale **una pregunta al azar por letra**, de todas las que haya (si una letra tiene 8, se elige entre las 8).
- **Textos fijos** ("¡Correcto!", "Nooo… era {respuesta}", "Pasapalabra", "Has acertado {n}", "¡BOTE!", botones, intro): `src/data/minijuegos.json > pasapalabra`. En la escena no hay ningún texto escrito.
- Lógica sin Phaser (elegir el rosco, comparar respuestas, siguiente letra): `src/systems/pasapalabra.js`. La escena es `src/scenes/PasapalabraScene.js`.
- Se ha quitado una pregunta de la V que comparaba a un futbolista real con un mono (el repo es público). La V tiene 4.

### 5.2 Pantalla (móvil primero, en el 70% de arriba)
- **Arriba, el rosco:** las letras en círculo. Azul = pendiente, verde = acierto, rojo = fallo. La letra actual va más grande y con un aro amarillo que parpadea.
- **En el centro del rosco:** quien concursa (su sprite y su nombre), el tiempo que queda (en rojo los últimos 15 s) y los aciertos (verde) y fallos (rojo).
- **Debajo:** "EMPIEZA POR X" / "CONTIENE LA X" y la pista.
- **Abajo:** la caja de texto y los botones **RESPONDER** y **PASAPALABRA**.
  - La caja es un `<input>` HTML colocado encima del canvas (sigue al canvas si cambia de tamaño), así que en el móvil sale el teclado del sistema al tocarla. Letra de 16 px para que el iPhone no haga zoom.
  - **Enter** (en la caja) o **A** responde. **Esc**, **B** o el botón de pausa abren el menú (seguir o salir).
  - Mientras escribes en la caja, el teclado no mueve el juego (la Z, la X, WASD o el Retroceso son letras, no mandos).
  - Tocar la pantalla fuera de los botones no hace nada (en el resto del juego tocar es A; aquí respondería sin querer). Al tocar un botón con el teclado abierto, la caja no pierde el foco.
  - En el ordenador la caja coge el foco sola al empezar; en el móvil, al tocarla.

### 5.3 Reglas
- Al empezar eliges personaje, como en los demás minijuegos: es el que concursa.
- **150 s** en total. Tras un fallo, el reloj se para 1,5 s mientras sale la respuesta buena.
- **Pasapalabra:** la letra se queda azul y vuelve en la siguiente vuelta. Responder con la caja vacía también es pasapalabra.
- **Fallo:** la letra se pone roja y sale "Nooo… era {la primera respuesta de la lista}".
- Se acaba cuando no quedan letras azules o se acaba el tiempo.
- **Comparar respuestas:**
  - sin tildes ni diéresis (pero la Ñ cuenta como Ñ: "Nah" no vale por "Ñah"), en mayúsculas, sin espacios, guiones ni apóstrofos;
  - vale cualquiera de la lista;
  - si la respuesta buena tiene **6 letras o más**, se perdona **1 letra mal** (distancia de Levenshtein ≤ 1): "Mercadoma" vale por "Mercadona"; "Rioj" no vale por "Rioja".
- **Rosco completo sin fallos:** "¡BOTE!" grande con confeti de píxeles y la fanfarria.
- Sonidos: solo pitidos chiptune hechos con el `beep` del juego (acierto, fallo, pasapalabra) y la fanfarria que ya había.

### 5.4 Récord
- **Aciertos**, con el **tiempo sobrante como desempate**. Se guarda como `aciertos + segundos / 1000` en el sistema de récords de MINIJUEGOS (gana el mayor). En el menú sale "22 aciertos"; el tiempo sobrante sale en el resultado de cada partida.

## 6. RAJARSE (los retos de "me piro")
Diseño: `docs/rajarse.md`. Todo el contenido y los números, en `src/data/rajarse.json`; las reglas, en `src/systems/rajarse.js` (sin pantalla, las comparten el juego, la prueba y la sim); las pantallas, en `src/scenes/rajarse/` (`Reto.js` es la base: tarjeta, pausa y final; `Preguntas.js`, el kit de los de preguntas).

### 6.1 En la noche
- Cada uno que te sigue tiene un 30 % de intentar rajarse, una vez por noche como mucho. Se sortea al echar a andar con él.
- Salta andando, entre 9 y 18 casillas después de lo último que hayas hecho (hablar, pelear, cambiar de zona), nunca dos en el mismo tramo, ni pegado al borde de la zona, ni con alguien al lado, ni con las cañas, ni con la votación del final en marcha.
- Si ganas, sigue contigo. Si pierdes (o sales desde la pausa), se baja, vuelve a su sitio y se le puede volver a convencer. No gasta reloj.
- Javi solo suelta su frase. Marz, nada.

### 6.2 Los nueve
| Quién | Reto | Para que se quede |
|---|---|---|
| Gregor | La pesca, 30 s | Pescar más que él (el empate es suyo) |
| Ra | ¿Cuál es más rápido? 5 preguntas de 6 s | 4 aciertos |
| Alex | El curro (Excel y Tricount), 4 preguntas de 8 s | 3 aciertos |
| Villa | Batalla de rimas, 5 rondas de 6 s | 4 aciertos |
| Juan | La historia: 10 s para leerla y 3 preguntas | Las 3 |
| Alvarito | El Monster: machacar A sin atragantarse | Acabárselo antes |
| Joseja | El bebé, 35 s | Que no llore 3 veces |
| Félix | Despiértale: 3 cosas de 7 | Sumar 12 |
| Cis | ¿Real o inventado? 4 preguntas de 8 s | 3 aciertos |

Los de preguntas se cortan en cuanto está decidido. Sueltos: MINIJUEGOS > Rajarse, con las veces que le has ganado a cada uno.

### 6.3 Equilibrio (`npm run sim:rajarse`)
Objetivo: que un jugador normal gane sobre el 65 %. Para llegar, sobre el diseño se ha subido el listón de Ra y Villa (de 3 a 4 aciertos), Juan (de 2 a 3) y Cis (de 2 a 3); salen algo menos de peces, el osito sale una de cada tres veces y en Félix se vuelve a sacar si valen más de 12 combinaciones. Los tres jugadores de la sim son supuestos (lo que tardan y lo que fallan está en `JUGADORES`, en `scripts/sim_rajarse.mjs`): con partidas de verdad, se ajustan ahí o en el JSON.

| | torpe | normal | bueno |
|---|---|---|---|
| Gregor | 28 % | 69 % | 81 % |
| Ra | 42 % | 65 % | 90 % |
| Alex | 33 % | 67 % | 96 % |
| Villa | 33 % | 68 % | 97 % |
| Juan | 27 % | 65 % | 88 % |
| Alvarito | 49 % | 67 % | 87 % |
| Joseja | 25 % | 68 % | 98 % |
| Félix | 53 % | 68 % | 96 % |
| Cis | 32 % | 65 % | 95 % |

Con los nueve detrás toda la noche se intentan rajar 2,4 de media y a un jugador normal se le baja 0,8.

### 6.4 Pruebas
- `npm run prueba:rajarse`: que las rimas rimen en consonante y las trampas solo en asonante, las parejas de Ra (el doble o un 10-25 %), que en Félix siempre haya 3 que lleguen, los datos de la historia, las reglas del 30 % y que estén todos los dibujos.
- `npm run prueba:bloqueos -- solo=r1` (hasta `r8`): los nueve en el iPhone 13 simulado, tocando; la pausa; la noche; el menú y el zoom.

## Cosas comunes a los minijuegos (revisión de la noche)

- **B: menú** en truc, Las Rondas, futbolín y aparcar el i20 cuando se juegan desde MINIJUEGOS (`src/systems/pausa.js`): seguir, historial y salir, con confirmación. En LA NOCHE, B sigue siendo el historial.
- **Los de la última vez:** se guarda la alineación de cada minijuego (`prefs.equipos`) y al volver a entrar se pregunta si jugar igual o cambiar gente. Las explicaciones largas solo salen la primera vez.
- **Truc:** los tiempos de las máquinas están en `truc.json > ai.base` (`thinkMs`, `cantoMs`, `bazaMs`). Los cantos y las jugadas pasan solos en 1 s como mucho (con A se adelantan, y esa A no contesta a lo siguiente). Cuando juegas tú sale "TE TOCA" en grande, y al caer una cama se ve su pantalla antes de repartir la siguiente.
- **Pasapalabra:** en las respuestas de varias palabras vale la principal (la de la letra): "agua" por "Agua de Valencia". Dura 150 s.
- **Futbolín:** las 2 primeras partidas de cada noche (o de cada día, desde MINIJUEGOS) el rival va más blando: `futbolin.json > iaBlanda`. Se mira con `npm run sim:futbolin -- blanda=1`.
- **Las Rondas** se pueden jugar entre dos, si solo has bajado a uno.
- **Récords:** un 0 no cuenta como récord.
- **Aparcar el i20:** el reloj va con la hora de verdad, aunque el móvil vaya a tirones. La cruceta táctil tiene diagonales, para girar y dar marcha atrás con un solo dedo.

## Partida guardada, pantalla y pruebas (revisión de la noche)

- **LA NOCHE se guarda sola** en el navegador mientras andas por el mapa (`src/systems/noche.js`): al volver a entrar se ofrece "Continuar" o "Empezar otra". Se borra al llegar al final.
- **Esperar 15 min** está en el móvil, pestaña HORA (`balance.json > esperarMinutos`). Quieto, el reloj sigue sin avanzar.
- **Pruebas:** `npm run revisar:textos` (textos que se salen o se pisan, en tamaño iPhone 13; `alto=844` para otra altura), `npm run revisar:mapa` (nadie pegado a nadie ni tapando puertas) y `npm run revisar:sprites` (recortes malos y píxeles semitransparentes).
