# Aventura de bichos — PULIDO (después del final)

Tres partes: el Alto Mando (A), los bugs de Alex jugando en el iPhone (B) y los gráficos nuevos (C).

## A · El Alto Mando y la sim de la Liga

### Niveles
Los bichos que no son el as suben a 40-42 (ya no quedan por debajo de la Ruta Victòria, 36-41). Los ases no cambian.

| | Equipo |
|---|---|
| Erika | Bunyolàs 40 · Gambot 40 · Sargantanot 41 · Bengalàs 41 · **Fumarola 45** |
| Sonia | Llaunàs 40 · Altaveuàs 40 · Garsa Reial 41 · Medusot 41 · **Traca 46** |
| Claudia | Polpàs 41 · Tortugàs 41 · Gambot 41 · Clòtxina 42 · **Sardinot 47** |
| Sandra | Mosquitigre 41 · Panerolassa 41 · Clòtxina 42 · Caragolàs 42 · **Abellot 48** |
| Irene | Colom de Plaça 40 · Sombrillot 40 · Rajolàs 41 · Garsa Reial 41 · **Penyal 48** |
| Irene si empiezas con Xufeta | Colom de Plaça 40 · Rajolàs 40 · Sombrillot 40 · Clòtxina 40 · **Penyal 48** (dos Volador menos y dos que sufren con la Huerta) |

### Alex con Xufeta
- Ya no le bajan 6 niveles (`menos_inicial` quitado).
- Lleva otro equipo, a los niveles de siempre (`equipo_por_inicial` en `entrenadores_aventura.json`, lo leen el combate y la sim):
  - Ós Bru 39 · **Hamacàs 39** (en vez de Ratpenat Reial, Volador) · Traca 40 · Orxatot 40 · **Ninot Indultat 41** (en vez de Cremàdrac, Fuego) · **Allipebre 50**.
- Con este equipo, Alex contra Xufeta sale al 51-61 % según la tanda, más o menos lo mismo que con los 6 niveles de menos. Así que lo dejo.

### La sim, con objetos como un jugador normal (`npm run sim:aventura -- fase=9`)
- **Antes de la Liga** compra en la tienda de la recepcionista con la plata que lleva (unas 50.000 a esas alturas). Se guarda 1000 y compra:
  - 4 Cremaets, 10 Bunyols y 4 Cocas.
  - Si le sigue sobrando plata, sube hasta 10 Cremaets, 20 Bunyols y 10 Cocas.
- **Entre sala y sala:** reanima a los debilitados (Paella o Cremaet) y cura a los que van por debajo del 85 %.
- **En combate:** usa una cura cuando el bicho que lucha baja del 40 %.
- **PP:** si varios ataques debilitan seguro al rival, usa el que más PP le queda, para no gastarlos (en la Liga no hay forma de recuperarlos).
- `objetos=0` hace la misma Liga sin comprar ni usar nada, para comparar. `ini=xufeta` simula un solo inicial.

### Cifras (500 partidas por inicial: Brasilla / Anguileta / Xufeta)
| | Con objetos | Sin objetos |
|---|---|---|
| Erika | 99 / 100 / 100 | 91 / 95 / 79 |
| Sonia | 99 / 89 / 95 | 26 / 8 / 6 |
| Claudia | 72 / 92 / 98 | 13 / 6 / 4 |
| Sandra | 98 / 94 / 92 | 3 / 2 / 0 |
| Irene | 94 / 91 / 47 | 1 / 1 / 0 |
| Alex | 83 / 74 / 51 | 0 / 0 / 0 |
| **Liga de un tirón** | **49 / 53 / 19** | **0 / 0 / 0** |
| Campeón en ≤ 3 intentos | 99 / 95 / 83 | 0 / 0 / 0 |

- **Fácil:** Liga de un tirón 100 / 95 / 93.
- **Sin Tupper:** Liga de un tirón 50 / 17 / 14.

