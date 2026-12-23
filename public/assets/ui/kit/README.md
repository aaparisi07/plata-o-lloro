# Kit de interfaz de la Aventura (estilo azulejo valenciano)
- caja_dialogo (304×63): caja de texto. Si hace falta otro ancho, usarla como 9-slice (márgenes de 12 px).
- caja_menu (96×52): ventanas de menú (9-slice, márgenes 8 px).
- panel_rival / panel_jugador (160×49): paneles de combate; dibujar encima nombre, nivel, icono de estado y la barra de PS (y la de EXP en el del jugador) dentro de los huecos.
- cursor (flecha de selección), siguiente (triangulito que rebota al final del texto).
- boton_a (naranja), boton_b (azul), cruceta: controles táctiles; pintar "A" y "B" encima con la fuente del juego.
- estuche_medallas (192×88): pantalla de medallas; las 8 medallas (objetos/items/medalla_*) van en los huecos rojos (2 filas de 4).
- movil (144×242): el móvil de la Bitxodex/menú; la pantalla crema es la zona de contenido. app_bitxodex, app_mapa, app_mochila, app_equipo, app_ajustes: iconos del menú del móvil (24 px).
- vs_lider / vs_visto / vs_liga / vs_campeon (320 de ancho): franja diagonal de presentación antes de los combates importantes (líderes, Team Visto, Alto Mando, Alex); el sprite del rival entra deslizando por encima. Solo vs_lider lleva el "VS" dibujado; en las otras, recorta el VS de vs_lider o píntalo encima.
- carnet (224×113): ficha de entrenador como carnet de fallero: datos en las líneas, foto (sprite de combate del prota) en el recuadro, medallas en los 8 círculos.
- Clima: gota_peq/med/grande, salpicadura_1..3 (lluvia), petalo_1..5 (azahar cayendo, primavera), hoja_1/2, copo_1..3 (nieve en Breslavia), luz_farola (resplandor de farola por la noche).

## Carnet por niveles y diploma (23/12)
- carnet_azul, carnet_bronce, carnet_plata, carnet_oro (224×~157): el carnet cambia según el progreso (por ejemplo: azul al empezar, bronce con 4 medallas, plata con 8, oro al ganar la Liga). Hueco blanco para el retrato a la izquierda, líneas para los datos y 8 círculos para las medallas abajo.
- diploma.png (320×214): diploma de la Bitxodex completa (te lo da Alex o la madre al completarla); el texto va en el centro.
