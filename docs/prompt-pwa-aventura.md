Eres la sesión de la Aventura: trabajas solo en la rama `modo-historia` (desplegada en `/historia/`). Antes de nada, `git pull --rebase` y lee CLAUDE.md.

Sobre el `asturias.json` suelto en la raíz que no subiste: bien hecho. No lo subas; bórralo de tu copia local. El bueno es `src/data/historia/asturias.json`.

## Tarea: convertir la Aventura en una app instalable (PWA)

Queremos que mis amigos instalen la Aventura en el móvil desde el enlace de `/historia/` (Android: «Instalar app»; iPhone: Compartir → «Añadir a pantalla de inicio»), con su icono, a pantalla completa y jugable sin conexión después de la primera carga. Nada de tiendas de apps.

Habrá **dos apps separadas**: esta, «Plata o lloro: la Aventura», y la de la Noche, que ya ha hecho la otra sesión en la raíz (mira `docs/app-instalable.md` en `main` para copiar el mismo estilo de avisos y de exportar/importar). Las dos se despliegan en el mismo GitHub Pages (`.github/workflows/deploy.yml`), así que:
- Tu manifiesto y tu service worker tienen `scope` y `start_url` en `/plata-o-lloro/historia/`, y un `id` propio, distinto del de la Noche.
- Tus cachés llevan un prefijo propio (por ejemplo `aventura-`). Nunca borres ni leas las de la Noche.

Ya tienes un service worker de cuando se arregló la carga lenta (atlas). Amplíalo; no lo dupliques.

Qué hay que hacer:
1. **Manifiesto**: nombre «Plata o lloro: la Aventura», nombre corto «La Aventura», `display: standalone` (o `fullscreen` si va bien en iPhone y Android), `orientation: portrait`, colores e iconos. Añade las etiquetas de iOS en el `index.html` (`apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `theme-color`). Respeta `POL_BASE`/`base` de Vite.
2. **Iconos**: 192, 512, uno `maskable` de 512 y el `apple-touch-icon` de 180, en pixel art nítido. Que se distinga del de la Noche a simple vista en la pantalla de inicio: por ejemplo, con un inicial o una Taronja. Si no queda bien con lo que hay en el repo, haz uno provisional y dímelo: le pediré uno a Copilot.
3. **Sin conexión**:
   - Precachea en la instalación todo lo que genera el build: atlas, mapas de Tiled, datos, audio y sprites. Genera la lista en el build, con un número de versión, no a mano.
   - Los ficheros con hash, cache-first; el `index.html`, red primero con caída a caché.
   - Al cambiar de versión, borra solo las cachés viejas de la Aventura.
   - Que la primera carga muestre progreso («Descargando para jugar sin conexión: 63 %») y que se pueda empezar a jugar antes de que termine, si ya es así.
4. **Aviso de versión nueva** en la pantalla de título: «Hay versión nueva. A: actualizar». Nunca recargar a mitad de partida ni de combate.
5. **Exportar / importar partida**, en el móvil del juego o en el título:
   - En iPhone, la app instalada guarda sus datos aparte de Safari, así que quien tenga partida en Safari la perdería al instalar.
   - «Exportar» genera un código de texto con la partida (equipo, Trastero, mochila, medallas, posición, Bichodex, Sala de la fama y ajustes). Que se pueda copiar con un toque y pegar en WhatsApp. Si es muy largo, comprímelo (por ejemplo deflate + base64).
   - «Importar» lo pega y lo carga, con confirmación de que sustituye la partida actual. La partida actual queda como copia, igual que al cargar un `?tramo`.
   - Valida el código: si está mal o es de otra versión que no se pueda leer, mensaje claro y no se toca nada.
6. **Aviso para instalar**, una vez y que se pueda cerrar: botón «Instalar» en Android (`beforeinstallprompt`) y tarjeta con «Compartir → Añadir a pantalla de inicio» en iPhone con Safari. No sale si ya está instalada.
7. **Guardado persistente**: pide `navigator.storage.persist()` al guardar por primera vez.
8. **Pantalla completa**: `sinZoom.js`, la cruceta y A/B siguen funcionando en standalone, con el notch y la barra de gestos (`safe-area-inset`). El audio arranca con el primer toque. `?tramo=N` sigue funcionando.

Pruebas (en `scripts/pruebas/`, con Playwright):
- El manifiesto es instalable.
- Sin red tras la primera carga, se juega desde continuar, se entra en combate, se cambia de mapa y se guarda.
- La Noche de la raíz sigue cargando la suya y tus cachés no la tocan.
- Exportar y luego importar en un perfil limpio deja la misma partida y la misma posición.
- Con una versión nueva sale el aviso, y al aceptarlo se actualiza.
- La batería que ya tienes sigue pasando.

Commits pequeños en español, `git pull --rebase` y push.

Al terminar:
- Añade a `docs/app-instalable.md` (en tu rama, como `docs/aventura-app-instalable.md`) cómo instalar la Aventura y pasar la partida de Safari a la app, explicado para mis amigos.
- Añade la lista de cosas que tengo que probar yo en mi móvil.
- Pásame un resumen corto.
