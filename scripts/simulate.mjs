// Simula miles de combates para comprobar el equilibrio (docs/fase2.md > Criterios de "hecho").
// Uso: npm run sim            -> resumen de noches completas jugando al azar con el equipo que se va teniendo
//      npm run sim -- duelos  -> tabla 1 contra 1 de cada personaje contra cada rival
import { readFileSync } from 'node:fs';
import { createBattle, playerTurn, foeTurn, forceSwitch, switchTargets } from '../src/systems/battle.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const data = {
  characters: load('characters'), moves: load('moves'), effectiveness: load('effectiveness'),
  rivals: load('rivals'), texts: load('texts'), balance: load('balance'), missions: load('missions'), npcs: load('npcs'),
};
const ORDER = data.characters.order;
const MAX = data.balance.maxHp;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Jugador al azar: en cada turno elige entre los 3 ataques, Respirar (si quedan) y Cambiar (si se puede).
function randomAction(b) {
  const opts = [0, 1, 2];
  if (b.breath > 0) opts.push(3);
  const sw = switchTargets(b);
  if (sw.length) opts.push('sw');
  const o = pick(opts);
  return o === 'sw' ? { switch: pick(sw) } : o;
}
// Jugador que nunca cambia por gusto (solo cuando uno se va a casa)
function noSwitchAction(b) {
  const opts = [0, 1, 2];
  if (b.breath > 0) opts.push(3);
  return pick(opts);
}

export function fight(rival, team, policy = randomAction, opts = {}) {
  const b = createBattle(rival, team, data, opts);
  for (let turn = 0; turn < 300; turn++) {
    let r = playerTurn(b, policy(b), data);
    if (r.next === 'menu') r = playerTurn(b, Math.floor(Math.random() * 3), data);
    if (r.next === 'faint') { forceSwitch(b, pick(switchTargets(b)), data); continue; }
    if (r.next === 'win' || r.next === 'lose') return r.next === 'win';
    r = foeTurn(b, data);
    if (r.next === 'faint') { forceSwitch(b, pick(switchTargets(b)), data); continue; }
    if (r.next === 'win' || r.next === 'lose') return r.next === 'win';
  }
  return false;
}

function duels() {
  const N = 2000;
  const rivals = Object.keys(data.rivals).filter((k) => !k.startsWith('_'));
  console.log(`Duelos 1 contra 1 jugando al azar (${N} por casilla)\n`);
  console.log('rival'.padEnd(14) + ORDER.map((c) => c.slice(0, 6).padStart(7)).join(''));
  for (const r of rivals) {
    const row = ORDER.map((me) => {
      if (me === r) return '     - ';
      let w = 0;
      for (let k = 0; k < N; k++) w += fight(r, [{ id: me, hp: MAX }]);
      return `${String(Math.round((100 * w) / N)).padStart(6)}%`;
    });
    console.log(r.padEnd(14) + row.join(''));
  }
}

if (process.argv[2] === 'duelos') duels();
