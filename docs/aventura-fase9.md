# Aventura de bichos — FASE 9 (hecha)

La Ruta Victòria, Fredy 6 en la puerta y la Liga (recepción, las cinco salas del Alto Mando y Alex), con la Sala de la fama. El código está en `src/scenes/aventura/final.js`.

## Mapas (`scripts/mapas_aventura.py`, sección FASE 9)
- **Ruta 8:** la salida de la derecha baja al cauce. Borja te para hasta que tienes 8 medallas y has ganado a Javi.
- **Ruta Victòria** 20×50: el cauce de noche (`oscuro: 'noche'`).
  - **Luz:** velo azul con círculos de luz en las farolas y debajo de los puentes.
  - **Suelo:** pista de running en el centro y césped. No hay hierba alta: los encuentros están solo en los **túneles bajo los dos puentes** (filas 13-16 y 33-36, encuentros `tunel`, nv 44-48, bichos de etapa 2 mezclados).
  - **Puentes:** se pintan por encima del jugador y se vuelven medio transparentes cuando pasas por debajo.
  - **Objetos:** una paella, dos cocas y dos llimones.
  - **Fondo de combate:** `turia_noche`.
- **Ciudad de las Artes** 26×24: el edificio de la Liga (`liga.png`), con la música `liga`.
  - Fredy espera delante: al cruzar la fila 20 sale la escena `liga_fredy` y su combate.
  - Hasta ganarle, la puerta no se abre (cartel de Fredy). Después aparece Borja de portero.
- **Recepción de la Liga:** el centro de siempre, con Cis para curar y guardar (`respawn`: si pierdes en la Liga, vuelves aquí) y una recepcionista que te explica la Liga y te abre la tienda.
  - La puerta de cristal del fondo pregunta "¿Seguro?" antes de entrar, porque no hay vuelta atrás.
  - Al entrar en la recepción, el Alto Mando y Alex vuelven a estar sin vencer. Así, si pierdes o si repites la Liga de campeón, se empieza de cero.
- **Las 6 salas** (13×12): suelos y piezas de cada una (`erika_*`, `sonia_*`, `claudia_*`, `sandra_*`, `irene_*`, `campeon_*`) y su fondo (`liga_erika`... `liga_campeon`).
  - Ella espera arriba. Al acercarte (fila 6) te reta.
  - La puerta de arriba solo se abre al ganarle y lleva a la siguiente sala. No hay puerta hacia atrás.
  - Irene no tiene plataforma (no hay pieza `irene_plataforma`).

## Entrenadores (ia 0,3 en la ruta)
| Quién | Equipo |
|---|---|
| Fallera mayor (Amparo) | Capgròs 40 · Ninot Indultat 40 · Bunyolàs 41 |
| Pescador veterano (Vicent) | Polpàs 39 · Clòtxina 39 · Sardinot 40 |
| Runner de la media (Nacho, `clase_runner_medalla`) | Pilotàs 36 · Colom de Plaça 36 · Tirantàs 37 |
| Músico de banda (Toni) | Dolçainot 39 · Tabalàs 39 · Altaveuàs 40 |
| Recluta reformado (Kevin, `clase_recluta_reformado`) | Tirantàs 38 · Gatàs 38 · Llaunàs 40 — "Ahora contesto todo, mira." |

## Fredy 6
- Equipo (ia 0,3): Colom de Plaça 42 · Gatàs 42 · Capgròs 42 · Bunyolàs 43 · Ninot Indultat 43.
- Además lleva el **inicial con ventaja, ya en su última forma, a nv 45** (`formas` en `entrenadores_aventura.json`).
- Al perder dice la frase del guion: "Hazlo por la falla. Y si pierdes, no pasa nada… pero gana."

## El Alto Mando (VS `liga`, ia 0,2) y Alex
Tipos de `docs/pokemon.md` §4. Cada una lleva un bicho de otro tipo para tapar su debilidad.

