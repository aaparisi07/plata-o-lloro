# Aventura de bichos — LOS 8 GIMNASIOS (puzles, entrenadores y líderes)

Orden y niveles según `docs/aventura-mundo.md`; frases según `docs/aventura-historia.md`. Diálogos en castellano.
Todos los gimnasios: interior de una sola planta (o dos salas), tiles de 16 px, el líder al fondo. Si pierdes contra el líder, vuelves al centro de curación y el puzle queda resuelto (no hay que repetirlo).
Cada puzle tiene que poder resolverse en 2–4 minutos en el móvil.

---

## 1. MARZ — Marxalenes · Ninot · Medalla Careta
**Puzle: el gimnasio a oscuras** (rediseño del 24/12, idea de Alex; sustituye a "pillar a Marz"). Un laberinto de 4 tramos, de abajo arriba, completamente a oscuras: al entrar solo ves tu casilla.
- En cada uno de los 3 primeros tramos hay un entrenador escondido que mira al único camino hacia la puerta del tramo siguiente. Te ve y te reta. La puerta no se abre ("Demasiado oscuro para seguir...") hasta que le ganas.
- Cada entrenador que ganas agranda tu luz (1 casilla al principio, luego 2 y 3) y enciende las antorchas: con el 1º, las de tu tramo y el siguiente; con el 2º, las del tercero; con el 3º, todo el camino hasta Marz.
- Marz conserva su "Tú no me has visto": mientras tanto, una sombra suya aparece 1,8 s cada 6 s en algún sitio de tu tramo, con una frase ("¿Marz? No conozco a ningún Marz.", "Uy, casi."...). No hay que pillarle: con los 3 entrenadores ganados se le ve arriba, esperándote, y se le reta hablándole.
- B abre la pausa de la sala (Seguir / Reiniciar la sala / Abrir el móvil). Reiniciar te deja en la entrada con los entrenadores ganados y la luz que tuvieras. Todo se guarda (sale de los entrenadores ganados).
- Mapa: `scripts/mapas_aventura.py` > `gimnasio` (puertas de tramo '1', '2', '3'; `marzSombras`, `tramos`, `antorchas` con su tramo). Código: `AvWorldScene.js` (`marzTramo`, `updateDark`, `updateMarz`). Prueba: `scripts/pruebas/marz_gimnasio.cjs`.
**Entrenadores:** Fallero despistado (Ninotet 6) · Fallera de cartón (Fumet 6, Ninotet 7) · Ninot sin cabeza (Ninotet 7, Fumet 8), el último antes de Marz. Los tres con vista 3.
**Marz:** Ninotet 8 · **Fumet 9**. Premio: Medalla Careta + 1 Mandarina.

## 2. FÉLIX — Paterna · Siesta · Medalla Coixí
**Antes:** Félix está tirado en el sofá de la entrada ("Ñah, yo paso"). Hay que traerle un **Cremaet** del bar de enfrente (te lo regalan si ganas al camarero, Hamaqueta 13).
**Puzle: "Si te paras, te duermes".** Cueva con pasillos y alfombras.
- Si te quedas quieto **3 segundos** en una casilla de alfombra, te quedas frito ("Zzz… te has quedado frito") y apareces en la entrada.
- Hay **sofás-trampa**: si pasas por delante, te sientas solo y pierdes 2 s (cuentan como quieto).
- Las zonas de piedra (sin alfombra) son seguras para pararse y pensar.
**Entrenadores:** Estudiante dormido (Mantet 13) · Estudiante en pijama (Ratpenat 13, Hamaqueta 14).
**Félix:** Hamaqueta 14 · Ratpenat 14 · **Mantàs 16**. Premio: Medalla Coixí + Valenbisi.

