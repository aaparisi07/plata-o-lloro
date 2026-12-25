// Estado de la partida, compartido entre escenas. En la Fase 5 save.js lo guardará en localStorage.
import { nuevoRajarse } from './rajarse.js';
import { data } from '../data/index.js';
import { emit } from './events.js';
import { newFallaState, newItems } from './falla.js';

const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);

export const state = {};

// "21:30" -> minutos desde el viernes a las 00:00 (las 01:00 del sábado son 25*60)
export function parseClock(s) {
  const [h, m] = s.split(':').map(Number);
  return (h < 12 ? h + 24 : h) * 60 + m;
}

// mode: 'noche' (LA NOCHE) o el minijuego que usa el mapa ('paella', 'bus'): docs/fase5.md
export function resetState(mode = 'noche') {
  const M = data.missions.main;
  Object.assign(state, {
    mode,
    sel: 0, // personaje marcado en la selección
    me: null, // personaje elegido
    zone: data.npcs.zones.start, // zona del mapa (docs/fase3.md: chalet, bares, falla, cedro)
    x: null, y: null, dir: 'down', // casilla del jugador (null = punto de inicio, en la zona de bares)
    trail: [], // casillas por las que has pasado, para que el grupo te siga
    rec: [], // amigos reclutados, en orden (te siguen y forman el equipo)
    done: {}, // misiones ganadas
    ganado: 0, // combates ganados (el primero de la noche es más fácil)
    team: [], // [{ id, hp }]: tú primero y luego los reclutados
    time: parseClock(M.start),
    hablados: [], // con quién has hablado ya esta noche (la primera charla gasta reloj)
    joseja: { spot: 0, seen: 0 },
    lobo: null, // el del carro: dónde anda y hasta qué hora te deja en paz (scenes/loboWorld.js)
    javi: { appeared: false, zone: null, x: null, y: null },
    chat: [], // mensajes del grupo recibidos
    fired: {}, // eventos de chat ya lanzados
    unread: 0,
    final: null, // bar elegido en la votación del final: { bar, name, zone }
    ending: null, // 'plata' | 'lloro' | 'solo'
    winner: null, // quién gana Las Rondas
    endChatFrom: 0, // desde qué mensaje del chat se enseña en el final
    minis: {}, // truc y futbolín ya jugados esta noche: { 'truc:rioja': true, futbolin: true }
    moral: false, // moral alta para el siguiente combate
    banter: { steps: 0, used: [] }, // conversaciones al andar: casillas desde la última y las ya dichas
    rajarse: nuevoRajarse(), // quién se ha rajado o se va a rajar esta noche (systems/rajarse.js)
    falla: newFallaState(), // misiones de la falla (paella y bus)
    items: newItems(), // objetos de combate: { paella, vaso }
    moralFights: 0, // combates que quedan con moral alta (premio del bus)
    plata: data.modos.plata.inicio, // la moneda: cada noche empieza en 20 (docs/fase5.md, sección 3)
    bag: {}, // mochila: { idDelEstanco: cuántos }
    futbolines: 0, // partidas de futbolín de esta noche (las primeras, con el rival más blando)
    vida: null, // la vida del barrio: frases dichas, lo que ha pasado y dónde está el gato (systems/vida.js)
    quinielaTxt: null, // lo que dirá el chat al final
    quiniela: null, // 'Valencia' | 'Levante' si has echado la quiniela
    tabacoAlvarito: false, // le has dado el tabaco a Alvarito antes de su combate
  });
}

// suma plata y devuelve la página que lo cuenta
export function addPlata(n) {
  state.plata += n;
  return ['', fmt(data.modos.plata.gana, { n })];
}

export function startAs(id) {
  state.me = id;
  state.team = [{ id, hp: data.balance.maxHp }];
}

export const hour = () => Math.floor(state.time / 60) % 24;
export const minute = () => state.time % 60;
export function clock(t = state.time) {
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// Avanza el reloj y avisa de cada hora en punto que se cruza (hour:22, hour:23, hour:0...).
export function addMinutes(m) {
  const before = state.time;
  state.time += m;
  for (let t = Math.floor(before / 60) + 1; t <= Math.floor(state.time / 60); t++) emit(`hour:${t % 24}`);
}

// Misiones de esta partida: todos menos tú.
export function missionList() {
  return data.characters.order.filter((id) => id !== state.me);
}
export const pendingMissions = () => missionList().filter((id) => !state.done[id]);
export const friendsRecruited = () => state.rec.length;

// Al reclutar: entra en el equipo con la Paciencia llena y todos recuperan un poco (balance.recruitHeal).
export function recruit(id) {
  state.done[id] = true;
  state.ganado = (state.ganado || 0) + 1;
  const max = data.balance.maxHp;
  if (data.characters.characters[id] && !state.rec.includes(id)) {
    state.rec.push(id);
    state.team.push({ id, hp: max });
  }
  const bonus = Math.round(max * data.balance.recruitHeal);
  state.team.forEach((m) => { m.hp = Math.min(max, m.hp + bonus); });
  emit(`recruit:${id}`);
}

resetState();
