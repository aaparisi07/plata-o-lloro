# Avisos pendientes para Claude Code

## Tras la fase 1 (ronda 2): integrar los gráficos nuevos en lo que ya existe
Todo está en la rama modo-historia (haz pull). Cada carpeta tiene su README.md con tamaños y uso.

**Para usar ya en la fase 1:**
1. Pantalla de título: public/assets/titulo/ (fondo, logo, los 3 iniciales saltando, menú abajo).
2. Intro antes del prólogo: escenas/intro_casal.png → escenas/intro_plaza.png, con el texto de la premisa de docs/aventura-historia.md.
3. Kit de interfaz (public/assets/ui/kit/): caja_dialogo y caja_menu (9-slice), cursor y siguiente, panel_rival y panel_jugador en combate (con los iconos de estado de ui/tipos/est_*), boton_a / boton_b / cruceta táctiles, estuche_medallas, movil + app_* para el menú de pausa, carnet (ficha de entrenador).
4. Iconos de tipo (ui/tipos/) en el menú de ataques, la ficha y la Bichodex.
5. Efectos de ataque (public/assets/efectos/), curar, subir_stat y bajar_stat.
6. Animaciones (public/assets/anim/): captura con la Taronja (vuelo, abre, tiembla 1-3 veces, éxito o falla), lanzamiento del prota al empezar el combate (entrenadores/prota_chico_lanza y prota_chica_lanza), hierba_pisada, puerta, objeto_suelo, centro_curar (en el mostrador de Cis), flores decorativas.
7. Emotes (ui/emotes/): emote_exclamacion cuando un entrenador te ve; los demás en diálogos donde encajen.
8. Mochila (ui/mochila/): pantalla de la mochila con el dibujo y las 4 pestañas.
9. Tienda: escenas/tienda_fondo.png como fondo del menú del estanco.
10. Evolución: escenas/evolucion_fondo.png.
11. VS de presentación (ui/kit/vs_*) antes de los combates contra Fredy y Marz.
12. Mapa del móvil: iconos de ui/mapa/ sobre mapa_valencia.png (pueblos visitados, tú con cabeza_chico/chica y pin parpadeando).
13. Música y sonidos: public/assets/audio/aventura/ (README.md dice qué suena dónde). Añade deslizadores de música y efectos en OPCIONES.
14. Si quieres variar suelos: tiles/suelos_exterior y suelos_interior (opcional).

**Para fases siguientes (no hace falta tocarlo ahora):** exterior/ (piezas de todas las zonas y viajes), interiores de gimnasios, Liga, Micalet, puerto y aeropuerto, fondos_combate de todos los gimnasios y la Liga (ya en fondos_combate.json), 23 entrenadores nuevos (entrenadores/clase_* + sprites/personajes/ruta_*), legendarios en el mapa (sprites/personajes/legendario_*, 2 columnas), prota en bici/barca/pescando (sprites/personajes/prota_*_bici, _barca, _pesca), anim/picada, clima (ui/kit), escenas/operacion_silencio, crema y creditos.

## Ronda 3 (22/12 tarde)
1. Sprites de mapa a 32×32: public/assets/sprites/personajes32/ (ver README.md). Cárgalos con frameWidth 32 y frameHeight 32 y úsalos en vez de los de 16×32 cuando exista el archivo (si no, el antiguo). El personaje ocupa 1 casilla de ancho y sobresale hacia arriba; la colisión sigue siendo la casilla de los pies. Ajusta el offset de la cámara y la profundidad si hace falta.
2. Retratos nuevos para los diálogos (public/assets/entrenadores/): estanquero, cameo_fu, cameo_santi, cameo_camarera, cameo_isa, cameo_nerea, cameo_marta, cameo_sam, cameo_fran, cameo_sara, cameo_borja. Pon "retrato" en sus NPC de mapas_aventura.json (el estanquero ya en la fase 1; el resto cuando salgan en sus fases).
