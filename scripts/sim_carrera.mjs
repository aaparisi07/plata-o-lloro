// Simulador del Gran Premi de Marxalenes: la misma lógica que el juego (src/systems/carrera.js), sin pintar nada.
//   npm run sim:carrera -- [carreras]            un jugador torpe, uno normal y uno bueno contra 5 rivales al azar
//   npm run sim:carrera -- 60 coches normal    lo mismo solo con el normal, y el puesto medio de cada coche
//   npm run sim:carrera -- 60 salta normal     saltándose la clasificación (sale el 6º)
//   con nivel=facil o nivel=dificil al final, con esa dificultad: sim:carrera -- 90 - normal nivel=dificil
//   npm run sim:carrera -- atascos               clasificaciones de un manazas que se sale en todas: cuánto tarda la peor
//   npm run sim:carrera -- vueltas               vuelta rápida de cada coche con la IA, y si se atasca en algún sitio
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createTrack, createSession, startFase, step, ranking, acabar, vueltaSola, clasificar, solidoEn, boxes, sacar, acabaPpt } from '../src/systems/carrera.js';

const d = JSON.parse(readFileSync(new URL('../src/data/carrera.json', import.meta.url)));
const png = PNG.sync.read(readFileSync(new URL('../public/assets/minis/carrera/superficies.png', import.meta.url)));
const sup = new Uint8Array(png.width * png.height);
for (let i = 0; i < sup.length; i++) sup[i] = Math.round(png.data[i * 4] / 30);
const T = createTrack(d, sup, png.width, png.height);
const size = (f) => { const p = PNG.sync.read(readFileSync(new URL(`../public/assets/minis/carrera/${f}.png`, import.meta.url))); return [p.width, p.height]; };
d.deco.filter((o) => o.solido).forEach((o) => { const [w, h] = size(o.g); solidoEn(T, o, w, h); });
const ids = Object.keys(d.coches).filter((k) => k !== 'marz');

