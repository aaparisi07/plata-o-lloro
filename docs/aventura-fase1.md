# Aventura de bichos — FASE 1 (Marxalenes, Ruta 1 y Gimnasio de Marz)

Diseño completo del juego: `docs/pokemon.md`. Este doc es lo que hay que montar AHORA, jugable de principio a fin en el móvil.
Todo el contenido en `src/data/historia/*.json`. Nada de nombres, sprites, sonidos ni música de Pokémon/Nintendo.

## 0. Entrada
- El modo **HISTORIA** pasa a abrir la **Aventura** (pantalla de título propia: "PLATA O LLORO — LA AVENTURA").
- El capítulo de Asturias que ya existe **no se borra**: más adelante será el destino del avión de Manises. En esta fase queda accesible desde el menú de pausa → "Viajes (beta)".
- Guardado propio en localStorage (`pol-historia-aventura`), con 1 partida, autoguardado al entrar en cada edificio y opción "Guardar" en el menú.

## 1. Inicio
1. Eliges **fallero o fallera** (sprites `prota_chico` / `prota_chica` en mapa y en combate) y escribes tu nombre (máx. 10 letras, con el mismo `<input>` del Pasapalabra).
2. Te despiertas en tu casa de Marxalenes. Tu madre: "¡Hoy es la Apuntà en la falla! ¡No llegues tarde!"
3. Vas al **casal de la falla**. Fredy, el presidente, hace la Apuntà de los nuevos falleros: te da a elegir **Brasilla, Anguileta o Xufeta** (nivel 5). Él coge el que tiene ventaja sobre el tuyo y **te reta** en la puerta (su bicho a nivel 5).
4. Te da 5 **Taronjas**, 3 **Horchatas** y el móvil-bichodex: "Apunta todos los bichos de Valencia".

## 2. Mapas de esta fase (tiles de 16 px)
- **Marxalenes (pueblo):** tu casa, casa de Fredy, **casal de la falla** (reutiliza `edificios/casal_falla.png`), **centro de curación** (`edificios/historia/centro_curacion.png`, dentro atiende **Cis** con el sprite `entrenadores/enfermero_cis.png`), **estanco = tienda** (`edificios/estanco.png`, atiende el estanquero), **gimnasio de Marz** (`edificios/historia/gimnasio_marz.png`). Calles con los tiles de `calle_tiles.png` y objetos de `objetos/`.
- **Ruta 1 (Marxalenes → Benicalap):** camino de tierra con hierba alta, una acequia y vallas. Tileset nuevo `tiles/ruta_tiles.png`: 0 césped, 1 hierba alta, 2 camino de tierra, 3 agua, 4 agua con borde de piedra arriba, 5 valla, 6 flores, 7 arena. Árboles y bancos de `objetos/`.
  - Al final de la ruta, un cartel "Benicalap — Próximamente" y un NPC que no te deja pasar sin la 1ª medalla.
- Interiores sencillos (una sala) para casa, centro, estanco y casal. El interior del gimnasio de Marz está a oscuras (ver §6).

## 3. Encuentros salvajes (hierba alta, 1 de cada ~10 pasos)
Ruta 1, niveles 2–5: Colomet 25 %, Gatet 20 %, Rateta 20 %, Mosquit 15 %, Panerola 15 %, Granoteta 5 % (solo en la hierba junto a la acequia).
Datos en `src/data/historia/encuentros.json` (créalo).

## 4. Combate de bichos (escena nueva, no la de los duelos de la noche)
- Datos: `bichos.json` (stats base, tipos, ataques que aprende, evoluciones), `ataques_bichos.json`, `tipos_bichos.json`.
- Sprites: rival `bichos/frente/<id>.png`, el tuyo `bichos/espalda/<id>.png`, iconos `bichos/icono/<id>.png`. Entrenadores en `entrenadores/<id>.png` (pose 1 al empezar, `_reto` al perder).
- Fórmulas estilo GBA (simplificadas): PS = 2·base·nivel/100 + nivel + 10; resto = 2·base·nivel/100 + 5. Daño = ((2·nivel/5+2)·potencia·At/De/50+2) × STAB 1,5 × eficacia × aleatorio 0,85–1. Especial usa "especial" en ataque y defensa. Crítico 1/16 (×1,5).
- Estados: quemado, paralizado, dormido, envenenado, confuso (efectos de `ataques_bichos.json`).
- Menú: LUCHAR (4 ataques con PP) / MOCHILA / BICHOS (cambiar) / HUIR (no contra entrenadores).
- **Experiencia y nivel:** exp = base·nivel_rival/7 (base 60, ×1,5 si es entrenador). Curva "media": exp para nivel n = n³. Al subir se aprenden ataques de `aprende` (si ya tiene 4, preguntar cuál olvida). **Evolución** al llegar a `nivel_evo`, con animación de parpadeo blanco y "¿Qué pasa? ¡X está evolucionando!".
- **Captura** con Taronja (×1), Mandarina (×1,5), Llimona (×2), Taronja d'Or (100 %). Fórmula: prob = ((3·PSmax − 2·PS)·ratio·bola)/(3·PSmax)/255 con ratio 190 comunes, 90 raros, 3 legendarios; ×2 si está dormido, ×1,5 paralizado. Animación: se lanza la naranja, el bicho entra, se mueve 1–3 veces y "¡Capturado!". Mote opcional.
- **Equipo de 6.** Los que sobran van al **Trastero** (PC del centro de curación).
- **Debilitado todo el equipo:** vuelves al último centro de curación y pierdes la mitad de la plata.
- Textos de combate en `src/data/historia/ui_aventura.json` (en castellano coloquial; solo nombres propios y de objetos en valenciano).

