// Cuántas veces se gana cada minijuego de rajarse: npm run sim:rajarse   (n=4000 partidas de cada)
// Las reglas y los números son los del juego (systems/rajarse.js y data/rajarse.json). Los jugadores son supuestos:
// lo que acierta, lo que tarda y lo que se equivoca cada uno está en JUGADORES. Objetivo: el normal, un 65 %.
import { readFileSync } from 'node:fs';
import * as R from '../src/systems/rajarse.js';

const D = JSON.parse(readFileSync(new URL('../src/data/rajarse.json', import.meta.url))), J = D.juegos;
const N = Number((process.argv.find((a) => a.startsWith('n=')) || 'n=4000').slice(2));
const azar = Math.random;
const gauss = () => Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());

const JUGADORES = {
  torpe: {
    ra: [0.9, 0.5], alex: 0.5, villa: 0.6, cis: 0.5, // ra: en las fáciles y en las difíciles
    juan: 0.65, // de cada dato, si se acuerda bien de si salía
    pesca: { ve: 1, tarda: 2.4, atina: 0.5, basura: 0.15 }, // segundos en verlo y entre toque y toque
    monster: { ritmo: 5.6, frena: 1.2, vuelve: 0.4, mide: 0.25 }, // pulsaciones/s; a qué altura de la barra afloja
    bebe: { tarda: 1.55, varia: 0.45, falla: 0.08, trampa: 0.55 },
    felix: { duda: 4.5, sabe: 0 }, // cuánto se equivoca al calcular lo que despierta cada cosa, y si ya le conoce
  },
  normal: {
    ra: [0.97, 0.62], alex: 0.71, villa: 0.78, cis: 0.71, juan: 0.87,
    pesca: { ve: 0.7, tarda: 1.9, atina: 0.62, basura: 0.1 },
    monster: { ritmo: 6.6, frena: 0.82, vuelve: 0.45, mide: 0.13 },
    bebe: { tarda: 1.15, varia: 0.33, falla: 0.045, trampa: 0.75 },
    felix: { duda: 2, sabe: 0 },
  },
  bueno: {
    ra: [1, 0.8], alex: 0.92, villa: 0.94, cis: 0.9, juan: 0.96,
    pesca: { ve: 0.35, tarda: 0.9, atina: 0.88, basura: 0.02 },
    monster: { ritmo: 7.6, frena: 0.85, vuelve: 0.6, mide: 0.05 },
    bebe: { tarda: 0.85, varia: 0.22, falla: 0.015, trampa: 0.93 },
    felix: { duda: 1.2, sabe: 0.8 },
  },
};

// el ruido que parece que hace cada cosa, a ojo
const PARECE = { almohada: 0, pluma: 0, cubo_agua: 4, movil: 2, gallo: 4, despertador: 5, aspiradora: 5, cacerola: 5, trompeta: 6, masclet: 8 };

