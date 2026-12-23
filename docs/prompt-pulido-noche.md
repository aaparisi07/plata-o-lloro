# Prompt de pulido de la noche (después de rajarse)
```
Tarea larga en la rama main (git pull --rebase antes), cuando acabes rajarse. Commits pequeños en español y despliega en la raíz al acabar cada bloque. No toques modo-historia.

Es todo lo que queda de los dos informes de los testers: docs/revisiones/muse-amigo-23-12.md y docs/revisiones/muse-alex-final-23-12.md (los números entre paréntesis son de este último). Las decisiones de Alex están en docs/revisiones/decisiones.md. Lo urgente ya está hecho (prompt-p0-noche.md y prompt-p0-bis-noche.md): no lo repitas, pero si ves que algo de eso sigue fallando, arréglalo también. Cada arreglo con su prueba automática en el iPhone 13 simulado cuando se pueda.

=== BLOQUE 1: QUE SE LEA TODO EN EL MÓVIL ===
1. TEXTOS CORTADOS EN VERTICAL (1.4): en escritorio caben, en el móvil no. Toasts, diálogos, frases de combate, descripciones del estanco (la quiniela nunca se lee entera), el «Te queda 1 respiracion» (sin tilde), el chat, los pies de controles del i20 y la maratón, el subtítulo de Minijuegos del menú y los bocadillos laterales del truc. Ajuste de línea con salto en todos los cuadros y, si no cabe, otra página con ▼. Amplía npm run revisar:textos para que pase todas las frases de los JSON por cada cuadro al ancho del iPhone 13 y a 360 px, y que falle si alguna se corta.
2. CHAT (1.5): se abre en el primer mensaje no leído (o al final) y no en las 21:00. Mantener ▲/▼ desplaza rápido, y hay un botón para ir al final. El primer mensaje no se ve cortado arriba.
3. Otros cortes: la caja inicial de Pasapalabra tapa las letras de abajo del rosco; la ayuda del i20 está pegada al borde izquierdo; al elegir personaje en Pasapalabra y el Bus, la mitad de arriba se queda negra (pon el personaje o un fondo), igual que en los menús del truc, el futbolín y Las Rondas.
4. La Ñ de la fuente: «SEÑA» sale «SENA». Y «Nah, yo paso» → «Ñah, yo paso» en todas partes (2.5).

=== BLOQUE 2: SABER A QUIÉN HABLAS Y DÓNDE ESTÁ CADA UNO ===
5. INDICADOR DE LA A (1.6): encima de quien va a responder a la A, una etiqueta pequeña «A: ERIKA». Con eso y la prioridad a personas que ya pusiste, se acaba lo de la camarera, el i20, Fu y la mesa del Teu Lloc.
6. JOSEJA (1.7): cada vez que desaparece, el chat dice dónde ha ido («Joseja: Me he ido a Torrefiel a por pañales, ahora vuelvo al Cedro») y la flecha del borde lo señala de nuevo. Comprueba con una prueba que se puede llegar a la cuarta vez y que entonces se queda.
7. JAVI (1.13): no puede salir en el truc de Erika antes de las 23:30 (ni antes de que hayas bajado a 5). Cámbialo por otro que no esté en tu grupo.
8. CIS A LAS 22:00 (2.3): el chat la manda al Teu Lloc y está en la falla. Que el chat diga la falla.
9. FÉLIX (2.4): que esté en el Bar Santi desde las 22:00 como dicen la guía y el cartel (o, si sale más tarde a propósito, que lo diga la pestaña HORA).
10. EL BAR FINAL (1.11): la puerta del Teu Lloc, con un hueco claro entre las sombrillas, felpudo y flecha.
11. CHALET DE JUAN (1.9): el borde sur de la piscina y la hierba de la derecha bloquean sin que se vea; o se ve el muro (seto, valla) o se puede pasar. Juan no se puede pisar (1.18).
12. PUERTAS FALSAS: en los bares sin interior (Bar Santi, Chino Carpa, Rioja, Tkedas, casal), que la puerta no parezca que se abre, o que al pulsar A diga algo («Está a tope, mejor en la terraza»). Los marcadores «...» que no dicen nada (cartel del chalet, Club de la Birra) tienen que decir algo (1.14). Borja dice que «vende cositas»: quita esa frase o haz que venda algo (3).

=== BLOQUE 3: COMBATE ===
13. FICHA DEL PERSONAJE: al elegirlo, además del especial, una línea que explique los piques a medida («Sus ataques cambian según a quién pique») y su manía de combate. Decisión de Alex: los ataques son piques a medida y se quedan así.
14. EL ESPECIAL SE VE: cuando un personaje usa su especial en combate, que salga con su nombre («¡ALEX usa LEVANTE>VALENCIA!»). Y el de Alex es siempre el mismo (2.2).
15. Números en las barras de PEREZA y PACIENCIA (3). El mensaje de combate no repite la «A» de avanzar al final (1.17). Los dos iconos que salen tras usar chicles llevan una leyenda corta (1.19).
16. COMBATES MÁS ÁGILES (4): en el menú de opciones, «Texto rápido» (los mensajes de combate pasan solos a los 0,8 s si no pulsas). Por defecto activado.
17. EQUILIBRIO DE COMBATE (4): Cis hace −57 de un golpe con «Seña con todo el descaro»: que ningún ataque rival quite más del 35 % de tu Paciencia máxima. El primer combate (cualquiera contra Alvarito) tiene que ser el más fácil: con un jugador normal que no conoce las eficacias, ganarlo el 80 % de las veces. Pasa la sim de todos los combates y pásame la tabla. La Paciencia no se recupera entre combates (es así a propósito), pero al bajar a alguien recuperas un 15 %.
18. OBJETOS: el mechero no hace nada (1.19): haz que funcione como dice el estanco (alguien cercano te pide fuego y te da plata, una pista de Joseja o un consejo). La quiniela sale en la mochila como «pendiente» y paga al final de la noche, con un mensaje en el chat (2.9).

=== BLOQUE 4: DETALLES ===
19. GRUPO: el HUD cuenta contigo («GRUPO 1/10») pero el final dice «0 de 9 bajados». Usa lo mismo en todas partes: «BAJADOS 0/9».
20. «Esperar 15 min» a partir de las 01:30: pide confirmación si aún te falta gente («Te quedan 3 por bajar. ¿Seguro?»).
21. Cerrar un sobre de cromos vuelve a MOCHILA y no cierra el móvil (1.15). Un récord de 0 aciertos no cuenta como récord (1.16). En el móvil, A sobre ti mismo en EQUIPO abre tu ficha o no enseña «A abrir» (1.12).
22. Claudia dice «Aquí en la barra mando yo» en la arena de la falla: cámbialo por algo que pegue ahí (1.19).
23. RETRATOS DE COMBATE (1.19): en Juan, Cis, Joseja, Gregor y Javi sale un señor mayor detrás, y en Alex, Sandra y Sonia una fallera encima de la cabeza. Son restos del recorte de las fotos: límpialos (recorta o tapa ese trozo) sin tocar la cara.
24. LAS RONDAS CON 1 AMIGO: si al final solo has bajado a uno, sois 2; que se juegue igual (o añade al camarero como tercero) y que no se rompa.
25. APARCAR EL i20 (1.24): en el nivel 2 un coche azul invade el hueco por la derecha (muévelo); en el nivel 3 el reloj se paró en una espera de 25 s sin tocar nada (compruébalo).
26. FUTBOLÍN: la IA, algo más blanda las primeras 2 partidas de cada noche (el tester y el amigo lo vieron muy duro).
27. TRUC MÁS RÁPIDO: las jugadas de la IA pasan solas en 1 s, con un «TE TOCA» grande cuando juegas tú. Que se vea la pantalla de «cama ganada» antes de empezar la siguiente (2.7).

Al acabar: actualiza docs/minijuegos.md y docs/GDD.md, y dame un resumen muy breve punto por punto, con la tabla de equilibrio de combates y capturas en el móvil del indicador «A: …», el chat abierto en los no leídos, un texto largo de combate partido en dos y la ficha de personaje.
```
