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
// código: 'POL1' + 'z' (comprimido) o 'j' (sin comprimir) + '.' + base64url + '.' + control (FNV-1a de 32 bits)

export const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
export const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
export const pasa = async (bytes, Stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
export const puedeComprimir = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function exportar(s = av) {
  const json = JSON.stringify(s);
  let bytes = new TextEncoder().encode(json), modo = 'j';
  if (puedeComprimir()) { try { bytes = await pasa(bytes, CompressionStream); modo = 'z'; } catch { /* sin comprimir */ } }
  const cuerpo = b64(bytes);
  return `POL1${modo}.${cuerpo}.${fnv(cuerpo)}`;
}

// devuelve la partida que hay en el código o el archivo (sin aplicarla) o null si no vale
export async function importar(texto) {
  const t = String(texto || '').replace(/\s+/g, '');
  let s = null;
  try {
    if (t.startsWith('{')) s = JSON.parse(t); // el archivo .json descargado
    else {
      const m = /^POL1([zj])\.([A-Za-z0-9_-]+)\.([0-9a-z]+)$/.exec(t);
      if (!m || fnv(m[2]) !== m[3]) return null;
      let bytes = unb64(m[2]);
      if (m[1] === 'z') { if (!puedeComprimir()) return null; bytes = await pasa(bytes, DecompressionStream); }
      s = JSON.parse(new TextDecoder().decode(bytes));
    }
  } catch { return null; }
  return valida(s) ? migrar(s) : null;
}

// una partida ya leída (las de ?tramo=N): la misma comprobación y migración que al importar
export const partidaDe = (s) => (valida(s) ? migrar(s) : null);

// sustituye la partida actual por la importada (la de antes queda como copia)
export function aplicar(s) {
  av = s;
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
