# Aventura de bichos — EL MUNDO (mapa, rutas, entrenadores y objetos)

Complementa `docs/pokemon.md` (visión) y `docs/aventura-fase1.md` (lo que se monta primero). Niveles orientativos; se ajustan con la simulación.

## 1. Orden de la aventura (gimnasios por geografía)
| # | Pueblo | Líder | Tipo | As del líder | Medalla | Llegas por |
|---|---|---|---|---|---|---|
| 1 | Marxalenes | Marz | Ninot | Fumet nv 11 | **Careta** | Inicio |
| 2 | Paterna | Félix | Siesta | Mantàs nv 16 | **Coixí** | Ruta 1 → Benicalap → Ruta 2 → Burjassot → Ruta 3 |
| 3 | Riba-roja | Juan | Huerta | Taronger nv 21 | **Mànega** | Ruta 4 (orilla del Turia) |
| 4 | Mislata | Ra | Lucha | Pilotàs nv 25 | **Xiulet** | Ruta 5 (vuelta por Manises) |
| 5 | Torrent | Joseja | Normal | Gatàs nv 29 | **Cotxet** | Ruta 6 (sur, polígonos y huerta) |
| 6 | El Saler | Gregor | Agua | Sardinot nv 33 | **Ham** | Ruta 7 + La Albufera |
| 7 | Benimaclet | Villa | Sonido | Altaveuàs nv 37 | **Micro** | Ruta 8 (por el centro y el Turia) |
| 8 | Marxalenes (la falla, en marzo) | Alvarito | Fuego | Traca nv 42 | **Metxa** | Vuelta a casa |
| Liga | Ciudad de las Artes | Alto Mando ×5 + Alex | — | nv 46–55 | — | Ruta Victòria (cauce del Turia) |

- **Desbloqueos:** Valenbisi (bici) al ganar a Félix · Canya de Gregor (pescar) al ganar a Gregor · Barca de l'Albufera (cruzar agua) tras la medalla 6 · **Avión en Manises** tras la medalla 5 · **Barco en el puerto** tras la medalla 6.
- **Viajes (opcionales, niveles 30–40):** Asturias (el capítulo antiguo se integra aquí), Breslavia, Mallorca/Ibiza/Menorca. Cada viaje: 1 mapa, bichos propios y un entrenador fuerte.

## 2. Team Visto (Javi)
- **Burjassot (ruta 2):** reclutas roban un bicho a un niño; los persigues y lo recuperas. Primer "¡Visto y no contestado!".
- **Torrent:** su escondite en una nave del polígono (laberinto con flechas en el suelo). Javi aparece por primera vez y se va sin luchar ("Ya te contestaré").
- **El Saler:** quieren llevarse a la Senyora de l'Albufera. Combate contra Javi (Tirantàs nv 34).
- **La Catedral, antes de la Liga (clímax):** combate final contra Javi en lo alto del Micalet (Tirantàs, Llaunàs, Mosquitigre, nv 40–43). Al perder le llegan 200 notificaciones a la vez y contesta a todos. Plan del Team Visto: la Operació Silenci (ver `docs/aventura-historia.md`).

## 3. Fredy (rival)
Combates: Apuntà (nv 5) · final de la Ruta 1 (nv 9) · Burjassot (nv 15) · Mislata (nv 26) · El Saler (nv 34) · puerta de la Liga (nv 45, equipo de 6). Siempre lleva el inicial con ventaja sobre el tuyo.

