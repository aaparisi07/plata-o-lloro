# Piezas de exterior (fase 2 en adelante)
Objetos sueltos con transparencia, pensados para la rejilla de 16 px (el ancho ya es múltiplo de 16 o casi). Se colocan como objetos/sprites encima del suelo, con colisión en la base (la fila de tiles inferior), y lo de arriba se dibuja por encima del jugador.

- **Huerta y rutas:** naranjo_peq, naranjo, cipres, pino, lechugas, alcachofas, acequia_recta, acequia_esquina, pasarela_acequia (pisable), valla_canyes, pozo, carro, pajar, cartel (se puede leer), banco, muro_piedra.
- **Casas de pueblo:** casa_blanca, casa_amarilla, casa_ladrillo, casa_azul (5 tiles de ancho), alqueria (7), bar_esquina (5). La puerta está abajo en el centro (en la alquería, en el centro de la casa grande).
- **Burjassot (Silos):** silo_redondo, silo_cuadrado (no pisables; alguno se puede "mirar"), balaustrada, balaustrada_esquina, ermita, escalinata, palmera, farola, suelo_losas (también como tile 2 de exterior_tiles).
- **Paterna:** casa_cueva (con puerta, entrable), casa_cueva_ventana, torre_paterna, entrada_cueva (acceso al dungeon), chimenea_peq/med/alta (salen del suelo encima de las casas cueva), talud (borde de desnivel), roca_ocre, rocas_ocre, matojo, arbusto_seco.
- **Dungeon de la cueva:** roca_empujable (1 tile, para puzles de empujar), roca_peq, roca_angulosa, estalagmita, viga_mina, escalera_mano (sube), agujero (baja al piso inferior), escombros, vagoneta, farol_poste, charco, pared_cueva.

Suelos nuevos: `tiles/exterior_tiles.png` (ver exterior_tiles.txt).
Originales de Copilot: `assets_src/exterior/`.

## Tanda 2 (fases 3 a 5)
- **Albufera y El Saler:** barraca (entrable), barraca_canyes, barca_vela (la Barca de l'Albufera), barca_remos, pantalan (tramo vertical pisable), pantalan_final, carrizo (hierba alta de agua), arrozal, duna, pino_saler, silla_socorrista, sombrilla, red_pesca, nasa.
- **Polígono de Torrent:** nave_visto (escondite del Team Visto, puerta = persiana central), nave_peq, palets, contenedor, carretilla, valla_metal, puerta_valla, conos, cajas, bidon, farola_poligono.
- **Dentro de la nave (laberinto):** flecha_arriba/derecha/abajo/izquierda y casilla_stop (16×16, son suelo: al pisar una flecha te desliza hasta una casilla_stop o un obstáculo), escritorio_pc, servidor, jaula, cinta, estanteria_metal, pantalla_visto, sofa_naranja, maquina_expendedora, escalera_metal.
- **Riba-roja, Manises y el Turia:** castillo (Riba-roja), orilla, pasos_rio (piedras para cruzar), alamo, sauce, taller_ceramica (Manises, entrable), jarrones, plato_ceramica, macetas, noria, puente_piedra, mesa_picnic.
- **Centro de Valencia y Benimaclet:** catedral (con el Micalet; puerta abajo en el centro), torres_serranos (se pasa por el arco), mercado_central, lonja, iglesia_benimaclet, puente_turia (sobre el cauce), palmera_alta.

## Viajes (fase 7)
- **Asturias:** horreo, casa_asturiana, sidreria (entrable), barriles, caja_sidra, manzano, castano, muro_musgo, portilla, vaca (NPC que muge), roca_musgo, helechos (hierba alta).
- **Breslavia:** kamienica_rosa/verde/amarilla (casas del Rynek, 3 tiles), ayuntamiento_breslavia, enano y enano_paraguas (los enanitos de bronce: coleccionables escondidos por el mapa), puesto_navidad, puesto_comida, tranvia, farola_breslavia, abeto_nevado, suelo_adoquin.
- **Baleares:** casa_ibiza, casa_mallorca, talaiot, molino, muro_piedra_seca, olivo, almendro, higuera, llaut, chiringuito, tumbona, cajas_ensaimada.
- Fondos de combate: fondos_combate/asturias, breslavia y baleares (ya en fondos_combate.json).

## Tanda 3 (acto 3: Fallas, el cauce y Alboraya)
- **Marxalenes en Fallas:** arco_luces (arco de luces, se pasa por debajo), guirnalda (luces entre dos postes, se pasa por debajo), carpa (carpa del casal con mesas), puesto_bunyols, cajas_fuegos (cajas de pirotecnia valladas), valla_gris (valla de seguridad), falla_monumento (6 tiles, la falla grande; también para la plaza del Ayuntamiento del final), falla_infantil, torre_sonido, sillas_naranja.
- **El cauce del Turia:** pista_running (tramo de pista roja, repetible), fuente, banco_parque, glorieta.
- **Alboraya:** horchateria (5 tiles, puerta abajo en el centro; entrable).
Original de Copilot: `assets_src/exterior/fallas_cauce.png`.

## Tanda 4 (Ciudad de las Artes, Ruta Victòria y centro)
- **Ciudad de las Artes:** agua_piscina (16×16, tile de agua no pisable, repetible), borde_piscina (borde de piedra blanca, repetible), pasarela_blanca (puente blanco sobre el agua, pisable), banco_blanco, farola_moderna, arco_blanco (costilla blanca, se pasa por debajo), palmeras_maceta.
- **Ruta Victòria (el cauce de noche):** tunel_puente (entrada del túnel bajo el puente, donde están los encuentros), farola_antigua (farola de hierro encendida), escalinata_parque (bajada al cauce).
- **Centro (plaza del Ayuntamiento y de la Virgen):** ayuntamiento (10 tiles, puerta abajo en el centro), fuente_turia, kiosco_flores, kiosco_prensa, naranjo_maceta, calesa, carrito_horchata, guitarra (músico callejero), bolardo_piedra, valla_hierro.

## Tanda 5 (huerto de palmeras secreto, post-juego: Dama d'Elx)
palmera_datilera (3 tiles), palmera_datilera_peq, palmeras_jovenes, altar_iberico (donde aparece la Dama), columna_rota, acequia_piedra (repetible), pozo_piedra, luciernagas (decoración que puede parpadear), muro_seco (repetible), suelo_palmeral (32×32, suelo de tierra con hojas, repetible).
