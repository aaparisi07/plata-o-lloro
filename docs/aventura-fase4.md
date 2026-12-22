# Aventura de bichos — FASE 4 (hecha)

Mislata → Ruta 6 → la nave del Team Visto → Torrent (el escondite de Joseja) → la torre → avión desde Manises.
Con esta fase termina el ACTO 2. Se juega seguido con la misma partida.

## Mapas (`scripts/mapas_aventura.py`, sección FASE 4)
- **Ruta 6** 16×44, vertical. Arriba, huerta sur con hierba y una valla metálica con su puerta. Abajo, el polígono de Torrent: naves pequeñas, palets, contenedor, carretilla, conos, cajas, bidones y farolas. En el centro está la nave del Team Visto, y su persiana central lleva a la nave.
  - Entrenadores: Jordi (padre con carrito) y Nelo (labrador).
  - Objetos: Coca de llanda, Llimona, Antimosquits y Taronja.
- **Nave del Team Visto**, 2 plantas y 3 salas. Música `team_visto`, fondo de combate `nave_visto`.
  - **Planta 1** (18×18): laberinto de flechas 1 → sala A, con los servidores, las cintas, las jaulas vacías, la pantalla del doble check y los reclutas 1 y 2.
  - **Planta 2** (18×16): laberinto de flechas 2 → sala C, con la pizarra de la OPERACIÓN SILENCIO (texto del guion), la pantalla, los reclutas 3 y 4 y la Paella al final.
  - Salida de emergencia al este, que vuelve a la Ruta 6.
  - **Flechas**: al pisar una, te deslizas en esa dirección hasta una casilla STOP, una pared o un obstáculo. Otra flecha por el camino te cambia la dirección (`pasoFlecha` en `acto2b.js`).
  - Los laberintos se han generado y comprobado con un solucionador (que se llegue a la meta, que no haya bucles ni trampas sin salida y que ningún dibujo tape una flecha). Soluciones:
    - Planta 1: ↑↑↑ →×5 ↑×4.
    - Planta 2: ↑ ←← ↑ ←←← ↑ ←← → ↑.
- **Torrent** 34×38. La calle mayor tiene el centro, el kebab de Sam y el estanco. Abajo a la izquierda, la torre (gimnasio de Joseja). Abajo a la derecha, el parque con su fuente y sus bancos. Cuatro casas al sur (cerradas). La salida sur (Ruta 7) es "Próximamente".
- **Kebab de Sam**: barra, mesas y Sam (cameo, retrato `cameo_sam`). Vende un kebab por 100 de plata.
- **Torre de Joseja** 13×20: no se puede correr (`sinCorrer`). Si mantienes B, sale "¡Que se despierta el crío!" y vuelves a la entrada.
- **Aeropuerto de Manises** 16×12, con las piezas `aero_*`, mostrador, azafata y cartel de vuelos.
  - Se entra por la Ruta 5 con 5 medallas. Antes, "Vuelos a partir de la 5ª medalla".
  - En el móvil, el metro de Manises deja en la puerta del aeropuerto.

## Historia
- **Javi** al fondo de la sala C, la primera vez que pasas:
  1. Aparece mirando el móvil.
  2. Te mira.
  3. Doble check azul a pantalla completa: "Visto".
  4. "Ya te contestaré." y se va.
  - Queda guardado (`javiNave`).
- **El escondite de Joseja** (gimnasios §5):
  - La torre está vacía, con una nota en la mesa. Tres vecinos dan las pistas: la vecina de la calle, el vecino del kebab y la iaia del parque.
  - En cada sitio (la torre, el parque y el kebab) solo está el carrito, con "Vuelvo en 5 min".
  - En el tercer carrito, sea cual sea, aparece Joseja (retrato en pose de reto): "Te espero en la torre…".
  - Dentro de la torre: padre y madre del parque, y arriba Joseja.
  - Premio: Medalla Cotxet y 2 Cremaets. Fondo `gym_joseja`.
- **Avión**: en el mostrador eliges destino.
  - Asturias: guarda la partida, lleva al capítulo de Asturias del modo historia y, al salir (B), vuelve al aeropuerto, donde la azafata te da la bienvenida.
  - Breslavia y Baleares: "Próximamente".
  - El acceso "Viajes (beta)" del menú de pausa se ha quitado.
- El chat del grupo saca el bloque `medalla5` al conseguir la quinta medalla.

## Equilibrio (`npm run sim:aventura`, jugador normal, sin farmear, con Tupper)
La simulación llega hasta Joseja: Ruta 6, los 4 reclutas seguidos sin curar, Torrent (centro y estanco), padre, madre y Joseja.

Llegada real del inicial: **nave 29-32**, **Joseja 32,0 / 29,8 / 29,2** (Brasilla / Anguileta / Xufeta). Joseja sube (punto B):

