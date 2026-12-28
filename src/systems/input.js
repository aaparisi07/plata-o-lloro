// Entrada unificada: teclado + cruceta y botones táctiles del HTML + tocar la pantalla (= A).
// Teclado: flechas/WASD, Enter/Espacio/Z = A, Esc/X/Retroceso = B.
// Las pulsaciones (a, b, dir) duran un fotograma: main.js llama a endFrame() tras cada paso del juego.
import { initAudio } from './sfx.js';
import { W, H } from './dialog.js';

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const A_KEYS = ['Enter', 'Space', 'KeyZ', 'NumpadEnter'];
const B_KEYS = ['Escape', 'KeyX', 'Backspace'];

const held = { up: false, down: false, left: false, right: false };
let pressA = false, pressB = false, pressDir = null;
let holdA = false; // A mantenido (llenar las garrafas, acelerar en el kart)
let holdB = false; // B mantenido (frenar en el karting del modo HISTORIA)
let tapA = false; // la A de este fotograma viene de tocar la pantalla (no de un botón ni del teclado)
let sinA = 0; // hasta cuándo no cuenta la A (como en la rama de la Noche: las pantallas finales la ignoran un segundo)
// dónde se ha tocado la pantalla en este fotograma, en medidas del juego (320 de ancho). Como en la rama de la Noche: el
// juego no usa la entrada de Phaser (main.js la apaga), así que los botones en pantalla miran esto con tocado().
let tapAt = null;
// cuándo se pulsó la A por última vez y la anterior (para los menús que no aceptan una A machacada)
let aAhora = 0, aAntes = 0;
const marcaA = () => { aAntes = aAhora; aAhora = performance.now(); };

export const input = {
  held,
  get a() { return pressA && performance.now() >= sinA; },
  // la A no cuenta durante ms: machacándola no se salta lo que aún no has visto
  quieta(ms = 300) { sinA = Math.max(sinA, performance.now() + ms); },
  // en las pantallas finales de los minijuegos, un segundo entero
  final() { this.quieta(1000); },
  // A «tranquila», para los menús de combate (QA final: machacar A elegía ataque): solo cuenta si se pulsa al menos
  // ms después de abrirse el menú (desde) y después de la A anterior, o sea, tras soltarla un rato. Machacándola
  // (aunque sea a golpes sueltos de 60 ms) no cuenta nunca; en cuanto paras ms, la siguiente sí.
  aCalma(desde, ms = 350) { return this.a && aAhora - desde >= ms && aAhora - aAntes >= ms; },
  get b() { return pressB; },
  get dir() { return pressDir; },
  get holdA() { return holdA; },
  get holdB() { return holdB; },
  get aTap() { return tapA && performance.now() >= sinA; },
  // el toque de este fotograma, { x, y }, o null
  get tap() { return tapAt; },
  // ¿se ha tocado dentro de este rectángulo?
  tocado(x, y, w, h) { return !!tapAt && tapAt.x >= x && tapAt.x <= x + w && tapAt.y >= y && tapAt.y <= y + h; },
  // dirección mantenida (para andar)
  heldDir() { return ['up', 'down', 'left', 'right'].find((k) => held[k]) || null; },
  endFrame() { pressA = false; pressB = false; pressDir = null; tapA = false; tapAt = null; },
  // gasta la pulsación de este fotograma para que no la reciba otra escena
  consume() { pressA = false; pressB = false; pressDir = null; tapA = false; tapAt = null; },
};

