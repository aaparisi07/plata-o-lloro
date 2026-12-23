# Bugs y mejoras de la Aventura pendientes
Apuntados por Alex mientras juega. Se pasan juntos al chat de la Aventura en la siguiente tanda.

- [x] **HECHO** · **Aprender un ataque con 4 ya aprendidos (23/12):** sale el "¿estás seguro?", pero no se ve qué hace el ataque nuevo ni los que ya tiene. Al elegir cuál olvidar, que salga la ficha de cada ataque: tipo, potencia, precisión, PP y una línea con lo que hace. Así se puede comparar el nuevo con el que vas a olvidar y decidir si vale la pena.
  - Hecho: en las preguntas de aprender sale arriba la ficha del ataque nuevo (tipo, potencia, precisión, PP y qué hace). Al elegir cuál olvidar sale debajo la del que tengas marcado, y cambia al mover el cursor. Prueba: `scripts/pruebas/aprender_ataque.cjs`.
  - No hay MT ni nada parecido en la Aventura: los ataques solo se aprenden al subir de nivel, así que no había otro sitio donde ponerlo.
- [x] **HECHO** · **Descripción de todos los ataques (23/12):** los 62 ataques de `ataques_bichos.json` ya tenían su línea. 26 no decían lo que hace su efecto (quemar, paralizar, bajar defensa, curarse…) y se han reescrito para que lo digan.
