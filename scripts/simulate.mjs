// Simula miles de combates para comprobar el equilibrio (docs/fase2.md > Criterios de "hecho").
// Uso: npm run sim            -> resumen de noches completas jugando al azar con el equipo que se va teniendo
//      npm run sim -- combates -> tabla de cada rival con un jugador normal que no se sabe las eficacias (el primero y con equipo)
//      npm run sim -- reloj   -> solo cuántas noches se baja a los 9 antes de las 02:00 (rápido)
//      npm run sim -- duelos  -> tabla 1 contra 1 de cada personaje contra cada rival
//      npm run sim -- truc    -> 1000 partidas de truc IA contra IA, con las reglas forced activas
//      npm run sim -- rondas  -> 1000 partidas de Las Rondas con 3 a 10 jugadores al azar, con las manías activas
import { readFileSync } from 'node:fs';
import { createBattle, playerTurn, foeTurn, forceSwitch, switchTargets, movesOf, moveEff } from '../src/systems/battle.js';
import { playAI, newGame, options, decide, apply, actor } from '../src/systems/trucEngine.js';
import { playAI as playRondas } from '../src/systems/rondas.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const data = {
  characters: load('characters'), moves: load('moves'), effectiveness: load('effectiveness'),
  rivals: load('rivals'), texts: load('texts'), balance: load('balance'), missions: load('missions'), npcs: load('npcs'),
  truc: load('truc'), duels: load('duels'), rondas: load('rondas'), falla: load('falla'),
  modos: load('modos'), estanco: load('estanco'), especiales: load('especiales'),
};
if (process.env.SIM_B) Object.assign(data.balance, JSON.parse(process.env.SIM_B)); // probar otros números sin tocar balance.json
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

let golpeEsp = 0; // el más gordo de los que van con su especial
let golpeMax = 0; // el golpe más gordo de un rival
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
    const quien = b.team[b.active], antes = quien.hp;
    r = foeTurn(b, data);
    if (r.normal === false) golpeEsp = Math.max(golpeEsp, antes - quien.hp); else golpeMax = Math.max(golpeMax, antes - quien.hp);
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


// Jugador normal que no se sabe las eficacias: va probando ataques; la mitad de las veces se acuerda de lo que ha visto
// (repite el ▲ y no vuelve al ▼) y la otra mitad elige el que le hace gracia. Respira cuando va por debajo de 35 y, si
// tiene a alguien más fresco, lo saca.
export function aprende(atento = 0.5) {
  const visto = {};
  return (b) => {
    const me = b.team[b.active], mem = (visto[me.id] ||= {});
    if (me.hp <= 35 && b.breath > 0) return 3;
    const sw = switchTargets(b).filter((i) => b.team[i].hp >= 60);
    if (me.hp <= 20 && sw.length) return { switch: pick(sw) };
    const mv = movesOf(b, data);
    const val = (i) => mem[i] ?? 1.2; // sin probar vale un poco más que uno normal
    const best = Math.max(...[0, 1, 2].map(val));
    const i = Math.random() < atento ? pick([0, 1, 2].filter((k) => val(k) === best)) : pick([0, 1, 2]);
    mem[i] = moveEff(b, mv[i]) ?? 0;
    return i;
  };
}

