# Aventura de bichos — FASE 11 (hecha)

Los dos viajes que faltaban (Breslavia y Baleares), el combate secreto del post-juego (el grupo entero), la Orxata y su ajuste de la Liga. Diseño: `docs/aventura-viajes.md` y `docs/aventura-jefe-secreto.md`.

Dónde está cada cosa:
- Código: `src/scenes/aventura/viajes.js` (los dos viajes), `grupoEntero.js` (el grupo) y `AvMochilaScene.js` (el minijuego de la mochila).
- Mapas: el bloque `FASE 11` de `scripts/mapas_aventura.py`.
- Textos: `ui_aventura.json` > `viajes`, `grupoEntero`, `carteles` y `entrenadores`.
- Reglas: `reglas_aventura.json` > `viajes`, `mochila` y `grupoEntero`.

## 1. Breslavia (avión, con 5 medallas)
- **Ida:** el mostrador de Manises tiene un segundo destino, Breslavia. Te pide confirmar, sale la escena `llegada_breslavia` (la azafata) y llegas al Rynek.
  - Durante el viaje, el centro es el de Breslavia.
  - Al volver, recuperas el centro que tenías antes.
- **El Rynek nevando:**
  - Copos que caen, 8 kamienicas y el ayuntamiento.
  - El mercadillo de Navidad: la vendedora tiene una tienda propia con Chocolate caliente, Pierogi y Pączki.
  - El tranvía cruza por abajo y espera si estás en el paso.
- **El parque del río:** hierba con Nanet, Pierogi, Colom de Plaça y Gatet (nv 32-38) y pesca.
- **El grupo de viaje:**
  - Los 10 tienen sus frases del doc, primero una y luego la otra.
  - Alvarito te da las **bolsas de vacío**.
  - El abuelo te da los **guantes**, un objeto clave sin efecto (es un recuerdo).
- **Los 12 enanitos:**
  - Repartidos por la ciudad; el móvil cuenta cuántos llevas ("Enanitos: n/12").
  - Con 6, la guía te regala un Nanet nv 32.
  - Con 12, la guía te reta. Al ganarle te da 2 Paellas (el objeto raro) y te cuenta dónde está el **Nan de Bronze** (nv 38, una vez, en el rincón norte del parque).
- **La vuelta: el minijuego de la mochila.**
  - Una cuadrícula de 5×4 con 6 piezas (abrigo, botas, bufanda, cargador en L, pierogi y enano).
  - La cruceta mueve y A coloca. Debajo hay dos botones, **GIRAR** y la **BOLSA**: se tocan, o se llega bajando desde la última fila (izquierda/derecha para cambiar, arriba para volver).
  - La **bolsa de vacío** reduce una pieza a la mitad. Solo sale si Alvarito te la ha dado.
  - **B es la pausa** (Seguir / Rendirse, con ¿seguro?), y el tiempo se para. Al acabar, la pantalla del final (¡CABE TODO! o NO CABE) ignora la A durante 1 s, como en la Noche (`avPausa.js`).
  - Tienes 50 segundos.
  - Si sale bien, "Medidas reglamentarias" y, la primera vez, 2 Chocolates. Si sale mal, pagas el exceso de equipaje y no pasa nada más.
- **Llegada:** la azafata de Manises: "¿Qué tal? ¿Habéis disfrutado del frío?".
- **Chat** del grupo al llegar, y la ciudad en el mapa del móvil.

## 2. Baleares (barco, con 6 medallas)
- **Ida:** la taquilla del puerto tiene el destino Baleares. Te pide confirmar, sale la escena `llegada_baleares` y llegas a Palma.
- **Palma:**
  - La catedral, el molino, olivos y almendros, las cajas de ensaimadas, el puerto y el llaüt.
  - Hierba con Ensaïmadeta y Sobrassada.
  - La tienda de Palma vende la Ensaïmada de viaje (cura 200, cuesta 400).
  - Hay un centro de bichos con enfermera.
- **El piso de Fran y Sara:**
  - El **sofá cura y guarda**, y el piso pasa a ser tu centro: si pierdes, apareces en el sofá.
  - Sara y Fran dicen sus frases.
  - Sara te da la **caja de ensaimadas** ("Para la familia. Si llega entera.").
  - Si ya has ganado a Villa (7 medallas), también están Erika, Villa ("…echo de menos el chosco") y Alvarito ("¿Un piti en el balcón?").
  - Tu madre, al volver: "¿Me has traído ensaimadas? ¡Pero si está aplastada!".
