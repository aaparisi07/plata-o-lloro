// Simula miles de combates para comprobar el equilibrio (docs/fase2.md > Criterios de "hecho").
// Uso: npm run sim            -> resumen de noches completas jugando al azar con el equipo que se va teniendo
//      npm run sim -- duelos  -> tabla 1 contra 1 de cada personaje contra cada rival
//      npm run sim -- truc    -> 1000 partidas de truc IA contra IA, con las reglas forced activas
//      npm run sim -- rondas  -> 1000 partidas de Las Rondas con 3 a 10 jugadores al azar, con las manías activas
import { readFileSync } from 'node:fs';
import { createBattle, playerTurn, foeTurn, forceSwitch, switchTargets } from '../src/systems/battle.js';
import { playAI, newGame, options, decide, apply, actor } from '../src/systems/trucEngine.js';
import { playAI as playRondas } from '../src/systems/rondas.js';
import { soniaOptions } from '../src/systems/falla.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const data = {
  characters: load('characters'), moves: load('moves'), effectiveness: load('effectiveness'),
  rivals: load('rivals'), texts: load('texts'), balance: load('balance'), missions: load('missions'), npcs: load('npcs'),
  truc: load('truc'), duels: load('duels'), rondas: load('rondas'), falla: load('falla'),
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

// Misiones de la falla hechas (docs/misiones-falla.md): la paella al principio (unos 60 min con la cocina),
// 3 raciones; el bus si Gregor está antes de las 23:00 (de 23:00 a 00:30, más 15 de preparar): 6 vasos y
// moral alta en los 3 combates siguientes. Dos jugadores: el del azar (PAELLA y VASO son dos opciones más
// del menú, como RESPIRAR) y el listo (PAELLA solo con 40 o menos de Paciencia; VASO si no tiene uno activo).
const FB = B.falla;
function itemRandom(b) {
  const extra = ['paella', 'vaso'].filter((k) => b.items && b.items[k] > 0);
  const n = 4 + (switchTargets(b).length ? 1 : 0);
  if (extra.length && Math.random() < extra.length / (n + extra.length)) return { item: pick(extra) };
  return randomAction(b);
}
function itemSmart(b) {
  const me = b.team[b.active];
  if (b.items && b.items.paella > 0 && me.hp <= 40) return { item: 'paella' };
  if (b.items && b.items.vaso > 0 && b.vaso === 0 && Math.random() < 0.5) return { item: 'vaso' };
  return randomAction(b);
}
let itemPolicy = itemRandom;

