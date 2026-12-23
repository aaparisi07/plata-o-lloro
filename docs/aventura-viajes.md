# Viajes de la Aventura: Breslavia y Baleares

Diseño para Code. Los dos son opcionales, como Asturias: un viaje corto con su mapa, sus bichos, un reto propio y un entrenador fuerte. Se vuelve al aeropuerto o al puerto al acabar y se puede volver cuando quieras.

Gráficos que ya hay (no hace falta pedir nada más):
- Escenas: `escenas/llegada_breslavia`, `escenas/llegada_baleares`.
- Fondos de combate: `fondos_combate/breslavia`, `fondos_combate/baleares` (ya en fondos_combate.json).
- Piezas de mapa (`exterior/README.md`, "Viajes"):
  - Breslavia: kamienica_rosa/verde/amarilla, ayuntamiento_breslavia, enano, enano_paraguas, puesto_navidad, puesto_comida, tranvia, farola_breslavia, abeto_nevado, suelo_adoquin.
  - Baleares: casa_ibiza, casa_mallorca, talaiot, molino, muro_piedra_seca, olivo, almendro, higuera, llaut, chiringuito, tumbona, cajas_ensaimada.
- Muñecos de 32×32: clase_guia_breslavia, npc_vendedora_breslavia, npc_abuelo_breslavia, npc_pescador_mallorca, npc_ibicenca, clase_turista, clase_socorrista, clase_azafata.
- Clima: partículas de nieve del kit (`ui/kit`, las del clima).
- Bichos (docs/pokemon.md, tanda 3): Nanet → Nan de Bronze (Ninot-Tierra) y Pierogi → Pierogot (Normal-Fuego) en Breslavia; Ensaïmadeta → Ensaïmada (Normal), Sobrassada (Fuego) y Sargantana → Sargantanot (Huerta-Tierra) en Baleares; Sombrilleta en las playas.

Niveles: salvajes de 32 a 38 en Breslavia y de 35 a 40 en Baleares; los entrenadores fuertes, con la regla de siempre (as ~2 niveles por encima del inicial de quien llega con 5 o 6 medallas).

---

## 1. Breslavia (avión desde Manises, tras la 5ª medalla)

**Llegada.** En el mostrador del aeropuerto: "Breslavia" deja de estar en "Próximamente". Escena `llegada_breslavia` con fundido. La azafata: "Bienvenidos a Breslavia. Temperatura exterior: dos grados. Sí, dos."

**Mapa (unos 40×30, nevando).**
- El **Rynek** (la plaza del mercado) en el centro: las kamienicas de colores alrededor, el ayuntamiento_breslavia en medio y el mercadillo de Navidad (puesto_navidad, puesto_comida, abeto_nevado).
- Una calle con el **tranvía** que pasa de vez en cuando (decorado, no se coge).
- Un **parque nevado junto al río**, al este, con la hierba alta donde salen los bichos (zona `breslavia`).
- Un **centro de curación** (Cis no viaja: lo atiende una enfermera local con la clase que mejor encaje) y una **tienda** del mercadillo.
- La salida al aeropuerto, al sur.

**El frío (solo ambiente).** Al llegar, el abuelo de Breslavia: "¿De Valencia? Se os nota en la cara. Tomad, unos guantes." (objeto clave **Guantes**, solo para el chiste). Algún NPC más se queja del frío. En la tienda del mercadillo se venden **Chocolate caliente** (cura como un Bunyol), **Pierogi** (cura y sube un poco la defensa en el combate) y **Pączki** (bollo relleno, cura un estado).

