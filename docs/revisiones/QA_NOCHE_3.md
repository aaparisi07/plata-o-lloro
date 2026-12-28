# QA_NOCHE_3 — PLATA O LLORO (modo noche y minijuegos)

Juego probado: https://aaparisi07.github.io/plata-o-lloro/ (modo noche y minijuegos, no `/historia/`). Sesión del 25-12-2026, unas 2 h 45 min de juego en tres pasadas, dentro del máximo de 3 horas.

**Limitación de formato, importante:** la primera parte se jugó en vertical real de 540×1171 (no 400×850 exactos; proporción parecida, más alto), con cruceta y A/B en pantalla pulsados con el ratón como dedo. A mitad de la sesión el navegador cambió a ventana apaisada de escritorio 1920×959 sin controles táctiles y ahí se cerró lo que faltaba de la noche, los rajarse repetidos y la última pasada de minijuegos, con teclado; solo hubo unos minutos más en vertical 500×845 con cruceta. Estimación global: la primera parte fue táctil de verdad, el resto mayoritariamente teclado. Por tanto, las comprobaciones de lógica/reloj/diálogos de la segunda mitad **no** validan el formato móvil real, y el táctil vertical sostenido en minijuegos sigue sin validar del todo. No se miró código. Los diálogos coloquiales no se cuentan como fallo.

## 0. Resumen: los 10 problemas más graves

