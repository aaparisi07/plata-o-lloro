# Gráficos de la Aventura y sonido en la noche

Solo cambia lo visual y el sonido; mecánicas, textos y equilibrio son los mismos.

## Archivos (copiados de modo-historia)
public/assets/: sprites/personajes32/, espaldas/, entrenadores/, ui/kit/, ui/emotes/, anim/, efectos/, audio/aventura/.
`sprites/personajes32/noche.json` dice qué hoja usa cada id; vite.config.js lo da como `virtual:noche` (solo con los ficheros que existen).

## Mapa
- Hoja de 32×32 (3 columnas × 4 filas, el mismo orden que antes) para los ids de noche.json; el resto sigue con la suya. Los pies en la casilla, como siempre.
- Joseja: la hoja nueva ya lleva el carrito; el carrito suelto se sigue creando (ocupa la casilla de delante) pero no se pinta.
- `!` (ui/emotes/emote_exclamacion) cuando un rival te para (antes de su diálogo), cuando Joseja te ve y cuando aparece Javi.
- anim/hierba_pisada al pisar césped; anim/puerta al entrar en el bar del final.

## Combate
- Rival: entrenadores/<frente>; tu amigo: espaldas/<id>. Bajan 2 px (los nuevos tienen 2 px vacíos bajo los pies). La foto real, si la hay, sigue mandando (hoy hay foto de los 10 jugables, así que los sprites nuevos se ven con Marz o si se quita una foto).
- efectos/<tipo> al pegar (data/audio.json → efectosAtaque): tus ataques por su efecto, los del rival por rival; curar/subir_stat/bajar_stat sueltos.

## Diálogos
- Retrato: el sprite de frente del que habla (por su nombre: "FÉLIX" → felix), a la derecha detrás de la caja. Con retrato, las opciones cortas van a la izquierda; las largas ocupan el ancho y lo esconden.
- Etiqueta del nombre: fondo #0b1033 liso con filete claro, nombre en blanco con contorno, 4 px de margen o más.

## Sonido (systems/audio.js, data/audio.json)
- Los temas se bajan por detrás tras el título (en Boot solo van efectos y jingles, ~0,6 MB).
- Un tema por escena: título/selección → titulo; mapa → marxalenes (bares, falla, cedro) o ruta (chalet); con Javi suelto en tu zona o yendo al bar del final → team_visto; combates → combate_entrenador, y combate_lider contra Alex, Javi y Alvarito; ganar → victoria hasta cerrar la caja; Las Rondas, truc, futbolín y estanco → centro; final bueno → crema; los otros finales → jingle_derrota.
- Efectos de sfx/ en cursor, elegir, choque (como mucho uno cada 250 ms), golpe/golpe_eficaz, encuentro, exclamación, puerta…; fanfarria → jingle_medalla.
- Volumen: en el móvil, el altavoz de la barra de estado (pestaña a la derecha de ÁLBUM): A para cambiar, ◀ ▶ el volumen. Se guarda en localStorage (`pol-volumen`). En iPhone suena tras el primer toque (Phaser desbloquea el audio y se vuelve a poner el tema).
