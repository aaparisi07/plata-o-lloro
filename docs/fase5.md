# Fase 5: dos modos de juego, la plata, el estanco y minijuegos nuevos

Si algo choca con docs anteriores, manda este documento. Datos editables en `src/data/estanco.json` y `src/data/minijuegos.json`.

---

## 1. Pantalla de inicio: elegir modo
Después del título, antes de elegir personaje:
- **LA NOCHE**: el juego de siempre (punto 2).
- **MINIJUEGOS**: un menú de minijuegos sueltos (punto 5).

---

## 2. LA NOCHE (cambios)
- Sigue igual: reclutar a todos antes de las 02:00, combates con fotos, truc con Erika, futbolín con Borja y, al final, votar bar, ir a la puerta y jugar a Las Rondas.
- **Se quitan de LA NOCHE** el concurso de paellas y el bus fallero (pasan a MINIJUEGOS), la pestaña "Misiones falla" del móvil y los objetos PAELLA y VASO.
- Sonia, Claudia, Sandra, Irene, Fran y Sara se quedan en el mapa como decorado, con 1-2 frases cada uno sacadas de falla.json. No dan misiones.
- Erika vuelve a ofrecer solo truc.
- **Nuevo:** la plata (punto 3) y el estanco (punto 4).

---

## 3. La plata (moneda)
- Se ve en el HUD, junto a la hora (`💰 35`), y en el móvil.
- Se empieza la noche con **20 de plata**. Lo que se gana:

| Cómo | Plata |
|---|---|
| Ganar un combate | +10 |
| Ganar el truc | +15 |
| Ganar el truc con joc fora | +30 |
| Ganar el futbolín | +10 |
| Trampa de las 3 piedras sin que te pillen | +5 |
| Recompensa del mechero | según el sorteo (punto 4) |

- Perder no quita plata.
- La plata no pasa de una noche a otra: cada noche empieza en 20.

---

## 4. El estanco (zona Falla)
- Edificio nuevo en la zona Falla, con su rótulo **ESTANCO** y su puerta. Dentro, o en el mostrador, está el **ESTANQUERO**, un NPC sin nombre. Manía: siempre intenta colocarte lotería ("¿Un décimo? Que este toca.") y se queja de que "ya no se fuma como antes".
- **Menú de compra:**
  - Lista de productos con su precio.
  - Al marcar uno, sale abajo **qué es y qué hace**. Con **A → "¿Qué es esto?"** el estanquero lo explica con su frase, y luego **"Comprar"** / **"Nada"**.
  - No se puede comprar si no llega la plata ("Eso son X de plata, chaval.").
- **Mochila:**
  - Pestaña nueva **MOCHILA** en el móvil, con los objetos que tienes y su descripción.
  - Los objetos de mapa se usan desde ahí.
  - Los de combate salen en un botón nuevo del menú de combate, **OBJETO** (ATACAR | EQUIPO | RESPIRAR | OBJETO). Usar un objeto gasta el turno, salvo que se diga lo contrario.

### 4.1 Productos
Precios y textos en `estanco.json`.

| Producto | Precio | Dónde se usa | Efecto |
|---|---|---|---|
| **Bonobús** | 15 | Mochila (mapa) | Viaje directo a cualquier zona, eligiéndola en una lista. Gasta 5 min en vez de andar. |
| **Paquete de tabaco** | 10 | Combate / mapa | En combate: cura el 60% de Paciencia si el activo es Alvarito, o el 20% si es otro. En el mapa: dárselo a Alvarito antes de su combate hace que empiece con −25% de Pereza. |
| **Vaper** | 12 | Combate | Cura el 35% de Paciencia del activo. 25% de probabilidad de "¡Suelta el vaper!": no cura y pierdes el turno. |
| **Mechero** | 5 | Mochila (mapa) | Al usarlo, un NPC o amigo cercano pide "¿Alguien tiene fuego?". Sorteo de recompensa: +15 de plata, una pista de dónde está Joseja ahora o un consejo de combate contra el próximo rival. Se gasta. |
| **Monster de sardina ahumada** | 8 | Combate | Gregor o Alvarito: cura el 80%. Cualquier otro: lo escupe ("¿Esto qué es?") y no cura. |
| **Pipas** | 6 | Combate | Cura el 15% a TODO el equipo. |
| **Chicles** | 7 | Combate | Los 2 siguientes ataques no fallan. No gasta el turno. |
| **Rasca y gana** | 5 | Mochila | Animación de rascar. 45%: nada. 35%: +10. 15%: +25. 5%: +50 ("¡Plata!"). |
| **Quiniela** | 10 | Se compra y ya está | Eliges Valencia o Levante. Al comprar, Alex y Juan te aconsejan lo contrario el uno del otro. Al final de la noche, antes de Las Rondas, sale el resultado en el chat, 50/50. Si aciertas, +30 ("¡Plata!"). |
| **Pack del Tinder** | 15 | Combate | Solo con Villa activo: su "El amor de esta noche" pasa a súper eficaz durante el combate. El estanquero: "¿Para quién es? Ya, ya…". Con otro personaje: "Esto no es para ti." |
| **Sobre de cromos** | 5 | Mochila | Abre 3 cromos al azar (ver 4.2). |

