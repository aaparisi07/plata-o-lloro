# QA_AVENTURA_TRAMO_1 — PLATA O LLORO: La Historia

> Tramo 1 jugado el 24-12-2026 en https://aaparisi07.github.io/plata-o-lloro/historia/?tramo=1, partida nueva, inicial **Brasilla**. Resultado: **1 medalla** (Medalla Careta de Marz); no se llegó al gimnasio 2 porque Fredy, al final de la Ruta 1, tumbó al equipo completo. Tiempo según resumen de guardado: 1 h 19 min.
>
> El puzle del gimnasio de Marz se va a rehacer entero y se pasó con el truco del creador, sin más análisis.
>
> Método y aviso de viewport: la sesión alternó ventana panorámica de escritorio (1920×959) y vertical tipo móvil (500×845). En vertical el juego se ve centrado y legible, con cruceta y A/B, y los diálogos vistos no se cortaban; los cortes de texto de este informe son de panorámico/escritorio. Controles: flechas/WASD, Enter/Z = A, Esc/X = B.

## 0. Resumen: los 5 problemas más graves, por orden

1. **El objetivo inicial lleva al casal equivocado.** Los mensajes y el bloqueo de salida dicen ir al «casal de la falla», pero el edificio etiquetado en el mapa como `CASAL DE LA FALLA` está cerrado con el aviso «Cerrado por montaje. Volved con 7 medallas.». El casal inicial real es el edificio norte tipo restaurante, con el rótulo parcialmente tapado. Es fácil dar vueltas sin saber dónde conseguir el inicial.
2. **Se puede entrar en el gimnasio 1 sin ningún bicho.** Antes de elegir inicial se pudo entrar en el gimnasio de Marz, con guía, espejos, estatuas y apariciones del líder, teniendo el equipo vacío. No se comprobó si un combate sin equipo rompe la partida, pero es un salto de secuencia y una fuente de confusión.
3. **Acciones peligrosas sin confirmación o con el defecto equivocado.** En la tienda, pulsar A para avanzar el diálogo compró directamente 1 Taronja (300 → 280 plata) sin confirmación. Tras recargar, la pantalla de título preselecciona `LA NOCHE` en vez de HISTORIA. En el menú móvil, `SALIR` trae `Sí` seleccionado por defecto y B/Esc no canceló en la prueba.
4. **Textos cortados y paginación defectuosa en ventana panorámica de escritorio.** Páginas de diálogo con una sola palabra (`marzo.`, `Ayuntamiento!`), descripciones de tienda cortadas por arriba, ayuda de ficha cortada por los lados, detalles de ataque cortados, encabezado del chat cortado y `Antimosquits` partido como `Antimosqu / its`. En vertical no se observó; el layout no se adapta bien fuera del formato vertical previsto.
5. **Fredy al final de la Ruta 1 es un muro tras la medalla 1.** Con equipo curado de 3 (Brasilla Nv10, Rateta Nv4, Gatet Nv8), su Anguileta Nv9 + Colomet Nv7 tumbó al equipo completo. No se usaron objetos en ese combate (error de gestión del tester), pero el salto de dificultad justo después de la primera medalla es notable, sobre todo con un miembro Nv4.

## 1. Bugs confirmados

