// Motor de los combates de bichos de la Aventura (docs/aventura-fase1.md, sección 4). Sin Phaser, para que lo
// use también la simulación (scripts/sim_aventura.mjs). Los números salen de src/data/historia/reglas_aventura.json
// y los datos de bichos.json, ataques_bichos.json y tipos_bichos.json. Aquí no hay ni un texto: el combate
// devuelve una lista de sucesos ({ t, k, v, ... }) y la escena los cuenta con los textos de ui_aventura.json.

let D = null; // { bichos, ataques, tipos, reglas }
const BY_ID = new Map();
export function initBichos(d) {
  D = d;
  BY_ID.clear();
  d.bichos.bichos.forEach((b) => BY_ID.set(b.id, b));
}
export const especie = (id) => BY_ID.get(id);
export const ataque = (id) => D.ataques.ataques[id];
export const R = () => D.reglas;
// habilidad del bicho (habilidades.json, campo habilidad de bichos.json)
export const habilidad = (m) => especie(m.id).habilidad || 'normal';
const tiene = (f, h) => habilidad(f.m) === h;
const HAB = new Proxy({}, { get: (_, k) => R().habilidades[k] }); // números de las habilidades (reglas_aventura.json)

// ---------- bichos ----------

export function statsDe(id, nivel) {
  const b = especie(id).stats;
  const S = R().stats;
  const st = (base) => Math.floor((2 * base * nivel) / 100) + S.restoMas;
  return {
    ps: Math.floor((2 * b.ps * nivel) / 100) + nivel + S.psMas,
    ataque: st(b.ataque), defensa: st(b.defensa), especial: st(b.especial), velocidad: st(b.velocidad),
  };
}

export const expDeNivel = (n) => n ** 3;
export function nivelDeExp(exp) {
  let n = 1;
  while (n < R().exp.nivelMax && expDeNivel(n + 1) <= exp) n++;
  return n;
}

// los 4 últimos ataques que haya aprendido hasta ese nivel
export function ataquesAlNivel(id, nivel) {
  const ids = [];
  for (const [n, a] of especie(id).aprende) {
    if (n > nivel || ids.includes(a)) continue;
    ids.push(a);
  }
  return ids.slice(-4).map((a) => ({ id: a, pp: ataque(a).pp }));
}

