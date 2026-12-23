# Aventura de bichos — FASE 10 (hecha)

El final (la falla en la plaza, la cremà y los créditos) y el post-juego básico: los 4 legendarios y la revancha de los 8 líderes. El código está en `src/scenes/aventura/final.js` y los textos en `ui_aventura.json` > `final`, `legendarios` y `revancha`.

## El final (solo la primera vez que ganas a Alex)
1. La Sala de la fama (fase 9).
2. La escena **`plaza_falla`**: tu falla planta en la plaza del Ayuntamiento. Fredy dice su frase del guion: "Primer premio. Bueno… plantar en la plaza. Que es casi lo mismo."
3. La **cremà**: la escena `crema` se queda en pantalla, con la música `crema` y chispas subiendo. Van pasando todos, cada uno con su retrato y una frase corta (`final.crema`, se pueden retocar sin tocar código):
   - Los 8 líderes.
   - Las 5 del Alto Mando.
   - Alex, Cis, un recluta reformado del Team Visto y tu madre.
   - Los cameos: Fu, Santi, la camarera, Fran y Sara, Sam, Nerea, Isa, Marta y Borja.
4. A las 23:30 llega Javi: "Hola. ¿Qué me he perdido?". Fredy le contesta y la falla arde.
5. Los **créditos** suben sobre `escenas/creditos.png`, con las 10 fotos del grupo de `public/assets/fotos/` y sus nombres, y acaban en "Gracias por jugar".
   - Los textos están en `final.creditos`.
   - No sale ningún apellido ni dato personal: solo el nombre de pila de cada foto.
   - Las fotos se bajan solo al llegar a los créditos.
6. Vuelves a **tu casa en Marxalenes**, con la partida guardada. Tu madre te dice que han visto al Micalet volver a su campanario y se abre el post-juego (flag `finalVisto`).

Si ganas la Liga otra vez, solo salen la Sala de la fama y la frase de Alex ("¿Otra vez campeón?"). Cada victoria suma 1 a `av.ligas`.

## Los legendarios (nv 55, música `combate_lider`)
- Son NPC con `legendario` en el mapa, visibles con el flag `campeon`.
- Se pueden capturar **una vez** (`leg_<id> = 'capturado'`).
- Si lo debilitas, desaparece y **vuelve a salir al ganar otra vez la Liga** (se guarda el número de Ligas). Si huyes, sigue ahí.

| Legendario | Dónde | Cómo |
|---|---|---|
| Micalet | Lo alto del campanario (micalet3), donde estaba Javi | Hablarle. La campana suena. |
| Senyora de l'Albufera | El lago de la Albufera, en la luz que dejó (14,2) | Con la Canya, pescando en la luz desde la punta del muelle. Antes sale la escena `luz_senyora` (el atardecer). El juego no tiene hora del día, así que el "atardecer" es el evento de pesca, como pedía el encargo. El cartel de la luz deja de salir al ser campeón. |
| Tirant | Delante del castillo de Riba-roja (13,6) | Hablarle. Antes sale la escena `tirant_castillo` ("al amanecer"). |
| Dama d'Elx | **Huerto de palmeras secreto** (mapa nuevo `palmeral`, 20×16) | Ver abajo. |

**Decisión: dónde está la Dama.** Está en un hueco entre los árboles de la derecha de la **Ruta 1** (filas 25-26), la ruta de después de Marz (`docs/pokemon.md`: "escondida, tras derrotar a Marz").
- Antes de ser campeón, el hueco tiene unos matorrales y un cartel: "Entre los árboles se ve un camino… Quizá cuando seas campeón".
- Después, lleva al huerto, hecho con las piezas de la tanda 5: `suelo_palmeral`, palmeras datileras, `altar_iberico`, columnas rotas, pozo, acequia y luciérnagas.
- Antes del combate sale la escena `dama_palmeral`.
- En el mapa del móvil, el huerto cuenta como la Ruta 1.

## Revancha de los 8 líderes
- De campeón, al hablar con cada líder en su gimnasio te ofrece revancha.
- Lleva un equipo nuevo de 6 bichos a nv 55-60 (`rev_<líder>` en `entrenadores_aventura.json`, ia 0,5, su fondo de gimnasio y su VS).
- **Una vez por día de calendario** (la fecha del móvil). Si ya le has ganado hoy: "Por hoy ya está… Vuelve mañana."
- No da medalla otra vez.

| Líder | Equipo de revancha |
|---|---|
| Marz | Capgròs 55 · Rajolàs 55 · Gàrgola 56 · Nan de Bronze 57 · Fumarola 58 · Ninot Indultat 60 |
| Félix | Sombrillot 55 · Tortugàs 55 · Gatàs 56 · Mantas 57 · Ratpenat Reial 58 · Hamacas 60 |
| Juan | Barraqueta 55 · Garrofó 56 · Sargantanot 56 · Granota 57 · Carxofa 58 · Taronger 60 |
| Ra | Tirantàs 55 · Ós Bru 56 · Tabalàs 56 · Pilotari 57 · Mosquitigre 58 · Pilotàs 60 |
| Joseja | Ratassa 55 · Fartó 56 · Colom de Plaça 56 · Sombrillot 57 · Ninot Indultat 58 · Gatàs 60 |
| Gregor | Tortugàs 55 · Clòtxina 56 · Medusot 56 · Garsa Reial 57 · Polpàs 58 · Sardinot 60 |
| Villa | Dolçainot 55 · Tabalàs 56 · Medusot 56 · Llaunàs 57 · Traca 58 · Altaveuàs 60 |
| Alvarito | Bunyolàs 55 · Gambot 56 · Fumarola 56 · Bengalàs 57 · Llaunàs 58 · Traca 60 |

## Lo que no se ha hecho (a propósito)
- El combate secreto (el hueco de Marz) sigue sin decidir.
- Breslavia y Baleares siguen "Próximamente".
- Los retratos con expresiones que han llegado hoy (`public/assets/retratos/`) todavía no están puestos. Hay un prompt para eso en los docs.
