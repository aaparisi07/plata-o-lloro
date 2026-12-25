# Aventura: los tres fallos de la batería (25/12)

En el repaso general del 24/12 pasaban todas las pruebas. Después de los QA de los tramos 1 y 2 (y de los atlas)
fallaban tres. Se buscó con `git bisect` el commit que rompía cada una: las tres eran **fallos de las pruebas**, no
del juego. El juego hacía lo que tenía que hacer; el jugador de prueba seguía jugando como antes de los cambios.

| Prueba | Qué pasaba | Commit que lo destapa | Qué era | Arreglo |
|---|---|---|---|---|
| `recorrido_breslavia.cjs` | «demasiados pasos hacia (19,31)» | 6e108db (puertas desde la casilla de delante, QA tramo 1) | Pisar una puerta hacia dentro ya la cruza. En la salida del Rynek eso abre la pregunta y la mochila de la vuelta, sin cambiar de mapa, y `J.anda` seguía esperando un cambio de mapa. | `J.anda`: si la puerta abre algo, ya ha llegado. |
| `recorrido_liga.cjs` | no compra las Llimones | 4aeaa0a (tienda con «¿Cuántas?» y «¿Seguro?», QA tramo 2) | La prueba compraba como en la tienda vieja (▶ y A). La tienda nueva le preguntaba cuántas, la prueba no contestaba y se iba sin comprar. | `J.compra(objeto, n)` compra como un jugador: cantidad, A, «Sí». |
| `recorrido_postjuego.cjs` | no acaba a tiempo | 4aeaa0a, y el autoguardado tras cada combate (e2b353b) | Sin Llimones no capturaba los legendarios y repetía hasta 8 veces cada uno. Y si tumbaba uno, «cargar la partida de antes» ya no servía: el juego se guarda solo al acabar cada combate. Ni la flecha de objetivo ni el autoguardado lo frenan (mismos fps y ms por paso que el 24/12). | `J.compra`; antes de cada legendario la prueba se queda una copia de la partida y la repone si lo tumba. En los combates, el jugador de prueba elige el ataque que más daño hace (no el de más potencia), como haría alguien que mira los tipos. |

## Pruebas nuevas
- `tiendas.cjs`: en las 12 tiendas (9 estancos, el mercadillo de Breslavia, Palma y la recepción de la Liga) compra
  3 del primer objeto, dice «No» a uno y compra 12 del tercero, y mira que la plata baja justo lo que toca.
- `npcs_tapan.cjs`: carga todos los mapas al principio de la partida y con 8 medallas. Con los NPCs y carteles que
  se ven, mira que nadie esté encima o delante de una puerta y que no dejen sin paso casillas a las que sin ellos se
  llega (menos en el puzle de las pasarelas de Gregor, que es así a propósito). Ningún vecino nuevo tapa nada.
