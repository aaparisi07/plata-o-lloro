// Cuántas veces se aparca el i20 en cada nivel: npm run sim:i20   (n=400 intentos por nivel)
// La física es la del juego (systems/i20.js). El jugador sabe por dónde se entra (tabla de caminos), pero ve
// la posición a ojo, reacciona tarde, a veces gira al revés (marcha atrás) y se pasa al parar.
import { readFileSync } from 'node:fs';
import { SECONDS, layout, mueve, dentro, hits, angErr } from '../src/systems/i20.js';

const G = JSON.parse(readFileSync(new URL('../src/data/graficos.json', import.meta.url))).i20;
const N = Number((process.argv.find((a) => a.startsWith('n=')) || 'n=400').slice(2));
const ALTOS = { 'escritorio (240)': 240, 'iPhone 13 (410)': 410 };
const J = {
  //        cada cuánto decide, retraso, error a ojo (px y grados), gira al revés, no sabe qué hacer, a qué velocidad va
  torpe: { cada: 0.55, reflejo: 0.32, px: 3.2, gr: 6, reves: 0.2, lio: 0.12, v: 30 },
  normal: { cada: 0.4, reflejo: 0.24, px: 2, gr: 4, reves: 0.1, lio: 0.05, v: 26 },
  bueno: { cada: 0.28, reflejo: 0.18, px: 1, gr: 2, reves: 0.03, lio: 0.01, v: 28 },
};
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const DX = 4, NA = 48, TAU = 2 * Math.PI, S = 8, W = 320;
const mod = (a) => ((a % TAU) + TAU) % TAU;
// los 6 movimientos: adelante o atrás, con el volante a un lado, recto o al otro
const MOV = [1, -1].flatMap((d) => [-1, 0, 1].map((g) => ({ d, g })));
function va(c, m, n = 2) { // S px de camino
  let { x, y, a } = c;
  for (let i = 0; i < n; i++) { a += (m.d * (S / n) * Math.tan(m.g * 0.5)) / G.coche.batalla; x += Math.cos(a) * m.d * (S / n); y += Math.sin(a) * m.d * (S / n); }
  return { x, y, a };
}
// lo que falta desde cada casilla (posición y rumbo): Dijkstra hacia atrás desde el hueco
function caminos(L, H) {
  const nx = Math.ceil(W / DX), ny = Math.ceil(H / DX), id = (c) => { const i = Math.floor(c.x / DX), j = Math.floor(c.y / DX); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : (j * nx + i) * NA + (Math.round((mod(c.a) / TAU) * NA) % NA); };
  const T = nx * ny * NA, cost = new Float32Array(T).fill(1e9), libre = new Uint8Array(T), todo = [...L.obs, ...L.walls];
  const de = (k) => { const q = Math.floor(k / NA); return { x: ((q % nx) + 0.5) * DX, y: (Math.floor(q / nx) + 0.5) * DX, a: ((k % NA) / NA) * TAU }; };
  let cola = [];
  const dj = { ...L, margen: -2, grados: 7 };
  for (let k = 0; k < T; k++) { const c = de(k); libre[k] = todo.some((r) => hits(G.coche, c.x, c.y, c.a, r)) ? 0 : 1; if (libre[k] && dentro(G, dj, c)) { cost[k] = 0; cola.push(k); } }
  while (cola.length) { // por oleadas (todos los pasos cuestan 1)
    const sig = [];
    for (const k of cola) for (const m of MOV) { const p = id(va(de(k), { d: -m.d, g: m.g })); if (p >= 0 && libre[p] && cost[p] > cost[k] + 1) { cost[p] = cost[k] + 1; sig.push(p); } }
    cola = sig;
  }
  return (c) => { const k = id(c); return k < 0 ? 1e9 : cost[k]; };
}

function intento(L, falta, j) {
  const c = { ...L.start, v: 0, steer: 0 }, dt = 1 / 60;
  let t = 0, roces = 0, cool = 0, quieto = 0, sig = 0.4, m = null, prox = null, enA = 0;
  while (t < SECONDS) {
    t += dt; cool -= dt;
    if (t >= sig) {
      sig = t + j.cada * (0.8 + Math.random() * 0.4);
      const ve = { x: c.x + gauss() * j.px, y: c.y + gauss() * j.px, a: c.a + gauss() * j.gr * Math.PI / 180 };
      if (dentro(G, L, ve) && dentro(G, { ...L, margen: L.margen + 1 }, c)) prox = { para: true };
      else {
        // el que menos falta después de dos pasos; cambiar de marcha da pereza
        let mejor = null, val = 1e9;
        for (const q of MOV) { const p1 = va(ve, q); let v = falta(p1); if (v > 1e8) continue; v = Math.min(v, 1 + falta(va(p1, q))); v += m && m.d !== q.d ? 1.5 : 0; v += Math.random() * 0.3; if (v < val) { val = v; mejor = q; } }
        prox = mejor || { d: Math.random() < 0.5 ? 1 : -1, g: 0 };
        if (Math.random() < j.reves * (prox.d < 0 ? 1.6 : 0.6)) prox = { ...prox, g: -prox.g };
        if (Math.random() < j.lio) prox = MOV[Math.floor(Math.random() * 6)];
      }
      enA = t + j.reflejo;
    }
    if (prox && t >= enA) { m = prox; prox = null; }
    const inp = {};
    if (m?.para) inp.freno = true;
    else if (m) { const v = c.v * m.d; if (v < 0) inp.freno = Math.abs(c.v) > 1.5; if (!inp.freno && v < j.v) inp[m.d > 0 ? 'up' : 'down'] = true; if (m.g < 0) inp.left = true; if (m.g > 0) inp.right = true; }
    const toca = mueve(G, L, c, inp, dt);
    if (toca) { if (toca !== 'pared' && cool <= 0) { roces++; cool = 0.7; if (roces >= 3) return { ok: false, por: 'roces', t }; } continue; }
    if (c.v === 0 && dentro(G, L, c)) { quieto += dt; if (quieto >= 1) return { ok: true, t, roces, pts: Math.max(0, Math.round(SECONDS - t) + Math.round(20 * (1 - angErr(c, L) / L.grados)) - roces * 10) }; } else quieto = 0;
  }
  return { ok: false, por: 'tiempo', t };
}

for (const [nombre, H] of Object.entries(ALTOS)) {
  console.log(`\n${nombre}`);
  for (let n = 0; n < G.niveles.length; n++) {
    const L = layout(G, n, W, H, 26), falta = caminos(L, H);
    const fila = Object.entries(J).map(([k, j]) => {
      const r = Array.from({ length: N }, () => intento(L, falta, j)), ok = r.filter((x) => x.ok), med = ok.reduce((a, x) => a + x.t, 0) / (ok.length || 1);
      return `${k} ${((ok.length / N) * 100).toFixed(0)} % (${med.toFixed(0)} s; roces ${r.filter((x) => x.por === 'roces').length}, tiempo ${r.filter((x) => x.por === 'tiempo').length})`;
    });
    console.log(`  nivel ${n + 1}: ${fila.join('   ')}   pasos ${falta(L.start)}`);
  }
}