- **[Alta] Casal objetivo ambiguo — Marxalenes.** Pasos: leer mensajes de la Apuntà, intentar salir por el norte y seguir la indicación de ir al casal. Esperado: el casal señalado es accesible. Real: el edificio del mapa `CASAL DE LA FALLA` dice «Cerrado por montaje. Volved con 7 medallas.»; el casal útil es otro edificio norte tipo restaurante con rótulo tapado.
- **[Media] Acceso al gimnasio sin equipo — Gimnasio 1.** Pasos: antes del inicial, entrar por la puerta del gimnasio. Esperado: bloqueo o aviso de que falta el inicial. Real: interior completo accesible con equipo vacío.
- **[Media] Compra accidental sin confirmación — Tienda/estanco.** Pasos: hablar con el dependiente y pulsar A para avanzar el diálogo. Esperado: abrir catálogo sin comprar. Real: compró directamente 1 Taronja, dinero 300 → 280, sin confirmación ni devolución observada.
- **[Media] Selector de modo peligroso tras recargar — Pantalla de título.** Pasos: guardar en Historia, recargar, pulsar A. Esperado: HISTORIA preseleccionado o continuar directamente. Real: `LA NOCHE` aparece seleccionado por defecto; hay que bajar hasta HISTORIA.
- **[Media] Confirmación de salida peligrosa — Menú móvil.** Pasos: abrir menú, elegir `SALIR`. Esperado: `No` por defecto o B cancela. Real: `Sí` seleccionado por defecto y B/Esc no canceló en la prueba; hubo que bajar a `No`.
- **[Media] Textos cortados/paginación — Intro, tienda, fichas, combate, chat, en panorámico.** Esperado: texto completo dentro de su caja. Real: páginas de una palabra, descripciones recortadas por arriba/abajo/laterales y nombres partidos. Reproducido en varias pantallas en ventana panorámica; en vertical los diálogos vistos no se cortaban.
- **[Media] Sprite del protagonista inconsistente — Mapa y gimnasio.** De frente se ve una fallera pelirroja; de espaldas/lateral a veces un chico con gorra roja. Se observó repetidamente al moverse, también dentro del gimnasio, y dificultó identificar qué personaje se controlaba entre NPC parecidos al salir. Puede ser mezcla de sprites por dirección.
- **[Media] Objetivo tras la medalla 1 con nombre inconsistente — Móvil/grupo.** Tras ganar a Marz, el grupo indicó literal: «La siguiente medalla está en Benicalap. Hay que cruzar la huerta. ¡Y cuidado con Fredy, que nos espera al final de la Ruta 1!» y «¡Nos vemos en Benicalap!». Antes se había mencionado Burjassot como destino; conviene unificar el nombre del objetivo.
- **[Media] Recarga tras guardar fuera devuelve dentro del gimnasio — Gimnasio 1.** Pasos: ganar a Marz, guardar y recargar. Esperado: volver al punto exacto de guardado. Real: el resumen mostró 1 medalla, 3 bichos, 54 min y el progreso se conservó, pero la recarga devolvió dentro del gimnasio, no en el punto exterior donde se creía haber guardado. Medalla y equipo sí se conservaron.
- **[Baja] Cuadro de nombre tapa opciones — Intro.** Al escribir «Tester», el cuadro cubría las cabezas de ambas opciones de personaje.
- **[Baja] Cursor de menús persistente — Combate/móvil.** El cursor recuerda la última opción; al volver a un combate, MOCHILA seguía seleccionada en vez de LUCHAR. Provocó acciones distintas de las esperadas si se pulsa A por inercia.
- **[Baja] NPC tras mostrador — Centro de curación y tienda.** Enfermera y dependiente solo muestran bien la cabeza por oclusión del mostrador. Además se les puede hablar desde unas dos casillas.
- **[Baja] Sprite trasero de Brasilla muy pequeño — Combate.** Comparado con el rival, Brasilla se ve desproporcionadamente pequeña.
- **[Baja] MT de Marz no legible al avanzar el diálogo — Gimnasio 1.** Al volver a hablar con Marz repite: «Toma la Medalla Careta, que te la has ganao... ¡y ahora que lo pienso, se me ha olvidado darte también esto!» y «¡Tú has recibido MT...!». No se pudo leer el nombre completo de la MT por avanzar el diálogo; dato no confirmado. Si el texto importante se puede saltar sin registro en mochila/menú, conviene que quede consultable.

## 2. Posibles bugs

