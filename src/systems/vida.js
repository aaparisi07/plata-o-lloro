// La vida del barrio (src/data/vida.json): frases sueltas con condiciones. Aquí se elige cuál toca; decirla (globo,
// diálogo o chat) es cosa de cada escena. Nada de esto para la noche.
import { data, charName } from '../data/index.js';
import { state, clock, parseClock } from './state.js';
import { owned } from './album.js';
import { fmt } from './battle.js';
import { notify } from './chat.js';
import { on } from './events.js';

export const V = () => data.vida;
const lista = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const clave = (f) => `${f.cuando}|${f.texto || f.lineas.map((l) => l[1]).join()}`.slice(0, 90);
const jugable = (id) => data.characters.order.includes(id);
const azar = (l) => l[Math.floor(Math.random() * l.length)];

// lo que se recuerda de esta noche: frases dichas, la última de cada momento, y lo que ha pasado (cuántas veces y a qué hora)
export const mem = () => (state.vida ||= { dichas: [], ult: {}, ha: {}, hora: {}, pasos: 0, gato: null });

// algo que ha pasado: luego se puede pedir con "ha": { lobo_pilla: 1 } o "reciente": { pierde: 30 }
export function pasa(k) {
  const m = mem();
  m.ha[k] = (m.ha[k] || 0) + 1;
  m.hora[k] = state.time;
}

export function cumple(c = {}, ctx = {}) {
  const m = mem(), grupo = ctx.hay || [state.me, ...state.rec];
  if (c.desde && state.time < parseClock(c.desde)) return false;
  if (c.hasta && state.time >= parseClock(c.hasta)) return false;
  if (c.bajados && (state.rec.length < c.bajados[0] || state.rec.length > (c.bajados[1] ?? 99))) return false;
  if (!lista(c.con).every((id) => grupo.includes(id))) return false;
  if (lista(c.sigue).some((id) => !state.rec.includes(id))) return false;
  if (lista(c.sin).some((id) => grupo.includes(id))) return false;
  if (c.soy && !lista(c.soy).includes(ctx.me || state.me)) return false;
  if (c.zona && c.zona !== state.zone) return false;
  if (c.sitio) {
    const s = V().sitios[c.sitio];
    if (!s || s.zona !== state.zone || state.x < s.x[0] || state.x > s.x[1] || state.y < s.y[0] || state.y > s.y[1]) return false;
  }
  if (c.lleva && !(state.bag[c.lleva] > 0)) return false;
  if (c.noLleva && state.bag[c.noLleva] > 0) return false;
  if (c.cromo && !owned(c.cromo)) return false;
  if (c.ha && Object.entries(c.ha).some(([k, n]) => (m.ha[k] || 0) < n)) return false;
  if (c.noHa && lista(c.noHa).some((k) => m.ha[k])) return false;
  if (c.reciente && Object.entries(c.reciente).some(([k, min]) => m.hora[k] === undefined || state.time - m.hora[k] > min)) return false;
  return true;
}

// quién puede decirlo: los del grupo, solo si van contigo; ctx.quien(id) decide con los demás (que se le vea)
function vale(f, ctx) {
  const grupo = ctx.hay || [state.me, ...state.rec];
  return (f.lineas ? f.lineas.map((l) => l[0]) : [f.quien]).every((id) => {
    if (id === ctx.calla) return false;
    if (id === '$uno' || id === '$ultimo') return state.rec.length > 0;
    if (!id || ctx.dentro === false || (jugable(id) && grupo.includes(id))) return true;
    return ctx.quien ? ctx.quien(id) : !jugable(id);
  });
}

// las que pueden salir ahora en ese momento, sin contar si ya se han dicho
export const caben = (cuando, ctx = {}) => V().frases.filter((f) => f.cuando === cuando && cumple(f.si, ctx) && vale(f, ctx));

