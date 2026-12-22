// Partida de la Aventura de bichos (docs/aventura-fase1.md, sección 0): una sola partida en localStorage con la
// clave 'pol-historia-aventura', que se guarda sola al entrar en cada edificio y desde el menú ("Guardar").
import { crearBicho, curarEquipo, especie } from './bichos.js';

export const KEY = 'pol-historia-aventura';

// la partida en curso (en memoria); null hasta que se empieza o se carga
export let av = null;

export function nuevaPartida(R, { sexo, nombre }) {
  av = {
    v: 1,
    prota: { sexo, nombre },
    mapa: 'casa', x: null, y: null, dir: 'down',
    equipo: [], trastero: [],
    bolsa: {}, plata: R.inicio.plata,
    medallas: [], flags: {}, vencidos: [],
    vistos: [], capturados: [],
    centro: { mapa: 'centro' },
    gimnasio: 0, // tramo del gimnasio de Marz (0, 1, 2; 3 = ya le has hablado la última vez)
    segundos: 0,
  };
  return av;
}

export function hayPartida() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

export function cargar() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) { av = s; return av; }
  } catch { /* partida rota: como si no hubiera */ }
  return null;
}

export function guardar() {
  if (!av) return false;
  try { localStorage.setItem(KEY, JSON.stringify(av)); return true; } catch { return false; }
}

export function borrar() {
  try { localStorage.removeItem(KEY); } catch { /* nada */ }
  av = null;
}

// ---------- ayudas ----------

export const flag = (k) => !!av?.flags[k];
export const setFlag = (k, v = true) => { av.flags[k] = v; };
export const vencido = (id) => av.vencidos.includes(id);
export const tieneMedalla = (id) => av.medallas.includes(id);

export function addObjeto(id, n = 1) { av.bolsa[id] = (av.bolsa[id] || 0) + n; }
export function quitaObjeto(id, n = 1) { av.bolsa[id] = Math.max(0, (av.bolsa[id] || 0) - n); if (!av.bolsa[id]) delete av.bolsa[id]; }

export function visto(id) { if (!av.vistos.includes(id)) av.vistos.push(id); }
export function capturado(id) { visto(id); if (!av.capturados.includes(id)) av.capturados.push(id); }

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