| | Diseño | Ahora |
|---|---|---|
| Joseja | Fartó 27 · Ratassa 27 · Colom de Plaça 28 · Gatàs 29, IA 0,85 | Fartó 29 · Ratassa 29 · Colom de Plaça 30 · **Gatàs 32**, IA 0,55, ataques fijos |
| Reclutas 3 y 4 | IA normal | IA 0,3 (seguidos y sin curar se comían al equipo) |
| Fredy 3 | IA 0,5 | IA 0,3 |
| Fredy 4 | inicial con ventaja 28 | inicial con ventaja 30 |

- **Ataques fijos de Joseja**:
  - Ratassa y Colom de Plaça no llevan Golpe cuerpo ni Tornado.
  - Fartó lleva Descanso y Gatàs lleva Golpe cuerpo.
  - Con los ataques que aprenden solos, Joseja con Xufeta quedaba entre el 13 % y el 22 % hasta a nivel de diseño.
- **La Xufeta aprende distinto** (`bichos.json`, Xufeta y Xufo):
  - Hoja afilada (55) pasa a nivel 15.
  - Somnífero, a nivel 20.
  - A nivel 26, el ataque nuevo **Tormenta de hojas** (Huerta, 90), como Cremà y Surf de los otros dos iniciales.
  - Antes era el único inicial que llegaba a la fase 4 con un ataque de 55 como el más fuerte. Esto también sube a la Xufeta contra Ra (55 → 70 %).
- Pista nueva de la iaia del parque: contra los bichos de Joseja (Normal), los de Lucha van de maravilla.
- Los entrenadores de la Ruta 6, padre y madre se quedan con los niveles del diseño (se ganan casi siempre). Los encuentros salvajes tampoco se han subido.

## Tablas de equilibrio (1500 partidas por inicial, victoria al primer intento)

**Normal (con Tupper)**

| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Marz | 86 % | 90 % | 65 % | Xufeta ≥60, otras ≤95 |
| Fredy 2 | 68 % | 82 % | 62 % | 60-85 |
| Félix | 85 % | 71 % | 68 % | 70-90 |
| Fredy 3 | 60 % | 90 % | 67 % | 60-85 |
| Juan | 93 % | 73 % | 83 % | 70-90 |
| Ra | 88 % | 86 % | 70 % | 70-90 |
| Fredy 4 | 85 % | 90 % | 65 % | 60-85 |
| Joseja | 90 % | 89 % | 71 % | 70-90 |

**Fácil**: 96-100 % en todo, salvo Fredy 1 (que se puede perder, como en el diseño).

**Sin Tupper** (solo se da si la partida es de antes del cambio de la iaia):

| Combate | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Fredy 2 | 19 % | 35 % | 44 % |
| Félix | 68 % | 41 % | 54 % |
| Fredy 3 | 23 % | 53 % | 52 % |
| Juan | 35 % | 18 % | 65 % |
| Ra | 86 % | 62 % | 59 % |
| Fredy 4 | 20 % | 29 % | 12 % |
| Joseja | 93 % | 55 % | 40 % |

Lo que no cuadra del todo:
- **Félix con Xufeta** (68 %) se queda un pelo bajo.
- **Juan con Brasilla** (93 %) y **Fredy 4 con Anguileta** (90 %) se pasan un poco, por tipos.
- **El as de cada líder** queda entre 0 y 2 niveles por encima del inicial. Llevarlo siempre a +2 sobre el inicial que más sube (Brasilla) deja al que menos sube al 30-50 %.

## Decisiones tomadas sin preguntar
- Nombres inventados:
  - Jordi (padre de la Ruta 6) y Nelo (labrador).
  - Marc (padre de la torre) y Lucía (madre del parque).
- **La torre de Joseja** usa el dibujo `edificios/historia/gimnasio_joseja.png`, que ya es una torre. `torre_paterna` no cabía sin tapar el estanco.
- **El kebab de Sam está en Torrent**, como pide el encargo, aunque `aventura-cameos.md` lo situaba en Benimaclet.
- **Los carritos se ven siempre** en los 3 sitios. Las pistas de los vecinos solo dicen dónde mirar. Joseja aparece en el tercer carrito que encuentres, sea cual sea.
- **La nave** tiene 2 plantas y 3 salas (dos laberintos y la sala de la pizarra), más una salida de emergencia para no tener que repetir los laberintos.
- **La azafata** del aeropuerto usa el muñeco de la madre (`ruta_madre`), porque no hay sprite de azafata.
- **Asturias se juega desde el hub** del modo historia de siempre. Al acabar o salir con B, vuelves al aeropuerto de la Aventura.
- **El avión de la Ruta 5 no suena**: no hay efecto de avión en el pack de sonido.