- **Conteo de Horchatas aparentemente inconsistente.** Se compraron 2, se usaron 2 contra Fredy, se compraron 2 más y luego la mochila llegó a mostrar ×5 antes de usar otra. Puede que un NPC diera horchatas sin que quedara claro o que hubiera error de lectura; no se afirma como bug confirmado. Relacionado: en combate la mochila llegó a mostrar Taronja ×11 tras una entrega/recarga de objetos no del todo clara.
- **Carteles marrones no legibles.** Parecen señales/flechas en el suelo, pero no se pudieron leer como carteles.
- **Objeto naranja junto al gimnasio no recogible.** Parecía objeto/ball; probablemente decoración, pero induce a error.
- **Persiana del casal/Liga sin flecha naranja.** Pulsar A frente a ella no siempre mostró el aviso; apareció al intentar entrar/subir.
- **Eficacia poco clara antes de atacar.** En combate la información de eficacia aparecía como `-` o no se entendía; la ficha general no muestra potencia/precisión, aunque en combate Chispa se vio como FUEGO POT40 con texto cortado.
- **Subidas de nivel en combate.** Los PS máximos cambian al instante (20 → 22 → 25 → 27 → 29 en Brasilla); si no se lee el mensaje, barra y números pueden parecer inconsistentes.
- **Penalización por caída total no confirmada.** Al caer todo el equipo contra Fredy en la Ruta 1, el juego devolvió al centro de bichos con diálogo de curación («Vaya, pobrecitos... a ver, dejádmelos a mí...») y el equipo quedó curado. No se observó penalización económica visible, pero no se anotó el dinero justo antes/después, así que no se puede confirmar si la hay.
- **Movimiento por toques y puertas fáciles de fallar.** Pulsaciones cortas encadenadas a veces no mueven o se pierden; para navegar con fiabilidad hubo que esperar unos 300–450 ms entre pulsaciones. Las flechas naranjas de puerta exigen alineación exacta y se entró varias veces en edificios equivocados, incluida la tienda buscando el gimnasio. Un humano manteniendo la tecla puede sufrirlo menos, pero con cruceta/táctil puede ser frustrante.

## 3. UX y claridad

- No hay objetivo visible permanente al despertar; solo un icono de móvil con punto rojo sin tutorial inmediato.
- Iconos del móvil sin etiqueta hasta seleccionarlos; navegación entre rejilla y `GUARDAR`/`SALIR` poco intuitiva.
- Elección de inicial pobre en información: Brasilla (Fuego), Anguileta (Agua) y Xufeta (Planta) solo muestran nombre, tipo y descripción breve cortada. Sin estadísticas, debilidades, ataques iniciales ni explicación del triángulo. Se eligió **Brasilla** por temática fallera y por ser Fuego frente a un gimnasio Ninot/fantasma; el juego no daba datos suficientes para decidir mejor.
- Avanzar rápido con A en la intro acepta personaje, experiencia previa y modo normal sin ver bien las opciones.
- En el gimnasio, B/Esc no abre directamente el móvil: muestra `Seguir`, `Reiniciar la sala` y `Abrir el móvil`. Es útil, pero no se explica. `Reiniciar la sala` pide confirmación con `No` por defecto, correcto.
- Captura sin tutorial explícito paso a paso recordado: se aprendió por uso de MOCHILA → Taronja. La primera captura fue Rateta Nv2 debilitada a ~60 %: entró a la primera Taronja, con pregunta de mote (se eligió no poner mote).
- Tras la medalla, el gimnasio se ilumina y el grupo indica el siguiente objetivo en el móvil, lo cual ayuda; el problema es solo el nombre del destino (Benicalap vs Burjassot mencionado antes).
- Salir del gimnasio costó varios minutos por navegación con toques cortos, salas parecidas y dificultad para identificar el sprite del protagonista entre NPC parecidos.

## 4. Equilibrio (con números)

