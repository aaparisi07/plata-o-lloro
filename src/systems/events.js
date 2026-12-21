// Avisos de lo que pasa en la partida (start, recruit:juan, hour:22, lose, javi_appears, joseja_seen:2...).
// El chat del móvil escucha estos avisos para mandar mensajes.
const listeners = [];

export function on(fn) {
  listeners.push(fn);
  return () => listeners.splice(listeners.indexOf(fn), 1);
}

export function emit(name) {
  listeners.slice().forEach((fn) => fn(name));
}