// Tabla de combates: % de victorias, turnos y el golpe más gordo que da cada rival
function combates() {
  const N = Number(process.env.SIM_N) || 3000;
  const rivals = ORDER;
  const mide = (r, equipo, opts, politica = aprende) => {
    let w = 0, n = 0;
    golpeMax = 0; golpeEsp = 0;
    const t0 = turnCount.turns, f0 = turnCount.fights;
    for (let k = 0; k < N; k++) {
      const team = equipo(r);
      const o = { ...opts };
      if (r === 'cis') { const x = cisTrap(team[0].id); if (x === 'lose') o.patiencePenalty = data.truc.cisTruquet.loseCost; if (x === 'win') o.foeDmgMult = 1 + data.truc.cisTruquet.winFoeDmgBonus; }
      w += fight(r, team, politica(), o); n++;
    }
    return { w: w / n, t: (turnCount.turns - t0) / (turnCount.fights - f0), golpe: golpeMax, esp: golpeEsp };
  };
  const otros = (r, k) => ORDER.filter((x) => x !== r).sort(() => Math.random() - 0.5).slice(0, k);
  const P = (x) => `${Math.round(x * 100)}%`.padStart(5);
  console.log(`Combates con un jugador normal que no se sabe las eficacias (${N} por casilla)\n`);
  console.log('rival       el primero   el primero al azar   con 3 amigos   con 6 amigos   turnos   golpe máximo');
  let ok = true;
  const primero = {}, grupo = {};
  rivals.forEach((r) => {
    const a = mide(r, () => otros(r, 1).map((id) => ({ id, hp: MAX })), { primero: true });
    const z = mide(r, () => otros(r, 1).map((id) => ({ id, hp: MAX })), { primero: true }, () => noSwitchAction);
    const equipo = (k) => (x) => otros(x, k).map((id) => ({ id, hp: 55 + Math.floor(Math.random() * 46) }));
    const b = mide(r, equipo(3), {}), c = mide(r, equipo(6), {});
    const g = Math.max(a.golpe, b.golpe, c.golpe, z.golpe);
    primero[r] = a.w;
    grupo[r] = [b.w, c.w];
    const e = Math.max(a.esp, b.esp, c.esp, z.esp);
    if (g > MAX * B.maxGolpe || e > MAX * B.maxGolpeEspecial) ok = false;
    console.log(`${r.padEnd(12)}${P(a.w)}           ${P(z.w)}             ${P(b.w)}          ${P(c.w)}         ${b.t.toFixed(1).padStart(4)}     -${g}${e ? ` (con su especial, -${e})` : ''}`);
  });
  const facil = Object.entries(primero).every(([r, w]) => r === 'alvarito' || w <= primero.alvarito);
  // Juan cabreado porque le has pisado el césped (balance.cesped): sigue en su franja
  const cab = { patiencePenalty: B.cesped.paciencia };
  const c1 = mide('juan', () => otros('juan', 1).map((id) => ({ id, hp: MAX })), { primero: true, ...cab }).w;
  const c3 = mide('juan', () => otros('juan', 3).map((id) => ({ id, hp: 55 + Math.floor(Math.random() * 46) })), cab).w;
  console.log(`\njuan, si le pisas el césped: el primero ${P(c1).trim()}, con 3 amigos ${P(c3).trim()}`);
  // las franjas: Alvarito el primero, ~80 %; los normales, 65-75 %; Cis, Félix y Joseja, 55-60 % (con 2 puntos de ruido).
  // Con el grupo grande, algo más fácil, pero nunca más del 90 %
  const DUROS = ['cis', 'felix', 'joseja'], fuera = [];
  Object.entries(primero).forEach(([r, w]) => {
    const [min, max] = r === 'alvarito' ? [0.77, 0.84] : DUROS.includes(r) ? [0.53, 0.62] : [0.63, 0.77];
    if (w < min || w > max) fuera.push(`${r} el primero ${P(w).trim()}`);
  });
  [c1, c3].forEach((w) => { if (w < 0.63 || w > 0.77) fuera.push(`juan cabreado ${P(w).trim()}`); });
  Object.entries(grupo).forEach(([r, ws]) => ws.forEach((w) => { if (w > 0.91) fuera.push(`${r} con grupo ${P(w).trim()}`); }));
  console.log(`\n${fuera.length ? 'FUERA' : 'OK'}: cada uno en su franja${fuera.length ? ` (${fuera.join(', ')})` : ''}`);
  console.log(`${facil ? 'OK' : 'FUERA'}: es el más fácil de todos los primeros`);
  console.log(`${ok ? 'OK' : 'FUERA'}: ningún golpe normal pasa del ${P(B.maxGolpe).trim()} de tu Paciencia máxima (con su especial, del ${P(B.maxGolpeEspecial).trim()})`);
  return ok && facil && !fuera.length;
}

// ---------- noche completa ----------
// Reproduce las reglas del mapa: disponibilidad por horas, Javi a las 23:30 o con 5, Joseja escondiéndose,
// el truquet de Cis, los minutos de cada charla y cada combate (andar no gasta reloj), Paciencia que se arrastra, +30% al reclutar y volver a casa al perder.
const M = data.missions.main;
const clockMin = (s) => { const [h, m] = s.split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + m; };
const B = data.balance;

