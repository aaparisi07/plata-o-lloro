# Aventura de bichos — FASE 2 (hecha)

Benicalap → Ruta 2 → Burjassot (los Silos y el campus) → Ruta 3 → cuevas de Paterna → Paterna → gimnasio de Félix.
Se juega seguido desde la fase 1 con la misma partida (no cambia el formato del guardado: los campos nuevos son opcionales).

## Mapas (`scripts/mapas_aventura.py`, sección FASE 2)
- **Benicalap** 28×26: centro, estanco, casa blanca entrable (señora), 3 casas cerradas. Sur → Ruta 1, oeste → Ruta 2.
- **Ruta 2** 40×14: el esquema de `aventura-rutas.md` en espejo (Benicalap queda a la derecha, como en el mapa real). Huerta con acequias y pasarela, explanada de la falla con su carpa (dibujada en el juego, `av_carpa`), bancal que solo se salta hacia abajo (`sfx/bancal`).
- **Burjassot** 30×32: campus arriba (facultad cerrada, Nerea, 2 estudiantes, Fredy 3 en la salida norte), balaustrada con escalinata, plaza de los Silos con losas, ermita (cerrada), centro y estanco abajo.
- **Ruta 3** 14×40: pinar, taludes del barranco, entrada a las cuevas.
- **Cuevas de Paterna**: 2 salas medio a oscuras (tu luz + faroles). Sala 1: roca que se empuja para llegar al agujero (te caes a la sala 2). Sala 2: estudiante dormido, Cremaet y Mandarina; escalera de mano para volver.
- **Paterna** 30×30: casas cueva (una entrable), torre, centro, estanco, bar de enfrente y gimnasio de Félix.
- **Gimnasio de Félix** 15×24: "Si te paras, te duermes" (3 s quieto en alfombra = a la entrada), sofás-trampa (2 s sentado, cuentan como quieto), piedra segura.

## Historia
- Team Visto en los Silos: el chaval llora, baja el recluta, combate, "El jefe no contesta…", flag `visto_burjassot` y 2 Taronjas.
- Fredy 3 a la salida del campus (`fredy3`). Nerea mira la amistad del primero del equipo (sube al ganar combates).
- Fran y Sara en la explanada los sábados y domingos del reloj del móvil (para probar: `?finde=1`): Gavinot por Bunyolet, Granoteta por Petardet, Sombrilleta por Ninotet; llegan con mote, su entrenador original y experiencia ×1,5.
- Félix: Cremaet del camarero del bar → Félix se levanta → puzle → Medalla Coixí + Valenbisi.

## Valenbisi
Objeto clave activable (mochila, CLAVE) o botón de la bici arriba a la derecha (fuera). ×3 de velocidad (correr es ×2). Te bajas al entrar en un edificio.

## Decisiones tomadas sin preguntar
- Nombres de los entrenadores nuevos inventados (Vicent, Pepe, Rosa, Quique, Jaume, Laura, Marc, Sergi, Dani, Paco, Rubén, Lucía).
- Equipos que el diseño no daba: recluta de Burjassot (Tirantet 11, Petardet 11) y Fredy 3 (su inicial con ventaja 13, Colomet 12, Bunyolet 11).
- Equilibrio: Félix baja a Hamaqueta 13 · Ratpenat 12 · Mantàs 14 (el diseño decía 14/14/16), porque con un jugador normal Anguileta y Xufeta se quedaban en 43 % y 35 %. Fredy 3 usa la IA de 0,6.
- Pista nueva de la vecina de Paterna: "con el ruido de los petardos no hay quien se eche la siesta".

## Correcciones del acto 2 (antes de la fase 3)
- **La iaia de la Ruta 1 es inevitable**: valla a lo ancho de la ruta con un hueco, y ella en el hueco mirando hacia abajo. Cuando le ganas se aparta (campo `aparta` del entrenador) y te da el Tupper (activado). Así todo el mundo llega a Fredy 2 con el Tupper. La simulación ya va con Tupper por defecto (`tupper=0` para quitarlo).
- **Fredy 2**: IA 0,4 (antes la normal). Con Tupper: 68 / 83 / 63 % (Brasilla / Anguileta / Xufeta). Marz con Tupper sigue en su objetivo: 87 / 87 / 66 %.
- **Félix sube** (antes 13/12/14): Hamaqueta 14 · Ratpenat 14 · Mantàs 17, IA 0,5. Con Tupper: 84 / 68 / 58 %; se llega con el inicial a 19,2 / 18,1 / 17,4. Subirlo más (as 2 niveles por encima del inicial, Mantàs 19-20) lo deja en 15-35 %, así que el as queda 0-1 niveles por debajo del inicial y la IA baja para compensar.
- **Fredy 3 sube** (antes su inicial 13, Colomet 12, Bunyolet 11): su inicial 15, Colomet 13, Bunyolet 13, IA 0,5. Con Tupper: 54 / 90 / 57 %.
- Lo que no cuadra: el reparto entre iniciales. Con Xufeta todo es más difícil (Ratpenat es Volador y Fredy elige Brasilla contra ella) y con Anguileta más fácil; un solo ajuste por líder no mete a los tres en la franja.