- **El llaüt del pescador:** "¿A Ibiza o a Menorca? Yo voy a donde haya peces, o sea, a ningún sitio." Te lleva a Palma, Menorca, Ibiza o València (al puerto, de vuelta a casa).
- **Menorca:**
  - Muros de piedra seca, higueras y el payés.
  - Hierba con Sargantana y pesca.
  - El talaiot en medio.
- **El talaiot:**
  - Dos salas. Al empujar una piedra a un hoyo, el hoyo queda tapado y la piedra desaparece. Los hoyos abiertos no se pueden pisar.
  - Si sales por una puerta sin resolverla, las piedras vuelven a su sitio (lo avisa un cartel). Si guardas y cargas a mitad, se quedan donde estaban. Una sala ya resuelta se queda resuelta.
  - **B en una sala sin resolver es la pausa:** Seguir / **Reiniciar la sala** (con ¿seguro?: piedras a su sitio y tú en la entrada) / Abrir el móvil. Así una piedra atascada nunca te deja sin salida.
  - Al tapar el último hoyo, la pantalla **¡SALA RESUELTA!**, que ignora la A el primer segundo.
  - Al fondo de la segunda sala: el **Sargantanot** (nv 40, una vez) y 3 Cocas de llanda.
  - **Resolvedor:** `python3 scripts/pruebas/talaiot.py`, una búsqueda en anchura de las dos salas. Ahora salen 14 y 27 pasos. La prueba del móvil sigue su camino.
