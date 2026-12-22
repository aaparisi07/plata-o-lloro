# Avisos pendientes para Claude Code

## Al recibir el resumen de la FASE 1 de la Aventura
Pasarle esto (incluye el aviso del castellano):

```
Mientras trabajabas en la fase 1 se han subido a la rama modo-historia más gráficos y documentos. Haz pull y sustituye cualquier placeholder por los definitivos:
- Interiores: public/assets/interiores/*.png (muebles de casa, centro de curación, estanco y casal, y las piezas de los 8 gimnasios) y tiles/interior_tiles.png. Cómo usarlos: docs/aventura-fase1.md §9 y docs/aventura-gimnasios.md (final).
- Sprites de combate de entrenadores: public/assets/entrenadores/clase_*.png (chaval, abuela, fallero, fallera, pescador, runner, labrador, músico, estudiante, futbolista, turista, recluta_visto), madre.png, fallero_despistado.png, fallera_carton.png.
- Sprites de mapa de NPCs: sprites/personajes/ruta_*.png.
- Iconos de objetos y medallas: public/assets/objetos/items/*.png.
- Mapa del móvil: public/assets/mapa_valencia.png.
- Docs nuevos para las fases siguientes (no hace falta montarlos ahora): docs/aventura-historia.md, aventura-mundo.md, aventura-gimnasios.md, aventura-rutas.md, aventura-cameos.md.
Además, los diálogos de la Aventura van en castellano coloquial (solo los nombres propios de bichos, objetos, medallas y fiestas en valenciano): revisa ui_aventura.json y entrenadores_aventura.json y pasa al castellano lo que hayas escrito en valenciano.
Además, revisa docs/aventura-menus.md (menú de pausa, ficha de bicho, combate y guardado) y añade lo que falte respecto a lo que ya tienes: las habilidades de los bichos (src/data/historia/habilidades.json + campo habilidad en bichos.json), autoguardado, copia de seguridad, navigator.storage.persist(), manifest para añadir a la pantalla de inicio, y Exportar/Importar partida.
Fondos de combate: public/assets/fondos_combate/*.png (320x213) con src/data/historia/fondos_combate.json (centro de las plataformas del jugador y del rival, y qué fondo va en cada zona). Úsalos en el combate de bichos en vez del fondo actual.
Para la fase 2 ya hay piezas de exterior en public/assets/exterior/ (ver su README.md) y suelos en tiles/exterior_tiles.png; no hace falta usarlos aún.
Pantalla de título nueva: public/assets/titulo/ (ver su README.md). Sustituye el título actual de la Aventura.
Piezas de la Liga (salas de Erika, Sonia, Claudia, Sandra, Irene y el campeón) y de lo alto del Micalet en public/assets/interiores/ (prefijos erika_, sonia_, claudia_, sandra_, irene_, campeon_, micalet_), para la fase 5-6.
Efectos de ataque en public/assets/efectos/ e iconos de tipos y estados en public/assets/ui/tipos/ (ver sus README.md): úsalos ya en el combate de la fase 1. Las ilustraciones de public/assets/escenas/ y las piezas del puerto y el aeropuerto (interiores/puerto_*, aero_*) son para más adelante.
Kit de interfaz en public/assets/ui/kit/ (ver README.md): úsalo para la caja de diálogo, menús, paneles de combate, botones táctiles, medallas y el móvil del menú de pausa. Ilustración de la intro en escenas/intro_plaza.png. Nuevos sprites de combate de entrenador (entrenadores/clase_camarero, estudiante_dormido, estudiante_pijama, labradora, labrador_futbolin, benjamin_delantero/defensa/portero, padre_carrito, madre_parque, pescador_bota, pescadora, dj, rapero, fallero_directiva, fallera_mayor, pescador_veterano, runner_medalla, recluta_reformado, director_banda, escanciador, guia_breslavia, socorrista) para las fases siguientes; cada uno tiene su sprite de mapa con el mismo nombre en sprites/personajes/ruta_<nombre>.png. Fondos de combate propios de cada gimnasio y de las salas de la Liga (gym_<lider>, liga_<miembro> en fondos_combate.json): en la fase 1 usa ya gym_marz en el gimnasio de Marz.
Legendarios en el mapa: sprites/personajes/legendario_senyora_albufera, legendario_tirant, legendario_dama_elx y legendario_micalet (64×128: 2 fotogramas de 32×32 en reposo × 4 filas abajo/izquierda/derecha/arriba; ojo, son 2 columnas, no 3 como los personajes). Para sus eventos en fases posteriores.
Animaciones en public/assets/anim/ (ver README.md): captura con la Taronja, hierba al pisar, puerta, etc., y el lanzamiento del prota (entrenadores/prota_*_lanza.png): úsalos ya en la fase 1. Más interfaz en public/assets/ui/ (README_extra.md): mochila, emotes (el '!' de los entrenadores), iconos del mapa y suelos nuevos en tiles/suelos_exterior y suelos_interior.
Prota en bici, barca y pescando: sprites/personajes/prota_chico_bici / prota_chica_bici (frames de 32×32, 3 col × 4 filas como siempre), prota_chico_barca (2 frames × 4 direcciones) y prota_chico_pesca (4 direcciones, 1 frame), para las fases con Valenbisi, Barca y Canya. Fondo de la tienda y de evolución en escenas/, VS de presentación, carnet de fallero y clima en ui/kit/, máquina de curar y picada en anim/ (ver los README).
Cuando acabes, despliega en /historia/ y dime qué has sustituido.
```
