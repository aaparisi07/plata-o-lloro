// Ninguna pantalla del juego puede hacer zoom ni mover la página (CLAUDE.md, "Forma de trabajar").
// Se activa una vez en el arranque (main.js). Bloquea:
// - los gestos de Safari (gesturestart/change/end), el pellizco (touchmove con más de un dedo),
// - el doble toque (dos touchend en menos de 350 ms fuera de una caja de texto) y el dblclick,
// - el zoom del trackpad (rueda con Control) y Control/Cmd con + − 0,
// - que las flechas, el espacio, AvPág y RePág muevan la página (fuera de una caja de texto).
// Las cajas de texto (<input>, <textarea>) siguen aceptando toques y teclas.
const esTexto = (t) => !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
const TECLAS_SCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar', 'PageUp', 'PageDown']);

let activo = false;
export function sinZoom(win = window) {
  if (activo) return;
  activo = true;
  const doc = win.document;
  const no = (e) => { if (e.cancelable) e.preventDefault(); };
  const opt = { passive: false, capture: true };

  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(ev, no, opt);

  doc.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || e.scale && e.scale !== 1) no(e); }, opt);
  doc.addEventListener('touchstart', (e) => { if (e.touches.length > 1) no(e); }, opt);

  let ultimo = 0;
  doc.addEventListener('touchend', (e) => {
    const ahora = Date.now();
    if (!esTexto(e.target) && ahora - ultimo < 350) no(e);
    ultimo = ahora;
  }, opt);
  doc.addEventListener('dblclick', (e) => { if (!esTexto(e.target)) no(e); }, opt);

  win.addEventListener('wheel', (e) => { if (e.ctrlKey) no(e); }, opt);

  win.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0', '_', 'Add', 'Subtract'].includes(e.key)) { no(e); return; }
    if (!esTexto(e.target) && TECLAS_SCROLL.has(e.key)) no(e);
  }, opt);
}
