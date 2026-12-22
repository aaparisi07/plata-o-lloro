# Fase 3: mapa en 4 zonas, final con Las Rondas y ajustes de truc y futbolín

Si algo choca con docs anteriores (GDD, fase2, minijuegos), manda este documento.

---

## 1. Pantalla en el móvil
- En vertical: **50% de la altura para el juego y 50% para los mandos**. La pantalla de juego se escala para ocupar todo el ancho disponible.
- Los mandos se centran en su mitad, sin hueco negro abajo.

---

## 2. Mapa: 4 zonas

- Son 4 mapas en fila. Se pasa de uno a otro **saliendo por el borde izquierdo o derecho**, con un fundido corto y el nombre de la zona arriba.
- **Rótulos de los sitios:** bájalos a media fachada del edificio, con fondo oscuro detrás, para que se lean siempre.
- El reloj y las horas de llegada siguen igual. Javi sigue apareciendo a las 23:30, o al tener 5 reclutados, ahora en la falla.

| Zona | Sitios | Personajes | NPCs |
|---|---|---|---|
| **1. Chalet de Juan** | Chalet con piscina y mesa de terraza | Juan, solo, en la terraza | — |
| **2. Bares** | Teu Lloc, Bar Santi, Chino Carpa, Rioja, Tkedas | Joseja (Teu Lloc; sigue escondiéndose 3 veces, ahora por casillas de cualquier zona). Alvarito sentado (Chino Carpa). Ra (Tkedas). Villa (Rioja). Félix y Gregor con el i20 (Bar Santi, desde las 22:00). | Erika (Chino Carpa, **ofrece truc**). CAMARERA (Chino Carpa): "Hola, mi amol". Fu (Rioja, mismo mensaje, ya no ofrece truc). SANTI, camarero del Bar Santi: "¿Quiele Whisky?" (texto provisional, lo cambia Alex). |
| **3. Falla Portugal-Fragata** | Casal de la falla con su plaza peatonal (el futbolín de la "carpa" está dentro), estanco, Friend's y la explanada con el escudo | Alex, Javi (aparece aquí) y Cis (desde las 22:00) | BORJA, calvo y muy grande: "¿Quieres cositas? Tengo cositas para ti". **Ofrece futbolín.** |
| **4. Cedro** | Club de la Birra y el parque | — | El Club de la Birra no tiene a nadie dentro. SAM está en la puerta del Friend's, que con los gráficos nuevos pasa a la zona de la falla: "Amego, ¿quiere shisha?". |

- **Se quitan:** el Szaciro (ahora es el Bar Santi), el CAMARERO del Tkedas, el FALLERO y **Juan versión Valencia**. Si juegas con Alex, su misión es la normal.
- El sprite de Borja es grande, unas 1,5 veces el de los demás.
- Las misiones y combates de cada personaje no cambian; solo cambia dónde están.

---

## 3. Final nuevo

El final antiguo desaparece: el de las 02:00 con 4 finales, y Chino Carpa contra Cedro. El nuevo flujo es este:

1. **Junta a todos los que puedas.**
2. **Elige bar.** Cuando ya no queda nadie por reclutar, o al llegar las 02:00, sale en el móvil la votación "¿A dónde vamos?". Aparecen todos los bares: Teu Lloc, Bar Santi, Chino Carpa, Rioja, Tkedas, Falla, Friends y Club de la Birra. Lo eliges tú y cada amigo suelta una frase sobre el bar elegido.
3. **Ve a la puerta.** El grupo te sigue en fila. Al llegar a la puerta del bar elegido, entráis todos.
4. **Las Rondas.** Se juega con todos los reclutados más tú, de 2 a 10 jugadores. El resultado decide el final:
   - **Ganas tú:** final bueno. Lo celebra el chat y sale "Plata".
   - **Gana otro:** final malo. "Lloro", y el ganador vacila en el chat.
   - **Juegas solo** porque no has reclutado a nadie: final "Te vas a casa solo", sin minijuego.