### 4.2 Cromos
- **20 cromos:** los 10 jugables como futbolistas (nombre, foto o sprite y una "posición" de broma: Juan "Delantero centro del futbolín", Gregor "Portero (calma)"…) y 10 de NPCs y sitios: Fu, Erika, Borja, Sam, el i20, la carpa, el Chino Carpa, el Rioja, la paella de 59 cm y el Rinoseronte.
- Hay repetidos, como en la vida real.
- Pestaña **ÁLBUM** en el móvil, con huecos en gris para los que faltan.
- El álbum **se guarda entre partidas**, en `localStorage`.
- **Completarlo desbloquea a Marz** como personaje jugable secreto en LA NOCHE: sin misión propia, con ataques de moves.json y la frase de selección "…".

---

## 5. MINIJUEGOS (modo nuevo)
- Menú en cuadrícula con un icono por minijuego, su nombre y **tu récord** debajo.
- Los récords se guardan en `localStorage`.

| Minijuego | Notas |
|---|---|
| **Truc** | Antes de jugar eliges tu personaje, tu compañero y los 2 rivales, de todos. Se juega una partida a 2 camas. |
| **Futbolín** | Eliges los 4 y quién juega de qué. |
| **Las Rondas** | Eliges de 3 a 10 jugadores y quiénes. |
| **Concurso de paellas** | Lo que hizo Code, pero en este modo: el mapa sin rivales, sin combates y sin reloj de noche. Los mismos 6 retos y el minijuego de cocinar. Récord: puntos de la paella. |
| **Bus fallero** | Cambios en 5.1. |
| ~~Carrera de Mario Kart~~ | **Quitada del menú** (5.2). |
| **Aparcar el i20** | Nuevo (5.3). |
| **Media maratón** | Nuevo (5.4). |
| **Pasapalabra** | Nuevo: el rosco de 23 letras con las preguntas del grupo, 150 s. Reglas, pantalla y récord en `docs/minijuegos.md`, sección 5. |

En todos se elige personaje al empezar, salvo en el i20, que siempre es Gregor.

### 5.1 Bus fallero (cambios)
- **Vais TODOS**, los 10 y Félix también. Se quitan los bizums de Gregor, la frase de Félix "no voy" y la condición de tenerlos reclutados.
- Gregor solo da la orden de preparar las 3 garrafas.
- La regla de las 23:00 pasa a ser una **cuenta atrás de 3 minutos reales** para preparar el agua de Valencia y llegar a la falla antes de que salga el bus.
- Lo demás igual: lista de Sara, comentarios, la promesa de Juan y la guerra de cosas.
- **Paradas (cambio):** en cada una se bajan entre 3 y 5 del grupo y se reparten por la plaza (foto con la falla, churrería, un desconocido, los ninots, petardos, la charanga, la barra del casal). Hay que recogerlos (al tocarlos se ponen en fila detrás de ti) y volver al bus en una cuenta atrás de 40-45 s que va justa: recogerlos a todos solo sale yendo muy fino. Detalle en `docs/misiones-falla.md`, 2.3.
- **Récord:** puntuación final = vasos que quedan + impactos en la guerra − veces que te pillan + **2 por cada amigo que subes** en las paradas + **5 por cada parada en la que los subes a todos** (`balance.json > falla`: `puntosAmigo`, `bonusTodos`). Antes sumaba 1 por parada completada; los récords guardados con la cuenta vieja se quedan como están.

### 5.2 Carrera de Mario Kart (nuevo)
> **QUITADA del menú de MINIJUEGOS y de los récords:** los obstáculos eran muy difíciles de esquivar. `KartScene` y sus datos (`modos.json > kart`, `minijuegos.json > kart` y `disfraces`) siguen en el código solo porque el modo HISTORIA la usa para el karting de Asturias, sin flotador ni trampas. Lo de abajo queda como referencia.

