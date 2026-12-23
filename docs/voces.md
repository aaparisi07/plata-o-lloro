# Voces del modo noche (src/data/voces.json)

Frases de los 10 jugables según el momento, para que cada uno suene a sí mismo. Aún no se usan en el juego: es contenido listo para engancharlo.

Claves por personaje (cada una es una lista; se elige una al azar):
- `saludo`: al encontrarlo por el mapa.
- `reclutar`: cuando se une a la noche.
- `equipo`: al sacarlo con EQUIPO.
- `combate_inicio`, `combate_gana`, `combate_pierde`.
- `mini_gana`, `mini_pierde`: al acabar un minijuego en el que juega.
- `esperando`: si el jugador está quieto un rato con él en el equipo.
- `pique`: frase a otro del grupo (la clave es el id del otro); sale de vez en cuando al andar si los dos van en el equipo, como los diálogos de banter.json.

Cómo engancharlo (para Code): en globo encima del personaje (como los piques del futbolín) o en la caja de diálogo, sin parar el juego salvo en saludo y reclutar. No repetir la misma frase dos veces seguidas.
