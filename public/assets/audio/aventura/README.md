# Música y sonidos de la Aventura
Chiptune original compuesto para el juego (generado con assets_src/audio/chip.py, songs.py y sfx.py; se puede retocar y regenerar con `python3 assets_src/audio/songs.py` y `sfx.py`). Cada archivo está en .mp3 (para iPhone/Safari) y .ogg: cárgalos en Phaser con los dos (`this.load.audio(key, [ogg, mp3])`).

## Temas (en bucle, sin corte)
| Archivo | Dónde suena |
|---|---|
| titulo | Pantalla de título e intro |
| marxalenes | Marxalenes y pueblos (Benicalap, Burjassot, Paterna, Riba-roja, Mislata, Torrent, Benimaclet) e interiores de casas |
| ruta | Todas las rutas y desvíos |
| combate_salvaje | Combates contra bichos salvajes |
| combate_entrenador | Entrenadores de ruta, de gimnasio y Fredy |
| combate_lider | Líderes de gimnasio, Alto Mando y Javi |
| victoria | Al ganar un combate (hasta cerrar la caja de premio) |
| centro | Centro de curación y estanco |
| team_visto | Cuando aparece el Team Visto, su nave y el Micalet |
| liga | La Liga (pasillos y salas) y el combate contra Alex |
| crema | Escena final de la cremà y créditos |
| evolucion | Pantalla de evolución |
| albufera | Ruta 7, El Saler y la Albufera (sustituye a ruta/marxalenes allí) |
| villa_ritmo | Gimnasio de Villa: 100 bpm exactos, bombo en cada negra desde el tiempo 0 (para sincronizar el puzle de ritmo) |
| mascleta | Gimnasio de Alvarito durante la cuenta atrás |

## Jingles (una vez; pausar el tema de fondo y reanudarlo después)
jingle_medalla, jingle_objeto (objeto del suelo o regalo), jingle_curar (Cis o la madre), jingle_subir_nivel, jingle_captura, jingle_derrota (al perder todos los bichos).

## Efectos (sfx/)
cursor, seleccionar, cancelar, texto (pitido de letras, opcional), golpe, golpe_eficaz, golpe_poco, tiembla (cada temblor de la Taronja), lanzar, abrir_taronja, escapa (sale de la Taronja), huir, choque (contra pared), puerta, bancal (saltar), encuentro (transición a combate), exp (barra de experiencia), bajar_ps, debilitado, curar_item, estado (al quemar/paralizar…), subir_stat, bajar_stat, exclamacion (entrenador te ve), guardar, petardo.

Actos 2 y 3: manguera (chorro de 1,2 s, Juan), avion (pasa en 4 s: valla de la Ruta 5 y despegue), acople (fallo en Villa), ritmo_ok, ritmo_fallo, metronomo, lanzar_cana, picada (¡ha picado!), chapoteo, palanca, pasarela (gira una pasarela de Gregor), pum (explosión de la mascletà), traca (traca final), aviso_franja (franja en rojo), campana (Micalet), notificaciones (las 200 de Javi). Fuente: assets_src/audio/sfx2.py.

Volumen: música al 60 % y efectos al 100 % por defecto; en OPCIONES, deslizador de música y de efectos (guardado con la partida). Respeta que en iPhone el audio solo arranca tras el primer toque (desbloquear el AudioContext en el primer input).
