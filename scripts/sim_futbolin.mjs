// Simulador del futbolín en tiempo real: un "jugador" hecho con la misma IA (con sus propios reflejos) contra
// los rivales de futbolin.json. Uso: npm run sim:futbolin [-- n=200 blanda=1]
import { readFileSync } from 'node:fs';
import { playSim } from '../src/systems/futbolin.js';

const fb = JSON.parse(readFileSync(new URL('../src/data/futbolin.json', import.meta.url)));
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = +(args.n || 200);
const base = args.blanda ? { ...fb.ia, ...fb.iaBlanda } : fb.ia; // blanda=1: las primeras partidas de la noche
const JUG = {
  torpe: { reaccionMs: 330, errorPx: 22, cambioErrorMs: 700, velocidad: fb.jugador.velocidad * 0.7, anticipaS: 0.3, golpeProb: 0.5, golpeAntes: 0 },
  normal: { reaccionMs: 230, errorPx: 13, cambioErrorMs: 700, velocidad: fb.jugador.velocidad * 0.85, anticipaS: 0.45, golpeProb: 0.8, golpeAntes: 2 },
  bueno: { reaccionMs: 150, errorPx: 6, cambioErrorMs: 700, velocidad: fb.jugador.velocidad, anticipaS: 0.6, golpeProb: 0.95, golpeAntes: 3 },
};
const RIV = [['felix', 'villa'], ['alex', 'ra'], ['cis', 'gregor'], ['juan', 'joseja']];
const yo = { fwd: 'alvarito', gk: 'alex' };
console.log(`futbolín a ${fb.golesParaGanar}, ${N} partidos por casilla: % de victorias del jugador (duración media, goles, %r = de los que encajas, los que te dan menos de 0,4 s)`);
console.log('rivales'.padEnd(18) + Object.keys(JUG).map((k) => k.padStart(20)).join(''));
for (const [f, k] of RIV) {
  let row = `${f}+${k}`.padEnd(18);
  for (const P of Object.values(JUG)) {
    let w = 0, t = 0, goles = 0, enc = 0, rap = 0;
    for (let i = 0; i < N; i++) { const g = playSim(fb, [yo, { fwd: f, gk: k }], P, Math.random, undefined, base); w += g.winner === 0; t += g.t; goles += g.goals[0] + g.goals[1]; enc += (g.vuelo || []).length; rap += (g.vuelo || []).filter((v) => v < 400).length; }
    row += `${Math.round(100 * w / N)}% (${Math.round(t / N / 1000)}s,${(goles / N).toFixed(1)}g,${Math.round(100 * rap / Math.max(1, enc))}%r)`.padStart(20);
  }
  console.log(row);
}
