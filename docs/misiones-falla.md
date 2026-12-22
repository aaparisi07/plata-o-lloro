# Misiones de la falla: Concurso de paellas y Bus fallero

Los textos van en `src/data/falla.json` (editable). Si algo choca con docs anteriores, manda este documento. Los disfraces de Mario Kart quedan para más adelante; mientras tanto, el cartel de la carpa dice: "Disfraces de Mario Kart… muy pronto".

**Comunes a las dos misiones:**
- Son **opcionales**: dan premios para la noche y gastan tiempo del reloj.
- Se siguen en el **móvil**, con una pestaña **"Misiones falla"** que muestra el estado y la lista de cosas.
- Siguen todas las normas de diálogos de fase4 (globos, caja de abajo).

---

## 0. NPCs nuevos

| NPC | Dónde | Notas |
|---|---|---|
| Erika | Chino Carpa (ya está) | Al hablarle, menú: **Truc / Paella**. |
| Sonia | Falla, junto a la carpa | |
| Claudia | Falla, en la barra de la carpa | |
| Sandra | Falla, en la explanada, con la cobaya en brazos | |
| Irene | Falla, en la explanada | |
| Fran y Sara | Tkedas, en la terraza | Sara también sale en el bus. |
| Gregor | Bar Santi (ya está) | Da la misión del bus. |
| CONDUCTOR | Solo en el bus | |

Sprites provisionales como los demás. La cobaya de Sandra se dibuja pequeña, en sus brazos.

---

## 1. CONCURSO DE PAELLAS (Erika)

### 1.1 Arranque
- Hablas con Erika y eliges "Paella". Te lo explica **UNA SOLA VEZ**: el orden de las cosas, a quién pedírselas y una pista de cada una.
- Todo queda apuntado en el móvil, en la pestaña "Misiones falla".
- Si vuelves a hablarle sin tenerlo todo: **"BLV: Búscate la vida."** Siempre esa frase, sin repetir nada.

### 1.2 Ingredientes

| # | Qué | Quién | Reto |
|---|---|---|---|
| 1 | Paella de 59 cm, trébede y paleta | Juan (chalet) | Si ya está reclutado, te lo da al hablarle: "Tengo más grandes, ¿eh?". Si no, primero hay que ganarle el combate. |
| 2 | Garrofó | Sandra | **La cobaya** (1.3) |
| 3 | Azafrán | Irene | **Lo de la boda** (1.4) |
| 4 | Bajoqueta | Sonia | **Hacerla rabiar** (1.5) |
| 5 | Pollo | Claudia | **El tofu** (1.6) |
| 6 | Conejo | Fran y Sara | **Invitar a una ronda** (1.7) |

El resto de ingredientes (aceite, tomate, agua, sal y arroz) ya los tiene Erika.

### 1.3 Sandra y la cobaya
- Sandra te enseña su cobaya nueva. Son **5 turnos**; en cada uno eliges entre 3 frases, y solo una es un piropo a la cobaya (el orden cambia en cada turno).
- Si en algún turno eliges una frase mala, te echa ("¿Cómo que parece una rata? Fuera.") y vuelves a empezar desde el turno 1.
- Si aciertas los 5: "Ay, que le has caído bien. Toma, el garrofó."

### 1.4 Irene y la boda
- Irene te cuenta lo de su boda con Alex y te hace 3 preguntas. Hay que **acertar las 3**:
  1. ¿Qué día es la boda? **16 de octubre** / 19 de octubre
  2. ¿Dónde es? **El Puig** / Puçol
  3. ¿Es de día o de noche? Día / **De noche**
- Si fallas alguna: "Vuelve cuando te lo sepas." Puedes reintentar con las opciones en otro orden.
- Si juegas como Alex, la frase cambia: "Alex, como falles esto, no hay boda."