## 4. Encuentros por zona (la `zona` de bichos.json)
| Zona | Dónde | Bichos (1ª etapa salvaje) | Niveles |
|---|---|---|---|
| marxalenes | Ruta 1 | Colomet, Gatet, Rateta, Mosquit, Panerola, Granoteta (acequia) | 2–6 |
| falla | Explanada de la falla y Ruta 2 | Bunyolet, Petardet, Ninotet, Llauneta, Fumet, Bengaleta, Capgròs (raro) | 8–14 |
| paterna | Ruta 3 y las cuevas | Ratpenat, Hamaqueta, Mantet | 12–17 |
| huerta | Ruta 4, Riba-roja, Llíria | Taronjeta, Bajoqueta, Caragol, Carxofeta, Abelleta | 16–22 |
| mislata | Ruta 5 | Pilotet, Pilotari (raro) | 20–25 |
| torrent | Ruta 6 | Rajoleta, Còdol, Barraqueta (en Ruta 7) | 24–29 |
| alboraya | Ruta 8 | Fartonet | 30–34 |
| albufera | Ruta 7 y La Albufera | Granoteta, Tortugueta, Garseta, Barraqueta, Musclet (pescando) | 28–33 |
| costa | Playas y puerto (pescar/surf) | Gavinot, Sardineta, Meduseta, Polpet, Gambeta, Sombrilleta | 28–36 |
| benimaclet | Ruta 8 | Xirimiteta, Tabalet, Altaveuet | 32–36 |
| centro | Centro de Valencia | Gàrgola (rara) | 35 |
| asturias / breslavia / mallorca / baleares | Viajes | sus bichos de la tanda 3 | 30–40 |
Las evoluciones también salen salvajes en las zonas avanzadas (≥ nivel de evolución).
Iniciales y Tirantet no salen salvajes (Tirantet solo lo lleva el Team Visto).

## 5. Clases de entrenador (sprites de mapa `sprites/personajes/ruta_<clase>.png`)
| Clase | Sprite | Dónde | Frase |
|---|---|---|---|
| Chaval del parque | ruta_xiquet | Rutas 1–2 | "¡Mi Colomet es el más fuerte del barrio!" |
| Abuela de la plaza | ruta_iaia | Rutas 1, 5 | "Ay, hijo mío, qué delgado estás." |
| Faller / Fallera | ruta_faller / ruta_fallera | Falla, rutas 2 y 8 | "Esto es más peligroso que una mascletà." |
| Pescador | ruta_pescador | Albufera, puerto | "Tres horas y ni una picada… como Gregor." |
| Runner | ruta_runner | Ruta 4 (cauce) | "¡Entreno para la media de Benidorm!" |
| Labrador de la huerta | ruta_llaurador | Huerta | "Xe, no me pises las judías." |
| Músico de banda | ruta_musico | Benimaclet, falla | "¡Pasodoble y a luchar!" |
| Estudiante | ruta_estudiant | Burjassot (campus) | "Tengo examen mañana pero esto es más importante." |
| Futbolista | ruta_futbolista | Mislata | "En el descanso te lo explico." |
| Turista | ruta_turista | Playas | "Paella and sangria, yes!" |
| Recluta del Team Visto | ruta_recluta_visto | Donde salga el Team Visto | "Visto y no contestado!" |
| Madre | ruta_madre | Tu casa | Te cura el equipo gratis en casa. |

Por ruta: 3–5 entrenadores, cada uno con 1–3 bichos de su zona, al nivel de la ruta. Los equipos exactos van en `entrenadores_aventura.json`.

## 6. Objetos
**Curación** (iconos en `objetos/items/`):
| Objeto | Efecto | Precio | Desde |
|---|---|---|---|
| Horchata | +20 PS | 30 | Inicio |
| Fartó | +50 PS | 70 | Inicio |
| Bunyol | +120 PS | 150 | Medalla 3 |
| Coca de llanda | PS al máximo | 300 | Medalla 5 |
| Agua de Valencia | Quita cualquier estado | 25 | Inicio |
| Cremaet | Revive con la mitad de PS | 200 | Medalla 2 |
| Paella | Revive con todos los PS (no se vende; se encuentra) | — | — |

**Bolas:** Taronja 20 · Mandarina 60 (medalla 2) · Llimona 120 (medalla 5) · Taronja d'Or (solo 1, te la da Alex al ganar la Liga).

**Otros:** Antimosquits (no salen salvajes durante 100 pasos, 35) · Bitllet de metro (vuelves al último centro, 50).

**Objetos clave:** Móvil (bichodex y mapa) · Valenbisi (bici, el doble de rápido) · Canya de Gregor (pescar) · Barca de l'Albufera (cruzar agua) · Billete de avión / barco (viajes) · las 8 medallas.

## 7. Iconos que faltan
Hechos todos: objetos/items/<id>.png (horchata, farto, agua_valencia, bunyol, coca_llanda, cremaet, paella, antimosquits, bitllet_metro, valenbisi, canya, barca, mobil, medalla_careta…medalla_metxa) y objetos/bolas/.
