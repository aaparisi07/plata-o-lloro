# Arreglos del QA del tramo 2

Informe: `docs/revisiones/QA_AVENTURA_TRAMO_2.md`. Pruebas: `node scripts/pruebas/qa_tramo2.cjs [1-4]` (iPhone 13, capturas en `/tmp/pruebas-aventura/qa2/`).

## 1. Saber a dónde ir
- **Flecha de objetivo** (`src/scenes/aventura/orientacion.js`): sale del campo `destino` de los bloques de `grupo_chat.json` (lo mismo que la línea de objetivo del móvil). Busca el camino por las puertas de los mapas y, si el sitio está en otro mapa, apunta a la salida que lleva hacia él. Se apaga en OPCIONES (`opciones.sinFlecha`).
- **Mapa del móvil**: una estrella en el objetivo. Los nombres los pinta el código (ya no están en `mapa_valencia.png`), solo los de los sitios visitados y el del objetivo, colocados de forma que no choquen.
- **Señales de salida** con flecha y destino, flechas en el suelo y salidas por todo el ancho del camino (en `mapas_aventura.py`).
- **Puertas de gimnasio**: cartel grande, alfombra y farolas, con la acera de delante despejada.
- **Nombre del pueblo con su lema** al llegar, y un **vecino que orienta** cerca de cada entrada (`guia: true`).
- **El prota se ve** detrás de tejados y árboles: encima va una copia medio transparente.

## 2. Gimnasio de Juan
- El vecino de cada sala solo da premio la primera vez (`juan_vecino<sala>`).
- B cancela la pregunta de la puerta.
- Las opciones ya no las tapa la etiqueta del nombre.

## 3. Equilibrio y combate
- La Ruta 8 (Raquel, con un Pilotàs Nv33) está cerrada desde Marxalenes hasta las 5 medallas.
- Fuente con una labradora que cura a mitad de la Ruta 4, y dos entrenadores de la ruta un nivel más bajos.
- Placa con el nombre del entrenador al empezar el combate. Al volver al menú se ignora la A durante 0,3 s.
- Toda cura sale en un mensaje con los PS que recupera, y al subir de nivel se dicen los PS que sube. Siestecita cura 1/10 de los PS.
- Si un objeto no hace nada, se dice por qué.
- Premios de plata ×0,6 (base 12) salvo la Liga y el post-juego. Las partidas de ?tramo llevan como mucho la plata del jugador normal de la sim.

## 4. Guardado y detalles
- Se guarda en cada cambio de mapa y al acabar cada combate (con sus evoluciones), en la casilla exacta.
- El retrato se quita al acabar de hablar.
- La carga muestra su porcentaje.
- Arreglados los textos que se cortaban: mochila, chat, texto del ataque, carnet y aprender un ataque.