**El grupo, de viaje en Nochevieja (cameos).** Diez del grupo están en Breslavia, con frases sacadas del chat real del viaje. Están por el Rynek y el mercadillo; si hablas con ellos:
- **Alex** (con la lista): "Dos pantalones, dos sudaderas, un chaquetón y térmicas. Y calcetines gordos, que con los normales se te pelan los pies." Si le hablas otra vez: "¿Me has hecho el Bizum?"
- **Irene:** "Luego no hace tanto frío, andando y tal."
- **Ra** (perdido): "Espera, ¿esto no era Cracovia?" Otra vez: "Mañana salgo a correr. Si alguien se apunta, está invitado." 
- **Marta:** "Llevo dos pares de calcetines y sigo con los pies helados."
- **Erika** (la jefa del viaje, con un chocolate): "El frío de aquí es seco. Son mejores los menos cuatro de aquí que los once de Valencia." Y: "Los que salgan a correr, que vayan. Nosotros los esperamos con un chocolate calentito."
- **Alvarito** (con sus bolsas de vacío de Amazon): "Veinte bolsas de vacío, treinta y siete euros. Me lo agradecerás en el aeropuerto." (es quien te da la ayuda del minijuego de la mochila, ver abajo).
- **Juan** (en el mercadillo, que es lo que quería ver): "¿Botas de nieve lleváis? ¿Y os caben en la bolsa de mano?" Y: "¿Esto es el mercadito navideño? ¿Ya? ¿Este?"
- **Isa:** "Por ese dinero yo me facturo una maleta."
- **Villa:** "Breslavia es como Valencia… pero congelada, colega, ni una palmera, solo nieve y frío del bueno." (rimando a su manera)
- **Gregor:** al lado del río, con la caña: "Aquí tampoco pican. Al menos los peces están fresquitos."
- Un NPC polaco lee el periódico: "«Diez españoles atrapados en Polonia por irse de senderismo sin equipo a cinco bajo cero». ¿Serán amigos vuestros?"
- En la puerta del **jardín japonés**, un cartel: "Cerrado de octubre a abril." (no se entra)
- Un puesto del mercadillo vende **vino caliente**: Alex: "Vino caliente. A fuego." (solo texto, no es objeto)
No pongas datos personales (nada de DNI, cuentas ni apellidos) ni nada de salud.

**El reto: los 12 enanitos.** Por toda la ciudad hay **12 enanitos de bronce** escondidos (piezas `enano` y `enano_paraguas`, algunos detrás de puestos o en esquinas). La guía de Breslavia (clase_guia_breslavia, en el ayuntamiento) te lo explica: "En esta ciudad hay más enanitos que vecinos. Encuéntrame doce y te cuento un secreto."
- Al encontrar uno: "¡Un enanito! (X/12)". Se ve el contador en el menú del viaje.
- Con 6: la guía te da un **Nanet** de regalo (si no tienes ya uno).
- Con 12: la guía te reta (ver abajo) y, al ganarle, te da un objeto raro de los que haya (decide tú cuál encaja) y te dice dónde sale el **Nan de Bronze** salvaje (en un rincón del parque, nv 38, una vez).

**Entrenador fuerte: la guía de Breslavia.** Equipo: Nan de Bronze, Pierogot, un bicho de Agua y uno Volador de los que ya hay, nv 36-40 (con la regla de siempre). Frases: antes "Aquí el frío se combate con pierogi y con combates. ¿Empezamos?"; al perder "Vale, vale. Te has ganado un pierogi. Bueno, dos."

**La vuelta: la mochila de Ryanair.** Al volver al aeropuerto, antes de embarcar, minijuego **"Que no te cobren la maleta"** (tipo Tetris): tienes una mochila de cuadrícula pequeña (por ejemplo 5×4) y 6-8 cosas del viaje en piezas de formas distintas (abrigo, botas, pierogi, enanito de recuerdo, bufanda, cargador…). Hay que meterlas todas girándolas antes de que se acabe el tiempo. La mochila es la de Ryanair de verdad: "40 × 30 × 20". Si has hablado con Alvarito, tienes 2 **bolsas de vacío**: cada una encoge una pieza a la mitad. Si lo consigues: "Medidas reglamentarias. Puede pasar." y un premio pequeño; si no: "Son 30 euros por la maleta. Por vuelo." (solo el chiste, te deja embarcar igual) y Alex: "Eso son 60 euros, ¿eh?". Que se desbloquee también en MINIJUEGOS de la noche si es sencillo; si no, solo en el viaje.

**Textos para la azafata al volver:** "Esperamos que haya disfrutado del frío."

---

## 2. Baleares (barco desde el puerto de Valencia, tras la 6ª medalla)

Sale de dos viajes reales del grupo:
- **Ibiza:** Alex, Alvarito, Cis y Ra fueron a pasar una noche entera: llegar por la mañana, comer, la tarde en un hotel-club de la playa, la noche en una discoteca, dormir un rato en la playa y volver en avión a la mañana siguiente.
- **Mallorca:** Fran y Sara vivieron allí una temporada (Sara trabajaba allí) y Erika, Villa y Alvarito fueron a verlos.
Nada de marcas reales: el club de la playa se llama **Pingüino Beach** y la discoteca **L'Oblit** (en valenciano, "el olvido").

**Llegada.** En el mostrador del puerto: "Baleares" deja de estar en "Próximamente". Escena `llegada_baleares`. Llegas a **Palma**, y desde allí el **llaüt** del pescador mallorquín (npc_pescador_mallorca) te lleva a Ibiza o a Menorca: "¿A Ibiza o a Menorca? Yo voy a donde haya peces, o sea, a ningún sitio."