## 5. Objetos y tienda (estanco)
| Objeto | Efecto | Precio |
|---|---|---|
| Taronja | bola normal | 20 |
| Horchata | +20 PS | 30 |
| Fartó | +50 PS | 70 |
| Agua de Valencia | quita cualquier estado | 25 |
Mandarina y Llimona aparecen en la tienda en fases siguientes. Moneda: **plata** (la misma palabra que en la noche, pero contador propio).
Iconos: bolas en `objetos/bolas/`. Para horchata, fartó y agua de Valencia usa placeholders de 32×32 (los haré yo después).

## 6. Gimnasio de Marz (tipo Ninot) — 1ª medalla
- Interior **a oscuras**: solo se ve un círculo de luz de 2 casillas alrededor del jugador.
- Puzle: Marz aparece y desaparece ("Tú no me has visto"). Hay 3 apariciones; en cada una, si le hablas antes de que desaparezca (2 s), se apagan unas antorchas y se ilumina el siguiente tramo. Al tercero, combate.
- 2 entrenadores por el camino: "Fallero despistado" (Ninotet nv 6) y "Fallera de cartón" (Fumet nv 6, Ninotet nv 7).
- **Marz:** Ninotet nv 9 y Fumet nv 11 (el Fumet es su as). Frases en el JSON. Al perder: "Vale, vale… ahora sí que me has visto." Te da la **Medalla Careta** y 1 Mandarina.
- La medalla desbloquea el paso a Benicalap (que en esta fase lleva al cartel "Próximamente").

## 7. Entrenadores de la Ruta 1
- "Chaval del parque": Colomet nv 4.
- "Abuela de la plaza": Gatet nv 4, Rateta nv 5 ("Ay, hijo mío, qué delgado estás").
- **Fredy** te espera al final de la ruta antes de Benicalap (segundo combate): su inicial nv 9 + Colomet nv 7.

## 8. Fuera de esta fase
Resto de pueblos, gimnasios, Liga, Team Visto, barco/avión y legendarios: fases siguientes. Los datos de todos los bichos ya están en `bichos.json` para que el motor los soporte desde ya.

## 9. Interiores
- Suelos y paredes: `tiles/interior_tiles.png` (índices en `interior_tiles.txt`: 0 suelo_casa, 1 suelo_centro, 2 suelo_madera, 3 suelo_terrazo, 4 suelo_oscuro, 5 salida, 6 pared_casa, 7 pared_centro, 8 pared_estanco, 9 pared_casal, 10 pared_oscura, 11 ventana).
- Muebles: `public/assets/interiores/<id>.png`, cada uno con un ancho múltiplo de 16 px (1–5 casillas); colisión en su base, igual que los objetos de la calle.
  - Casa: cama, escritorio, silla, tele, sofa, mesa_comedor, cocina, nevera, estanteria, planta, alfombra, escalera, ventana_interior, cuadro_falla, felpudo.
  - Centro de curación (como un centro de curación clásico: mostrador al fondo con Cis detrás y la máquina encima, el ordenador del Trastero en una esquina, bancos de espera): mostrador_centro, maquina_curar, dispensador_horchata, ordenador_trastero, banco_espera, mesita_revistas, palmera_maceta, fuente_agua, reloj, alfombra_centro, puerta_cristal, expositor_horchata.
  - Estanco (como la tienda clásica: mostrador a un lado con el estanquero, estanterías en las paredes): mostrador_tienda, estanteria_tabaco, estanteria_chuches, caja_naranjas, caja_mandarinas, caja_limones, nevera_bebidas, revistero, expositor_loteria, postales, taburete, puerta_tienda.
  - Casal (hace de laboratorio: Fredy junto a la mesa de las 3 Taronjas de los iniciales): mesa_iniciales, mesa_presidente, vitrina_premios, estanteria_casal, mesa_cenas, barra_cerveza, paella_pared, ninot_pedestal, estandarte, futbolin_casal, sillas_apiladas, mesa_dj.
  - Mesa de los iniciales: usa `mesa_iniciales_vacia.png` y pon encima 3 sprites de `objetos/bolas/taronja.png`; al coger el inicial (y cuando Fredy coge el suyo) desaparece la Taronja correspondiente. `mesa_iniciales.png` (con las 3 pintadas) queda de reserva.
