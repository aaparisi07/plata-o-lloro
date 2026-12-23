// Pruebas del motor de combate (sin navegador): node scripts/pruebas/combate_estados.mjs
//  3. cada ataque con probabilidad de estado lo pone más o menos en su porcentaje
//  4. dormido: no ataca mientras duerme (tampoco si se duerme en el mismo turno, ni con Bostezo), dura 1-3 turnos y avisa al despertar
//  5. quemadura y veneno: quitan PS al final del turno, la barra lo ve (ps del suceso) y pueden debilitar
import { readFileSync } from 'node:fs';
import { initBichos, crearBicho, crearCombate, turno, inicio, maxPs, especie, ataque, calcDano, habilidad } from '../../src/systems/bichos.js';
const load = (f) => JSON.parse(readFileSync(new URL(`../../src/data/historia/${f}.json`, import.meta.url)));
const D = { bichos: load('bichos'), ataques: load('ataques_bichos'), tipos: load('tipos_bichos'), reglas: load('reglas_aventura'), habilidades: load('habilidades') };
initBichos(D);
const A = D.ataques.ataques, R = D.reglas;
let fallos = 0;
const ok = (n, c, extra = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + (extra ? '  ' + extra : '')); if (!c) fallos++; };
const ESTADOS = { quemar: 'quemado', paralizar: 'paralizado', envenenar: 'envenenado', dormir: 'dormido', confundir: 'confuso' };
const conAtaques = (id, nivel, ats) => { const m = crearBicho(id, nivel); m.ataques = ats.map((a) => ({ id: a, pp: 99 })); return m; };
// un rival al que le afecte el ataque y el estado (sin habilidades que lo eviten)
const inmune = (st, id) => (R.estados.inmunes[st] || []).some((t) => especie(id).tipos.includes(t));
function rivalPara(aId, st) {
  const cand = D.bichos.bichos.filter((b) => habilidad({ id: b.id }) === 'normal');
  for (const b of cand) {
    if (inmune(st, b.id)) continue;
    const yo = { m: crearBicho('gatet', 50), etapas: {} }, el = { m: crearBicho(b.id, 50), etapas: {} };
    if (A[aId].potencia > 0 && calcDano(yo, el, aId, null).ef === 0) continue;
    return b.id;
  }
}

// 3. probabilidades
const N = 4000;
for (const [aId, a] of Object.entries(A)) {
  const e = a.efecto || {};
  const k = Object.keys(ESTADOS).find((x) => e[x] != null && !(x === 'dormir' && e.retardo));
  if (!k || e.obj === 'propio') continue;
  const st = ESTADOS[k], pct = e[k];
  const rid = rivalPara(aId, st);
  let pega = 0, pone = 0;
  for (let i = 0; i < N; i++) {
    const yo = conAtaques('gatet', 100, [aId]), el = conAtaques(rid, 100, ['gruñido']);
    el.ps = maxPs(el) * 50; // que no caiga
    const b = crearCombate({ equipo: [yo], rival: [el], tipo: 'salvaje', ia: 0 }); inicio(b);
    b.f.yo.m.nivel = 100;
    const ev = turno(b, { tipo: 'ataque', i: 0 });
    if (ev.some((x) => x.t === 'msg' && (x.k === 'falla' || x.k === 'noAfecta'))) continue;
    pega++;
    if (st === 'confuso' ? b.f.el.confuso > 0 || ev.some((x) => x.k === 'confunde') : el.estado === st || ev.some((x) => x.t === 'estado' && x.k === st)) pone++;
  }
  const real = (100 * pone) / Math.max(1, pega);
  ok(`3 ${a.nombre}: ${st} ${pct} %`, Math.abs(real - pct) <= Math.max(2.5, pct * 0.2), `sale ${real.toFixed(1)} % de ${pega} golpes (contra ${rid})`);
}
// Bostezo: duerme al final del turno siguiente
{
  let duerme = 0;
  for (let i = 0; i < 500; i++) {
    const yo = conAtaques('gatet', 60, ['bostezo']), el = conAtaques('gatet', 60, ['gruñido']);
    const b = crearCombate({ equipo: [yo], rival: [el], tipo: 'salvaje', ia: 0 }); inicio(b);
    turno(b, { tipo: 'ataque', i: 0 });
    const d1 = el.estado === 'dormido';
    turno(b, { tipo: 'ataque', i: 0 });
    if (!d1 && el.estado === 'dormido') duerme++;
  }
  ok('3 Bostezo: duerme al acabar el turno siguiente', duerme === 500, `${duerme}/500`);
}

