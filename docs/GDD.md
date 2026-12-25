# Plata o lloro: documento de diseño

## Concepto
RPG de navegador con el aspecto de Pokémon Blanco/Negro. Es viernes por la noche en Marxalenes y el grupo de WhatsApp "Plata o lloro" lleva una hora con el mismo mensaje: "¿Quién baja?". Nadie baja. Eliges a uno de los 10 amigos y recorres el barrio convenciendo a los demás, uno a uno, en combates por turnos. Cuando ganas un combate, ese amigo se une al grupo y te sigue por el mapa. La noche termina votando bar en el móvil y jugando a Las Rondas con los que hayas bajado (docs/fase3.md).

## Personajes jugables (10)
Alex, Alvarito, Ra, Villa, Juan, Cis, Joseja, Gregor, Javi y Félix. El aspecto y los rasgos de cada uno están en `personajes.md`.
- El personaje que eliges no aparece como rival.
- **Marz** solo sale como easter egg, escondido en una esquina del parque.

## NPCs
- **Parejas:** Erika (Alvarito), Irene (Alex), Marta (Ra), Sandra (Gregor), Isa (Juan) y Nerea (Cis).
- **Amigas del grupo:** Sonia y Claudia, que también están en la falla.
- **Gente del barrio:** Fu (el del Rioja), Sam (el del Friends), el señor mítico y Manu.
- **No se incluyen** en el juego: Davi, Sara, Sergio ni el resto de gente de la falla.

## Mapa: Marxalenes
Fila de locales en la parte norte, de oeste a este:
1. **Los Arcos**, debajo de casa de Alvarito: el soportal donde está Juan.
2. **Chino Carpa**, el chino barato, con terraza.
3. **Tkedas.**
4. **Rioja.**
5. **Teu Lloc**, bar de tapas y bravas.
6. **Szaciro.**

Delante de los locales pasa una calle con pasos de cebra. En la parte sur están la plaza con la **carpa de la falla Portugal-Fragata** y el **parque de Marxalenes**, con bancos y árboles. El i20 de Gregor está aparcado en la calle.

