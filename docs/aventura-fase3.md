# Aventura de bichos — FASE 3 (hecha)

Paterna → Ruta 4 → Riba-roja (gimnasio de Juan) → Ruta 5 (Manises) → Mislata (Fredy 4 y gimnasio de Ra).
Se juega seguido desde la fase 2 con la misma partida. El guardado no cambia de formato: los campos nuevos son opcionales.

## Mapas (`scripts/mapas_aventura.py`, sección FASE 3)
- **Paterna**: nueva salida al oeste, por la calle de arriba, hacia la Ruta 4. La vecina que estaba sobre el tejado del centro se ha movido a la calle.
- **Ruta 4** 48×16, el Parque Natural del Turia. Río no pisable con una isla en medio (con una Coca de llanda que no se puede coger hasta tener barca), senda, pasarelas de madera, orilla con carrizo y pasos de piedra, álamos y sauces, pinar (encuentros propios) y huerta. La barraca del primer boceto se ha quitado porque tapaba a un entrenador.
- **Riba-roja** 32×33. Castillo en lo alto con su cuesta, calle con el centro, el estanco y el gimnasio de Juan, el chalet de Juan (entrable, con Isa) y dos casas cerradas. Abajo, la noria con su acequia.
- **Gimnasio de Juan** 15×29, "El interrogatorio". Invernadero de 3 salas con piezas `juan_*` (ver más abajo).
- **Ruta 5** 40×24, en L. Huerta, valla del aeropuerto con su puerta, el aeropuerto (se ve, pero está cerrado hasta la 5ª medalla) y un avión que cruza el cielo cada 14 s, recortado del dibujo del aeropuerto. También el polígono de Manises con el taller de cerámica (entrable, con la ceramista), el descampado (encuentros propios) y el césped junto al campo de Mislata (encuentros propios).
- **Mislata** 30×26. Calle con el centro, el estanco y el gimnasio de Ra, el campo de fútbol con grada, porterías y banderines, y dos casas cerradas. Marta está en la grada y Fredy 4 en el campo. La salida al sur lleva a la Ruta 6 (fase 4).
- **Gimnasio de Ra** 15×21, campo cubierto con la portería, el marcador, los focos, el banquillo y la pizarra.
- Casillas nuevas: `P` hierba del pinar, `D` hierba del descampado y `F` hierba junto al campo, cada una con su tabla en `encuentros.json`.

## Gimnasio de Juan
- **Pizarras** (una por sala): el plan de una quedada, con hora, sitio y quién viene. Se leen con A (`carteles.pizarraJuan1..3`).
- **Preguntas por el altavoz**: al pisar la casilla delante de cada puerta, Juan pregunta con 3 opciones. Las preguntas están en `ui_aventura.json > juan.preguntas` y hay 3 por sala.
  - Si aciertas, la puerta se abre y no vuelve a cerrarse (flag `juan_pN`).
  - Si fallas, combate con su vecino Salva (repetible). Al acabar vuelves a la casilla de antes y te toca otra pregunta (`juan_qN` cuenta los fallos).
- **Mangueras**: aspersores en la pared que riegan una fila entera con ritmo fijo (ciclo, tiempo regando y desfase en `mapas_aventura.json > gimnasio_juan.mangueras`). Si te mojan, vuelves al principio de la sala.
- **Juan**: Garrofó, Carxofeta y Taronger (niveles en el equilibrio, más abajo). Premio: Medalla Mànega y 2 Bunyols. Fondo de combate `gym_juan`.

## Gimnasio de Ra
- Los 3 benjamines (delantero, defensa y portero) se ganan en cualquier orden. Hasta entonces, Ra no juega contigo.
- **Tanda de penaltis** (`AvPenaltisScene`): 3 tiros, eliges izquierda, centro o derecha con la cruceta o tocando los botones.
  - El portero se tira siguiendo un patrón (derecha, izquierda, centro) y con un 35 % de azar.
  - Hacen falta 2 goles. La tanda se acaba antes si ya no llegas.
  - Se repite sin límite. Al superarla se guarda el flag `raPenaltis`.
- **Ra**: Mosquitigre, Pilotari y Pilotàs. Premio: Medalla Xiulet y una Coca de llanda. Frase al perder: "Lo subiré a LinkedIn como aprendizaje…". Fondo `gym_ra`.

## Historia y cameos
- **Isa** (chalet de Juan): pistas para las preguntas.
- **Fredy 4**, en el campo de Mislata: sale cuando tienes la Medalla Xiulet y pisas la calle del campo. Lleva su inicial con ventaja (`segun_inicial`), pantalla VS de líder y fondo `gym_ra`. Frases del guion ("Ra me ha dicho que eres bueno. Ra dice muchas cosas.").
- **Marta** (grada de Mislata): después de ganar a Ra te regala una Llimona ("Ra lo va a subir a LinkedIn igual. Toma, para ti.").
- El chat del grupo saca solo los bloques `medalla2`, `medalla3` y `medalla4`, según el número de medallas.

