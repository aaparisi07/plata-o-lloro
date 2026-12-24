# Pendientes de la noche (para el prompt de después del pulido)
Apuntados por Alex. Se pasan juntos al chat de la Noche cuando acabe `docs/prompt-pulido-noche.md`.

- ✅ **Equilibrio de combate (24/12):** hecho. Cada rival en su franja y la noche entera, sobre el 40%. Tablas en `docs/GDD.md > Equilibrio`.
- ✅ **Friend's a El Cedro (24/12):** hecho. Está al lado del Club de la Birra, con Sam en la puerta y tres pistas (Joseja, Javi y el césped de Juan, según quién falte). En la falla, en su sitio, una placita. **Falta cambiarlo en la guía del PDF.**
- ✅ **Ver bien por dónde se cambia de zona (24/12):** hecho. Señales azules con flecha en cada salida, flechas amarillas en el suelo del borde y el nombre de la zona en el HUD.
- ✅ **El lobo (24/12):** hecho (`src/scenes/loboWorld.js`). Para que la noche siga saliendo en torno al 40 % de las veces, perder un combate gasta 12 minutos en vez de 15. Queda para más adelante el cameo en la Aventura. El diseño: un señor cascarrabias que va siempre con un carro de la compra lleno de cosas y no para de insultar. Es un personaje del juego: sin nombre real ni nada que lo identifique fuera del grupo, y la gracia es lo pesado y gruñón que es con el piti, nunca su situación.
  - **Muñeco:** `sprites/personajes48/lobo.png`, 144×192, fotogramas de 48×48 (para que quepa el carro), filas abajo/izquierda/derecha/arriba, 3 pasos. El carro va siempre delante, en la dirección en que anda.
  - **Dónde:** su sitio es al lado del Chino Carpa (Los bares). Desde las 23:00 ronda: sale de su sitio, da vueltas por Los bares y a veces cambia de zona, y vuelve. Antes de verlo, se oye el carro (un sonido de ruedas y chatarra) y algún grito suelto en un bocadillo.
  - **Si te ve** (a unas 4 casillas, en línea, como los entrenadores), va a por ti, un poco más lento que tú: te puedes escapar si estás atento. Los que te siguen le estorban (no se le pueden atravesar a él). Si te pierde de vista unos segundos, se rinde y vuelve a su ronda con un insulto.
  - **Si te alcanza:** si llevas tabaco, le das un piti (gastas uno) y se va contento; te deja en paz 45 minutos de reloj. Si no llevas, te suelta la bronca y pierdes 15 minutos de reloj (en balance.json). No es un combate.
  - **Hablarle tú** con A: si llevas tabaco, se lo das igual y suelta una frase buena; si no, bronca, pero sin perder tiempo.
  - **Frases** (en npcs.json, para que Alex las cambie):
    - Gritos sueltos mientras ronda: «¡GAÑÁN!», «¡Mamarracho!», «¿Qué miras, desgraciao?», «¡Fuera de mi acera!», «¡Esto antes era un barrio decente!», «¡Tu padre en bicicleta!», «¡A la cola, que el carro va primero!».
    - Cuando te ve: «¡EH, TÚ! ¡VEN AQUÍ!», «¡Ese tiene cara de llevar tabaco!», «¡No corras, que te veo!».
    - Si le das un piti: «Así me gusta, chaval. Eres de los buenos.», «Mira, tú puedes pasar. Los demás, ni hablar.», «Este te lo guardo en el carro, que está muy bueno.».
    - Si no llevas: «¿Que no llevas? ¿Y pa qué sales de casa, gañán?», «Sin piti no se pasa. Esto es una aduana.», «Pues ahora te quedas aquí escuchándome un rato.» (y pierdes los 15 min).
    - Si te escapas: «¡Corre, corre, que ya te pillaré!», «¡La próxima vez me traes dos!».
  - **Con el mechero:** si llevas mechero y tabaco, además le enciendes el piti y te deja en paz el resto de la noche.
  - El chat del grupo avisa la primera vez que sale («Cuidado, que ha salido el lobo con el carro»).
  - Más adelante, si hace falta, que salga también en la Aventura como cameo.
- ✅ **El césped de Juan (24/12):** hecho. Césped a rayas con bordillo y carteles; Juan viene corriendo y empiezas con 8 de Paciencia menos.
- ✅ **La camarera del Chino Carpa (24/12):** hecho. Pregunta por Pichanueva y, si Villa va contigo o eres él, le contesta con una rima (4 distintas).
- ✅ **Mensajes de combate demasiado rápidos (24/12, un amigo):** hecho. De serie, cada mensaje espera a la A. El «Texto rápido» se enciende en las opciones del móvil o en la pausa del combate (B), y va a 1,5 s más 50 ms por letra.

# La noche de ellas (idea, 24/12)
- Modo nuevo con el mismo motor, pero **con otra misión**: **rescatar a los chicos**. Los chicos están por el barrio perdidos, tirados o metidos en líos, y ellas tienen que ir recogiéndolos uno a uno antes de una hora límite. Es la noche de ellos vista al revés: los chicos son los "rivales".
- Pendiente de Alex: quiénes son ellas, dónde salen, cómo es cada una (manías, frases, piques), a qué juegan y las fotos de combate. Que alguna de ellas revise los textos.