---

## 4. Truc (cambios)

- **Dónde:** solo en el Chino Carpa, hablando con **Erika**. Se quitan el Tkedas y la carpa como sitios de truc.
- **Quién responde las apuestas:** puede responder cualquiera de la pareja.
  - En tu pareja respondes tú, salvo que la regla forced de tu compañero le obligue. Por ejemplo, Villa: "¡Quiero! Por los jajas", antes de que contestes.
  - En una pareja de la máquina responde el que tenga mejor mano, respetando las reglas forced de los dos.
- **Marcador de bazas** durante la mano: 1-0, 0-1, 1-1, P-1… Recuerda las reglas de pardas:
  - si la primera es parda, gana quien gane la segunda;
  - si la primera la gana alguien y luego hay parda, se la lleva quien ganó la primera.
- **Resumen al acabar cada mano:**
  - "Truc: pareja X (+n piedras)";
  - "Envit: pareja X (+n piedras)";
  - el envit de los 4 jugadores, enseñando cartas.
- **Trampa:** en el resumen aparece el botón **"Sumarme 3 piedras"**, que se puede usar en todas las manos.
  - 20%: no te pillan y sumas +3 a tu pareja.
  - 80%: te pillan ("¡Tramposo!"). No sumas nada y **la mano siguiente te tocan tres cuatros**.
  - La máquina nunca hace trampa.

---

## 5. Futbolín (cambios)

- **Dónde:** en la falla, hablando con **Borja**.
- **Jugadores:** A1 y P1 son tu pareja (delantero y portero) y A2 y P2 la rival. Tú controlas a uno, el que elijas; la máquina lleva a tu compañero.

**Flujo** (simétrico para el otro equipo):

| Situación | Qué pasa |
|---|---|
| Saque inicial | Lo hace el portero de un equipo al azar, que puede chutar o pasar. |
| A1 chuta y marca | +1 gol. Saca P2, que puede chutar o pasar a A2. |
| A1 chuta y falla | Bola para P2, que **solo puede chutar**. |
| P1 chuta y marca | **+2 goles** (vale doble). Saca P2, que puede chutar o pasar. |
| P1 chuta y falla | Bola para P2, que solo puede chutar. |
| P1 pasa a A1 | Llega el 75% de las veces y A1 chuta. Si no llega, la bola es de A2, que chuta. |

- **% de gol del portero:** la mitad de su `chute`. Juan de portero: 40% fijo.
- **Barra de timing:** al chutar con tu jugador. Si eres portero y te chutan, barra de parada.
- **Fin:** 7 bolas, y una bola se acaba al marcar un gol, sea simple o doble. Gana quien llegue a 4. No hay empate posible, así que **se quitan la muerte súbita y el límite de 4 chutes por bola**.
- **Molinillo:** se mantiene.

---

## 6. LAS RONDAS (minijuego final)

### 6.1 Reglas
- **Baraja:** española de 48 cartas (1-12 de los 4 palos) más **2 comodines**, 50 cartas en total.
- **Orden, de menor a mayor:** 2 < 3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < 11 < 12 < as < comodín. Los palos no importan.
- **Empate en una baza** (dos cartas iguales): gana la que se echó **primero**.
- **Vidas:** cada jugador empieza con **2 vidas**; con 0 vidas queda eliminado. Gana el último que queda vivo.
- **Ciclo de repartos:** 5, 4, 3, 2 y 1 cartas, y vuelta a empezar con 5. Siempre es así, queden los jugadores que queden.

**En cada reparto:**
1. **Apuestas.** Cada jugador dice cuántas bazas va a ganar.
   - Habla primero el "abridor" y luego los demás en orden.
   - **El último en hablar no puede decir la cifra que haría que la suma de apuestas sea igual al número de bazas.**
