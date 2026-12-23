# Prompt para el chat de la Noche: truc (envit antes del truc) y Gran Premi 2 (23/12)

```
Tarea en la rama main (git pull antes), para cuando acabes la revisión del amigo. Commits pequeños en español y despliega en la raíz al acabar cada parte. No toques modo-historia.

=== PARTE A: bug del truc ===
1. ENVIT ANTES DEL TRUC: si te trucan en la primera baza antes de que se haya envidado, tienes que poder envidar primero (ENVIDO, TORNO, FALTA) antes de contestar al truc; cuando se resuelve el envit, contestas al truc (QUIERO / NO QUIERO / subir). Si quieres el truc sin envidar, ya no hay envit en esa mano (docs/minijuegos.md §1.4). Vale para el jugador y para la IA, y respetando las manías: si Alex o Alvarito ligan y les trucan, están obligados a envidar antes de contestar al truc. Añade una prueba automática.

=== PARTE B: Gran Premi de Marxalenes, segunda versión (docs/karts.md) ===
2. IA EN LAS CURVAS: los rivales frenan demasiado y giran mal. Que tracen las curvas por la línea ideal sin frenar de más, con algo de error para que no sean perfectos.
3. VELOCIDAD: sube un poco la velocidad estándar de todos los coches (sigue siendo un juego tranquilo, no de Fórmula 1).
4. ALVARITO Y GREGOR igual de rápidos (misma velocidad punta).
5. CARRERA A 2 VUELTAS en vez de 3.
6. SALTAR LA CLASIFICACIÓN: igual que el calentamiento, que se pueda saltar; si la saltas, sales el 6º.
7. EVENTOS ALEATORIOS (anunciados con un globo o un aviso arriba, y los números en carrera.json):
   a. FÉLIX: si va último al acabar la primera vuelta, suelta "Ñah, yo paso" y aparece de repente primero. Una vez por carrera; también si juegas con él.
   b. VILLA, CIS Y JUAN se pican entre ellos: si chocan dos de ellos, se juegan un piedra, papel o tijera (la IA elige al azar, 33 % cada una). Si tú eres uno de los dos, la carrera se para y lo juegas tú; si no, solo se anuncia ("¡Cis y Villa se lo juegan a piedra, papel o tijera!"). El que gana pega un acelerón corto y deja atrás al otro. Como mucho un pique cada 20 s.
   c. RA: una vez por vuelta le pega un balonazo al coche que tenga más cerca: ese coche patina un poco y pierde algo de control un momento. Si juegas con Ra, el balonazo lo tiras tú con un botón (una vez por vuelta).
   d. ALVARITO Y GREGOR: 70 % de probabilidad de tener que entrar en boxes en la primera vuelta a cambiar el embrague (parada obligatoria en el pit lane). Si juegas con ellos, te avisa y tienes que entrar tú. La grúa de Mapfre solo les puede salir si no han pasado por boxes, para que no les toquen las dos cosas en la misma carrera.
   e. ALEX: una vez por carrera le llaman del curro ("Perdona, que es Croacia") y se para 2 s.
   f. JUAN: una vez por carrera, en una curva, "¿Era por aquí?", y se abre de más.
8. PAUSA Y SALIR: B abre la pausa (Seguir / Reiniciar / Salir, con confirmación) en el calentamiento, la clasificación y la carrera. Si ya lo hiciste en el prompt urgente, comprueba que funciona aquí.
9. TU COCHE SE VE: una flecha o tu nombre encima de tu coche, y tu punto en el minimapa más grande y de otro color.
10. ATASCOS: si llevas más de 6 s fuera de pista o sin avanzar por el circuito, el comisario te deja en la pista, un poco más adelante del sitio donde te saliste. Así la clasificación nunca se queda atascada minutos.
11. NIVELES DE DIFICULTAD: antes de la carrera, eliges FÁCIL / NORMAL / DIFÍCIL (con ia.nivel en carrera.json). Fácil: rivales más lentos, que fallan más en las curvas, y eventos aleatorios que te ayudan algo más. Difícil: rivales a tope, que casi no fallan. Se guarda la última elección.
12. EQUILIBRIO: repite la sim (torpe / normal / bueno) con todo lo nuevo. Objetivos con el jugador normal: podio en FÁCIL el 75 % de las veces, en NORMAL el 50 % y en DIFÍCIL el 25 %. Pásame los números y cuánto dura ahora una carrera.

Pruébalo en el iPhone 13 simulado, actualiza docs/karts.md y docs/minijuegos.md y pásame capturas en el móvil del piedra, papel o tijera, el balonazo de Ra, la parada en boxes y el "Ñah, yo paso" de Félix.
```