Zonas para más adelante: el Cedro (Club de la Birra y Friend's), la playa de Port Saplaya, el chalet de Juan y la casa de Alex en Llíria.

Es de noche, así que hay que meter luz cálida de farolas y ventanas encendidas.

## Bucle principal: "¿Quién baja?"
- Reloj en pantalla: empieza el viernes a las 21:00. **Andar no gasta tiempo**: la hora avanza al hablar por primera vez con cada uno **del grupo** (7 min; con el resto del barrio, gratis), en los combates (20 min si ganas, 12 si pierdes), en los minijuegos, con el bonobús y con "Esperar 15 min". Números en `balance.json`; con `npm run sim` se ve si da tiempo a bajar a los 9 antes de las 02:00.
- Los que te siguen se atraviesan: ni bloquean ni se quedan con la A. La A es siempre para la persona que tengas delante, antes que para mesas o coches.
- Todos los minijuegos tienen pausa (B, Esc o el botón de pausa) con Seguir / Salir. En la noche, salir es perder el reto.
- HUD con el reloj y el contador "BAJADOS X/9" (el mismo en el móvil y en el final: tú no cuentas).
- Encima de quien va a contestar a la A sale una etiqueta «A: ERIKA» (o el nombre del cartel, el coche o la puerta). La saca el mismo código que contesta (`objetivo()` en WorldScene.js), así que nunca miente.
- Las puertas de los bares sin interior dicen algo (`npcs.json > signs`). La del bar final lleva felpudo y un letrero de ENTRAR.
- Joseja se escapa tres veces: cada vez el chat dice dónde ha ido y la flecha del borde lo sigue. A la cuarta se queda. Félix está en la terraza del Bar Santi desde las 22:00.
- Desde la 01:30, "Esperar 15 min" pide confirmación si falta gente por bajar.
- Con un mechero encima, la gente de la calle te pide fuego al hablar (o se usa desde la mochila) y te da plata, una pista de Joseja o un consejo. La quiniela sale "PENDIENTE" en la mochila y se resuelve al final de la noche, por el chat.
- Los amigos reclutados te siguen en fila por el mapa, como en Pokémon.
- Cuando ya no queda nadie o a las 02:00, votáis bar en el móvil, vais todos a la puerta y jugáis a Las Rondas (docs/fase3.md, sección 3).

## Combate
- Pantalla al estilo Blanco/Negro: el rival arriba a la derecha con su barra de **PEREZA**, tú abajo a la izquierda (de espaldas) con tu barra de **PACIENCIA**.
- Si dejas al rival a 0 de Pereza, baja y se une al grupo.
- Si tú te quedas a 0 de Paciencia, te vas a casa a ver una peli, vuelves al punto de inicio y el rival recupera su Pereza.
- **Menú:** tus 3 ataques más **Respirar**, que cura 25 de Paciencia y solo se puede usar 2 veces por combate.
- **Eficacia:** muy eficaz (×2), normal (×1) o poco eficaz (×0,5). Cada vez sale una frase que explica por qué.
- **Especial:** cada uno tiene el suyo, siempre el mismo (`especiales.json`). Sale solo una vez por combate, cuando va por la mitad de su barra o menos, y con su nombre: «¡ALEX usa LEVANTE>VALENCIA!».
- **Piques a medida:** los ataques cambian según a quién piques. Se dice en la ficha al elegir personaje, junto al especial y la manía.
- **Topes:** ningún ataque rival quita más del 35% de tu Paciencia máxima, y al bajar a alguien el grupo recupera un 32%. Si pierdes, os vais a casa, pasan 12 minutos y volvéis todos frescos. Entre combates no se recupera nada más.
- **Mensajes:** cada uno espera a que pulses A, como en la Game Boy. **Texto rápido** (apagado de serie; en la pestaña de sonido del móvil y en la pausa del combate, con B): pasan solos a los 1,5 s más 50 ms por letra, y A los adelanta. Lo que no cabe en la caja sigue en otra página con ▼.
- **Variación de daño:** entre ×0,85 y ×1,15.
- **Fallo:** un 10% de los ataques fallan ("...pero ni le ha hecho caso"), salvo los que tienen la marca "no falla".
- **Estados:**

| Estado | Efecto |
|---|---|
| stun | El rival pierde su siguiente turno |
| dodge | El siguiente ataque del rival no te llega |
| guard | Recibes la mitad de daño en el siguiente golpe |
| weak | El rival hace un 40% menos de daño el resto del combate |
| blind | El rival tiene un 50% de fallar su siguiente ataque |
| confuse | El rival tiene un 50% de perder su siguiente turno |
| boost | Tu siguiente ataque hace ×1,5 |
| heal | Recuperas Paciencia |
| gamble | 60% de hacer mucho daño; 40% de perder 15 de Paciencia |
| away | Joseja desaparece y en el siguiente turno vuelve con el bebé: 45 de daño |
| stall | El i20 se cala: 20% de hacer 0 de daño |

- **Equilibrio de referencia:** el prototipo lo dejó así y conviene mantenerlo.
  - Atacando al azar se gana más o menos el 35% de las veces.
  - Eligiendo el ataque muy eficaz se gana casi siempre.
  - Con el ataque equivocado se suele perder.

### Equilibrio (`npm run sim -- combates`)
% de victorias de un jugador normal que no se sabe las eficacias. Franjas: Alvarito el primero, sobre el 80%; los normales, 65-75%; Cis, Félix y Joseja, 55-60%. Con el grupo grande es algo más fácil, sin pasar del 90%. Lo duro que es cada uno está en `balance.json > rivales`.

| Rival | El primero de la noche | Con 3 amigos | Con 6 amigos | Turnos | Golpe máximo |
|---|---|---|---|---|---|
| Alex | 65% | 67% | 89% | 13.4 | -35 |
| Alvarito | 80% | 70% | 89% | 12.6 | -35 |
| Ra | 68% | 74% | 90% | 12.2 | -35 |
| Villa | 71% | 74% | 90% | 11.5 | -35 |
| Juan | 71% | 72% | 88% | 12.3 | -35 |
| Cis | 58% | 64% | 88% | 12.3 | -35 |
| Joseja | 58% | 60% | 79% | 12.5 | -35 |
| Gregor | 70% | 70% | 84% | 12.1 | -35 |
| Javi | 72% | 68% | 83% | 11.8 | -35 |
| Félix | 58% | 62% | 78% | 11.9 | -35 |

**El césped de Juan:** si lo pisas viene corriendo y el combate empieza con 8 de Paciencia menos (`balance.json > cesped`): se gana el 68% siendo el primero de la noche y el 67% con 3 amigos. Con Juan ya bajado, solo te echa la bronca y te saca.

**El lobo del carro** (`src/scenes/loboWorld.js`, números en `balance.json > lobo`, frases en `npcs.json > lobo`): no aparece hasta las 23:00, al lado del Chino Carpa, y desde entonces ronda por la calle, sobre todo por Los bares. Se le oye el carro antes de verle. Si te ve (4 casillas, hacia donde mira), va a por ti un poco más lento que tú; corriendo te escapas. Si te alcanza: con tabaco le das un piti y te deja 45 min (con mechero, toda la noche; el mechero no se gasta); sin tabaco, bronca, 15 min menos y 20 de tregua. No es un combate. La sim cuenta con él: ve al jugador en el 15% de los trayectos y pilla a la mitad.

La noche entera (`npm run sim -- reloj`): bajar a los 9 antes de las 02:00.

| Jugador | Noches completas | Combates ganados | Baja de media | Si los baja a todos, acaba |
|---|---|---|---|---|
| Al azar | 2% | 37% | 6.4 | 01:48 |
| Normal | 41% | 69% | 8.7 | 01:45 |
| Se sabe las eficacias | 100% | 96% | 9.0 | 00:45 |

## Ataques (3 por personaje)
| Personaje | Ataque 1 | Ataque 2 | Ataque 3 |
|---|---|---|---|
| Alex | Levante > Valencia (24) | Hago yo las cuentas (18, confuse) | Viaje de curro (dodge) |
| Alvarito | Mirar el móvil (10, dodge) | ¿Un piti y nos vamos? (22) | Trago de Monster (heal 28) |
| Ra | Vídeo de animales (16, stun) | Lo hago con IA (22) | La penúltima (heal 15 + boost) |
| Villa | Rima graciosa (24) | Feid a todo volumen (26) | Hablar hasta con las piedras (10, weak) |
| Juan | Pregunta en bucle (24) | Sandalias Julio César (10, blind) | Me quedo en el chalet (heal 28) |
| Cis | Mis horas en el hospi (16, weak) | ¿Un truquet? (34, gamble) | Es que no es así (22) |
| Joseja | Desaparecer (away) | Foto del bebé (14, weak) | Me voy a Torrent (dodge) |
| Gregor | Hyundai i20 (28, stall) | Me voy a pescar (heal 28) | Peinarse la barba (guard) |
| Javi | Sacar músculo (20, guard) | Visto y no contesto (dodge) | Aparezco a las 23:30 (22, no falla) |
| Félix | Ñah, yo paso (8, stun) | Toreto (26) | Cinco minutos más (heal 28) |

## Rivales y eficacias
La eficacia es normal salvo que se indique lo contrario. Cada ataque eficaz o poco eficaz tiene su frase.

### 1. Juan — Los Arcos: "aguantar sus preguntas, te pregunta por TODO"
- **Te ataca con:**
  - Preguntas aleatorias (16–23 de daño): "¿A qué hora bajáis?", "¿Cenáis allí o de casa?", "¿Quiénes vais?", "¿Se puede pagar con tarjeta?", "¿La torrà es para comer o cenar?", "¿Hay que apuntarse?", "¿Y eso qué es?", "¿Hasta qué hora estaréis?", "¿Me cogéis la lotería?", "¿Es décimo o papeleta?", "¿Lo pongo en la lista o lo ponéis vosotros?", "¿Pero bajáis seguro?".
  - Pregunta en bucle (32), una sola vez, cuando le queda menos del 45% de Pereza.
  - "Estoy en el chalet de Riba-roja… ¿merece la pena bajar?": recupera 14 de Pereza.
- **Muy eficaz:**
  - Levante > Valencia (es del Valencia).
  - Es que no es así (discutir de política).
  - Foto del bebé (se pone a preguntar por el bebé).
  - Hyundai i20 (envidia de su Honda Civic blanco).
  - Aparezco a las 23:30 ("¿Y tú de dónde sales? ¿Has cenado?").
- **Poco eficaz:**
  - Hago las cuentas ("¿Y a quién le hago el bizum?").
  - Mirar el móvil.
  - Lo hago con IA ("¿IA? ¿Y eso qué es? ¿Es gratis?").
  - Rima graciosa (no la pilla).
  - Mis horas en el hospi ("¿Y cobras más?").
  - Ñah, yo paso ("¿Pero de qué pasas?").

### 2. Alvarito — sentado en la terraza del Chino Carpa: "conseguir que suelte el móvil"
- **Te ataca con:**
  - Mira el móvil (recupera 14 de Pereza).
  - Trago de Monster (recupera 18 de Pereza).
  - "¿Un piti y nos vamos?" (21).
  - Te enseña la pantalla que le ha puesto al BMW (24).
  - "Sí, sí, te escucho" (17).
- **Muy eficaz:**
  - Vídeo de animales (levanta la vista).
  - Feid a todo volumen.
  - Sandalias Julio César (no se lo puede creer).
  - Ñah, yo paso (alguien que pasa más que él).
- **Poco eficaz:**
  - Hago las cuentas (ni mira la lista).
  - Pregunta en bucle (ni le escucha).
  - Mis horas en el hospi.
  - ¿Un truquet? (es de la directiva y del truc de la falla).
  - Hyundai i20 y Toreto ("Bah, yo tengo un BMW").

### 3. Alex — en la plaza junto a la carpa: "convencerle de que el Valencia es mejor que el Levante"
- **Te ataca con:** Levante > Valencia, hago las cuentas, viaje de curro (dodge) y "Me caso" (anuncia la boda y se cura).
- **Muy eficaz:**
  - Ñah, yo paso (le rompes el plan).
  - Aparezco a las 23:30 (también le rompes el plan).
  - Rima graciosa (un "Amunt" rimado).
- **Poco eficaz:**
  - Pregunta en bucle ("Juan, literalmente es subir 3 mensajes").
  - Mis horas en el hospi ("yo vengo de Croacia").
  - Mirar el móvil.
- **Si juegas con Alex:** esta misión se cambia por un segundo combate, "Juan versión Valencia". Alex tiene que convencer a Juan de que el Levante es mejor. Usa los ataques de Juan con más vida.

### 4. Cis — Teu Lloc: "aguantar las batallitas del hospi y sus horas"
- **Combate trampa:** antes del combate te reta a un truquet. Si pierdes la mano, empiezas el combate con −20 de Paciencia.
- **Te ataca con:** mis horas en el hospi (te baja el ataque), ¿un truquet?, es que no es así y "la media maratón" (que al final fue un 5K).
- **Muy eficaz:**
  - Hago las cuentas ("Cis, ¿y el bizum?").
  - Lo hago con IA ("la IA te hace los turnos").
  - Foto del bebé (se ablanda).
- **Poco eficaz:**
  - Pregunta en bucle (le encanta contestar).
  - Mirar el móvil.
  - Rima graciosa.

### 5. Ra — terraza del Tkedas: "aguantar la chapa de vídeos de animales peleándose"
- **Te ataca con:** vídeo de animales (pierdes un turno), "Os conozco, macarras", post de LinkedIn y la penúltima (se cura).
- **Muy eficaz:**
  - Hago las cuentas (le quitas el mando).
  - Es que no es así (le encanta tener razón).
  - Aparezco a las 23:30 (como entrenador odia la impuntualidad).
- **Poco eficaz:**
  - Ñah, yo paso ("tú te lo pierdes").
  - Mis horas en el hospi ("yo entreno a niños, eso sí cansa").
  - Mirar el móvil.

### 6. Villa — terraza del Rioja: "te contesta con rimas a todo lo que dices"
- **Te ataca con:** rima a todo, hablar hasta con las piedras, "me trabo" (no se le entiende y tu siguiente ataque puede fallar) y Feid a todo volumen.
- **Muy eficaz:**
  - Levante > Valencia.
  - Ñah, yo paso (le dejas sin público).
  - Es que no es así.
  - Toreto.
- **Poco eficaz:**
  - Vídeo de animales (te lo devuelve rimado).
  - Lo hago con IA ("¡te hago la rima con la IA!").
  - Mirar el móvil (habla solo igual).

### 7. Gregor — junto a su i20 aparcado: "te ataca con el Hyundai i20"
- **Te ataca con:** Hyundai i20 (daño alto), me voy a pescar (se cura), peinarse la barba (guard) y "Recién lavado, no lo toques".
- **Muy eficaz:**
  - Toreto (le pasas rozando el i20).
  - Hago las cuentas (le vuelves a bloquear el Bizum, como cuando era el tesorero).
- **Poco eficaz:**
  - Ñah, yo paso (se va a pescar tan tranquilo).
  - Vídeo de animales ("¿hay peces?").

### 8. Félix — terraza del Bar Santi, desde las 22:00: "Ñah, yo paso. Hay que convencerle de bajar"
- **Te ataca con:** "Ñah, yo paso" (pierdes un turno), cinco minutos más (se cura), Toreto y "Sonia, ¿te aburres en la biblioteca?".
- **Muy eficaz:**
  - Levante > Valencia.
  - Hyundai i20 (pique de coches).
  - Es que no es así.
- **Poco eficaz:**
  - Mirar el móvil.
  - Mis horas en el hospi.
  - Rima graciosa.
  - Aparezco a las 23:30 (misma pereza, se entienden).

### 9. Javi — no está en el mapa: "no contesta; aparece a las 23:30 sin avisar y saca músculo"
- **Cómo aparece:** si intentas hablarle antes de tiempo, el mensaje sale "en visto". Aparece por sorpresa cuando ya has reclutado a 5 o cuando el reloj llega a las 23:30.
- **Te ataca con:** sacar músculo, visto y no contesto (dodge), "¿Dónde estáis?" (confuse sobre ti) y aparezco a las 23:30.
- **Muy eficaz:**
  - Pregunta en bucle (le obliga a contestar).
  - Hago las cuentas ("Javi, me debes el bus").
- **Poco eficaz:**
  - Mirar el móvil (empate: ninguno contesta).
  - Ñah, yo paso (alma libre).
  - Rima graciosa.

### 10. Joseja — se mueve por el mapa: "conseguir verle; desaparece y vuelve con el bebé"
- **Cómo se le encuentra:** cada vez que te acercas, desaparece y reaparece en otro sitio (3 apariciones). A la cuarta se queda y empieza el combate.
- **Te ataca con:** desaparecer (tu siguiente ataque falla), foto del bebé (te baja el ataque), me voy a Torrent (dodge) y vuelve con el bebé (daño alto).
- **Muy eficaz:**
  - Levante > Valencia.
  - Pregunta en bucle (le encanta hablar del bebé).
  - ¿Un piti? (una escapada le tienta).
- **Poco eficaz:**
  - Feid a todo volumen (despiertas al bebé y te mira mal).
  - Mis horas en el hospi ("¿horas? yo no duermo").
  - Ñah, yo paso.

### 11. Final — votación y Las Rondas
Sustituido por docs/fase3.md, sección 3: votación "¿A dónde vamos?" con los 8 bares, el grupo va en fila a la puerta y se juega a Las Rondas. Finales: PLATA (ganas tú), LLORO (gana otro y vacila en el chat) y TE VAS A CASA SOLO (no has bajado a nadie).

## La vida del barrio

Frases sueltas, carteles y pequeños eventos para que Marxalenes no esté muerto. Todo sale de `src/data/vida.json` (los números, en `balance.json > vida`):

- **Frases** con su condición (`si`: la hora, quién te sigue, cuántos han bajado, la zona o el sitio, lo que ya ha pasado). Las dicen los que te siguen al andar, los secundarios al volver a hablar con ellos, el estanquero, el lobo, el chat del grupo y la gente de los minijuegos. Primero salen las que no se han dicho esa noche; luego, al azar y nunca la misma dos veces seguidas. Para quitar una, se borra su línea.
- **Carteles** que se miran con la A: el menú del T'Kedas, el de Los Bares (cambia con los bajados), los del chalet y la nota de la falla.
- **Eventos**, una vez por noche: el gato del barrio (cada noche en un sitio; acariciarlo cuesta 2 min), los móviles a medianoche, la farola que parpadea desde la 01:00, el reparto en bici, el confeti, la vecina del balcón y la iaia del carrito.

Nada de esto para la noche ni tapa el paso (pruebas `v1`-`v7` de `prueba_bloqueos.mjs`). Lógica: `src/systems/vida.js` y `src/scenes/vidaWorld.js`.

## Misiones secundarias (carpa de la falla)
1. **Concurso de paellas.** Nadie quiere cocinar. Hay que conseguir la paella de la madre de Juan (de 55 cm: "el Nacho Vidal de las paellas"), el trébede y la leña, y repartir tareas. Alex "ayuda desde la silla con la cerveza en la mano". Los ingredientes los marca la Denominación de Origen: arroz, pollo, conejo, bajoqueta, garrofó, aceite, agua, tomate, azafrán y sal.
2. **Bus fallero.** Preparar el agua de Valencia (zumo, cava, vodka y ginebra) y llegar a tiempo, porque "EL BUS NO ESPERA A NADIE". Es una carrera contra reloj por el barrio.
3. **Disfraces Mario Kart.** Hinchar el flotador a pulmón, como minijuego de pulsar A rápido. Los disfraces de cada uno:

| Quién | Disfraz |
|---|---|
| Alex | Toad |
| Villa | Yoshi |
| Gregor | Mario |
| Alvarito | Wario |
| Cis | Bowser Jr. |
| Juan | Donkey Kong |
| Javi | Donkey Kong (repetido con Juan) |
| Claudia | Peach |
| Erika | Huesitos |
| Sandra | Toadette |
| Marta | Daisy |
| Sonia | Luigi |
| Nerea | Boo |

## Minijuegos (versión simple primero)
- **Truc:** versión simplificada a una mano. Se reparten 3 cartas a cada uno, se juega al mejor de 3 bazas con la jerarquía del truc valenciano y se puede "envidar" el truc para doblar la apuesta. Más adelante, reglas completas.
- **Futbolín:** pong vertical con dos barras por equipo y partido a 5 goles. Se juega en la falla, donde el futbolín llegó en septiembre de 2025.

## Música y sonido
- Chiptune original al estilo de Blanco/Negro: tema del barrio de noche, tema de combate, fanfarria de victoria y tema de la falla (charanga).
- Para Villa, un dembow chiptune original.
- Se puede usar el Himne de l'Exposició (dominio público) para la falla.
- Nada de canciones con derechos.

## Hoja de ruta para Code
- **Fase 1:**
  - Proyecto con Phaser 3 y Vite, despliegue en GitHub Pages.
  - Escenas Title, Select, World y Battle con placeholders.
  - Datos en JSON.
  - Juan y Alvarito jugables, igual que en el prototipo.
- **Fase 2:** los otros 8 rivales con sus mecánicas especiales (Javi, Joseja, el truquet de Cis, el cambio si juegas con Alex) y el final.
- **Fase 3:** integrar los sprites definitivos (ver `sprites-prompts.md`) y el tileset de Marxalenes de noche.
- **Fase 4:** minijuegos (truc y futbolín) y las tres misiones secundarias de la falla.
- **Fase 5:** música, guardado de la partida en localStorage, pulido y easter eggs (Marz, el banco de Joseja, el i20).