### 1.5 Sonia: hacerla rabiar
- Sonia te suelta que la derecha nos va a arruinar los próximos 4 años. Te sale un menú con **6 comentarios** y eliges **3**, sin repetir.
- **Los puntos no se ven.** Si sumas **12 o más**, se pone a rabiar ("¡¿PERO TÚ TE OYES?!") y te da la bajoqueta.
- Si sumas menos, te suelta la charla entera y vuelves a intentarlo.
- Los 6 comentarios y sus puntos están en `falla.json`. Dos textos están **vacíos a propósito** (`"PENDIENTE_ALEX"`): los escribe Alex. Mientras estén vacíos, no salen en el menú, y el umbral baja a lo que se pueda sumar con los 4 que hay. Ahora mismo el máximo es 7+3+3 = 13, así que con el umbral de 12 se puede ganar igual.

### 1.6 Claudia y el tofu
- Claudia te pide un plato de tofu a cambio del pollo.
- La pista de Erika: "Pregunta en el Club de la Birra."
- El Club de la Birra (Cedro, bar de cervezas artesanas) no tiene a nadie dentro, pero al acercarte a la puerta sale un punto de interacción: **una nevera olvidada**. Dentro está el tofu: "Un plato de tofu. Nadie sabe cuánto tiempo lleva aquí."
- Se lo llevas a Claudia y te da el pollo.

### 1.7 Fran y Sara: una ronda
- Están en la terraza del Tkedas: "¿El conejo? Invítanos a una ronda primero."
- Vas al **Rioja**, donde Fu te pone dos cañas ("¿Lo de siempre?"), y las llevas hasta Fran y Sara **sin derramarlas**:
  - mientras llevas las cañas andas **más lento**;
  - un **medidor de espuma** sube si corres (mantener la dirección mucho rato), giras de golpe o chocas con algo, y baja poco a poco si vas con calma;
  - si llega arriba, se derraman: "Se te han caído. A la barra otra vez." Vuelves a por ellas al Rioja.
  - no puedes empezar combates mientras llevas las cañas, y los rivales te dejan pasar ("Ve, ve, que se calientan").
- Al llegar: Fran: "Esto es un amigo." Sara: "Toma, el conejo."

### 1.8 Cocinar (minijuego final)
- Con todo, vas a Erika y ella dice: "Ahora a cocinar. Y no quiero ni un grano quemado."
- La escena es en la carpa, con la paella sobre el trébede y el fuego de leña.
- **Fuego:** barra de calor que sube y baja sola. Con A echas leña (sube) y si esperas, baja. Hay que mantenerla en la zona verde.
- **Ingredientes en orden**, pulsando A cuando sale el aviso: aceite, pollo y conejo, bajoqueta y garrofó, tomate, agua, azafrán, arroz. Echar uno a destiempo o con el fuego fuera de la zona verde resta puntos.
- **Socarrat:** al final, una barra que se va tostando; hay que cortar con A en la zona dorada. Si es antes, "sin socarrat"; si es después, "quemada".
- **Resultado:** de 0 a 100 puntos.
  - **80 o más:** "¡Paella de concurso!". Ganas el concurso y te llevas **3 raciones**.
  - **50-79:** "Se puede comer". 2 raciones.
  - **Menos de 50:** "Pedimos pizza". 1 ración.
- Gasta **30 min** del reloj.

### 1.9 Premio
- **Raciones de paella:** nueva opción **PAELLA (n)** en el menú de combate, junto a ATACAR, EQUIPO y RESPIRAR. Cura el 50% de Paciencia del personaje activo. Usarla gasta el turno.
- Si ganas el concurso, en el chat del grupo: "Hemos ganado algo: reconocimiento."

---

## 2. BUS FALLERO (Gregor, Sara, Claudia…)

### 2.1 Fase 1: el agua de Valencia
- **Gregor (Bar Santi):** "6 garrafas de 8 litros, bueno, 3, que somos los que somos. Bizum de 10 € cada uno, y rapidito, que me lo bloquea el banco."
- **Bizums:** hablas con cada amigo que lleves en el equipo:
  - Juan pregunta 3 veces antes de pagar ("¿Cuánto era?", "¿A quién?", "¿Por bizum?").
  - Félix: "Ñah, ya no voy al bus fallero." No paga y **no viene al bus**: se queda esperando en la falla y vuelve al equipo al acabar.
  - Villa: "¿Hace falta tanta ginebra?" Y paga.
  - A la mitad, a Gregor se le bloquea el banco: "¡Pagadme por grupos, que se me bloquea!". Hay que volver a hablar con él para seguir.
