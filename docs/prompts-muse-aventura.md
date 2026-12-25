# Playtest de la Aventura con Muse, por tramos

Para que Muse no tenga que jugar 15 horas seguidas, la Aventura se juega en 5 tramos. Cada tramo empieza desde una partida preparada (`?tramo=N`) y termina con un .md. Primero, Code prepara esas partidas (prompt 0).

## Prompt 0, para el chat de la Aventura (antes de Muse)
```
Tarea corta en la rama modo-historia (git pull --rebase antes). Commits pequeños en español y despliega en /historia/. No toques main.

Vamos a pasar la Aventura a un tester (una IA que juega en el navegador) en 5 tramos, y cada tramo tiene que poder empezar sin jugar los anteriores. Haz que /historia/?tramo=N cargue una partida preparada y la deje como partida guardada normal (sustituyendo la que haya, después de pedir confirmación en pantalla):
- tramo=1: partida nueva (como siempre).
- tramo=2: con 2 medallas, justo al salir del 2º gimnasio.
- tramo=3: con 4 medallas, al salir del 4º gimnasio.
- tramo=4: con 6 medallas, de vuelta de Baleares.
- tramo=5: campeón, recién acabados los créditos (post-juego).
En cada una: equipo de 6 con el nivel y los ataques que tendría un jugador normal en ese punto (sácalos de tu sim), la inicial Brasilla en el 2 y el 4, Anguileta en el 3 y Xufeta en el 5, objetos y dinero normales, la Bitxodex con lo que habría visto, y los flags de historia de ese punto. Que sea un estado al que se llega jugando de verdad: compruébalo cargando cada tramo y jugando 5 minutos con una prueba automática. Apúntalo en docs/aventura-repaso-general.md.
```

## Las partidas de cada tramo (hecho)
`/historia/?tramo=N` va directo a la Aventura y carga la partida del tramo. Si ya hay una partida guardada, pregunta en pantalla antes de cambiarla («Sí, cambiar» / «No, la mía»; la de antes queda como copia, la que se recupera si la nueva se rompe). Después es una partida guardada normal: la dirección pierde el `?tramo` y recargar la página entra por CONTINUAR, sin volver a cargar el tramo.

| Tramo | Dónde empieza | Medallas | Equipo (nivel) | Plata |
|---|---|---|---|---|
| 1 | partida nueva (intro y elegir inicial) | 0 | — | — |
| 2 | Paterna, al salir del gimnasio de Félix | 2 | Fogueret 20, Mosquitigre 17, Rateta 18, Ratpenat 16, Petardet 15, Ninotet 14 | 5790 |
| 3 | Mislata, al salir del gimnasio de Ra | 4 | Anguilot 26, Ratassa 26, Mosquitigre 25, Taronger 24, Llauneta 23, Ratpenat 22 | 13390 |
| 4 | el puerto, de vuelta de Baleares (Breslavia hecho) | 6 | Cremàdrac 37, Panerolassa 35, Còdol 33, Granota 32, Pilotàs 31, Gatàs 30 | 28350 |
| 5 | casa, campeón, después de los créditos | 8 | Orxatot 50, Panerolassa 45, Ratassa 44, Pilotàs 43, Llaunàs 42, Ratpenat Reial 41 | 32717 |

De dónde sale cada cosa (`node scripts/tramos_aventura.mjs` las vuelve a hacer, en `public/aventura/tramos/`):
- La historia (flags, entrenadores ganados, sitios, objetos clave, mochila, plata, Bitxodex, mapa y casilla) es la de las partidas que guardaron los recorridos jugados (`scripts/pruebas/partidas/`: acto1, tras_ra, tras_gregor + lo que cambian Breslavia y Baleares jugados, campeon).
- El equipo es el de un jugador normal de la simulación (`npm run sim:aventura -- fase=9 fotos=...`): la partida típica (la de nivel medio más cerca de la mediana) en ese punto, con la inicial pedida. Ese jugador lleva 3 bichos, así que se completa hasta 6 con bichos corrientes de las zonas ya visitadas, de tipos que el equipo no tiene y un poco por debajo. Los ataques son los que tocan a su nivel.
- La mochila es la de la partida del recorrido, con lo que lleve de más el jugador normal de la simulación.

Prueba: `node scripts/pruebas/tramos.cjs` (iPhone 13). Carga cada tramo (en el 3, 4 y 5 con otra partida ya guardada, para ver la pregunta), comprueba medallas, sitio, equipo de 6 con ataques e inicial, abre el móvil (equipo y mochila), va andando a una ruta de al lado, gana un combate en la hierba, guarda, recarga y juega hasta 5 minutos.

## Antes de cada tramo, en Muse
- Mismo navegador y perfil para todo el tramo: la partida se guarda en el navegador.
- Al acabar cada tramo, guarda el .md con su número: `QA_AVENTURA_TRAMO_N.md`.

