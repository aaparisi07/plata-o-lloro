// El grupo de WhatsApp: escucha los avisos de la partida y mete en state.chat los mensajes de src/data/chat.json.
// Cada mensaje es { when, from, text } y puede llevar:
//   "if": "pending" -> solo si quien escribe todavía no ha bajado (y no eres tú)
//   "if": "with"    -> solo si quien escribe ya está en el grupo (o eres tú)
//   "nth": N        -> solo la N-ésima vez que pasa el evento (por defecto, la primera)
// En el texto valen {me}, {n} (cuántos sois) y {joseja} (dónde se ha escondido Joseja).
import { data, charName } from '../data/index.js';
import { on } from './events.js';
import { state, clock, missionList } from './state.js';
import { fmt } from './battle.js';

// Notificaciones pendientes de enseñar en el mapa (el mapa las va sacando).
export const toasts = [];

const isWith = (id) => id === state.me || state.rec.includes(id);
const isPending = (id) => id !== state.me && missionList().includes(id) && !state.done[id];

function passes(m) {
  if (m.if === 'pending' && !isPending(m.from)) return false;
  if (m.if === 'with' && !isWith(m.from)) return false;
  return true;
}

function vars() {
  const j = data.npcs.npcs.find((n) => n.id === 'joseja');
  return {
    me: charName(state.me),
    n: 1 + state.rec.length,
    joseja: j ? j.spotNames[state.joseja.spot] : '',
  };
}

export function handleEvent(ev) {
  const count = (state.fired[ev] || 0) + 1;
  state.fired[ev] = count;
  const v = vars();
  data.chat.messages
    .filter((m) => m.when === ev && (m.nth || 1) === count && passes(m))
    .forEach((m) => {
      const msg = { from: m.from, text: fmt(m.text, v), t: clock() };
      state.chat.push(msg);
      if (m.from !== state.me) { state.unread++; toasts.push(msg); }
    });
}

let installed = false;
export function setupChat() {
  if (installed) return;
  installed = true;
  on(handleEvent);
}

export function clearToasts() { toasts.length = 0; }
