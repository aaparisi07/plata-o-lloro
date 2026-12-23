# Aventura de bichos — FASE 7 (hecha)

Marxalenes en Fallas, el gimnasio de Alvarito ("Llega antes de la traca") y el gancho del clímax: con la 8ª medalla, la campana del Micalet se calla. El código está en `src/scenes/aventura/acto3c.js` (mixin de `AvWorldScene`).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 7)
- **Marxalenes** crece 12 filas por abajo (32×49). Las nuevas filas forman la **explanada de la falla**, con el **gimnasio de Alvarito** (`edificios/historia/gimnasio_alvarito.png`), un cartel y la acera.
  - Lo demás del pueblo no se mueve.
  - La puerta del gimnasio pide **7 medallas**. Si no las tienes: "Cerrado por montaje de la mascletà. Volved con 7 medallas."
- **En Fallas** (bloque `fallas` del mapa: con 7 medallas y hasta ganar la Medalla Metxa):
  - Se añaden 2 fallas (`alvarito_monumento`), vallas, sillas, ristras de petardos, cajas de fuegos, luces de feria en las aceras y el puesto de **buñuelos**.
  - Salen 4 NPC nuevos: un fallero, una fallera, la buñolera y un chaval con petardos.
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

## Equilibrio de Alvarito
El doc fija a Alvarito con 6 bichos de nivel 39–42 (Traca 42). Pero el jugador normal de la sim llega con el inicial a 37–39 y un equipo de 3–4 bichos. Como los niveles del doc **no se bajan**, he hecho esto:
- **Ataques fijos** y sin los de 110 (Fuego de falla, Traca final, Hidrobomba).
  - Traca: Eco, Chirrido y Placaje. Sin Canto (dormía al inicial) ni Chispazo (doble contra el Agua).
  - Llaunàs pega con Lucha y Bengalàs con Rueda de fuego. Así el Agua y la Huerta no reciben doble daño en cada turno.
- **IA 0**: Alvarito elige el ataque al azar.
- **Orxatot aprende Gota fría (Surf) al 37** en vez de al 44.
  - La sim enseñó que el Orxatot de la Xufeta olvidaba todos sus ataques de Agua y se quedaba con 4 de Huerta, que le hacen la mitad al Fuego. Así perdía siempre.

Aun así, **Alvarito queda por debajo del 70–90 %** con la Anguileta y la Xufeta (tablas de abajo).
- Con unos 15 combates salvajes más antes del gimnasio (la sim con `h8=25 h9=40`), sube a 78 / 61 / 35 %.
- **PENDIENTE de Alex**: decidir entre estas opciones:
  - Bajar el equipo de Alvarito a 37–40.
  - Quitarle un bicho (5 en vez de 6).
  - Meter algún entrenador más en Meliana o en el cauce para que se llegue con +2 niveles.

## Tablas del acto 3 (`node scripts/sim_aventura.mjs fase=7`, ganar a la primera)
**Normal, con Tupper (600 partidas por inicial)**

| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Javi (Albufera) | 86 % | 70 % | 71 % | 65–85 % |
| Fredy 5 | 78 % | 88 % | 77 % | 60–85 % |
| Gregor | 72 % | 77 % | 90 % | 70–90 % |
| Villa | 91 % | 75 % | 89 % | 70–90 % |
| Alvarito | 75 % | 46 % | 33 % | 70–90 % |
| Inicial al llegar a Alvarito | 39,3 | 37,3 | 37,2 | |

**Modo fácil (400 partidas)**

| Combate | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 100 % | 100 % | 99 % |
| Fredy 5 | 100 % | 100 % | 100 % |
| Gregor | 100 % | 98 % | 100 % |
| Villa | 100 % | 100 % | 100 % |
| Alvarito | 100 % | 97 % | 96 % |

**Sin Tupper (400 partidas)**

| Combate | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 94 % | 38 % | 75 % |
| Fredy 5 | 95 % | 30 % | 84 % |
| Gregor | 77 % | 14 % | 92 % |
| Villa | 66 % | 54 % | 91 % |
| Alvarito | 47 % | 3 % | 30 % |

Sin Tupper, el inicial llega con más nivel (se lleva toda la experiencia), pero el resto del equipo va muy flojo. Con la Anguileta, eso hunde los combates largos.