## Objetos y estanco
- Objetos nuevos en `reglas_aventura.json`:
  - Bunyol: cura 120 PS, 150 de plata.
  - Coca de llanda: cura todo, 300 de plata.
  - Cremaet: revive con la mitad de los PS, 200 de plata.
  - Paella: revive con todos los PS. No se vende.
  - Antimosquits: 100 pasos sin encuentros, 35 de plata.
- Tipos de objeto nuevos en el motor:
  - `revive`: solo se puede usar con bichos KO.
  - `repelente`: solo fuera de combate. Avisa cuando se acaba.
- El estanco vende según las medallas (campo `desde`):
  - Desde la medalla 2: Mandarina y Cremaet.
  - Desde la medalla 3: Bunyol.
  - Desde la medalla 5: Llimona y Coca de llanda.
  - Sin medallas: Antimosquits.
- El Antimosquits ya estaba en el suelo de la Ruta 3 sin definir (daba error al cogerlo). Ahora existe.

## Equilibrio (`npm run sim:aventura`, jugador normal, sin farmear, con Tupper)
La simulación llega ahora hasta Joseja. Fase 3: Ruta 4, gimnasio de Juan (con un 30 % de fallos en cada pregunta, cada uno es un combate con el vecino), Ruta 5, benjamines, Ra y Fredy 4. Usa la mejor cura que lleva y los premios de los líderes.

Niveles de llegada reales (inicial, media de 1500 partidas): **Juan 24,6 / 22,4 / 22,2 · Ra 28,3 / 26,0 / 25,6 · Fredy 4 29,1 / 26,8 / 26,3** (Brasilla / Anguileta / Xufeta). Tal como pedía el punto B, los líderes **suben** hasta ese nivel en vez de bajar:

| | Diseño | Ahora | IA |
|---|---|---|---|
| Juan | Garrofó 19 · Carxofeta 20 · Taronger 21 | Garrofó 22 · Carxofeta 23 · **Taronger 24** | 0,65 |
| Ra | Mosquitigre 23 · Pilotari 24 · Pilotàs 25 | Mosquitigre 26 · Pilotari 27 · **Pilotàs 28** | 0,6 |
| Fredy 4 | inicial con ventaja 26 · Colom de Plaça 24 · Bunyolàs 24 | **inicial con ventaja 30** · 24 · 24 | 0,45 |

- **Ra**: con Demolición (75) a nivel 26+ era imposible para Anguileta y Xufeta (5-30 %). Sus bichos llevan ataques fijos: Patada, Empujón y Corpulencia, y Golpe kárate solo el Pilotàs. Así se pudo subir al nivel real.
- Los entrenadores de ruta se quedan con los niveles del diseño: se llega por encima y los pasa casi todo el mundo (los más duros, la pescadora de la Ruta 4 y los futbolistas de la Ruta 5, entre el 45 % y el 95 %).
- Los encuentros salvajes de las Rutas 4 y 5 no se han subido: con los niveles del diseño ya se llega a los líderes por encima de lo previsto.

**Resultado** (victoria al primer intento):

| Combate | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Juan | 93 % | 73 % | 83 % | 70-90 % |
| Ra | 88 % | 86 % | 70 % | 70-90 % |
| Fredy 4 | 85 % | 90 % | 65 % | 60-85 % |

Juan con Brasilla y Fredy 4 con Anguileta se pasan un poco (Huerta contra Fuego, y Fredy saca su Xufo, de Huerta, contra un equipo que lleva Volador o Bicho). Subirlos más hunde al inicial al que le cuesta.

## Decisiones tomadas sin preguntar
- Nombres inventados de los entrenadores nuevos:
  - Rutas 4 y 5: Álex, Nuria, Toni, Ximo, Pepa, Pepica, Batiste, Iker, Rubén y Clara.
  - Gimnasio de Juan: Vicent, Amparo, Rafa y Salva.
  - Benjamines: Hugo, Leo y Dani.
- Las clases sin muñeco de 32×32 (pescador, labradora, labrador del futbolín, futbolista y benjamines) usan su hoja `ruta_*` de 16×32. Así no se pide un PNG que no existe y la consola queda limpia (`mapas_aventura.json > sprites32`).
- Tamaños distintos al documento: Ruta 5 de 40×24 (40×20 no cabía con la regla de las 2 casillas del borde) y Riba-roja de 32×33.
- Los futbolistas de la Ruta 5 están al final, cerca del campo de Mislata. Fredy 4 sale al pisar la calle del campo con la Medalla Xiulet.
- El vecino de Juan es repetible: cada fallo, un combate.
- No hay efectos `agua` ni `avion` en el pack de sonido, así que las mangueras y el avión son mudos.
- Pistas nuevas: el chaval de Mislata dice que contra los de Ra va bien algo que vuele o que queme.
