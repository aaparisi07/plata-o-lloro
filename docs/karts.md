# Gran Premi de Marxalenes (carreras de coches)

Sustituye al karting de flotadores del menú de MINIJUEGOS (la KartScene de flotadores se queda solo para Asturias en la rama modo-historia). Es una carrera de coches **vista desde arriba**, sin objetos: gana el que mejor conduce y el que mejor lleva las manías de su coche.

## 1. El circuito
- Un circuito grande, mucho más que la pantalla: **la cámara sigue a tu coche**. Carretera ancha (caben 3 coches de lado), con **rectas largas, curvas abiertas rápidas, curvas cerradas de horquilla y una chicane**.
- Fuera del asfalto: piano (rojo y blanco, se puede pisar sin perder), hierba (frena bastante) y grava en las escapatorias (frena mucho). Muros de neumáticos en los bordes: no se atraviesan, chocar te para.
- Gráfico: una sola imagen grande del circuito hecha con Copilot (ver prompts). Code saca de ella el mapa de superficies (asfalto, piano, hierba, grava, muro) por colores, y pone a mano los puntos de control de cada vuelta, la línea de meta y la parrilla.
- Minimapa en una esquina con los puntos de todos los coches.

## 2. Cómo se conduce
- **Despacio:** los coches van bastante lentos (más de paseo que de Fórmula 1), para disfrutar del recorrido y que cueste poco no perder el control. Las diferencias de velocidad entre coches son pequeñas; lo que decide son las manías y frenar bien.
- **Acelera solo NO**: ▲ o A acelera, ▼ o B frena y marcha atrás, ◀ ▶ giran. En el móvil, la cruceta y los botones de siempre.
- El giro depende de la velocidad: a tope gira menos, así que hay que frenar antes de las curvas cerradas.
- Los coches **chocan entre sí** pero no se rompen ni se atraviesan: se empujan un poco y siguen.
- Sin objetos, sin plátanos, sin turbos.

## 3. La sesión
1. **Vuelta de calentamiento:** una vuelta tranquila (sin tiempo) para aprender el circuito. Los rivales van despacio detrás de ti. Se puede saltar con B.
2. **Clasificación:** una vuelta lanzada contra el reloj. Tu tiempo decide tu puesto en la **parrilla**; los de los rivales salen de su IA con algo de azar.
3. **Carrera a 3 vueltas:** salida con el semáforo (5 luces que se encienden y se apagan de golpe; si sales antes, «¡Salida nula!» y +3 s). **Marcador en directo** con las posiciones y la diferencia con el de delante, vuelta X/3 y tu mejor vuelta.
4. **Podio** con los 3 primeros y frase de cada uno. Récord: mejor vuelta y mejor puesto.

## 4. Los coches (cada uno con su manía)
Tres números por coche (1-5): **velocidad punta**, **aceleración** y **agarre**. Y una manía.

| Quién | Coche | Vel. | Acel. | Agarre | Manía |
|---|---|---|---|---|---|
| Joseja | Monovolumen de padre (con la silla del bebé) | 2 | 2 | 4 | Pesado: en los choques empuja a todos y casi no se mueve. Si va dormido el crío, de vez en cuando frena solo: «¡Que se despierta!». |
| Félix | El Toreto (pequeño) | 2 | 3 | 5 | Lento pero **nunca se sale**: la hierba y la grava casi no le frenan. «Ñah, yo voy a mi ritmo.» |
| Cis | Eléctrico blanco | 5 | 5 | 3 | Rapidísimo, pero la **batería** baja mucho a tope. Si se queda sin batería va al 40 % hasta que entra a cargar en el **punto de carga** del box (parada de 3 s). |
| Juan | Civic blanco | 2 | 2 | 3 | Dice que tiene muchos caballos («¿Tú sabes cuántos CV tiene esto?»), pero va lento. Compensa: frena muy tarde sin salirse (buen agarre al frenar). |
| Alvarito | Berlina negra (BMW) | 5 | 4 | 3 | Rápido. De vez en cuando **se para** (avería) y viene **la grúa roja de Mapfre**: 4 s parado. Lleva la pantalla puesta: «Espera, que estoy cambiando la canción». |
| Gregor | El i20 azul | 4 | 4 | 4 | Equilibrado y con calma: nunca choca contra los rivales (la IA los esquiva). Pero también **se para** de vez en cuando y viene la grúa de Mapfre. «Mi i20…» |
| Alex | Coche de alquiler gris (de los viajes de curro) | 3 | 3 | 4 | El organizador: **la línea ideal** (unas marcas en el suelo, solo para él) le enseña por dónde ir y cuándo frenar. «Lo tengo todo planeado.» |
| Ra | La furgoneta del equipo de benjamines | 3 | 4 | 2 | Buena salida (acelera como nadie en la parrilla) pero patina en curva. Grita a los de delante: el coche que tiene justo delante a veces se aparta («¡Aparta, que soy el míster!»). |
| Villa | Coche tuneado morado, con altavoces | 4 | 3 | 3 | Si va cerca de otro coche, el reguetón le «rebufa»: +10 % de velocidad detrás de alguien (rebufo más fuerte que el normal). Rima al adelantar. |
| Marz (secreto) | Negro con lunas tintadas | 4 | 4 | 4 | «Tú no me has visto»: **no sale en el marcador ni en el minimapa** hasta la última vuelta. Solo si está desbloqueado. |
| Javi | (no corre) | | | | Javi no aparece en la parrilla. Si lo eliges, «Javi no ha contestado» y te deja elegir otro. Al acabar la carrera, a veces sale en el podio diciendo «¿Ya ha acabado?». |

