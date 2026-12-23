# Prompt urgente para el chat de la Noche (antes de rajarse)
```
Tarea URGENTE en la rama main (git pull --rebase antes). Va ANTES que docs/prompt-rajarse.md: esta noche lo juega todo el grupo y hay bloqueos que obligan a recargar la página y partidas que se pierden. Si estás a mitad de otra cosa, acaba el commit en curso y ponte con esto. Commits pequeños en español y despliega en la raíz al acabar cada punto. No toques modo-historia.

Contexto: dos testers han jugado a fondo y han dejado sus informes en docs/revisiones/ (muse-amigo-23-12.md y muse-alex-provisional-23-12.pdf). Las decisiones de Alex están en docs/revisiones/decisiones.md. Aquí va solo lo urgente; el resto llegará en otro prompt.

Para cada punto: reprodúcelo primero con una prueba automática en el iPhone 13 simulado (que falle), arréglalo y comprueba que la prueba pasa.

1. GUARDADO TRAS GANAR UN COMBATE: al recargar después de ganar un combate, la noche vuelve a un punto anterior (se pierden el combate, la plata y el reloj). Pasa a menudo, pero no siempre. Ejemplo: Alvarito baja a Alex (grupo 3/10, 22:25, plata 10), recargas y vuelve a 21:55, grupo 2/10, plata 0. Hay que guardar después de cada combate ganado o perdido, cada compra, cada minijuego y cada cambio de zona.
2. B SALE DE TODOS LOS MINIJUEGOS: en la media maratón, Pasapalabra (también con el foco en la caja de texto) y el Gran Premi, B o Esc no hacen nada y solo se sale recargando. Igual en el futbolín y el truc jugados dentro de la noche (en el truc, B abre el historial: añade "Salir" a ese menú). Todos los minijuegos, sueltos y dentro de la noche, tienen que tener pausa con Seguir / Salir (con confirmación). Salir en la noche cuenta como perder ese reto.
3. FUTBOLÍN, BOLA MUERTA: la bola se queda parada en una esquina y no vuelve a sacarse. Si va a menos de cierta velocidad durante 2 s, saque desde el centro.
4. CANCELAR AL HABLAR CON BORJA Y ERIKA: hablar con Borja te mete directo en el futbolín y con Erika en el truc, sin poder decir que no. Añade "Ahora no", y que B cancele también en la elección de pareja.
5. APUESTA DE LAS RONDAS ATASCADA: en las Rondas finales, tocar el número 1 confirmó el 2 que estaba marcado; en la mano siguiente nada confirmaba la apuesta (ni A, ni tocar el número, ni Enter, ni Espacio) y la partida se queda en "¿Cuántas bazas ganas?". Es el final de la noche, así que es lo más grave.
6. COMBATE ATASCADO AL CAMBIAR DE AMIGO: cuando tu personaje se queda a 0 y entra otro, la escena puede colgarse en "se ha ido a casa" con la foto y el nombre mezclados, y A/B no avanzan. EQUIPO dice "¡Ya está en pista!" sin enseñar la lista (si no has bajado a nadie, tiene que decir "Aún no has bajado a nadie") y tocar EQUIPO en la pantalla abre los ataques.
7. PAELLAS ATASCADAS EN SANDRA: repite lo de la cobaya y no da el garrofó ni lanza el reto; el contador se queda en 0/6 sin decir qué falta.
8. MACHACAR A: ignora la A durante 0,4 s al cambiar de pantalla o de menú. El resumen final (PLATA/LLORO) solo se cierra con A cuando ya se ve entero. En el menú de combate, el cursor no se queda en RESPIRAR: vuelve al primer ataque.
9. RELOJ (decisión de Alex, opción A): andar ya no gasta tiempo. La hora solo avanza al hablar o reclutar, en los combates, en los minijuegos, con el bonobús y con "Esperar 15 min". Repasa la sim de la noche: con un jugador normal tiene que ser posible bajar a los 9 antes de las 02:00, pero ajustado. Pásame los números.
10. FILA DE SEGUIDORES (decisión de Alex): los que te siguen se pueden atravesar. Nunca bloquean al jugador ni le roban el A; se siguen viendo detrás igual.
11. La mesa de la terraza de Juan (y la de Teu Lloc) le roba el A a Juan: si tienes un personaje delante, siempre gana el personaje. Lo mismo con la camarera junto a Erika, el i20 junto a Gregor y Fu junto a Villa. Comprueba también que la puerta del chalet de Juan se abre, o quítale el aspecto de puerta.

Al acabar, dame un resumen muy breve punto por punto para pasárselo a los amigos esta noche.
```
