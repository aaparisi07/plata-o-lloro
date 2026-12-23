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

// el motor del coche del Gran Premi: un oscilador que no para y sube de tono con la velocidad (0-1)
let mot = null;
export const motor = {
  start(electrico = false) {
    motor.stop();
    if (!ac) return;
    try {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = electrico ? 'triangle' : 'sawtooth'; o2.type = electrico ? 'sine' : 'square';
      f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination);
      o.start(); o2.start();
      mot = { o, o2, f, g, base: electrico ? 150 : 46, sube: electrico ? 420 : 92, vol: electrico ? 0.02 : 0.034 };
    } catch { mot = null; }
  },
  set(v, gas) {
    if (!mot) return;
    const t = ac.currentTime, hz = mot.base + mot.sube * Math.min(1.1, v) + gas * 6;
    mot.o.frequency.setTargetAtTime(hz, t, 0.06); mot.o2.frequency.setTargetAtTime(hz / 2, t, 0.06);
    mot.f.frequency.setTargetAtTime(280 + 900 * v + 250 * gas, t, 0.08);
    mot.g.gain.setTargetAtTime(mot.vol * vol.efectos * (0.35 + 0.35 * gas + 0.3 * v), t, 0.08);
  },
  mute() { if (mot) mot.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
  stop() { if (!mot) return; const m = mot; mot = null; try { m.g.gain.setTargetAtTime(0, ac.currentTime, 0.04); m.o.stop(ac.currentTime + 0.3); m.o2.stop(ac.currentTime + 0.3); } catch { /* ya parado */ } },
};

// con choque: no más de un golpe contra la pared cada 250 ms (al mantener la cruceta)
let lastBump = 0;
export const sfx = {
  cursor: () => playSfx('cursor', 0.7) || beep(700),
  confirm: () => playSfx('seleccionar', 0.8) || beep(990),
  page: () => playSfx('cursor', 0.5) || beep(880),
  nada: () => beep(320, 0.04, 'triangle', 0.03), // A sin nadie delante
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
