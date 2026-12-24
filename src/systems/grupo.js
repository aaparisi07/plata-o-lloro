// Chat del grupo de la Aventura (src/data/historia/grupo_chat.json): qué bloques se ven según la partida.
// av.grupo = { avisados: [ids], leidos: [ids] }: 'avisados' son los que ya han sonado; 'leidos', los que has
// visto en la app (mientras haya alguno sin leer, el icono del móvil y el de la app llevan el globo rojo).
import { AV } from '../data/aventura.js';
import { av } from './aventura.js';

// un flag de la condición: los de av.flags, 'medalla_<id>' (tienes esa medalla) o un entrenador vencido
const flagOk = (k) => !!av.flags[k] || (k.startsWith('medalla_') && av.medallas.includes(k.slice(8))) || av.vencidos.includes(k);

export function cumple(c = {}) {
  if (c.flag && !flagOk(c.flag)) return false;
  if (c.sin_flag && flagOk(c.sin_flag)) return false;
  if (c.medallas != null && av.medallas.length < c.medallas) return false;
  if (c.medalla && !av.medallas.includes(c.medalla)) return false;
  if (c.vencido && !(av.vencidos || []).includes(c.vencido)) return false;
  return true;
}

const estado = () => (av.grupo ||= { avisados: [], leidos: [] });

export const bloquesVisibles = () => (av ? AV.grupo.bloques.filter((b) => cumple(b.cond)) : []);

// el objetivo actual (menú de pausa): el del último bloque visible del grupo que tenga "objetivo"
export function objetivoActual() {
  const b = bloquesVisibles().filter((x) => x.objetivo).pop();
  return b ? b.objetivo : '';
}

// adónde lleva ese objetivo (la flecha de objetivo, orientacion.js): { a: interior } o { mapa: ciudad }
export function destinoActual() {
  const b = bloquesVisibles().filter((x) => x.objetivo).pop();
  return b?.destino || null;
}

export function sinLeer() {
  if (!av) return 0;
  const g = estado();
  return bloquesVisibles().filter((b) => !g.leidos.includes(b.id)).length;
}

// bloques nuevos que todavía no han sonado (los marca como avisados)
export function avisosNuevos() {
  if (!av) return [];
  const g = estado();
  const n = bloquesVisibles().filter((b) => !g.avisados.includes(b.id));
  n.forEach((b) => g.avisados.push(b.id));
  return n;
}

export function marcarLeidos() {
  const g = estado();
  for (const b of bloquesVisibles()) {
    if (!g.leidos.includes(b.id)) g.leidos.push(b.id);
    if (!g.avisados.includes(b.id)) g.avisados.push(b.id);
  }
}