## 10. Cómo quedó hecho (implementación de la fase 1)
- **Escenas** (`src/scenes/aventura/`): `AvTitle` (título y carga de gráficos), `AvIntro` (fallero/fallera y nombre), `AvWorld` (mapas, cámara de LA NOCHE, puertas, NPC, entrenadores, hierba, gimnasio a oscuras), `AvBattle` (combate nuevo), `AvDex` (Bichodex en el móvil) y en `AvMenus.js` la pausa, equipo, ficha, mochila, estanco, Trastero y la elección del inicial.
- **Motor** sin Phaser en `src/systems/bichos.js` (estadísticas, daño, estados, experiencia, ataques, evolución, captura, IA) y la partida en `src/systems/aventura.js` (clave `pol-historia-aventura` y la anterior en `pol-historia-aventura-copia`; ver «Guardado» abajo).
- **Datos**: `reglas_aventura.json` (todos los números de equilibrio, objetos y precios), `encuentros.json`, `entrenadores_aventura.json`, `ui_aventura.json` (todos los textos) y `mapas_aventura.json` (mapas en filas de caracteres con leyenda; se regeneran con `npm run mapas:aventura` desde `scripts/mapas_aventura.py`).
- **Simulación**: `npm run sim:aventura` (opciones `n=`, `extra=` combates de farmeo, `perfil=listo`, `tabla`).
- **Textos** en castellano coloquial (solo en valenciano los nombres de bichos, objetos, medallas y fiestas). Diálogos de Fredy, Cis, Marz y la madre sacados de `aventura-historia.md`.
- **Interiores** (§9): suelos y paredes de `tiles/interior_tiles.png` (la fila de arriba de la pared se pinta sin zócalo) y muebles como `objetos` del mapa con `img: interiores/<id>`; `suelo` = se pinta por debajo de los personajes, `atraves` = se habla por encima (mostradores), `dx` = ajuste en píxeles para piezas de 24 px. La mesa del casal es `mesa_iniciales_vacia` con 3 Taronjas encima: desaparecen la tuya y la de Fredy (`flags.miInicial` / `flags.fredyEligio`). En el gimnasio de Marz, las antorchas son `marz_antorcha` / `_on` según el tramo y los candelabros se encienden con las luces (`on` en el objeto).
- **Fondos de combate**: `fondos_combate.json`. Cada mapa dice su `fondo` (Marxalenes `ciudad`, Ruta 1 `ruta` → huerta, gimnasio de Marz `gym_marz`; vale una zona de `por_zona` o el id de un fondo). Se escala en modo cover (×1 como mínimo), anclado abajo y centrado entre las dos plataformas para que quepan los dos bichos en 320 px.
- **Habilidades** (`habilidades.json` + `habilidad` en `bichos.json`): las 22 en el motor; sus números en `reglas_aventura.json > habilidades`. Se anuncian en un recuadro pequeño ("¡Migdiada de Mantàs!") y salen en la ficha del bicho y en la Bichodex. La precisión tiene su propio paso de etapa (−1 = ×3/4, `etapas.pasoPrecision`), como siempre.
- **Guardado** (`aventura-menus.md` §4): autoguardado al entrar en edificios, al capturar, al curar (Cis y la madre) y al ganar a un líder; antes de cada guardado la partida anterior pasa a `-copia` y si la principal está rota se carga la copia. `navigator.storage.persist()` al abrir la Aventura. `manifest.webmanifest` + iconos (`public/icons/`) para añadirla a la pantalla de inicio, y un consejo la primera vez en el título. **OPCIONES > Exportar / Importar partida**: código `POL1…` (JSON comprimido en base64 con control FNV) con COPIAR y DESCARGAR (`partida-plata-o-lloro.json`); importar acepta el código o el archivo, enseña el resumen y pregunta si sustituir. También hay IMPORTAR PARTIDA en el título. Partida nueva pide confirmación dos veces.

