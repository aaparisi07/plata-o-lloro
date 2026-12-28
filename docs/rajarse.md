# Rajarse: los minijuegos de "me piro" (modo noche)

Cuando alguien ya te sigue en la noche, a mitad de camino puede intentar rajarse. Si le ganas su minijuego, sigue contigo; si pierdes, se baja.
Gráficos: `public/assets/minis/rajarse/` (ver su README). Todo el contenido (frases, preguntas, valores, listas) va en `src/data/rajarse.json`.

## 1. Reglas generales
- **Cuándo:** mientras vas andando con gente detrás. Cada uno que te sigue tiene un **30 %** de intentar rajarse en la noche, como mucho **una vez por noche** y nunca dos personas en el mismo tramo. Salta a mitad de un trayecto, no al entrar ni al salir de un sitio. Los números van en `rajarse.json > reglas`.
- **Aviso:** primero se para y suelta su frase de rajarse (en `frases.<id>.aviso`). Luego sale la pantalla del reto con su nombre, una línea de reglas y el botón EMPEZAR.
- **Duración:** 30–45 s por reto.
- **Si ganas:** frase de "va, vale, me quedo" y sigue. **Si pierdes:** frase de despedida, se baja, vuelve a su sitio de siempre y lo puedes reclutar otra vez más tarde como siempre. No hay revancha inmediata. Al perder sale el marcador y luego un mensaje: a dónde ha vuelto, cuántos llevas, que puedes volver a por él y que la plata del pique te la quedas.
- La pantalla del resultado, como todas las finales, sigue la regla de `src/systems/pantallaFinal.js`: un segundo sin contar la A, soltarla, y «A: seguir» solo cuando ya vale.
- **Javi nunca se raja.** Si alguna vez le toca, suelta su frase ("Yo ya estoy aquí, ¿no? Pues ya está") y no pasa nada.
- **Marz**, si está desbloqueado, tampoco se raja.
- El kit común de preguntas (`kit/`) se usa en Ra, Alex, Juan, Alvarito y Cis: `panel_pregunta`, botones (azul normal, naranja seleccionado, `boton_pulsado`, verde acierto, rojo fallo), `panel_vs` para comparar dos dibujos, `acierto`/`fallo`, `cronometro` con `barra_llena`/`barra_vacia` y los puntos de aciertos (`punto_vacio`/`punto_oro`).
- Desde el menú MINIJUEGOS se pueden jugar todos sueltos.

## 2. Gregor: la pesca
- Fondo `pesca/fondo`: el muelle arriba y el mar en corte abajo. Tu caña a la izquierda y la de Gregor a la derecha.
- Durante **30 s** van cruzando peces por el agua a distintas alturas y velocidades. Tocas un pez para pescarlo: sale la `salpicadura` y cae al `cubo`.
- Puntos: pez normal **+1**, `pez_dorado` **+3** (raro, rápido, uno o dos por partida), `bota` y `lata` **−1**.
- Gregor pesca sin prisa: un pez cada **3 s** de media y, cada dos o tres, se para **3,5 s** a contar algo (sale su globo).
- El pez que se lleva la A **brilla**; con la cruceta, el anzuelo se queda pegado a él. Tocando, vale con acertar cerca.
- Ganas si tienes **más** puntos que Gregor. El empate es suyo: "Pa' empatar no me quedo".

## 3. Ra: ¿cuál es más rápido?
- `panel_vs` con dos animales y su nombre debajo. Tocas el que crees que es más rápido. **5 preguntas, 6 s cada una.** Aciertas 3 o más y te sigue.
- **2 fáciles:** el rápido corre al menos el doble que el otro (caracol contra liebre). **3 difíciles:** entre un **10 y un 25 %** de diferencia, nunca menos, para que nadie pueda decir que el juego está mal.
- Los marcados como **discutidos** solo salen en preguntas fáciles.
- Las parejas se sacan solas de la tabla; no hay que escribirlas a mano.
- Al acertar, Ra suelta la velocidad ("¡El berrendo, a 88 km/h, chaval!").