// 4. dormido
{
  let atacaDormido = 0, turnosMal = 0, sinAviso = 0, sinDormir = 0;
  const cuenta = {};
  for (let i = 0; i < 2000; i++) {
    // el rival es más rápido y le duerme; tú intentas atacar ese mismo turno y los siguientes
    const yo = conAtaques('gatet', 30, ['placaje']), el = conAtaques('gatet', 30, ['somnifero']);
    el.ataques[0].pp = 1; // solo lo usa una vez: luego "forcejea" sin estados
    const b = crearCombate({ equipo: [yo], rival: [el], tipo: 'salvaje', ia: 0 }); inicio(b);
    b.f.yo.m.ps = yo.ps = maxPs(yo) * 50; el.ps = maxPs(el) * 50;
    b.f.el.etapas.velocidad = 6; // va primero
    let dormidoDesde = null, desperto = null;
    for (let t = 0; t < 8 && !b.fin; t++) {
      const antes = yo.estado === 'dormido';
      const ev = turno(b, { tipo: 'ataque', i: 0 });
      const puso = ev.some((x) => x.t === 'estado' && x.k === 'dormido' && x.m === yo);
      if (puso && dormidoDesde == null) dormidoDesde = t;
      const usa = ev.some((x) => x.t === 'usa' && x.lado === 'yo');
      const despierta = ev.findIndex((x) => x.t === 'estado' && x.k === 'despierta' && x.m === yo);
      const usaI = ev.findIndex((x) => x.t === 'usa' && x.lado === 'yo');
      // atacar estando dormido: o ya dormía al empezar el turno y ataca sin despertarse antes, o se duerme y luego ataca
      if (usa && ((antes && (despierta < 0 || despierta > usaI)) || (puso && ev.findIndex((x) => x.t === 'estado' && x.k === 'dormido') < usaI))) atacaDormido++;
      if (despierta >= 0 && desperto == null) { desperto = t; if (!ev[despierta]) sinAviso++; }
    }
    if (dormidoDesde == null) { sinDormir++; continue; }
    if (desperto == null) { sinAviso++; continue; }
    const perdidos = desperto - dormidoDesde; // turnos sin poder atacar (contando el turno en que se durmió)
    cuenta[perdidos] = (cuenta[perdidos] || 0) + 1;
    if (perdidos < R.estados.dormido.turnos[0] || perdidos > R.estados.dormido.turnos[1]) turnosMal++;
  }
  ok('4 dormido: nunca ataca mientras duerme (ni el turno en que le duermen)', atacaDormido === 0, `${atacaDormido} veces`);
  ok(`4 dormido: pierde entre ${R.estados.dormido.turnos.join(' y ')} turnos`, turnosMal === 0, JSON.stringify(cuenta));
  ok('4 dormido: siempre avisa al despertar', sinAviso === 0, `${sinAviso} sin aviso, ${sinDormir} sin dormir (falló el Somnífero)`);
}
// 4b. con Bostezo, tampoco ataca dormido
{
  let mal = 0;
  for (let i = 0; i < 500; i++) {
    const yo = conAtaques('gatet', 30, ['placaje']), el = conAtaques('gatet', 30, ['bostezo']);
    el.ataques[0].pp = 1;
    const b = crearCombate({ equipo: [yo], rival: [el], tipo: 'salvaje', ia: 0 }); inicio(b);
    yo.ps = maxPs(yo) * 50; el.ps = maxPs(el) * 50;
    for (let t = 0; t < 6 && !b.fin; t++) {
      const antes = yo.estado === 'dormido';
      const ev = turno(b, { tipo: 'ataque', i: 0 });
      const usaI = ev.findIndex((x) => x.t === 'usa' && x.lado === 'yo');
      const desp = ev.findIndex((x) => x.k === 'despierta' && x.m === yo);
      if (antes && usaI >= 0 && (desp < 0 || desp > usaI)) mal++;
    }
  }
  ok('4 Bostezo: no ataca dormido', mal === 0, `${mal} veces`);
}

// 5. quemadura y veneno
for (const st of ['quemado', 'envenenado']) {
  const yo = conAtaques('gatet', 30, ['gruñido']), el = conAtaques('gatet', 30, ['gruñido']);
  yo.estado = st;
  const b = crearCombate({ equipo: [yo], rival: [el], tipo: 'salvaje', ia: 0 }); inicio(b);
  const ps0 = yo.ps;
  const ev = turno(b, { tipo: 'ataque', i: 0 });
  const d = ev.find((x) => x.t === 'dano' && x.lado === 'yo' && x.k);
  const esperado = Math.max(1, Math.floor(maxPs(yo) * R.estados[st].danoFraccion));
  ok(`5 ${st}: quita PS al final del turno`, d && ps0 - yo.ps === esperado && d.n === esperado, `${ps0} → ${yo.ps} (esperado -${esperado})`);
  ok(`5 ${st}: el suceso lleva los PS de ese momento (la barra baja)`, d && d.ps === yo.ps);
  // con un golpe antes en el mismo turno, el golpe enseña los PS de después del golpe, no los del final
  const yo2 = conAtaques('gatet', 30, ['gruñido']), el2 = conAtaques('gatet', 40, ['placaje']);
  yo2.estado = st;
  const b2 = crearCombate({ equipo: [yo2], rival: [el2], tipo: 'salvaje', ia: 0 }); inicio(b2);
  const ev2 = turno(b2, { tipo: 'ataque', i: 0 });
  const golpe = ev2.find((x) => x.t === 'dano' && x.lado === 'yo' && !x.k), q = ev2.find((x) => x.t === 'dano' && x.lado === 'yo' && x.k);
  ok(`5 ${st}: tras un golpe, la barra baja dos veces (golpe y ${st})`, golpe && q && golpe.ps > q.ps && q.ps === yo2.ps, golpe && q ? `${golpe.ps} → ${q.ps}` : '');
  // puede debilitar
  const yo3 = conAtaques('gatet', 30, ['gruñido']), el3 = conAtaques('gatet', 30, ['gruñido']);
  yo3.estado = st; yo3.ps = 1;
  const b3 = crearCombate({ equipo: [yo3], rival: [el3], tipo: 'salvaje', ia: 0 }); inicio(b3);
  const ev3 = turno(b3, { tipo: 'ataque', i: 0 });
  ok(`5 ${st}: puede debilitar`, yo3.ps === 0 && ev3.some((x) => x.t === 'ko') && b3.fin === 'derrota', `fin ${b3.fin}`);
}
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK');
process.exit(fallos ? 1 : 0);
