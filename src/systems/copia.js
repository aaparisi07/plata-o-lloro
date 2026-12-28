// Exportar e importar la partida: un código de texto con la noche a medias, los récords, los cromos y los ajustes.
// POL1z:<datos>:<suma> (comprimido) o POL1j:… (sin comprimir, en navegadores viejos). Los datos van en base64 con
// - y + (nada de _ * ~, que WhatsApp los usa para la negrita y la cursiva).
import { data } from '../data/index.js';
import { state, resetState } from './state.js';
import { nocheGuardada, nocheVale } from './noche.js';
import { olvidaCurso } from './encurso.js';

const CLAVES = { partida: 'plata-o-lloro:v1', noche: 'plata-o-lloro:noche', volumen: 'pol-volumen', combates: 'pol-combates' };
const MAX = 400000;

export class CodigoMalo extends Error { constructor(tipo) { super(tipo); this.tipo = tipo; } }
const mal = (tipo) => { throw new CodigoMalo(tipo); };

const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

function suma(s) { // FNV-1a: para saber si se ha cortado o cambiado al copiarlo
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
const aTexto = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\//g, '-').replace(/=+$/, ''); };
const aBytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '/')), (c) => c.charCodeAt(0));
const pasa = async (bytes, tubo) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(tubo)).arrayBuffer());

export async function exporta() {
  const o = {};
  for (const k of ['partida', 'noche', 'volumen']) { const v = lee(CLAVES[k]); if (v) o[k] = v; }
  if (localStorage.getItem(CLAVES.combates) === 'dibujos') o.combates = 'dibujos';
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  let tipo = 'j', d = bytes;
  if (typeof CompressionStream !== 'undefined') try { d = await pasa(bytes, new CompressionStream('deflate')); tipo = 'z'; } catch { /* sin comprimir */ }
  const txt = aTexto(d);
  return `POL1${tipo}:${txt}:${suma(tipo + txt)}`;
}

const esObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const todos = (o, f) => o === undefined || (esObj(o) && Object.values(o).every(f));
const num = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const simple = (v) => ['string', 'number', 'boolean'].includes(typeof v);

function revisa(o) {
  if (!esObj(o) || Object.keys(o).some((k) => !(k in CLAVES))) mal('roto');
  const p = o.partida;
  if (p !== undefined) {
    if (!esObj(p)) mal('roto');
    if (!todos(p.album, num) || !todos(p.eff, num) || !todos(p.jugadas, num) || !todos(p.prefs, simple)) mal('roto');
    if (!todos(p.records, (v) => num(v) || (esObj(v) && Object.values(v).every((x) => x === null || simple(x))))) mal('roto');
  }
  if (o.volumen !== undefined && !(todos(o.volumen, num) && Object.values(o.volumen).every((v) => v <= 1))) mal('roto');
  if (o.combates !== undefined && o.combates !== 'dibujos') mal('roto');
  if (o.noche !== undefined && !nocheVale(o.noche)) mal('viejo');
  return o;
}

// del texto pegado (puede traer algo más alrededor) a los datos, ya revisados. Si algo no cuadra, CodigoMalo
export async function leeCodigo(texto) {
  const t = String(texto || '').replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, '');
  if (!t) mal('vacio');
  if (t.length > MAX) mal('noEs');
  const m = t.match(/POL(\d+)([a-z]):([A-Za-z0-9+-]+):([0-9a-f]{8})/);
  if (!m) mal(/POL\d+[a-z]:/.test(t) ? 'roto' : 'noEs');
  const [, v, tipo, txt, s] = m;
  if (v !== '1' || !'zj'.includes(tipo)) mal('viejo');
  if (suma(tipo + txt) !== s) mal('roto');
  if (tipo === 'z' && typeof DecompressionStream === 'undefined') mal('navegador');
  let o;
  try {
    let b = aBytes(txt);
    if (tipo === 'z') b = await pasa(b, new DecompressionStream('deflate'));
    o = JSON.parse(new TextDecoder().decode(b));
  } catch { mal('roto'); }
  return revisa(o);
}

const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// «noche de RA a las 22:15, con 3 bajados, 4 cromos y 2 récords»
export function resumen(o) {
  const T = data.app.partida, p = o.partida || {}, n = o.noche && nocheGuardada(o.noche);
  const c = Object.values(p.album || {}).filter((x) => x > 0).length, r = Object.keys(p.records || {}).length;
  return [n ? fmt(T.noche, n) : T.sinNoche, c === 1 ? T.cromo : fmt(T.cromos, { n: c }), r === 1 ? T.record : fmt(T.records, { n: r })].join(', ').replace(/, ([^,]*)$/, ' y $1');
}
export const loDeAqui = () => { const noche = lee(CLAVES.noche); return { partida: lee(CLAVES.partida) || {}, ...(noche && nocheVale(noche) ? { noche } : {}) }; };

// pone lo del código en lugar de lo que hay: o entra todo, o se queda como estaba. Después hay que recargar
export function importa(o) {
  const antes = Object.fromEntries(Object.values(CLAVES).map((k) => [k, localStorage.getItem(k)]));
  const pon = (k, v) => (v === null || v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v));
  try {
    for (const [n, k] of Object.entries(CLAVES)) pon(k, o[n] === undefined ? null : n === 'combates' ? o[n] : JSON.stringify(o[n]));
  } catch {
    for (const [k, v] of Object.entries(antes)) try { pon(k, v); } catch { /* lo que quepa */ }
    mal('sitio');
  }
  olvidaCurso(); // el minijuego que estuviera a medias era de la otra partida
  if (state.mode === 'noche') resetState('noche');
}