// un jugador con los mismos botones que tú (izquierda, derecha, A y B), con retraso de reflejos, mala vista y despistes
const JUGADOR = {
  torpe: { reflejo: 0.3, error: 20, frena: 0.84, levanta: 0.14, despiste: 0.16, mira: 0.3, zona: 0.18 },
  normal: { reflejo: 0.2, error: 11, frena: 0.93, levanta: 0.06, despiste: 0.07, mira: 0.3, zona: 0.12 },
  bueno: { reflejo: 0.1, error: 4, frena: 1.02, levanta: 0.01, despiste: 0.01, mira: 0.3, zona: 0.07 },
};
function mano(R, c, q, dt) {
  if (R.ppt) { const { g } = sacar(R, Math.floor(Math.random() * 3)); if (g) acabaPpt(R, g); return {}; }
  const p = manoCis(R, q);
  if (p) return p;
  const m = c.mano || (c.mano = { t: 0, err: 0, inp: {}, cola: [], desp: 0 });
  m.t -= dt; m.desp -= dt;
  if (m.t <= 0) {
    m.t = 0.1;
    m.err += (Math.random() * 2 - 1) * q.error * 0.7 - m.err * 0.12;
    if (Math.random() < q.despiste * 0.1) m.desp = 0.5 + Math.random() * 0.5;
    // anticipa dónde estará cuando el botón haga efecto, contando con lo que ya ha pulsado
    const st = (i) => (i.right ? 1 : 0) - (i.left ? 1 : 0), tasa = Math.min(c.v / d.fisica.radioMin, c.lateral / Math.max(20, c.v));
    let px = c.x, py = c.y, pa = c.a, s = c.steer;
    for (const i of [m.inp, ...m.cola.map((k) => k.inp)].slice(0, Math.round(q.reflejo * 10) + 1)) {
      s += Math.max(-0.7, Math.min(0.7, st(i) - s)); pa += tasa * s * 0.1;
      px += Math.cos(pa) * c.v * 0.1; py += Math.sin(pa) * c.v * 0.1;
    }
    const seg = T.L / T.n, j = (c.idx + Math.max(2, Math.round((34 + (q.mira + q.reflejo) * Math.max(0, c.v)) / seg))) % T.n;
    let lat = T.latIdeal[j] * 0.8 + m.err;
    // rodea al que tiene delante
    for (const b of R.vivos) {
      if (b === c) continue;
      const f = (b.x - c.x) * Math.cos(c.a) + (b.y - c.y) * Math.sin(c.a), l = -(b.x - c.x) * Math.sin(c.a) + (b.y - c.y) * Math.cos(c.a);
      if (f > 0 && f < 90 && Math.abs(l) < 24 && b.v < c.v + 5) lat = b.lat + (b.lat > 0 ? -32 : 32);
    }
    const x = T.cen[j].x + T.nor[j].x * lat, y = T.cen[j].y + T.nor[j].y * lat;
    let e = Math.atan2(y - py, x - px) - pa; e = Math.atan2(Math.sin(e), Math.cos(e));
    const v = c.perfil[(c.idx + 2) % T.n] * q.frena;
    m.cola.push({ at: R.t + q.reflejo, inp: { left: e < -q.zona, right: e > q.zona, gas: c.v < v && Math.random() > q.levanta, brake: c.v > v + 14 } });
  }
  while (m.cola.length && m.cola[0].at <= R.t) m.inp = m.cola.shift().inp;
  if (c.id === 'ra') m.inp.balon = Math.random() < 0.01;
  return m.desp > 0 ? { ...m.inp, brake: false } : m.inp;
}
const DT = 1 / 60, SALTA = process.argv.includes('salta');
const NIVEL = (process.argv.find((x) => x.startsWith('nivel=')) || 'nivel=normal').slice(6);
{ const x = process.argv.find((y) => y.startsWith('rivales=')); if (x) d.ia.nivel[NIVEL].rivales = x.slice(8).split(',').map(Number); } // para afinar
// con el eléctrico, el normal y el bueno paran a cargar cuando toca
function manoCis(R, q) {
  const c = R.player;
  if (!(c.M.paraIA || c.emb || c.pit) || (q === JUGADOR.torpe && !c.emb && !c.pit) || R.fase !== 'carrera') return null;
  if (!c.pit && (c.emb || c.bat < c.M.paraIA) && c.dist > 0 && c.s > T.entradaS - 260 && c.s < T.entradaS && c.dist < (d.vueltas - 1) * T.L) c.pit = { i: 0, fase: 'entrada' };
  if (!c.pit) return null;
  const o = boxes(R, c);
  return { left: o.steer < -0.4, right: o.steer > 0.4, gas: o.gas > 0, brake: o.brake > 0 };
}
function fase(R, q, max = 400) {
  while (R.player.fin === null && R.t < max) step(R, DT, mano(R, R.player, q, DT));
}
const mezcla = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

function carrera(tipo, yo) {
  const q = JUGADOR[tipo], otros = mezcla(ids.filter((k) => k !== yo)).slice(0, d.rivales);
  const R = createSession(T, [yo, ...otros], { me: yo, nivel: NIVEL });
  if (!SALTA) { startFase(R, 'clasificacion'); fase(R, q); }
  const mio = SALTA ? null : R.player.fin;
  const t = clasificar(R, mio);
  const sale = t.findIndex((x) => x.id === yo) + 1;
  R.cars.forEach((c) => { c.rescates = 0; c.mano = null; });
  startFase(R, 'carrera', t.map((x) => x.id)); R.player.mano = null;
  const ev = {};
  const st = step; // cuenta de paso lo que pasa
  while (R.player.fin === null && R.t < 500) { st(R, DT, mano(R, R.player, q, DT)); R.ev.forEach((e) => { const k = e.k === 'suceso' ? e.clave : e.k; ev[k] = (ev[k] || 0) + 1; }); R.ev = []; }
  const res = R.player.rescates, resIA = R.cars.reduce((s, c) => s + (c.player ? 0 : c.rescates), 0);
  const llega = acabar(R).findIndex((c) => c.player) + 1;
  return { quali: mio, sale, llega, t: R.player.fin, mejor: R.player.mejor, res, resIA, ev, orden: ranking(R).map((c) => c.id) };
}

