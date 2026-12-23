# Prompts para Code: rajarse y sin zoom

## Chat de la Noche (rama main)
```
Tarea en la rama main (git pull --rebase antes). Hazla cuando acabes lo que tienes en marcha (la revisión del amigo y docs/prompt-gp2-truc.md). Commits pequeños en español y despliega en la raíz al acabar cada parte. No toques modo-historia.

=== PARTE A (primero, es corta): NADA DE ZOOM EN NINGUNA PANTALLA ===
Jugando a los karts en el iPhone, la página se ha ampliado de golpe y no se podía volver. Norma para todo el juego, presente y futuro (docs/rajarse.md §12):
1. index.html: <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">.
2. CSS en html, body y el canvas: touch-action: none; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent. Las cajas de texto (<input>, por ejemplo la de Pasapalabra) siguen con letra de 16 px y sí aceptan toques.
3. src/systems/sinZoom.js, activado en main.js: bloquea gesturestart, gesturechange y gestureend (Safari), el doble toque (dos touchend en menos de 350 ms fuera de un input), dblclick, el touchmove con más de un dedo, la rueda con Control (zoom del trackpad) y Control/Cmd con + − 0. Las flechas, el espacio, AvPág y RePág no pueden mover la página.
4. Añádelo a CLAUDE.md, en "Forma de trabajar": "Ninguna pantalla puede hacer zoom ni mover la página: todo juego nuevo pasa por src/systems/sinZoom.js."
5. Prueba automática en el iPhone 13 simulado: doble toque y pellizco en el mapa, en los karts y en el truc, y comprueba que la escala visual sigue en 1 (window.visualViewport.scale).

=== PARTE B: RAJARSE (docs/rajarse.md, léelo entero) ===
Cuando alguien te sigue en la noche, a mitad de camino puede intentar rajarse; si le ganas su minijuego sigue contigo, si no, se baja. Los gráficos están en public/assets/minis/rajarse/ (con README) y todo el contenido va en src/data/rajarse.json: reglas, frases, preguntas, tabla de animales, números del Monster, rimas, plantillas de Juan, valores de Félix, medicamentos.
6. REGLAS (§1): 30 % por persona y noche, como mucho una vez cada uno, nunca dos en el mismo tramo y a mitad de trayecto. Aviso con su frase, pantalla de reto con EMPEZAR; gana → sigue, pierde → se baja y vuelve a su sitio (se puede reclutar otra vez). Javi y Marz no se rajan.
7. Una escena por minijuego, usando el kit común de preguntas para Ra, Alex, Juan y Cis:
   - Gregor, pesca (§2)
   - Ra, ¿cuál es más rápido? (§3): parejas sacadas solas de la tabla, 2 fáciles (el doble o más) y 3 difíciles (10–25 % de diferencia), los "discutidos" solo en fáciles y los "en picado" con su nota.
   - Alex, Excel y Tricount (§4)
   - Villa, rimas en opción A (§5): comprueba con un script que cada correcta rima en consonante y cada trampa solo en asonante.
   - Juan, la historia (§6)
   - Alvarito, a ver quién se acaba antes el Monster (§7): machacar A con la barra de atragantarse; los gráficos nuevos (fondo_barra, mano_lata, lata_aplastada, eructo, sudor, mareo, glu, medidor) están en monster/.
   - Joseja, el bebé (§8)
   - Félix, despertarle (§9): con la comprobación de que siempre hay combinación de 3 que llega a 12.
   - Cis, ¿real o inventado? (§10): solo nombres, nada de para qué sirven; con el easter egg del Permatrago.
8. Que se puedan jugar sueltos desde MINIJUEGOS, en un apartado "Rajarse".
9. EQUILIBRIO: para cada minijuego, una sim con un jugador torpe, normal y bueno. Objetivo con el normal: ganar más o menos el 65 % de las veces (perderle a alguien tiene que doler, pero no ser lo normal). Pásame los números.
10. Pruébalo todo en el iPhone 13 simulado, actualiza docs/minijuegos.md y pásame una captura de cada minijuego en el móvil y otra del aviso de rajarse en la noche.

Al acabar, dame un resumen muy breve punto por punto.
```

## Chat de la Aventura (rama modo-historia)
```
Tarea en la rama modo-historia (git pull --rebase antes), cuando acabes lo que tengas en marcha. Commits pequeños en español y despliega en /historia/. No toques main.

NADA DE ZOOM EN NINGUNA PANTALLA. Jugando en el iPhone, la página se ha ampliado de golpe y no se podía volver. Norma para todo el juego, presente y futuro:
1. index.html (y el de /historia/ si es distinto): <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">.
2. CSS en html, body y el canvas: touch-action: none; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent. Las cajas de texto (<input>, como la del nombre) siguen con letra de 16 px y sí aceptan toques.
3. src/systems/sinZoom.js, activado en el arranque de la Aventura: bloquea gesturestart, gesturechange y gestureend (Safari), el doble toque (dos touchend en menos de 350 ms fuera de un input), dblclick, el touchmove con más de un dedo, la rueda con Control (zoom del trackpad) y Control/Cmd con + − 0. Las flechas, el espacio, AvPág y RePág no pueden mover la página. Si en main ya existe src/systems/sinZoom.js, usa el mismo código.
4. Añádelo a CLAUDE.md, en "Forma de trabajar": "Ninguna pantalla puede hacer zoom ni mover la página: todo juego nuevo pasa por src/systems/sinZoom.js."
5. Prueba automática en scripts/pruebas/ con el iPhone 13: doble toque y pellizco en el mapa, en un combate y en el minijuego de karts de Asturias, y comprueba que window.visualViewport.scale sigue en 1.

Al acabar, dame un resumen muy breve.
```
