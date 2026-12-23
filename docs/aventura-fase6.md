# Aventura de bichos — FASE 6 (hecha)

El Saler → Ruta 8 (el cauce del Turia) → Benimaclet (el club de Villa) y los desvíos a Alboraya y Meliana.
La Ruta 8 también lleva a Marxalenes, que será el escenario de la fase 7. El código nuevo está en `src/scenes/aventura/acto3b.js` (mixin de `AvWorldScene`).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 6)
Casillas nuevas:
- `G`: césped alto, con encuentros de la tabla `hierba` de cada mapa.
- `e`: pista de running (roja).
- `M`: césped con flores.
- `y`: suelo del club de Villa (`interiores/villa_suelo`).

Mapas:
- **Ruta 8** 60×14, el jardín del viejo cauce. Tiene una pista de running de punta a punta, césped alto, palmeras, bancos, el puente de piedra y un puente de arcos.
  - Salidas:
    - Abajo, El Saler (se abre la salida norte, que era "Próximamente").
    - A la izquierda, **Marxalenes** (se abre la calle del este de Marxalenes).
    - Arriba, Benimaclet y Alboraya.
    - Arriba, la escalinata de la **Catedral**: hasta las 8 medallas sale "La campana del Micalet suena raro... vuelve cuando tengas las 8 medallas"; después, "Próximamente" (fase 7).
    - A la derecha, la **Ciudad de las Artes**, con **Borja** de portero (`cameo_borja`, a 1,5×): "Sin las 8 medallas no pasas, que me la cargo yo." Con 8 medallas, la Liga sigue "Próximamente".
  - Entrenadores del doc:
    - Runner ×2.
    - Músico de banda ×2.
    - Estudiante.
    - Turista.
  - Objetos del doc: Coca de llanda, Cremaet ×2 y Llimona ×2.
- **Alboraya** 30×24: calle con la horchatería, alquería, casas, un puesto y dos campos de chufa (Fartonet y Taronjeta, nv 32–34).
  - **Horchatería** (interior, con `expositor_horchata` y `dispensador_horchata`): la horchatera te da a elegir, una vez, entre el **Fartonet** (nv 30; al Trastero si llevas 6) y 3 Fartons.
- **Benimaclet** 36×30:
  - Arriba: centro, iglesia (`iglesia_benimaclet`) y el club de Villa (`gimnasio_villa`).
  - Abajo: estanco, 3 casas (una con vecina) y la plaza.
  - Al norte, Meliana.
- **Club de Villa** 15×26: 4 puertas (`villa_puerta` / `villa_puerta_abierta`) en fila, altavoces, bola de discoteca y la cabina de DJ con Villa detrás. Suena `villa_ritmo`.
  - Entrenadores: el músico, el DJ y el rapero.
  - El rapero lleva la Gaiteta si ya has jugado el capítulo de Asturias del modo historia, y si no, el Tabalet (`equipo_si` en `entrenadores_aventura.json`).
- **Meliana** 34×22 (desvío): huerta con alcachofas y lechugas, naranjos, pozo y la alquería de la pareja, que habla de la boda (Irene todavía no está).
  - Encuentros: Abelleta y Carxofeta (nv 32–35).

## "Pon el flow" (`gimnasios.json` → `villa`)
- Mirando a una puerta, A: "Pulsa A con el bombo: 4 veces seguidas". El suelo de delante parpadea en cian y morado con cada golpe.
- Hay que pulsar A **4 veces en 4 golpes seguidos**, cada una a menos de `margenMs` (120 ms) del golpe del bombo, o 250 ms con **MARGEN DE RITMO** (opción nueva en OPCIONES).
  - Con cada acierto suena `ritmo_ok` y el aviso cuenta 1, 2, 3, 4.
- **Cada puerta va más rápida**: el tema se acelera a `velocidad` = 1, 1,06, 1,12 y 1,22. La 4ª es la más rápida.
- Si fallas:
  1. Suena `acople` y la pantalla tiembla.
  2. La puerta te empuja 3 casillas hacia atrás.
  3. **Villa rima** una de sus frases de fallo, al azar. Si te quedas parado a medias, también rima.
  4. B cancela.
- **Sincronía con el reloj del audio** (`musicPos` en `avaudio.js`):
  - Se usa la posición real del tema en Web Audio (`seek`, en tiempo del tema, contando los cambios de velocidad), menos el retraso de salida del dispositivo (`outputLatency` o `baseLatency`). No se usa el reloj de la pantalla.
  - Los golpes caen cada 600 ms del tema (100 bpm, el bombo de `assets_src/audio/songs.py` empieza en 0).
  - Si no hay audio (silencio o el tema todavía no ha llegado), se usa un reloj propio y suena `metronomo` en cada golpe.
- Probado en un iPhone 13 emulado: pulsando en el golpe se abren las 4 puertas; con 260 ms de retraso falla; con margen amplio y 180 ms de retraso, entra.
- **Villa rima siempre**: reto, derrota, victoria, después, fallos y premio.
- **Premio**: Medalla Micro + 1 Llimona.

## Equilibrio (sim `fase=6`, 800 partidas, jugador normal, con Tupper)
| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Villa | 91 % | 74 % | 86 % | 70–90 % |

Nivel del inicial al llegar: 38,2 / 35,6 / 36,1.

Cambios para cuadrar:
- **Villa** con el equipo y los niveles del doc (Dolçainot 34, Tabalàs 35, Traca 35, **Altaveuàs 37**) e IA 0,2. Los ataques van fijados y van de Sonido: Eco, Canto, Chirrido y, solo el as, Estruendo.
  - Sin los Petardo, que contra el Agua eran doble daño. Sin ellos, la Anguileta ganaba un 3 %.
- **Anguilot y Allipebre** aprenden **Mareo** (Siesta) al 33: el Agua no tenía nada contra el Sonido.

## Decisiones tomadas
- La **Ruta 8** va de este a oeste, como el cauce. La Ciudad de las Artes queda al este (cerca de El Saler) y Marxalenes al oeste. Así se llega a Marxalenes andando para la fase 7.
- La **Catedral** es una escalinata desde el cauce. El edificio (`exterior/catedral.png`, 9×12 casillas) no cabe en el mapa de 14 filas: irá en su propio mapa en el clímax.
- **Borja** no se aparta del todo, pero no tapa el camino. La puerta de la Ciudad de las Artes es la que habla con su retrato. Con 8 medallas cambia su frase.
- **Sam** sigue en Torrent (fase 4), aunque `aventura-cameos.md` lo pone en Benimaclet.
- **Estanco**: los docs no añaden nada para las medallas 6–8.
- La horchatera da a elegir entre el Fartonet y 3 Fartons, como pedía "un Fartonet o un objeto".