// La frase que toca, o null: { lineas: [[id, texto], ...], nueva }. Primero las que no se han dicho esta noche; luego,
// al azar sin repetir la última. ctx: { una: true } solo las no dichas; { vars } para los {huecos}; { hay } quién está
export function frase(cuando, ctx = {}) {
  const m = mem(), l = caben(cuando, ctx), sin = l.filter((f) => !m.dichas.includes(clave(f)));
  const otras = ctx.una ? [] : l.filter((f) => l.length === 1 || clave(f) !== m.ult[cuando]);
  // las que piden algo (la hora, quién te sigue...) van antes que las que valen siempre
  const conSi = sin.filter((f) => f.si), f = azar(conSi.length ? conSi : sin.length ? sin : otras);
  if (!f) return null;
  const nueva = sin.includes(f);
  if (nueva) m.dichas.push(clave(f));
  m.ult[cuando] = clave(f);
  const uno = azar(state.rec), pon = (id) => (id === '$uno' ? uno : id === '$el' ? ctx.el : id === '$ultimo' ? state.rec[state.rec.length - 1] : id);
  const vars = { me: state.me ? charName(state.me) : '', n: state.rec.length, h: clock(), ...ctx.vars };
  return { nueva, condicion: !!f.si, lineas: (f.lineas || [[f.quien, f.texto]]).map(([id, t]) => [pon(id), fmt(t, vars)]) };
}

// el nombre que sale en los diálogos
export function nombre(id) {
  if (!id) return '';
  if (id === 'lobo') return data.npcs.lobo.nombre;
  if (data.characters.characters[id] && jugable(id)) return charName(id).toUpperCase();
  return data.npcs.npcs.find((n) => n.id === id)?.lines?.[0]?.[0] || V().nombres[id] || charName(id).toUpperCase();
}
export const paginas = (f) => (f ? f.lineas.map(([id, t]) => [nombre(id), t]) : []);

// al hablar con alguien (o mirar algo): la primera vez, lo suyo y lo que venga a cuento; después, van cambiando
export function conVida(cuando, base, ctx = {}) {
  const m = mem(), k = `visto:${cuando}`, primera = !m.ha[k];
  m.ha[k] = (m.ha[k] || 0) + 1;
  const libre = { dentro: false, ...ctx };
  const l = caben(cuando, libre);
  if (!l.length) return base;
  const nuevas = l.filter((f) => !m.dichas.includes(clave(f)));
  if (primera) return nuevas.some((f) => f.si) ? [...base, ...paginas(frase(cuando, libre))] : base;
  // ya se han dicho todas: lo suyo de siempre también entra en el sorteo
  if (!nuevas.length && m.ult[cuando] !== 'base' && Math.random() < 1 / (l.length + 1)) { m.ult[cuando] = 'base'; return base; }
  return paginas(frase(cuando, libre));
}

// una de una lista de siempre (la bronca de Juan, lo que dice el lobo) más las de vida.json de ese momento
export function unaDe(cuando, base, ctx = {}) {
  const m = mem(), l = [...base, ...caben(cuando, { dentro: false, ...ctx }).map((f) => fmt(f.texto, ctx.vars || {}))];
  const t = azar(l.filter((x) => l.length === 1 || x !== m.ult[cuando]));
  m.ult[cuando] = t;
  return t;
}

// un comentario suelto en un minijuego: { id, texto, nombre } o null. hay: quién juega; siempre: sin sorteo
export function comenta(cuando, hay, { siempre = false, ...ctx } = {}) {
  if (!siempre && Math.random() >= data.balance.vida.miniProb) return null;
  const f = frase(cuando, { hay, dentro: hay ? undefined : false, ...ctx });
  if (!f) return null;
  const [id, texto] = f.lineas[0];
  return { id, texto, nombre: data.characters.characters[id] ? charName(id) : nombre(id) };
}

// un mensaje al grupo del móvil, con su aviso arriba; no siempre, para no cansar (balance.json > vida.chatProb)
export function chat(cuando, { siempre = false, ...ctx } = {}) {
  if (state.mode !== 'noche' || !state.me || (!siempre && Math.random() >= data.balance.vida.chatProb)) return;
  const f = frase(`chat:${cuando}`, { dentro: false, calla: state.me, ...ctx });
  if (f && f.lineas[0][0] !== state.me) notify(...f.lineas[0]);
}

let puesta = false;
export function setupVida() {
  if (puesta) return;
  puesta = true;
  on((ev) => {
    if (state.mode !== 'noche') return;
    if (ev.startsWith('recruit:')) { pasa('gana'); if (state.rec.length === 5) chat('quinto', { siempre: true, una: true }); else chat('gana'); }
    if (ev === 'lose') { pasa('pierde'); chat('pierde'); }
  });
}