Velocidad máxima aproximada en km/h, con los valores que más se citan:

| id | km/h | nota |
| --- | --- | --- |
| caracol | 0,05 | |
| perezoso | 0,25 | |
| tortuga | 0,3 | tortuga terrestre |
| raton | 13 | |
| rata | 13 | no emparejar con ratón |
| gallina | 14 | |
| cocodrilo | 17 | en tierra |
| cerdo | 17 | |
| mamba_negra | 20 | |
| ardilla | 20 | |
| abeja | 25 | |
| hipopotamo | 30 | |
| delfin | 35 | |
| perro | 35 | labrador |
| pinguino | 36 | nadando |
| elefante | 40 | |
| pulpo | 40 | discutido |
| gato | 48 | |
| zorro | 50 | |
| emu | 50 | |
| colibri | 50 | |
| libelula | 50 | |
| rinoceronte | 55 | |
| ciervo | 55 | |
| orca | 55 | |
| conejo | 56 | |
| oso_pardo | 56 | |
| leopardo | 58 | |
| jirafa | 60 | |
| lobo | 60 | |
| camello | 65 | |
| tigre | 65 | |
| cebra | 65 | |
| avestruz | 70 | |
| canguro | 70 | |
| caballo | 70 | al galope |
| tiburon_mako | 70 | |
| liebre | 70 | |
| galgo | 72 | |
| leon | 80 | |
| nu | 80 | |
| gacela | 80 | |
| berrendo | 88 | |
| paloma | 90 | |
| guepardo | 110 | |
| pez_vela | 110 | discutido |
| aguila_real | 240 | en picado |
| halcon_peregrino | 390 | en picado |

Los dos de "en picado" salen siempre con esa nota en la pregunta, y nunca contra un animal de tierra en una difícil.

## 4. Alex: el curro
4 preguntas con 3 respuestas; aciertas 3 y te sigue. 8 s por pregunta. Fondo `alex/fondo`; `movil_cuentas`, `dinero` y `celda` decoran la pregunta según el tema. Entre pregunta y pregunta, Alex suelta algo del curro ("Espera, que me escribe Croacia").

Preguntas (se sacan 4 al azar; ✔ = correcta):
1. ¿Con qué empieza siempre una fórmula en Excel? **=** ✔ · # · @
2. ¿Qué hace =SUMA(A1:A3)? **Suma de A1 a A3** ✔ · Multiplica A1 por A3 · Cuenta las celdas
3. ¿Qué tecla pone el $ en una referencia (A1 → $A$1)? **F4** ✔ · F2 · F12
4. ¿Qué es "B7"? **Una celda** ✔ · Una hoja · Una fórmula
5. ¿Qué función busca un valor en la primera columna de una tabla? **BUSCARV** ✔ · SUMAR.SI · CONCATENAR
6. ¿Qué sale si divides entre cero? **#¡DIV/0!** ✔ · #N/A · 0
7. Control + Z… **Deshace** ✔ · Guarda · Cierra Excel
8. ¿Qué hace =PROMEDIO(…)? **La media** ✔ · El máximo · La suma
9. En Tricount, cenáis 4 y la cuenta es de 80 €; pagas tú. ¿Cuánto te debe cada uno? **20 €** ✔ · 80 € · 26,67 €
10. Pagas tú 60 € de gasolina entre 3. ¿Cuánto te deben en total? **40 €** ✔ · 20 € · 60 €
11. En Tricount, ¿qué es "saldar"? **Pagar lo que debes** ✔ · Borrar el grupo · Añadir un gasto
12. Alguien paga 30 € y otro 10 €, y sois 2. ¿Quién debe a quién? **El de 10 debe 10 al de 30** ✔ · El de 30 debe 20 al de 10 · Nadie debe nada

