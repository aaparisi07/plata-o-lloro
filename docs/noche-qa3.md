# La Noche: tercera pasada de Muse, resuelta

Informe de partida: `docs/revisiones/QA_NOCHE_3.md`. Encargo: `docs/prompt-qa3-noche.md`. Las pruebas `q1`…`q18` están en
`scripts/prueba_bloqueos.mjs` (`npm run prueba:bloqueos -- solo=q3,q4`).

## Qué está arreglado y con qué prueba

| Punto | Qué | Prueba |
|---|---|---|
| 1 | Rajarse: marcador final y luego un mensaje que dice a dónde vuelve, BAJADOS y que la plata del pique te la quedas | q1 |
| 2 | Regla común de pantallas finales, `src/systems/pantallaFinal.js`: 1 s sin hacer caso a la A, hay que soltarla, y «A: seguir» solo cuando ya vale | q2, u8 |
| 3 | Pesca: tocar un pez lo pesca, el marcado brilla, el anzuelo lo sigue y Gregor hace pausas | q3, n14 |
| 4 | Paellas: la flecha va a quien tiene el ingrediente o a la salida correcta; nadie comparte casilla ni corta un paso | q4 (coge los 6 a pie y cocina), n9 |
| 5 | La A: grupo > objetivo del minijuego > resto de la gente > cosas | q5 |
| 6 | Cámara con margen en los bordes, silueta si te tapa algo y triángulo si llevas a los tuyos encima | q6 |
| 7 | A las 02:00, votado el bar, la noche os lleva sola con un fundido | q7 |
| 8 | «RESPIRAR ×2», ▲ = ▼ explicadas una vez, ningún golpe normal pasa del 25 % | q8, b3 |
| 9 | Rimas 10 s, historia de Juan 12 s, el reloj se para con cada acierto o fallo, siempre salen las 3 preguntas y acaban en «¿Me lo has dicho?» | q9, n16 |
| 10 | El bebé: petición enorme y a su lado, y 7 s para la primera | q10 |
| 11 | Truc: señas en corto que no tapan nada; marcador con PIEDRAS y CAMAS separadas | q11 |
| 12 | Bus: la A recoge las garrafas y el pasillo queda libre en la guerra de cosas | q12 |
| 13 | El gato avisa de los 2 minutos | q13 |
| 14 | Vertical: ver abajo. «Acelerar solo» en la pausa del Gran Premi y del i20 | q14 |
| 15 | Mayúsculas con tilde dibujadas para la fuente (`scripts/fuente_enye.py`) | q15 |
| 16 | «B: PAUSA» del combate, más grande y entero. Lo demás de la lista, mirado uno a uno en 540×1171 y con `revisar:textos` en tres tamaños | q16 |
| 17 | Árboles, palmeras, farolas y motos estaban dibujados entre media casilla y una entera a la derecha de la que bloqueaban. Ahora coinciden, llevan sombra en el pie y, si chocas, tiemblan. El poste del Chalet va clavado en el seto | q17, `revisar:mapa` |
| 18 | Las diez frases ★ | q18 |

**Punto 14, la elección:** escalar al ancho con los controles debajo, sin pedir que se gire el móvil. Los juegos ya
ocupaban el ancho si se abrían en vertical; la franja salía al girar el móvil con el juego abierto. Ahora el tamaño se
rehace al girar, y la mesa del futbolín se estira a lo alto.

## Números

Combates (jugador normal que no se sabe las eficacias, 3000 por casilla, rival como primero de la noche):

| Alex | Alvarito | Ra | Villa | Juan | Cis | Joseja | Gregor | Javi | Félix |
|---|---|---|---|---|---|---|---|---|---|
| 67 % | 80 % | 70 % | 69 % | 69 % | 56 % | 56 % | 70 % | 69 % | 57 % |

Con tres amigos se gana entre el 53 y el 71 %, y con seis, entre el 79 y el 91 %.

Golpe normal máximo: 25 de 100. El que va con el especial del rival (Alex, Juan, Gregor) puede llegar a 35.

Rajarse (gana el jugador normal, 4000 por reto): pesca 69 % tocando y 63 % con cruceta, Ra 65, Alex 68, Villa 70,
Juan 65, Alvarito 67, Joseja 70, Félix 62, Cis 67. Media 67 %.

La noche entera: un jugador que pulsa al azar gana el 0 %, uno normal el 35 % y uno bueno el 100 %.

## Lo que no se ha tocado, y por qué

- **Alvarito vuelve al Chino Carpa, no al Mini Rioja:** es su sitio en el mapa. El mensaje dice el de verdad.
- **La lista de ataques enseña 3** porque cada personaje tiene 3. No falta ninguno.
- **La frase ★ de Cis** hablaba del hospital, y CLAUDE.md lo deja fuera. Entra cambiada: «Salgo de currar y entro en la
  falla. Mi vida es un turno de noche con petardos.»
- **«TABACOS HUMONNOS» y «¿Quiele Whisky?»:** sin tocar, lo decide Alex. El primero va dibujado en la imagen del estanco
  (`public/assets/edificios/estanco.png`); el segundo es la frase de Santi en `src/data/npcs.json`.
- **Girar el móvil a mitad de un minijuego o de un combate** no lo recoloca en el momento, para no perder la partida: se
  arregla en la siguiente pantalla.

## Para comprobar en el móvil, en vertical y con el dedo

Las pruebas simulan el dedo en un navegador de ordenador. Esto solo se sabe con el móvil en la mano:

1. La pesca: tocar los peces, y ver si se gana más o menos la mitad de las veces.
2. Gran Premi y i20 con «Acelerar solo» puesto (B > pausa), con una sola mano. Y sin él, A y cruceta con dos dedos.
3. Girar el móvil en el mapa y en el menú, y volver a ponerlo recto: que no quede en franja.
4. El futbolín en vertical: que la mesa alargada se juegue bien.
5. Que se rajen y perder: ¿se entiende el mensaje?
6. El Monster machacando con el pulgar: que la pantalla final no se salte.
7. Una noche de paellas entera siguiendo solo la flecha.
8. Llegar a las 02:00 y ver el viaje al bar.
9. Andar entre árboles, farolas y coches: que solo choques donde parece.
10. Leer «FUTBOLÍN», «DIFÍCIL» y «MASCLETÀ» sin acentos raros.