**Mapas (tres pequeños, de unos 30×24).**
- **Palma (Mallorca):** el puerto con el llaut, la catedral al fondo (si no hay pieza, que se vea en el fondo del mapa o solo se mencione), casas_mallorca, un molino, olivos y almendros, centro de curación y tienda (la **Ensaïmada de viaje**, que cura mucho y es cara). Aquí está **el piso de Fran y Sara** (cameo_fran y cameo_sara): te dejan dormir en el sofá, que cura al equipo y guarda, como un centro. Sara: "Yo aquí trabajo, ¿eh? No estoy de vacaciones." Fran: "El sofá es tuyo. Bueno, de quien llegue antes." Si has ganado a Villa, **Erika, Villa y Alvarito** también están de visita en el piso: Villa: "En Mallorca se está de lujo, pero yo echo de menos el chosco." Alvarito: "¿Un piti en el balcón?"
- **Menorca:** campo con muro_piedra_seca, higueras y un **talaiot** en medio. Hierba alta con Sargantana. Es la isla tranquila.
- **Ibiza:** casas_ibiza blancas, una cala con chiringuito y tumbonas, socorrista y turistas, la entrada del **Pingüino Beach** y la de **L'Oblit**. Playa con Sombrilleta.

**Bichos (zona `baleares`):** Ensaïmadeta y Sobrassada en Mallorca, Sargantana en Menorca, Sombrilleta y bichos de Agua de la costa en Ibiza (agua para pescar en las tres).

**Reto de Menorca: el talaiot.** Puzle de **empujar piedras** dentro del talaiot (un interior pequeño, 2 salas): bloques de piedra que se empujan una casilla al andar contra ellos, hasta tapar unos agujeros del suelo y abrir el paso. Comprueba con un resolvedor que tiene solución. Dentro, al fondo, un **Sargantanot** que se puede capturar (una vez) y un objeto raro.

**Reto de Ibiza: la noche entera.** Al llegar a Ibiza, empieza "La noche entera" (con un reloj en pantalla que va por tramos, no en tiempo real):
1. **Mañana:** llegas a la cala. **Alex, Alvarito, Cis y Ra** están allí. Alex: "Plan: comer, Pingüino, L'Oblit, dormir en la playa y avión. Lo tengo en una lista." Cis: "Ayer hice un turno de doce horas. Que conste."
2. **Tarde, en el Pingüino Beach:** dentro (interior pequeño con piscina y tumbonas), combate doble o seguido contra **Ra y Cis** con bichos de su tipo favorito (nv como el entrenador fuerte, abajo). Ra: "Esta ronda la pago yo. Mentira."
3. **Noche, en L'Oblit:** la discoteca con luces (reutiliza el suelo de villa_ y luces de colores si encaja). El **DJ de L'Oblit** (clase_dj) es el entrenador fuerte de Baleares: equipo con Sombrillot, Ensaïmada, Sobrassada, un bicho de Sonido y uno de Agua, nv 38-42 (regla de siempre). Antes: "Aquí no se para de bailar hasta que sale el sol. ¿Combate o te vas a dormir?" Al perder: "Vale, has ganado. Pero la última la pincho yo." Alvarito aparece al final: "¿Un piti fuera y volvemos?"
4. **Amanecer:** te despiertas en la playa con el equipo (fundido a negro y amanecer con el filtro de luz que tengas). Alex: "Vale, vuelo a las nueve. Venga, que lo tenía todo planeado." Te dan el recuerdo y vuelves al puerto de Palma.
Si pierdes en algún tramo, vuelves al principio del tramo (no se pierde la noche entera).

**La ibicenca (npc_ibicenca)** está en la cala, de NPC: "En Ibiza el atardecer es sagrado. Y vosotros os lo habéis perdido dentro del Pingüino."

**Recuerdos:** al acabar la noche, una **pulsera de L'Oblit** (objeto clave, de recuerdo). En Palma, Sara te da una **caja de ensaimadas** (objeto clave: "Para la familia. Si llega entera."). Si la llevas al volver, la madre: "¿Me has traído ensaimadas? ¡Pero si está aplastada!"

## 3. Lo común a los dos viajes
- En los viajes no hay Team Visto ni Fredy: son de descanso, con su ambiente.
- Se guarda en el centro de curación de cada viaje.
- Cada viaje suma una **foto** al álbum (si existe ese sistema en la Aventura) o un sello en el carnet: "Breslavia" y "Baleares".
- Bloques nuevos de `grupo_chat.json` al llegar a cada sitio (escríbelos en el tono del grupo, por ejemplo Alex: "¿Habéis hecho el check-in? Que luego cobran." y Juan: "¿Qué es el check-in?").
- Breslavia y Baleares aparecen en el mapa del móvil con su icono cuando se desbloquean.