- **Encuesta en el chat:** "¿Agua de Valencia en el bus?" 15 a favor, 4 en contra. Villa: "¿Hace falta preguntar?"
- **Erika, en el chat:** "Juan, el bus sale a las 11 y la cena nos la traen a las 12. Bájate un bocadillo." Juan: "Vale, cariño."
- **Preparar las 3 garrafas** en la calle de Alvarito (zona bares, junto al Chino Carpa). Es un minijuego de mezclar:
  - En cada garrafa, mantén A para llenar hasta la marca de cada ingrediente: zumo de naranja, cava, vodka y ginebra.
  - Pasarte de alcohol: "Esto es gasolina." Quedarte corto: "Esto es el zumo de la abuela."
  - Cada garrafa bien hecha da **2 vasos** (máximo 6).
  - Juan: "Yo beberé, pero ni de lejos lo que vosotros."

### 2.2 Fase 2: subir al bus
- **El bus sale a las 23:00 de la falla.** Si llegas más tarde, se ha ido: "El bus no espera a nadie." La misión falla.
- **Sara pasa lista en la puerta:** "¿Qué número eres?"
  - Juan: "Pone Juan… pensaba que era otro Juan." Sara: "Eres el 41. Estás empanado."
  - Sonia: "Los que tengáis el mismo nombre poned algo, novatos."

### 2.3 Fase 3: la ruta (interior del bus)
- Escena del bus por dentro, con todos sentados en filas: tu equipo, Fran, Sara, Sonia, Claudia, Erika, Sandra e Irene.
- **Comentarios en globo, al azar**, cada pocos segundos:
  - "¡Alvarito, suelta el vaper!" (también "¡X, suelta el vaper!" con otros, pero Alvarito sale más).
  - "¡EL BUS NO ESPERA A NADIE!"
  - Chupitos ("¡Chupito!").
  - **Fran**, de grada de animación, canta y anima a tirar cosas.
  - **Claudia** vigila que nadie tenga el vaso vacío: "¿Quién tiene el vaso vacío? ¡Eso no puede ser!"
  - **Erika**, de narradora: "Estamos en Convento." / "Esto es Na Jordana." / "¡El Ayuntamiento!"
  - **Sonia** cobra: "¡PAGADME POR GRUPOS QUE SE ME BLOQUEA EL MÓVIL!", y saca la política.
  - **Sandra** enseña fotos de la cobaya a quien tenga al lado.
  - **Irene** pregunta por sorpresa: "¿Qué día era la boda?". Te sale el menú; si fallas, "Ya hablaremos en casa".
  - **Más frases de todo el grupo** (Alvarito, Villa, Ra, Juan, Cis, Gregor, Javi, Félix, Joseja, Alex, Erika, Sonia, Claudia, Fran, Sara, Sandra, Irene y el conductor), en `falla.json > bus.ambiente`.
    - Las que empiezan por "NOMBRE:" solo salen si ese personaje va en el bus (el conductor siempre).
    - Salen de un mazo barajado: ninguna se repite hasta que han salido las demás que pueden salir. "¡Alvarito, suelta el vaper!" está dos veces a propósito, para que salga más.
    - Un par dentro de la lista sale seguido, como un diálogo: Sara "¿Nos pedimos 4 copas más?" y justo después Fran "Venga, que solo llevamos 7."
- **La promesa de Juan:** si Juan viene, de vez en cuando empieza "Oye, ¿a qué hora…". Tienes 1,5 s para pulsar A y taparle la boca.
  - Si llegas: "Una promesa es una promesa, crack."
  - Si no: "¡JUAN, LA PROMESA!" y la moral baja (ver premio).
