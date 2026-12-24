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

// el carro del lobo: ruedas y chatarra, hecho a mano con ruido y golpecitos de metal, en bucle.
// set(v, lado, prisa): volumen (0-1), por qué lado viene (-1 a 1) y si va corriendo
let car = null;
function sonidoCarro() {
  const hz = ac.sampleRate, n = Math.floor(hz * 1.6), b = ac.createBuffer(1, n, hz), d = b.getChannelData(0);
  let s = 7, bajo = 0;
  const azar = () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; };
  for (let i = 0; i < n; i++) { bajo += (azar() - bajo) * 0.09; d[i] = bajo * 0.55 * (0.7 + 0.3 * Math.sin((2 * Math.PI * 10 * i) / hz)); } // las ruedas por la acera
  const golpe = (t, f, v, dura) => {
    const i0 = Math.floor(t * hz);
    for (let i = 0; i < dura * hz; i++) d[(i0 + i) % n] += v * Math.exp((-6 * i) / (dura * hz)) * (Math.sin((2 * Math.PI * f * i) / hz) + 0.6 * Math.sin((2 * Math.PI * f * 2.76 * i) / hz) + 0.3 * azar());
  };
  for (let k = 0; k < 8; k++) golpe(k * 0.2, 150 + (k % 2) * 40, 0.22, 0.05); // las juntas de las baldosas
  [[0.07, 1900], [0.31, 2600], [0.52, 1450], [0.74, 3100], [0.93, 2100], [1.18, 1700], [1.29, 2800], [1.47, 2300]].forEach(([t, f], k) => golpe(t, f, 0.07 + (k % 3) * 0.03, 0.12)); // la chatarra
  // una rueda que chirría
  for (const t0 of [0.4, 1.2]) for (let i = 0; i < 0.14 * hz; i++) d[Math.floor(t0 * hz) + i] += 0.05 * Math.sin(Math.PI * i / (0.14 * hz)) * Math.sin((2 * Math.PI * (880 + 900 * (i / hz)) * i) / hz);
  return b;
}
export const carro = {
  nivel: 0, // para las pruebas
  set(v, lado = 0, prisa = 1) {
    carro.nivel = v;
    if (!ac || (!car && v <= 0)) return;
    try {
      if (!car) {
        const o = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner?.();
        o.buffer = sonidoCarro(); o.loop = true; g.gain.value = 0;
        o.connect(g); if (p) { g.connect(p); p.connect(ac.destination); } else g.connect(ac.destination);
        o.start();
        car = { o, g, p };
      }
      const t = ac.currentTime;
      car.g.gain.setTargetAtTime(v * vol.efectos, t, 0.05);
      car.o.playbackRate.setTargetAtTime(prisa, t, 0.05);
      car.p?.pan.setTargetAtTime(lado * 0.8, t, 0.05);
    } catch { /* sin sonido */ }
  },
  stop() { carro.nivel = 0; if (!car) return; const c = car; car = null; try { c.g.gain.setTargetAtTime(0, ac.currentTime, 0.04); c.o.stop(ac.currentTime + 0.3); } catch { /* ya parado */ } },
};
// con el móvil bloqueado o en otra pestaña, callado
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) carro.stop(); });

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
