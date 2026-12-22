# Aventura de bichos — MENÚS, COMBATE Y GUARDADO

## 1. Menú de pausa (botón B en el mapa, o el botón ☰)
| Opción | Qué hace |
|---|---|
| **BICHODEX** | Lista de los 110 (vistos / capturados), ficha con sprite, tipos, habilidad, zona y descripción. Contador "Vistos X · Capturados Y". |
| **BICHOS** | Tu equipo de 6: icono, mote, nivel, barra de PS y estado. Al elegir uno: VER FICHA / CAMBIAR ORDEN / OBJETO (usar Horchata, etc.). |
| **MOCHILA** | 4 bolsillos: Curación · Bolas · Objetos clave · Medallas (estas solo se miran). |
| **MAPA** | `mapa_valencia.png` con tu posición parpadeando y los pueblos no visitados tapados con niebla. Con la Valenbisi no hay "volar", pero sí volver al último centro desde el Bitllet de metro. |
| **{NOMBRE}** | Ficha de entrenador: sprite, plata, medallas (iconos), tiempo jugado, bichos capturados y fecha de inicio. |
| **GUARDAR** | Guarda en el momento ("¿Guardar la partida?" → "Partida guardada."). |
| **OPCIONES** | Velocidad de texto (lenta/normal/rápida), animaciones de combate (sí/no), volumen, margen amplio en el gimnasio de Villa, **Exportar / Importar partida** (ver §4). |
| **SALIR** | Vuelve al menú de modos (pregunta si guardar antes). |

## 2. Ficha de un bicho
- Página 1: sprite, mote, especie, nivel, tipos, **habilidad** (nombre y texto), experiencia y barra hasta el siguiente nivel, dónde lo capturaste ("Ruta 1, nivel 3").
- Página 2: estadísticas (PS, Ataque, Defensa, Especial, Velocidad).
- Página 3: los 4 ataques con tipo, potencia, precisión, PP y su texto.

## 3. Combate
- **Menú principal:** LUCHAR · MOCHILA · BICHOS · HUIR (HUIR no sale contra entrenadores).
- **LUCHAR:** 4 ataques con su tipo (color) y PP. Al elegir: texto del ataque y, si procede, "¡Es muy eficaz!" / "No es muy eficaz…" / "No le afecta…".
- **Tipos y eficacias:** `src/data/historia/tipos_bichos.json` (12 tipos). STAB ×1,5.
- **Ataques:** `ataques_bichos.json` (61, con efectos: estados, subir/bajar stats, drenar, curar, carga/recarga, prioridad, críticos).
- **Habilidades:** `habilidades.json` (22, una por bicho en `bichos.json` → `habilidad`). Se anuncian en un recuadro pequeño cuando se activan ("¡Siestecita de Mantàs!").
- **Estados:** quemado (−1/16 por turno, Ataque ×0,5), paralizado (25 % no actúa, Velocidad ×0,5), dormido (1–3 turnos), envenenado (−1/8 por turno), confuso (33 % se golpea a sí mismo, 2–4 turnos). Se ven como etiqueta junto al nivel (QUE, PAR, DOR, ENV).
- **Cambios de estadística:** de −6 a +6 niveles, como siempre (×1,5 por nivel hacia arriba, etc.). Se resetean al cambiar de bicho.
- **Entrenadores:** su sprite entra deslizando, frase de inicio; al perder, pose `_reto` y frase de derrota + plata.

## 4. GUARDADO (importante: no se juega todo de golpe)
- **Autoguardado** al entrar en cualquier edificio, al ganar a un líder, al capturar un bicho y al usar el centro de curación. Además, GUARDAR manual en el menú.
- **Dónde:** `localStorage`, clave `pol-historia-aventura` (1 partida) + `pol-historia-aventura-copia` (la anterior, por si algo se rompe). Al empezar, si hay partida: **CONTINUAR** (con resumen: nombre, medallas, tiempo, bichodex) o **PARTIDA NUEVA** (pide confirmación dos veces).
- **Qué se guarda:** posición y mapa, dirección, equipo (especie, mote, nivel, exp, PS, estado, ataques y PP), Trastero, mochila, plata, medallas, bichodex, entrenadores vencidos, objetos del suelo cogidos, eventos de historia, opciones y tiempo jugado. Con un número de versión, para poder migrar partidas si cambia el formato.
- **Problema del móvil:** el `localStorage` es de ese navegador en ese móvil. Si se borran los datos del navegador, se pierde, y **Safari en iPhone puede borrarlo si no abres la web en 7 días**. Para evitarlo:
  1. Llamar a `navigator.storage.persist()` al empezar la aventura.
  2. Recomendar en la pantalla de título (una vez) "Añadir a la pantalla de inicio" (como app no se borra igual). Añadir `manifest.json` e icono para que funcione como app (PWA sencilla).
  3. **Exportar / Importar partida** en OPCIONES:
     - **Exportar:** genera un **código de partida** (el JSON comprimido y en base64, con un pequeño control para detectar errores) con botón COPIAR, y además un botón DESCARGAR que baja `partida-plata-o-lloro.json`.
     - **Importar:** pegar el código o subir el archivo → muestra el resumen (nombre, medallas, tiempo) → "¿Sustituir tu partida actual?".
     - Así se puede pasar la partida del móvil al ordenador y viceversa, o guardarla por si acaso.
- La versión de prueba en /historia/ usa su propio prefijo, así que no pisa nada de la versión normal.

## Mejoras de la fase 1 (hechas)
- **Tipos del rival**: salen sus iconos si la especie ya estaba vista o capturada antes del combate; si no, un "?" gris. En el menú de ataques, marca de eficacia (▲▲ ×2 o más, ▲ ×1, ▼ ×0,5 o menos, ✕ ×0) y una línea con tipo, potencia, precisión, PP y el texto del ataque.
- **Apps nuevas del móvil**: TIPOS (tabla de eficacias por tipo), GRUPO (chat de pistas de `grupo_chat.json`, con globo rojo al desbloquear) y OPCIONES (modo fácil, velocidad del texto, volumen, exportar e importar).
- **Modo fácil** (`reglas.facil`): experiencia ×1,5, estanco a mitad de precio y entrenadores 2 niveles menos. Se pregunta al empezar y se cambia en OPCIONES.
- **Experiencia compartida**: sin el Tupper, solo el que lucha se lleva experiencia; con el **Tupper de la iaia** (te lo da Amparo en la Ruta 1 al ganarle) los demás se llevan el 50 %. Se activa y desactiva en la mochila (CLAVE).
- **Correr**: B mantenido mientras andas (×2). B pulsado y soltado sin andar abre el móvil. Los mapas con `sinCorrer` no dejan correr.
- **Metro**: el Bitllet de metro (estanco, 50) se usa desde la mochila en la entrada de un centro: eliges un pueblo visitado en el mapa y apareces delante de su centro. Se gasta al usarlo.
- **Texto**: por defecto rápido; mantener A lo acelera ×4; B lo completa; A con el texto completo pasa.
- **Intercambio por código** (Trastero): INTERCAMBIAR saca el bicho de la partida y da un código `BIX1…` con suma de control; RECIBIR lo valida (formato, control, especie, nivel ≤100, no repetido). La ficha enseña el EO (entrenador original).
- **Brillantes**: 1/200 en los salvajes, destello al salir, estrellita junto al nombre. Para probar: `?brillante=1` en la dirección.
- **Carnet**: A = COMPARTIR (PNG con Web Share o descarga).