2. **Bazas.** Hay tantas como cartas en la mano.
   - **Cada baza la abre un jugador distinto, por turnos:** la 1.ª el abridor, la 2.ª el siguiente… aunque haya ganado otro.
   - Cada uno echa una carta y la más alta se lleva la baza.
3. **Recuento.** Quien **no acierte exactamente** su apuesta, por arriba o por abajo, pierde 1 vida.
4. **Rotación.** El abridor del siguiente reparto es el siguiente jugador vivo.

**Reparto de 1 carta ("la de la frente"):**
- Cada jugador se pone la carta en la frente: **ve las de los demás pero no la suya**.
- En pantalla, la tuya sale boca abajo y las de los demás boca arriba.
- Por orden, cada uno dice **"GANO"** o **"PIERDO"**. Aquí **no hay restricción para el último**.
- Se descubren todas y gana la más alta. Si hay empate, gana la del jugador que habló antes.
- Quien falle su predicción pierde 1 vida.

**Casos especiales:**
- **Si todos los que quedan pierden su última vida a la vez**, no se elimina a nadie: recuperan 1 vida y se repite el reparto.
- **Si te eliminan a ti**, la partida se **simula hasta el final** a velocidad rápida, con un botón para acelerar, para ver quién gana. El final es el malo.

### 6.2 Manías
Se aplican a la máquina y **también al jugador** si lleva a ese personaje: las opciones prohibidas salen en gris, con la frase del personaje.

| Personaje | Manía (obligatoria) |
|---|---|
| **Félix** | Apuesta un número al azar (dentro de lo permitido) y echa cartas al azar. En la frente, dice "GANO" o "PIERDO" al azar. |
| **Juan, Villa, Cis** | Se fastidian entre ellos. Si otro de estos tres va ganando una baza que necesita y yo puedo superarla, **estoy obligado a superarla** con mi carta más alta, aunque me perjudique. Ejemplo: Cis echa un as y Villa tiene comodín y 8. Villa está obligado a echar el comodín. |
| **Ra, Alex, Alvarito** | Juegan a ganar 0. Apuestan **tantas bazas como reyes (12), ases y comodines tengan**; si no tienen, apuestan 0. Si esa cifra está prohibida por ser los últimos, dicen la más cercana permitida, primero por arriba. Echan siempre la carta más alta que no gane la baza; si todas ganan, la más baja. En la frente, siempre dicen "PIERDO". |
| **Javi** | Inconsciente. Cuando ya no necesita ganar más bazas, porque apostó 0 o ya ha cumplido, echa un **6 o un 7** si lo tiene (si no, la carta mediana de su mano) en lugar de la más baja. |
| **Gregor** | Calma: piensa 1,8 s y juega con la IA lógica, sin errores. |
| **Joseja** | Distraído con el bebé: el 25% de las veces echa una carta al azar ("Perdón, estaba mirando al bebé"). Si no, juega con la IA lógica. |

**IA lógica:**
- **Apuesta:** cuenta las cartas que probablemente ganan. Un as o un comodín seguro; un 12 o un 11 según el número de jugadores.
- **Juego:** si necesita bazas, intenta ganar con la carta justa; si no, echa la más alta que no gane.
- **En la frente:** dice "GANO" si su carta tiene más de un 50% de probabilidad de ser la más alta, calculado con las cartas que ve.

### 6.3 Pantalla
- Las manos de los jugadores van en círculo, con nombre, vidas (❤ en píxeles) y "apuesta / ganadas".
- Tus cartas van abajo. Cartas como en el truc, con un diseño especial para el comodín.
- Al final de cada reparto sale un resumen de quién pierde vida, y el chat del grupo comenta las eliminaciones.

### 6.4 Simulación
- Añade `npm run sim -- rondas`: 1000 partidas con jugadores al azar, de 3 a 10.
- Saca una tabla con el % de victorias por personaje.
- Lo esperado: Félix último y Gregor arriba.
