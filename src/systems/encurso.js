// Lo que estaba a medias si se recarga la página (o el móvil mata la pestaña) jugando a un minijuego.
// Los del mapa (paellas y bus) se guardan enteros y se siguen donde estaban. De los demás solo se sabe cuál era:
// al volver a cargar se dice que se ha perdido y, si era en LA NOCHE, se vuelve a ella como estaba antes de empezarlo.
import { state, resetState } from './state.js';
import { data } from '../data/index.js';

const KEY = 'plata-o-lloro:encurso';
const VERSION = 1;
const JUEGOS = { Truc: 'truc', Futbolin: 'futbolin', Rondas: 'rondas', Carrera: 'carrera', I20: 'i20', Maraton: 'maraton', Pasapalabra: 'pasapalabra' };
const MAPA = ['paella', 'bus'];

const pon = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...o })); } catch { /* sin almacenamiento */ } };
export function olvidaCurso() { try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } }

function nombreDe(clave) {
  if (clave.startsWith('Reto_')) return data.rajarse.juegos[clave.slice(5)]?.nombre;
  const id = JUEGOS[clave];
  return id && data.modos.minis.juegos.find((g) => g.id === id)?.name;
}

// al abrirse y al cerrarse cualquier pantalla (main.js)
export function empiezaCurso(clave, enNoche) {
  const nombre = nombreDe(clave);
  if (nombre) pon({ nombre, noche: enNoche });
}
export function acabaCurso(clave) { if (nombreDe(clave)) olvidaCurso(); }

// los del mapa: todo el estado, con lo que le queda al reloj del bus
export function guardaMapa() {
  if (!MAPA.includes(state.mode) || !state.me) return;
  const queda = state.busEndsAt ? state.busEndsAt - Date.now() : null;
  pon({ mapa: true, queda, state: { ...state, busEndsAt: null } });
}

// { nombre, noche } | { mapa: true, state, queda } | null
export function loQueHabia() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    if (!c || c.v !== VERSION) return null;
    return c.mapa && !data.characters.characters[c.state.me] ? null : c;
  } catch { return null; }
}

export function sigueMapa(c) {
  resetState(c.state.mode);
  Object.assign(state, c.state);
  if (c.queda !== null) state.busEndsAt = Date.now() + Math.max(1000, c.queda);
}