Los números y las manías van en `src/data/carrera.json` para poder ajustarlos.

## 5. Gráficos (Copilot) y sonido
- Copilot: los 10 coches vistos desde arriba, la imagen grande del circuito, la decoración (gradas, boxes, punto de carga, grúa, semáforo, bandera, podio) y la pantalla del podio. Prompts en el chat del 23/12.
- Sonido: el pack chiptune que ya hay (motor = un tono que sube con la velocidad, frenazo, choque, semáforo, bandera a cuadros). Música original, nada con derechos.

## 6. Cómo está hecho
- **Lógica:** `src/systems/carrera.js`, sin Phaser. La usan igual la escena (`src/scenes/CarreraScene.js`) y el simulador (`npm run sim:carrera`). Números, frases y textos: `src/data/carrera.json`.
- **Escala:** `circuito.png` a ×2 (3072×2048 unidades; la pantalla mide 320 de ancho) y los coches a 0,4: el más ancho queda en 26 unidades.
- **Ancho de la pista:** el dibujo original tenía 28 px en la horquilla de abajo a la izquierda, 34 en la chicane y 30 en la calle del pueblo (un tejado se metía en el asfalto), y no cabían 3 coches. `assets_src/minis/carrera/ensanchar.py` abre esos tramos partiendo de `circuito_original.png`, que no se toca. Ahora el tramo más estrecho tiene 44 px (88 unidades): 3 coches de los anchos (78) y margen, más los pianos, que también se pisan. La media es de 58 px.
- **Superficies:** `assets_src/minis/carrera/superficies.py` saca de los colores `superficies.png` (gris = código × 30: 0 hierba, 1 asfalto, 2 piano, 3 grava, 4 neumáticos, 5 no se pisa, 6 boxes, 7 acera), la línea central y la línea ideal. Si cambia el circuito: `ensanchar.py` (si hace falta) y luego `superficies.py`.
- **Atajos y atascos:** hay 17 controles en orden por vuelta; si te saltas uno, el comisario te devuelve a la pista. Contra un muro el coche se va girando y separando solo, y si pasas 2 s sin moverte también te recoge el comisario.
- **Ayudas para el dedo (solo tu coche):** al soltar la cruceta se endereza con la carretera, y girando no se cruza de más (`fisica.ayuda` y `fisica.cruzado`).
- **Calentamiento:** se salta con B en la tarjeta o, ya en marcha, manteniendo B con el coche parado (B es también el freno).

### Dificultad
`npm run sim:carrera -- 45` juega con un jugador simulado que usa los mismos botones, contra 5 rivales al azar y con todos los coches por turnos:

| Jugador | Podio | Gana | Puesto medio | Mejor vuelta |
|---|---|---|---|---|
| Torpe (40 carreras) | 0 % | 0 % | 5,7 | 1:29.9 |
| Normal (90 carreras) | 56 % | 10 % | 3,3 | 1:20.4 |
| Bueno (40 carreras) | 95 % | 73 % | 1,4 | 1:13.0 |

Para hacerlo más fácil o más difícil: `ia.nivel` (lo rápido que van los rivales; bajar los dos números 0,02 sube el podio del normal unos 15 puntos) e `ia.goma` (cuánto afloja el que va muy por delante de ti).
