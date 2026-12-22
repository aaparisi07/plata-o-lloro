# Pendiente (para el 23/12): rehacer el futbolín de la noche

Prompt para Code (rama main):

```
En el modo noche (rama main), rehaz el minijuego del futbolín (src/scenes/FutbolinScene.js y src/systems/futbolin.js): a Alex no le gusta el sistema actual de elegir CHUTAR/PASAR y la barra de tiempo. Hazlo como un futbolín de verdad, en tiempo real:
- Mesa vista desde arriba, horizontal, con las porterías a izquierda y derecha. Una pelota que se mueve sola y rebota en las bandas y en los muñecos (física simple: velocidad, rebote con algo de aleatoriedad en el ángulo, un poco de rozamiento y velocidad mínima para que nunca se pare del todo; si se queda atascada, saque desde el centro).
- Tú controlas tus barras moviéndolas solo en el eje vertical (arriba/abajo con la cruceta o arrastrando el dedo en el móvil): todas tus barras se mueven a la vez, como cuando agarras dos barras. Cada barra tiene sus muñecos (portero 1, defensa 2, delantero 3, por ejemplo). Pulsando A todas tus barras dan un golpe (giro rápido) que dispara la pelota si está tocando un muñeco tuyo; si no pulsas, la pelota rebota en el muñeco sin fuerza.
- El rival lo lleva la IA: sigue la pelota en vertical con un retraso y un error según la dificultad (que sea un pique, ni imposible ni tonto), y golpea cuando la tiene cerca.
- Gol si la pelota entra en la portería; marcador arriba, se juega a 5 goles (o el número que ya hubiera en futbolin.json). Tras cada gol, saque desde el centro hacia el que lo ha encajado.
- Mantén lo que ya había alrededor: quién juega (2 contra 2 con Borja en la carpa), las frases de pique (goalBanter / Bubbles), los sonidos nuevos (sfx/golpe al golpear, sfx/exclamacion en el gol, jingle de victoria) y el onEnd({ win, score }) con el que se llama, para que el resto de la noche no cambie. Los muñecos pueden ser rectángulos con los colores de cada equipo y una cabecita; si encaja, pon la cara del personaje en el delantero.
- Números (velocidades, tamaño de portería, error de la IA) en futbolin.json, no en el código.
Pruébalo en el móvil (táctil) y con teclado, que se pueda ganar y perder, y despliega en la raíz con una captura en el móvil.
```
