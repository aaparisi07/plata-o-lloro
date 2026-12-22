// Efectos de sonido: los de la Aventura (audio/aventura/sfx/, systems/audio.js) con el volumen de EFECTOS.
// Si un sonido no está cargado se usa el pitido de osciladores del prototipo.
import { playSfx, jingle, vol } from './audio.js';

let ac = null;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
}

export function beep(f = 660, d = 0.04, type = 'square', v = 0.04) {
  if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v * vol.efectos;
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + d);
  } catch { /* sin sonido */ }
}

// con choque: no más de un golpe contra la pared cada 250 ms (al mantener la cruceta)
let lastBump = 0;
export const sfx = {
  cursor: () => playSfx('cursor', 0.7) || beep(700),
  confirm: () => playSfx('seleccionar', 0.8) || beep(990),
  page: () => playSfx('cursor', 0.5) || beep(880),
  type: () => {},
  bump: () => { const t = Date.now(); if (t - lastBump < 250) return; lastBump = t; playSfx('choque', 0.7) || beep(120, 0.05, 'triangle', 0.05); },
  hitFoe: (eficaz) => playSfx(eficaz ? 'golpe_eficaz' : 'golpe') || beep(180, 0.12, 'square', 0.06),
  hitMe: () => playSfx('golpe') || beep(110, 0.15, 'square', 0.06),
  battleStart: () => playSfx('encuentro') || (beep(300, 0.15, 'sawtooth', 0.05), setTimeout(() => beep(450, 0.15, 'sawtooth', 0.05), 120)),
  fanfare: () => jingle('jingle_medalla'),
  exclamacion: () => playSfx('exclamacion'),
  puerta: () => playSfx('puerta'),
  cancel: () => playSfx('cancelar', 0.7),
  objeto: () => jingle('jingle_objeto'),
  curar: () => jingle('jingle_curar'),
  guardar: () => playSfx('guardar'),
  petardo: () => playSfx('petardo'),
  sube: () => playSfx('subir_stat'),
  baja: () => playSfx('bajar_stat'),
  estado: () => playSfx('estado'),
  debilitado: () => playSfx('debilitado'),
};
sfx.notif = () => { beep(1320, 0.05, 'square', 0.03); setTimeout(() => beep(1760, 0.07, 'square', 0.03), 90); };
