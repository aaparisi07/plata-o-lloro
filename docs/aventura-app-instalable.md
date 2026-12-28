# «La Aventura» en el móvil, como una app

## Para el grupo

La Aventura está en **https://aaparisi07.github.io/plata-o-lloro/historia/**. Se puede jugar ahí mismo, pero instalada tiene su icono (la naranja sobre fondo azul), se abre a pantalla completa, va directa a la Aventura y funciona sin conexión.

Es una app distinta de la de la Noche (la de la moneda llorando). Puedes tener las dos.

### Android
1. Abre el enlace en **Chrome**.
2. Entra en la Aventura: la primera vez te sale «Ponla en tu móvil» con el botón **Instalar**. Dale.
3. ¿No te sale, o le diste a «Ahora no»? Menú de los tres puntos de Chrome → **Instalar app** (o «Añadir a pantalla de inicio»).

### iPhone
1. Abre el enlace en **Safari**. Si lo abres desde WhatsApp, que sea Safari de verdad y no la ventanita de WhatsApp.
2. Toca **Compartir**, el cuadrado con la flecha hacia arriba. Si no lo ves, está en los tres puntos.
3. Baja y elige **Añadir a pantalla de inicio**.
4. A partir de ahí, ábrela siempre desde el icono.

### Para jugar sin conexión
La primera vez, abre la app con wifi y déjala en el título un minuto. Abajo pone «Descargando para jugar sin conexión: 63 %» y, al acabar, «Lista para jugar sin conexión». Puedes ir jugando mientras tanto. Después ya va en modo avión.

### Si ya tenías partida en Safari (iPhone)
**En iPhone, la app no ve la partida que tenías en Safari: empieza de cero.** Para pasarla:
1. En **Safari**, en el título de la Aventura: **EXPORTAR PARTIDA** → **COPIAR**. También está en el móvil del juego: OPCIONES → Exportar.
2. En la **app**, en el título: **IMPORTAR PARTIDA**, pega el código (empieza por `POLA2`), **IMPORTAR** y di que sí.

Lleva todo: el equipo, el Trastero, la mochila, las medallas, dónde estabas, la Bichodex, la Sala de la fama, las opciones y el volumen. Si en la app ya tenías otra partida, te pregunta antes, y la de antes queda guardada como copia.

También vale para cambiar de móvil: mándate el código por WhatsApp. Si se corta al copiarlo, el juego te lo dice y no toca nada.

En Android no hace falta nada de esto: la app y Chrome comparten partida.

### Cuando haya versión nueva
La app se la baja sola. Al volver al título te dice: «Hay versión nueva. A: actualizar». Nunca se actualiza a mitad de partida ni de un combate, y la partida no se pierde.

## Lo que tiene que probar Alex en su móvil

- [ ] Instalarla en un iPhone (Safari) y en un Android (Chrome). Que el icono de la naranja se vea nítido, sin recortar y con el nombre «La Aventura».
- [ ] En Android, que salga el aviso «Ponla en tu móvil» con **Instalar**, y que no vuelva a salir después ni con la app ya instalada.
- [ ] En iPhone con Safari, que salga la tarjeta de «Compartir → Añadir a pantalla de inicio» una sola vez.
- [ ] Que se abra sin barra del navegador, directa al título de la Aventura, sin que el notch tape nada y sin que la barra de gestos pise la cruceta ni los botones.
- [ ] Que la cruceta y A/B respondan igual que en el navegador, y que no haya zoom con doble toque ni pellizco.
- [ ] Que la música suene con el primer toque, y que siga después de una llamada o de cambiar de app.
- [ ] Ver en el título «Descargando para jugar sin conexión: …%» la primera vez, y luego «Lista para jugar sin conexión».
- [ ] Con la app lista, ponerla en modo avión, cerrarla del todo, abrirla y jugar: continuar, un combate, entrar en un edificio y guardar.
- [ ] En iPhone, pasar una partida de Safari a la app con el código, mandándolo por WhatsApp. Comprobar que salen el mismo equipo, las mismas medallas y el mismo sitio.
- [ ] Pegar un código cortado y ver que dice que está mal sin tocar la partida.
- [ ] Con el siguiente cambio que se suba: que no salga nada a mitad de partida, y que en el título salga «Hay versión nueva. A: actualizar» y se actualice al darle a A.
- [ ] Tener instaladas la Noche y la Aventura en el mismo móvil, y que cada una abra lo suyo.
- [ ] `…/historia/?tramo=3` en el navegador sigue cargando la partida del tramo.

**Las dos apps en el mismo móvil.** La Aventura vive en `/historia/`, que cae dentro de la dirección de la Noche. En Android, si instalas primero la Noche, puede que Chrome no ofrezca instalar la Aventura con el botón. Si pasa, usa el menú de los tres puntos → Instalar app, o instala primero la Aventura. En iPhone no debería haber problema.

## Cómo está hecho

- **Manifiesto** (`public/manifest.webmanifest`):
  - el `id` es propio, `./aventura`, que queda en `/plata-o-lloro/historia/aventura`; la Noche usa `/plata-o-lloro/noche`;
  - `scope` y `start_url` valen `./`, y como el manifiesto está en `/historia/`, quedan ahí con cualquier `POL_BASE`;
  - `display` es `standalone`, no `fullscreen`, porque el iPhone no tiene `fullscreen` y en Android esconde la hora y la batería;
  - `orientation: portrait`.
