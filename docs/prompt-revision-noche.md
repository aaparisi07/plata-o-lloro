# Prompt para el chat de la Noche: revisión de un amigo (23/12)

```
Tarea en la rama main (git pull antes), para cuando acabes el Gran Premi: un amigo de Alex ha probado el modo noche y los minijuegos en una ventana tipo móvil y ha apuntado lo que falla. Arréglalo por este orden, con commits pequeños en español, y despliega en la raíz al acabar cada bloque. No toques modo-historia.

=== BLOQUE 1: textos cortados y cosas que se tapan (móvil) ===
1. «ALVARITO» se sale de su casilla en la selección de personaje. Revisa todos los nombres en todas las pantallas de selección (también la de MINIJUEGOS).
2. Truc: el botón «QUATRE VAL» queda cortado; el resumen de la mano tapa el marcador; los globos «¡Truque!» / «¡Envido!» tapan la seña del compañero justo cuando hay que leerla (que la seña salga en un sitio que no tapen los cantos, o que los cantos esperen a que se lea la seña); «NO QUIERO» en gris se lee mal (más contraste).
3. «Media maratón» pierde la M en el menú de MINIJUEGOS.
4. Mochila y estanco: la descripción del tabaco se corta y el menú de compra se solapa con la descripción. Revisa todas las descripciones (que quepan o se paginen como los demás textos largos).
5. En combate la frase de eficacia se corta por abajo de la caja.
6. Pasapalabra: la caja de instrucciones tapa el rosco y la primera pista se ve antes de pulsar A.
7. Las Rondas: cajas vacías debajo de los nombres (que no salgan si no tienen nada).
8. Las etiquetas de nombre se solapan entre sí y con los carteles de zona; el cartel «LA FALLA» tapa a personajes. Que las etiquetas no se pisen (desplázalas o enseña solo la del más cercano) y que los carteles de zona salgan un momento y desaparezcan o vayan donde no tapen.
9. Haz una prueba automática que recorra las pantallas principales en tamaño iPhone 13 y compruebe que ningún texto se sale de su caja o del lienzo.

=== BLOQUE 2: anunciar lo que el juego no explica ===
10. Una pantalla «CÓMO SE JUEGA» en el menú de inicio y en el móvil (B), de 4-6 páginas cortas: reclutar es combatir (bajar la Pereza con piques mientras te baja la Paciencia), la eficacia y las marcas ▲ = ▼, el estanco y la plata, que cada personaje tiene manías obligatorias en los minijuegos (y que por eso hay botones en gris u OBLIGADO), el reloj y los horarios (a las 22:00 llegan Gregor, Cis y Félix; Javi a las 23:30) y el final de las 02:00. Que salga sola la primera vez y luego se pueda volver a ver.
11. En el chat del grupo, al empezar la noche, dos o tres mensajes que lo cuenten en el tono del grupo (por ejemplo Alex: «Al que no baje lo convencemos a piques» y alguien: «En el estanco venden cosas para aguantar, que lo sepáis»).
12. El contador «B MÓVIL (5)»: que se entienda que son mensajes sin leer (un icono de sobre o «5 nuevos»).

=== BLOQUE 3: orientación y controles en el mapa ===
13. Flecha en el borde de la pantalla que apunte hacia el amigo más cercano que falte por reclutar (o hacia el que digan las pistas del chat), con su nombre. Se puede quitar en ajustes.
14. Pulsar A sin nadie delante: un pequeño «…» o sonido suave, para que no parezca que no va.
15. Interactuar: que A hable con quien tienes delante aunque no estés perfectamente encarado (mira también las casillas en diagonal delante) y que el seguidor de la fila no se ponga delante de la puerta o del NPC con el que quieres hablar.
16. Gregor se solapa con Santi en la puerta del Bar Santi: sepáralos. Revisa que ningún NPC quede pegado a otro o tapando una puerta.
17. La fila de seguidores tapona las aceras estrechas en el bus fallero: que los seguidores se puedan atravesar (o se aparten) cuando bloquean.
18. Entrada al patio de Juan: márcala mejor (felpudo, flecha o un camino más ancho) y que no haga falta alinearse exacto.
19. La cruceta mantenida va muy rápida: baja un poco la velocidad al andar o añade una pequeña inercia al empezar, y que cambiar de zona por el borde pida un paso más (para no cruzar sin querer).
20. Los textos «22:00» flotando en la acera antes de las 22:00 donde salen Félix y Gregor parecen restos de depuración: quítalos o cámbialos por algo que se entienda (un cartel «Vuelvo a las 22:00» en la puerta del bar).

=== BLOQUE 4: minijuegos ===
21. Las Rondas: la apuesta a veces no se confirma con A cuando está en pantalla el globo de la manía. Que A siempre confirme (y si la cifra está prohibida, que lo diga).
22. Truc y Las Rondas: una opción visible de «Salir al menú» a mitad de partida (con confirmación), como en los minijuegos de mapa.
23. Truc: acelera las esperas de la IA y pon «pulsa A» cuando el juego espere al jugador después de cada baza.
24. Futbolín: el campo y los muñecos se ven diminutos y la caja de instrucciones permanente roba un tercio de pantalla y se corta. Que la mesa ocupe todo el ancho, que las instrucciones salgan al principio y desaparezcan, que se vea claro qué barras controlas (resaltadas) y revisa la IA: que marque menos sin que el jugador pueda intervenir (se siente injusto). Comprueba con npm run sim:futbolin que el jugador normal gana más o menos la mitad.
25. Bus fallero: no se encuentran las garrafas ni los vasos. Marca con un icono o una flecha dónde se preparan las garrafas y lo que se puede recoger.
26. Pasapalabra: aceptar respuestas parciales razonables cuando la respuesta es de varias palabras (por ejemplo «agua» por «Agua de Valencia»: que valga si coincide la palabra principal, o añade variantes en pasapalabra.json). Y comprueba el tiempo: el amigo vio 90 segundos y la escena dice 150; que sea 150 en todos lados.
27. Aparcar el i20: el coche del jugador a la misma escala que los aparcados, y que se pueda girar y dar marcha atrás a la vez cómodamente con la cruceta táctil.
28. Saltar la intro y el tutorial en las partidas siguientes, y en MINIJUEGOS recordar el último personaje elegido para no repetir la selección cada vez (con opción de cambiarlo).

=== BLOQUE 5: guardado, sprites y pantalla ===
29. Guardar la partida de LA NOCHE (zona, posición, hora, equipo, plata, mochila…) en localStorage y ofrecer «Continuar» al volver.
30. Sprites: Irene de novia se ve semitransparente, con bordes blancos borrosos y a otra escala (retrato grande en Paellas y en la noche, y lavada en el mapa), y tapa el cartel de la falla: rehaz su recorte (opaco, borde limpio) y ponla a la escala del resto. Juan de perfil tiene manchas grises semitransparentes en la cara y el contorno roto: repasa el recorte de su sprite de perfil. Félix y Gregor se confunden con la acera: dales un poco más de contraste o una sombra/contorno. Haz una prueba que busque píxeles semitransparentes en todos los sprites de personajes y avise.
31. Carga inicial: un texto o barra de carga más clara (tarda 3-5 s) y que al empezar el Truc no salga un fotograma negro.
32. En vertical el área de juego ocupa poco más de la mitad del alto y la cruceta es enorme: dale más alto al juego y reduce un poco los mandos, sin que dejen de ser cómodos.
33. Tienda: el amigo vio en una sesión otros productos (Carajillo, Horchata, Pañuelo, Megáfono, Trébol, Peine). En main el estanco tiene la lista de estanco.json; comprueba si eso sale de algún sitio de main o si estaba en la versión de /historia/, y que la tienda de la noche sea siempre la misma.
34. Reloj: avanza 5 minutos cada 20 pasos y con los combates y minijuegos, y quieto no pasa. Mantenlo así, pero añade en el móvil una opción «Esperar 15 min» para no tener que dar vueltas cuando esperas a alguien.

Al acabar, pásame la lista de los 34 con lo que has hecho en cada uno (o por qué no) y capturas en el móvil de: la selección de personaje, el truc con los cantos y la seña, el futbolín, la pantalla de CÓMO SE JUEGA, la flecha hacia un amigo y el retrato de Irene.

Y al final, aparte, un resumen MUY breve para el amigo que hizo la revisión: una lista punto por punto, una línea por punto y en lenguaje normal (sin nombres de archivos ni términos técnicos), de lo que ha cambiado en la noche y los minijuegos gracias a su revisión. Si algo no se ha hecho, una línea diciendo qué y por qué.
```
