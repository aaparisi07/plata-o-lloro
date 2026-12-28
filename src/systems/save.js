// Lo que se guarda entre partidas en localStorage (docs/fase5.md): el álbum de cromos, los récords de los
// minijuegos y las eficacias ya vistas. La plata y la mochila NO se guardan: cada noche empieza de cero.
import { pidePersistencia } from './persistir.js';

const KEY = 'plata-o-lloro:v1';
// las opciones de sí o no, mientras no las toques: solo se guarda lo que se cambia a mano
const DE_SERIE = { flecha: true, rapido: false };

let cache = null;
function load() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { cache = {}; }
  cache.album ||= {}; // { id: veces que lo tienes }
  cache.records ||= {}; // { juego: valor }
  cache.prefs ||= {}; // ajustes y cosas ya vistas: { comoVisto, flecha, ... }
  cache.eff ||= {}; // eficacias ya vistas en los combates: { 'alex>juan>Nombre del ataque': 2 }
  return cache;
}
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* sin almacenamiento: se pierde al cerrar */ }
  pidePersistencia();
}

export const save = {
  get album() { return load().album; },
  get records() { return load().records; },
  get prefs() { return load().prefs; },
  pref(k, v) { load().prefs[k] = v; write(); },
  // opciones de sí o no
  si(k) { return load().prefs[k] ?? DE_SERIE[k] ?? false; },
  cambia(k) { this.pref(k, !this.si(k)); },
  get eff() { return load().eff; },
  addEff(key, e) { const f = load().eff; if (f[key] !== e) { f[key] = e; write(); } },
  addCromo(id) { const a = load().album; a[id] = (a[id] || 0) + 1; write(); return a[id] === 1; },
  // kind: 'max' (más es mejor), 'min' (menos es mejor), 'count' (suma 1)
  // devuelve true si es récord nuevo
  record(game, value, kind = 'max') {
    const r = load().records;
    const old = r[game];
    let better;
    if (kind === 'count') { r[game] = (old || 0) + (value ? 1 : 0); better = !!value; }
    else {
      // un 0 no es récord de nada
      better = kind === 'max' ? value > (old || 0) : old == null || value < old;
      if (better) r[game] = value;
    }
    write();
    return better;
  },
  // partidas acabadas de cada minijuego (ganadas o no)
  jugada(game) { const j = (load().jugadas ||= {}); j[game] = (j[game] || 0) + 1; write(); },
  get jugadas() { return load().jugadas || {}; },
  // Gran Premi: tu tiempo de carrera, tu mejor vuelta y tu mejor puesto
  // (los récords de antes solo tenían { time, pos }, sin saber de quién era el tiempo: no cuentan)
  recordCarrera(total, vuelta, pos) {
    const r = load().records, old = r.carrera?.total ? r.carrera : {};
    const nuevo = old.total == null || total < old.total || vuelta < old.vuelta || pos < old.pos;
    r.carrera = { total: Math.min(total, old.total ?? Infinity), vuelta: Math.min(vuelta, old.vuelta ?? Infinity), pos: Math.min(pos, old.pos ?? Infinity) };
    write();
    return nuevo;
  },
  set(game, obj) { load().records[game] = obj; write(); },
  reset() { cache = { album: {}, records: {}, eff: {}, prefs: {} }; write(); },
};
