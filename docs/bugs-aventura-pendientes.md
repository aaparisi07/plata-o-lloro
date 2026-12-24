# Bugs y mejoras de la Aventura pendientes
Apuntados por Alex mientras juega. Se pasan juntos al chat de la Aventura en la siguiente tanda.

- [x] **HECHO** · **Aprender un ataque con 4 ya aprendidos (23/12):** sale el "¿estás seguro?", pero no se ve qué hace el ataque nuevo ni los que ya tiene. Al elegir cuál olvidar, que salga la ficha de cada ataque: tipo, potencia, precisión, PP y una línea con lo que hace. Así se puede comparar el nuevo con el que vas a olvidar y decidir si vale la pena.
  - Hecho: en las preguntas de aprender sale arriba la ficha del ataque nuevo (tipo, potencia, precisión, PP y qué hace). Al elegir cuál olvidar sale debajo la del que tengas marcado, y cambia al mover el cursor. Prueba: `scripts/pruebas/aprender_ataque.cjs`.
  - No hay MT ni nada parecido en la Aventura: los ataques solo se aprenden al subir de nivel, así que no había otro sitio donde ponerlo.
- [x] **HECHO** · **Descripción de todos los ataques (23/12):** los 62 ataques de `ataques_bichos.json` ya tenían su línea. 26 no decían lo que hace su efecto (quemar, paralizar, bajar defensa, curarse…) y se han reescrito para que lo digan.

## Del tramo 1 de Muse (24/12, a medias; el informe completo llega después)
**Todo HECHO** (con el informe completo, `docs/revisiones/QA_AVENTURA_TRAMO_1.md`): ver «Tanda QA tramo 1» abajo. Prueba: `scripts/pruebas/qa_tramo1.cjs`.
- **[Media, claridad] Marz en su gimnasio.** A Alex le funciona bien: hay que alejarse y volver a buscarle en las sombras, y a la tercera se desbloquea. Muse no lo supo ver en una hora, así que falta explicarlo. Que el cartel de la entrada o el primer entrenador dé la pista («Si no le pillas, aléjate y vuelve a buscarle en la oscuridad»). Mejora pequeña: su casilla bloquea aunque no se vea, para no poder pisarla y quedarte encima cuando aparece. Y que el último tramo, tras las antorchas, diga claro qué hacer.
- **[Media] El objetivo inicial te manda al «casal de la falla»**, pero el edificio con ese rótulo está cerrado («con 7 medallas») y el casal útil es otro con el rótulo tapado.
- **[Media] Se puede entrar en el gimnasio sin ningún bicho**, antes de elegir inicial.
- **[Media] La tienda compró una Taronja sin confirmación** al avanzar el diálogo con A. Tiene que pedir «¿Cuántas?» y «¿Seguro?», ignorando la A del principio (como los finales de la Noche).
- **[Baja] Al recargar, el título marca LA NOCHE en vez de HISTORIA** cuando vienes de la Aventura.
- **[Equilibrio] El primer combate contra Fredy:** su Anguileta Nv5 quita 12-14 de 20 PS por golpe, y se perdió con Brasilla usando 2 Horchatas. Si es la regla de siempre (el primer rival se puede perder), que sea más blando o que avise. Revisar con la sim.

## [x] HECHO · Rediseño del gimnasio de Marz (idea de Alex, 24/12)
Hecho tal cual: ver `docs/aventura-gimnasios.md` (gimnasio 1). Prueba: `scripts/pruebas/marz_gimnasio.cjs`.

