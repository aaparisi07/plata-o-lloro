// Pitidos chiptune hechos con osciladores (los mismos del prototipo). La música llega en la Fase 5.
let ac = null;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
}

export function beep(f = 660, d = 0.04, type = 'square', v = 0.04) {
  if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v;
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + d);
  } catch { /* sin sonido */ }
}

export const sfx = {
  cursor: () => beep(700),
  confirm: () => beep(990),
  page: () => beep(880),
  type: () => beep(520, 0.02, 'square', 0.02),
  bump: () => beep(120, 0.05, 'triangle', 0.05),
  hitFoe: () => beep(180, 0.12, 'square', 0.06),
  hitMe: () => beep(110, 0.15, 'square', 0.06),
  battleStart: () => { beep(300, 0.15, 'sawtooth', 0.05); setTimeout(() => beep(450, 0.15, 'sawtooth', 0.05), 120); },
  fanfare: () => { beep(523, 0.2); setTimeout(() => beep(659, 0.2), 180); setTimeout(() => beep(784, 0.3), 360); },
};
sfx.notif = () => { beep(1320, 0.05, 'square', 0.03); setTimeout(() => beep(1760, 0.07, 'square', 0.03), 90); };
