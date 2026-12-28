Eres la sesión de la Noche: trabajas solo en la rama `main` (desplegada en la raíz). Antes de nada, `git pull --rebase` y lee CLAUDE.md.

Muse ha hecho una tercera pasada de la Noche y los minijuegos, esta vez en parte en vertical con la cruceta en pantalla. Lee entero `docs/revisiones/QA_NOCHE_3.md`. La sección 1 dice qué de lo arreglado tras QA_NOCHE_2 ya funciona: no lo toques salvo que se haya roto.

Contexto del informe:
- La primera parte se jugó en vertical 540×1171 con el ratón como dedo (sin multitáctil); el resto, en apaisado con teclado.
- Lo de «girar y acelerar a la vez» en Gran Premi y el i20 es en parte limitación suya, pero arréglalo igual, como digo abajo.
- Los diálogos coloquiales no son fallos.

Trabaja por bloques. Al acabar cada uno: pruebas que pasen, commit pequeño en español, `git pull --rebase` y push.

## Bloque 1 — Lo grave

1. **Rajarse tras bajar a alguien no se entiende.** Muse bajó a Alvarito (1/9, +10 €), este se rajó con El Monster, perdió, y volvió a 0/9 sin saber por qué. El diseño de `docs/rajarse.md` está bien: si pierdes, se baja, vuelve a su sitio y lo puedes reclutar otra vez. Lo que falla es que no se ve. Quiero:
   - Una pantalla de resultado que no se salte machacando A, con el marcador.
   - Luego un mensaje claro: «Alvarito se ha rajado: vuelve al Mini Rioja. BAJADOS 0/9. Puedes volver a por él.»
   - Los 10 € se quedan (el pique lo ganaste), y dilo en ese mensaje.
2. **Pantallas finales que se saltan machacando A, en TODOS los minijuegos y retos de Rajarse** (esta vez El Monster y El bebé). Haz una regla común para todos y para los futuros, como `sinZoom.js`:
   - La pantalla final ignora la A durante 1 segundo.
   - Exige soltar la tecla antes de aceptarla.
   - Muestra «A: seguir» solo cuando ya acepta.
   - Aplícala a la final de la noche, Truc, Futbolín, Las Rondas, Bus, Paellas, Aparcar, Media, Pasapalabra, Gran Premi y los 9 retos.
3. **La pesca de Gregor sigue imposible** (11-0 y 11-1).
   - En táctil, tocar un pez lo pesca; con cruceta, el anzuelo se mueve de forma evidente y el pez «marcado» brilla.
   - Gregor pesca más despacio y con pausas visibles.
   - Objetivo: un jugador normal gana ~60 %, igual que el resto de retos. Simúlalo y dame el número.
4. **Paellas: no se llega a cocinar.** El HUD ya dice quién tiene cada ingrediente, bien. Pero la flecha lleva a un bucle Los Bares ↔ La Falla (7 minutos siguiendo a Fran), hay NPC apilados que encajan al jugador tras el Mini Rioja y el marcador sale cortado («FRA»).
   - La flecha apunta al NPC que tiene el ingrediente, y si está en otra zona, a la salida correcta y nada más.
   - Ningún NPC de Paellas comparte casilla ni bloquea un paso.
   - Prueba automática: completar los 6 ingredientes y cocinar.
5. **Prioridad de la A cuando hay varias cosas cerca:** amigo del grupo > objetivo del minijuego (garrafas) > NPC secundario > objeto o decorado (banco, piscina). Hoy «A: BANCO» tapa las garrafas, «A: CAMARERA» tapa a Alvarito y «A: PISCINA» tapa a Joseja.
6. **Cámara:** el protagonista se queda fuera de pantalla al oeste en el camino sur de Los Bares, y sigue así tras recargar. La cámara siempre lo sigue. Cuando quede tapado por un árbol, una casa o el HUD, dibuja su silueta encima. Con seguidores apilados, que el protagonista se distinga (por ejemplo, un marcador pequeño encima).
7. **Las 02:00 y el Teu Lloc:** Muse no consiguió entrar físicamente al local tras la votación. A las 02:00, que la noche lleve sola al Teu Lloc con un fundido (o, como mínimo, que la entrada sea evidente y la flecha no cambie de sentido).