## 5. Villa: batalla de rimas (opción A)
- Villa suelta una palabra con el `micro` y salen 3 palabras en botones. Eliges la que **rima en consonante** con ella. **10 s por ronda** (`reloj` de 5 trozos), **5 rondas**; aciertas 3 y te sigue.
- Las trampas: una rima solo en asonante (mismas vocales, distintas consonantes) y otra no rima. Con cada acierto, `aplausos` del corro; con cada fallo, `abucheo`.
- Cada ronda tiene la palabra, la correcta, la asonante y la que no rima, en ese orden:

| palabra | ✔ consonante | asonante (trampa) | no rima |
| --- | --- | --- | --- |
| casa | pasa | cama | perro |
| botella | estrella | tienda | mesa |
| paella | estrella | fuerza | torre |
| fiesta | siesta | piedra | gato |
| cubata | lata | casa | flor |
| Marxalenes | trenes | veces | silla |
| fallera | carrera | Valencia | zapato |
| petardo | pardo | barco | luna |
| huerta | puerta | fuerza | queso |
| naranja | zanja | cama | lápiz |
| horchata | patata | carta | nube |
| noche | coche | goce | árbol |
| colega | bodega | selva | playa |
| gol | sol | flor | casa |
| balón | camión | amor | pera |
| bar | mar | mal | silla |
| resaca | vaca | casa | tren |
| cerveza | cabeza | fuerza | ratón |
| Valencia | paciencia | tienda | coche |
| pelota | bota | loca | mesa |

Ojo con la tercera columna: Code tiene que comprobar que de verdad solo rima en asonante. Si alguna rimara en consonante sin querer, se cambia.

## 6. Juan: cuéntame una historia
- Tu personaje se inventa una historia corta: se genera con una plantilla de 6 datos (quién, dónde, cuándo, qué pasó, con qué y cómo acabó), pero solo **4** de los datos salen en el texto.
- La historia sale en el `pergamino`, de 4–5 líneas, durante **10 s** (se puede pasar antes con A). Luego se esconde.
- Juan hace **3 preguntas** sobre 3 de los 6 datos, al azar. Para cada una eliges:
  - **"¡Ya te lo he dicho!"** si ese dato estaba en la historia, o
  - **"Pues…"** (contestar) si no lo estaba.
- Salen siempre las 3, con **12 s** cada una, y hay que acertar las 3 (así un jugador normal gana ~65 %). La pregunta lo dice claro: «¿Y dónde era eso? ¿Me lo has dicho?», y los botones, «SÍ: ¡ya te lo he dicho!» y «NO: pues…». Mientras sale el acierto o el fallo, el reloj está parado (en todos los retos de preguntas). Cuando le respondes "¡Ya te lo he dicho!" bien, Juan suelta un "¿Sí? Pues no me he enterado, tío".

Datos de las plantillas, al azar:
- **quién:** el primo de Villa, una señora del mercado, el camarero del bar de Fu, un guiri con chanclas, el presidente de la falla, un perro con collar de fallera
- **dónde:** en el mercado de Russafa, en la playa de la Malva-rosa, en el cauce, en la Plaza del Ayuntamiento, en el bus 6, en una paella de la falla
- **cuándo:** el martes a las tres, en plena mascletà, a las seis de la mañana, el día de la Cremà, en Nochevieja, en agosto a 40 grados
- **qué pasó:** se le cayó el bocadillo, perdió el móvil, se puso a bailar, ganó un jamón en una rifa, se quedó encerrado, se comió una paella entera
- **con qué:** con un petardo, con un paraguas, con una horchata, con una guitarra, con un patinete, con un melón
- **cómo acabó:** acabó en la tele, acabó durmiendo en un banco, acabó de fallero mayor, acabó invitando a todo el bar, acabó llorando de risa, acabó con una multa

Ejemplo:
> "Ayer en el bus 6, a las seis de la mañana, un guiri con chanclas se puso a bailar con un melón. Te lo juro."