const media = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const arg = process.argv[2] || '60';
if (arg === 'atascos') { // clasificaciones de quien no sabe jugar: ninguna se puede eternizar
  const N = Number(process.argv[3] || 40), max = 900;
  const PATOSO = {
    'a tope sin frenar': (R, c) => { const e = mano(R, c, JUGADOR.torpe, DT); return { ...e, gas: true, brake: false }; },
    'solo acelera': () => ({ gas: true }),
    'gira al azar': (R, c) => { if (!(c.azT > R.t)) { c.azT = R.t + 0.2 + Math.random() * 0.8; c.az = { gas: Math.random() < 0.8, left: Math.random() < 0.35, right: Math.random() < 0.35 }; } return c.az; },
  };
  // siempre se sale en la misma curva, hacia el mismo lado (una prueba por curva)
  for (const lado of ['left', 'right']) {
    PATOSO[`siempre fuera ${lado === 'left' ? 'izq.' : 'der.'}`] = (R, c, i) => {
      const e = mano(R, c, JUGADOR.normal, DT), s = T.control[i % T.control.length].s;
      return Math.abs(c.s - s) < 170 ? { gas: true, [lado]: true } : e;
    };
  }
  let mal = 0;
  for (const [n, f] of Object.entries(PATOSO)) {
    const v = Array.from({ length: N }, (_, i) => {
      const id = ids[i % ids.length], R = createSession(T, [id], { me: id });
      startFase(R, 'clasificacion');
      while (R.player.fin === null && R.t < max) step(R, DT, f(R, R.player, i));
      return { i, t: R.t, res: R.player.rescates || 0 };
    }).sort((a, b) => a.t - b.t);
    if (v[N - 1].t > 300) mal++;
    console.log(`${n.padEnd(18)} media ${media(v.map((x) => x.t)).toFixed(0)} s, la peor ${v[N - 1].t.toFixed(0)} s, (${v[N - 1].i}), sin acabar en 15 min ${v.filter((x) => x.t >= max).length}/${N}, rescates ${media(v.map((x) => x.res)).toFixed(1)}`);
  }
  process.exit(mal ? 1 : 0);
}
if (arg === 'vueltas') {
  for (const id of ids.concat('marz')) {
    const t = Array.from({ length: 6 }, () => vueltaSola(T, id, 0.95));
    console.log(id.padEnd(9), 'vuelta IA', media(t).toFixed(1), 's', t.some((x) => x >= 99) ? '¡NO ACABA!' : '');
  }
} else {
  const N = Number(arg);
  for (const tipo of process.argv[4] ? [process.argv[4]] : ['torpe', 'normal', 'bueno']) {
    const r = Array.from({ length: N }, (_, i) => carrera(tipo, ids[i % ids.length]));
    const top = r.filter((x) => x.llega <= 3).length / N, gana = r.filter((x) => x.llega === 1).length / N;
    console.log(`${NIVEL.padEnd(8)}${tipo.padEnd(7)} podio ${Math.round(top * 100)} %  gana ${Math.round(gana * 100)} %  puesto medio ${media(r.map((x) => x.llega)).toFixed(1)}  sale ${media(r.map((x) => x.sale)).toFixed(1)}  mejor vuelta ${media(r.map((x) => x.mejor)).toFixed(1)} s  carrera ${media(r.map((x) => x.t)).toFixed(0)} s  rescates ${media(r.map((x) => x.res)).toFixed(2)} (rivales ${media(r.map((x) => x.resIA)).toFixed(2)})  choques ${media(r.map((x) => x.ev.choque || 0)).toFixed(0)}`);
    if (process.argv[3]) { const ks = [...new Set(r.flatMap((x) => Object.keys(x.ev)))].filter((k) => !['choque', 'frase', 'luz', 'ya', 'linea', 'vuelta'].includes(k)); console.log('   por carrera:', ks.map((k) => `${k} ${media(r.map((x) => x.ev[k] || 0)).toFixed(2)}`).join('  ')); }
    if (process.argv[3] === 'coches') for (const id of ids) { const m = r.filter((_, i) => ids[i % ids.length] === id); console.log('   tú con', id.padEnd(9), 'puesto', media(m.map((x) => x.llega)).toFixed(1), ' de rival', media(r.filter((x, i) => ids[i % ids.length] !== id && x.orden.includes(id)).map((x) => x.orden.indexOf(id) + 1)).toFixed(1)); }
  }
}
