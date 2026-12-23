# Aventura de bichos — FASE 5 (hecha)

Torrent → Ruta 7 → la Albufera (la Senyora, Javi y Gregor) → El Saler (Fredy 5, el gimnasio de Gregor y el puerto) → Cullera (desvío).
Es el principio del ACTO 3 y se juega seguido con la misma partida. El código nuevo está en `src/scenes/aventura/acto3.js` (mixin de `AvWorldScene`, como `acto2.js` y `acto2b.js`).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 5)
Casillas nuevas en la leyenda:
- `A` arrozal: hierba, zona `arrozal`.
- `n` arena, `N` arena mojada.
- `d` dunas con hierba oculta.
- `Z` / `Y` agua poco profunda / profunda (sólidas a pie).
- `j` tablones, `Q` adoquín, `R` losas.

Todos usan el tileset `tiles/suelos_exterior`.

- **Ruta 7** 50×24 (sale de la puerta sur de Torrent). Arrozales con acequias y pasarelas, barracas y el lago al sur con un pantalán.
  - Hay dos islas a las que solo se llega en **barca**:
    - Isla 1: la Paella.
    - Isla 2: una Mandarina y el **Tortugàs** quieto (nv 33). Se lucha una vez y se puede capturar.
  - Entrenadores:
    - Labrador, Pescadora y Pescador del arrozal.
    - Pescador del pantalán (opcional: solo se le ve desde el pantalán).
    - 2 reclutas del Team Visto.
  - Objetos: 2 Bunyols y 2 Mandarinas por el suelo.
- **La Albufera** 30×22, un mapa aparte entre la Ruta 7 y El Saler. El lago arriba, la playa, el camino y un embarcadero largo hacia el centro del lago.
- **El Saler** 40×34.
  - Al norte: el centro, el gimnasio de Gregor y una casa.
  - Calle con la vecina.
  - Al sur: el estanco, la casa de la iaia, el **puerto** y otra casa.
  - Playa con socorrista, mar y un embarcadero.
  - Pinar en los bordes.
  - La salida norte (Ruta 8) queda "Próximamente" hasta la fase 6.
  - Al este, la playa sigue hasta Cullera.
- **Gimnasio de Gregor** 17×23: un muelle sobre el agua con las piezas `interiores/gregor_*`.
- **Puerto** 16×12, interior con las piezas `puerto_*`. Hay un mostrador como el del aeropuerto, y el destino Baleares sale "Próximamente". Se entra con 6 medallas.
- **Cullera** 32×24 (desvío opcional). El pueblo con el castillo, el paseo, las dunas (zona `costa`), la playa con turistas, un chiringuito y el mar.

## Historia
- **La Albufera.** Al cruzar la playa se dispara la escena:
  1. Gregor está pescando.
  2. Su frase del guion.
  3. Los reclutas en barca rodean a la Senyora (`legendario_senyora_albufera`, animada flotando).
  4. Javi, en la punta del embarcadero.
  5. **Combate contra Javi**: VS del Team Visto, música `team_visto`, fondo `albufera`.
  6. Al ganarle, Javi se sube a una barca y se va remando con los reclutas.
  7. La Senyora se sumerge y deja una **luz** en el agua (cartel "luzSenyora"). Es el flag `javiAlbufera`, el gancho para el postgame: al atardecer y con 8 medallas.
  8. Gregor pesca la bota ("Bueno, cuenta.") y se va a su gimnasio (flag `gregorBota`).
  - Si pierdes contra Javi, al volver se repite el combate.
- **Chat del grupo**: bloque nuevo `albufera` (después de la escena y antes de la medalla 6) y el de la medalla 6 que ya existía.
- **Fredy 5** sale a la entrada de El Saler después de la Albufera, con su frase del guion.

## Gimnasio de Gregor "Pesca la llave" (`gimnasios.json` → `gregor`)
1. El pescador de la entrada te deja la **caña vieja** (solo sirve dentro del gimnasio).
2. Hay 3 puntos con **burbujas**. Al pescar en uno sale, por orden, la bota, la lata y la **llave**: la llave siempre en el tercero que pruebes, sea cual sea.
   - Antes del hallazgo, con probabilidad `probBicho` (0,3), pica un bicho de agua de la tabla `encuentros.gimnasio_gregor.pesca`, y el punto sigue con burbujas.
3. Con la llave se abre la **caseta**: se quita la cuerda del muelle (`cerrojos`) y se desbloquean las palancas.
4. Hay **3 palancas**, cada una en su islote. Cada palanca gira 90° una **pasarela** de 3 casillas que pivota sobre su centro. Las pasarelas cubren casillas de agua: se pisan solo donde están.
   - Comprobado con un resolvedor (BFS sobre posición y estados): el puzle tiene solución, de 6840 estados alcanzables ninguno deja al jugador encerrado, y la solución más corta es de 58 pasos.
   - Orden obligado: palanca 3 (arriba), palanca 2 (derecha), palanca 1 (izquierda). Cada una se pulsa una vez y quedan las 3 pasarelas en vertical, en línea recta hasta Gregor.
   - Una palanca no gira si la pasarela te dejaría en el agua.