## Bloque 2 — Combate y retos

8. **Combate:**
   - Que se vean los usos que quedan de Respirar (por ejemplo, «RESPIRAR ×2»).
   - Explica las flechas de eficacia ▲/=/▼ la primera vez que salen.
   - Revisa la varianza: Villa pegó 35 a Gregor con 65/100. Que ningún golpe normal quite más de ~25 % de la Paciencia máxima.
   - Mantén el balance acordado (Alvarito ~80 %, rivales normales 65-74 %, los duros ~58 %) y dame los números de la simulación.
9. **Tiempos de Rajarse:**
   - Rimas de 6 a 10 s.
   - La historia de Juan de 7 a 12 s.
   - En todos, el cronómetro se para mientras sale el acierto o el fallo.
   - La historia de Juan dice «3 aciertos para ganar» pero acabó con 2 preguntas: arréglalo para que siempre haya preguntas suficientes.
   - Las preguntas del tipo «¿Y dónde era eso?» tienen que dejar claro si lo dijo o no; la regla está en `docs/rajarse.md`.
10. **El bebé de Joseja:** la petición más grande, junto al bebé, y que el primer llanto no llegue antes de que el jugador haya podido ver la primera petición.
11. **Truc en vertical:**
    - Las cajas de señas no tapan cartas ni mesa.
    - El marcador tras un «Falta querido» se tiene que entender (salió «NOSOTROS 0 · ELLOS 0 1»).
12. **Bus fallero:**
    - Junto a las garrafas hechas, la A las recoge.
    - El aviso «A: GARRAFA» solo sale cerca de ellas.
    - En la guerra de cosas, el sprite grande no tapa el pasillo.
13. **El gato del barrio** cura pero cuesta 2 min sin avisar. Déjalo así, pero que el diálogo lo diga («Os quedáis 2 minutos mirándolo»).

## Bloque 3 — Vertical y textos

14. **Minijuegos apaisados en vertical** (Futbolín, Gran Premi, Aparcar i20, Media) quedan como una franja diminuta. Elige una de estas dos y explícame cuál:
    - escalarlos para que ocupen el ancho con controles debajo;
    - o pedir girar el móvil con un aviso, solo en esos.
    En Gran Premi y el i20, añade una opción «acelerar solo» en táctil para poder girar con una mano.
15. **Acentos rotos en mayúsculas:** «FUTBOLíN», «DIFiCIL», «Masclet» con la à cortada. Revisa la fuente y la conversión a mayúsculas en todo el modo noche y los minijuegos.
16. **Textos cortados en vertical**, uno por uno (sección 3 del informe):
    - «BAJADOS 2/9» bajo los iconos.
    - «B: PAUSA» cortado en combate.
    - Primera línea de diálogo tapada por el HUD.
    - Retrato de Santi cortado.
    - Lista de ataques que solo enseña 3.
    - Nombres cortados en Las Rondas.
    - «A: FU» y «JOE» cortados por el aviso de zona.
    - «PROHIBIDO PISAR» tapado por el HUD.
    - «B: Móvil» dentro de la caja de objetivo en Paellas.
17. **Pasos que parecen abiertos y no lo son:** coches, contenedores, bancos, árboles y el poste del cartel del Chalet de Juan. Que se vea que bloquean, o que no bloqueen.
18. **Diálogos:** mete en `src/data` las propuestas ★ de la sección 6 que encajen. Respeta las reglas de contenido de CLAUDE.md.
19. **«TABACOS HUMONNOS»** y «¿Quiele Whisky?»: no los toques, pásame en el resumen si son intencionados o erratas, que lo decido yo.

## Al terminar

Actualiza la guía «Cómo se juega»:
- hablar con los del grupo cuesta 7 min; con el resto, nada;
- el lobo sale desde las 23:00;
- qué pasa si alguien se raja.

Escribe `docs/noche-qa3.md` con:
- qué has arreglado y con qué prueba;
- los números de balance;
- lo que no has tocado y por qué;
- la lista de cosas que Alex tiene que comprobar en su móvil en vertical con el dedo.

Pásame un resumen corto.
