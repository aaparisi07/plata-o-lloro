# Modo HISTORIA (rama `modo-historia`)

El modo historia se hace **solo en la rama `modo-historia`**. `main` sigue siendo el juego que prueban los amigos y no se toca desde aquí. Cuando el modo historia esté listo, se junta con `main`.

Si algo choca con docs anteriores, en esta rama manda este documento. Contenido en `src/data/historia/*.json` (un JSON por capítulo), nunca escrito a fuego.

---

## 0. Rama y despliegue
- La rama `modo-historia` sale de `main` y se actualiza con `main` de vez en cuando (`git merge main`), para tener las mejoras.
- **Despliegue de prueba:** el workflow de GitHub Pages construye las dos ramas y publica:
  - `main` en la raíz, igual que ahora: `https://aaparisi07.github.io/plata-o-lloro/`;
  - `modo-historia` en `https://aaparisi07.github.io/plata-o-lloro/historia/`.
- Se despliega al hacer push a cualquiera de las dos ramas. En la build de la rama, `base` de Vite = `/plata-o-lloro/historia/`.
- Los guardados (`localStorage`) de la versión de prueba llevan otro prefijo (`pol-historia-`), para no pisar los récords ni el álbum de la versión normal.

---

## 1. Estructura general
- **Pantalla de inicio:** se añade un tercer modo, **HISTORIA**, junto a LA NOCHE y MINIJUEGOS.
- **Mapa de España (hub):** un mapa pixel art de España con chinchetas en los sitios de los viajes. Cada chincheta tiene nombre, fecha, quién fue y su estado: **bloqueado** (candado), **disponible** o **completado** (con las estrellas conseguidas).
  - Capítulos previstos: **Asturias**, **País Vasco**, **Cullera (Zevra)**, **Gandía (Nochevieja)**, **Benidorm 21k** y **Granadella**.
  - **Breslavia** sale fuera del mapa, con un avión y "Próximamente".
- **Orden:** al empezar solo está disponible **Asturias**. Cada capítulo completado desbloquea el siguiente.
- **Guardado:** progreso por capítulo y por día en `localStorage`. Se puede salir y volver al último día empezado.

### 1.1 Plantilla de un capítulo
- **El equipo:** solo los que fueron al viaje.
  - Eliges con quién juegas de entre ellos. Los demás te siguen en fila.
  - Las parejas que no son jugables (Erika, Sonia, Irene…) van como NPCs acompañantes.
- **El organizador (HUD de Alex):** una lista de tareas del día, estilo "planning pa tontos", visible en el móvil y como chuleta en pantalla. Se van tachando.
- **Por días:** el capítulo se divide en días, según el planning real del viaje. Cada día tiene su mapa (o zona) y de 1 a 3 actividades, y al acabarlas se pasa al siguiente con una pantalla de "Día X".
- **Tricount:** en vez de la plata, en la historia hay un **saldo del Tricount** del grupo.
  - Se paga cosas (comidas, gasolina, actividades) y algún personaje suma o resta.
  - Al final del capítulo, **"hacer cuentas"**: un minijuego de cuadrar quién paga a quién.
- **Fotos del viaje:** coleccionables escondidos en cada capítulo, tipo "la foto de la playa" o "la foto en el perro de Bilbao". Se ven en un álbum del viaje.
- **Estrellas:** de 1 a 3 por capítulo, según las actividades completadas y las fotos encontradas.
- **Minijuegos nuevos:** cada minijuego nuevo que salga en un capítulo se desbloquea también en el modo MINIJUEGOS.
- **Reglas de contenido:** las de siempre (CLAUDE.md). En los viajes **no salen** lesiones, golpes, medicación ni temas de salud de nadie.

---

## 2. CAPÍTULO 1: ASTURIAS (abril de 2025)

**Equipo:** Alex, Alvarito, Cis, Juan, Villa, Gregor, Joseja y Félix. **Acompañan:** Erika y Sonia.
**Casa:** casa rural, con barbacoa, billar, ping-pong y juegos en el piso de arriba.

### Día 0: Valencia, 03:45 en Los Arcos
- **Prólogo en el chat:**
  - Joseja sale del grupo, y luego: "Hola otra vez, hijos de perra." Alex: "Señores, señora, Erika y 🐷, tenemos de nuevo a Joseph."
  - Alex: "Hostia, ¿ninguno tiene dudas? Miedo me dais."