5. Sonidos: `lanzar_cana`, `picada`, `chapoteo`, `palanca` y `pasarela`.
6. **Premio**: Medalla Ham + **Canya de Gregor** + **Barca de l'Albufera** (objetos clave).

## Pesca (sistema)
- Con la Canya, mirando al agua: A, o "Usar" en la mochila (objeto clave con `usa: "pescar"`).
- Desarrollo:
  1. `lanzar_cana`.
  2. Espera aleatoria (`gimnasios.json` → `pesca.esperaMin` / `esperaMax`).
  3. `picada`, "¡Ha picado!" y un temblor.
  4. Ventana para pulsar A: `ventana` (700 ms), o `ventanaFacil` (1100 ms) en modo fácil.
- Si aciertas: combate con un bicho de agua de la tabla `pesca` de la zona (`encuentros.json`).
- Si no: "Se ha escapado...". Si pulsas antes de que pique, se espanta.
- El prota usa `prota_*_pesca` (un fotograma por dirección), con sedal y corcho dibujados.
- Tablas de pesca: Ruta 4, Riba-roja, Ruta 7, la Albufera, El Saler, Cullera y el gimnasio de Gregor.

## Barca (sistema)
- Con la Barca, mirando a agua navegable de un mapa con `barca: true`: A → "¿Subir a la barca?". Si también tienes la Canya, te pregunta: Pescar / Subir a la barca / Nada.
- En barca te mueves por el agua con `prota_*_barca` (animación de remar). Al pisar tierra te bajas.
- Hay encuentros en el agua (tabla `barca` de la zona).
- Mapas navegables: Ruta 7, la Albufera, El Saler, Cullera y **Ruta 4**, cuya isla, con la Coca de llanda, ya se alcanza. El agua de las demás rutas antiguas sigue cerrada.
- El mar de El Saler y el de Cullera se navegan, pero no hay paso en barca entre mapas.

## Equilibrio (sim `npm run sim:aventura -- fase=5`, 800 partidas por inicial, jugador normal, con Tupper)
| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Javi (Albufera) | 86 % | 67 % | 70 % | 65–85 % |
| Fredy 5 | 80 % | 85 % | 77 % | 60–85 % |
| Gregor | 72 % | 75 % | 88 % | 70–90 % |

Nivel del inicial al llegar a Gregor: 35,2 / 32,6 / 33,4.

Cambios hechos para cuadrar:
- **Gregor**: equipo del doc subido de nivel (Clòtxina 30, Polpàs 31, Medusot 31, **Sardinot 35**) con ataques fijados.
  - Gregor "pesca tranquilo": Burbuja e Hidropulso en vez de Surf.
  - Polpàs muerde (Mordisco, tipo Bicho) y la Medusot pica (Picadura), para que la Xufeta no se lo pase andando.
  - IA 0,25.
- **Javi**: Tirantàs 37 (el doc dice 34; solo sube), IA 0,75.
- **Fredy 5**: inicial con ventaja a nivel 34–39 según tu inicial, más Colom de placa 33 y Gatàs 33 (antes llevaba Bunyolàs, que con la Xufeta era doble fuego).
  - `segun_inicial` admite ahora `[nivel, ataques]` (motor y sim): el Fogueret de Fredy contra la Xufeta va con Rueda de fuego y sin Lanzallamas.
- **Iniciales**, lista de ataques (como pasó con la Xufeta en el acto 2):
  - Fogueret y Cremadrac aprenden **Masclet** (Petardo) al 30.
  - Anguilot y Allipebre aprenden **Petardito** al 24 y **Masclet** al 30 (anguila eléctrica).
  - Xufo y Orxatot aprenden **Excavar** al 30 (la chufa crece bajo tierra).
  - Sin esto, el Fuego y el Agua se quedaban sin nada útil contra el gimnasio de Agua (20 % de victorias).

## Decisiones tomadas (Alex no estaba)
- La Albufera es un **mapa propio** entre la Ruta 7 y El Saler. Las rutas solo dicen "Ruta 7 → El Saler".
- El **puerto** está en El Saler (en el mapa del móvil, el lugar "puerto").
- **Cullera** se alcanza por la playa de El Saler.
- El **Tortugàs** es un encuentro fijo en la isla 2 (nv 33), además de salir en la tabla de la barca.
- **Javi** lleva solo el Tirantàs, como dice `aventura-mundo.md`.
- **Gregor** se va de la Albufera después de la bota y espera en el gimnasio.
- **Estanco**: los docs no dicen nada para las medallas 6–8, así que no se añade nada nuevo.
- Las frases nuevas sin guion (vecinos, socorrista, turistas, la taquillera) van en `ui_aventura.json`, en castellano coloquial.
