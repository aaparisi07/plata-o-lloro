// Entrada unificada: teclado + cruceta y botones táctiles del HTML + tocar la pantalla (= A).
// Teclado: flechas/WASD, Enter/Espacio/Z = A, Esc/X/Retroceso = B.
// Las pulsaciones (a, b, dir) duran un fotograma: main.js llama a endFrame() tras cada paso del juego.
import { initAudio } from './sfx.js';

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const A_KEYS = ['Enter', 'Space', 'KeyZ', 'NumpadEnter'];
const B_KEYS = ['Escape', 'KeyX', 'Backspace'];

const held = { up: false, down: false, left: false, right: false };
let pressA = false, pressB = false, pressDir = null;
let holdA = false; // A mantenido (llenar las garrafas, acelerar en el kart)
let holdB = false; // B mantenido (frenar en el kart)

export const input = {
  held,
  get a() { return pressA; },
  get b() { return pressB; },
  get dir() { return pressDir; },
  get holdA() { return holdA; },
  get holdB() { return holdB; },
  // dirección mantenida (para andar)
  heldDir() { return ['up', 'down', 'left', 'right'].find((k) => held[k]) || null; },
  endFrame() { pressA = false; pressB = false; pressDir = null; },
  // gasta la pulsación de este fotograma para que no la reciba otra escena
  consume() { pressA = false; pressB = false; pressDir = null; },
};

export function setupInput(gameEl) {
  addEventListener('keydown', (e) => {
    const k = KEYS[e.code];
    if (k) { held[k] = true; if (!e.repeat) pressDir = k; e.preventDefault(); }
    if (A_KEYS.includes(e.code)) { if (!e.repeat) pressA = true; holdA = true; e.preventDefault(); }
    if (B_KEYS.includes(e.code)) { if (!e.repeat) pressB = true; holdB = true; e.preventDefault(); }
    initAudio();
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) held[k] = false; if (A_KEYS.includes(e.code)) holdA = false; if (B_KEYS.includes(e.code)) holdB = false; });
  addEventListener('blur', () => { for (const k in held) held[k] = false; holdA = false; holdB = false; });

  for (const btn of document.querySelectorAll('[data-k]')) {
    const k = btn.dataset.k;
    const down = (e) => {
      e.preventDefault(); btn.classList.add('on'); initAudio();
      if (k === 'a') { pressA = true; holdA = true; }
      else if (k === 'b') { pressB = true; holdB = true; }
      else { held[k] = true; pressDir = k; }
    };
    const up = () => { btn.classList.remove('on'); if (k in held) held[k] = false; if (k === 'a') holdA = false; if (k === 'b') holdB = false; };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // tocar la pantalla = A
  gameEl.addEventListener('pointerdown', () => { pressA = true; holdA = true; initAudio(); });
  addEventListener('pointerup', () => { holdA = false; });
  addEventListener('pointercancel', () => { holdA = false; });
}
