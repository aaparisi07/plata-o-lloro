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
  if (b?.lista === 'campeon') return listaCampeon(b).texto;
  return b ? b.objetivo.replace('{carritos}', carritosVistos().length) : '';
}

// QA final: de campeón, la lista de lo que queda (revanchas x/8, legendarios x/4 con pista, viajes, combate secreto);
// la flecha ▶ va en lo siguiente que toca, y la flecha de objetivo del mapa lleva allí
const LIDERES = [['marz', 'gimnasio'], ['felix', 'gimnasio_felix'], ['juan', 'gimnasio_juan'], ['ra', 'gimnasio_ra'], ['joseja', 'torre_joseja'], ['gregor', 'gimnasio_gregor'], ['villa', 'gimnasio_villa'], ['alvarito', 'gimnasio_alvarito']];
const LEGENDARIOS = [['micalet', 'micalet3'], ['senyora_albufera', 'albufera'], ['tirant', 'ribaroja'], ['dama_elx', 'palmeral']];
function listaCampeon(b) {
  const L = b.listaTextos, tx = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const revFalta = LIDERES.filter(([l]) => !av.flags[`rev_${l}_veces`] && !av.flags[`rev_${l}`]);
  const legFalta = LEGENDARIOS.filter(([id]) => av.flags[`leg_${id}`] !== 'capturado' && !(av.capturados || []).includes(id));
  const viajes = ['breslavia', 'baleares'].filter((v) => av.flags[`viaje_${v}`]).length;
  const items = [
    revFalta.length ? { t: tx(L.revanchas, { n: 8 - revFalta.length, l: L.lideres[revFalta[0][0]] }), d: { a: revFalta[0][1] } } : { t: L.revanchasYa },
    legFalta.length ? { t: tx(L.legendarios, { n: 4 - legFalta.length, p: L.pistas[legFalta[0][0]] }), d: { a: legFalta[0][1] } } : { t: L.legendariosYa },
    viajes < 2 ? { t: tx(L.viajes, { n: viajes }), d: { a: 'aeropuerto' } } : { t: L.viajesYa },
    revFalta.length ? { t: L.secreto } : { t: L.secretoYa, d: { a: 'terraza_fu' } },
  ];
  const sig = items.findIndex((x) => x.d);
  const texto = [L.titulo, ...items.map((x, i) => (i === sig ? L.flecha : L.punto) + x.t)].join('\n');
  return { texto, destino: sig >= 0 ? items[sig].d : null };
}

// los carritos de Joseja (Torrent): sitios en orden y dónde está cada uno (mapas_aventura.json, accion 'carrito')
const SITIOS_CARRITO = ['torre', 'kebab', 'parque'];
export const carritosVistos = () => SITIOS_CARRITO.filter((s) => av.flags[`josejaCarrito_${s}`]);
function carritoQueFalta() {
  for (const s of SITIOS_CARRITO) {
    if (av.flags[`josejaCarrito_${s}`]) continue;
    for (const [id, m] of Object.entries(AV.mapas.mapas)) {
      const n = (m.npcs || []).find((q) => q.accion === 'carrito' && q.sitio === s);
      if (n) return m.exterior ? { mapa: id, x: n.x, y: n.y + 1, texto: 'carrito' } : { a: id };
    }
  }
  return { a: 'torre_joseja' };
}

// adónde lleva ese objetivo (la flecha de objetivo, orientacion.js): { a: interior }, { mapa: ciudad } o
// { mapa, x, y, texto }: una casilla de la ciudad (el carrito de Joseja que falta, con 'carritos')
export function destinoActual() {
  const b = bloquesVisibles().filter((x) => x.objetivo).pop();
  if (b?.lista === 'campeon') return listaCampeon(b).destino;
  if (b?.destino?.carritos) return carritoQueFalta();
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