export function setupInput(gameEl) {
  // escribiendo en una caja de texto (el Pasapalabra), las teclas son letras, no mandos
  const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    const k = KEYS[e.code];
    if (k) { held[k] = true; if (!e.repeat) pressDir = k; e.preventDefault(); }
    if (A_KEYS.includes(e.code)) { if (!e.repeat) { pressA = true; marcaA(); } holdA = true; e.preventDefault(); }
    if (B_KEYS.includes(e.code)) { if (!e.repeat) pressB = true; holdB = true; e.preventDefault(); }
    initAudio();
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) held[k] = false; if (A_KEYS.includes(e.code)) holdA = false; if (B_KEYS.includes(e.code)) holdB = false; });
  addEventListener('blur', () => { for (const k in held) held[k] = false; holdA = false; holdB = false; });

  // Cruceta táctil: un solo manejador para toda la cruceta. La dirección sale de dónde está el dedo
  // respecto al centro (se puede deslizar de ◀ a ▶ sin levantarlo) y el dedo queda capturado, así no se
  // suelta si se sale un poco del botón. Cada dedo lleva su dirección (por pointerId).
  const dpad = document.querySelector('.dpad');
  if (dpad) {
    const btns = {};
    dpad.querySelectorAll('[data-k]').forEach((b) => { btns[b.dataset.k] = b; });
    const fingers = new Map(); // pointerId -> dirección
    const dirAt = (e) => {
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.12) return null; // zona muerta del centro
      return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    };
    const sync = () => {
      const on = new Set(fingers.values());
      for (const k of Object.keys(held)) { held[k] = on.has(k); btns[k]?.classList.toggle('on', on.has(k)); }
    };
    const set = (e) => {
      const d = dirAt(e);
      const before = fingers.get(e.pointerId);
      fingers.set(e.pointerId, d);
      if (d && d !== before) pressDir = d;
      sync();
    };
    dpad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); initAudio();
      try { dpad.setPointerCapture(e.pointerId); } catch { /* sin captura también vale */ }
      set(e);
    });
    dpad.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) set(e); });
    const end = (e) => { fingers.delete(e.pointerId); sync(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => dpad.addEventListener(t, end));
    dpad.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // A y B: también con captura, y solo se sueltan al levantar el dedo (no al salirse del botón)
  for (const btn of document.querySelectorAll('.ab [data-k]')) {
    const k = btn.dataset.k;
    const ids = new Set();
    const down = (e) => {
      e.preventDefault(); initAudio();
      try { btn.setPointerCapture(e.pointerId); } catch { /* nada */ }
      ids.add(e.pointerId);
      btn.classList.add('on');
      if (k === 'a') { pressA = true; holdA = true; marcaA(); } else { pressB = true; holdB = true; }
    };
    const up = (e) => {
      ids.delete(e.pointerId);
      if (ids.size) return;
      btn.classList.remove('on');
      if (k === 'a') holdA = false; else holdB = false;
    };
    btn.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, up));
    // en iOS, si el dedo se mueve, a veces el pointerup no llega al botón: también lo miramos en la ventana,
    // y cuando ya no queda ningún dedo en la pantalla se suelta seguro (si no, B se quedaba pulsada para siempre)
    ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, (e) => { if (ids.has(e.pointerId)) up(e); }));
    const suelta = (e) => { if (e.touches && e.touches.length) return; ids.clear(); btn.classList.remove('on'); if (k === 'a') holdA = false; else holdB = false; };
    ['touchend', 'touchcancel'].forEach((t) => addEventListener(t, suelta, { passive: true }));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // tocar la pantalla = A
  // (solo el dedo que tocó la pantalla suelta la A: levantar el dedo de la cruceta no la suelta)
  const screenIds = new Set();
  const aBtn = document.querySelector('.ab [data-k=a]');
  const punto = (e) => {
    const r = (gameEl.querySelector('canvas') || gameEl).getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / (r.width || 1), y: ((e.clientY - r.top) * H) / (r.height || 1) };
  };
  gameEl.addEventListener('pointerdown', (e) => { tapAt = punto(e); screenIds.add(e.pointerId); pressA = true; holdA = true; tapA = true; marcaA(); initAudio(); });
  const screenUp = (e) => {
    if (!screenIds.delete(e.pointerId)) return;
    if (!aBtn?.classList.contains('on')) holdA = false;
  };
  addEventListener('pointerup', screenUp);
  addEventListener('pointercancel', screenUp);
}
