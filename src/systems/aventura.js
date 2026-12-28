// Partida de la Aventura de bichos (docs/aventura-menus.md, sección 4): una sola partida en localStorage con la
// clave 'pol-historia-aventura' y la anterior en 'pol-historia-aventura-copia' (por si algo se rompe). Se guarda
// sola al entrar en cada edificio, al capturar, al curar en el centro y al ganar a un líder, y desde el menú.
// Exportar/Importar: un código de texto (JSON comprimido en base64 con un control) o un archivo .json.
import { crearBicho, curarEquipo, especie } from './bichos.js';

export const KEY = 'pol-historia-aventura';
export const KEY_COPIA = `${KEY}-copia`;
const VERSION = 2;

// la partida en curso (en memoria); null hasta que se empieza o se carga
export let av = null;

export function nuevaPartida(R, { sexo, nombre }) {
  av = {
    v: VERSION,
    prota: { sexo, nombre },
    mapa: 'casa', x: null, y: null, dir: 'down',
    equipo: [], trastero: [],
    bolsa: {}, plata: R.inicio.plata,
    medallas: [], lugares: [], flags: {}, vencidos: [],
    vistos: [], capturados: [],
    centro: { mapa: 'centro' },
    gimnasio: 0, // tramo del gimnasio de Marz (0, 1, 2; 3 = ya le has hablado la última vez)
    segundos: 0,
    facil: false, // modo fácil (OPCIONES)
    opciones: { texto: R.texto?.porDefecto || 'rapida' },
    grupo: { avisados: [], leidos: [] }, // chat del grupo
    brillantes: [], // especies capturadas brillantes (para la Bichodex)
    recibidos: [], // ids de los bichos recibidos por intercambio (no se puede recibir dos veces el mismo)
  };
  return av;
}

export function hayPartida() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

// ¿es una partida que se puede cargar? (también para lo que se importa)
export function valida(s) {
  return !!(s && typeof s === 'object' && s.v >= 1 && s.v <= VERSION && s.prota?.nombre && Array.isArray(s.equipo)
    && Array.isArray(s.trastero) && typeof s.mapa === 'string' && s.flags && typeof s.flags === 'object');
}

// partidas de versiones anteriores: aquí se irán añadiendo los cambios de formato
function migrar(s) {
  s.medallas ||= []; s.lugares ||= []; s.vencidos ||= []; s.vistos ||= []; s.capturados ||= []; s.bolsa ||= {};
  s.segundos ||= 0; s.gimnasio ||= 0; s.centro ||= { mapa: 'centro' };
  // v2: modo fácil, opciones, chat del grupo e intercambios
  s.facil ??= false; s.opciones ||= { texto: 'rapida' }; s.grupo ||= { avisados: [], leidos: [] }; s.recibidos ||= []; s.brillantes ||= [];
  s.v = VERSION;
  return s;
}

const leer = (k) => { try { const s = JSON.parse(localStorage.getItem(k)); return valida(s) ? s : null; } catch { return null; } };

export function cargar() {
  // si la partida está rota, la copia anterior
  const s = leer(KEY) || leer(KEY_COPIA);
  if (s) { av = migrar(s); return av; }
  return null;
}

let persistPedido = false;
export function guardar() {
  if (!av) return false;
  // la primera vez que se guarda: que el navegador no borre la partida por su cuenta
  if (!persistPedido) { persistPedido = true; persistir(); }
  try {
    const nuevo = JSON.stringify(av);
    const antes = localStorage.getItem(KEY);
    if (antes && antes !== nuevo && valida(JSON.parse(antes))) localStorage.setItem(KEY_COPIA, antes);
    localStorage.setItem(KEY, nuevo);
    return true;
  } catch { return false; }
}

export function borrar() {
  try {
    const antes = localStorage.getItem(KEY);
    if (antes) localStorage.setItem(KEY_COPIA, antes); // por si te arrepientes: queda como copia
    localStorage.removeItem(KEY);
  } catch { /* nada */ }
  av = null;
}