const preguntas = (lista, p, need) => lista.filter((q) => azar() < p(q)).length >= need;
const JUEGOS = {
  gregor(j) {
    const M = { x0: -30, x1: 350, y0: 90, y1: 300 }, P = R.nuevaPesca(J.gregor, M), dt = 1 / 30, visto = new Map();
    let libre = 0.6;
    while (!P.fin) {
      R.pasoPesca(P, dt);
      P.peces.forEach((p) => { if (p.x > 0 && p.x < 320 && !visto.has(p)) visto.set(p, P.t + j.ve * (0.7 + azar() * 0.6)); });
      if (P.t < libre) continue;
      const hay = P.peces.filter((p) => visto.get(p) <= P.t && p.x > 0 && p.x < 320);
      const malos = hay.filter((p) => p.puntos < 0), buenos = hay.filter((p) => p.puntos > 0).sort((a, b) => b.puntos - a.puntos);
      const a = malos.length && azar() < j.basura ? malos[0] : buenos[0];
      if (!a) continue;
      libre = P.t + j.tarda * (0.75 + azar() * 0.5);
      if (azar() < j.atina * (a.puntos === 3 ? 0.75 : 1)) R.pesca(P, a);
    }
    return R.ganaPesca(P);
  },
  // la misma pesca, con el teclado o la cruceta: hay que llevar el anzuelo hasta el pez
  gregorCruceta(j) {
    const G = J.gregor, M = { x0: -30, x1: 350, y0: 90, y1: 300 }, P = R.nuevaPesca(G, M), dt = 1 / 30, anz = { x: 160, y: 130 };
    let libre = 0.8, va = null, listo = 0;
    while (!P.fin) {
      R.pasoPesca(P, dt);
      if (va && !P.peces.includes(va)) va = null;
      if (!va && P.t >= libre) { // el que antes alcanza (el dorado, si se ve capaz)
        const cuesta = (p) => { const x = p.x + p.dir * p.v * 0.5, d = Math.max(Math.abs(x - anz.x), Math.abs(p.y - anz.y)) / G.anzuelo.v; return (x < 5 || x > 315 ? 9 : 0) + d - (p.puntos === 3 ? 0.4 : 0); };
        const buenos = P.peces.filter((p) => p.puntos > 0 && p.x > 0 && p.x < 320).sort((a, b) => cuesta(a) - cuesta(b));
        va = buenos[0] || null; listo = P.t + j.ve + 0.3;
      }
      if (!va || P.t < listo) continue;
      const dx = va.x - anz.x, dy = va.y - anz.y, paso = G.anzuelo.v * dt;
      if (Math.abs(dx) > 10) anz.x += Math.sign(dx) * paso;
      if (Math.abs(dy) > 8) anz.y += Math.sign(dy) * paso;
      const lejos = Math.hypot(Math.max(0, Math.abs(dx) - 16), Math.max(0, Math.abs(dy) - 9));
      if (lejos > G.anzuelo.radio * 0.8) continue;
      // marcado: pulsa A (a veces tarde, o se lleva la bota de al lado)
      // (el anzuelo se queda pegado al pez que brilla: se falla menos que tocando)
      if (azar() < Math.min(0.97, j.atina * 1.1)) { const mala = P.peces.find((p) => p.puntos < 0 && Math.hypot(p.x - anz.x, p.y - anz.y) < G.anzuelo.radio); R.pesca(P, mala && azar() < j.basura * 3 ? mala : va); }
      va = null; libre = P.t + j.tarda * 0.75;
    }
    return R.ganaPesca(P);
  },
  ra: (j) => preguntas(R.preguntasRa(J.ra), (q) => j[q.tipo === 'facil' ? 0 : 1], J.ra.aciertos),
  alex: (j) => preguntas(R.preguntasAlex(J.alex), () => j, J.alex.aciertos),
  villa: (j) => preguntas(R.preguntasVilla(J.villa), () => j, J.villa.aciertos),
  juan: (j) => preguntas(R.historiaJuan(J.juan).preguntas, () => j, J.juan.aciertos),
  alvarito(j) {
    const S = R.nuevoMonster(J.alvarito.monster), dt = 1 / 60;
    let sig = 0.3, afloja = false, frena = j.frena;
    while (S.gana === null) {
      R.pasoMonster(S, dt);
      if (!afloja && S.barra > frena) { afloja = true; }
      if (afloja && S.barra < j.vuelve) { afloja = false; frena = j.frena + gauss() * j.mide; }
      if (S.parado > 0) { sig = S.t + S.parado + 0.25; afloja = false; continue; }
      if (S.t < sig || afloja) continue;
      R.trago(S);
      sig = S.t + (1 / j.ritmo) * (0.8 + azar() * 0.4);
    }
    return S.gana;
  },
  joseja(j) {
    const S = R.nuevoBebe(J.joseja), dt = 1 / 30;
    let cuando = null;
    while (S.fin === null) {
      R.pasoBebe(S, dt);
      if (!S.pide) { cuando = null; continue; }
      if (cuando === null) cuando = S.t + Math.max(0.35, j.tarda + gauss() * j.varia) + (S.trampa ? 0.35 : 0);
      if (S.t < cuando) continue;
      R.da(S, azar() < j.falla || (S.trampa && azar() > j.trampa) ? 'mantita' : S.pide);
      cuando = null;
    }
    return S.fin;
  },
  felix(j) {
    const s = R.sacaFelix(J.felix), v = (id) => J.felix.objetos[id].valor, ve = (id) => PARECE[id] * (1 - j.sabe) + v(id) * j.sabe;
    return s.map((id) => [id, ve(id) + gauss() * j.duda]).sort((a, b) => b[1] - a[1]).slice(0, J.felix.usas).reduce((a, [id]) => a + v(id), 0) >= J.felix.llega;
  },
  cis: (j) => preguntas(R.preguntasCis(J.cis), () => j, J.cis.aciertos),
};
const CLAVE = { gregor: 'pesca', gregorCruceta: 'pesca', alvarito: 'monster', joseja: 'bebe' };

console.log(`Se gana (${N} partidas de cada):\n  ${''.padEnd(34)}torpe  normal  bueno`);
const media = { torpe: 0, normal: 0, bueno: 0 }, fuera = [];
for (const [id, f] of Object.entries(JUEGOS)) {
  const r = Object.entries(JUGADORES).map(([k, j]) => { let n = 0; for (let i = 0; i < N; i++) if (f(j[CLAVE[id] || id])) n++; const p = (n / N) * 100; if (J[id]) media[k] += p / 9; return p; });
  if (r[1] < 58 || r[1] > 72) fuera.push(id);
  console.log(`  ${(J[id] ? id : '').padEnd(10)}${(J[id]?.nombre || 'La pesca, con cruceta').padEnd(24)}${r.map((p) => `${Math.round(p)} %`.padStart(5)).join('   ')}`);
}
console.log(`  ${'media'.padEnd(34)}${Object.values(media).map((p) => `${Math.round(p)} %`.padStart(5)).join('   ')}`);

// la noche: con 9 amigos detrás (uno es Javi, que no se raja)
const q = 8 * D.reglas.prob;
console.log(`\nEn una noche con los 9: se intentan rajar ${q.toFixed(1)} de media, y se bajan ${Object.entries(media).map(([k, p]) => `${(q * (1 - p / 100)).toFixed(1)} (${k})`).join(', ')}.`);
console.log(fuera.length ? `\nFuera del 58-72 % con el normal: ${fuera.join(', ')}` : '\nOK: el normal gana entre el 58 y el 72 % en todos.');
process.exit(fuera.length ? 1 : 0);
