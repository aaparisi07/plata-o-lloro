# Carga de la Aventura (/historia/)

Antes, abrir la Aventura bajaba unos 2.750 ficheros sueltos (12 MB). Con red lenta eso eran minutos:
cada petición paga su latencia aunque el fichero sea de 1 KB. Ahora se bajan unos 30 ficheros para llegar al
primer mapa, y la segunda vez sale casi todo de la caché del service worker.

## 1. Atlas (scripts/atlas.mjs)
- Se generan en cada `npm run build` (y en `vite dev`), en `public/atlas/` (no se sube al repo). Los PNG de
  `public/assets` no se tocan: el atlas solo los copia.
- Van en atlas todos los PNG de hasta 512 px de lado, menos `fotos/`, `escenas/`, `audio/` y los `_preview`.
  Las fotos reales siguen solo en `public/assets/fotos/` (CLAUDE.md).
- Cada grupo (src/systems/atlasGrupos.js) va en su propia hoja de 2048×2048 como mucho:
  | grupo | qué lleva | cuándo se baja |
  |---|---|---|
  | noche | lo de la noche y lo que comparte con la Aventura (hojas de 16×32, casillas, edificios y objetos del mapa de la noche) | al arrancar |
  | inicio | título y kit de la interfaz | por detrás desde el arranque; el título de la Aventura lo espera |
  | mundo | muñecos de 32, piezas de los mapas, objetos, efectos, iconos de bichos, mapa del móvil | por detrás; el mapa lo espera |
  | caras | retratos y entrenadores | por detrás; el mapa lo espera |
  | combate | bichos de frente y de espaldas, fondos de combate | por detrás después; el combate y la Bitxodex lo esperan |
  | brillante | bichos brillantes | lo último |
- Las ilustraciones grandes (escenas de la intro, la tienda y la evolución, el título a 2×) van sueltas. Las
  de la intro, la tienda y la evolución las baja AvFondo por detrás después del mapa; si una pantalla las pide
  antes, espera a que acaben (con su barra) en vez de bajarlas otra vez.
- PNG sin pérdida (sharp, nivel 9, sin paleta): 7 MB frente a 10,9 MB de los sueltos. La huella del contenido
  va en el nombre (`mundo_0.<huella>.png`), así que se pueden guardar para siempre.
- Si nada ha cambiado, el build reutiliza los atlas que ya hay (tarda ~3 s si hay que rehacerlos).

## 2. Cómo los usa el juego (src/systems/atlas.js)
- `instalarAtlas()` (main.js) cambia `load.image` y `load.spritesheet` de Phaser: si la ruta está en un atlas,
  en vez de bajar el PNG recorta su trozo de la hoja (que se baja una vez) en un canvas propio. Las claves de
  textura, los fotogramas y todo el código de las escenas siguen igual.
- `?sinAtlas` en la URL lo desactiva (carga los sueltos, como antes), para comparar.
- Las escenas de la Aventura piden en su `preload` los grupos que necesitan (`cargarGrupos`, avui.js); si ya
  están, no se espera nada; si no, sale la barra de carga con el tanto por ciento hasta que llegan. Nunca una
  pantalla en negro ni texturas que faltan.
- `AvFondo` es una escena invisible (dormida: no cuenta como pantalla abierta) que arranca con el juego: baja por orden las hojas del
  título, del mapa y las caras, luego los sonidos y las fotos de la noche. El título de la Aventura añade
  detrás las ilustraciones sueltas, el combate y los brillantes. De una en una: con red lenta, bajar varias
  cosas a la vez solo retrasa la primera.

## 3. Service worker (scripts/sw.js → dist/sw.js)
- Solo en la web construida (`?sinSW` lo salta). Se registra al arrancar.
- Hojas de atlas, JS, CSS y fuente (llevan huella): se guardan para siempre y se sirven sin preguntar a la red.
  Lo que bajó el navegador antes de que el service worker mandara se copia sin volver a bajarlo.
- La página y los demás ficheros (mapas JSON, sonidos, fotos...): de la caché enseguida y se refrescan por
  detrás. Una versión nueva cambia `sw.js`, que al instalarse guarda la página nueva y borra las hojas viejas.
- No toca las peticiones `no-store` (las partidas de `?tramo`).

## 4. Medidas (iPhone 13 simulado, red "3G rápido": 1,44 Mbit/s y 562 ms de latencia)
`node scripts/pruebas/red_lenta.cjs` (proxy con esa red delante del preview, que también frena al service
worker) y `node scripts/pruebas/medir_carga.cjs`. Del arranque al primer mapa, con una partida guardada:

| | antes | ahora |
|---|---|---|
| primera carga | 167 s (2.748 peticiones, 12,1 MB) | 42 s (31 peticiones, ~5 MB) |
| segunda carga (un minuto después) | 135 s | 2,5 s |

| web publicada, primera | 185 s (2.746 peticiones) | 42 s (30 peticiones) |
| web publicada, segunda | 5,3 s (solo durante los 10 minutos de caché de GitHub Pages) | 1,5 s (siempre) |

(El título de la noche sale a los 8-9 s en vez de 20.) Para medir la web publicada con la misma red:
`NODE_USE_ENV_PROXY=1 node scripts/pruebas/red_lenta.cjs 5186 https://<usuario>.github.io` y
`node scripts/pruebas/medir_carga.cjs http://localhost:5186/plata-o-lloro/historia/`.

## 5. Pruebas
- `scripts/pruebas/texturas_atlas.cjs`: recorre título, mapas, el móvil y sus pantallas y un combate sin
  ningún cuadro de "falta textura", y compara píxel a píxel cada textura salida de un atlas con su PNG.
- La batería de siempre (recorridos, tramos, textos) sigue igual que antes del cambio. Tres fallos que ya
  estaban (se repiten con la versión anterior): en Breslavia el jugador de prueba se atasca yendo a (19,31), en
  la Liga la prueba no llega a comprar las Llimones y se le acaba el tiempo, y algún tramo pierde un combate al
  azar.
