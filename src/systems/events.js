// Avisos de lo que pasa en la partida (start, recruit:juan, hour:22, lose, javi_appears, joseja_seen:2...).
// El chat del móvil escucha estos avisos para mandar mensajes.
const listeners = [];

export function on(fn) {
  listeners.push(fn);
  return () => listeners.splice(listeners.indexOf(fn), 1);
}

// extra: datos del aviso para los textos del chat (truc y futbolín: quién ganó, el marcador...)
export function emit(name, extra) {
  listeners.slice().forEach((fn) => fn(name, extra));
}
