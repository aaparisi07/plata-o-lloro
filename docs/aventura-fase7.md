# Aventura de bichos — FASE 7 (hecha)

Marxalenes en Fallas, el gimnasio de Alvarito ("Llega antes de la traca") y el gancho del clímax: con la 8ª medalla, la campana del Micalet se calla. El código está en `src/scenes/aventura/acto3c.js` (mixin de `AvWorldScene`).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 7)
- **Marxalenes** crece 12 filas por abajo (32×49). Las nuevas filas forman la **explanada de la falla**, con el **gimnasio de Alvarito** (`edificios/historia/gimnasio_alvarito.png`), un cartel y la acera.
  - Lo demás del pueblo no se mueve.
  - La puerta del gimnasio pide **7 medallas**. Si no las tienes: "Cerrado por montaje de la mascletà. Volved con 7 medallas."
- **En Fallas** (bloque `fallas` del mapa: con 7 medallas y hasta ganar la Medalla Metxa):
  - Piezas de la tanda 3 (`exterior/`): la falla grande (`falla_monumento`) con vallas grises, la falla infantil, la carpa del casal con su torre de sonido, sillas naranjas, cajas de fuegos, el puesto de **buñuelos**, dos arcos de luces sobre la calle de la explanada y guirnaldas en la acera de la calle mayor. Por debajo de los arcos y las guirnaldas se pasa.
  - Salen 4 NPC nuevos (un fallero, una fallera, la buñolera y un chaval con petardos) y 2 entrenadores de la directiva en la calle de la explanada.
  - La vecina y el chaval de siempre cambian de frase (`habla` de Fallas).
  - Suena `crema`, el pasodoble del juego, en vez del tema del pueblo.
  - El motor lo junta todo al entrar al mapa (`fallasOn` en `systems/aventura.js`). La música también cambia en `temaDeMapa`.
- **Gimnasio de Alvarito** 17×36:
  - Abajo, una zona segura de adoquín con el petardero que explica el puzle y los dos entrenadores "al llegar" del doc:
    - Fallero de la directiva: Bunyolàs 38, Bengalàs 38.
    - Fallera mayor: Fumarola 39.
  - Encima, la **mascletà**: 7 franjas de 2 filas separadas por vallas. Cada valla tiene un hueco que va cambiando de lado, así que el camino es una serpiente.
  - Arriba del todo, la mesa de mezclas (`alvarito_mesa_dj`) con Alvarito delante, la falla de Alvarito, luces y petardos.

## "Llega antes de la traca" (`gimnasios.json` → `alvarito`)
- Al cruzar la salida (fila 28) empiezan la **cuenta atrás de 60 s** (arriba, en rojo) y la música `mascleta`.
- **Cada 4 s** le toca a un grupo de franjas de la `secuencia`:
  1. La franja **parpadea en rojo 1 s** (`alvarito_aviso`, sfx `aviso_franja`).
  2. **Explota** (`alvarito_explosion`, sfx `pum` y la pantalla tiembla).
  3. Queda **humo 3 s** (`alvarito_humo` / `alvarito_humo_ancho`), que no se puede cruzar.
- Si te pilla la explosión dentro de la franja, o se acaba el tiempo (sfx `traca`):
  - Sale "¡PUM!" y vuelves al principio **con los oídos pitando**: la pantalla tiembla flojito 1,8 s.
  - Los bichos no sufren ningún daño.
- Al llegar a la fila de la mesa:
  - Suena la traca de celebración y se marca `alvaritoMascleta`.
  - Ya puedes retar a Alvarito, y la mascletà no se repite.
- Todos los tiempos y la secuencia están en `gimnasios.json`.
- **Se pasa sin hacerlo perfecto.** Un bot que solo mira el aviso rojo y espera llegó en 31 s, aunque va lento porque pregunta al juego en cada paso. Un bot que corre sin mirar nada explotó en la tercera franja, como debe.
- **Alvarito**: "¿Un piti y nos vamos? No, que primero te gano." Al perder: "Medalla Metxa. Y ahora sí, ¿un piti y nos vamos?" Premio: **Medalla Metxa + 1 Paella**.