Ahí faltan "cómo acabó" y uno de los otros datos. Si Juan pregunta "¿Y cómo acabó la cosa?", hay que contestar ("Pues…"). Si pregunta "¿Dónde era eso?", es "¡Ya te lo he dicho!".

## 7. Alvarito: a ver quién se acaba antes el Monster
- Fondo `monster/fondo_barra` (barra del bar con dos taburetes; gráfico pendiente de Copilot). Tú a la izquierda y Alvarito a la derecha, cada uno con su retrato y su lata: una de las 12 de `monster/`, la tuya la eliges tú y la de Alvarito es siempre `lata_negra_verde`.
- Machacas A para beber: cada pulsación baja el nivel de tu lata, y Code dibuja una barra de nivel al lado.
- **Barra de atragantarse** (`medidor`): cada pulsación la sube y se vacía sola poco a poco. Si llega al rojo, **eructas** (`eructo`, nube grande): pierdes 2 s sin poder beber y la barra vuelve a cero. La gracia está en encontrar el ritmo sin pasarte.
- Alvarito bebe a ritmo fijo, unas 5 pulsaciones por segundo, y eructa una vez a mitad ("Perdón, perdón").
- Gana el primero que vacía la lata, que sale aplastada (`lata_aplastada`). Una partida dura unos 15–20 s. Ganas y te sigue.
- Detalles: gotas de sudor (`sudor`) cuando la barra pasa de amarillo, la espiral (`mareo`) al eructar y burbujas de "glu-glu" (`glu`) mientras bebes.
- Frases: si ganas, "Joder, ¿tú de qué vas? Va, me quedo". Si pierdes, "Aprende, chaval. Yo me piro".
- Los números (pulsaciones por lata, subida y bajada de la barra, ritmo de Alvarito) van en `rajarse.json > monster`.

## 8. Joseja: que no llore el bebé
- Fondo `bebe/fondo` con el bebé delante de la cuna. El bebé pide cosas con las burbujas `pide_*` (biberón, chupete, sonajero, pañal). Abajo hay 6 botones con los objetos: biberón, chupete, sonajero, pañal, osito y mantita.
- La burbuja sale muy grande, pegada al bebé (encima o, en pantallas bajas, a su lado). La primera petición da **7 s** y durante el primer segundo los botones no cuentan, para que dé tiempo a verla. Luego tienes **4 s** para darle lo que pide (al final, 1,5 s). Si aciertas, el bebé se pone en `bebe_feliz`; si tardas o fallas, pasa por `bebe_puchero` y llora (`bebe_llora`).
- **Trampa:** de vez en cuando hace puchero sin burbuja; eso es que quiere el **osito**.
- Dura **35 s**. Los pedidos se aceleran: empieza con uno cada 3,2 s y acaba con uno cada 1,3 s. Si llora **3 veces**, Joseja se baja ("Me voy, que el crío no para").

## 9. Félix: despiértale
- Félix se queda frito en la cama (`felix/fondo` con su retrato dormido encima y la `burbuja_zzz`).
- Salen **7** de los 10 objetos al azar. Eliges **3**, se usan uno a uno con su ruido (`ruido_peque`, `ruido_medio` o `ruido_grande`, según lo que valga) y, si la suma llega a **16**, se despierta y te sigue. Si no, se da la vuelta: "Ñah…".
- **Los valores son fijos y se deducen:** lo que más ruido hace, más despierta. Lo dice la ayuda, y una barra enseña cuánto le falta.

| objeto | valor | comentario al usarlo |
| --- | --- | --- |
| almohada | 0 | "Encima le has dado más sueño" |
| pluma | 0 | |
| cubo_agua | 2 | "Mojado y dormido. Ruido, poco" |
| movil | 3 | |
| gallo | 4 | |
| despertador | 4 | |
| aspiradora | 5 | |
| cacerola | 5 | |
| trompeta | 6 | |
| masclet | 8 | |

- Al sacar los 7 hay que comprobar que hay alguna combinación de 3 que llega a 16, y no más de 6. Si no, se vuelven a sacar.

