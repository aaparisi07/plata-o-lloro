# «Plata o lloro» en el móvil, como una app

## Para el grupo

El juego está en **https://aaparisi07.github.io/plata-o-lloro/**. Se puede jugar ahí mismo, pero instalado tiene su icono, sale a pantalla completa y va sin conexión.

### Android
1. Abre el enlace en **Chrome**.
2. Pasa la portada: te sale un aviso con el botón **Instalar**. Dale.
3. ¿No te sale? Menú de los tres puntos de Chrome → **Instalar app** (o «Añadir a pantalla de inicio»).

### iPhone
1. Abre el enlace en **Safari** (si lo abres desde WhatsApp, que sea Safari de verdad, no la ventanita de WhatsApp).
2. Toca **Compartir**, el cuadrado con la flecha hacia arriba. Si no lo ves, está en los tres puntos.
3. Baja y elige **Añadir a pantalla de inicio**.
4. Ábrelo siempre desde el icono.

### Para jugar sin conexión
La primera vez, abre la app con wifi y déjala un minuto. En la pantalla de elegir modo, en **AJUSTES**, tiene que poner «Sin conexión: lista».

### Si ya tenías partida
**En iPhone, la app no ve lo que tenías en Safari.** Para pasarlo:
1. En **Safari**: AJUSTES → **Exportar** → **Copiar código**.
2. En la **app**: AJUSTES → **Importar**, pega el código, **Cargar** y **Sí, cargar**.

Lleva la noche a medias, los récords, los cromos y los ajustes. Sustituye lo que haya en la app, así que hazlo antes de ponerte a jugar. También vale para cambiar de móvil: mándate el código por WhatsApp. En Android no hace falta: la app y Chrome comparten partida.

### Cuando haya versión nueva
Lo dice en la portada: «Hay versión nueva. A: actualizar». La partida no se pierde.

## Lo que tiene que probar Alex en su móvil

- [ ] Instalarla en un iPhone y en un Android, y que el icono (la moneda llorando) se vea bien y sin recortar.
- [ ] Que se abra sin barra del navegador, que el notch no tape nada y que la barra de gestos no pise la cruceta.
- [ ] Que suene con el primer toque; y que siga sonando después de una llamada o de cambiar de app.
- [ ] Doble toque y pellizco en la app: no hay zoom.
- [ ] AJUSTES dice «Sin conexión: lista»; en modo avión, cerrarla del todo, abrirla y jugar un rato.
- [ ] En iPhone, pasar una partida de Safari a la app con el código, mandándolo por WhatsApp.
- [ ] Con el siguiente cambio que se suba: sale el aviso en la portada y al darle a A se actualiza.
- [ ] Instalar también la Aventura en el mismo móvil y que cada una abra lo suyo (mira la nota de abajo).

**Las dos apps en el mismo móvil.** La Aventura está en `/historia/`, que cae dentro de la dirección de esta. En Android, si instalas primero esta, puede que Chrome no ofrezca instalar la otra. Si pasa, instala primero la Aventura. En iPhone no debería haber problema.

## Cómo está hecho

- `public/manifest.webmanifest`: `id` propio (`/plata-o-lloro/noche`); `scope` y `start_url` en la raíz; `standalone`, no `fullscreen`: iPhone no lo tiene y en Android esconde la hora y la batería.
- **Iconos** (`public/icons/`): los dibuja `npm run iconos` (`scripts/iconos.mjs`). Son provisionales: no había logo en `public/assets`. Para cambiarlos, sustituye los PNG con el mismo nombre y tamaño: `noche-192.png`, `noche-512.png`, `noche-maskable-512.png` (lo importante dentro del 80 % central) y `noche-180.png` (sin transparencia).
- **Service worker** (`scripts/sw.js`): al acabar el build, `scripts/haz_sw.mjs` escribe `dist/sw.js` con la lista de todo lo generado, sus huellas y la versión. Solo guarda el formato de audio que usa el móvil (ogg o mp3). Con cada versión se baja solo lo que ha cambiado.
- Los gráficos y audios se piden con `?h=<huella>` (`src/systems/huellas.js`), para no mezclar versiones.
- **La Aventura**: nada bajo `historia/` pasa por este service worker, y solo se borran cachés que empiezan por `noche-app-`.
- **Avisos** (`src/systems/app.js`): la versión nueva solo se ofrece en la portada. El de instalar sale una vez, y luego está en AJUSTES.
- **Código de la partida** (`src/systems/copia.js`): `POL1z:<datos>:<suma>`. Se revisa entero antes de tocar nada. No lleva el minijuego que esté a medias.
- **Textos**: `src/data/app.json`.
- **Pruebas**: `npm run prueba:app` (`solo=4` para una; `historia=<carpeta>` para usar el build de verdad de la Aventura).
