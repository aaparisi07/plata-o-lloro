// Misiones de la falla (docs/misiones-falla.md): Concurso de paellas y Bus fallero. Lógica sin Phaser
// (estado, puntos y reglas) para el mapa, las escenas de los minijuegos, el móvil y el simulador.
// Textos en src/data/falla.json; números en balance.json > falla.

export const INGREDIENTS = ['paella', 'garrofo', 'azafran', 'bajoqueta', 'pollo', 'conejo'];

// estado nuevo de una noche (state.falla)
export function newFallaState() {
  return {
    paella: {
      stage: 'none', // none | listed | done
      got: {}, // ingrediente -> true
      claudiaAsked: false, tofu: false,
      franAsked: false, canas: null, // { foam } mientras llevas las cañas
      score: null,
    },
    bus: {
      stage: 'none', // none | bizum | blocked | mezcla | ready | done | left | missed
      paid: {}, juanAsks: 0, blockedOnce: false, felixOut: false,
      vasos: 0, garrafas: [], promesasRotas: 0, kicked: false, leftAt: null,
      stranded: [], // [{ id, hp, x, y }] amigos que se quedaron en tierra (están en la falla)
    },
  };
}

// ---------- paella ----------

export const hasAll = (p) => INGREDIENTS.every((k) => p.got[k]);

// Sonia: los comentarios sin escribir ("PENDIENTE_ALEX" o vacíos) no salen; el umbral baja si con los que
// quedan no se puede llegar (lo máximo que suman los 3 mejores).
export const isPending = (c) => !c.text || !c.text.trim() || c.text.includes('PENDIENTE_ALEX');
export function soniaOptions(S) {
  const list = S.comentarios.filter((c) => !isPending(c));
  const best = list.map((c) => c.pts).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  return { list, umbral: Math.min(S.umbral, best) };
}

// Cocinar: 7 ingredientes (10 puntos cada uno si se echan a tiempo con el fuego en verde, 4 si el fuego no
// estaba bien, 0 si se pasa el aviso), hasta 20 por mantener el fuego en verde y 10 por el socarrat.
export function cookScore({ ingredients, greenFrac, socarrat }) {
  const ing = ingredients.reduce((s, r) => s + (r === 'ok' ? 10 : r === 'cold' ? 4 : 0), 0);
  const fire = Math.round(20 * Math.max(0, Math.min(1, greenFrac)));
  const soc = socarrat === 'ok' ? 10 : socarrat === 'early' ? 3 : -10;
  return Math.max(0, Math.min(100, ing + fire + soc));
}
export const cookTier = (n) => (n >= 80 ? 'concurso' : n >= 50 ? 'bien' : 'mal');

// ---------- bus ----------

// quién tiene que pagar el bizum: los del equipo menos Gregor (lo cobra) y tú (pagas solo)
export function bizumPayers(me, rec) {
  return rec.filter((id) => id !== 'gregor');
}

// Agua de Valencia: cada garrafa son 4 llenados (zumo, cava, vodka, ginebra) con su marca.
// levels y marks van de 0 a 1. Si te pasas o te quedas corto con el alcohol (cava, vodka y ginebra)
// más que la tolerancia, la garrafa sale mal.
export const MIX_MARKS = [0.45, 0.6, 0.78, 0.92]; // marca acumulada de cada ingrediente en la garrafa
export const MIX_TOL = 0.06;
export function mixResult(levels) {
  let over = 0, under = 0;
  levels.forEach((lv, i) => {
    const d = lv - MIX_MARKS[i];
    if (i === 0) return; // el zumo da igual
    if (d > MIX_TOL) over++;
    if (d < -MIX_TOL) under++;
  });
  if (over) return 'gasolina';
  if (under) return 'abuela';
  return 'bien';
}

// ---------- objetos de combate ----------
// state.items = { paella: n, vaso: n }; los usa battle.js con { item: 'paella' | 'vaso' }
export const newItems = () => ({ paella: 0, vaso: 0 });

// ---------- el móvil: pestaña "Misiones falla" ----------
// Devuelve filas { head } | { text, color? } | { check, done } para PhoneScene.
export function phoneRows(state, data, nameOf) {
  const J = data.falla.juego;
  const M = J.movil;
  const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
  const P = state.falla.paella, Bu = state.falla.bus;
  const rows = [{ head: M.paella }];
  if (P.stage === 'none') rows.push({ text: M.paellaNone });
  else if (P.stage === 'done') rows.push({ text: fmt(M.paellaDone, { n: P.score }) });
  else {
    INGREDIENTS.forEach((k) => {
      rows.push({ check: J.ingredientes[k], done: !!P.got[k] });
      if (!P.got[k]) rows.push({ text: fmt(J.pistas[k], { pista: data.falla.paella.claudia.pistaErika }), hint: true });
    });
    if (hasAll(P)) rows.push({ text: M.paellaCook });
  }
  rows.push({ head: M.bus });
  const st = Bu.stage;
  if (st === 'none') rows.push({ text: M.busNone });
  if (st === 'bizum') {
    const payers = bizumPayers(state.me, state.rec).filter((id) => !(id === 'felix' && Bu.felixOut));
    const left = payers.filter((id) => !Bu.paid[id]);
    rows.push({ text: fmt(M.busBizum, { n: payers.length - left.length, t: payers.length, who: left.map(nameOf).join(', ') || '-' }) });
  }
  if (st === 'blocked') rows.push({ text: M.busBlocked });
  if (st === 'mezcla') rows.push({ text: M.busMezcla });
  if (st === 'ready') rows.push({ text: M.busReady });
  if (st === 'done') rows.push({ text: M.busDone });
  if (st === 'left') rows.push({ text: fmt(M.busLeft, { x: Bu.leftAt || '' }) });
  if (st === 'missed') rows.push({ text: M.busMissed });
  if (Bu.stranded.length) rows.push({ text: fmt(M.stranded, { who: Bu.stranded.map((s) => nameOf(s.id)).join(', ') }) });
  rows.push({ head: '' });
  rows.push({ text: fmt(M.objetos, { p: state.items.paella, v: state.items.vaso }) });
  if (state.moralFights > 0) rows.push({ text: fmt(M.moral, { m: state.moralFights }) });
  return rows;
}