1. **Rajarse puede deshacer un bajado sin explicarlo en pantalla final legible.** Bajé a Alvarito en combate (1/9, 21:27, +10, de 20 a 30), me siguió, saltó «¡ALVARITO SE QUIERE RAJAR!» / «El Monster», machaqué A y al volver estaba 0/9, sin seguidor y con el mismo reloj 21:27 y el mismo dinero 30. Si es diseño, no se entiende; si es bug, borra progreso y deja el dinero.
2. **La pesca de Gregor sigue injusta.** Reglas claras en texto (30 s, dorado vale 3, bota/lata restan), pero tocar peces/pulpo no pescó nada en la primera pasada («Gregor 11 · Tú 0») y moviendo el anzuelo con flechas y pulsando A en la repetición solo pesqué 1 («Tú 1 · Gregor 11»). Gregor suma de forma automática y rápida (6 a mitad de partida) mientras el jugador depende de acertar el momento exacto con latencia; no se entiende bien cuándo el pez está «marcado».
3. **Paellas dice quién tiene cada ingrediente, pero no se llega a cocinar.** «Falta: conejo · Lo tiene: FRAN», luego «Falta: dos cañas · Lo tiene: FU»; aun así acabé encajado tras el Mini Rioja/contenedor con NPC apilados, y en la última pasada seguí la flecha de Fran en un bucle Los Bares↔La Falla de unos 7 minutos sin pasar de 1/6, con el marcador cortado («FRA»/«FRI») bajo el cartel de zona y el jugador medio fuera de pantalla.
4. **Prompts que tapan al objetivo, patrón repetido.** «A: BANCO» prioriza sobre «GARRAFAS» en el Bus fallero (A junto a las garrafas no las cogió en el intento visto); «A: CAMARERA» prioriza sobre Alvarito pegado al Chino; «A: PISCINA» sobre Joseja. Acercarse a un amigo junto a un interactuable secundario es frustrante.
5. **Combate muy injusto por varianza y vida arrastrada.** Gregor entró contra Villa con 65/100 tras Alvarito, Villa hizo golpes de 35, 19 y 11, yo fallé ataques y «Respirar» (+25) se agotó sin mostrar usos restantes; perdí con Villa aún a 25/97. La derrota costó pasar de 21:34 a 21:46. Las flechas verde/roja de eficacia siguen sin explicarse en pantalla y cambiar de personaje cuesta el turno y el que entra recibe el golpe.
6. **Cámara y posición del protagonista.** Juan queda fuera de pantalla al oeste en el camino sur de Los Bares y la posición persiste tras recargar; también queda tapado por el HUD superior, árboles, carteles y la casa del chalet, sin indicador de dónde está. Con seguidores apilados (Juan+Villa+Joseja con bebé) a veces no se sabe quién es quién.
7. **Pantallas finales que se saltan machacando A/Enter.** En El Monster no vi explicación de derrota; en El bebé de Joseja el resultado se saltó al seguir pulsando y volví al menú sin saber el marcador. En la repetición del bebé sí leí el «HAS PERDIDO», pero ya llevaba dos X cuando pude reaccionar.
8. **Varios minijuegos en vertical quedan como una franja apaisada diminuta** en mitad de la pantalla (Futbolín, Gran Premi, Aparcar i20, Media maratón), con mucho vacío y texto pequeño; en Gran Premi/i20 girar y acelerar a la vez con un solo ratón es prácticamente imposible.
9. **Tiempos de respuesta cortos en rajarse.** Rimas 6 s por rima y La historia 7 s; con latencia de captura perdí turnos aunque sabía la respuesta. La historia de Juan dice «3 aciertos para ganar» pero la partida terminó con 2 preguntas y 1 acierto («1 de 2», «Me he perdido, me voy pa' casa.»), y la distinción entre «no lo ha dicho» y «lo ha dicho de pasada» sigue siendo tramposa.
10. **Solapes y cortes en vertical y navegación entre zonas.** HUD «BAJADOS 2/9» con iconos encima en partida guardada, «B: PAUSA» cortado a la derecha en combate, cuarto jugador/nombres cortados en Las Rondas, «A: FU» cortado en Paellas, «JOE» cortado por el aviso de zona, «PROHIBIDO PISAR» tapado por el HUD y acentos rotos tipo «FUTBOLíN», «DIFiCIL», «i20». Coches, contenedores, bancos, árboles y el poste del cartel «CHALET DE JUAN» bloquean pasos que parecen abiertos y la flecha de objetivo cambia de sentido al cruzar zonas.

## 1. Qué de lo arreglado tras QA_NOCHE_2 funciona y qué no

- **Hablar con gente de fuera del grupo ya no gasta tiempo: FUNCIONA.** Erika 21:27 antes/durante/después de «Ahora no»; Santi (Bar Santi) 21:27→21:27; cartel de Félix 21:27 antes/después; camarera 21:00→21:00; Fu 21:00→21:00; Sonia 21:46→21:46. En cambio hablar con del grupo sí gasta: Alvarito 21:00→21:07 al iniciar; Villa 21:27→21:34 y 21:00→21:07 con Juan; derrota contra Alvarito dejó el reloj en 21:46. Excepción no avisada: **el gato del barrio cura pero cuesta 2 minutos** (21:46→21:48).
- **Lobo solo desde las 23:00: FUNCIONA en lo visto.** Buscado antes de las 23:00 en El Cedro/Club Birra sin verlo, y en la noche de Gregor (21:00–21:46) tampoco en Los Bares/Mini Rioja/Chino Carpa/Bar Santi. En la noche de Juan, tras esperar a las 23:08, el evento saltó en La Falla al caminar: bocadillo «¡No corras, que te veo!» y, llevando tabaco, «Le das un piti. El lobo te deja en paz 45 minutos.» con marcador «EL LOBO». El castigo sin tabaco no se verificó en esta sesión.
- **Seguidores no disparan el césped de Juan: PARCIALMENTE verificado.** Entré al Chalet de Juan por el camino de ladrillo con Villa siguiéndome y no saltó evento de césped; también caminé por césped con seguidores sin diálogo de césped. Ojo: el protagonista era el propio Juan, así que puede que el evento no aplique; no es una verificación limpia con otro protagonista.
- **Reloj del estanco no retrocede: ARREGLADO y verificado de principio a fin.** Entré a las 21:46 en La Falla («A: ESTANQUERO»), dentro el reloj marcaba 21:46, compré «Paquete de tabaco» por 10 (dinero 30→20), al salir seguía 21:46 y tras recargar el menú decía «Sigue: JUAN, 21:46, 1 bajados». Precios vistos: Bonobús 15, tabaco 10, Vaper 12, Mechero 5, Monster sardina 8, Pipas 6, Chicles 7, Rasca 5, Quiniela 10, Pack Tinder 15, cromos 5.
- **«Ahora no» de Erika cancela de verdad: FUNCIONA.** Opciones «Al truc» / «Ahora no»; elegí «Ahora no», respondió «Vale, vale. Pero luego no digas que no te he avisado.» y seguí en la calle a las 21:27, sin entrar al truc y sin gastar tiempo. En la noche de Juan no la volví a encontrar antes de adelantar el reloj, así que no hay segunda evidencia.
- **Frases nuevas de gente/seguidores, gato, carteles: VISTAS VARIAS.** Seguidor Alvarito al bajarlo: «¡Alvarito bajado! +10»; caminando: «Voy a por un Monster y ahora vengo... o no.» Cartel «FÉLIX / VUELVO A LAS 22:00» y al leerlo «La silla está fría. Félix no está. Todavía.»; con Juan protagonista coexistían «FÉLIX / VUELVO A LAS 22:00», «GREGOR / VUELVO A LAS 22:00» y luego «CIS / VUELVO A LAS 22:00», «PROHIBIDO PISAR» en el chalet, «TABACOS» con «HUMONNOS» (parece errata), «T'KEDAS», «CHALET DE JUAN», «JOSEJA» con flecha y avisos de zona «LOS BARES / LA FALLA». Camarera: «¡Juan! El de siempre, ¿no? Te lo pongo y ni te pregunto.» / «¿Has visto a Gregor? Hoy viene con la caña, seguro.» / «Si ves a Félix, dile que la silla sigue fría.» Fu: «¿Dos cañas? Ahora mismo, que hoy la noche promete.» / «Si ves a Alvarito, dile que el Monster no es cena.» Villa seguidor: «Vale, vale, me bajo. Pero si hay paella, yo repito.» / «¿Seguimos? Que la noche es joven y yo ya estoy dentro.» / al huir Joseja: «Joseja ha hecho puf otra vez. Ni el bus fallero desaparece tan rápido.» y «Se nos ha ido otra vez, papi. Es humo con carrito». Chat: «Ra: Estoy en el Tkedas. Venid ya macarras», «Alex: Estoy pensando, panda de vagos» (primera línea parcialmente tapada), «Joseja: El estanco cierra a las 22:00, que luego lloráis», «Cis: Salgo del hospi. 12 horas hoy. De aquí a la falla, sin pasar por casa», Alex «Tres fugas. A la cuarta se queda» sobre Joseja y avisos de llegada de Cis, Gregor en el i20, Félix en el Bar Santi y Javi a las 23:30.
- **Gato del barrio: HABLADO.** En La Falla, «A: EL GATO» a las 21:46; diálogo «El gato del barrio se te restriega» y cura al equipo, pero el reloj pasó 21:46→21:48 (+2 min). Villa comentó algo en la línea de que el gato cura más que un Monster (no se cita literal porque no se leyó completo con seguridad).
- **Paellas dice quién tiene cada ingrediente: SÍ, pero no se cocinó.** «Falta: conejo · Lo tiene: FRAN» y «Falta: dos cañas · Lo tiene: FU» se leen; la navegación hasta el personaje sigue sin ser fiable (atasco tras Mini Rioja y bucle Los Bares↔La Falla siguiendo la flecha, 1/6 en ambas pasadas).
- **Récords se guardan: SÍ, por navegador/perfil.** En el primer perfil se veían «Las Rondas: 1 ganada», «Media maratón: 2:18:48», «Pasapalabra: 5 aciertos»; en otro perfil, Las Rondas 1 ganada, Media maratón 1:58:17, Pasapalabra 1 acierto y el resto «Sin récord». El Bus fallero se completó con «NUEVO RÉCORD: 2», el menú pasó de «Sin récord» a «Bus fallero: 2 puntos» y tras recargar seguía «2 puntos». No se verificó un récord nuevo en los demás minijuegos porque no se completaron con marca nueva.
- **Pantallas finales no se saltan machacando A: NO del todo.** En El Monster y El bebé el resultado se saltó; la final del Bus sí se leyó sin machacar («HAS PERDIDO · Vasos repartidos 0 · Impactos en la guerra 5 · Pillado 3 · Amigos en la parada 0 · Todos a bordo 0 · Total 2 · NUEVO RÉCORD: 2»).

## 2. Bugs nuevos

- **[Alta] Noche/Alvarito:** ganar el combate y perder El Monster deja 0/9 y conserva los +10, con reloj 21:27 intacto. Esperado: o no contar el bajado hasta superar rajarse, o explicar «se ha rajado y ya no cuenta» y retirar/justificar el dinero. Real: 1/9→0/9, 30 se queda.
- **[Alta] Combate/Villa:** daño enemigo 35 en un golpe y fallos propios sin porcentaje visible; «Respirar» deja de curar con «Ya has respirado bastante. A pegar.» sin contador previo. Esperado: ver usos y precisión. Real: Gregor 65→30→36→25→4→KO, Villa aún a 25/97.
- **[Alta] La pesca de Gregor:** tocar directamente peces no pescó en la primera pasada; con anzuelo y A solo 1 frente a 11. Esperado: tocar pez lo pesca o mover el anzuelo de forma evidente con señal de «marcado». Real: el anzuelo se fue a un borde y el marcador rival subía solo.
- **[Alta] Paellas:** atasco tras Mini Rioja/contenedor con NPC apilados y marcador FU cortado; en la última pasada, bucle Los Bares↔La Falla siguiendo la flecha de Fran durante unos 7 minutos, jugador medio fuera de pantalla en la esquina inferior izquierda y marcador «FRA»/«FRI» bajo el cartel «LA FALLA». Esperado: poder rodear y ver la flecha. Real: 1/6 y sin cocinar.
- **[Alta] Cámara/posición:** protagonista fuera de pantalla al oeste en el camino sur de Los Bares, posición persistente tras recargar; tapado por HUD, árboles, carteles y casa del chalet sin indicador. Seguidores apilados indistinguibles.
- **[Alta] Prompts que tapan al objetivo:** «A: BANCO» sobre garrafas en Bus; «A: CAMARERA» sobre Alvarito junto al Chino; «A: PISCINA» sobre Joseja; «A: BANCO» tapando al jugador junto al banco de la entrada en Paellas.
- **[Media] Truc en vertical:** las cajas de señas tapan cartas/mesa y el marcador cantó «Falta querido: +12 piedras para ellos» pero el total quedó «NOSOTROS 0 · ELLOS 0 1», incomprensible.
- **[Media] Finales saltables** machacando A/Enter en El Monster y El bebé. Esperado: bloqueo breve o «pulsa para seguir» tras leer. Real: vuelta a calle/menú sin resultado claro.
- **[Media] La historia de Juan:** reglas «10 s para leer, 3 aciertos para ganar», pero la partida terminó con 2 preguntas: «¿Y cuándo fue?» → «Pues...» correcto; «¿Y dónde era eso?» → «Pues...» incorrecto, el juego esperaba el lugar (en el bus 6) aunque la pregunta suena a dato no dicho. Final «HAS PERDIDO», «1 de 2». En la primera pasada, tras acertar «¡Ya te lo he dicho!» en «¿Yo te he dicho lo del césped?», la siguiente «¿Te he dicho lo del paraguas?» caducó a «¡Se te ha ido el santo al cielo!»; final «Juan se ha ido: 1/2». El temporizador parece correr durante el feedback/latencia.
- **[Media] Rimas:** 6 s por rima; acerté «trenes», luego «gol» caducó («¡Se te ha ido la rima! Era sol») y «fiesta» también; final «Villa se ha ido: 1/3».
- **[Media] Navegación entre zonas y final:** la flecha de objetivo apunta al amigo más cercano y cambia al cruzar zonas; a las 02:00, con objetivo «IR: TEU LLOC» y votación ganada por Teu Lloc, no llegué a entrar físicamente al local tras varios minutos yendo y viniendo entre Los Bares/La Falla/Chalet. Entrada del chalet (hueco entre seto y piscina, junto al poste) poco legible.
- **[Media] El gato cuesta 2 min sin avisar;** si la regla es «secundarios no gastan tiempo», es una excepción no comunicada (aunque cura, puede ser intencional; conviene decirlo en el diálogo).
- **[Baja] Acentos/glifos y erratas:** «FUTBOLíN», «DIFiCIL», «Masclet» con la à cortada, «i20», «HUMONNOS» en el estanco, «¿Quiele Whisky?» en Santi (puede ser habla intencional, pero se lee como errata), «lo tiene» en minúscula y «B: Móvil» en minijuego suelto de Paellas.
- **[Baja] Combate:** elegí «Deja el Monster» y se vio «Gregor: Me voy a pescar» antes de bajar Alvarito de 67 a 51; puede ser variante, pero confunde. Repetir ataque penaliza con «Repetir el mismo pique ya no cuela. Cambia de ataque.», bien, pero las flechas de eficacia no se explican.
- **[Baja] Bus fallero:** llenar garrafas acepta machacar A además de mantener («AGUA DE VALENCIA · Garrafa 1 de 3 · Mantén A para llenar hasta la marca»); junto a las garrafas ya hechas, pulsar A repite «Las garrafas ya están hechas» en vez de recogerlas y el prompt «A: GARRAFA» se seguía mostrando lejos de ellas. En la guerra de cosas el sprite grande tapa el centro del pasillo.
- **[Baja] Diálogo mecanografiado:** primer Enter completa el texto y el siguiente avanza; pulsando rápido parece que la frase se repite.

## 3. Textos que se cortan o solapan en vertical, uno por uno

- Título/menú: bien en 540×1171; «LA NOCHE / MINIJUEGOS / LA AVENTURA» legibles.
- HUD noche: en partida guardada «BAJADOS 2/9» quedaba bajo iconos; «B: MÓVIL» se mete dentro de la caja de objetivo en Paellas.
- Calle: rótulos del mundo se cortan por borde de cámara («MINI RI…», «LA FA…», «VUELVO» tapado por farola); es cámara, pero en vertical se pierde más.
- Diálogos: la primera línea a veces queda tapada por el HUD superior (Alex/Ra) y el retrato grande de Santi se corta con la caja de diálogo.
- Combate: «B: PAUSA» cortado a la derecha; enorme vacío beige bajo los sprites; lista de ataques solo muestra 3 y obliga a desplazar.
- Truc: cajas «SEÑAS» tapan cartas; texto de Ra a la izquierda se sale («cierra los ojos: va ciego (pillada)» parcialmente oculto).
- Futbolín/Gran Premi/i20/Media: franja apaisada pequeña, marcadores diminutos, mucho negro vacío arriba/abajo.
- Las Rondas: nombres RA/ALEX/ALVARITO arriba y cuarto hueco/corazones cortados a la derecha; cartas de abajo se leen, pero la mesa queda baja.
- Paellas: «Falta: dos cañas · Lo tiene: FU» se lee, pero marcador «A: FU»/flecha se cortan en el borde; NPC apilados tapan prompts; marcador «FRA»/«FRI» bajo el cartel de zona.
- Bus fallero: «GARRAFAS» y «A: BANCO» compiten; el objetivo no manda.
- Pasapalabra: rosco legible en vertical, pero exige escribir; botones «RESPONDER»/«PASAPALABRA» sí son tocables.
- Rajarse en vertical: La pesca y Animales se leen bien; El Monster solo muestra barras «Tú/Alvarito» sin números.
- Marcadores en apaisado que también se cortan: «JOE» por el aviso «Sigue para ir a: LOS BARES»; «EL LOBO» bajo el cartel de zona; «PROHIBIDO PISAR» tapado por el HUD; dos carteles «VUELVO A LAS 22:00» a la vez (Gregor y Félix) pueden confundir aunque sea intencional.

## 4. Controles táctiles: qué va bien y qué no

- **Menús/noche:** cruceta y A/B grandes, responden; mantener dirección mueve de forma continua. Problema: con un solo ratón no hay multitáctil real. En el rato vertical 500×845 de la continuación la cruceta y A/B también se veían grandes y respondían al ratón.
- **Diálogos/combate:** A avanza, cruceta elige; pero machacar A salta finales y la lista de ataques recuerda selección y desplaza, fácil equivocarse.
- **Truc:** elegir carta/responder con cruceta+A funciona; las señas tapan.
- **Futbolín:** arriba/abajo mueve barras y A chuta; en vertical la mesa es pequeña y cuesta seguir la bola.
- **Las Rondas:** pujar/jugar carta con cruceta+A funciona.
- **Paellas/Bus:** moverse funciona, pero prompts vecinos y atascos arruinan el toque preciso.
- **Gran Premi:** mantener A acelera; girar a la vez con el mismo ratón no se puede de verdad. Alternar A/dirección pierde velocidad y el coche se va a la hierba.
- **Aparcar i20:** arriba avanza, izquierda/derecha sola no gira en parado; sin multitáctil, aparcar en línea es muy difícil.
- **Media maratón:** alternar izquierda/derecha funciona y es de lo mejor en vertical; llegué a KM 2.9.
- **Pasapalabra:** no es solo táctil; hay que escribir la respuesta (en móvil saldría teclado, aquí rellené el campo y toqué RESPONDER).
- **Rajarse:** Animales/Alex/Villa/Juan/Cis/Félix con cruceta+A se entienden; La pesca tocar peces no funcionó; El Monster machacar A sí sube la barra pero salta el final; El bebé icono pequeño y opciones en rejilla, con latencia se falla.
- En la segunda mitad y la última pasada no había controles en pantalla (1920×959), así que lo táctil de minijuegos queda como en la primera parte: sin validar sostenido.

## 5. UX y equilibrio con números

- **Reloj:** noche 21:00–02:00 («A las 02:00 se acaba la noche»). Grupo +7 min al hablar, combate de Alvarito hasta 21:27, derrota con Villa +12 min (21:34→21:46), derrota contra Alvarito con Juan también +12 aprox. (21:34→21:46) con respawn curado y dinero intacto. Secundarios/cartel/Erika «Ahora no»: 0 min en lo visto; gato +2 min curando. «Esperar 15 min» del móvil: +15 por pulsación, útil pero puede saltarse eventos de las 22:00/23:00 sin aviso claro.
- **Dinero:** empecé con 20, Alvarito +10 = 30 y se quedó tras rajarse; con Juan, 20 iniciales, tabaco −10 (30→20) y victoria contra Joseja hasta 30 finales. Precios del estanco en la sección 1.
- **Combates:** Alvarito 96 PV sin equipo y 141 PV cuando ya llevaba 1 bajado (escala con el equipo); Gregor 100; daños propios 29/16/29 y un fallo; enemigo 9–35. Villa 94 PV con Juan y 97 en la otra noche; propio 7, luego 41, 15, 9 y fallos; enemigo hasta 35. Joseja 131 PV con 1 bajado previo: huye con «*PUF*» tres veces y a la cuarta se queda y combate; en combate «desaparece» un turno («¡Joseja ha desaparecido!») y vuelve. Juan bajó a 19/100, Villa cayó KO, Respirar curó +25 (19→44) y gané; diálogo a las 21:48 y victoria con reloj 22:08, bajados 2/9. Respirar +25 con usos limitados no mostrados. Al unirse, Villa entró curado a 100/100.
- **Minijuegos:** Truc no terminé la partida; Futbolín 0–0 al salir; Rondas pujé 2 y jugué una carta; Paellas 1/6 en dos pasadas y sin cocinar; Bus fallero completado hasta final: inicio «3:00 · Vasos 0», 3 garrafas llenadas, bus alcanzado con 0:50 restantes, «Eres el 41. Estás empanado.», guerra de cosas pillado 3, parada Convento Jerusalén resuelta («Irene: Bien por esta vez»), parada Na Jordana sin recoger a nadie («EL BUS NO ESPERA A NADIE») y final «HAS PERDIDO · Vasos repartidos 0 · Impactos en la guerra 5 · Pillado 3 · Amigos en la parada 0 · Todos a bordo 0 · Total 2 · NUEVO RÉCORD: 2», récord verificado tras recargar. Gran Premi sin vuelta completa; i20 sin aparcar; Media KM 2.9 antes de salir; Pasapalabra acerté «bus» en la B tras pasar la A.
- **Rajarse:** Gregor pesca 11–0 y 11–1 derrotas; Ra Animales 1 acierto y 1 fallo en lo jugado (rinoceronte 55 km/h bien, hipopótamo 30 vs pingüino 36 nadando mal); Alex Excel/Tricount 4/4 victoria; Villa Rimas 1/3 derrota por tiempo; Juan Historia 1/2 derrota por tiempo y por criterio; Alvarito Monster derrota y pérdida del bajado; Joseja Bebé resultado saltado la primera vez y «HAS PERDIDO» leído en la repetición, con reglas ahora muy claras incluida la trampa «si pucheros sin pedir nada, quiere el osito», pero dos X ya marcadas cuando pude reaccionar; Félix Despiértale victoria con Masclet+Gallo+Trompeta; Cis Real o inventado 4/4 victoria.

## 6. Más propuestas de diálogos y de vida

Ordenadas por zona/personaje, cada una con dónde, quién y frase concreta. ★ en las 10 favoritas.

- ★ Los Bares / Santi: «Si pedís agua, os la pongo con hielo y con pena.»
- ★ Chino Carpa / Erika: «Al truc se viene peinado por dentro, aunque por fuera vengáis así.»
- Mini Rioja / Fu: «Dos cañas y una conversación que no se acabe nunca, ¿vale?»
- Bar Santi / camarero: «La terraza cierra cuando lo dice la silla, no yo.»
- ★ Calle / Alvarito seguidor: «Voy a por un Monster y vuelvo. Si tardo, es que me he sentado.»
- Calle / Villa seguidor: «Esto rima con hambre, pero no pienso decirlo en alto.»
- ★ Chalet de Juan / Juan: «El césped no se pisa. Se mira, se admira y se rodea como persona civilizada.»
- Chalet de Juan / Villa seguidor: «Piso el camino, ¿eh? El césped ni mirarlo, que Juan se pone como un basilisco.»
- Camino al chalet / gato del barrio: «Miau. (Traducción: llegáis tarde otra vez.)»
- Gato / camarera: «Al gato no le cobro. Es el único cliente que paga en ronroneos.»
- ★ La Falla / Cis: «Salgo del hospi y entro en la falla. Mi vida es un parte médico con petardos.»
- La Falla / Ra: «Si suena la mascletà y no estoy, empezad sin mí pero grabadlo mal.»
- El Cedro / Gregor: «Aquí el silencio pesca más que yo, y eso me duele.»
- ★ Parque / Joseja: «El bebé duerme. Si alguien respira fuerte, lo adopta.»
- Parque / Félix: «Cinco minutos más. Cinco minutos de ayer, no de hoy.»
- Estanco / dependiente: «Cierro a las diez. A las diez y un minuto ya es literatura.»
- Estanco / estanquero: «Tabaco, mechero y dignidad: el pack completo de la noche.»
- Estanco / Alex: «He hecho una hoja de cálculo del tabaco que no fumo.»
- Club Birra / camarera: «La birra de la casa se llama Paciencia. Tarda, pero llega.»
- Mini Rioja / Sara: «El conejo estaba aquí, luego allí, luego en la paella. Como todos.»
- ★ Paellas / Fran: «Yo traigo el conejo, vosotros traed las ganas de no discutir.»
- Bus fallero / conductor: «Garrafas sí, dramas no. El bus no es un confesionario.»
- Lobo / Joseja con bebé: «Con el carrito no corro. Si viene el lobo, negociamos con un piti y un sonajero.»
- Teu Lloc / Juan: «A las dos, o entramos o nos quedamos mirando la puerta como pasmarotes.»
- ★ Gran Premi / Gregor: «El i20 no corre, se desplaza con dignidad.»
- Media maratón / Alex: «Kilómetro tres y ya estoy negociando con mis rodillas.»
- Pasapalabra / Cis: «Con la B: bus. Con la vergüenza: nosotros llegando tarde.»
- ★ Truc / Erika: «Esa seña la ha visto hasta el contenedor.»
- Futbolín / Ra: «Ese gol era de rebote y de justicia poética.»
- Las Rondas / Alvarito: «Yo no pierdo bazas, las dejo ir para que vuelvan.»
- ★ Despertar a Félix / Villa: «Félix, que la noche no se va a bajar sola.»
- Real o inventado / Cis: «Si suena a medicamento y a excusa, probablemente es real.»

## 7. Cobertura

- **Formato:** primera parte en vertical 540×1171 con controles en pantalla pulsados con el ratón; no fue 400×850 exacto. Después, ventana apaisada 1920×959 sin controles táctiles para la noche completa, los rajarse repetidos y la última pasada, con solo unos minutos en vertical 500×845. Estimación: primera parte táctil, resto mayoritariamente teclado. Pasapalabra requirió escribir.
- **Noche:** protagonista nuevo Gregor en la primera parte, desde 21:00 hasta la derrota con Villa a las 21:46; bajé a Alvarito en combate y lo perdí en rajarse, hablé con Erika/Santi, leí el cartel y exploré Los Bares/Mini Rioja/Chino Carpa/Bar Santi. Noche completa con Juan, también protagonista no usado, hasta las 02:00 con votación final ganada por Teu Lloc; bajados Villa y Joseja (2/9), derrota contra Alvarito, secundarios Camarera/Fu/Sonia sin gasto, estanco dentro/fuera/recargar con compra de tabaco, gato hablado con cura y +2 min, césped con seguidor entrando por el camino (con Juan protagonista, verificación parcial), lobo a las 23:08 en La Falla neutralizado con tabaco, llegadas de Cis/Gregor/Félix anunciadas y menú de minijuegos y récords tras recargar. El resto de la noche se adelantó con «Esperar 15 min» tras el lobo.
- **No probado / no cerrado en la noche:** Erika «Ahora no» por segunda vez en la noche de Juan; lobo sin tabaco; césped con protagonista distinto de Juan; bajar a Alvarito/Alex/Ra/Cis/Gregor/Félix/Javi en la noche de Juan; entrar físicamente al Teu Lloc; final PLATA ni bajar a los 9.
- **Minijuegos:** entré y jugué algo en los 9 (Truc, Futbolín, Las Rondas, Paellas, Bus fallero, Aparcar i20, Media maratón, Pasapalabra, Gran Premi). Completado hasta final con récord verificado tras recargar: Bus fallero (2 puntos). Con récord previo en ese perfil: Las Rondas (1 ganada), Media maratón (1:58:17), Pasapalabra (1 acierto), sin completar en esta sesión. Sin completar ni récord: Paellas (atasco en 1/6, no cocinado), Truc, Futbolín, Gran Premi y Aparcar i20.
- **Rajarse:** intenté los 9 una vez (Pesca Gregor, Animales Ra, Excel/Tricount Alex, Rimas Villa, Historia Juan, Monster Alvarito, Bebé Joseja, Despiértale Félix, Real o inventado Cis) y repetí los tres injustos (pesca, bebé e historia) con resultado leído. Victorias claras: Alex, Félix, Cis. Derrotas claras: Gregor, Villa, Juan, Alvarito, Joseja en la repetición. Ra parcial.
- **Estado final de la noche completa:** protagonista Juan, bajados 2/9 (Villa y Joseja), final visto a las 02:00 con votación Teu Lloc sin entrar al local, dinero 30, reloj 02:00. La noche de Gregor quedó en 0/9 tras perder a Alvarito, dinero 30, reloj 21:46.

---