### Decisiones tomadas
- **Experiencia base 120** (el doc decía 60): con 60 se llegaba a Marz a nivel 7-8 y se perdía casi siempre. Con 120 se llega a 9,5-10,5 sin farmear.
- **Primer combate con Fredy no bloquea**: con nivel 5 y ventaja de tipo él gana casi siempre (IA floja, 0.3). Ganes o pierdas, te da los regalos y sigue la historia.
- **Segundo combate con Fredy después de la medalla**: antes del gimnasio era imposible (nv 9 con ventaja). Ahora te para al final de la ruta, antes de Benicalap, cuando ya tienes la Medalla Careta.
- Encuentros: la hierba normal reparte el 5% de la Granoteta entre el resto; la Granoteta solo sale en la hierba de la acequia (columna junto al agua).
- El guía de la entrada del gimnasio y el xiquet de la plaça dan la pista contra Marz (Agua, Tierra, Volador; lo Normal no le hace nada a los Ninot).

### Equilibrio (1500 partidas por inicial, jugador normal que captura por el camino, sin farmear, con habilidades)
Ajustes para que Xufeta no sea imposible: Xufeta aprende **Pedrada** (Tierra) a nv 7 y **Absorber** pasa a nv 9; el **Fumet de Marz** lleva Lengüetazo, Humo, Placaje y Pedrada (sin Ascuas); el **Ninotet de Marz** baja a nv 8. Los equipos de entrenador admiten `[id, nivel, [ataques]]` para fijar los ataques a mano.
Con las habilidades, la **Fumarada** del Fumet (baja tu precisión al salir) dejaba a Xufeta en el 48%: la precisión pasó a su paso clásico (54%) y el **Fumet de Marz bajó a nv 9** (se probaron antes +8 de velocidad o defensa a Xufeta y bajar la IA de Marz, y no llegaban).

| Inicial | Nivel al llegar a Marz | Gana a Marz | Gana a Fredy 2 |
|---|---|---|---|
| Brasilla | 9,6 | 87% | 72% |
| Anguileta | 9,5 | 90% | 80% |
| Xufeta | 8,6 | 68% | 58% |

Con 6 combates de farmeo: Brasilla 97% (nv 10,4), Anguileta 95% (nv 10,3), Xufeta 77% (nv 9,6). Fredy 2: 88 / 95 / 88%.
El guía de la entrada sigue dando la pista (Agua, Tierra, Volador; lo Normal no le hace nada a los Ninot).

