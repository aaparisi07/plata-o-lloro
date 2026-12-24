# Bugs y mejoras de la Aventura pendientes
Apuntados por Alex mientras juega. Se pasan juntos al chat de la Aventura en la siguiente tanda.

- [x] **HECHO** · **Aprender un ataque con 4 ya aprendidos (23/12):** sale el "¿estás seguro?", pero no se ve qué hace el ataque nuevo ni los que ya tiene. Al elegir cuál olvidar, que salga la ficha de cada ataque: tipo, potencia, precisión, PP y una línea con lo que hace. Así se puede comparar el nuevo con el que vas a olvidar y decidir si vale la pena.
  - Hecho: en las preguntas de aprender sale arriba la ficha del ataque nuevo (tipo, potencia, precisión, PP y qué hace). Al elegir cuál olvidar sale debajo la del que tengas marcado, y cambia al mover el cursor. Prueba: `scripts/pruebas/aprender_ataque.cjs`.
  - No hay MT ni nada parecido en la Aventura: los ataques solo se aprenden al subir de nivel, así que no había otro sitio donde ponerlo.
- [x] **HECHO** · **Descripción de todos los ataques (23/12):** los 62 ataques de `ataques_bichos.json` ya tenían su línea. 26 no decían lo que hace su efecto (quemar, paralizar, bajar defensa, curarse…) y se han reescrito para que lo digan.

## Del tramo 1 de Muse (24/12, a medias; el informe completo llega después)
- **[Alta] Marz casi imposible de pillar en su gimnasio.** Solo cuenta si estás en la casilla de al lado, mirándole, y pulsas A en los 2 s que se ve (cada 4,6 s). Como invisible no ocupa casilla (`actorAt` lo ignora si no se ve), puedes pisar su sitio, y cuando aparece estás encima y la A no le encuentra. Arreglo: su casilla bloquea siempre, aunque no se vea. Al verse, A vale desde cualquier casilla pegada a él (o encima), mires a donde mires. Que se vea 3 s, con un «¡A!» sobre él. Y que el último tramo, tras las antorchas, diga claro qué hacer.
- **[Media] El objetivo inicial te manda al «casal de la falla»**, pero el edificio con ese rótulo está cerrado («con 7 medallas») y el casal útil es otro con el rótulo tapado.
- **[Media] Se puede entrar en el gimnasio sin ningún bicho**, antes de elegir inicial.
- **[Media] La tienda compró una Taronja sin confirmación** al avanzar el diálogo con A. Tiene que pedir «¿Cuántas?» y «¿Seguro?», ignorando la A del principio (como los finales de la Noche).
- **[Baja] Al recargar, el título marca LA NOCHE en vez de HISTORIA** cuando vienes de la Aventura.
- **[Equilibrio] El primer combate contra Fredy:** su Anguileta Nv5 quita 12-14 de 20 PS por golpe, y se perdió con Brasilla usando 2 Horchatas. Si es la regla de siempre (el primer rival se puede perder), que sea más blando o que avise. Revisar con la sim.