Cambiar el puzle de "pillar a Marz" por un gimnasio **completamente a oscuras que se va iluminando al ganar a los entrenadores** (estilo el gimnasio de Pueblo Azuliza en Esmeralda, solo como idea de mecánica: nada de sus nombres ni gráficos).
- Empiezas con un círculo de luz muy pequeño (1 casilla). Hay 3 entrenadores escondidos en el laberinto, que te retan al verte.
- Cada entrenador que ganas agranda tu círculo de luz y enciende antorchas de un tramo. Al ganar al tercero, se ve el camino hasta Marz.
- Marz se queda con su toque "Tú no me has visto": se le ve aparecer y desaparecer de fondo mientras recorres el gimnasio, con frases suyas, pero ya no hay que pillarle. Te espera al final.
- Con pausa en B, "Reiniciar la sala" y estado guardado, como el resto.
- **Entrenadores (decidido):** 3. Se quedan el Fallero despistado (Ninotet 6) y la Fallera de cartón (Fumet 6, Ninotet 7), y se añade un tercero, el **Ninot sin cabeza** (Ninotet 7, Fumet 8), que es el último antes de Marz. Su muñeco ya está: `sprites/personajes32/clase_ninot_sin_cabeza.png` (96×128, filas abajo/izquierda/derecha/arriba como los demás).

## Tanda QA tramo 1 (24/12): todo HECHO
Pruebas en el iPhone 13 simulado: `qa_tramo1.cjs` (puntos 2-5, 8-17 y 21), `marz_gimnasio.cjs` (1), `recorrido_acto1.cjs`.
- **Casal:** el del inicial se llama CASAL DE LA FALLA, con rótulo y flecha de objetivo; el cerrado lleva otro rótulo. Ningún gimnasio deja entrar sin bichos.
- **Tienda:** el dependiente abre el catálogo; comprar pasa siempre por «¿Cuántas?» y «¿Seguro?» (con «No» marcado), y la A se ignora 0,4 s al abrir cada pantalla.
- **Defectos seguros:** el título recuerda la última modalidad; SALIR viene con «No» y B cancela; las preguntas ignoran la A 0,4 s; el cursor del combate vuelve a LUCHAR.
- **Protagonista:** la hoja del prota era la misma en todas las direcciones; lo que confundía eran el fallero y la fallera de la Ruta 1, que usaban las hojas de los protas. Ahora llevan las suyas.
- **Destino y objetivo:** el grupo habla de Benicalap y luego de Burjassot y Paterna; el objetivo sale en la pausa, junto al móvil, del mismo sitio que los mensajes (`objetivo` en `grupo_chat.json`).
- **Iniciales:** cada carta enseña su tipo, contra qué es fuerte y débil y sus dos primeros ataques.
- **Mandarina de Marz:** el texto de entrega dice el objeto entero y dónde queda; no se repite.
- **Guardado:** no se reprodujo cargar dentro del gimnasio (la prueba guarda fuera y recarga fuera). Ahora guardar y continuar dicen el sitio.
- **Mostradores:** la enfermera y el dependiente se alzan 9 px (`reglas.mostradorAlza`) y se les ve el busto. El cuadro del nombre de la intro ya no tapa las cabezas.
- **Espaldas:** el bicho propio se dibuja ×1,3 (`reglas.espaldaEscala`).
- **Carteles y objetos:** las placas de las puertas se leen con A; los objetos del suelo se cogen también chocando con ellos.
- **Controles:** cada toque corto da un paso (el toque a mitad de paso se guarda); en una puerta, empujar hacia ella entra desde su casilla y desde la de delante, sin colarte en la de al lado.
- **Regalos:** cada regalo dice cuánto te dan y cuántos llevas ya.
- **Textos en escritorio:** páginas parejas (nunca una palabra sola) y la prueba de textos también a 1920×960 y 1280×720. La tienda y las iniciales se adaptan a las pantallas bajas.
- **Equilibrio del principio** (sim, 2000 partidas por inicial): Fredy 1 lleva su bicho a Nv3 (con Gruñido en dos de ellos) y te da 2 Horchatas con el inicial; Fredy 2 lleva el suyo a Nv9 (Nv8 si es Brasilla); la experiencia de los rivales de nivel ≤5 vale ×0,8 y sube hasta ×1 en el nivel 11 (`reglas.exp.rampa`). La Liga y los viajes no se mueven.
- **Al caer el equipo:** pierdes la mitad de la plata y ahora el juego lo dice («Se te caen N de plata… Te quedan M»). Contra Fredy 1 no pierdes nada, y también lo dice.