- Dinero inicial: **300 plata**. Precios tempranos: Taronja 20, Horchata 30 (cura 20 PS), Fartó 70, Agua de Valencia 25, Antimosquits 35, Bitllet de metro 50. Compras tempranas: 6 Taronjas y 4 Horchatas en total, 300 → 60. Después, recompensas dejaron el saldo en 280 y, tras Marz, en **1020 plata** (+600 por la medalla). No se confirmó cambio de dinero por la caída total contra Fredy.
- Rival Fredy (primer combate): Anguileta Nv5 contra Brasilla Nv5, contra-tipo. Empujón hacía ~4 PS (~20 %); Manguerazo rival hacía 12–14 de 20 PS (60–70 %). Se usaron 2 Horchatas y aun así se perdió. Sin comprar curación antes, parece derrota casi segura. Perder no bloquea: se recibió la Bichodex igualmente. Duro, pero suavizado por no castigar.
- Entrenadora previa del gimnasio: Ninotet Nv6 contra Brasilla Nv5; dos Chispas (~50 % cada una) bastaron. Brasilla subió a Nv6 y quedó 14/22.
- Amparo en ruta norte: Gatet Nv4 y Rateta Nv5 contra Brasilla Nv6–7. Chispa ~45–50 % a Gatet y ~35–40 % a Rateta; Brasilla bajó a 10/25. Recompensa 100 plata y Tupper de la iaia (experiencia compartida). Razonable con curación, duro con un solo bicho.
- Salvajes ruta norte: Colomet Nv3, Rateta Nv2, Gatet Nv3. Empujón de Brasilla Nv7–8 quitaba 40–50 %, así que debilitar sin matar exige cuidado. Colomet murió por un ataque extra antes de capturar.
- Capturas: Rateta Nv2 a ~60 % PS, 1 Taronja. Gatet Nv3 a vida llena, falló la 1ª Taronja y entró a la 2ª. En total 3 Taronjas para 2 capturas.
- Pepa en gimnasio 1: Fumet Nv6 y Ninotet Nv7 contra Brasilla Nv8 (19/27 al empezar). Chispa quitó ~80 % a Fumet; Fumet pegó 7 PS. Se usó 1 Horchata contra Ninotet; Chispa quitó ~60 % por golpe y Ninotet pegó unos 4 PS. Brasilla subió a Nv9, 21/29. Experiencia muy generosa: +180 EXP al caer Ninotet.
- Marz, líder 1: Ninotet Nv8 y Fumet Nv9 (Fuego/Ninot) contra Brasilla Nv9 (21/29), Rateta Nv2 debilitada y Gatet Nv5. Ninotet cayó con dos Chispas (la primera ~60 %); pegó unos 5 PS. Brasilla subió a Nv10 y quedó 18/31. Fumet pegaba 12–13 PS por golpe y varias Chispas fallaron o no dañaron visiblemente tras sus movimientos de humo/precisión. Se usaron 2 Horchatas en el combate. Gatet cayó sin dañar a Fumet: sus ataques Normales (Arañazo) no dañan por la inmunidad Ninot ya avisada. Brasilla curada remató con Chispa supereficaz (dejó a Fumet a ~10 %) y otra Chispa, quedando a 8/31. Recompensa +600 plata y Medalla Careta.
- Fredy en Ruta 1 tras la medalla: Anguileta Nv9 y Colomet Nv7 contra equipo curado Brasilla Nv10 (31/31), Rateta Nv4 (19/19) y Gatet Nv8 (28/28). Anguileta cayó tras varios Empujones (~25 % cada uno), pero Brasilla cayó también por el contra-tipo Agua. Gatet remató a Anguileta, quedó a 2/28, subió a Nv7 y aprendió «Mala cara». Colomet Nv7 tumbó a Gatet y a Rateta Nv4: equipo completo caído, vuelta al centro curado. Sin objetos usados en ese combate.
- Experiencia en general muy rápida: Brasilla Nv5 → Nv10 en pocos combates; Gatet capturado Nv3 llegó a Nv8 por experiencia compartida sin combatir directamente en varios tramos; Rateta Nv2 → Nv4 igual. Brasilla aprendió Humareda al subir de nivel tras la caída. Ayuda a compensar la dificultad, pero puede trivializar el gimnasio 1 si se entrena antes.
- Curaciones: centro gratuito usado tras Fredy inicial, tras entrenadora del gimnasio, tras salir del gimnasio con la medalla y como punto de retorno tras la caída total en Ruta 1. Horchatas en combate: 2 contra Fredy inicial, 1 contra Pepa, 2 contra Marz; fuera de combate: 1 tras Colomet, además de intentos en menú. Rateta quedó debilitada (0/14) tras cambiarla contra un Gatet salvaje: entró con 4/14 y cayó por el ataque rival, lo que prueba cambio y caída, pero no se pudo revivir sin volver al centro.

