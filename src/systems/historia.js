// Modo HISTORIA (docs/historia.md): progreso de los capítulos, la partida en curso, el Tricount, las fotos
// y las estrellas. Se guarda en localStorage con el prefijo pol-historia- (punto 0 del documento).
import { PREFIX } from './save.js';
import { data } from '../data/index.js';

const KEY = `${PREFIX}progreso`;
let cache = null;
function load() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { cache = {}; }
  cache.caps ||= {}; // { id: { done, stars, fotos: [] } }
  cache.minis ||= {}; // minijuegos de la historia desbloqueados en MINIJUEGOS
  cache.run ||= null; // la partida en curso, tal y como estaba al empezar el día
  return cache;
}
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* sin almacenamiento */ }
}

export const capitulos = () => data.historia.capitulos.capitulos;
export const capDef = (id) => data.historia[id];

// bloqueado | disponible | completado (el primero siempre está abierto; cada uno abre el siguiente)
export function capEstado(i) {
  const list = capitulos();
  const p = load().caps;
  if (p[list[i].id]?.done) return 'completado';
  if (i === 0 || p[list[i - 1].id]?.done) return 'disponible';
  return 'bloqueado';
}
export const capProgreso = (id) => load().caps[id] || null;

export const historia = {
  get run() { return load().run; },
  // guarda la partida tal y como está al empezar un día (se vuelve a ese día al salir y entrar)
  saveRun(run) { load().run = JSON.parse(JSON.stringify(run)); write(); },
  clearRun() { load().run = null; write(); },
  finishCap(id, stars, fotos) {
    const c = load().caps;
    const old = c[id] || {};
    c[id] = { done: true, stars: Math.max(stars, old.stars || 0), fotos: [...new Set([...(old.fotos || []), ...fotos])] };
    load().run = null;
    write();
  },
  unlockMini(id) { const m = load().minis; const nuevo = !m[id]; m[id] = true; write(); return nuevo; },
  miniOpen: (id) => !!load().minis[id],
  reset() { cache = { caps: {}, minis: {}, run: null }; write(); },
};

// ---------- partida ----------

export function newRun(capId, me) {
  const C = capitulos().find((c) => c.id === capId);
  return {
    cap: capId, day: 0, step: 0, me,
    team: [me, ...C.quien.filter((id) => id !== me)],
    acomp: [...(C.acompanan || [])],
    pagos: [], fotos: [], logros: {}, flags: {}, hechas: {},
  };
}

// todos los del viaje (jugables y acompañantes)
export const everyone = (run) => [...run.team, ...run.acomp];

// ---------- Tricount ----------
// Cada pago: { who, concepto, total (€), entre: [ids] }. Saldos en céntimos: + le deben, - debe.
export function balances(run) {
  const b = Object.fromEntries(everyone(run).map((id) => [id, 0]));
  run.pagos.forEach((p) => {
    const cents = Math.round(p.total * 100);
    const n = p.entre.length;
    b[p.who] = (b[p.who] || 0) + cents;
    // el reparto en céntimos: los que sobran se los come el que paga
    p.entre.forEach((id, i) => { b[id] = (b[id] || 0) - Math.floor(cents / n) - (i < cents % n ? 1 : 0); });
  });
  return b;
}
export const gastado = (run) => run.pagos.reduce((s, p) => s + p.total, 0);

// el mínimo de bizums que hace falta (como mucho n-1, menos si hay grupos que cuadran entre sí)
export function minBizums(bal) {
  const vals = Object.values(bal).filter((v) => v !== 0);
  const n = vals.length;
  if (!n) return 0;
  if (n > 14) return n - 1;
  // n - (máximo número de subconjuntos disjuntos que suman 0)
  const full = (1 << n) - 1;
  const sum = new Array(1 << n).fill(0);
  for (let m = 1; m <= full; m++) { const low = m & -m; sum[m] = sum[m ^ low] + vals[31 - Math.clz32(low)]; }
  const dp = new Array(1 << n).fill(0);
  for (let m = 1; m <= full; m++) {
    let best = 0;
    for (let i = 0; i < n; i++) if (m & (1 << i)) best = Math.max(best, dp[m ^ (1 << i)]);
    dp[m] = best + (sum[m] === 0 ? 1 : 0);
  }
  return n - dp[full];
}

// ---------- estrellas ----------
// def.estrellas = { logros: [ids], fotos: total, dos: fracción, tres: fracción }
export function stars(run) {
  const E = capDef(run.cap).estrellas;
  const got = E.logros.filter((id) => run.logros[id]).length + run.fotos.length;
  const frac = got / (E.logros.length + E.fotos);
  return 1 + (frac >= E.dos ? 1 : 0) + (frac >= E.tres ? 1 : 0);
}