## Prompt común (va al principio de los 5)
```
Vas a hacer de tester de un videojuego web en el navegador. Es un RPG por turnos AL USO del estilo Pokémon (Blanco/Negro): capturas bichos con objetos, entrenas un equipo de 6, combates por turnos con tipos y eficacias, ganas medallas en 8 gimnasios con puzles, una Liga final y un post-juego. Juégalo exactamente como jugarías a un Pokémon de verdad: explora, habla con la gente, captura, entrena, compra, cura, guarda. Ambientado en Valencia, con humor de un grupo de amigos (dialogos coloquiales; no es un fallo).

Juego: https://aaparisi07.github.io/plata-o-lloro/historia/
Ventana vertical tipo móvil (unos 400×850). Controles: flechas o WASD, Enter o Z = A, Esc o X = B (B abre el menú de pausa en el mapa). También hay cruceta y botones táctiles en pantalla.

Tu objetivo es encontrar todo lo que esté mal o se pueda mejorar. Juega de verdad durante este tramo (no más de 1 h 30 min) y fíjate en:
- BLOQUEOS: cualquier sitio donde te quedes atascado, el juego se cuelgue o tengas que recargar. Es lo más importante.
- BUGS: cosas que no hacen lo que dicen (un objeto, un ataque, una puerta, un NPC, un puzle), textos cortados, gráficos rotos, pantallas en negro, guardado que pierde progreso (recarga la página de vez en cuando para comprobarlo).
- CLARIDAD: dónde no sabes qué hacer ni a dónde ir, o algo no se explica.
- EQUILIBRIO: combates o zonas demasiado fáciles o difíciles, falta o sobra de dinero, objetos o experiencia, puzles injustos.
- LO QUE FUNCIONA BIEN, para no romperlo.

Entrega al final un único .md (QA_AVENTURA_TRAMO_N.md) con este formato:
0. Resumen: los 5 problemas más graves, por orden.
1. Bugs confirmados: cada uno con [gravedad Alta/Media/Baja], dónde (mapa o zona), pasos, esperado y real (textos literales cuando puedas).
2. Posibles bugs (vistos una vez o no reproducidos).
3. UX y claridad.
4. Equilibrio (con números: niveles de tu equipo y de los rivales, dinero, cuántas veces has tenido que curar).
5. Lo que funciona bien.
6. Cobertura: qué has probado de verdad y qué NO te ha dado tiempo a probar.
Sé concreto y no inventes: si algo no lo has visto, dilo. No hace falta que lo arregles ni que mires el código.
```

## Lo que se añade debajo del prompt común en cada tramo
**Tramo 1 (partida nueva → 2 medallas):**
```
TRAMO 1. Entra en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=1 y empieza partida nueva. Elige una inicial, haz el principio entero y llega hasta ganar la 2ª medalla (o hasta que se acabe el tiempo). Fíjate especialmente en: el tutorial y los primeros pasos, la primera captura, la tienda y el centro de curar, y los puzles de los dos primeros gimnasios.
```
**Tramo 2 (2 → 4 medallas):**
```
TRAMO 2. Entra en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=2 (te carga una partida con 2 medallas) y juega hasta ganar la 4ª medalla. Fíjate especialmente en: las rutas y ciudades nuevas, los puzles de los gimnasios 3 y 4, las evoluciones y aprender ataques nuevos, y si sabes siempre a dónde ir.
```
**Tramo 3 (4 → 6 medallas y los viajes):**
```
TRAMO 3. Entra en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=3 (te carga una partida con 4 medallas) y juega hasta ganar la 6ª medalla, incluidos los dos viajes: el de avión (después de la 5ª) y el de barco (después de la 6ª). Fíjate especialmente en los viajes: el minijuego de la mochila, el puzle de las piedras del talaiot y "La noche entera" en Ibiza.
```
**Tramo 4 (6 medallas → campeón):**
```
TRAMO 4. Entra en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=4 (te carga una partida con 6 medallas) y juega hasta ser campeón: gimnasios 7 y 8, el camino a la Liga, el Alto Mando y el campeón, y los créditos. Fíjate especialmente en: la dificultad de la Liga (si puedes hacerla de una tirada y con cuántos objetos), y el final.
```
**Tramo 5 (post-juego):**
```
TRAMO 5. Entra en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=5 (te carga una partida de campeón) y juega el post-juego: las revanchas de los 8 líderes, la Sala de la fama, buscar y capturar a los legendarios, y el combate secreto que se desbloquea al final. Fíjate especialmente en si sabes qué hacer en el post-juego y en si los legendarios se encuentran.
```

## Actualización 25/12
Los tramos 4 y 5 van con 2 horas, en vertical todo el rato y usando la flecha de objetivo. Los prompts completos están en el chat con Claude del 25/12 (y son el prompt común de arriba con esos cambios). También hay un prompt de repaso de los tramos 1 y 2 tras los arreglos, y uno de pasada vertical de la noche.