## 5. Lo que funciona bien

- Guardado manual y recarga: restauraron posición, dinero, objetos y equipo; tras la medalla, el resumen mostró 1 medalla, 3 bichos, 54 min y el progreso se conservó. Salir a la pantalla de título por error desde el menú tampoco destruyó la partida: resumen 1 medalla, 3 bichos, 1 h 19 min y continuación en el centro sin perder progreso.
- Centro de curación gratuito, rápido y claro una vez dentro; también funciona como punto de retorno tras caída total, con curación completa.
- Tienda con precios, selector de cantidad, total y descripciones, pese a cortes de texto en panorámico.
- Nombres temáticos claros: Taronja para capturar, Horchata para curar.
- Combate legible en lo básico: LUCHAR, MOCHILA, BICHOS, HUIR. HUIR está desactivado contra entrenadores y el juego lo explica; huir de un salvaje funcionó. La inmunidad Ninot a ataques Normales está avisada y se cumple.
- Usar Horchata dentro y fuera de combate funciona; capturar y poner/no poner mote funciona; cambiar de bicho y su caída funcionan.
- Perder contra el rival inicial no bloquea la historia; recompensas útiles: dinero, Bichodex y Tupper de experiencia compartida.
- Pausa de gimnasio con `Reiniciar la sala` y confirmación segura puede evitar bloqueos.
- Tras la medalla el gimnasio se ilumina y el grupo marca el siguiente objetivo en el móvil.
- Humor y ambientación valenciana/fallera presentes; el tono coloquial no es un fallo.

## 6. Cobertura

**Probado de verdad:** intro, nombre «Tester», opciones por defecto, casa, madre, mensajes, Marxalenes (niño, centro, tienda, casal/Liga cerrado, casal/restaurante inicial, gimnasio antes y después del inicial), compras, curación, guardado y recarga varias veces (incluida tras la medalla 1), menú móvil (equipo, mochila, Bichodex, mapa, grupo, guardar, salir), elección de Brasilla, combate rival perdido, huida contra entrenador y contra salvaje, cambio de bicho, caída de Rateta, captura de Rateta y Gatet, ruta norte, Amparo, salvajes, gimnasio 1 (guía, entrenadoras, Pepa, pausa y reinicio de sala cancelado), combate contra Marz y Medalla Careta, salida del gimnasio, curación y guardado posteriores, evento de Fredy al final de la Ruta 1 con caída total del equipo y retorno al centro.

**No probado o incompleto:** gimnasio 2, su puzle, líder y medalla 2; Benicalap y la huerta más allá del evento de Fredy; equipo de 6; captura con estados alterados; ordenar equipo; vender objetos; ajustes completos; catálogo completo de tienda; todos los NPC/edificios; nombre completo de la MT de Marz; penalización económica por caída total; recarga antes/después del gimnasio 2 porque no se llegó.

**Estado exacto al parar:** centro de bichos de Marxalenes, tras curar tras la caída contra Fredy. **Inicial:** Brasilla. **Equipo:** Brasilla Nv10 (31/31 PS), Rateta Nv4 (19/19), Gatet Nv8 (28/28). **Medallas:** 1 (Medalla Careta). **Dinero:** 1020 plata tras Marz, sin cambio posterior confirmado. **Tiempo:** 1 h 19 min según el resumen de guardado. **Objetivo siguiente para reanudar:** salir de Marxalenes por la ruta norte, superar/entrenar para Fredy al final de la Ruta 1 (Anguileta Nv9 + Colomet Nv7; conviene capturar/entrenar un cuarto bicho y llevar Horchatas), cruzar la huerta hasta Benicalap y buscar el gimnasio 2. No se llegó a la 2ª medalla porque Fredy tumbó al equipo completo en la Ruta 1.