// que el navegador no borre la partida por su cuenta (Safari a los 7 días sin abrir la web)
export function persistir() {
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* nada */ }
}

// resumen para enseñar antes de continuar o de importar
export function resumen(s = av) {
  return { nombre: s.prota.nombre, medallas: s.medallas.length, bichos: s.capturados.length, segundos: Math.floor(s.segundos || 0) };
}

// ---------- exportar / importar ----------
// (docs/aventura-app-instalable.md: en iPhone la app instalada no ve la partida de Safari; con el código se pasa)
// Código: 'POLA2' + 'z' (comprimido) o 'j' (sin comprimir) + '.' + base64 + '.' + control (FNV-1a de 32 bits).
// Lleva la partida entera (equipo, Trastero, mochila, medallas, posición, Bichodex, Sala de la fama, opciones) y el
// volumen. El base64 va con + y - (nada de _ * ~, que WhatsApp usa para la cursiva, la negrita y el tachado).
// Se siguen leyendo los códigos viejos (POL1z.… / POL1j.…, base64url) y el archivo .json descargado.

export const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
export const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const b64wa = (bytes) => b64(bytes).replace(/-/g, '+').replace(/_/g, '-'); // + y - (para WhatsApp)
const unb64wa = (t) => unb64(t.replace(/-/g, '_').replace(/\+/g, '-'));
export const pasa = async (bytes, Stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
export const puedeComprimir = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

const FORMATO = 2;
const KEY_VOLUMEN = `${KEY}-volumen`; // (src/systems/avaudio.js)
const MAX = 600000;

// por qué no vale un código: 'vacio' | 'noEs' | 'noche' (es de la Noche) | 'roto' | 'viejo' (de una versión que aquí no se lee) | 'navegador'
export class CodigoMalo extends Error { constructor(tipo) { super(tipo); this.tipo = tipo; } }
const mal = (tipo) => { throw new CodigoMalo(tipo); };

export async function exportar(s = av) {
  let volumen = null;
  try { volumen = JSON.parse(localStorage.getItem(KEY_VOLUMEN) || 'null'); } catch { /* nada */ }
  const json = JSON.stringify({ formato: FORMATO, partida: s, ...(volumen ? { volumen } : {}) });
  let bytes = new TextEncoder().encode(json), modo = 'j';
  if (puedeComprimir()) { try { bytes = await pasa(bytes, CompressionStream); modo = 'z'; } catch { /* sin comprimir */ } }
  const cuerpo = b64wa(bytes);
  return `POLA${FORMATO}${modo}.${cuerpo}.${fnv(cuerpo)}`;
}

const esObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const volumenVale = (v) => esObj(v) && Object.values(v).every((x) => typeof x === 'number' && x >= 0 && x <= 1);

// lee el código (o el archivo) sin aplicarlo: { partida, volumen } ya revisados. Si no vale, lanza CodigoMalo
export async function leerCodigo(texto) {
  const t = String(texto || '').replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, '');
  if (!t) mal('vacio');
  if (t.length > MAX) mal('noEs');
  let o = null;
  if (t.startsWith('{')) { // el archivo .json descargado
    try { o = JSON.parse(t); } catch { mal('roto'); }
    if (!('partida' in o)) o = { partida: o };
  } else {
    if (/POL1[zj]:/.test(t)) mal('noche'); // el código de la Noche (otra app)
    const m = /POLA(\d+)([zj])\.([A-Za-z0-9+-]+)\.([0-9a-z]+)/.exec(t) || /POL(1)([zj])\.([A-Za-z0-9_-]+)\.([0-9a-z]+)/.exec(t);
    if (!m) mal(/POLA?\d/.test(t) ? 'roto' : 'noEs');
    const [, v, modo, cuerpo, control] = m;
    if (Number(v) > FORMATO) mal('viejo');
    if (fnv(cuerpo) !== control) mal('roto');
    if (modo === 'z' && !puedeComprimir()) mal('navegador');
    try {
      let bytes = v === '1' ? unb64(cuerpo) : unb64wa(cuerpo);
      if (modo === 'z') bytes = await pasa(bytes, DecompressionStream);
      o = JSON.parse(new TextDecoder().decode(bytes));
    } catch { mal('roto'); }
    if (v === '1') o = { partida: o };
  }
  if (!esObj(o) || !esObj(o.partida)) mal('roto');
  if (Number(o.partida.v) > VERSION) mal('viejo'); // de una versión del juego más nueva que esta
  if (!valida(o.partida)) mal('roto');
  if (o.volumen !== undefined && !volumenVale(o.volumen)) mal('roto');
  return { partida: migrar(o.partida), volumen: o.volumen || null };
}