- **"La noche entera" en Ibiza**, con un reloj arriba (11:30 MAÑANA, 18:30 TARDE, 01:30 NOCHE, 07:15 AMANECER):
  1. **Mañana en la cala:** Alex ("Plan: comer, Pingüino, L'Oblit, dormir en la playa y avión…"), Alvarito, Cis ("Ayer hice un turno de doce horas…") y Ra. Al hablar con cualquiera, se pasa a la tarde.
  2. **Tarde en el Pingüino Beach** (interior con piscina y tumbonas): Ra ("Esta ronda la pago yo. Mentira.") y, sin curar, Cis.
  3. **Noche en L'Oblit:**
     - Suelo oscuro y luces de colores que cambian.
     - El DJ (clase_dj) con Sombrillot, Ensaïmada, Sobrassada, Altaveuàs (Sonido) y Medusot (Agua). Dice sus frases del doc antes y al perder.
     - Al final, Alvarito: "¿Un piti fuera y volvemos?".
  4. **Amanecer:** fundido largo, la playa con un filtro naranja que se va apagando, y Alex: "Vale, vuelo a las nueve…". Te da la **pulsera de L'Oblit** y vuelves al puerto de Palma.
  - Si pierdes dentro de un tramo (Pingüino o L'Oblit), vuelves al principio de ese tramo.
  - La ibicenca sale de noche con su frase del atardecer.
  - No salen el Team Visto ni Fredy.
- **Chat** del grupo y Baleares en el mapa del móvil.

## 3. El grupo entero (post-juego)
- **Se abre** con el título y las 8 revanchas de los líderes ganadas (lista en `reglas.grupoEntero.requiere`).
  - Suena el chat: Alex "Esta noche, en el bar de Fu. Todos." / "Sí, Javi, tú también." / Javi "(visto)".
  - La puerta cerrada de Marxalenes (10,12) pasa a ser la del bar de Fu. Antes de eso dice que está cerrado.
- **La terraza del bar de Fu:**
  - De noche, con farolas, la fachada del bar, la mesa larga, sillas naranja y guirnaldas.
  - Fu (cameo_fu) en la puerta: "¿Lo de siempre?".
  - Los 9 están sentados a la mesa. Si les hablas, dicen su frase y te mandan a Fu.
- **El reto:**
  - 10 combates sin curar (los objetos sí valen, en el combate y en la mochila entre uno y otro).
  - Entre combate y combate vuelves a mandar tú: te dicen quién va después (Javi no se anuncia) y hablas con Fu para seguir ("¿Seguimos? Te toca con …"). Puedes guardar: al cargar en la terraza, la tanda sigue donde estaba. Si sales de la terraza, se corta.
  - Cada uno saca su bicho favorito, el as de su gimnasio: Félix Hamacàs, Joseja Gatàs, Juan Taronger, Gregor Sardinot, Villa Altaveuàs, Ra Pilotàs, Alvarito Traca, Cis Vacona (Normal, la más dura), Alex Allipebre y Javi Tirantàs.
  - Antes del último, un destello y el reloj "23:30": Javi llega sin avisar ("Hola. ¿Qué me he perdido? Ah, ¿que me toca?").
  - Si pierdes, se corta la tanda y se empieza otra vez hablando con Fu.
- **Al ganar:**
  - La escena `crema` con otro texto, porque `final_noche` no está en esta rama: "Los diez brindan en la terraza de Fu…".
  - Alex: "Pues ya está. Ahora sí que eres del grupo."
  - La primera vez, la **Sudadera Rinoseronte**.
  - Una entrada "Del grupo" en verde en la Sala de la fama.
  - Se puede repetir una vez al día (los demás se van a casa y Fu dice "Hoy ya habéis cerrado el bar").
- **La sudadera:**
  - Es un objeto clave que se activa desde la mochila (CLAVE).
  - Puesta, el prota lleva la ropa en verde oscuro en el mapa: hojas `prota_chico_sudadera` y `prota_chica_sudadera`, sacadas con `scripts/sudadera_prota.py`.
  - En bici se ve la bici, como siempre.

## 4. La Orxata y la Liga
- **La Orxata:**
  - Llena los PP de todos los ataques de un bicho.
  - **Solo fuera del combate** (desde la mochila, entre combate y combate). Ver abajo por qué.
  - La recepcionista de la Liga regala **2** la primera vez.
  - Se vende en las tiendas desde la 7ª medalla, a 600 (la Coca de llanda cuesta 300).
- **El ajuste:**
  - Con 2 Orxatas que también se podían usar en el combate, Xufeta pasaba del 21 % al **82-84 %** (su único problema eran los PP), muy por encima del 60 %.
  - Lo mínimo para dejarla en la franja:
    1. Se quitan los dos arreglos que tenía Xufeta en la Liga, porque eran para los PP: el equipo de Irene con menos Voladores y el de Alex con Hamacàs y Ninot Indultat. Ahora los dos llevan el equipo normal.
    2. La Orxata no se puede usar en el combate. Solo con esto Xufeta quedaba en el 70 %, y con el cambio 1 en el 64-66 %.
  - Se probaron otras cosas que movían poco:
    - Subir el as de Erika o de Irene contra Xufeta.
    - El Allipebre de Alex con un ataque de Fuego.
    - Bajar la defensa de Orxatot.
    - Subir la IA de Alex.
  - Sin Orxata, con los equipos normales, Xufeta se queda en el 11 %: el regalo es lo que la sostiene.

## 5. Equilibrio (sim)
`node scripts/sim_aventura.mjs n=1500 fase=9 [facil=1] [orxata=0]`
- Los viajes y el grupo se juegan en una **copia** de la partida, así que no cambian las cifras de lo que viene después.
- Regla de siempre: se llega curado, con la mochila, y cuenta ganar a la primera.
- **Breslavia:** 30 pasos por el parque y la guía.
- **Baleares:** 30 pasos por Mallorca, Ra y Cis seguidos (con objetos entre uno y otro) y el DJ.
  - Para el DJ se cuenta llegando curado, porque se puede volver a Palma en el llaüt a curarse.
- **El grupo entero:**
  - El mismo equipo de campeón, subido a nivel 60-65.
  - Mochila preparada: 20 Bunyols, 10 Cocas, 8 Cremaets, 2 Paellas y las Orxatas que tenga.
  - Los 10 seguidos, con objetos entre combate y combate.

### Niveles (bajados con la sim)
Los bichos de la guía, del DJ y del grupo son todos evoluciones finales (~470 de estadísticas), y los de los líderes hasta ahí no. Con el "as ~2 por encima" del doc (guía 36-40, DJ 38-42) se ganaba un 0-2 %. Así que los niveles se bajaron hasta el objetivo del encargo (70-90 %):

| Entrenador | Equipo | IA |
|---|---|---|
| Guía de Breslavia | Polpàs 24 · Ratpenat Reial 26 · Pierogot 27 · **Nan de Bronze 28** | 0,3 |
| Ra (Pingüino) | Pilotari 31 · Pilotàs 33 | 0,4 |
| Cis (Pingüino) | Gatàs 31 · Vacona 33 | 0,4 |
| DJ de L'Oblit | Sombrillot 27 · Ensaïmada 28 · Sobrassada 28 · Altaveuàs 29 · **Medusot 31** | 0,3 |
| El grupo | Félix 59, Joseja 59, Juan 60, Gregor 60, Villa 61, Ra 61, Alvarito 62, Cis 62, Alex 63, **Javi 64** | 0,4 |

- El bicho de Agua de la guía es **Polpàs**, no Sardinot. Con Sardinot, Anguileta se quedaba en el 35-46 %: un Agua puro le hace muro.
- El grupo va 6 niveles por debajo del 65-70 del doc. Con 65-70 salía un 9-16 % (el doc deja usar "el que dé la sim").

### Normal (con Tupper, 1500 partidas por inicial)
| | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Liga de un tirón | 51 % | 60 % | 65 % | 40-60 % |
| Liga de un tirón sin Orxata (orxata=0) | 48 % | 51 % | 11 % | (para comparar) |
| Guía de Breslavia (5 medallas) | 85 % | 93 % | 71 % | 70-90 % |
| Pingüino: Ra y Cis seguidos (6 medallas) | 93 % | 83 % | 74 % | 70-90 % |
| DJ de L'Oblit, curado | 95 % | 75 % | 73 % | 70-90 % |
| DJ de L'Oblit, sin curar después del Pingüino | 69 % | 33 % | 39 % | — |
| El grupo entero (nv 60-65) | 68 % | 46 % | 48 % | 40-70 % |

### Fácil
| | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Liga de un tirón | 100 % | 99 % | 97 % |
| Guía de Breslavia | 100 % | 100 % | 99 % |
| Pingüino | 100 % | 100 % | 100 % |
| DJ de L'Oblit | 100 % | 100 % | 100 % |
| El grupo entero (nv 60-65) | 79 % | 63 % | 60 % |

Lo que se sale un poco de la franja:
- Xufeta en la Liga (65 %) y Anguileta contra la guía (93 %).
- Brasilla contra el DJ (95 %) y en el Pingüino (93 %).

## 6. Pruebas (iPhone 13)
- `scripts/pruebas/viaje_breslavia.cjs`: ida y vuelta con la mochila, los 12 enanitos, la guía, el Nanet y el Nan de Bronze.
- `scripts/pruebas/viaje_baleares.cjs`: ida, el piso, el llaüt, el talaiot con el camino del resolvedor, el Sargantanot, los 4 tramos, la vuelta y la madre.
- `scripts/pruebas/grupo_entero.cjs`: el chat, la puerta, Fu, los 10 sin curar, Javi a las 23:30, la cremà, la sudadera en el mapa, la Sala de la fama, y que al perder se corta la tanda.
- `scripts/pruebas/orxata.cjs`: el regalo, que no se repite, la venta desde la 7ª medalla, el uso desde la mochila y que en combate no vale.
- `scripts/pruebas/alcance.py`: que todo se alcanza, que ningún NPC está encima de algo sólido y que nada está a menos de 2 casillas del borde, en los 11 mapas nuevos.
- También: `textos_caben.cjs` y `sin_zoom.cjs`.
- **Repaso (recorridos jugados, sin teletransportar):** `scripts/pruebas/jugar.cjs` anda, habla, pelea y guarda pulsando teclas. `recorrido_breslavia.cjs`, `recorrido_baleares.cjs` y `recorrido_grupo.cjs` juegan cada viaje y el grupo entero, guardan y cargan a mitad (Rynek, piso, talaiot, entre tramos y entre combates) y revisan cada mapa (NPCs que tapan, borde, felpudo y flecha).
- `scripts/pruebas/textos_fase11.cjs`: todos los textos nuevos de la fase 11 por la caja de diálogo de verdad, en el iPhone 13 y a 360 px (`MOVIL=360` en `lib.cjs` para cualquier prueba).

## Decisiones y versiones sencillas
- **Iconos de los objetos nuevos** (`objetos/items/fase11/`): son provisionales, copias con el color cambiado de iconos que ya había. Se sacan con `scripts/iconos_fase11.py`. Hay que cambiarlos por los definitivos.
- **La enfermera de los centros de viaje** usa el muñeco de `clase_madre_parque`, porque no hay uno de enfermera.
- **El minijuego de la mochila** solo está en el viaje. El menú de minijuegos es del modo noche (rama `main`) y no se toca.
- **Los guantes y la pulsera** son recuerdos, objetos clave sin efecto. El doc no les da ninguno.
- **Marxalenes de noche:** no hay un filtro de noche para todo el mapa del barrio. Lo que va de noche es la terraza de Fu (el mismo filtro azulado del cauce, con luces), y en Marxalenes solo se abre la puerta.
- **`final_noche`** no está en esta rama, así que sale la cremà con otro texto, como dice el doc.
- **Fondo de combate:** el grupo usa `turia_noche`; Ra y Cis, `baleares`; y el DJ, el del club de Villa.
- **Bichos quietos:** un bicho quieto del mapa (Nan de Bronze, Sargantanot) desaparece en cuanto lo capturas o lo debilitas. Antes se quedaba hasta salir del mapa.
- **Sin el sello del carnet** para los viajes: no se pedía y el carnet no tiene sitio pensado para ellos.