- **Circuito:** la explanada de la falla vista desde arriba, rodeando la carpa, con curvas entre mesas y sillas. **3 vueltas, 6 corredores**: tú y 5 al azar.
- **Antes de correr, hinchar el flotador "a pulmón":** aporrear A con ritmo durante 5 s. Cuanto más hinchado, más velocidad punta, pero si te pasas revienta y sales con un flotador pinchado, lento. Alex hincha más rápido ("a pulmón en 2 tandas"). Juan saca "el hinchador de Xiaomi del coche"… y está pinchado.
- **Controles:** ◀ ▶ para girar, A para acelerar y B para frenar o derrapar.
- **Por la pista:**
  - **plátanos**, que te hacen girar;
  - **vasos de cubata**, que te frenan;
  - **cajas de petardos** que dan objeto: *Masclet* (turbo), *Chupito* (tiras uno hacia atrás que frena a quien lo pise) y *Confeti* (ciega 2 s al de delante).
- **Disfraces**, editables en `minijuegos.json`:

| Personaje | Disfraz |
|---|---|
| Gregor | Mario |
| Alvarito | Wario |
| Villa | Yoshi ("el putísimo Yoshi") |
| Alex | Toad |
| Cis | Bowser Jr. |
| Juan | Donkey Kong, con corbata |
| Ra | King Boo (PROVISIONAL) |
| Javi | Bowser (PROVISIONAL) |
| Joseja | Baby Mario (PROVISIONAL) |
| Félix | Koopa (PROVISIONAL, va despacio) |

  El disfraz se dibuja sobre el sprite, con el flotador alrededor de la cintura.
- **IA:** cada corredor con su manía. Félix va lento a propósito, Villa siempre coge atajos y Gregor nunca choca.
- **Récord:** mejor tiempo y mejor posición.

### 5.3 Aparcar el i20 (nuevo)
- **Siempre Gregor.** "El Hyundai i20. Brilla. Mejor no tocarlo."
- Vista desde arriba de la calle del Bar Santi. Hay que meter el i20 en el hueco **sin rozar nada**: coches, contenedores, el cono y la carpa.
- **Controles:** ▲ adelante, ▼ marcha atrás, ◀ ▶ volante y A frena.
- **3 niveles:**
  1. **Hueco con cono:** "Reservado para el i20. 22:00. No tocar". Hueco amplio en línea.
  2. **En batería**, entre dos coches mal aparcados.
  3. **Junto a la carpa**, en un hueco mínimo. Sale Félix: "Tremendos hijos de puta, ya tenéis la carpa montada para quitar sitio a los coches."
- **Tiempo:** cada nivel tiene su reloj: hay que estar aparcado antes de las 22:00 del juego, que son unos 60 s reales.
- **Roces:** cada roce resta puntos y Gregor sufre ("Mi i20…"). Con 3 roces se acaba el nivel.
- **Para que cuente:** el coche tiene que quedar recto y dentro de las líneas. Gregor: "Perfecto. Con calma."
- **Récord:** puntos totales (tiempo sobrante + rectitud − roces).

### 5.4 Media maratón de Valencia (nuevo)
- Juego de ritmo corriendo, con vista lateral por las calles de Valencia: Ciudad de las Artes, el Turia, la meta en la pasarela azul. Eliges personaje; **Ra corre a tu lado** (si eres Ra, el que corre a tu lado es Alex).
- **Controles:** pulsa ◀ y ▶ alternados al ritmo del marcador.
  - Si vas al ritmo, mantienes velocidad.
  - Si vas más rápido, gastas más energía.
  - Si fallas el ritmo, pierdes velocidad.
- **Barra de energía:** baja poco a poco y se recarga en los **avituallamientos**: pulsas A al pasar para coger el agua.
- **Km 15, "tirar de él":** a Ra le da la pájara ("No puedo más…"). Durante 8 s hay que **mantener A pulsado mientras sigues el ritmo** con ◀ ▶ para tirar de él. Si lo sueltas, Ra se queda atrás y la marca sale peor. Si lo llevas hasta el final: "Mucho entrenamiento y tuve que tirar de ti."
- **Duración:** los 21 km en **unos 60-70 s reales** jugando bien (`segundosReales: 62` a ritmo perfecto en `modos.json`), con el marcador de km arriba. Antes eran 2-3 minutos y se hacía larguísima: se ha acortado solo el recorrido. El ritmo de las huellas, sus márgenes y lo poco que frena un fallo son los mismos; el fondo, la energía y el margen del agua van por km y se escalan con el tiempo.
- **Récord:** tiempo final convertido a "marca" (por ejemplo, 1:24:12). El factor de conversión (`factorMarca: 77`) se ha subido al acortar la carrera, así que las marcas siguen en la misma escala que antes y los récords guardados valen.

---

## 6. Pruebas
- `npm run sim` de LA NOCHE con la plata y los objetos: que con compras normales no se pase del 75% de combates ganados.
- Probar en móvil vertical:
  - una noche comprando en el estanco;
  - abrir sobres y ver el álbum;
  - cada minijuego del modo MINIJUEGOS, comprobando que se guarda el récord.
