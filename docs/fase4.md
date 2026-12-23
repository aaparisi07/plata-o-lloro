# Fase 4: pantalla, ritmo, truc más claro y diálogos

Si algo choca con docs anteriores, manda este documento. Los textos nuevos van en `src/data/banter.json`; los que lo necesiten pueden ir a otros JSON si encaja mejor, pero que sean editables.

---

## 1. Pantalla y ritmo
1. **Pantalla 76/24.** En el móvil en vertical, el juego ocupa el 76% de la altura y los mandos el 24% (antes 70/30).
   - Cambia la proporción del juego a una más alta (tipo 3:4) para que llene sin franjas negras: se verá más mapa en vertical.
   - Que las escenas de combate, truc, futbolín y Las Rondas se recoloquen bien en el nuevo formato.
   - En el ordenador y en horizontal, el formato que mejor quepa.
2. **Andar ×1,5.** Solo la velocidad al andar por el mapa. Los textos y animaciones no cambian, salvo lo del punto 3.2.
3. **Zonas más pequeñas.** El Chalet de Juan y la Falla se reducen al espacio justo para lo que tienen dentro, sin explanadas vacías.

---

## 2. Cartas nuevas (truc y Las Rondas)
- Fuera la letra del palo. En la carta se dibuja el palo en pixel art:
  - **Copas:** una copa roja.
  - **Oros:** una moneda redonda dorada.
  - **Espadas:** una espada azul.
  - **Bastos:** un palo verde.
- El **número va del mismo color** que el palo, grande, arriba a la izquierda.
- El **comodín** lleva su propio diseño, por ejemplo un bufón o una estrella multicolor.

---

## 3. Truc
1. **Marcador de apuestas, siempre visible**, junto al de bazas. Ejemplo:
   - `ENVIT: 2 piedras · querido`
   - `TRUC: 3 piedras · retruc pendiente`

   Muestra lo que vale ahora y lo que valdría si se quiere. Si no se ha cantado nada: `ENVIT: —` y `TRUC: 1 piedra` (lo que vale la mano sin cantos).
2. **Cantos más lentos.** Cada canto (envido, torno, falta, truque, retruque, quatre val, joc fora, quiero, no quiero) sale en un **globo grande sobre quien lo dice**. Se queda hasta que pulsas A, o 2,5 s si es entre máquinas.
3. **El jugador decide SIEMPRE por su pareja.** Quiero, no quiero o subir cualquier envit o truc lo elige el jugador a mano; el compañero nunca contesta por él. Esto sustituye a lo de fase3 de "cualquiera de la pareja responde" en el lado del jugador. En la pareja de la máquina se queda igual.
   - Las manías del compañero se convierten en **consejo**, un globo antes de que decidas. El jugador puede ignorarlo.
     - **Alex y Alvarito**, si ligan: "¡Quiere el envit, que ligo!".
     - **Villa y Javi**: "¡Quiere, que voy cargado! Por los jajas.", aunque sea mentira.
     - **Cis**: solo aconseja "Quiere, que lo llevo." si de verdad lleva buena mano. Si no, "Yo no llevo nada, tú verás."
     - **Ra**: aconseja lo contrario de lo que lleva, porque miente.
     - **Gregor**: "Tranquilo… piénsalo." y aconseja lo lógico.
     - **Juan, Joseja y Félix**: no se enteran ("¿Qué han dicho?").
   - El compañero **sí sigue cantando él** en su turno según su manía. Por ejemplo, Villa truca sí o sí.
4. **Joc fora: bajarlo al 5-10% de las partidas** (ahora está en el 26%). La IA solo canta o sube a joc fora con una mano muy fuerte, o si su pareja va perdiendo la cama por 6 o más. Las manías forced siguen mandando.
5. **Diálogos del truc:**
   - **Cis le gana una baza a Villa:** Cis: "¡Federated!"
   - **Villa o Javi pierden una baza:** su compañero: "¿Pero quieres jugar en serio? ¡Deja de hacer el idiota!"
   - **Alex o Alvarito pierden un envit:**
     - un rival se ríe ("JAJAJA, ¿y ese envit?", "Ligabas, ¿eh?", "Envit de pobre.");
     - el perdedor promete: "La siguiente tiro la falta." / "Ahora veréis, falta a la próxima." No tiene por qué cumplirlo.
   - **Ra**, el 20% de las manos, a un rival al azar: "Panoli." / "Vaya panoli estás hecho." / "Eso lo tira un panoli."

