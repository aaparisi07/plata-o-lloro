// Simula miles de combates para comprobar el equilibrio de referencia del GDD:
//  - atacando al azar se gana ~60%
//  - eligiendo el ataque muy eficaz se gana casi siempre
//  - con el ataque equivocado se suele perder
// Uso: npm run sim
import { readFileSync } from 'node:fs';
import { createBattle, playerTurn, foeTurn } from '../src/systems/battle.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const data = {
  characters: load('characters'),
  moves: load('moves'),
  effectiveness: load('effectiveness'),
  rivals: load('rivals'),
  texts: load('texts'),
  balance: load('balance'),
};
const N = 4000;

function fight(rival, me, policy) {
  const b = createBattle(rival, me, data);
  for (let turn = 0; turn < 200; turn++) {
    const i = policy(b);
    let r = playerTurn(b, i, data);
    if (r.next === 'menu') r = playerTurn(b, Math.floor(Math.random() * 3), data);
    if (r.next === 'win') return 1;
    if (r.next === 'lose') return 0;
    r = foeTurn(b, data);
    if (r.next === 'win') return 1;
    if (r.next === 'lose') return 0;
  }
  return 0;
}

const eff = (rival, me, i) => {
  const mv = data.moves[me][i];
  return mv.dmg ? ((data.effectiveness[rival][mv.id] || [1])[0]) : null;
};
const random = () => (b) => Math.floor(Math.random() * 4);
const best = (rival, me) => {
  const idx = [0, 1, 2].filter((i) => eff(rival, me, i) === 2);
  if (!idx.length) return null;
  return (b) => (b.me.hp < 40 && b.breath > 0 ? 3 : idx[0]);
};
const worst = (rival, me) => {
  const idx = [0, 1, 2].filter((i) => eff(rival, me, i) === 0.5);
  if (!idx.length) return null;
  return () => idx[0];
};
const rate = (rival, me, p) => {
  let w = 0;
  for (let k = 0; k < N; k++) w += fight(rival, me, p);
  return Math.round((100 * w) / N);
};

const pct = (v) => (v === null ? '  - ' : `${String(v).padStart(3)}%`);
let sumRandom = 0, count = 0;
for (const rival of Object.keys(data.rivals).filter((k) => !k.startsWith("_"))) {
  console.log(`\n== Contra ${rival.toUpperCase()} ==   azar | muy eficaz | poco eficaz`);
  for (const me of data.characters.order) {
    if (me === rival) continue;
    const r = rate(rival, me, random());
    const pb = best(rival, me), pw = worst(rival, me);
    sumRandom += r; count++;
    console.log(`${me.padEnd(10)} ${pct(r)}   ${pct(pb && rate(rival, me, pb))}        ${pct(pw && rate(rival, me, pw))}`);
  }
}
console.log(`\nMedia atacando al azar: ${Math.round(sumRandom / count)}% (objetivo ~60%)`);
