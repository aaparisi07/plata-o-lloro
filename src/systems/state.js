// Estado de la partida, compartido entre escenas. En la Fase 5 save.js lo guardará en localStorage.
import { data } from '../data/index.js';

export const state = {};

export function resetState() {
  const start = data.missions.main.start;
  Object.assign(state, {
    sel: 0, // personaje marcado en la selección
    me: null, // personaje elegido
    x: null, y: null, dir: 'down', // casilla del jugador (null = punto de inicio del mapa)
    trail: [], // casillas por las que has pasado, para que el grupo te siga
    rec: [], // reclutados, en orden
    done: {}, // combates ganados
    hour: start.hour, min: start.min,
    end: null, // destino elegido al final
  });
}

export function addMinutes(m) {
  state.min += m;
  while (state.min >= 60) { state.hour++; state.min -= 60; }
}

export function clock() {
  return `${state.hour}:${String(state.min).padStart(2, '0')}`;
}

// Rivales de la misión que aún hay que convencer (el que juegas no cuenta).
export function pendingRivals() {
  return data.missions.main.rivals.filter((id) => id !== state.me && !state.done[id]);
}

resetState();