// LA NOCHE con plata y objetos (docs/fase5.md): empiezas con 20 de plata, +10 por combate ganado y lo que saques
// en los minijuegos del mapa. Antes de cada combate pasas por el estanco y compras "normal": un objeto de combate
// al azar de los que te puedes permitir (el Monster solo si llevas a Gregor o a Alvarito, el Tinder solo contra Villa)
// y el tabaco a Alvarito antes de su combate (-25% de Pereza). En combate, OBJETO es una opción más del menú.
const P = data.modos.plata, E = B.estanco;
const PRICE = Object.fromEntries(data.estanco.items.map((i) => [i.id, i.price]));
const BUYABLE = ['tabaco', 'vaper', 'monster', 'pipas', 'chicles', 'tinder'];
function shopNormal(plata, bag, team, rival, maxBuys = 1) {
  const ids = team.map((m) => m.id);
  for (let n = 0; n < maxBuys; n++) {
    const ok = BUYABLE.filter((id) => PRICE[id] <= plata
      && (id !== 'monster' || ids.some((x) => E.monsterSi.includes(x)))
      && (id !== 'tinder' || (rival === 'villa' && !bag.tinder)));
    if (rival === 'alvarito' && !bag.tabaco && PRICE.tabaco <= plata) ok.push('tabaco', 'tabaco');
    if (!ok.length) break;
    const id = pick(ok);
    plata -= PRICE[id];
    bag[id] = (bag[id] || 0) + 1;
  }
  return plata;
}
function itemRandom(b) {
  const has = BUYABLE.filter((k) => b.bag && b.bag[k] > 0 && (k !== 'tinder' || b.rivalId === 'villa'));
  const n = 4 + (switchTargets(b).length ? 1 : 0);
  if (has.length && Math.random() < 1 / (n + 1)) return { item: pick(has) };
  return randomAction(b);
}
function itemSmart(b) {
  const me = b.team[b.active], bag = b.bag || {};
  if (b.rivalId === 'villa' && bag.tinder > 0) return { item: 'tinder' };
  if (me.hp <= 45) {
    if (bag.monster > 0 && E.monsterSi.includes(me.id)) return { item: 'monster' };
    if (bag.tabaco > 0 && me.id === 'alvarito') return { item: 'tabaco' };
    for (const id of ['vaper', 'pipas', 'tabaco']) if (bag[id] > 0) return { item: id };
  }
  if (bag.chicles > 0 && !b.sure && Math.random() < 0.3) return { item: 'chicles' };
  return randomAction(b);
}
let itemPolicy = itemRandom;
let shopBuys = 1, miniPlata = 0;

// Jugador normal (aprende): además de los 9, se para a hablar con 3 personas y echa una de futbolín.
// Jugador bueno (smart): se sabe las eficacias, acierta casi siempre y no se entretiene.
const smart = (acierto) => (b) => {
  const me = b.team[b.active];
  if (me.hp <= 35 && b.breath > 0) return 3;
  const sw = switchTargets(b).filter((i) => b.team[i].hp >= 60);
  if (me.hp <= 20 && sw.length) return { switch: pick(sw) };
  if (Math.random() > acierto) return pick([0, 1, 2]);
  // el más eficaz y, a igualdad, el que más pega
  const mv = movesOf(b, data), val = (i) => (moveEff(b, mv[i]) ?? 0) * 100 + (mv[i].dmg || 0);
  return [0, 1, 2].sort((i, j) => val(j) - val(i))[0];
};