- **Reunir a todos en Los Arcos antes de las 03:45** (reloj en pantalla, mapa de Marxalenes de noche):
  - Juan va a por el coche.
  - Villa "va empalmado".
  - Los fumadores tienen que echar el piti antes: Alex: "Alvarito, fumadores, id a echar el piti ya".
  - Gregor: "Voy al estanco y voy."
- **Repartir los coches:** un puzle de 3 coches (Joseja, Juan y Gregor), con 2 conductores mínimo por coche.
  - Si lo haces a dedo, Cis propone sorteo: "Llamadme lo que queráis, pero yo lo sortearía."
  - Se puede elegir sorteo (al azar) o "a dedo" (tú eliges, y Cis se pica).
  - Coche de Joseja: Erika, Alvarito y Sonia (recogiendo a Sonia en el kebab de enfrente del Arca de Noé).

### Viaje: la caravana (minijuego nuevo)
- Vista desde arriba por la autopista. Hay que **mantener la caravana** de 3 coches sin separarse demasiado, adelantando camiones y aguantando el tráfico.
- **Paradas** cada cierto tramo, para el piti y el Monster de Alvarito ("¿Paramos sobre esta hora?"). La primera es larga, para desayunar.
- **La rotonda de Zaragoza:** un cruce donde es fácil equivocarse y dar la vuelta entera. Gregor: "Disfrutemos la rotonda de Zaragoza."
- **Peajes:** "Apuntadlo para todos", y se suma al Tricount.
- Hay que llegar a comer a las 15:00 a la Taberna Camperu. Si se llega tarde, menos estrellas.

### Día 1, lunes: llegada
- **Compra general** con la lista de Alex: leche sin lactosa, Colacao o Nesquik (sale votación), sal normal y gorda, careta y morro, aceite, patatas congeladas, bolsas de basura y pan de bocadillo.
  - Encontrar cada cosa en los pasillos del súper contra reloj.
  - Juan pregunta "¿jabón allí no hay?".
- **Cena de chuletón en la barbacoa:** minijuego de fuego, reutilizando el de la paella, con puntos de la carne.
  - Alex: "Porfa, ayudad con las patatas, que a las brasas no les queda mucho."
- **Noche en casa, libre:** billar, ping-pong y futbolín. Juan: "¿Cuál es la contraseña del wifi?"

### Día 2, martes: descenso del Sella (minijuego nuevo)
- **Antes:** neopreno y cangrejeras. Juan reparte escarpines "que tengo de sobra en el chalet". Alex: "Voy a ser Ned Flanders."
- **Canoa de 2 por el río:**
  - Hay que remar alternando ◀ ▶ con ritmo y esquivar piedras, ramas y otras canoas.
  - En los rápidos hay que mantener el equilibrio.
  - Si vuelcas, al agua: "¡Al agua!".
- **El compañero de canoa** se elige al empezar, y cada uno rema a su manera:
  - Félix rema a medias.
  - Villa se pone a hacer fotos.
  - Gregor, con calma.
- **A mitad del descenso,** parada para el bocadillo de embutido hecho la noche anterior.

### Día 3, miércoles: pueblos de la costa
- **Ruta de pueblos:** Luarca, Cudillero y Luanco, y comida de pinchos en Gijón. Juan: "Cudillero está muy chulo, aunque creo que se quemó." Y luego: "Vale, nada."
- **En Gijón, minijuego de escanciar sidra:**
  - Brazo arriba y vaso abajo: hay que soltar el chorro en el momento justo para que rompa en el borde del vaso.
  - Erika: "Hay que ir conforme a la cultura de donde vas. Un poco de respeto y educación."
- **Foto de la playa:** "Hemos visto la playa."

### Día 4, jueves: alpacas o museo de Alonso
- **Votación**, como la real: Alpacas a las 17:00 (8 plazas) o Museo de Fernando Alonso.
  - Juan y Cis van siempre al museo: "Cita romántica en el museo de Alonso. No vas a tener una mejor cita en tu vida."
  - Según lo que elijas, juegas una de las dos:
- **Alpacas:** darles de comer y sacarte la foto sin que te escupan. Erika lo ha pagado: "Invita Erika a las alpacas, Félix, tranqui."
- **Museo de Alonso:** un recorrido con Juan, que lo quiere ver "tranquilamente, sin prisas". Es un minijuego de paciencia: aguantar sus explicaciones sin bostezar.
- **Karting:** Félix: "Ya tenemos plan para el jueves: el karting que acabamos de pasar". Es una carrera que reutiliza el motor del Mario Kart, sin flotador.
- **Noche: torneo de truc** para "revalidar el título de campeones" (Alex y Juan), con el motor de truc de siempre.

