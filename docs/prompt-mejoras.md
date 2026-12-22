# Prompt para Code: mejoras de la Aventura (preparado el 22/12)

```
Mejoras de la Aventura (rama modo-historia, haz pull antes; ya están subidos los datos y gráficos que necesitas). No cambies el equilibrio salvo donde se dice. Textos nuevos en ui_aventura.json, en castellano coloquial. Haz commits pequeños, uno por punto.

1. TIPOS Y EFICACIA
- Tipo del rival: en su panel, junto al nombre y el nivel, sus iconos de tipo (ui/tipos/) si esa especie ya estaba en av.vistos o av.capturados ANTES del combate. Si es la primera vez, un "?" gris; al acabar el combate ya queda vista. Igual con cada bicho de un entrenador.
- Eficacia en el menú de ataques: si conoces los tipos del rival, junto a cada ataque una marca calculada con tipos_bichos.json (doble tipo incluido): "▲▲" (×2 o más, verde), "▲" (×1, blanco), "▼" (×0,5 o menos, naranja), "✕" (×0, gris). Sin marca si no conoces el tipo o si el ataque es de estado (potencia 0). Se recalcula al cambiar de bicho.
- Info del ataque: al tener un ataque seleccionado en el menú, una línea con tipo, potencia, precisión, PP y su "texto" de ataques_bichos.json.
- App "Tipos" en el móvil: eliges uno de los 12 tipos y te dice "Pega fuerte a", "Pega poco a", "No afecta a" y "Le pegan fuerte", con iconos.
- En la ficha y en la Bitxodex, debajo de los tipos: "Débil a: [iconos]".

2. APP "GRUPO" (chat de pistas): src/data/historia/grupo_chat.json (lee su _info). Es una app nueva del móvil con aspecto de chat de WhatsApp (burbujas, nombre del que escribe con su color y su cabeza: el icono puede ser un recorte de la cara de su sprite de mapa de personajes32 o su retrato). Enseña los bloques cuya condición se cumple, el último abajo del todo. Cuando se desbloquea uno nuevo, el icono del móvil y el de la app llevan un globo rojo hasta que lo lees, y suena sfx/texto. Añade los flags que falten (visto_burjassot, javi_vencido, campeon) en los sitios de la historia donde toquen, aunque esas partes sean de fases futuras.

3. MODO FÁCIL (en OPCIONES, se puede cambiar cuando quieras y se guarda): experiencia ×1,5, objetos del estanco a mitad de precio, y los bichos de entrenadores y líderes 2 niveles por debajo. Al empezar partida nueva, pregunta "¿Has jugado antes a algo así?" (Sí = normal, No = fácil). Pasa la simulación también en modo fácil y dime cómo queda.

4. EXPERIENCIA COMPARTIDA: objeto clave "Tupper de la iaia" (icono: dibújalo simple o usa objetos/items si encaja), que te da la abuela de la Ruta 1 al ganarle. Activable en la mochila: los bichos que no han luchado reciben el 50 % de la experiencia. Simula con y sin Tupper y ajusta si los líderes quedan demasiado fáciles (el objetivo de la fase 1 sigue siendo Xufeta ≥60 % y Brasilla/Anguileta ≤95 % contra Marz sin Tupper).

5. CORRER: mantener B (o un botón de correr en el móvil) hace correr al doble de velocidad desde el principio, con la animación de andar más rápida. La Valenbisi seguirá yendo más rápido que correr. Dentro del gimnasio de Joseja (fases futuras) correr está prohibido, ya está en el diseño.

6. METRO (viaje rápido): el Bitllet de metro permite, desde la entrada de cualquier centro de curación, viajar a cualquier pueblo ya visitado: abre el mapa del móvil, eliges pueblo y apareces delante de su centro con un fundido y sfx/puerta. Si solo has visitado uno, dice que todavía no hay a dónde ir.

7. TEXTO: velocidad por defecto "rápida", y mantener A acelera el texto que se está escribiendo; pulsar A con el texto completo pasa al siguiente.

8. INTERCAMBIO ENTRE AMIGOS POR CÓDIGO (sin servidor):
- En el Trastero, opción "Intercambiar": eliges un bicho y te da un código (el bicho serializado: especie, mote, nivel, exp, ataques, brillante, entrenador original y un id único; comprimido en base64 con una suma de control) con COPIAR y COMPARTIR (Web Share si existe, si no copiar). El bicho sale de tu partida en ese momento (avisa antes y pide confirmación).
- "Recibir": pegas el código, se valida (formato, suma de control, especie existente, nivel ≤100) y si es correcto el bicho llega al equipo o al Trastero, con su entrenador original visible en la ficha. Un mismo código no se puede recibir dos veces en la misma partida (guarda los id recibidos).
- Si el bicho recibido evoluciona por intercambio en el diseño, no hace falta ahora.

9. BICHOS BRILLANTES: public/assets/bichos/brillante/{frente,espalda,icono}/<id>.png. Cada bicho salvaje tiene 1/200 de salir brillante (campo "brillante": true en el bicho). Al aparecer, destello con estrellitas y sfx/exclamacion. En la ficha, la Bitxodex (si lo has capturado brillante) y el equipo se usa su versión brillante con una estrellita junto al nombre. Se guarda en la partida y viaja en los intercambios. Opción de depuración para forzarlo y probar.

10. COMPARTIR CARNET: en el carnet de fallero, botón "Compartir" que genera una imagen PNG del carnet (foto, nombre, medallas, Bitxodex, tiempo) y la comparte con Web Share (con archivo) o, si no se puede, la descarga.

Despliega en /historia/ y pásame capturas en el móvil de: menú de ataques con eficacia contra un bicho visto y uno nuevo, app Tipos, app Grupo con el globo rojo, pantalla de modo fácil, la mochila con el Tupper, el metro, un intercambio (código y recibir) y un brillante. Más la tabla de simulación normal / fácil / con Tupper.
```