## 3. JUAN — Riba-roja · Huerta · Medalla Mànega
**Puzle: "El interrogatorio".** Invernadero de 3 salas. En cada sala hay una **pizarra** con el plan de una quedada ("Viernes, 22:30, en el Rioja. Viene Gregor con el i20"). Al llegar a la puerta, Juan pregunta por el altavoz:
- "¿A qué hora habéis quedado?" · "¿Dónde?" · "¿Quién lleva el coche?" (3 opciones; la respuesta está en la pizarra de esa sala).
- Si fallas: "¿Seguro? Vale, pero primero habla con mi vecino" → combate contra un labrador y la pregunta cambia.
- Además, **mangueras** que riegan en un ritmo fijo: si te mojan, vuelves al principio de la sala.
**Entrenadores:** Labrador (Bajoqueta 18, Taronjeta 18) · Labradora (Carxofeta 19) · Labrador del futbolín (Caragol 19, Abelleta 19).
**Juan:** Garrofó 19 · Carxofeta 20 · **Taronger 21**. Premio: Medalla Mànega + 2 Bunyols.

## 4. RA — Mislata · Lucha · Medalla Xiulet
**Puzle: "Gana a los benjamines".**
1. En el campo, 3 entrenadores futbolistas en formación. Hay que ganarles a los 3 (en cualquier orden).
2. **Tanda de penaltis** contra el portero: 3 tiros, eliges izquierda / centro / derecha con la cruceta; el portero se tira según un patrón con un poco de azar. Necesitas 2 goles. Si fallas, Ra: "Otra vez. Y concéntrate." (repetir sin límite).
**Entrenadores:** Benjamín delantero (Pilotet 22) · Benjamín defensa (Pilotet 21, Mosquit 21) · Benjamín portero (Panerolassa 23).
**Ra:** Mosquitigre 23 · Pilotari 24 · **Pilotàs 25**. Premio: Medalla Xiulet + 1 Coca de llanda.

## 5. JOSEJA — Torrent · Normal · Medalla Cotxet
**Puzle: "El escondite".** El gimnasio está vacío: Joseja se ha ido "un momento".
- Por Torrent, 3 vecinos dan pistas ("Ha pasado con un carrito hacia la torre", "Estaba en el kebab", "Se ha sentado en el parque").
- En cada sitio encuentras **solo el carrito** y una nota ("Vuelvo en 5 min"). En el tercero, Joseja asoma por una esquina (pose `_reto` de su sprite).
- Vuelve al gimnasio (la torre) y combate en lo alto. Hay que hablar bajito: si corres dentro de la torre (pulsar B), "¡Que se despierta el crío!" y te echa a la entrada.
**Entrenadores (en la torre):** Padre con carrito (Rateta 26, Colomet 26) · Madre del parque (Fartonet 27).
**Joseja:** Fartó 27 · Ratassa 27 · Colom de Plaça 28 · **Gatàs 29**. Premio: Medalla Cotxet + 2 Cremaets.

## 6. GREGOR — El Saler · Agua · Medalla Ham
**Puzle: "Pesca la llave".** Muelle sobre el agua con pasarelas de madera.
1. Un pescador te deja una **caña vieja** en la entrada.
2. Hay 3 puntos de pesca marcados con burbujas. En cada uno sale algo: una **bota**, una **lata** y la **llave** (la llave siempre en el tercero que pruebes). Pescar puede sacar un bicho salvaje de agua.
3. Con la llave abres la caseta de las **palancas**: cada palanca gira una pasarela 90°; hay que dejar un camino recto hasta Gregor (3 palancas, 4 posiciones cada una).
**Entrenadores:** Pescador (Sardineta 30, Musclet 30) · Pescador de bota (Polpet 31) · Pescadora (Meduseta 31, Granota 31).
**Gregor:** Clòtxina 30 · Polpàs 31 · Medusot 31 · **Sardinot 33**. Premio: Medalla Ham + Canya de Gregor + Barca de l'Albufera.