- **index.html:** el manifiesto, `apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (`black`), `apple-mobile-web-app-title` y `theme-color`, todo con rutas relativas.
- **Iconos** (`public/icons/aventura-*.png`):
  - los dibuja `npm run iconos` (`scripts/iconos_aventura.mjs`) con la Taronja del logo del título (`public/assets/titulo/logo.png`), ampliada por un número entero sin suavizar, sobre el azul de la cinta «LA AVENTURA»;
  - son provisionales hasta que llegue uno hecho a propósito;
  - para cambiarlos, sustituye los PNG por otros con el mismo nombre y tamaño: `aventura-192.png`, `aventura-512.png`, `aventura-maskable-512.png` (lo importante dentro del 80 % central) y `aventura-180.png` (sin transparencia).
- **Service worker** (`scripts/sw.js`; es el de la carga rápida ampliado, no otro):
  - **Lista.** Al acabar el build, `scripts/haz_sw.mjs` escribe `dist/sw.js` con la lista de todo lo que sale del build, con la huella y el tamaño de cada fichero, y la versión: un hash de la lista y del propio service worker.
  - **Lo que no se baja:**
    - los PNG que ya van dentro de un atlas (nunca se piden sueltos), salvo la cruceta y los botones, que pide el CSS;
    - los `.md`, los `.woff` (sí los `.woff2`) y las vistas previas `_*.png`;
    - de audio, solo el formato que suena en ese móvil (`sw.js?audio=ogg|mp3`).

    Son unos 27 MB.
  - **Al instalarse** lo baja todo y comprueba la huella de cada fichero. Primero lo coge de la caché del navegador, que en la primera visita ya lo tiene. Va avisando a la página del progreso, en bytes. Si se corta, la vez siguiente sigue por donde iba. Con una versión nueva solo se baja lo que ha cambiado: lo demás se copia de la caché anterior, cuya lista va en `__lista`.
  - **Al pedir algo:**
    - la página va a la red primero, con 4 s como mucho y caída a lo guardado;
    - lo que está en la lista sale de la caché de su versión, que con la huella en el nombre equivale a cache-first;
    - lo que tiene huella y es de otra versión (una página vieja aún abierta) sale de cualquier caché `aventura-`.
  - **Cachés:** solo `aventura-<versión>`. Al activarse una versión se borran las `aventura-` anteriores y las del service worker viejo de la carga (`pol-fija`, `pol-recursos`, `pol-pagina`, `pol-meta`). Las `noche-app-` no se leen ni se borran, y la Noche tampoco toca nada de `historia/`.
  - **Versión nueva:** se queda esperando y solo entra cuando el título le manda `activar`. La primera instalación y la que sustituye al service worker viejo entran sin preguntar, porque no hay partida que cortar.
- **La página** (`src/systems/avapp.js`):
  - registra el service worker al arrancar, con `updateViaCache: 'none'`;
  - sigue el progreso;
  - busca versión nueva al llegar al título y al volver a la app, como mucho una vez por minuto;
  - lleva el aviso de instalar: `beforeinstallprompt` en Android; en iPhone con Safari, la tarjeta. Sale una vez (`pol-historia-aventura-instalar`) y no sale si ya está instalada.
  - Con la app instalada (`display-mode: standalone`), el juego abre directo en el título de la Aventura (`BootScene`). En el navegador sigue igual, con `?tramo=N` incluido.
- **Título** (`AvTitleScene`): la línea de «sin conexión» encima del menú, la pregunta de versión nueva (solo aquí) y EXPORTAR PARTIDA, que sale cuando hay partida.
- **Código de la partida** (`src/systems/aventura.js`):
  - formato `POLA2z.<datos>.<control>`: JSON `{ formato, partida, volumen }` comprimido con deflate y en base64 con `+` y `-`, sin `_`, `*` ni `~`, que WhatsApp convierte en cursiva, negrita y tachado;
  - se siguen leyendo los códigos viejos (`POL1z.…`) y el archivo `.json` descargado;
  - se revisa entero antes de tocar nada; `CodigoMalo` dice por qué no vale: vacío, no es un código, es de la Noche, cortado, de una versión más nueva o navegador muy antiguo;
  - al importar, la partida de antes queda en `pol-historia-aventura-copia`.
- **Persistencia:** `navigator.storage.persist()` se pide la primera vez que se guarda.
- **Pantalla completa:** `.shell` deja sitio a `safe-area-inset-*` (notch y barra de gestos); `sinZoom.js` y la cruceta siguen igual.
- **Textos:** `ui_aventura.json` → `app`, `titulo.exportar` y `partida.errores`.
- **Pruebas:** `node scripts/pruebas/app_aventura.cjs [noche=<dist de main>] [solo=1,3]`. Lleva un servidor propio que hace de GitHub Pages, con la Noche en la raíz y la Aventura en `/historia/`, y prueba:
  1. que el manifiesto es instalable;
  2. sin red: continuar, combate, otro mapa y guardar;
  3. que la Noche conserva sus cachés y carga la suya;
  4. exportar e importar en un perfil limpio;
  5. el aviso de versión nueva.