## 10. Cis: ¿real o inventado?
- Fondo `cis/fondo` con el concurso en la tele. **4 preguntas** con 3 respuestas, solo 1 correcta; aciertas 2 y te sigue.
- Hay dos tipos de pregunta, mezclados:
  - "¿Cuál es de verdad?": 1 real y 2 inventados.
  - "¿Cuál me he inventado?": 2 reales y 1 inventado.
- El nombre va en una de las cajitas (`caja_azul`, `caja_verde` o `caja_rosa`). `pulsador` para contestar; `lupa` y `falso` para la resolución.
- **Solo nombres.** No se dice para qué sirven ni se habla de enfermedades.
- **Reales** (marcas que se venden en farmacias de España): Frenadol, Fortasec, Almax, Primperan, Gelocatil, Espidifen, Enantyum, Nolotil, Urbason, Flumil, Cinfamar, Rhinomer, Buscapina, Lizipaina, Blastoestimulina, Hemoal, Daflon, Mucosan, Bisolvon, Dalsy, Termalgin, Strepsils, Utabon, Bucometasana.
- **Inventados:** Resacatil, Cubatín Forte, Fallasol, Masclefén, Sobaquín, Ronquidol, Cuñadex, Paellamol, Petardín, Vermutil, Siestamol, Horchatín Plus, Pelotazo 500, Escaquín, Marxalenol, Tardeo Retard.
- **Easter egg del Permatrago:** una vez por partida, en una pregunta de "¿cuál me he inventado?", sale **Permatrago** como inventado. Al acertar, Cis suelta "¿Y sabes qué es el permatrago?", tú respondes "¿Qué es permatrago?" y Cis se descojona ("JAJAJA, ¡lo has dicho!"). Es el chiste de siempre.

## 11. Frases (en rajarse.json > frases)
Una de cada tipo como mínimo, en el tono del grupo (hay que revisar con Alex):
- **gregor:** aviso "Chavales, que mañana madrugo pa' pescar…" · gana "Bueno, va, una más" · pierde "Me voy al puerto, que pican"
- **ra:** aviso "Uf, yo me piro, que estoy reventao" · gana "Joder, sabes de bichos, ¿eh?" · pierde "Ni de animales sabes. Me voy"
- **alex:** aviso "Perdonad, que me llama Croacia…" · gana "Va, que el Excel puede esperar" · pierde "Me voy a acabar el informe"
- **villa:** aviso "Me rajo, que no hay nivel" · gana "Tienes flow, hermano" · pierde "Sin rima no hay fiesta"
- **juan:** aviso "Uy, ¿dónde íbamos? Yo creo que me vuelvo" · gana "Vale, vale, me quedo, cuéntame más" · pierde "Me he perdido, me voy pa' casa"
- **alvarito:** aviso "Voy a por un Monster y ahora vengo… o no" · gana "Joder, ¿tú de qué vas? Va, me quedo" · pierde "Aprende, chaval. Yo me piro"
- **joseja:** aviso "Tío, me llama la familia, que el crío no duerme" · gana "Bueno, se ha dormido, sigo" · pierde "Me voy, que el crío no para"
- **felix:** aviso "Ñah, yo paso" (y se tumba) · gana "Vaaale, ya voy…" · pierde "Zzz…"
- **cis:** aviso "Yo me voy a casa a ver la tele" · gana "Hostia, sabes más que el farmacéutico" · pierde "Me piro al sofá"
- **javi:** "Yo ya estoy aquí, ¿no? Pues ya está."

## 12. Norma: nada de zoom (para TODOS los juegos)
En cualquier pantalla, juego o minijuego, presente o futuro, el navegador no puede ampliar la página: ni con dos dedos, ni con doble toque, ni con Control y la rueda o +/−. Las flechas y el espacio tampoco pueden mover la página. Va en un sistema común (`src/systems/sinZoom.js`) que se activa en `main.js`, más el `<meta viewport>` del `index.html`, en las dos ramas.