// lo de antes (devuelve la partida o null): para quien no necesita saber por qué no vale
export async function importar(texto) {
  try { return (await leerCodigo(texto)).partida; } catch { return null; }
}

// una partida ya leída (las de ?tramo=N): la misma comprobación y migración que al importar
export const partidaDe = (s) => (valida(s) ? migrar(s) : null);

// sustituye la partida actual por la importada (la de antes queda como copia)
export function aplicar(s, volumen = null) {
  av = s;
  if (volumen) try { localStorage.setItem(KEY_VOLUMEN, JSON.stringify(volumen)); } catch { /* nada */ }
  return guardar();
}

// ---------- ayudas ----------

// multiplicadores del modo fácil (reglas_aventura.json → facil)
export const facil = () => !!av?.facil;

export const flag = (k) => !!av?.flags[k];
export const setFlag = (k, v = true) => { av.flags[k] = v; };
export const vencido = (id) => av.vencidos.includes(id);
export const tieneMedalla = (id) => av.medallas.includes(id);
// Marxalenes en Fallas: con 'medallas' medallas y hasta ganar la medalla 'hasta' (mapas_aventura.json > fallas)
export const fallasOn = (def) => !!def?.fallas && av.medallas.length >= def.fallas.medallas && !tieneMedalla(def.fallas.hasta);

// objetos clave (reglas_aventura.json > clave): por flag o a partir de unas medallas; 'hasta' los quita
export const tieneClave = (C) => !!C && (C.flag ? flag(C.flag) : av.medallas.length >= (C.medallas || 99)) && !(C.hasta && flag(C.hasta));

export function addObjeto(id, n = 1) { av.bolsa[id] = (av.bolsa[id] || 0) + n; }
export function quitaObjeto(id, n = 1) { av.bolsa[id] = Math.max(0, (av.bolsa[id] || 0) - n); if (!av.bolsa[id]) delete av.bolsa[id]; }

export function visto(id) { if (!av.vistos.includes(id)) av.vistos.push(id); }
export function capturado(id) { visto(id); if (!av.capturados.includes(id)) av.capturados.push(id); }
// QA final: las cuentas de la Bichodex con un solo denominador (la lista entera) y sin ids que no son de la lista;
// todo lo capturado cuenta como visto
export function cuentaDex(lista) {
  const ids = new Set(lista.map((b) => b.id));
  const c = new Set(av.capturados.filter((id) => ids.has(id)));
  const v = new Set([...av.vistos, ...c].filter((id) => ids.has(id)));
  return { c: c.size, v: v.size, n: ids.size };
}

// un bicho nuevo: al equipo si cabe; si no, al Trastero. Devuelve 'equipo' o 'trastero'
export function recibir(m, max) {
  capturado(m.id);
  // al evolucionar también cuenta la forma nueva
  if (av.equipo.length < max) { av.equipo.push(m); return 'equipo'; }
  av.trastero.push(m);
  return 'trastero';
}

export function regalarInicial(id, nivel) {
  const m = crearBicho(id, nivel);
  av.equipo.push(m);
  capturado(id);
  return m;
}

export function curarTodo() { curarEquipo(av.equipo); }

// lo que sale en el menú: nombre de la especie si no tiene mote
export const nombreBicho = (m) => m.mote || especie(m.id).nombre;