function night(me, policy = randomAction, beforeFight = null, falla = false, forceBus = false) {
  const missions = ORDER.filter((id) => id !== me);
  const done = {};
  const team = [{ id: me, hp: MAX }];
  let rec = 0;
  let time = clockMin(M.start);
  const end = clockMin(M.end);
  const fights = [];
  const fromOf = Object.fromEntries(data.npcs.npcs.filter((n) => n.from && data.rivals[n.id]).map((n) => [n.id, clockMin(n.from)]));
  let josejaSeen = 0;
  const items = { paella: 0, vaso: 0 };
  let moralFights = 0, bus = false;
  if (falla) { time += 60; items.paella = FB.raciones.concurso; }
  while (time < end) {
    if (falla && !bus && (done.gregor || me === 'gregor' || forceBus) && time < clockMin(FB.busSale) && time >= clockMin(FB.busFrom)) {
      bus = true;
      time = clockMin(FB.busFin) + 15;
      items.vaso += 6;
      moralFights = FB.moralFights;
    }
    const pending = missions.filter((id) => !done[id]);
    if (!pending.length) break;
    let rival;
    const javiReady = pending.includes('javi') && (rec >= M.javi.recruits || time >= clockMin(M.javi.at));
    if (javiReady) rival = 'javi';
    else {
      const avail = pending.filter((id) => id !== 'javi' && !(fromOf[id] && time < fromOf[id]));
      if (!avail.length) { time += walk(); continue; }
      rival = pick(avail);
      time += walk();
      if (rival === 'joseja') while (josejaSeen < 3) { josejaSeen++; time += walk(); }
    }
    const opts = falla ? { items } : {};
    if (moralFights > 0) { opts.moral = true; moralFights--; }
    if (data.rivals[rival].special === 'truquet') {
      const r = cisTrap(team[0].id);
      if (r === 'lose') opts.patiencePenalty = data.truc.cisTruquet.loseCost;
      if (r === 'win') opts.foeDmgMult = 1 + data.truc.cisTruquet.winFoeDmgBonus;
    }
    if (beforeFight) beforeFight(rival, team);
    const size = team.length;
    const t0 = turnCount.turns;
    const won = fight(rival, team, falla ? itemPolicy : policy, opts);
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
  return { rec, fights, ids: team.map((m) => m.id), bus };
}

function nights() {
  const N = Number(process.env.SIM_N) || 3000;
  const ENDS = ['plata', 'lloro', 'solo'];
  const byRival = {}, bySize = {}, ends = {}, byMe = {}, turnsBySize = {};
  let total = 0, wins = 0, recSum = 0;
  const add = (o, k, w) => { o[k] = o[k] || [0, 0]; o[k][0] += w; o[k][1]++; };
  for (const me of ORDER) {
    for (let k = 0; k < N; k++) {
      const r = night(me);
      recSum += r.rec;
      // el final: Las Rondas con los que has bajado (tú eres el asiento 0); sin nadie, a casa solo
      const end = !r.rec ? 'solo' : playRondas(data.rondas, r.ids).winner === 0 ? 'plata' : 'lloro';
      ends[end] = (ends[end] || 0) + 1;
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
  ENDS.forEach((k) => console.log(`  ${M.final.endings[k].title.padEnd(20)} ${String(Math.round((100 * (ends[k] || 0)) / (N * ORDER.length))).padStart(3)}%`));
  // los de las 23:30 piden tirar del equipo: el mismo combate contra Javi, pero solo con el que sale primero
  const solo = [0, 0];
  for (const me of ORDER) for (let k = 0; k < N / 5; k++) {
    night(me, randomAction, (rival, team) => {
      if (rival === 'javi') add({ s: solo }, 's', fight('javi', [{ ...(team.find((m) => m.hp > 0) || team[0]) }], randomAction, { scaleAs: team.length }));
    });
  }
  console.log(`\nJavi (23:30) con todo el equipo: ${pct(byRival.javi)}   solo con el primero que sale: ${pct(solo)}`);
  // con las misiones de la falla hechas: PAELLA y VASO en el menú y moral alta tras el bus (máximo 75%)
  const runFalla = (pol, forceBus) => {
    itemPolicy = pol;
    const fw = [0, 0];
    for (const me of ORDER) for (let k = 0; k < N / 3; k++) {
      const r = night(me, randomAction, null, true, forceBus);
      r.fights.forEach((f) => { fw[0] += f.won; fw[1]++; });
    }
    return fw;
  };
  const fw = runFalla(itemRandom, true);
  const fallaOk = fw[0] / fw[1] <= 0.75;
  const fwSmart = runFalla(itemSmart, true);
  const fwNat = runFalla(itemRandom, false);
  // Sonia: los comentarios "PENDIENTE_ALEX" no salen y el umbral baja a lo que se pueda sumar
  const so = soniaOptions(data.falla.paella.sonia);
  console.log(`\nSonia: ${so.list.length} comentarios en el menú (de ${data.falla.paella.sonia.comentarios.length}), umbral ${so.umbral}`);
  console.log('\nCon las dos misiones de la falla hechas (PAELLA x3, VASO x6 y moral alta 3 combates tras el bus):');
  console.log(`  al azar (como la tabla de arriba)        ${pct(fw)}  (máximo 75%) ${fallaOk ? 'OK' : 'PASADO'}`);
  console.log(`  usando bien la paella y el vaso          ${pct(fwSmart)}`);
  console.log(`  bus solo si Gregor llega a tiempo        ${pct(fwNat)}`);
  const ok = wins / total >= 0.5 && wins / total <= 0.7 && fallaOk;
  console.log(`\n${ok ? 'OK' : 'FUERA DE RANGO'}: ${pct([wins, total])} de combates ganados.`);
  return ok;
}

// La trampa de Cis: una mano 1 contra 1; tu personaje juega con su IA y sus reglas forced
function cisTrap(me) {
  const g = playAI(data.truc, [me, 'cis'], { singleHand: true });
  return g.winner === null ? 'tie' : g.winner === 0 ? 'win' : 'lose';
}

// ---------- truc ----------
function trucSim() {
  const N = Number(process.env.SIM_N) || 1000;
  const won = {}, played = {};
  let joc = 0, hands = 0;
  for (let k = 0; k < N; k++) {
    const chars = ORDER.slice().sort(() => Math.random() - 0.5).slice(0, 4);
    const g = playAI(data.truc, chars);
    hands += g.handNo;
    if (g.jocFora) joc++;
    chars.forEach((c, s) => { played[c] = (played[c] || 0) + 1; if (s % 2 === g.winner) won[c] = (won[c] || 0) + 1; });
  }
  const T = data.truc;
  console.log(`Truc: ${N} partidas IA contra IA (parejas al azar, reglas forced activas)\n`);
  console.log('personaje     regla               ganadas');
  let ok = true;
  for (const c of ORDER) {
    const rate = (won[c] || 0) / played[c];
    const noSabe = T.noSaben.includes(c);
    const rule = noSabe ? T.ai.noSaben.forced : T.ai[c].forced;
    const good = noSabe ? rate < 0.5 : rate >= 0.3 && rate <= 0.7;
    if (!good) ok = false;
    console.log(`  ${c.padEnd(11)} ${rule.padEnd(18)} ${String(Math.round(rate * 100)).padStart(3)}%  (${played[c]})  ${good ? '' : '<-- FUERA'}`);
  }
  console.log(`\nManos por partida: ${(hands / N).toFixed(1)}   Partidas acabadas con joc fora: ${Math.round((100 * joc) / N)}%`);
  // la trampa de Cis
  const trap = { win: 0, lose: 0, tie: 0 };
  ORDER.filter((c) => c !== 'cis').forEach((c) => { for (let k = 0; k < 200; k++) trap[cisTrap(c)]++; });
  const tot = trap.win + trap.lose + trap.tie;
  console.log(`Trampa de Cis (1 mano 1 contra 1): ganas ${Math.round((100 * trap.win) / tot)}%, pierdes ${Math.round((100 * trap.lose) / tot)}%, empate ${Math.round((100 * trap.tie) / tot)}%`);
  const jf = (100 * joc) / N;
  const jfOk = jf >= 4.5 && jf <= 10.5; // joc fora en el 5-10% de las partidas (docs/fase4.md, 3.4)
  console.log(`\n${ok ? 'OK' : 'FUERA DE RANGO'}: los que saben jugar entre 30% y 70%; Juan, Joseja y Félix por debajo del 50%.`);
  console.log(`${jfOk ? 'OK' : 'FUERA DE RANGO'}: joc fora en el 5-10% de las partidas.`);
  return ok && jfOk;
}

// Las Rondas: % de victorias por personaje (victorias / partidas jugadas) y lo que se espera: Félix último y Gregor arriba
function rondasSim() {
  const N = Number(process.env.SIM_N) || 1000;
  const stats = Object.fromEntries(ORDER.map((c) => [c, { games: 0, wins: 0 }]));
  let deals = 0, players = 0;
  for (let i = 0; i < N; i++) {
    const n = 3 + Math.floor(Math.random() * 8);
    const chars = [...ORDER].sort(() => Math.random() - 0.5).slice(0, n);
    const g = playRondas(data.rondas, chars);
    if (!g.over) throw new Error('Una partida de Las Rondas no acaba');
    chars.forEach((c) => { stats[c].games++; });
    stats[chars[g.winner]].wins++;
    deals += g.dealNo; players += n;
  }
  console.log(`Las Rondas: ${N} partidas IA contra IA (3 a 10 jugadores al azar, manías activas)\n`);
  console.log('personaje     manía          ganadas');
  const rows = ORDER.map((c) => {
    const s = stats[c];
    return { c, pct: s.wins / s.games, games: s.games };
  }).sort((a, b) => b.pct - a.pct);
  rows.forEach((r) => {
    console.log(`  ${r.c.padEnd(12)}${(data.rondas.manias[r.c]?.type || '').padEnd(15)}${String(Math.round(r.pct * 100)).padStart(3)}%  (${r.games})`);
  });
  console.log(`\nRepartos por partida: ${(deals / N).toFixed(1)}   Jugadores de media: ${(players / N).toFixed(1)}`);
  const ok = rows[rows.length - 1].c === 'felix' && rows[0].c === 'gregor';
  console.log(ok ? '\nOK: Félix último y Gregor arriba.' : `\nOJO: último ${rows[rows.length - 1].c}, primero ${rows[0].c}.`);
  return ok;
}

if (process.argv[2] === 'duelos') duels();
else if (process.argv[2] === 'rondas') { if (!rondasSim()) process.exitCode = 1; }
else if (process.argv[2] === 'truc') { if (!trucSim()) process.exitCode = 1; }
else if (!nights()) process.exitCode = 1;