### Día 5, viernes: Cangas de Onís
- **Cachopo:** en el sitio de Juan no hay reservas: "Es por orden de llegada, y somos 10…". Hay que llegar antes que otros grupos, una carrera corta por el pueblo.
- **Cena en casa:** el pollo al curry de Alvarito ("Yo un día quiero hacer pollo al curry, ¿quién quiere?"), en un minijuego de cocina corto.
- **Recoger la casa:**
  - Alex: "Bajaos la basura, que está en la cocina."
  - "Igual alguno se ha pensado que deja el vaso en la cocina y por magia se mete en el lavavajillas y sale limpio."

### Día 6, sábado: vuelta, con parada en Bilbao
- **Pinchos en Bilbao a las 12:30.** Erika: "Visualizando la croqueta."
- **Vuelta en caravana**, el mismo minijuego del viaje de ida, con sus gags:
  - Juan cuenta la autonomía: "Nos quedan 300 km… 204… 143."
  - Félix pica a Alex y Alex lo echa del grupo ("Otro más a la calle. ¿Algún voluntario más?"). Luego los vuelve a meter, y Juan pregunta: "¿Es el grupo para el viaje de Asturias? ¿Cuándo es?"
  - Paradas: "¿Piti, pausa y Monster?"
- **Final: hacer cuentas del Tricount.**
  - Félix: "Pero ¿cómo coño sabe la aplicación que yo te he hecho un bizum a ti?"
  - Juan: "¿Lo del Tricount cuándo hacemos cuentas?"
  - Pantalla final: "2.200 km hemos hecho en el viaje", con las estrellas y el álbum de fotos del viaje.

### Fotos coleccionables (8)
La caravana en la gasolinera, el chuletón, el grupo en neopreno, la playa de Cudillero, el vaso de sidra, una alpaca, el cachopo y la foto de grupo final.

---

## 3. Siguientes capítulos (resumen, se detallan más adelante)
- **País Vasco (Semana Santa 2024):**
  - Salida a las 05:45 de Los Arcos ("tenemos que ser un reloj suizo") y Juan que no llega.
  - Parada en la carnicería y casa rural cerca de San Sebastián.
  - Pintxos en San Sebastián y en Bilbao (Sorginzulo), el Monte Igueldo y las rocas.
  - San Mamés, con Juan: "¿Y si vemos el estadio del Eibar?"
  - Buscar el mando de la tele, que aparece debajo del sofá.
- **Cullera, el Zevra (julio 2026):**
  - Ra organiza con encuestas para todo, y el sorteo de conductores.
  - Compra en el Family Cash de Museros, con las 3 botellas de Jäger.
  - Tinto o cerveza.
  - Encontrar al grupo dentro del festival ("el autobús de la izquierda", "el castillo rosa").
  - El bañador de Villa olvidado en el tendedero.
- **Gandía, Nochevieja de 2022:**
  - Alex buscando piso: opciones que cambian de precio, cancelaciones y "no se admiten grupos de menores de 30".
  - Falkata y la porra de "¿quién pota primero?".
- **Benidorm 21k:** la media maratón real, con la cuesta, y churros y chocolate en casa de Irene.
- **Granadella:** el que llega el último a Los Arcos paga los helados, la cala y el kayak.
- **Breslavia:** después del viaje real. Buscar los enanos por la ciudad, la mochila de Ryanair (minijuego tipo Tetris) y el frío.

---

## 4. Qué hacer en esta primera tanda (solo en la rama)
1. Crear la rama `modo-historia` desde `main` y montar el despliegue doble (punto 0).
2. Modo HISTORIA en la pantalla de inicio, el mapa de España con las chinchetas y el guardado de progreso.
3. La plantilla de capítulo: equipo, organizador, días, Tricount, fotos y estrellas.
4. El **capítulo de Asturias** completo, con sus minijuegos nuevos: **caravana**, **descenso del Sella** y **escanciar sidra**. Las alpacas, el museo, el cachopo y el pollo al curry pueden ser simples.
5. Mapas: casa rural, río, pueblo de costa (que sirve para los tres pueblos y Gijón), Cangas y Bilbao, en tiles provisionales.
