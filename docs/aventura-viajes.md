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

**El frío (solo ambiente).** Al llegar, el abuelo de Breslavia: "¿De Valencia? Se os nota en la cara. Tomad, unos guantes." (objeto clave **Guantes**, solo para el chiste). Algún NPC más se queja del frío. En la tienda se vende **Chocolate caliente** (cura como un Bunyol).

**El reto: los 12 enanitos.** Por toda la ciudad hay **12 enanitos de bronce** escondidos (piezas `enano` y `enano_paraguas`, algunos detrás de puestos o en esquinas). La guía de Breslavia (clase_guia_breslavia, en el ayuntamiento) te lo explica: "En esta ciudad hay más enanitos que vecinos. Encuéntrame doce y te cuento un secreto."
- Al encontrar uno: "¡Un enanito! (X/12)". Se ve el contador en el menú del viaje.
- Con 6: la guía te da un **Nanet** de regalo (si no tienes ya uno).
- Con 12: la guía te reta (ver abajo) y, al ganarle, te da un objeto raro de los que haya (decide tú cuál encaja) y te dice dónde sale el **Nan de Bronze** salvaje (en un rincón del parque, nv 38, una vez).

**Entrenador fuerte: la guía de Breslavia.** Equipo: Nan de Bronze, Pierogot, un bicho de Agua y uno Volador de los que ya hay, nv 36-40 (con la regla de siempre). Frases: antes "Aquí el frío se combate con pierogi y con combates. ¿Empezamos?"; al perder "Vale, vale. Te has ganado un pierogi. Bueno, dos."

**La vuelta: la mochila de Ryanair.** Al volver al aeropuerto, antes de embarcar, minijuego **"Que no te cobren la maleta"** (tipo Tetris): tienes una mochila de cuadrícula pequeña (por ejemplo 5×4) y 6-8 cosas del viaje en piezas de formas distintas (abrigo, botas, pierogi, enanito de recuerdo, bufanda, cargador…). Hay que meterlas todas girándolas antes de que se acabe el tiempo. Si lo consigues: "Medidas reglamentarias. Puede pasar." y un premio pequeño; si no: "Son 45 euros por la maleta." (solo el chiste, te deja embarcar igual). Que se desbloquee también en MINIJUEGOS de la noche si es sencillo; si no, solo en el viaje.

**Textos para la azafata al volver:** "Esperamos que haya disfrutado del frío."

---

## 2. Baleares (barco desde el puerto de Valencia, tras la 6ª medalla)

**Llegada.** En el mostrador del puerto: "Baleares" deja de estar en "Próximamente". Escena `llegada_baleares`. El viaje es a **Palma**, y desde allí un **llaüt** (la barca tradicional) te lleva a las otras dos islas.

**Mapas (tres pequeños, de unos 30×24).**
- **Palma (Mallorca):** el puerto con el llaut, la catedral al fondo (si no hay pieza, que se vea en el fondo del mapa o solo se mencione), casas_mallorca, un molino, olivos y almendros, centro de curación y tienda. En la tienda se vende la **Ensaïmada de viaje** (cura mucho, cara) y está el **pescador mallorquín** (npc_pescador_mallorca) que te lleva en llaut a Menorca e Ibiza: "¿A Menorca o a Ibiza? Yo voy a donde haya peces, o sea, a ningún sitio."
- **Menorca:** campo con muro_piedra_seca, higueras y un **talaiot** en medio. Hierba alta con Sargantana.
- **Ibiza:** casas_ibiza blancas, una cala con chiringuito y tumbonas, socorrista y turistas. Playa con Sombrilleta.

**Bichos (zona `baleares`):** Ensaïmadeta y Sobrassada en Mallorca, Sargantana en Menorca, Sombrilleta y bichos de Agua de la costa en Ibiza (agua para pescar en las tres).

**El reto: el talaiot de Menorca.** Puzle de **empujar piedras** dentro del talaiot (un interior pequeño, 2 salas): bloques de piedra que se empujan una casilla al andar contra ellos, hasta tapar unos agujeros del suelo y abrir el paso. Comprueba con un resolvedor que tiene solución. Dentro, al fondo, un **Sargantanot** que se puede capturar (una vez) y un objeto raro.

**Entrenador fuerte: la ibicenca (npc_ibicenca) en el chiringuito de Ibiza, al atardecer.** Te reta "antes de que se ponga el sol": equipo con Sombrillot, Ensaïmada, Sobrassada y un bicho de Agua, nv 38-42 (regla de siempre). Frases: antes "En Ibiza el atardecer es sagrado. Gánale antes de que se ponga el sol, que luego hay que aplaudir."; al perder "Vale, has ganado. Ahora calla y aplaude, que se pone el sol." (y todos los NPCs de la cala aplauden).

**Recuerdo:** al ganar a la ibicenca te dan una **caja de ensaimadas** (objeto clave, solo de recuerdo: "Para la familia. Si llega entera."). Si la llevas al volver, la madre: "¿Me has traído ensaimadas? ¡Pero si está aplastada!"

---

## 3. Lo común a los dos viajes
- En los viajes no hay Team Visto ni Fredy: son de descanso, con su ambiente.
- Se guarda en el centro de curación de cada viaje.
- Cada viaje suma una **foto** al álbum (si existe ese sistema en la Aventura) o un sello en el carnet: "Breslavia" y "Baleares".
- Bloques nuevos de `grupo_chat.json` al llegar a cada sitio (escríbelos en el tono del grupo, por ejemplo Alex: "¿Habéis hecho el check-in? Que luego cobran." y Juan: "¿Qué es el check-in?").
- Breslavia y Baleares aparecen en el mapa del móvil con su icono cuando se desbloquean.