## La 8ª medalla
- Justo después del premio:
  1. Suena la **campana del Micalet** y **se corta de golpe** a los 0,65 s (`avSfxCorto`).
  2. Aparece el texto "A lo lejos suena la campana del Micalet... y se corta de golpe. / Silencio. Ni una campanada."
  3. Se marca la flag `micaletCallado`.
- El **chat del grupo** recibe el bloque `medalla8`, que ya existía y salta solo al tener 8 medallas.
- La **Catedral** (escalinata de la Ruta 8) y la **Ciudad de las Artes** dejan de pedir medallas y pasan a "Próximamente". Borja cambia de frase.
- Marxalenes vuelve a ser el de siempre: las Fallas acaban con la Metxa.

## Equilibrio de Alvarito (decidido por Alex)
Se quedan los **6 bichos** (es el último líder), pero con el nivel bajado:

| Bicho | Nivel | Ataques |
|---|---|---|
| Buñolàs | 36 | Empujón, Mala cara, Humareda |
| Fumarola | 36 | Sombra, Humareda, Empujón |
| Bengalàs | 37 | Chispa, Humareda, Mala cara |
| Gambot | 37 | Ola, Humareda, Empujón |
| Llaunàs | 38 | Puñetazo, Hacer pesas, Empujón |
| **Traca** (el as) | **40** | Rima, Pitido, Mala cara |

- Traca a 40 es +1/+2 sobre lo que llega de verdad el inicial (38–40 en la sim), como en el resto de líderes.
- **Dos de la directiva** en la calle que baja a la explanada (bloque `fallas` del mapa, `entrenadores`). Dan experiencia justo antes del gimnasio:
  - **Paco**, fallero de la directiva (3,31): Buñolet 34, Buñolàs 36, Llaunàs 36.
  - **Lola**, fallera de la directiva (28,31): Fumet 34, Fumarola 36, Gambot 37.
- **IA**: probé la normal de líder. Con 0,5 se queda en 50 / 34 / 22 %, y con 0,25 en 64 / 55 / 34 %. No cabe, así que **se queda al azar (IA 0)**.
- Sigue lo de antes: sin ataques de 110 y Orxatot aprende Gota fría al 37.
- La Xufeta es la que más sufre (Huerta contra 3 bichos de Fuego), igual que pasaba con Marz pero al revés. Para que llegue al 60 %, Buñolàs no lleva ataque de Fuego y Bengalàs solo lleva Chispa.

## Tablas del acto 3 (`node scripts/sim_aventura.mjs fase=7`, ganar a la primera)
**Normal, con Tupper (600 partidas por inicial)**

| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Javi (Albufera) | 86 % | 70 % | 71 % | 65–85 % |
| Fredy 5 | 78 % | 88 % | 77 % | 60–85 % |
| Gregor | 72 % | 77 % | 90 % | 70–90 % |
| Villa | 91 % | 75 % | 89 % | 70–90 % |
| Alvarito | 88 % | 82 % | 62 % | 70–90 % (Xufeta ≥ 60 %) |
| Inicial al llegar a Alvarito | 40,3 | 38,3 | 38,0 | |
| Calle de la explanada (Paco / Lola) | 97 / 78 % | 91 / 63 % | 81 / 57 % | |

Alvarito con 800 partidas por inicial. El resto, con 600, de antes de añadir la calle.

**Modo fácil (400 partidas)**

| Combate | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 100 % | 100 % | 99 % |
| Fredy 5 | 100 % | 100 % | 100 % |
| Gregor | 100 % | 98 % | 100 % |
| Villa | 100 % | 100 % | 100 % |
| Alvarito | 99 % | 100 % | 99 % |

**Sin Tupper (400 partidas)**

| Combate | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 94 % | 38 % | 75 % |
| Fredy 5 | 95 % | 30 % | 84 % |
| Gregor | 77 % | 14 % | 92 % |
| Villa | 66 % | 54 % | 91 % |
| Alvarito | 54 % | 39 % | 60 % |

Sin Tupper, el inicial llega con más nivel (se lleva toda la experiencia), pero el resto del equipo va muy flojo. Con la Anguileta, eso hunde los combates largos.