let uid = 0;
export function crearBicho(id, nivel, extra = {}) {
  const st = statsDe(id, nivel);
  return {
    uid: `${Date.now().toString(36)}${(uid++).toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
    id, nivel, exp: expDeNivel(nivel), ps: st.ps, estado: null, sueno: 0,
    ataques: ataquesAlNivel(id, nivel), mote: null, ...extra,
  };
}

// bicho de un entrenador: [id, nivel] o [id, nivel, [ataques]] (si se le ponen los ataques a mano)
export function bichoDeEntrenador([id, nivel, ataques], menos = 0) {
  nivel = Math.max(2, nivel - menos); // modo fácil: unos niveles menos
  return crearBicho(id, nivel, ataques ? { ataques: ataques.map((a) => ({ id: a, pp: ataque(a).pp })) } : {});
}

export const maxPs = (m) => statsDe(m.id, m.nivel).ps;
export const nombreDe = (m) => m.mote || especie(m.id).nombre;
export const vivo = (m) => m.ps > 0;

export function curar(m) {
  m.ps = maxPs(m);
  m.estado = null; m.sueno = 0;
  m.ataques.forEach((a) => { a.pp = ataque(a.id).pp; });
}

// sube la experiencia: devuelve los niveles nuevos y los ataques que tocan en cada uno
export function ganarExp(m, exp) {
  const out = [];
  m.exp += exp;
  const nuevo = nivelDeExp(m.exp);
  while (m.nivel < nuevo) {
    const antes = maxPs(m);
    m.nivel++;
    const gana = maxPs(m) - antes;
    m.ps += gana;
    const aprende = especie(m.id).aprende.filter(([n]) => n === m.nivel).map(([, a]) => a)
      .filter((a) => !m.ataques.some((x) => x.id === a));
    out.push({ nivel: m.nivel, aprende, gana }); // gana: PS que sube con el nivel (el combate lo dice)
  }
  return out;
}

// aprender un ataque: si tiene sitio, se añade; si no, olvida el de la posición 'olvida' (null = no lo aprende)
export function aprender(m, a, olvida = null) {
  if (m.ataques.length < 4) { m.ataques.push({ id: a, pp: ataque(a).pp }); return true; }
  if (olvida == null) return false;
  m.ataques[olvida] = { id: a, pp: ataque(a).pp };
  return true;
}

export const puedeEvolucionar = (m) => { const e = especie(m.id); return !!(e.evoluciona_a && e.nivel_evo && m.nivel >= e.nivel_evo); };
export function evolucionar(m) {
  const antes = maxPs(m);
  m.id = especie(m.id).evoluciona_a;
  m.ps += maxPs(m) - antes;
  return m;
}

// ---------- tipos y daño ----------

export function eficacia(tipoAtaque, tiposDefensa) {
  const t = D.tipos.tabla[tipoAtaque] || {};
  return tiposDefensa.reduce((k, d) => k * (t[d] ?? 1), 1);
}
// los 12 tipos (los que salen en la tabla, como atacantes o como defensores)
export function todosTipos() {
  const set = new Set(Object.keys(D.tipos.tabla));
  Object.values(D.tipos.tabla).forEach((t) => Object.keys(t).forEach((k) => set.add(k)));
  D.bichos.bichos.forEach((b) => b.tipos.forEach((t) => set.add(t)));
  return [...set];
}
// eficacia de un ataque contra una especie (doble tipo incluido; sin contar habilidades)
export const eficaciaContra = (tipoAtaque, id) => eficacia(tipoAtaque, especie(id).tipos);
// tipos de ataque que le hacen ×2 o más a esta combinación de tipos
export const debilidades = (tipos) => todosTipos().filter((t) => eficacia(t, tipos) >= 2);
export const esEspecial = (tipo) => R().especiales.includes(tipo);
const etapa = (n, p = R().etapas.paso) => (n >= 0 ? 1 + n * p : 1 / (1 + -n * p));

function statEnCombate(f, stat) {
  let v = statsDe(f.m.id, f.m.nivel)[stat] * etapa(f.etapas[stat] || 0);
  if (stat === 'defensa' && tiene(f, 'closca_dura')) v *= HAB.closcaDura;
  if (stat === 'ataque' && tiene(f, 'cabut')) v *= HAB.cabut;
  if (stat === 'velocidad' && f.m.estado === 'paralizado') v *= R().estados.paralizado.velocidad;
  return Math.max(1, v);
}

// daño de un ataque (sin contar el aleatorio si rng = null: para la IA)
export function calcDano(atk, def, aId, rng, critico = false) {
  const a = ataque(aId);
  const esp = esEspecial(a.tipo);
  const A = statEnCombate(atk, esp ? 'especial' : 'ataque') * (!esp && atk.m.estado === 'quemado' ? R().estados.quemado.ataque : 1);
  const De = statEnCombate(def, esp ? 'especial' : 'defensa');
  const L = atk.m.nivel;
  let d = Math.floor((((2 * L) / 5 + 2) * a.potencia * A) / De / 50) + 2;
  const tiposA = especie(atk.m.id).tipos;
  const ef = a.tipo === 'Tierra' && tiene(def, 'vol') ? 0 : eficacia(a.tipo, especie(def.m.id).tipos);
  let mult = (tiposA.includes(a.tipo) ? R().dano.stab : 1) * ef;
  mult *= multHabilidad(atk, def, a, ef);
  if (critico) mult *= R().dano.multCritico;
  if (rng) mult *= R().dano.aleatorioMin + rng() * (1 - R().dano.aleatorioMin);
  else mult *= (1 + R().dano.aleatorioMin) / 2;
  return { dano: ef === 0 ? 0 : Math.max(1, Math.floor(d * mult)), ef };
}

// lo que cambian el daño las habilidades del que ataca y del que recibe
function multHabilidad(atk, def, a, ef) {
  let k = 1;
  const h = habilidad(atk.m);
  if (HAB.aguante[h] === a.tipo && atk.m.ps < maxPs(atk.m) * HAB.aguanteUmbral) k *= HAB.aguanteMult;
  if (h === 'pesat' && a.tipo === 'Bicho') k *= HAB.pesat;
  if (h === 'volum' && a.tipo === 'Sonido') k *= HAB.volum;
  if (h === 'ritme' && atk.vaPrimero) k *= HAB.ritme;
  if (ef > 1 && tiene(def, 'roca')) k *= HAB.roca;
  return k;
}
// ¿se nota la habilidad del que ataca en este golpe? (para anunciarla)
function habilidadEnGolpe(atk, def, a, ef) {
  const h = habilidad(atk.m);
  if (HAB.aguante[h] === a.tipo && atk.m.ps < maxPs(atk.m) * HAB.aguanteUmbral) return h;
  if ((h === 'pesat' && a.tipo === 'Bicho') || (h === 'volum' && a.tipo === 'Sonido') || (h === 'ritme' && atk.vaPrimero)) return h;
  return null;
}
const anuncia = (ev, lado, f) => ev.push({ t: 'hab', lado, m: f.m, h: habilidad(f.m) });

// al salir un bicho al combate: las habilidades que bajan algo al rival
function entra(b, quien, ev) {
  const f = b.f[quien], o = b.f[quien === 'yo' ? 'el' : 'yo'];
  if (!f || !o || !vivo(f.m) || !vivo(o.m)) return;
  const baja = { fumarada: ['precision'], enganxos: ['velocidad'], presencia: ['ataque', 'especial'] }[habilidad(f.m)];
  if (!baja) return;
  anuncia(ev, quien, f);
  const max = R().etapas.max;
  for (const st of baja) {
    const cur = o.etapas[st] || 0;
    if (cur <= -max) continue;
    o.etapas[st] = cur - 1;
    ev.push({ t: 'msg', k: 'baja', v: { x: nombreDe(o.m), s: st }, lado: quien === 'yo' ? 'el' : 'yo' });
  }
}

// al empezar el combate (después de que salgan los dos): habilidades de entrada
export function inicio(b) {
  const ev = sucesos();
  entra(b, 'yo', ev);
  entra(b, 'el', ev);
  return ev;
}

// al acabar: Vitamina C cura los estados
function alAcabar(b) {
  for (const m of b.equipo) if (vivo(m) && habilidad(m) === 'vitamina_c') { m.estado = null; m.sueno = 0; }
}

// plata del premio: ×2 si el bicho que acaba el combate tiene Rata
export const multPlata = (b) => (b.f.yo && habilidad(b.f.yo.m) === 'rata' ? 2 : 1);

// ---------- combate ----------

// lista de sucesos de un turno. El motor resuelve el turno entero antes de que la escena lo cuente, así que cada
// daño o cura se apunta con los PS que quedan en ese momento (ps): si no, la barra iba directa al final del turno
// y el daño de la quemadura o del veneno ya no se veía bajar.
function sucesos() {
  const ev = [];
  ev.push = (...xs) => { for (const e of xs) { if (e.t === 'cambio' && e.sale) { e.ps = e.sale.ps; e.st = e.sale.estado; } else if (e.m && ['dano', 'cura', 'sale', 'nivel', 'estado', 'limpia'].includes(e.t)) { e.ps = e.m.ps; e.st = e.m.estado; } Array.prototype.push.call(ev, e); } return ev.length; };
  return ev;
}

// QA final: unos turnos de respiro tras curarse de sueño, parálisis o confusión (reglas > estados > respiro)
const daRespiro = (m) => { const Rs = R().estados.respiro; if (Rs) m.respiro = Rs.turnos + 1; };
const conRespiro = (m, st) => m.respiro > 0 && (R().estados.respiro?.estados || []).includes(st);
const peleador = (m) => ({ m, etapas: {}, confuso: 0, carga: null, recarga: false, atrapado: 0, bostezo: 0, retrocede: false, participo: false });

// tipo: 'salvaje' | 'entrenador'. equipo: tus bichos (los mismos objetos: el combate los cambia).
// expMult: ×experiencia (modo fácil). resto: parte de la experiencia para los que no han luchado
// (0 sin el Tupper de la iaia; reglas.exp.restoTupper con él activado).
export function crearCombate({ equipo, rival, tipo, entrenador = null, ia = null, primero = null, expMult = 1, resto = null }) {
  const yo = primero != null && equipo[primero] && vivo(equipo[primero]) ? primero : equipo.findIndex(vivo);
  [...equipo, ...rival].forEach((m) => { delete m.respiro; });
  const b = {
    tipo, entrenador, equipo, rival, ia: ia ?? (tipo === 'salvaje' ? 0 : R().ia.mejor),
    yo: yo, el: 0, intentosHuir: 0, fin: null, debeCambiar: false,
    participantes: new Set([yo]),
    expMult, resto: resto ?? R().exp.resto,
  };
  b.f = { yo: peleador(equipo[yo]), el: peleador(rival[0]) };
  b.f.yo.participo = true;
  return b;
}

const rnd = (rng, [a, b]) => a + Math.floor(rng() * (b - a + 1));

// el rival (IA): mejor ataque esperado con probabilidad b.ia, si no, uno al azar con PP
export function eligeRival(b, rng = Math.random) {
  const f = b.f.el, o = b.f.yo;
  const con = f.m.ataques.map((a, i) => ({ a, i })).filter(({ a }) => a.pp > 0);
  if (!con.length) return -1; // forcejeo
  if (rng() >= b.ia) return con[Math.floor(rng() * con.length)].i;
  let best = con[0], bv = -1;
  for (const c of con) {
    const at = ataque(c.a.id);
    let v;
    if (at.potencia > 0) {
      v = calcDano(f, o, c.a.id, null).dano * (at.precision / 100);
      if (at.efecto?.carga || at.efecto?.recarga) v *= 0.6;
      if (at.efecto?.solo_dormido && o.m.estado !== 'dormido') v = 0;
    } else {
      const e = at.efecto || {};
      v = 0;
      if ((e.dormir || e.paralizar) && !o.m.estado && !(o.m.respiro > 0)) v = maxPs(o.m) * 0.25;
      else if (e.confundir && !o.confuso && !(o.m.respiro > 0)) v = maxPs(o.m) * 0.15;
      else if (e.cura && f.m.ps < maxPs(f.m) * 0.4) v = maxPs(f.m) * 0.4;
      else if (e.baja && (o.etapas[e.baja] || 0) > -2) v = maxPs(o.m) * 0.08;
      else if (e.sube && (f.etapas[e.sube] || 0) < 2) v = maxPs(o.m) * 0.08;
    }
    v *= 0.9 + rng() * 0.2;
    if (v > bv) { bv = v; best = c; }
  }
  return best.i;
}

// Un turno entero. accion: { tipo: 'ataque', i } | { tipo: 'cambio', i } | { tipo: 'objeto', id, en } |
// { tipo: 'bola', id } | { tipo: 'huir' }. Devuelve los sucesos que ha habido. Si el combate acaba, b.fin.
export function turno(b, accion, rng = Math.random) {
  const ev = turno0(b, accion, rng);
  if (b.fin) alAcabar(b);
  return ev;
}

function turno0(b, accion, rng) {
  const ev = sucesos();
  b.f.yo.vaPrimero = false; b.f.el.vaPrimero = false;
  const yo = b.f.yo, el = b.f.el;
  // lo que no es atacar va primero
  if (accion.tipo === 'huir') {
    if (b.tipo !== 'salvaje') { ev.push({ t: 'msg', k: 'noHuir' }); return ev; }
    const H = R().huir;
    b.intentosHuir++;
    if (tiene(yo, 'escapista')) { anuncia(ev, 'yo', yo); ev.push({ t: 'msg', k: 'huyes' }); b.fin = 'huida'; return ev; }
    const p = H.base + H.porVelocidad * (statEnCombate(yo, 'velocidad') / statEnCombate(el, 'velocidad') - 1) + H.porIntento * (b.intentosHuir - 1);
    if (yo.atrapado <= 0 && rng() < p) { ev.push({ t: 'msg', k: 'huyes' }); b.fin = 'huida'; return ev; }
    ev.push({ t: 'msg', k: yo.atrapado > 0 ? 'atrapadoNoHuye' : 'noHuyes' });
  } else if (accion.tipo === 'cambio') {
    cambiar(b, accion.i, ev);
  } else if (accion.tipo === 'objeto') {
    usarObjeto(b, accion.id, accion.en, ev);
  } else if (accion.tipo === 'bola') {
    lanzar(b, accion.id, ev, rng);
    if (b.fin) return ev;
  }
  const eli = eligeRivalTurno(b, rng);
  if (accion.tipo === 'ataque') {
    const miI = accion.i;
    const prioYo = prioridad(yo, miI), prioEl = prioridad(el, eli);
    let yoPrimero;
    if (prioYo !== prioEl) yoPrimero = prioYo > prioEl;
    else {
      const vy = statEnCombate(yo, 'velocidad'), ve = statEnCombate(el, 'velocidad');
      yoPrimero = vy === ve ? rng() < 0.5 : vy > ve;
    }
    const orden = yoPrimero ? [['yo', miI], ['el', eli]] : [['el', eli], ['yo', miI]];
    b.f[orden[0][0]].vaPrimero = true;
    for (const [quien, i] of orden) {
      if (b.fin || !vivo(b.f[quien].m) || !vivo(b.f[quien === 'yo' ? 'el' : 'yo'].m)) continue;
      usar(b, quien, i, ev, rng);
      if (comprobarKO(b, ev)) break;
    }
  } else if (!b.fin) {
    usar(b, 'el', eli, ev, rng);
    comprobarKO(b, ev);
  }
  if (!b.fin) finDeTurno(b, ev, rng);
  return ev;
}

function eligeRivalTurno(b, rng) {
  const el = b.f.el;
  if (el.carga) return el.carga.i;
  return eligeRival(b, rng);
}
const prioridad = (f, i) => (i >= 0 && f.m.ataques[i] ? (ataque(f.m.ataques[i].id).efecto?.prioridad || 0) : 0);

function cambiar(b, i, ev) {
  const sale = b.f.yo;
  // al volver: Ple recupera PS, Vitamina C cura el estado
  if (vivo(sale.m) && tiene(sale, 'ple') && sale.m.ps < maxPs(sale.m)) {
    const c = Math.min(maxPs(sale.m) - sale.m.ps, Math.floor(maxPs(sale.m) * HAB.ple));
    sale.m.ps += c;
    anuncia(ev, 'yo', sale);
    ev.push({ t: 'cura', lado: null, m: sale.m, n: c, k: 'curaPs', v: { x: nombreDe(sale.m), n: c } }); // que se diga cuánto
  }
  if (tiene(sale, 'vitamina_c') && sale.m.estado) { sale.m.estado = null; sale.m.sueno = 0; anuncia(ev, 'yo', sale); }
  b.yo = i;
  b.participantes.add(i);
  b.f.yo = peleador(b.equipo[i]);
  b.f.yo.participo = true;
  ev.push({ t: 'cambio', lado: 'yo', vuelve: sale.m, sale: b.f.yo.m });
  entra(b, 'yo', ev);
}

// después de un KO tuyo: sacas otro (no gasta turno)
export function sacar(b, i) {
  const ev = sucesos();
  b.debeCambiar = false;
  b.yo = i;
  b.participantes.add(i);
  b.f.yo = peleador(b.equipo[i]);
  ev.push({ t: 'sale', lado: 'yo', m: b.f.yo.m });
  entra(b, 'yo', ev);
  return ev;
}

export function usarObjeto(b, id, en, ev) {
  const O = R().objetos[id];
  const m = b.equipo[en];
  if (O.tipo === 'revive') {
    // Cremaet (mitad de PS) y Paella (todos): solo a los que están KO
    m.ps = Math.max(1, Math.ceil(maxPs(m) * O.ps)); m.estado = null; m.sueno = 0;
    ev.push({ t: 'cura', m, lado: null, n: m.ps, objeto: id });
  } else if (O.tipo === 'cura') {
    const antes = m.ps;
    m.ps = Math.min(maxPs(m), m.ps + O.ps);
    ev.push({ t: 'cura', m, lado: m === b.f.yo.m ? 'yo' : null, n: m.ps - antes, objeto: id });
    // el Pierogi de Breslavia: además, sube una etapa de una estadística si el que se lo come está luchando
    if (O.sube && m === b.f.yo.m) {
      const f = b.f.yo, st = O.sube, cur = f.etapas[st] || 0;
      if (cur < (R().etapas.maxSube ?? R().etapas.max)) { f.etapas[st] = cur + 1; ev.push({ t: 'msg', k: 'sube', v: { x: nombreDe(m), s: st }, lado: 'yo' }); }
    }
  } else if (O.tipo === 'estado') {
    if (m.estado === 'dormido' || m.estado === 'paralizado' || (m === b.f.yo.m && b.f.yo.confuso > 0)) daRespiro(m);
    m.estado = null; m.sueno = 0;
    if (m === b.f.yo.m) b.f.yo.confuso = 0;
    ev.push({ t: 'limpia', m, objeto: id });
  } else if (O.tipo === 'pp') {
    // la Orxata: todos los PP de todos sus ataques
    recargarPP(m);
    ev.push({ t: 'msg', k: 'ppLlenos', v: { x: nombreDe(m) }, lado: null, objeto: id });
  }
}

// PP: ¿le falta alguno? y llenarlos todos (la Orxata)
export const faltanPP = (m) => m.ataques.some((a) => a.pp < ataque(a.id).pp);
export function recargarPP(m) { m.ataques.forEach((a) => { a.pp = ataque(a.id).pp; }); }

export function probCaptura(b, bola) {
  const O = R().objetos[bola];
  if (O.segura) return 1;
  const m = b.f.el.m, M = maxPs(m);
  const C = R().captura;
  const ratio = C.ratio[especie(m.id).rareza] ?? C.ratio.comun;
  let p = ((3 * M - 2 * m.ps) * ratio * O.bola) / (3 * M) / 255;
  p *= C.estado[m.estado] || 1;
  return Math.min(1, p);
}

function lanzar(b, bola, ev, rng) {
  if (b.tipo !== 'salvaje') { ev.push({ t: 'msg', k: 'noBola' }); return; }
  const p = probCaptura(b, bola);
  const ok = rng() < p;
  const [mn, mx] = R().captura.meneos;
  // si se escapa, se mueve menos veces cuanto más difícil era
  const meneos = ok ? mx : Math.max(mn, Math.min(mx - 1, mn + Math.floor(rng() * (mx - mn) * (0.5 + p))));
  ev.push({ t: 'bola', bola, meneos, ok, m: b.f.el.m });
  if (ok) b.fin = 'captura';
}

function usar(b, quien, i, ev, rng) {
  const f = b.f[quien], o = b.f[quien === 'yo' ? 'el' : 'yo'];
  const lado = quien;
  if (f.recarga) { f.recarga = false; ev.push({ t: 'msg', k: 'recarga', v: { x: nombreDe(f.m) }, lado }); return; }
  if (f.retrocede) { f.retrocede = false; return; }
  // estados que no dejan moverse
  if (f.m.estado === 'dormido') {
    if (f.m.sueno > 0) { f.m.sueno--; ev.push({ t: 'msg', k: 'dormido', v: { x: nombreDe(f.m) }, lado }); return; }
    f.m.estado = null; daRespiro(f.m);
    ev.push({ t: 'estado', m: f.m, lado, k: 'despierta', v: { x: nombreDe(f.m) } });
  }
  if (f.m.estado === 'paralizado' && rng() < R().estados.paralizado.noSeMueve) {
    ev.push({ t: 'msg', k: 'paralizadoNo', v: { x: nombreDe(f.m) }, lado }); f.carga = null; return;
  }
  if (f.confuso > 0) {
    f.confuso--;
    if (f.confuso === 0) { daRespiro(f.m); ev.push({ t: 'msg', k: 'yaNoConfuso', v: { x: nombreDe(f.m) }, lado }); }
    else {
      ev.push({ t: 'msg', k: 'confuso', v: { x: nombreDe(f.m) }, lado });
      if (rng() < R().estados.confuso.seGolpea) {
        const C = R().estados.confuso;
        const A = statEnCombate(f, 'ataque'), De = statEnCombate(f, 'defensa');
        const d = Math.max(1, Math.floor((((2 * f.m.nivel) / 5 + 2) * C.potencia * A) / De / 50) + 2);
        f.m.ps = Math.max(0, f.m.ps - d);
        ev.push({ t: 'dano', lado, m: f.m, n: d, k: 'seGolpea' });
        f.carga = null;
        return;
      }
    }
  }
  // forcejeo si no quedan PP
  let aId;
  if (i < 0 || !f.m.ataques[i]) aId = 'placaje';
  else {
    const slot = f.m.ataques[i];
    aId = slot.id;
    if (!f.carga) slot.pp = Math.max(0, slot.pp - 1);
  }
  const a = ataque(aId);
  const e = a.efecto || {};
  if (e.carga && !f.carga) {
    f.carga = { i };
    ev.push({ t: 'msg', k: 'carga', v: { x: nombreDe(f.m), a: a.nombre }, lado });
    return;
  }
  f.carga = null;
  ev.push({ t: 'usa', lado, m: f.m, a: aId, v: { x: nombreDe(f.m), a: a.nombre } });
  // precisión (con las etapas de precisión del que ataca)
  const prec = a.precision * etapa(f.etapas.precision || 0, R().etapas.pasoPrecision);
  if (rng() * 100 >= prec) { ev.push({ t: 'msg', k: 'falla', v: { x: nombreDe(f.m) }, lado }); return; }
  if (e.solo_dormido && o.m.estado !== 'dormido') { ev.push({ t: 'msg', k: 'noFunciona' }); return; }

  let hecho = 0;
  if (a.potencia > 0) {
    const crit = rng() < (e.critico ? R().dano.criticoAlto : R().dano.critico);
    const { dano, ef } = calcDano(f, o, aId, rng, crit);
    if (ef === 0) {
      if (a.tipo === 'Tierra' && tiene(o, 'vol')) anuncia(ev, quien === 'yo' ? 'el' : 'yo', o);
      ev.push({ t: 'msg', k: 'noAfecta', v: { x: nombreDe(o.m) } });
      return;
    }
    // Remullat: el Agua le cura en vez de hacerle daño
    if (a.tipo === 'Agua' && tiene(o, 'remullat')) {
      anuncia(ev, quien === 'yo' ? 'el' : 'yo', o);
      const c = Math.min(maxPs(o.m) - o.m.ps, Math.max(1, Math.floor(maxPs(o.m) * HAB.remullat)));
      if (c > 0) { o.m.ps += c; ev.push({ t: 'cura', lado: quien === 'yo' ? 'el' : 'yo', m: o.m, n: c, k: 'recupera', v: { x: nombreDe(o.m) } }); }
      else ev.push({ t: 'msg', k: 'noAfecta', v: { x: nombreDe(o.m) } });
      return;
    }
    const hh = habilidadEnGolpe(f, o, a, ef);
    if (hh) anuncia(ev, quien, f);
    hecho = Math.min(o.m.ps, dano);
    // Indultat: con los PS a tope, aguanta con 1
    let indulto = false;
    if (hecho >= o.m.ps && o.m.ps === maxPs(o.m) && o.m.ps > 1 && tiene(o, 'indultat')) { hecho = o.m.ps - 1; indulto = true; }
    o.m.ps -= hecho;
    ev.push({ t: 'dano', lado: quien === 'yo' ? 'el' : 'yo', m: o.m, n: hecho, ef, crit });
    if (crit) ev.push({ t: 'msg', k: 'critico' });
    if (ef > 1) ev.push({ t: 'msg', k: 'superEficaz' });
    else if (ef < 1) ev.push({ t: 'msg', k: 'pocoEficaz' });
    if (indulto) { anuncia(ev, quien === 'yo' ? 'el' : 'yo', o); ev.push({ t: 'msg', k: 'aguanta', v: { x: nombreDe(o.m) } }); }
    // Petardeig: si le pegan con un ataque físico, puede paralizar al que pega
    if (!esEspecial(a.tipo) && tiene(o, 'petardeig') && !f.m.estado && vivo(f.m) && rng() < HAB.petardeig
      && !(R().estados.inmunes.paralizado || []).some((t) => especie(f.m.id).tipos.includes(t))) {
      anuncia(ev, quien === 'yo' ? 'el' : 'yo', o);
      f.m.estado = 'paralizado';
      ev.push({ t: 'estado', m: f.m, lado: quien, k: 'paralizado', v: { x: nombreDe(f.m) } });
    }
    if (e.drenar && hecho > 0 && vivo(f.m)) {
      const c = Math.min(maxPs(f.m) - f.m.ps, Math.max(1, Math.floor((hecho * e.drenar) / 100)));
      if (c > 0) { f.m.ps += c; ev.push({ t: 'cura', lado: quien, m: f.m, n: c, k: 'drena', v: { x: nombreDe(o.m) } }); }
    }
    if (e.retroceso && hecho > 0) {
      const r = Math.max(1, Math.floor((hecho * e.retroceso) / 100));
      f.m.ps = Math.max(0, f.m.ps - r);
      ev.push({ t: 'dano', lado: quien, m: f.m, n: r, k: 'retroceso', v: { x: nombreDe(f.m) } });
    }
    if (e.recarga) f.recarga = true;
    if (e.atrapa && vivo(o.m) && o.atrapado <= 0) { o.atrapado = rnd(rng, R().estados.atrapado.turnos); ev.push({ t: 'msg', k: 'atrapa', v: { x: nombreDe(o.m) } }); }
    if (!vivo(o.m)) return;
  }
  // efectos secundarios (o el efecto entero si es de estado)
  const sobre = e.obj === 'propio' ? f : o;
  const ladoSobre = e.obj === 'propio' ? quien : (quien === 'yo' ? 'el' : 'yo');
  const pasa = (pct) => rng() * 100 < (a.potencia > 0 ? pct : (pct ?? 100));
  const ponEstado = (st, pct) => {
    if (!pasa(pct)) return;
    if (o.m.estado) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'noFunciona' }); return; }
    if (conRespiro(o.m, st)) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'respiro', v: { x: nombreDe(o.m) } }); return; }
    if ((R().estados.inmunes[st] || []).some((t) => especie(o.m.id).tipos.includes(t))) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'noFunciona' }); return; }
    o.m.estado = st;
    if (st === 'dormido') o.m.sueno = rnd(rng, R().estados.dormido.turnos);
    ev.push({ t: 'estado', m: o.m, lado: quien === 'yo' ? 'el' : 'yo', k: st, v: { x: nombreDe(o.m) } });
  };
  if (e.quemar) ponEstado('quemado', e.quemar);
  if (e.paralizar) ponEstado('paralizado', e.paralizar);
  if (e.envenenar) ponEstado('envenenado', e.envenenar);
  if (e.dormir && !e.retardo) ponEstado('dormido', e.dormir);
  if (e.dormir && e.retardo) {
    if (o.m.estado || o.bostezo) ev.push({ t: 'msg', k: 'noFunciona' });
    else if (conRespiro(o.m, 'dormido')) ev.push({ t: 'msg', k: 'respiro', v: { x: nombreDe(o.m) } });
    else { o.bostezo = 1 + e.retardo; ev.push({ t: 'msg', k: 'bostezo', v: { x: nombreDe(o.m) } }); }
  }
  if (e.confundir && pasa(e.confundir)) {
    if (o.confuso > 0 || tiene(o, 'cabut')) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'noFunciona' }); } else if (conRespiro(o.m, 'confuso')) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'respiro', v: { x: nombreDe(o.m) } }); } else {
      o.confuso = rnd(rng, R().estados.confuso.turnos) + 1;
      ev.push({ t: 'msg', k: 'confunde', v: { x: nombreDe(o.m) } });
    }
  }
  if ((e.baja || e.sube) && (e.prob == null || pasa(e.prob))) {
    const st = e.baja || e.sube, d = e.baja ? -1 : 1;
    const cur = sobre.etapas[st] || 0, max = R().etapas.max, maxSube = R().etapas.maxSube ?? max;
    if (d > 0 && cur >= maxSube) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'noSubeMas', v: { x: nombreDe(sobre.m) } }); } else if (d < 0 && cur <= -max) { if (a.potencia === 0) ev.push({ t: 'msg', k: 'noFunciona' }); } else {
      sobre.etapas[st] = cur + d;
      ev.push({ t: 'msg', k: d < 0 ? 'baja' : 'sube', v: { x: nombreDe(sobre.m), s: st }, lado: ladoSobre });
    }
  }
  if (e.cura && a.potencia === 0) {
    const c = Math.min(maxPs(f.m) - f.m.ps, Math.floor((maxPs(f.m) * e.cura) / 100));
    if (c <= 0) ev.push({ t: 'msg', k: 'noFunciona' });
    else {
      f.m.ps += c;
      ev.push({ t: 'cura', lado: quien, m: f.m, n: c, k: 'recupera', v: { x: nombreDe(f.m) } });
      if (e.dormir_propio) { f.m.estado = 'dormido'; f.m.sueno = e.dormir_propio; ev.push({ t: 'estado', m: f.m, lado: quien, k: 'dormido', v: { x: nombreDe(f.m) } }); }
    }
  }
}

// ¿Ha caído alguien? Experiencia, siguiente bicho del rival o fin del combate.
function comprobarKO(b, ev) {
  let algo = false;
  if (!vivo(b.f.el.m) && !b.f.el.koContado) {
    b.f.el.koContado = true;
    algo = true;
    ev.push({ t: 'ko', lado: 'el', m: b.f.el.m, v: { x: nombreDe(b.f.el.m) } });
    repartirExp(b, ev);
    const sig = b.rival.findIndex(vivo);
    if (sig < 0) b.fin = 'victoria';
    else {
      b.el = sig;
      b.f.el = peleador(b.rival[sig]);
      ev.push({ t: 'sale', lado: 'el', m: b.f.el.m });
      entra(b, 'el', ev);
    }
  }
  if (!vivo(b.f.yo.m) && !b.f.yo.koContado) {
    b.f.yo.koContado = true;
    algo = true;
    ev.push({ t: 'ko', lado: 'yo', m: b.f.yo.m, v: { x: nombreDe(b.f.yo.m) } });
    b.participantes.delete(b.yo);
    if (!b.equipo.some(vivo)) b.fin = 'derrota';
    else if (!b.fin) b.debeCambiar = true;
  }
  return algo;
}

export function expPor(b, m) {
  const E = R().exp;
  return Math.floor((E.base * m.nivel) / 7 * (b.tipo === 'entrenador' ? E.entrenador : 1) * rampaExp(m.nivel));
}
// al principio se sube más despacio (los rivales de nivel bajo dan menos): de 'min' en el nivel 'desde' a ×1 en 'hasta'
export function rampaExp(nivel) {
  const r = R().exp.rampa;
  if (!r || nivel >= r.hasta) return 1;
  if (nivel <= r.desde) return r.min;
  return r.min + ((1 - r.min) * (nivel - r.desde)) / (r.hasta - r.desde);
}

function repartirExp(b, ev) {
  const total = Math.floor(expPor(b, b.f.el.m) * (b.expMult ?? 1)); // expMult 0: combate sin premio
  const luchan = [...b.participantes].filter((i) => vivo(b.equipo[i]));
  b.equipo.forEach((m, i) => {
    if (!vivo(m) || m.nivel >= R().exp.nivelMax) return;
    // expX: los bichos de intercambio suben más rápido (×1,5)
    const n = Math.floor((luchan.includes(i) ? total / luchan.length : total * b.resto) * (m.expX || 1));
    if (n <= 0) return;
    const nivel0 = m.nivel, exp0 = m.exp;
    const sube = ganarExp(m, n);
    m.subioEnCombate = m.subioEnCombate || sube.length > 0;
    // nivel0/exp0/exp1: para que la barra se llene nivel a nivel (el motor ya ha subido todos de golpe)
    ev.push({ t: 'exp', m, n, nivel0, exp0, exp1: m.exp, resto: !luchan.includes(i), lado: m === b.f.yo.m ? 'yo' : null });
    sube.forEach((s) => {
      ev.push({ t: 'nivel', m, nivel: s.nivel, gana: s.gana, lado: m === b.f.yo.m ? 'yo' : null });
      s.aprende.forEach((a) => ev.push({ t: 'aprende', m, a }));
    });
  });
  b.participantes = new Set(vivo(b.f.yo.m) ? [b.yo] : []);
}

function finDeTurno(b, ev, rng) {
  for (const quien of ['yo', 'el']) {
    const f = b.f[quien];
    if (f.m.respiro > 0) f.m.respiro--;
    if (!vivo(f.m)) continue;
    const st = f.m.estado;
    if (st === 'quemado' || st === 'envenenado') {
      const d = Math.max(1, Math.floor(maxPs(f.m) * R().estados[st].danoFraccion));
      f.m.ps = Math.max(0, f.m.ps - d);
      ev.push({ t: 'dano', lado: quien, m: f.m, n: d, k: st === 'quemado' ? 'quema' : 'veneno', v: { x: nombreDe(f.m) } });
    }
    if (vivo(f.m) && f.atrapado > 0) {
      f.atrapado--;
      const d = Math.max(1, Math.floor(maxPs(f.m) * R().estados.atrapado.danoFraccion));
      f.m.ps = Math.max(0, f.m.ps - d);
      ev.push({ t: 'dano', lado: quien, m: f.m, n: d, k: 'arena', v: { x: nombreDe(f.m) } });
    }
    if (vivo(f.m) && tiene(f, 'migdiada') && f.m.ps < maxPs(f.m)) {
      const c = Math.min(maxPs(f.m) - f.m.ps, Math.max(1, Math.floor(maxPs(f.m) * HAB.migdiada)));
      f.m.ps += c;
      anuncia(ev, quien, f);
      ev.push({ t: 'cura', lado: quien, m: f.m, n: c, k: 'curaPs', v: { x: nombreDe(f.m), n: c } });
    }
    if (vivo(f.m) && f.bostezo > 0) {
      f.bostezo--;
      if (f.bostezo === 0 && !f.m.estado) {
        f.m.estado = 'dormido'; f.m.sueno = rnd(rng, R().estados.dormido.turnos);
        ev.push({ t: 'estado', m: f.m, lado: quien, k: 'dormido', v: { x: nombreDe(f.m) } });
      }
    }
    comprobarKO(b, ev);
    if (b.fin) return;
  }
}

// ---------- fuera del combate ----------

export function curarEquipo(equipo) { equipo.forEach(curar); }
export const plataPremio = (ent, equipo) => ent.plata ?? (equipo[equipo.length - 1][1] * R().plataPremio.base);
