# Prompt urgente 2 para el chat de la Noche (antes de rajarse)
```
Tarea URGENTE en la rama main (git pull --rebase antes). Va ANTES que docs/prompt-rajarse.md: esta noche lo juega el grupo. Commits pequeños en español y despliega en la raíz al acabar cada punto. No toques modo-historia.

El informe final del tester está en docs/revisiones/muse-alex-final-23-12.md (sustituye al provisional). Muchos puntos ya los arreglaste en la tarea urgente; aquí van solo los bloqueos nuevos. Para cada uno: reprodúcelo con una prueba automática en el iPhone 13 simulado (que falle), arréglalo y comprueba que pasa. Súmalas a npm run prueba:bloqueos.

1. TRUC, ENVIT FALTA ATASCADO (1.21): Alex+Alvarito contra Villa+Ra; Alex envida (obligado por su manía) y Villa responde «¡La falta!». Con QUIERO / NO QUIERO en pantalla no responde nada (Enter, tocar los botones, A táctil, Espacio) y Alvarito repite «¡Quiere el envit, que ligo!». Revisa todas las respuestas a envit/torno/falta y truc/retruc/quatre/joc fora, con y sin manías obligadas, en vertical.
2. PACK DEL TINDER (1.20 y 2.8): contra Villa dice «Esto no es para ti», no hace nada y no se gasta. Contra otro, primero sale «¡Es súper eficaz!» y luego que no vale. Cómo tiene que ir: se usa contra Villa como rival; le enseñas un match, súper eficaz (×2 de daño ese turno) y se gasta. Contra otro rival sale el aviso ANTES de nada, no gasta el objeto ni el turno. Actualiza su texto en el estanco para que lo diga así.
3. PAELLAS, LAS CAÑAS (1.22): la barra de CAÑAS se vacía durante el propio diálogo de Fu, antes de poder moverte, y el árbol y el contenedor al este del Rioja cortan la ruta directa. La barra empieza al cerrar el diálogo, aguanta un recorrido normal andando sin prisa (pruébalo con la sim y el camino más corto) y la ruta está libre. Si de todas formas se caen, vuelves a por más a la barra sin repetir el diálogo entero.
4. BUS FALLERO (1.23): la fila de seguidores se amontona encima de las garrafas y en la subida al bus; que se puedan atravesar también aquí, como en el mapa. La puerta del bus, bien marcada: felpudo, flecha y «SUBIR» al ponerte delante.
5. GRAN PREMI AL ENTRAR (1.24): unos 5 s en negro al entrar; pon una pantalla de carga con barra o porcentaje (o precarga los gráficos antes). Y en el calentamiento el texto dice «B: saltarla», pero B frena: que el texto diga cómo se salta de verdad.
6. DOS COSAS A LA VEZ EN EL MÓVIL (1.24): en el i20 y en el Gran Premi hace falta acelerar y girar a la vez. Comprueba con dos dedos simulados (dos toques a la vez en la cruceta y en A) que funciona en el iPhone. Además, en la cruceta táctil, las diagonales (▲◀, ▲▶, ▼◀, ▼▶) aceleran o frenan y giran a la vez, para que se pueda con un solo dedo.
7. LAS RONDAS (1.25): las flechas ◀ ▶ ▲ ▼ no cambian el número de la apuesta y tocar el 0 con el cursor en el 1 confirmó el 1. Comprueba que tras tu arreglo anterior va bien con flechas, toque y A. Y «1 ganadas» → «1 ganada» (en la pantalla final y en el menú de récords; revisa los plurales de todos los récords).
8. A ENCOLADA EN LAS PANTALLAS FINALES (1.8 y 1.26): si sigues pulsando A mientras juegas, la pantalla final del minijuego se salta y entras en la siguiente partida. En las pantallas finales de todos los minijuegos, ignora A durante 1 s y solo después acepta la A.

Al acabar, dame un resumen muy breve punto por punto.
```
