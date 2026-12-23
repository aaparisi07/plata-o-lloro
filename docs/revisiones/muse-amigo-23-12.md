# Plata o Lloro — revisión actualizada

Juego: https://aaparisi07.github.io/plata-o-lloro/

Probado en ventana estrecha tipo móvil, también contra la guía oficial en PDF. El equipo corrigió la mayoría de fallos de la primera revisión y los arreglos están verificados jugando: textos enteros, pantalla «Cómo se juega» completa y legible, chat que explica lo básico, flecha al amigo que falta, A sin nadie delante responde, patio de Juan señalizado, carteles de las 22:00 claros, salir del Truc y de Las Rondas a mitad, futbolín a todo el ancho, garrafas señaladas, Pasapalabra a 150 segundos aceptando respuestas cortas, noche guardada que se continúa conservando hora, grupo y plata, carga con porcentaje, espera de 15 minutos desde el móvil repetible y con avisos de quién sale a las 22:00 y a las 23:30, y sprites de Irene, Juan, Félix y Gregor sólidos. El QUATRE VAL se lee entero y el resumen de mano del Truc no tapa el marcador. En el i20 se puede girar y retroceder a la vez manteniendo en diagonal. Si llegas a las 02:00 sin bajar a nadie, el final «Te vas a casa solo» funciona.

Correcciones a la primera revisión: la tienda es la de la guía (Bonobús, tabaco, vaper, mechero, Monster de sardina, pipas, chicles, rasca y gana, quiniela, Pack del Tinder y sobre de cromos); los productos alternativos que salieron en una pasada no existen. El i20 del jugador es del mismo tamaño que los aparcados.

## Lo que sigue fallando

1. **La apuesta de Las Rondas está rota.** En las Rondas finales, tocar directamente el número 1 confirmó el 2 que ya estaba marcado. En la mano siguiente la cruceta sí movía la marca, pero nada confirmaba la apuesta: ni A, ni mantener A, ni tocar el número, ni Enter, ni Espacio. La partida queda atascada en «¿Cuántas bazas ganas?» y solo se sale recargando. Es el final de la noche, así que es el fallo importante.
2. El Truc sigue lento: casi cada frase o jugada de la IA exige pulsar A, y pulsar A de más confirma opciones sin leerlas. No hay un «te toca» claro, solo la carta resaltada. «SEÑA» se muestra «SENA» y cuesta volver de SEÑA a las cartas.
3. El futbolín se siente duro en el primer intento: la IA marca rápido, con huecos grandes y tiros veloces. En móvil el campo es una franja baja, no grande en vertical.
4. La caja inicial de Pasapalabra tapa parcialmente las letras inferiores del rosco.
5. Bocadillos laterales del Truc cortados por los bordes de la pantalla.
6. Mensajes y avisos del chat truncados con «…», y el primer mensaje del chat se ve cortado arriba.
7. Subtítulo de Minijuegos cortado en el menú principal: «Gran Premi…» / «Truc, futbolín, Gran Premi…».
8. Al confirmar personaje en Pasapalabra y Bus fallero, la mitad superior queda negra/vacía sin personaje visible. Menús de Truc, Futbolín y Las Rondas sobre fondo superior vacío o casi negro.
9. Ayuda inferior del i20 con el primer símbolo pegado al borde izquierdo.
10. Puedes quedarte atascado entre contenedores y un coche en la acera del Mini Rioja; los contenedores bloquean la acera.
11. Cambios de zona involuntarios caminando por acera o carretera.
12. El reloj de La Noche avanza muy rápido caminando (de 21:35 a 00:00 en una sesión corta de exploración). La guía dice que avanza con los amigos y los minijuegos; ahora se puede esperar 15 minutos desde el móvil, pero caminar sigue gastando la noche.
13. Al esperar cruzando las 22:00 o las 23:30 no hay aviso emergente de que han salido Félix, Gregor, Cis o Javi; solo cambia el texto de HORA.
14. En combate, elegir piques ineficaces alarga mucho la pelea y la Paciencia cae a rojo pese a RESPIRAR; falta una salida o rendición clara.

## Novedad: Gran Premi (karts)

Está en MINIJUEGOS. La pantalla de calentamiento explica los controles: cruceta gira, mantén A acelera, B objetos, 3 vueltas y cajas sorpresa. Mantener A acelera y el kart se mueve. Problemas: no hay marcador claro sobre tu kart y es fácil salirse a la arena sin saber cuál eres; B es objetos, no pausa, y no se ve salida ni pausa clara, hubo que recargar para salir. La selección de conductor no explica diferencias entre personajes. Terminar la carrera y si guarda récord quedan sin verificar.

## Última verificación (23 de diciembre de 2026)

- Grupo siguiéndote: la fila sigue bien por aceras y calle, pero estorba. Cis se interpuso entre el jugador y Villa y A no inició la conversación hasta rodearlo; la fila se apila en esquinas, contra contenedores y coches, y en la terraza de Juan estrecha mucho la salida.
- Patio de Juan: el camino central se cruza completo con el grupo en fila y se sale por el mismo sitio. La puerta del chalet no se abre ni caminando ni con A. Junto a Juan en la terraza, A abre repetidamente el diálogo de la mesa («Una mesa de terraza…»); la mesa parece robar la interacción con Juan.
- Mochila guardada: correcto. Comprar tabaco, recargar y continuar conserva objeto, hora, plata y grupo. Solo reapareces fuera del estanco en vez de dentro.
- Paellas: atasco en Sandra. Repite el diálogo de la cobaya y no da el garrofó ni lanza reto visible; el contador sigue 0/6 y no hay indicación de qué falta. Cocinar sigue sin verificar.
- Karts: la clasificación a 1 vuelta se puede atascar más de 5 minutos sin completar la vuelta, saliéndote en la horquilla y con el comisario devolviéndote a pista. Sin pausa ni salida visibles, B no hace nada y tu kart no lleva nombre ni marcador; solo se intuye por el punto amarillo del minimapa. Terminar carrera y récord sin verificar.
- Combate: al caer tu personaje a 0 y cambiar a otro amigo, la escena puede atascarse en «se ha ido a casa» con foto y nombre mezclados y A/B sin avanzar; hubo que recargar. EQUIPO a veces responde «¡Ya está en pista!» sin mostrar la lista, y tocar EQUIPO en pantalla abrió la lista de ataques. El cursor recuerda RESPIRAR, así que pulsar A a ciegas repite RESPIRAR.
- En Paellas el móvil mostró datos de La Noche mezclados con el HUD de ingredientes.
- El reloj avanza tan rápido que bajar a los 9 en una noche parece muy difícil: dos combates y desplazamientos consumieron de 00:20 a más de las 02:00. La votación de bar y las Rondas finales sí saltan a las 02:00 con grupo parcial.

## Sin verificar

Completar el grupo 10/10 y final PLATA/LLORO, cocina de la paella (fuego, orden, socarrat), sonido e icono de altavoz, terminar una carrera de karts y su récord, y hablar o combatir con Juan en su terraza.