| Sala | Equipo |
|---|---|
| Erika (Fuego) | Bunyolàs 36 · Gambot 36 · Sargantanot 37 (Huerta, contra el Agua) · Bengalàs 37 · **Fumarola 45** |
| Sonia (Petardo) | Llaunàs 37 · Altaveuàs 37 · Garsa Reial 38 · Medusot 38 · **Traca 46** |
| Claudia (Agua) | Polpàs 38 · Tortugàs 38 · Gambot 39 · Clòtxina 39 (Tierra, contra el Petardo) · **Sardinot 47** |
| Sandra (Bicho) | Mosquitigre 38 · Panerolassa 38 · Clòtxina 39 (Agua, contra el Fuego) · Caragolàs 39 · **Abellot 48** |
| Irene (Volador) | Colom de Plaça 37 · Sombrillot 37 · Rajolàs 38 (Tierra, contra el Petardo) · Garsa Reial 38 · **Penyal 48** |
| **Alex** (campeón, VS `campeon`, ia 0,2) | Ós Bru 39 · Ratpenat Reial 39 · Traca 40 · Orxatot 40 · Cremàdrac 41 · **Allipebre 50** |

- **Alex** antes del combate enseña su planning (`objetos/items/planning_alex` en grande) y dice sus frases del guion.
- **Alex con Xufeta:** el resto del equipo va 6 niveles más bajo (`menos_inicial: {xufeta: 6}`; el as no cambia). Con Xufeta la Liga era mucho más dura que con los otros dos.
- **Al ganar a Alex:**
  1. Sale la escena `sala_fama`.
  2. La primera vez te da la **Taronja d'Or** (bola, solo 1) y el **trofeo** en CLAVE (`taronja_dor_trofeo`).
  3. Se apunta en `av.fama` tu equipo con la fecha.
- **Sala de la fama:** se ve con el trofeo de CLAVE (A) o desde el carnet (ARRIBA). Las flechas pasan de una Liga a otra.

## Equilibrio (`npm run sim:aventura -- fase=9`, 300 partidas por inicial)
La regla de siempre: los ases suben al nivel real de llegada y nunca bajan. Se entra en la Liga sin farmear: solo los túneles, los entrenadores de la ruta y lo que se compra con la plata que llevas (hasta 15 Bunyols, 6 Cremaets y 4 Cocas). Entre sala y sala se cura solo con objetos.

### Normal (con Tupper)
| | Brasilla | Anguileta | Xufeta | Objetivo |
|---|---|---|---|---|
| Javi (Micalet) | 85 % | 86 % | 85 % | 65-85 % |
| Fredy 6 | 77 % | 80 % | 64 % | 60-85 % |
| Erika / Sonia / Claudia / Sandra / Irene | 99/99/87/96/86 | 100/83/94/93/87 | 100/95/100/94/82 | 70-90 % |
| Alex | 68 % | 54 % | 53 % | 55-80 % |
| **Liga de un tirón** | **41 %** | **36 %** | **35 %** | ≥ 35 % |
| Campeón en ≤ 3 intentos | 99 % | 88 % | 88 % | |
| Inicial al entrar en la Liga | 46,1 | 44,1 | 44,1 | |

### Fácil
| | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 100 % | 100 % | 100 % |
| Fredy 6 | 100 % | 99 % | 100 % |
| Alex | 100 % | 91 % | 93 % |
| Liga de un tirón | 100 % | 90 % | 92 % |

### Sin Tupper
| | Brasilla | Anguileta | Xufeta |
|---|---|---|---|
| Javi | 100 % | 90 % | 73 % |
| Fredy 6 | 94 % | 82 % | 85 % |
| Alex | 47 % | 33 % | 52 % |
| Liga de un tirón | 25 % | 13 % | 24 % |
| Campeón en ≤ 3 intentos | 93 % | 43 % | 71 % |

### Decisiones y lo que no cuadra del todo
- **Los primeros del Alto Mando salen fáciles** (Erika y Sonia, 83-100 %). Si se suben, la Liga de un tirón baja del 35 %, porque el sim llega con 3-4 bichos y solo el inicial a nivel 44-46. He preferido cumplir la Liga de un tirón.
- **Los bichos que no son el as van a nv 36-39,** por debajo de los de la Ruta Victòria. Es la única forma de que el resto del equipo del jugador (nivel medio 41) aguante 6 combates seguidos. Los ases sí siguen la regla (45 → 50, de 0 a 2 por encima del inicial al llegar a cada sala). Si Alex prefiere que el Alto Mando entero no baje de 40, hay que aceptar una Liga de un tirón del 20-25 %.
- **Alex con Anguileta y Xufeta** se queda en el límite (53-54 %).
