# Bugs y mejoras de la Aventura pendientes
Apuntados por Alex mientras juega. Se pasan juntos al chat de la Aventura en la siguiente tanda.

- [x] **HECHO** · **Aprender un ataque con 4 ya aprendidos (23/12):** sale el "¿estás seguro?", pero no se ve qué hace el ataque nuevo ni los que ya tiene. Al elegir cuál olvidar, que salga la ficha de cada ataque: tipo, potencia, precisión, PP y una línea con lo que hace. Así se puede comparar el nuevo con el que vas a olvidar y decidir si vale la pena.
  - Hecho: en las preguntas de aprender sale arriba la ficha del ataque nuevo (tipo, potencia, precisión, PP y qué hace). Al elegir cuál olvidar sale debajo la del que tengas marcado, y cambia al mover el cursor. Prueba: `scripts/pruebas/aprender_ataque.cjs`.
  - No hay MT ni nada parecido en la Aventura: los ataques solo se aprenden al subir de nivel, así que no había otro sitio donde ponerlo.
- [x] **HECHO** · **Descripción de todos los ataques (23/12):** los 62 ataques de `ataques_bichos.json` ya tenían su línea. 26 no decían lo que hace su efecto (quemar, paralizar, bajar defensa, curarse…) y se han reescrito para que lo digan.

## Del tramo 1 de Muse (24/12, a medias; el informe completo llega después)
- **[Media, claridad] Marz en su gimnasio.** A Alex le funciona bien: hay que alejarse y volver a buscarle en las sombras, y a la tercera se desbloquea. Muse no lo supo ver en una hora, así que falta explicarlo. Que el cartel de la entrada o el primer entrenador dé la pista («Si no le pillas, aléjate y vuelve a buscarle en la oscuridad»). Mejora pequeña: su casilla bloquea aunque no se vea, para no poder pisarla y quedarte encima cuando aparece. Y que el último tramo, tras las antorchas, diga claro qué hacer.
- **[Media] El objetivo inicial te manda al «casal de la falla»**, pero el edificio con ese rótulo está cerrado («con 7 medallas») y el casal útil es otro con el rótulo tapado.
- **[Media] Se puede entrar en el gimnasio sin ningún bicho**, antes de elegir inicial.
- **[Media] La tienda compró una Taronja sin confirmación** al avanzar el diálogo con A. Tiene que pedir «¿Cuántas?» y «¿Seguro?», ignorando la A del principio (como los finales de la Noche).
- **[Baja] Al recargar, el título marca LA NOCHE en vez de HISTORIA** cuando vienes de la Aventura.
- **[Equilibrio] El primer combate contra Fredy:** su Anguileta Nv5 quita 12-14 de 20 PS por golpe, y se perdió con Brasilla usando 2 Horchatas. Si es la regla de siempre (el primer rival se puede perder), que sea más blando o que avise. Revisar con la sim.

## Rediseño del gimnasio de Marz (idea de Alex, 24/12, por cerrar)
Cambiar el puzle de "pillar a Marz" por un gimnasio **completamente a oscuras que se va iluminando al ganar a los entrenadores** (estilo el gimnasio de Pueblo Azuliza en Esmeralda, solo como idea de mecánica: nada de sus nombres ni gráficos).
- Empiezas con un círculo de luz muy pequeño (1 casilla). Hay 3 entrenadores escondidos en el laberinto, que te retan al verte.
- Cada entrenador que ganas agranda tu círculo de luz y enciende antorchas de un tramo. Al ganar al tercero, se ve el camino hasta Marz.
- Marz se queda con su toque "Tú no me has visto": se le ve aparecer y desaparecer de fondo mientras recorres el gimnasio, con frases suyas, pero ya no hay que pillarle. Te espera al final.
- Con pausa en B, "Reiniciar la sala" y estado guardado, como el resto.
- **Entrenadores (decidido):** 3. Se quedan el Fallero despistado (Ninotet 6) y la Fallera de cartón (Fumet 6, Ninotet 7), y se añade un tercero, el **Ninot sin cabeza** (Ninotet 7, Fumet 8), que es el último antes de Marz. Su muñeco ya está: `sprites/personajes32/clase_ninot_sin_cabeza.png` (96×128, filas abajo/izquierda/derecha/arriba como los demás).