- **Guerra de cosas** (minijuego entre paradas, unos 30 s cada vez):
  - Delante hay una víctima de espaldas (al azar del bus).
  - **A:** le tiras algo (servilleta, hielo, cáscaras de pipas, gominola o tapón). **B:** te escondes tras el asiento.
  - La víctima se gira de vez en cuando, con una señal previa (se le mueve el hombro o dice "¿eh?").
  - Si te ve sin esconderte: "¡HAS SIDO TÚ!", te devuelve el lanzamiento y −1 punto.
  - Si te pillan 3 veces, el CONDUCTOR: "¡Al próximo que tire algo lo bajo del bus!". Se acaba la guerra y pierdes la moral del premio.
  - Si le das 5 veces sin que te pille, culpa a otro: "¡¿HAS SIDO TÚ, VILLA?!". Villa: "Solo soy un mandado."
  - Reacciones según la víctima:
    - Juan: "¿Quién ha sido? ¿Ha sido alguien?"
    - Cis siempre acusa a Villa.
    - Gregor ni se gira (calma), así que tiene menos giros.
- **3 paradas:** **Convento Jerusalén**, **Na Jordana** y **Plaza del Ayuntamiento**.
  - En cada una bajas a una plaza con una falla grande en el centro. Es más grande que la pantalla: la cámara te sigue y unas flechas en el borde señalan a los que faltan (amarillas) y la puerta del bus (verde).
  - **Se han bajado entre 3 y 5 del grupo** (si quedan menos en el bus, los que haya) y cada uno está a lo suyo en un sitio de la plaza. Los sitios son 7 y salen al azar (`falla.json > juego.bus.sitios`):
    - haciéndose una foto con la falla;
    - en la churrería;
    - hablando con un desconocido;
    - mirando los ninots;
    - comprando petardos;
    - siguiendo a la charanga;
    - pidiendo en la barra del casal.
  - **Objetivo:** recoger a cuantos más mejor y volver al bus a tiempo. Al tocar a uno, dice su frase ("¡Espera, que salgo con los ojos cerrados!") y se pone en fila detrás de ti. Sube al bus quien vaya en la fila cuando llegas a la puerta.
  - **El tiempo va justo.** Los sitios se eligen para que el mejor recorrido para recogerlos a todos y volver (andando en 4 direcciones y rodeando la falla) dure entre 39 y 43,5 s, y la cuenta atrás es ese tiempo + 1,5 s, redondeado. Queda en **40-45 s**: subirlos a todos solo sale con una ruta casi perfecta y lo normal es decidir a quién dejas. El bus pita a los 10 s finales. Los números están en `balance.json > falla` (`paradaAmigos`, `paradaVelocidad`, `paradaBanda`, `paradaHolgura`).
  - Ya **no hay sucesos al azar** que te despisten (foto, churrería, perdido, desconocido): ahora son el sitio donde está cada amigo. Se quitan también los buñuelos (+moral).
  - **Sara cuenta** a cada vuelta: "Faltan 2." / "Estamos todos."
  - **Si un amigo no vuelve:** se queda en tierra y **sale del equipo**. Lo encuentras luego en la falla, en la explanada, y vuelve con hablarle.
  - **Si TÚ no vuelves a tiempo:** el bus arranca sin ti ("¡EL BUS NO ESPERA A NADIE!"). Vuelves andando a la falla con el equipo que te quede, pierdes el resto de la ruta y +45 min de reloj.
- Duración en el reloj: **de 23:00 a 00:30**.

### 2.4 Premio
- **Ruta completa:**
  - **Moral alta** en los **3 combates siguientes**: el primer ataque de cada uno hace ×1,5.
  - Los **vasos de agua de Valencia** que sobren (de 0 a 6) son un objeto nuevo, **VASO (n)**, en el menú de combate: +20% de daño durante 3 ataques.
  - Mensaje en el chat: "Gracias por esta noche, sois todos maravillosos."
- Cada promesa rota de Juan quita 1 vaso. Que te bajen del bus por la guerra de cosas también quita la moral alta.
- **Si te deja el bus:** te quedas sin moral alta, pero te quedan los vasos.

---

## 3. Pruebas
- Una noche haciendo las dos misiones, en móvil vertical.
- `npm run sim` con los objetos PAELLA y VASO: que el % de combates ganados con las misiones hechas no pase del 75%.