---

## 4. Futbolín: diálogos
- **Gol de Juan:** alguien del equipo rival: "Normal que meta, si tiene futbolín en el chalet." / "Así cualquiera, entrenando en el chalet."
- **Gol de Villa:** alguien: "Normal que tenga tanta muñeca, no hace más que entrenarla."
- **Gol de Cis:** alguien se ríe: "¡Federated!"
- **Encajan gol Cis, Alex, Alvarito o Joseja:** el que encaja, al que ha marcado: "Qué potra, no sabes ni cómo lo has hecho."
- Si se juntan varias, se elige una al azar.

---

## 5. Las Rondas
1. **Mesa en fila horizontal.** Los jugadores van en fila, ordenados de izquierda a derecha según el orden de juego del reparto.
   - Cada uno tiene debajo su nombre, sus vidas, "apuesta/ganadas" y su carta jugada.
   - Una **flecha ▼** sobre el que tiene el turno; el abridor de la baza va marcado.
   - Si son muchos (hasta 10), dos filas de 5 que se leen como una sola: izquierda a derecha, arriba y luego abajo.
   - Tu mano va abajo, en grande.
2. **Corrección de Alex, Ra y Alvarito:** su manía **solo afecta a la APUESTA**: 0, salvo que tengan reyes, ases o comodines. **Las cartas las echan libremente**: quita el bloqueo de cartas al jugador. La IA juega lógicamente a no ganar.
3. **Diálogos de Las Rondas:**
   - **Villa, Juan o Cis le quitan una baza a otro de los tres:**
     - el ganador se ríe ("JAJAJAJA, ¡toma!", "¿Esa la querías? Pues no.");
     - el afectado: "¡AAAAAAHHH, ES QUE ERES TONTO! ¿NO SABES JUGAR O QUÉ?" / "¡¿PERO POR QUÉ ME LA MATAS?!" / "¡QUE TÚ NO LA NECESITABAS, ANIMAL!"
   - **Alex, Ra o Alvarito echan una carta intermedia** (del 7 al 11) **sin querer ganar**, antes de que se resuelva la baza:
     - "Por favor que alguien la mate…"
     - "Virgencita, que me la maten."
     - "🙏" (dibujado en píxeles si la fuente no lo tiene)
     - "Matadla, por lo que más queráis."

---

## 5b. Dónde salen los diálogos en truc, futbolín y Las Rondas
- **Globo de cómic** encima de quien habla, pegado a su nombre o a su sprite en la mesa, con la colita apuntando hacia él.
  - **Cantos y decisiones** (envido, truque, quiero, apuestas de Las Rondas): globo grande que **espera a A**, como dice el punto 3.2.
  - **Piques y comentarios** (Federated, panoli, rezos…): globo más pequeño que **no para el juego** y desaparece a los 2 s.
- Si hablan dos a la vez (pique y respuesta), salen **en cadena**: primero uno y luego el otro, nunca solapados.
- Los globos **no pueden tapar las cartas jugadas, las cartas de tu mano ni los marcadores**. Si no caben encima, van al lado.
- La **caja de texto de abajo** se queda solo para lo que pasa en la partida ("Juan echa as de bastos", "Gana la baza Cis"). Con **B** se puede ver el historial de la mano.

## 6. Conversaciones al andar
- Cada **cierto rato andando** (unas 40 casillas) y con al menos 2 amigos en el equipo, sale **una conversación corta** entre dos de ellos. Va en un globo sobre sus cabezas, sin parar el juego, y se pasa sola.
- Solo salen si **los dos personajes van en el equipo**. Si no, se usa otra.
- La misma conversación no se repite en una noche.
- Están en `banter.json` → `walk`. Se pueden añadir más fácilmente.
