# Fuentes de los gráficos

- `edificios/*_ia.png`: imagen original generada con IA (Copilot), sin tocar.
- `proc.py`: quita el fondo, reduce al tamaño del juego y limita la paleta: `python3 proc.py entrada.png salida.png ANCHO COLORES`.
- `font.py`: fuente de píxeles 3×5 para escribir los letreros.

Los PNG listos para el juego están en `public/assets/edificios/`.

| Archivo | Tamaño | Notas |
|---|---|---|
| mini_rioja.png | 112×112 | Perspectiva 3/4 con lateral derecho visible. Letrero "MINI RIOJA" en blanco. |
| chino_carpa.png | 139×87 | Misma perspectiva. Letrero "CHINO CARPA" en blanco. Terraza con toldo granate, palomas. |
| tkedas.png | 143×91 | Fachada gris, letrero "T'KEDAS", sombrillas y jardineras de palés. |
| bar_santi.png | 142×84 | Letrero rojo "BAR SANTI" (letras anchas, draw2), persiana con grafiti, palmera. |
| teu_lloc.png | 140×91 | Ladrillo rosado, letrero azul marino "EL TEU LLOC", terraza con bravas, plátanos de sombra. |
| casal_falla.png | 140×90 | Casal de la falla Portugal-Fragata con la plazita y los 2 bancos. Escudo pequeño en la pared central y grafiti "Rinoseronte" en el zócalo (casal.py). |
| escudo_falla.png | 37×64 | Escudo de la falla en grande, para mostrarlo al hablar en el casal o en pantallas. |
| estanco.png | 143×83 | Estanco "TABACOS" (rojo, con la T) y al lado Humonnos (amarillo, con el mono). Motos aparcadas y farola. |
| friends.png | 143×92 | Fachada verde, letrero amarillo "FRIEND'S" en rojo, torre de cerveza, persiana con grafiti, terraza blanca y palmera. |
| club_birra.png | 143×92 | El Club de la Birra (sustituye al Hookah en el Cedro). Fachada negra con triángulos, letrero "CLUB DE LA BIRRA" con letras estrechas, sillas azules. |
| chalet_casa.png | 112×110 | Casa del chalet de Juan, vista desde el jardín (para la zona 1, que se recorre por dentro de la parcela). |

## Tiles (16×16) — `public/assets/tiles/chalet_tiles.png`
Generados con `tiles.py`. Índices de izquierda a derecha: 0-2 césped (3 variantes), 3 baldosa terracota, 4 borde de piedra (piscina/caminos), 5 muro blanco.

## Piscina (16×16) — `public/assets/tiles/piscina_tiles.png`
Hecha a mano en `tiles.py` (la de la IA salía torcida y no encajaba en la cuadrícula). Índices: 0-1 agua (2 fases para animar), 2-3 agua pegada al borde de arriba (con sombra, 2 fases), 4 escalera (con transparencia, va encima del agua). El borde de la piscina es el tile 4 de chalet_tiles (piedra). La piscina se monta en L con estos tiles; el agua no se puede pisar.

## Objetos — `public/assets/objetos/`
Recortados de una hoja de Copilot y reducidos a escala 0,12 (los edificios van a 0,144). Fondo transparente; se colocan apoyados por abajo.

| Archivo | Tamaño |
|---|---|
| mesa_sombrilla.png | 37×47 (mesa de terraza del chalet, donde espera Juan) |
| tumbonas.png | 39×28 |
| barbacoa.png | 35×44 |
| futbolin.png | 41×38 (el futbolín del chalet) |
| arbol.png | 32×43 |
| seto.png | 37×22 |

`chalet_maqueta.png` es una maqueta de referencia de cómo montar la zona 1 (Chalet de Juan): muro blanco alrededor, casa arriba, terraza de terracota abajo a la izquierda con la mesa, barbacoa y futbolín, piscina en L abajo a la derecha con tumbonas.

## Calle (16×16) — `public/assets/tiles/calle_tiles.png`
Generados con `calle.py`. Índices: 0-1 asfalto, 2 asfalto con línea discontinua, 3 paso de cebra, 4-5 acera de baldosa, 6 acera con bordillo abajo (la calzada va debajo), 7 acera con bordillo arriba (la calzada va encima), 8-9 arena/terrizo (plazita de la falla), 10 alcorque (hueco de árbol en la acera).
`calle_maqueta.png`: referencia de una calle con acera, bordillos, calzada de 3 filas con línea central, paso de cebra y los bares apoyados en la acera de arriba.

## Mobiliario urbano — `public/assets/objetos/`
Escala 0,12. farola (17×40), papelera (14×21), contenedor_verde y contenedor_azul (22×25), banco (27×21), **i20** (24×27, el Hyundai i20 de Gregor, azul cielo, recoloreado a mano desde el coche blanco), coche_blanco, coche_gris, coche_rojo (24×27), moto (18×24), palmera (25×39).

## Personajes — `public/assets/sprites/personajes/`
Hojas de 48×128: 3 columnas de 16 px (quieto, paso 1, paso 2) × 4 filas de 32 px en este orden: **abajo, izquierda, derecha, arriba**. Para andar: quieto → paso 1 → quieto → paso 2.
Generados con `assets_src/personajes/render.py` (muñeco base en `base.py` + modificadores por personaje; los colores y rasgos de cada uno están en `alex_jose.py`, `alvarito.py`, `greg.py`, `felix.py`, `resto.py`).
Hechos: alex, alvarito, ra, villa, juan, cis, joseja, gregor, felix, javi, erika, sonia, fran (vestido de fallero), marta, claudia (sonia actualizada), sara, marz, sandra (villa actualizado: rubio platino). Falta el resto de NPCs.
`carrito.png` (16×64): carrito de bebé de Joseja, 4 filas de 16 px (abajo, izquierda, derecha, arriba). Va una casilla por delante de Joseja en la dirección en la que anda.

### NPCs
| Archivo | Notas |
|---|---|
| fu.png, santi.png, sam.png, camarera.png, estanquero.png | 48×128, mismo formato que los personajes |
| borja.png | **72×192** (frames de 24×48, 1,5× más grande). Ancla por los pies. |
