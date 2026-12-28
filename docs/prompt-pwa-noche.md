Eres la sesión de la Noche: trabajas solo en la rama `main` (desplegada en la raíz). Antes de nada, `git pull --rebase` y lee CLAUDE.md.

Primero, tres decisiones sobre la tanda anterior (QA_NOCHE_3):
- «¿Quiele Whisky?» de Santi y «HUMONNOS» del estanco están así a propósito: no los toques.
- He cambiado la regla de contenido de CLAUDE.md: las bromas sobre el curro de Cis en el hospital sí valen. Vuelve a poner su frase original del chat de las 22:00, «Salgo del hospi. 12 horas hoy. De aquí a la falla, sin pasar por casa», y deja su especial «Mis horas hospi» y las respuestas de los demás como están.

## Tarea: convertir la Noche en una app instalable (PWA)

Queremos que mis amigos instalen el juego en el móvil desde el enlace (Android: «Instalar app»; iPhone: Compartir → «Añadir a pantalla de inicio»), con su icono, a pantalla completa y jugable sin conexión después de la primera carga. Nada de tiendas de apps.

Habrá **dos apps separadas**: esta, «Plata o lloro» (la Noche y los minijuegos, en la raíz), y otra, «Plata o lloro: la Aventura», que hará la otra sesión en `/historia/`. Las dos se despliegan en el mismo GitHub Pages (mira `.github/workflows/deploy.yml`), así que:
- **Tu service worker no debe tocar nada de `/historia/`**: cualquier petición bajo `/plata-o-lloro/historia/` pasa directa a la red, sin cachearla ni responderla tú. La Aventura ya tiene su propio service worker con su scope.
- Tu manifiesto tiene `scope` y `start_url` en la raíz, y su `id` propio, distinto del de la Aventura.

Qué hay que hacer:
1. **Manifiesto** (`manifest.webmanifest`): nombre «Plata o lloro», nombre corto «Plata o lloro», `display: standalone` (o `fullscreen` si va bien en iPhone y Android), `orientation: portrait`, colores de fondo y tema del juego, e iconos. Enlázalo en el `index.html` con las etiquetas que necesita iOS (`apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `theme-color`). Respeta `base` de Vite.
2. **Iconos**: 192×192, 512×512, uno `maskable` de 512 con margen de seguridad y el `apple-touch-icon` de 180×180. Hazlos a partir del logo o del título del juego que ya hay en `public/assets`, en pixel art nítido (sin suavizar). Si no hay nada que quede bien, haz uno provisional con los colores del juego y dímelo: le pediré uno a Copilot.
3. **Service worker sin conexión**:
   - En la instalación precachea todo lo que genera `npm run build` (HTML, JS, CSS, JSON de datos, sprites, mapas, audio, fotos). Genera la lista en el build, con un número de versión, no a mano.
   - Estrategia: los ficheros con hash, cache-first; el `index.html`, red primero con caída a caché.
   - Al cambiar de versión, borra las cachés viejas de la Noche (nunca las de la Aventura).
4. **Aviso de versión nueva**: cuando haya una versión nueva descargada, un aviso en la pantalla de título: «Hay versión nueva. A: actualizar». Al aceptarlo, se activa y recarga. Nunca recargar a mitad de una noche o de un minijuego.
5. **Exportar / importar partida**, en un menú de ajustes o en el título:
   - En iPhone, la app instalada guarda sus datos aparte de Safari, así que quien tenga una partida en Safari la pierde al instalar.
   - «Exportar» genera un código de texto con la partida de la noche, los récords, el álbum de cromos y los ajustes. Que se pueda copiar con un toque y pegar en WhatsApp.
   - «Importar» lo pega y lo carga, con confirmación de que sustituye lo que hay.
   - Valida el código: si está mal, mensaje claro y no se toca nada.
   - No metas en el código nada que no sea del juego.
6. **Aviso para instalar**, una sola vez y que se pueda cerrar: en Android, botón «Instalar» con el evento `beforeinstallprompt`; en iPhone con Safari, una tarjeta con «Compartir → Añadir a pantalla de inicio». No sale si ya está instalada.
7. **Guardado persistente**: pide `navigator.storage.persist()` al instalar o al guardar por primera vez.
8. **Pantalla completa**: comprueba que `sinZoom.js`, la cruceta y los botones A/B siguen funcionando en modo standalone, con el notch y la barra de gestos (`safe-area-inset`). Comprueba también que el audio arranca con el primer toque.

Pruebas (en `scripts/pruebas/`, con Playwright):
- El manifiesto es válido e instalable (Chrome lo marca así).
- Tras la primera carga, cortando la red, el juego arranca y se puede jugar una noche entera y un minijuego.
- Con el service worker activo, `/historia/` sigue cargando su propia app y no sale de tu caché.
- Exportar y luego importar en un perfil limpio deja la misma partida y los mismos récords.
- Con una versión nueva, sale el aviso y al aceptarlo se actualiza.

Commits pequeños en español, `git pull --rebase` y push.

Al terminar:
- Escribe `docs/app-instalable.md` con cómo instalarla en Android y en iPhone, explicado para mis amigos (lo voy a pasar al grupo), y cómo pasar la partida de Safari a la app.
- Añade la lista de cosas que tengo que probar yo en mi móvil.
- Pásame un resumen corto.
