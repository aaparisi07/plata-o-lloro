// Entrada unificada: teclado + cruceta y botones táctiles del HTML + tocar la pantalla (= A).
// Teclado: flechas/WASD, Enter/Espacio/Z = A, Esc/X/Retroceso = B.
// Las pulsaciones (a, b, dir) duran un fotograma: main.js llama a endFrame() tras cada paso del juego.
import { initAudio } from './sfx.js';
import { W, H } from './dialog.js';
import { data } from '../data/index.js';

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
let dragY = 0; // lo que se ha arrastrado el dedo por la pantalla en este fotograma, en fracción del alto (el futbolín)

let sinA = 0; // hasta cuándo no cuenta la A
let rafaga = 400; // ms sin tocar la A para que la siguiente no cuente como ráfaga
let deFinal = false; // la pantalla final (systems/pantallaFinal.js) sigue ahí: solo la quita una A buena, no la B
let enFinal = false; // pantalla final (o menú del combate): además, la A solo vale si has parado de machacarla
let ultimaA = -1e9; // cuándo se pulsó la A por última vez
let buenaA = true; // la A de este fotograma no viene de una ráfaga
let tapAt = null; // dónde se ha tocado la pantalla en este fotograma, en medidas del juego (320 de ancho)
let pressEsc = false; // Esc: además de B, abre la pausa en los minijuegos en los que B hace otra cosa

// una A (o una B) que cuenta: se acabó la espera
const suelta = () => {
  const a = pressA && buenaA && performance.now() >= sinA;
  if (a) { enFinal = false; deFinal = false; } else if (pressB && !deFinal) enFinal = false;
};

let diag = false; // cruceta en 8 direcciones (Aparcar el i20: girar y dar marcha atrás a la vez)

export const input = {
  diagonales(v) { diag = v; },
  held,
  get a() { return pressA && buenaA && performance.now() >= sinA; },
  // al cambiar de pantalla o de menú, la A no cuenta un momento: machacándola no se elige lo que aún no has visto
  quieta(ms = data.balance.sinAMs) { suelta(); sinA = Math.max(sinA, performance.now() + ms); },
  // en las pantallas finales, un segundo entero; y después, una pulsación nueva, no la siguiente de una ráfaga
  // (no se llama a pelo: pantallaFinal(scene) la pone y enseña «A: seguir» cuando ya vale)
  final(ms = data.balance.finalAMs) { this.quieta(ms); enFinal = true; deFinal = true; rafaga = data.balance.rafagaAMs; ultimaA = performance.now(); },
  // al volver a un menú después de unos mensajes: la ráfaga con la que los pasabas no elige nada
  sinRafaga(ms) { sinA = Math.max(sinA, performance.now() + ms); enFinal = true; rafaga = ms; },
  // en una pantalla final: ¿valdría ya una A? (ha pasado el segundo, está suelta y no se está machacando)
  get acepta() { const t = performance.now(); return t >= sinA && !holdA && (!enFinal || t - ultimaA >= rafaga); },
  get finalVisto() { return !deFinal; },
  get b() { return pressB; },
  get dir() { return pressDir; },
  get holdA() { return holdA; },
  get holdB() { return holdB; },
  get aTap() { return tapA && buenaA && performance.now() >= sinA; },
  get esc() { return pressEsc; },
  // el toque de este fotograma, { x, y }, o null
  get tap() { return tapAt; },
  // ¿se ha tocado dentro de este rectángulo?
  tocado(x, y, w, h) { return !!tapAt && tapAt.x >= x && tapAt.x <= x + w && tapAt.y >= y && tapAt.y <= y + h; },
  get dragY() { return dragY; },
  // dirección mantenida (para andar)
  heldDir() { return ['up', 'down', 'left', 'right'].find((k) => held[k]) || null; },
  endFrame() { suelta(); pressA = false; pressB = false; pressDir = null; tapA = false; tapAt = null; pressEsc = false; dragY = 0; },
  // gasta la pulsación de este fotograma para que no la reciba otra escena
  consume() { suelta(); pressA = false; pressB = false; pressDir = null; tapA = false; tapAt = null; pressEsc = false; },
};

function pulsaA() {
  const t = performance.now();
  buenaA = (pressA && buenaA) || !enFinal || t - ultimaA >= rafaga; // una buena sin atender aún sigue siendo buena
  ultimaA = t;
  pressA = true;
  holdA = true;
}

export function setupInput(gameEl) {
  // escribiendo en una caja de texto (el Pasapalabra), las teclas son letras, no mandos
  const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    const k = KEYS[e.code];
    if (k) { held[k] = true; if (!e.repeat) pressDir = k; e.preventDefault(); }
    if (A_KEYS.includes(e.code)) { if (!e.repeat) pulsaA(); holdA = true; e.preventDefault(); }
    if (B_KEYS.includes(e.code)) { if (!e.repeat) { pressB = true; if (e.code === 'Escape') pressEsc = true; } holdB = true; e.preventDefault(); }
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
    const fingers = new Map(); // pointerId -> [direcciones]
    const dirAt = (e) => {
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.12) return []; // zona muerta del centro
      const h = dx < 0 ? 'left' : 'right', v = dy < 0 ? 'up' : 'down';
      const k = Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
      if (diag && k > 0.45) return [v, h];
      return [Math.abs(dx) > Math.abs(dy) ? h : v];
    };
    const sync = () => {
      const on = new Set([...fingers.values()].flat());
      for (const k of Object.keys(held)) { held[k] = on.has(k); btns[k]?.classList.toggle('on', on.has(k)); }
    };
    const set = (e) => {
      const d = dirAt(e);
      const before = fingers.get(e.pointerId) || [];
      fingers.set(e.pointerId, d);
      const nueva = d.find((k) => !before.includes(k));
      if (nueva) pressDir = nueva;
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
      if (k === 'a') pulsaA(); else { pressB = true; holdB = true; }
    };
    const up = (e) => {
      ids.delete(e.pointerId);
      if (ids.size) return;
      btn.classList.remove('on');
      if (k === 'a') holdA = false; else holdB = false;
    };
    btn.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, up));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // tocar la pantalla = A
  // (solo el dedo que tocó la pantalla suelta la A: levantar el dedo de la cruceta no la suelta)
  const screenIds = new Set();
  const aBtn = document.querySelector('.ab [data-k=a]');
  // y arrastrar el dedo por la pantalla se apunta en dragY (fracción del alto de la pantalla)
  const lastY = new Map();
  const punto = (e) => {
    const r = (gameEl.querySelector('canvas') || gameEl).getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / (r.width || 1), y: ((e.clientY - r.top) * H) / (r.height || 1) };
  };
  gameEl.addEventListener('pointerdown', (e) => { tapAt = punto(e); screenIds.add(e.pointerId); lastY.set(e.pointerId, e.clientY); pulsaA(); tapA = true; initAudio(); });
  addEventListener('pointermove', (e) => {
    if (!lastY.has(e.pointerId)) return;
    const h = gameEl.getBoundingClientRect().height || 1;
    dragY += (e.clientY - lastY.get(e.pointerId)) / h;
    lastY.set(e.pointerId, e.clientY);
  });
  const screenUp = (e) => {
    lastY.delete(e.pointerId);
    if (!screenIds.delete(e.pointerId)) return;
    if (!aBtn?.classList.contains('on')) holdA = false;
  };
  addEventListener('pointerup', screenUp);
  addEventListener('pointercancel', screenUp);
}
