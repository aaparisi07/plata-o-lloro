# Gráficos de los minijuegos de la noche (Copilot, 23/12)
Recortados con fondo transparente. Originales en `assets_src/minis/`. Pantalla de 320 de ancho: los tamaños ya están pensados para ella, pero se pueden escalar.

## futbolin/
- mesa.png (316×157): mesa vista desde arriba con el marco de madera. El campo verde va de x=21 a x=295 y de y=16 a y=140 (unos 275×125) y las porterías son los huecos negros a media altura de los lados (unos 38 px de boca). Ajusta `mesa` de futbolin.json a estas medidas o escala la imagen.
- barra.png (16×162): barra vertical con el mango negro arriba; repetir/estirar para cada barra.
- rojo.png / azul.png (16×24): muñeco quieto. rojo_chuta.png / azul_chuta.png: golpeando (el pie hacia delante; el azul hay que voltearlo en horizontal porque ataca hacia la izquierda).
- pelota.png (7×7), marcador.png (80×24, con bolitas rojas y azules para los goles).

## truc/
- dorso.png y frente.png (40×58): dorso de carta (azahar y naranjas) y carta en blanco para componer encima palo y número.
- oros/copas/espadas/bastos.png (pequeños) y *_grande.png: los cuatro palos.
- sota.png, caballo.png, rey.png: figuras para la sota, el caballo y el rey (encima de frente.png).
- tapete.png (repetible) y mazo.png (el montón de cartas).

## kart/ (la carrera de flotadores en la carpa)
- recta.png y meta.png (64×103, vertical, repetibles), curva.png (100×97, curva de 90°; girar 90/180/270 para las otras).
- rojo/azul/verde/amarillo.png (48×~54): flotadores con alguien dentro, vistos desde arriba.
- platano.png, vaso.png (cubata por el suelo), confeti.png, caja.png (caja de objeto), mesa.png y altavoces.png (obstáculos/decoración).

## maraton/
- fondo_lejano.png, publico.png, asfalto.png (640 de ancho, repetibles en horizontal): capas para el scroll con parallax (lejos, medio, suelo).
- huella_izq.png / huella_der.png (brillantes), vaso_agua.png, mesa_agua.png (avituallamiento), arco_meta.png.

## paella/
- vacia.png, dorando.png, hecha.png, quemada.png (96×~71): la paella en el fuego en cada fase. socarrat.png (premio).
- Ingredientes (32×~30): arroz, pollo, conejo, judias, garrofo, tomate, azafran, romero, agua, aceite, sal; más cuchara y lena.

## rondas/ (rondas y bus fallero)
- barra.png (112×94): la barra del bar.
- cubata, cerveza, chupito, vino, horchata, vaso_vacio, vaso_plastico, vasos_pila.
- bus_lado.png (160×79) y bus_detras.png: el bus fallero. parada.png.

## i20/ (aparcar el i20)
- calle.png (tramo de calle con acera arriba, repetible en horizontal), plaza.png (plaza de aparcamiento con líneas).
- coche_blanco/gris/rojo/azul.png (32×~53, vistos desde arriba, el morro hacia arriba), moto.png, cono.png, bolardo.png, contenedor.png, alcorque.png (naranjo en su alcorque), farola_base.png. El i20 sigue siendo objetos/i20.png (escálalo a la misma talla que estos coches).

## pasapalabra/
- estudio.png (320×161): plató de fondo; el círculo blanco del centro es una pantalla para poner encima el rosco o a quien concursa.
- burbuja_azul/verde/roja/amarilla.png (32×32): letras del rosco (pendiente, acierto, fallo, la actual); la letra va encima.
- atril.png, reloj.png (cuenta atrás sin números), pulsador.png.

## Fondos (320×213 y _2x)
- truc/mesa_fondo.png: la mesa del bar vista desde arriba para el truc, con el tapete verde vacío en el centro para las cartas y un sitio en cada lado.
- menu_fondo.png: fondo del menú de la noche ("¿A qué jugamos?"), con el tercio de arriba vacío para el título.
- final_noche.png: el grupo brindando en la terraza a las 02:00, para el final de la noche.

## bus/ (bus fallero)
- bus_fondo_lejano, bus_fachadas, bus_calle (640 de ancho, repetibles): capas del scroll con parallax (cielo con fuegos, fachadas con luces y fallas, calle con falleros).
- parada_gente.png (la parada con gente esperando), semaforo_verde.png y semaforo_rojo.png. El bus es rondas/bus_lado.png.

## Más fondos (320×213 y _2x)
- rondas/bar_fondo.png: el bar visto desde la barra, con la barra vacía delante para poner las bebidas.
- paella/fondo.png: el paellero en el campo al atardecer, con el fuego en el centro para poner la paella encima.