### 10.x Interfaz con el kit gráfico (pendientes-code.md, bloque "Para usar ya en la fase 1")
- `src/scenes/aventura/kit.js` carga y monta todo el kit: `kbox` (caja_dialogo / caja_menu en 9-slice), `kcursor`, `ksiguiente`, iconos de tipo (`tipoKey`) y de estado, barras, `cover` para los fondos de escena y `kitTactil` (cruceta y botones A/B del kit en móvil, solo en la Aventura).
- Título nuevo (titulo/) e intro con la premisa sobre intro_casal e intro_plaza (`ui_aventura.json` → `intro.premisa`).
- Combate: paneles panel_rival / panel_jugador con iconos de estado, menú de ataques con icono de tipo, efectos de efectos/ (proyectil para fuego, agua y petardo; curar, subir_stat y bajar_stat), lanzamiento del prota al empezar, captura con la Taronja (vuelo, se abre, tiembla 1-3 veces, éxito o falla), franja VS antes de Fredy y Marz (`"vs": "lider"` en entrenadores_aventura.json) y evolucion_fondo en la evolución.
- Mapa: emote de exclamación cuando te ve un entrenador, hierba al pisar, puerta al entrar en edificios, objetos brillando en el suelo (`suelo` en mapas_aventura.py; se cogen una vez), máquina de curar en el mostrador de Cis (se llena con una Taronja por bicho) y flores (`animados`).
- Menú de pausa = el móvil con apps (equipo, Bichodex, mochila, mapa, carnet, ajustes). Mapa del móvil con los iconos de ui/mapa sobre mapa_valencia (`src/data/historia/mapa_movil.json`; los sitios visitados se guardan en `lugares`). Carnet de fallero con foto, medallas y tiempo.
- Mochila con su dibujo y 4 pestañas (curar, Taronjas, clave, medallas con el estuche); tienda con tienda_fondo.
- Retratos en los diálogos del mapa: el NPC con `"retrato"` en mapas_aventura.json (o el entrenador, con su `retrato` de entrenadores_aventura.json) sale en grande a la derecha mientras habla; al retar se usa `<retrato>_reto.png` si existe. Sin retrato, el diálogo queda como siempre.
- Al perder: apareces delante de Cis (respawn del centro), te dice lo suyo, la máquina te cura y suena jingle_curar.
- Ojo: Phaser reutiliza la instancia de AvWorld en cada restart/start. Todo lo que depende del mapa (oscuridad y antorchas del gimnasio, Marz, máquina, retrato…) se reinicia en `init()`; si no, update() toca objetos destruidos del mapa anterior y la pantalla se queda en negro.
- Personajes del mapa a 32×32: `preloadAventura` carga primero `sprites/personajes32/<id>.png` (32×32) y, si no existe, la hoja de 16×32 de siempre (con un `loaderror`). Mismo orden de fotogramas y pies abajo, así que el origen (0.5, 1) en la casilla de los pies, la colisión y la profundidad no cambian.
- Bordes: Marxalenes tiene abajo una calle de 4 filas (2 de acera, 2 de césped) y una franja de árboles; ningún edificio, puerta ni NPC queda a menos de 2 casillas del borde (salvo las salidas, que están en el borde). Si se abre un diálogo y la caja de texto taparía al jugador, la cámara baja su límite inferior lo justo y luego vuelve (`updateCamaraDialogo`).
- Entradas automáticas a partir de `puertas`: felpudo (ui/kit/felpudo_entrada) en las que llevan de un exterior a un interior y flecha (ui/kit/flecha_entrada, 2 fotogramas cada 300 ms) cuando estás a 2 casillas o menos de cualquier puerta con `a` (también salidas a rutas y de interiores). Las `cerrada` dicen `eventos.cerrado` ("Está cerrado.") salvo que `cerrada` sea el id de un cartel.
- Etiqueta del nombre (`nameTag` en kit.js): borde de azulejo, fondo azul liso #1d2a6b, nombre blanco con contorno #0b1033 y franja de 2 px con el `color` del NPC o del entrenador (por defecto #f07a1a). En diálogos y en combate (las frases "NOMBRE: …" del rival).

## Equilibrio del principio tras el QA del tramo 1 (24/12)
`node scripts/sim_aventura.mjs fase=9 n=1000 tabla=principio` (jugador normal, ganar a la primera; antes = la versión que jugó el tester).
- Fredy 1 lleva su bicho a Nv3 (el Xufeta y la Brasilla con Placaje, su ataque de tipo y Gruñido) y te da 2 Horchatas con el inicial (`reglas.inicio.conInicial`). Perder sigue sin costar nada, y el juego lo dice.
- Fredy 2: su bicho a Nv9, o Nv8 si es la Brasilla (cuando eliges Xufeta).
- Experiencia: `reglas.exp.rampa` = {min 0,8, desde 5, hasta 11}. Un rival de nivel ≤5 da el 80 %, y la experiencia sube en línea hasta el 100 % en el nivel 11. A partir de ahí no cambia nada.

| Inicial | Fredy 1 | Marz (Nv del inicial) | Fredy 2 (Nv) | Félix (Nv) |
|---|---|---|---|---|
| Brasilla, antes | 1 % | 94 % (10,6) | 80 % (11,8) | 91 % (19,6) |
| Brasilla, ahora | 46 % | 92 % (10,0) | 72 % (11,2) | 89 % (19,3) |
| Anguileta, antes | 1 % | 76 % (10,2) | 84 % (11,3) | 75 % (18,3) |
| Anguileta, ahora | 41 % | 69 % (9,6) | 75 % (10,7) | 72 % (17,9) |
| Xufeta, antes | 1 % | 61 % (8,7) | 64 % (10,0) | 72 % (17,5) |
| Xufeta, ahora | 48 % | 56 % (8,3) | 71 % (9,5) | 71 % (17,1) |

| Liga | Liga de un tirón | Campeón en ≤3 intentos | Alex | Nv del inicial en la Liga |
|---|---|---|---|---|
| Brasilla antes / ahora | 53 % / 52 % | 98 % / 98 % | 84 % / 86 % | 50,5 / 50,3 |
| Anguileta antes / ahora | 61 % / 58 % | 95 % / 96 % | 79 % / 77 % | 48,5 / 48,7 |
| Xufeta antes / ahora | 68 % / 64 % | 97 % / 95 % | 86 % / 83 % | 48,8 / 48,6 |
