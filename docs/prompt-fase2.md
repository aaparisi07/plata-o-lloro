# Prompt para Code: FASE 2 de la Aventura (preparado el 22/12)

```
Fase 2 de la Aventura, en la rama modo-historia (haz pull antes). Todo el diseño ya está en los docs; no inventes contenido, y si algo no cuadra pregúntame. Orden y alcance:

1. MAPAS (en scripts/mapas_aventura.py, mismo sistema que la fase 1):
   - Benicalap (pueblo pequeño): centro de curación, estanco, 3-4 casas (exterior/casa_*.png), alguna casa entrable con NPC.
   - Ruta 2 (Benicalap → Burjassot, 40×14 horizontal) según el esquema de docs/aventura-rutas.md: huerta con acequias (exterior/acequia_*, pasarela_acequia, naranjo, lechugas, alcachofas, valla_canyes), la explanada de la falla con su carpa, bancal que solo se salta hacia abajo (sfx bancal).
   - Burjassot: los Silos (exterior/silo_*, balaustrada*, ermita, escalinata, palmera, suelo losas en tiles/exterior_tiles.png) y el campus al norte.
   - Ruta 3 (Burjassot → Paterna, 14×40 vertical): pinar y barranco.
   - Cuevas de Paterna: mini-mazmorra de 2 salas medio a oscuras (reutiliza la luz del gimnasio de Marz), suelo de cueva, piezas de exterior/ (roca_empujable para un puzle sencillo de empujar, escalera_mano, agujero, vagoneta, farol_poste, charco, pared_cueva). Encuentros en todo el suelo.
   - Paterna: casas cueva (casa_cueva, chimeneas, torre_paterna), centro, estanco, el bar de enfrente del gimnasio y el gimnasio de Félix (edificios/historia/gimnasio_felix.png).
2. HISTORIA (docs/aventura-historia.md, acto 1): el Team Visto en Burjassot (el chaval al que roban el Petardet, combate con el recluta, "¡Visto y no contestado!"), Fredy 3 a la salida del campus, Nerea en el campus (docs/aventura-cameos.md), Fran y Sara con sus intercambios en la explanada de la falla.
3. GIMNASIO DE FÉLIX (docs/aventura-gimnasios.md §2): antes hay que traerle un Cremaet del bar (ganando al camarero); puzle "Si te paras, te duermes" (3 s quieto en alfombra = vuelves a la entrada, sofás-trampa, piedra segura) con las piezas interiores/felix_*; sus 2 entrenadores; Félix con su equipo; premio Medalla Coixí + Valenbisi.
4. VALENBISI: objeto clave que se usa desde la mochila o con un botón: el prota va el doble de rápido con sprites/personajes/prota_*_bici.png (32×32); se baja al entrar en edificios.
5. ENTRENADORES Y ENCUENTROS: los de docs/aventura-rutas.md (Rutas 2 y 3) y docs/aventura-mundo.md §4 (zonas marxalenes, falla, paterna, cueva) en entrenadores_aventura.json y encuentros.json, con sus sprites de combate (entrenadores/clase_*) y de mapa (sprites/personajes32/<mismo nombre que el de combate>, ver su README). Retratos en los diálogos como en la fase 1.
6. FONDOS Y MÚSICA: fondos_combate.json ya tiene huerta, ciudad, cueva y gym_felix; música marxalenes en pueblos, ruta en rutas, team_visto cuando aparecen, combate_lider con Félix.
7. EQUILIBRIO: amplía npm run sim:aventura hasta Félix. Objetivo, jugador normal sin farmear: llegar a Félix a nivel ~15-16 y ganarle el 70-90 % con cualquiera de los 3 iniciales; Fredy 3 entre el 60 y el 85 %. Pásame la tabla.
8. Que se pueda jugar seguido desde la fase 1 con la misma partida guardada (migración si cambia el formato).

Despliega en /historia/, pruébalo entero en móvil, y pásame capturas de Ruta 2, los Silos, la cueva, Paterna y el gimnasio de Félix, más la tabla de equilibrio.
```
