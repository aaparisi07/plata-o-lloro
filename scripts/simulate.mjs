// Simula miles de combates para comprobar el equilibrio (docs/fase2.md > Criterios de "hecho").
// Uso: npm run sim            -> resumen de noches completas jugando al azar con el equipo que se va teniendo
//      npm run sim -- duelos  -> tabla 1 contra 1 de cada personaje contra cada rival
import { readFileSync } from 'node:fs';
import { createBattle, playerTurn, foeTurn, forceSwitch, switchTargets } from '../src/systems/battle.js';
import { deal, compare } from '../src/systems/truc.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const data = {
  characters: load('characters'), moves: load('moves'), effectiveness: load('effectiveness'),
  rivals: load('rivals'), texts: load('texts'), balance: load('balance'), missions: load('missions'), npcs: load('npcs'),
  truc: load('truc'), duels: load('duels'),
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

const turnCount = { turns: 0, fights: 0 }; // para ver cuánto duran los combates
export function fight(rival, team, policy = randomAction, opts = {}) {
  const b = createBattle(rival, team, data, opts);
  turnCount.fights++;
  for (let turn = 0; turn < 300; turn++) {
    turnCount.turns++;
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


// ---------- noche completa ----------
// Reproduce las reglas del mapa: disponibilidad por horas, Javi a las 23:30 o con 5, Joseja escondiéndose,
// el truquet de Cis, +30 min por combate, Paciencia que se arrastra, +30% al reclutar y volver a casa al perder.
const M = data.missions.main;
const clockMin = (s) => { const [h, m] = s.split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + m; };
const B = data.balance;
const walk = () => 3 + Math.floor(Math.random() * 6); // minutos andando hasta el siguiente (≈ 12-35 casillas)

function night(me, policy = randomAction, beforeFight = null) {
  const missions = ORDER.map((id) => (id === me ? M.replaceOwn[id] : id)).filter(Boolean);
  const done = {};
  const team = [{ id: me, hp: MAX }];
  let rec = 0;
  let time = clockMin(M.start);
  const end = clockMin(M.end);
  const fights = [];
  const fromOf = Object.fromEntries(data.npcs.npcs.filter((n) => n.from).map((n) => [n.id, clockMin(n.from)]));
  let josejaSeen = 0;
  while (time < end) {
    const pending = missions.filter((id) => !done[id]);
    if (!pending.length) break;
    let rival;
    const javiReady = pending.includes('javi') && (rec >= M.javi.recruits || time >= clockMin(M.javi.at));
    if (javiReady) rival = 'javi';
    else {
      const avail = pending.filter((id) => id !== 'javi' && !(fromOf[id] && time < fromOf[id])
        && !(id === 'juan_valencia' && !done.juan));
      if (!avail.length) { time += walk(); continue; }
      rival = pick(avail);
      time += walk();
      if (rival === 'joseja') while (josejaSeen < 3) { josejaSeen++; time += walk(); }
    }
    const opts = {};
    if (data.rivals[rival].special === 'truquet') {
      const { mine, cis } = deal(data.truc);
      const r = compare(pick(mine), pick(cis));
      if (r === 'lose') opts.patiencePenalty = data.truc.cisTruquet.loseCost;
      if (r === 'win') opts.foeDmgMult = 1 + data.truc.cisTruquet.winFoeDmgBonus;
    }
    if (beforeFight) beforeFight(rival, team);
    const size = team.length;
    const t0 = turnCount.turns;
    const won = fight(rival, team, policy, opts);
    fights.push({ rival, size, won, time, turns: turnCount.turns - t0 });
    time += won ? B.winMinutes : B.loseMinutes;
    if (won) {
      done[rival] = true;
      if (data.characters.characters[rival]) { team.push({ id: rival, hp: MAX }); rec++; }
      const bonus = Math.round(MAX * B.recruitHeal);
      team.forEach((m) => { m.hp = Math.min(MAX, m.hp + bonus); });
    } else {
      team.forEach((m) => { m.hp = Math.max(m.hp, B.loseRestore); });
      time += walk(); // vuelta desde casa
    }
  }
  return { rec, fights };
}

function nights() {
  const N = Number(process.env.SIM_N) || 3000;
  const tiers = M.tiers;
  const byRival = {}, bySize = {}, ends = {}, byMe = {}, turnsBySize = {};
  let total = 0, wins = 0, recSum = 0;
  const add = (o, k, w) => { o[k] = o[k] || [0, 0]; o[k][0] += w; o[k][1]++; };
  for (const me of ORDER) {
    for (let k = 0; k < N; k++) {
      const r = night(me);
      recSum += r.rec;
      ends[tiers.find((t) => r.rec >= t.min).title] = (ends[tiers.find((t) => r.rec >= t.min).title] || 0) + 1;
      add(byMe, me, r.rec);
      r.fights.forEach((f) => { total++; wins += f.won; add(byRival, f.rival, f.won); add(bySize, f.size, f.won); add(turnsBySize, f.size, f.turns); });
    }
  }
  const pct = ([w, n]) => `${String(Math.round((100 * w) / n)).padStart(3)}%`;
  console.log(`Noches completas jugando al azar (${N} por personaje, ${N * ORDER.length} en total)\n`);
  console.log(`Combates ganados: ${pct([wins, total])}  (objetivo 50-70%)\n`);
  console.log('Por rival:');
  Object.entries(byRival).forEach(([k, v]) => console.log(`  ${k.padEnd(14)} ${pct(v)}  (${v[1]} combates)`));
  console.log(`\nTurnos por combate de media: ${(turnCount.turns / turnCount.fights).toFixed(1)}`);
  console.log('\nPor tamaño del equipo:');
  Object.keys(bySize).sort((a, b) => a - b).forEach((k) => console.log(`  ${String(k).padStart(2)} amigos      ${pct(bySize[k])}   ${(turnsBySize[k][0] / turnsBySize[k][1]).toFixed(1)} turnos`));
  console.log('\nReclutados de media por personaje:');
  Object.entries(byMe).forEach(([k, [s, n]]) => console.log(`  ${k.padEnd(14)} ${(s / n).toFixed(1)}`));
  console.log(`\nFinales (media ${(recSum / (N * ORDER.length)).toFixed(1)} reclutados):`);
  tiers.forEach((t) => console.log(`  ${t.title.padEnd(18)} ${String(Math.round((100 * (ends[t.title] || 0)) / (N * ORDER.length))).padStart(3)}%`));
  // los de las 23:30 piden tirar del equipo: el mismo combate contra Javi, pero solo con el que sale primero
  const solo = [0, 0];
  for (const me of ORDER) for (let k = 0; k < N / 5; k++) {
    night(me, randomAction, (rival, team) => {
      if (rival === 'javi') add({ s: solo }, 's', fight('javi', [{ ...(team.find((m) => m.hp > 0) || team[0]) }], randomAction, { scaleAs: team.length }));
    });
  }
  console.log(`\nJavi (23:30) con todo el equipo: ${pct(byRival.javi)}   solo con el primero que sale: ${pct(solo)}`);
  const ok = wins / total >= 0.5 && wins / total <= 0.7;
  console.log(`\n${ok ? 'OK' : 'FUERA DE RANGO'}: ${pct([wins, total])} de combates ganados.`);
  return ok;
}

if (process.argv[2] === 'duelos') duels();
else if (!nights()) process.exitCode = 1;
