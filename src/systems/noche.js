// La partida de LA NOCHE guardada en este navegador, para seguir otro día: zona, sitio, hora, equipo, plata,
// mochila, misiones y chat (todo lo que hay en state.js). Se guarda sola mientras andas por el mapa y se borra
// al llegar al final. El álbum y los récords van aparte (save.js).
import { state, resetState, clock } from './state.js';
import { data, charName } from '../data/index.js';
import { pidePersistencia } from './persistir.js';

const KEY = 'plata-o-lloro:noche';
const VERSION = 1; // si cambia la forma de state, se sube y las partidas viejas se ignoran

export function guardarNoche() {
  if (state.mode !== 'noche' || !state.me || state.ending) return;
  try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, state })); } catch { /* sin almacenamiento */ }
  pidePersistencia();
}

export function borrarNoche() {
  try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
}

// ¿se puede seguir esta noche? (también la que llega en un código: systems/copia.js)
export function nocheVale(s) {
  try {
    const ids = data.characters.characters, e = s.state;
    return s.v === VERSION && !!ids[e.me] && data.npcs.zones.order.includes(e.zone) && Number.isFinite(e.time)
      && Array.isArray(e.rec) && e.rec.every((id) => ids[id]) && Array.isArray(e.team) && e.team.every((t) => ids[t.id] && Number.isFinite(t.hp));
  } catch { return false; }
}

function leer() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return nocheVale(s) ? s.state : null;
  } catch { return null; }
}

// para el menú: { me, h, n } o null
export function nocheGuardada(otra = null) {
  const s = otra ? otra.state : leer();
  return s && { me: charName(s.me), h: clock(s.time), n: s.rec.length };
}

export function continuarNoche() {
  const s = leer();
  if (!s) return false;
  resetState('noche');
  Object.assign(state, s);
  return true;
}