// El lobo del carro: en cada trayecto desde que sale, probabilidad de que te vea y de que te pille (medido con un
// jugador automático por el mapa de verdad: ve en torno al 14 % de los trayectos; el que corre se escapa, el que se para no).
// Tras la primera bronca, el normal ya lleva tabaco: las siguientes no le quitan tiempo.
const LOBO = { ve: Number(process.env.SIM_LOBO ?? 0.15), pilla: 0.5 };
function night(me, policy = randomAction, beforeFight = null, shop = false, extra = 0, pilla = 0) {
  const missions = ORDER.filter((id) => id !== me);
  const done = {};
  const team = [{ id: me, hp: MAX }];
  let rec = 0;
  let time = clockMin(M.start) + extra; // extra: charlas y minijuegos por el camino
  const hablado = {};
  const end = clockMin(M.end);
  const fights = [];
  const fromOf = Object.fromEntries(data.npcs.npcs.filter((n) => n.from && data.rivals[n.id]).map((n) => [n.id, clockMin(n.from)]));
  const bag = {};
  let plata = P.inicio, spent = 0, lobo = 0;
  while (time < end) {
    const pending = missions.filter((id) => !done[id]);
    if (!pending.length) break;
    let rival;
    const javiReady = pending.includes('javi') && (rec >= M.javi.recruits || time >= clockMin(M.javi.at));
    if (javiReady) rival = 'javi';
    else {
      const avail = pending.filter((id) => id !== 'javi' && !(fromOf[id] && time < fromOf[id]));
      if (!avail.length) { time += B.esperarMinutos; continue; }
      rival = pick(avail);
      if (!hablado[rival]) { hablado[rival] = true; time += B.hablarMinutos; }
    }
    // el lobo, sin tabaco: bronca y a escucharle
    if (!lobo && time >= clockMin(B.lobo.sale) && Math.random() < LOBO.ve * pilla) { lobo++; time += B.lobo.castigoMin; }
    const opts = {};
    if (shop) {
      const before = plata;
      plata = shopNormal(plata, bag, team, rival, shopBuys);
      spent += before - plata;
      if (rival === 'alvarito' && bag.tabaco > 0) { bag.tabaco--; opts.foeStartFrac = 1 - E.tabacoPereza; }
      opts.bag = bag;
    }
    if (data.rivals[rival].special === 'truquet') {
      const r = cisTrap(team[0].id);
      if (r === 'lose') opts.patiencePenalty = data.truc.cisTruquet.loseCost;
      if (r === 'win') opts.foeDmgMult = 1 + data.truc.cisTruquet.winFoeDmgBonus;
    }
    opts.primero = !rec;
    if (beforeFight) beforeFight(rival, team);
    const size = team.length;
    const t0 = turnCount.turns;
    // aprende: en cada combate empieza de cero
    const won = fight(rival, team, shop ? itemPolicy : policy === aprende ? aprende() : policy, opts);
    fights.push({ rival, size, won, time, turns: turnCount.turns - t0 });
    time += won ? B.winMinutes : B.loseMinutes;
    if (shop) plata += (won ? P.combate : 0) + (Math.random() < miniPlata ? P.truc : 0);
    if (won) {
      done[rival] = true;
      if (data.characters.characters[rival]) { team.push({ id: rival, hp: MAX }); rec++; }
      const bonus = Math.round(MAX * B.recruitHeal);
      team.forEach((m) => { m.hp = Math.min(MAX, m.hp + bonus); });
    } else {
      team.forEach((m) => { m.hp = Math.max(m.hp, B.loseRestore); });
    }
  }
  return { rec, fights, ids: team.map((m) => m.id), spent, plata, time, lobo, todos: rec === missions.length && time <= end };
}

