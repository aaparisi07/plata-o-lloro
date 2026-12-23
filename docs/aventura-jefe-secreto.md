# El combate secreto: el grupo entero

Después de la Liga, el último reto del post-juego es **el grupo entero**: los 10 de la noche, uno detrás de otro, en la terraza del bar de Fu.

**Cómo se desbloquea.** Al ser campeón y haber ganado las **8 revanchas** de los líderes, llega un mensaje al grupo del móvil:
- Alex: "Esta noche, en el bar de Fu. Todos."
- Alex: "Sí, Javi, tú también."
- Javi: (visto)

**Dónde.** En Marxalenes, de noche (mapa de Marxalenes con el filtro de noche si lo hay): la **terraza del bar de Fu**, con la mesa larga, las sillas de plástico y las guirnaldas (piezas de Fallas: guirnalda, sillas_naranja). Fu (cameo_fu) en la puerta: "¿Lo de siempre?"

**El reto.** Combates seguidos contra los 10 (entre uno y otro vuelves a mandar y hablas con Fu para seguir), **sin curar entre medias** (los objetos sí se pueden usar). Cada uno saca **un solo bicho, su favorito**, a nivel 65-70 (o el que dé la sim con la regla de siempre; este es el combate más difícil del juego):
1. Félix (el as de su gimnasio): "Ñah, yo paso. Bueno, venga, uno rapidito."
2. Joseja (el as de su gimnasio): "Una hora, ¿eh? Que el crío se despierta."
3. Juan (el as de su gimnasio): "¿Esto es por turnos? ¿Quién va después? ¿Y si gano yo?"
4. Gregor (el as de su gimnasio): "Llevo toda la tarde pescando. Nada. Al menos aquí pico yo."
5. Villa (el as de su gimnasio): "En la terraza de Fu se rima mejor, ¿o qué piensas tú?"
6. Ra (el as de su gimnasio): "Lo subiré a LinkedIn: «Hoy he perdido contra un crack». Si pierdo."
7. Alvarito (el as de su gimnasio): "Un piti y empiezo. Vale, ya."
8. Cis (un bicho que encaje con él, Normal o de curar, el más duro que haya): "Doce horas de turno y aún te gano. ¿Un truquet después?"
9. Alex (Allipebre, su as de campeón): "Esto no estaba en el planning. Bueno, sí: lo estaba."
10. **Javi**, que llega a las 23:30 sin avisar (Tirantàs, el más fuerte): "Hola. ¿Qué me he perdido? Ah, ¿que me toca?"
Las frases salen de su ficha de voz del modo noche (src/data/voces.json en main) o de estas; en el tono de siempre.

**Al ganar.** Los 10 brindan (escena `final_noche` de los minis de la noche si está en la rama; si no, la cremà con otro texto). Alex: "Pues ya está. Ahora sí que eres del grupo." Te dan la **Sudadera Rinoseronte** (objeto clave: la sudadera verde del grupo, "Rinoseronte", con S): si se puede, cambia el color de la ropa del prota en el mapa a verde oscuro. Se apunta en la Sala de la fama como "Del grupo".

**Revancha.** Se puede repetir una vez al día, como las revanchas de los líderes.