**Lo que no llega: Xufeta en la Liga de un tirón (19-24 %).** El problema son los PP.
- La línea de Xufeta aprende ataques fuertes con pocos PP: Excavar 10, Tormenta de Hojas 15, Surf 15 y Rayo Solar 10.
- Al llegar a Irene (la quinta) ya los ha gastado casi todos, y el resto del equipo no puede con el Penyal 48.
- Curas no le faltan: llega a Irene con 8-10 Bunyols y 10 Cocas sin usar.
- No he inventado un objeto que recupere PP, porque no está en los docs ni hay icono. Si se quiere, es lo que más subiría a Xufeta.
- Las otras dos salidas serían bajar el Penyal de Irene contra Xufeta o cambiarlo por otro as. No lo he hecho, porque pediste dejar los ases como están.

## Parte B: los 10 bugs que encontró Alex en el iPhone

Cada uno tiene su prueba automática en `scripts/pruebas/`. Las `.cjs` van en el navegador, emulando el iPhone 13, contra `vite preview`. Las `.mjs` van con node, sin navegador.

| # | Qué era | Cómo se ha arreglado | Prueba |
|---|---|---|---|
| 1 | **B no abría el menú desde la Ruta 1.** El toque de B dura un fotograma. Si llegaba mientras el prota acababa un paso, la rama de "andando" retornaba antes y se perdía. Además, en iOS el `pointerup` del botón no siempre llega si el dedo se mueve (o llega un `pointercancel`), y `holdB` se quedaba pegado a "pulsado". Por eso parecía que ibas corriendo y el menú no salía nunca. | Ahora se mira cuándo se pulsa B y cuándo se suelta. Si se suelta sin haber andado, se abre el móvil, también al acabar el paso. Si mientras está pulsado se anda, se corre. Los botones A y B también se sueltan con `pointerup`/`pointercancel`/`touchend` en toda la ventana. | `boton_b.cjs`: toques en táctil emulado en la Ruta 1 y la Ruta 2, quieto y andando. También comprueba que mantener B corre. |
| 2 | **Textos largos.** La flecha ▼ salía, pero A cerraba la caja y el resto no se leía nunca (por ejemplo, el cartel del gimnasio de Alvarito). | El texto se parte por palabras en páginas que caben en la caja. A pasa de página y solo cierra en la última. Vale para diálogos, carteles y objetos (`DialogScene`) y para los mensajes de combate (cola de páginas). En la mochila, la caja de la descripción crece con el texto; en la ficha del bicho, la habilidad cabe en 3 líneas. | `textos_caben.cjs`: recorre los 1926 textos de `src/data/historia/*.json` y ninguna página se sale. `texto_paginado.cjs`: el cartel de Alvarito sale en 2 páginas y se cierra después de la segunda. |
| 3 | **Picadura "nunca envenenaba".** El motor sí lo hacía, con su 10 %. El fallo era de pantalla: el motor resuelve el turno entero antes de contarlo, y el icono de estado y la barra pintaban el estado final desde el primer mensaje. | Cada suceso del combate lleva una foto de los PS y del estado de ese momento (`sucesos()` en `bichos.js`). La pantalla pinta esa foto, así que el icono de veneno sale justo cuando se dice "ha sido envenenado". | `combate_estados.mjs`: lanza cada uno de los 16 ataques con estado 4000 veces y el porcentaje sale bien en todos (Picadura 10,9 %, Nit del Foc 29,5 %, Mueca 29,6 %…). Bostezo duerme al turno siguiente siempre. |
| 4 | **Atacó estando dormido.** En el motor no pasaba nunca. Lo que pasaba en pantalla era lo mismo que en el 3: si el rival te dormía después de que tu bicho atacara, el icono de dormido ya salía antes de tu ataque. | Con la foto por suceso, el icono sale cuando te duermen, no antes. Lo demás ya estaba bien: el sueño se mira antes de atacar, dura 1-3 turnos y al despertar sale "se ha despertado". | `combate_estados.mjs`: en 2000 combates nunca ataca dormido (tampoco si le duermen en el mismo turno, ni con Bostezo), pierde 1, 2 o 3 turnos repartidos y siempre avisa al despertar. `combate_barras.cjs`: el icono no está al atacar y sí al dormirte. |
| 5 | **La quemadura no quitaba vida.** Sí la quitaba, pero la barra ya había bajado de golpe con el ataque del rival hasta los PS del final del turno. Al decir "se resiente de la quemadura" la barra se movía 0 píxeles. | La barra baja hasta los PS de cada suceso: primero el golpe y después la quemadura o el veneno. Si la quemadura o el veneno lo dejan a 0, se debilita. | `combate_estados.mjs`: quita 1/16 (quemadura) y 1/8 (veneno), el suceso lleva los PS de ese momento y puede debilitar. `combate_barras.cjs`: en el juego la barra baja dos veces (24 a 21 con la quemadura). |
| 6 | **El gimnasio de Félix se cortaba por la izquierda.** La única subida de la sala de abajo es la casilla (2,18), y tenía encima un pilar. Más arriba, el estudiante dormido estaba en (12,14), justo en la única subida del pasillo de la derecha. Con todo hecho, no se podía llegar a Félix. | El pilar pasa a (2,20), en la sala de la entrada. El estudiante dormido pasa a (2,10), en el hueco sin salida de la fila 10, así que sigue saliendo al paso sin tapar el camino. | `camino_felix.cjs`: con el Cremaet dado y los dos estudiantes ganados, hace un BFS sobre la colisión real del juego (`solidAt`) desde la entrada hasta la casilla de delante de Félix. |
| 7 | **No aprender un ataque no tenía vuelta atrás.** | Si dices que no: "¿Seguro que no quieres que X aprenda Y?" (Sí / No). Con No vuelves a la pregunta de qué ataque olvidar. Al elegir uno: "¿Seguro que quieres que X olvide Z para aprender Y?" (Sí / No). B vuelve un paso atrás en todo el flujo. No hay objetos que enseñen ataques, así que no hay más sitios. | `aprender_ataque.cjs`: recorre todos los caminos (No, Sí, B en cada pregunta) y mira con qué ataques queda. |
| 8 | **La barra de exp iba hacia atrás al subir de nivel.** El motor sube todos los niveles de golpe, y la barra iba directa a la exp del nivel nuevo. | El suceso de exp lleva el nivel y la exp de antes y de después. La barra se llena hasta el final, se queda llena un momento, suena el jingle de subir de nivel, se vacía y se llena con lo que sobra, nivel a nivel. El "Nv" del panel también sube de uno en uno. | `barra_exp.cjs`: mira la barra cada 16 ms con un bicho que sube 3 niveles de golpe y con otro que sube 1. Nunca va hacia atrás, se vacía una vez por nivel y solo cuando está llena. |
| 9 | **Ordenar ataques.** No se podía. | En la ficha del bicho, A entra en los ataques. A en uno lo marca y A en otro los cambia de sitio; B cancela o sale. Se guarda al momento, y es el orden del menú de combate. | `ordenar_ataques.cjs`: cambia el 1º por el 3º, cancela con B, mira la partida guardada y el menú de combate. |
| 10 | **Nombres que no pegaban con el dibujo**, como la runner que se llamaba Sergi. | He mirado el dibujo de cada clase. Cambiados: las runners Sergi a **Sara** y Rubén a **Raquel**, la runner de la medalla Nacho a **Carla**, la socorrista Nacho a **Inma**, la benjamina Leo a **Noa**, los estudiantes Laura, Clara y Marina a **Lluís**, **Carles** y **Martí**, el músico Xelo a **Xavi** y el turista Lotte a **Lars**. Los NPCs ya cuadraban, porque se llaman por su oficio (VECINA, PESCADOR…) con el dibujo que toca. **La broma:** la runner de la Ruta 4 (antes "Álex", que además se confundía con el campeón) se llama **Sergio** y dice: "Me llamo Sergio, sí. Mi madre quería un Sergio y le dio igual todo lo demás." | `nombres_genero.mjs`: tabla de dibujo por clase y nombres de chico o chica. Solo puede haber un nombre que no pegue, el de Sergio, y la frase sale una sola vez en todos los json. |