## 7. VILLA — Benimaclet · Sonido · Medalla Micro
**Puzle: "Pon el flow".** Club con 4 puertas en fila. Suena un ritmo (chiptune original, ~100 bpm) y en el suelo parpadean las casillas al compás.
- Para abrir cada puerta: pulsar **A 4 veces seguidas al ritmo** (margen ±120 ms). Cada puerta va un poco más rápida.
- Si fallas, suena un **acople**, la puerta te empuja 3 casillas atrás y Villa rima algo ("Has fallado el compás, vuelve para atrás").
- Opción de accesibilidad en ajustes: margen ampliado (±250 ms).
**Entrenadores:** Músico de banda (Xirimiteta 33, Tabalet 33) · DJ (Altaveuet 34) · Rapero (Gaiteta 34 si ya fuiste a Asturias; si no, Tabalet 34).
**Villa:** Dolçainot 34 · Tabalàs 35 · Traca 35 · **Altaveuàs 37**. Premio: Medalla Micro + 1 Llimona.

## 8. ALVARITO — Marxalenes en Fallas · Fuego · Medalla Metxa
**Puzle: "Llega antes de la traca".** La explanada de la falla durante la **mascletà**. Cuenta atrás de 60 s.
- El suelo está dividido en franjas. Cada 4 s explota una franja (aviso: la franja parpadea en rojo 1 s antes) y se queda **humo** 3 s: no se puede pasar.
- Hay que llegar hasta Alvarito, en la mesa de mezclas del fondo, antes de la **traca final**.
- Si te pilla una explosión o se acaba el tiempo: "¡PUM!", la pantalla tiembla y vuelves al inicio con los oídos pitando (sin daño a los bichos).
**Entrenadores (al llegar):** Fallero de la directiva (Bunyolàs 38, Bengalàs 38) · Fallera mayor (Fumarola 39).
**Alvarito:** Bunyolàs 39 · Fumarola 39 · Bengalàs 40 · Gambot 40 · Llaunàs 41 · **Traca 42**. Premio: Medalla Metxa + 1 Paella.

---
**Sprites de entrenadores de gimnasio:** se reutilizan las clases de `sprites/personajes/ruta_*.png` (estudiante, labrador, futbolista, madre, pescador, músico, faller/fallera). Los líderes usan `entrenadores/lider_<nombre>.png`.
**Datos:** los equipos van en `entrenadores_aventura.json`; los parámetros de cada puzle (tiempos, ritmos, posiciones) en `src/data/historia/gimnasios.json`, nunca escritos a fuego.

## Piezas de interior de los gimnasios
En `public/assets/interiores/<lider>_<pieza>.png` (ancho múltiplo de 16 px). Las que cambian de estado vienen en dos versiones:
- Marz: `marz_antorcha` / `marz_antorcha_on`, `marz_candelabro` / `marz_candelabro_on`, `marz_niebla`, `marz_valla` (muros del laberinto)…
- Félix: `felix_alfombra`, `felix_alfombra_larga` (casillas donde te duermes), `felix_sofa`, `felix_sillon` (sofás-trampa), `felix_burbuja` (Zz)…
- Juan: `juan_aspersor` / `juan_aspersor_on`, `juan_pizarra`, `juan_altavoz`, `juan_puerta`, `juan_pared_cristal`…
- Ra: `ra_porteria`, `ra_porteria_peq`, `ra_balon`, `ra_banquillo`, `ra_marcador`… (el punto de penalti: dibújalo como una marca blanca de 2×2 px sobre el césped).
- Joseja: `joseja_carrito`, `joseja_vigilabebes`, `joseja_escalera`, `joseja_mesa_nota`, `joseja_almena`…
- Gregor: `gregor_pasarela_v`, `gregor_pasarela_h`, `gregor_cruce`, `gregor_palanca_arriba` / `gregor_palanca_abajo`, `gregor_caseta`, `gregor_burbujas`, `gregor_bota`, `gregor_lata`, `gregor_llave`…
- Villa: `villa_suelo` / `villa_suelo_morado` / `villa_suelo_cian` (casillas que parpadean al ritmo), `villa_puerta` / `villa_puerta_abierta`, `villa_altavoz`, `villa_cabina_dj`…
- Alvarito: `alvarito_aviso` (casilla roja de aviso), `alvarito_explosion`, `alvarito_humo` / `alvarito_humo_ancho` (franjas bloqueadas), `alvarito_mesa_dj`, `alvarito_valla`…
