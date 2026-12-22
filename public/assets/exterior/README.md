# Piezas de exterior (fase 2 en adelante)
Objetos sueltos con transparencia, pensados para la rejilla de 16 px (el ancho ya es múltiplo de 16 o casi). Se colocan como objetos/sprites encima del suelo, con colisión en la base (la fila de tiles inferior), y lo de arriba se dibuja por encima del jugador.

- **Huerta y rutas:** naranjo_peq, naranjo, cipres, pino, lechugas, alcachofas, acequia_recta, acequia_esquina, pasarela_acequia (pisable), valla_canyes, pozo, carro, pajar, cartel (se puede leer), banco, muro_piedra.
- **Casas de pueblo:** casa_blanca, casa_amarilla, casa_ladrillo, casa_azul (5 tiles de ancho), alqueria (7), bar_esquina (5). La puerta está abajo en el centro (en la alquería, en el centro de la casa grande).
- **Burjassot (Silos):** silo_redondo, silo_cuadrado (no pisables; alguno se puede "mirar"), balaustrada, balaustrada_esquina, ermita, escalinata, palmera, farola, suelo_losas (también como tile 2 de exterior_tiles).
- **Paterna:** casa_cueva (con puerta, entrable), casa_cueva_ventana, torre_paterna, entrada_cueva (acceso al dungeon), chimenea_peq/med/alta (salen del suelo encima de las casas cueva), talud (borde de desnivel), roca_ocre, rocas_ocre, matojo, arbusto_seco.
- **Dungeon de la cueva:** roca_empujable (1 tile, para puzles de empujar), roca_peq, roca_angulosa, estalagmita, viga_mina, escalera_mano (sube), agujero (baja al piso inferior), escombros, vagoneta, farol_poste, charco, pared_cueva.

Suelos nuevos: `tiles/exterior_tiles.png` (ver exterior_tiles.txt).
Originales de Copilot: `assets_src/exterior/`.
