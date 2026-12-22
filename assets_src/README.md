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