// el reloj: ¿da tiempo a bajar a los 9 antes de las 02:00?
function reloj(N) {
  const pct = ([w, n]) => `${String(Math.round((100 * w) / n)).padStart(3)}%`;
  let ok = true;
  const hhmm = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(Math.round(t) % 60).padStart(2, '0')}`;
  console.log(`\nEl reloj (charla ${B.hablarMinutos} min, combate ganado ${B.winMinutes}, perdido ${B.loseMinutes}): bajar a los 9 antes de las 02:00`);
  const normalExtra = B.minis.futbolinMinutes; // hablar con el barrio no gasta: solo un futbolín
  [['al azar', randomAction, 0], ['jugador normal', aprende, normalExtra], ['jugador bueno', smart(0.9), 0]].forEach(([name, pol, extra]) => {
    let all = 0, n = 0, rec = 0, tAll = 0, lobos = 0; const fw = [0, 0];
    for (const me of ORDER) for (let k = 0; k < N / 3; k++) {
      const r = night(me, pol, null, false, extra, pol === aprende ? LOBO.pilla : pol === randomAction ? 1 : 0);
      n++; lobos += r.lobo; rec += r.rec; if (r.todos) { all++; tAll += r.time; }
      r.fights.forEach((f) => { fw[0] += f.won; fw[1]++; });
    }
    console.log(`  ${name.padEnd(15)} ${pct([all, n])} de las noches   (gana ${pct(fw)} de los combates, baja a ${(rec / n).toFixed(1)} de media, el lobo le pilla ${(lobos / n).toFixed(1)} veces${all ? `, y si baja a los 9 acaba a las ${hhmm(tAll / all)}` : ''})`);
    if (pol === aprende) ok = all / n >= 0.33 && all / n <= 0.47;
  });
  console.log(`  ${ok ? 'OK' : 'FUERA'}: un jugador normal baja a los 9 a tiempo más o menos el 40% de las veces`);
  return ok;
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
  console.log(`Combates ganados: ${pct([wins, total])}\n`);
  console.log('Por rival:');
  Object.entries(byRival).forEach(([k, v]) => console.log(`  ${k.padEnd(14)} ${pct(v)}  (${v[1]} combates)`));
  console.log(`\nTurnos por combate de media: ${(turnCount.turns / turnCount.fights).toFixed(1)}`);
  console.log('\nPor tamaño del equipo:');
  Object.keys(bySize).sort((a, b) => a - b).forEach((k) => console.log(`  ${String(k).padStart(2)} amigos      ${pct(bySize[k])}   ${(turnsBySize[k][0] / turnsBySize[k][1]).toFixed(1)} turnos`));
  console.log('\nReclutados de media por personaje:');
  Object.entries(byMe).forEach(([k, [s, n]]) => console.log(`  ${k.padEnd(14)} ${(s / n).toFixed(1)}`));
  console.log(`\nFinales (media ${(recSum / (N * ORDER.length)).toFixed(1)} reclutados):`);
  ENDS.forEach((k) => console.log(`  ${M.final.endings[k].title.padEnd(20)} ${String(Math.round((100 * (ends[k] || 0)) / (N * ORDER.length))).padStart(3)}%`));
  const relojOk = reloj(N);
  // los de las 23:30 piden tirar del equipo: el mismo combate contra Javi, pero solo con el que sale primero
  const solo = [0, 0];
  for (const me of ORDER) for (let k = 0; k < N / 5; k++) {
    night(me, randomAction, (rival, team) => {
      if (rival === 'javi') add({ s: solo }, 's', fight('javi', [{ ...(team.find((m) => m.hp > 0) || team[0]) }], randomAction, { scaleAs: team.length }));
    });
  }
  console.log(`\nJavi (23:30) con todo el equipo: ${pct(byRival.javi)}   solo con el primero que sale: ${pct(solo)}`);
  // LA NOCHE con plata y objetos del estanco (máximo 75% de combates ganados con compras normales)
  const runShop = (pol, buys, mini) => {
    itemPolicy = pol; shopBuys = buys; miniPlata = mini;
    const fw = [0, 0]; let spent = 0, nn = 0;
    for (const me of ORDER) for (let k = 0; k < N / 3; k++) {
      const r = night(me, randomAction, null, true);
      r.fights.forEach((f) => { fw[0] += f.won; fw[1]++; });
      spent += r.spent; nn++;
    }
    return [fw, Math.round(spent / nn)];
  };
  const [fw, sp] = runShop(itemRandom, 1, 0);
  const shopOk = fw[0] / fw[1] <= 0.75;
  const [fwSmart, sp2] = runShop(itemSmart, 1, 0);
  const [fwRich, sp3] = runShop(itemSmart, 3, 0.5);
  console.log('\nLA NOCHE con plata y objetos (20 al empezar, +10 por combate ganado, 1 compra antes de cada combate):');
  console.log(`  compras normales, objetos al azar        ${pct(fw)}  (máximo 75%) ${shopOk ? 'OK' : 'PASADO'}   gasta ${sp} de plata por noche`);
  console.log(`  compras normales, objetos bien usados    ${pct(fwSmart)}   gasta ${sp2}`);
  console.log(`  hasta 3 compras + plata de minijuegos    ${pct(fwRich)}   gasta ${sp3}`);
  const ok = relojOk && shopOk;
  console.log(`\n${ok ? 'OK' : 'FUERA DE RANGO'}: la noche entera (al azar se ganan el ${pct([wins, total]).trim()} de los combates).`);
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
else if (process.argv[2] === 'combates') { if (!combates()) process.exitCode = 1; }
else if (process.argv[2] === 'reloj') { if (!reloj(Number(process.env.SIM_N) || 1500)) process.exitCode = 1; }
else if (process.argv[2] === 'rondas') { if (!rondasSim()) process.exitCode = 1; }
else if (process.argv[2] === 'truc') { if (!trucSim()) process.exitCode = 1; }
else if (!nights()) process.exitCode = 1;
