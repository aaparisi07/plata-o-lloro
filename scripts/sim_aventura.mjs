// Simulación de equilibrio de la Aventura, fase 1 (docs/aventura-fase1.md): juega miles de partidas desde la
// Apuntà hasta Marz con un jugador "normal" y cuenta niveles, combates y victorias.
// Uso: npm run sim:aventura                 -> resumen por inicial
//      npm run sim:aventura -- extra=4      -> con 4 combates salvajes de más (farmear) antes del gimnasio
//
// Jugador "normal":
//  - contra entrenadores, si otro de su equipo le pega mucho más fuerte al bicho que sale, cambia;
//  - lleva el inicial delante en los combates de entrenador; en los salvajes saca al de menos nivel (para subirlo);
//  - captura con Taronjas los dos primeros bichos distintos que ve (si tiene equipo < 3) y siempre la Granoteta;
//  - elige el ataque que más daño hace; si un bicho baja de 1/3 de PS y le quedan Horchatas, se la da;
//  - cura en el centro antes de la ruta, al volver y antes del gimnasio (no entre los entrenadores del gimnasio y Marz);
//  - con lo que gana compra Horchatas (hasta 5) y Taronjas (hasta 5).
// Recorrido: Fredy (Apuntà) → ruta 1 de ida (hierba) → xiquet e iaia → vuelta (hierba) → centro →
//  gimnasio: faller, fallera, ninot sin cabeza y Marz → centro → ruta otra vez → Fredy 2 (sale cuando ya tienes la medalla).
import { readFileSync } from 'node:fs';
import {
  initBichos, crearBicho, bichoDeEntrenador, crearCombate, turno, sacar, especie, ataque, calcDano, vivo, maxPs, curarEquipo,
  probCaptura, aprender, puedeEvolucionar, evolucionar, plataPremio, inicio, multPlata, recargarPP,
} from '../src/systems/bichos.js';
import { readMap } from '../src/systems/avmapa.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/historia/${f}.json`, import.meta.url)));
const D = { bichos: load('bichos'), ataques: load('ataques_bichos'), tipos: load('tipos_bichos'), reglas: load('reglas_aventura'), habilidades: load('habilidades') };
initBichos(D);
const ENC = load('encuentros');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const ENT = args.ent ? JSON.parse(readFileSync(args.ent)) : load('entrenadores_aventura'); // ent=fichero: probar equipos sin tocar el JSON
const MAPAS = load('mapas_aventura');
const R = D.reglas;
// para probar números sin tocar el JSON: base=100 resto=0.5
if (args.base) R.exp.base = Number(args.base);
if (args.resto) R.exp.resto = Number(args.resto);
// rampa=0.6,4,16: la rampa de experiencia del principio (min, desde, hasta); rampa=0: sin rampa
if (args.rampa) { const [min, desde, hasta] = args.rampa.split(',').map(Number); R.exp.rampa = min ? { min, desde, hasta } : null; }
const EXTRA = Number(args.extra || 0);
const N = Number(args.n || 2000);
// perfil=listo: además, busca y entrena un bicho de Tierra o Agua (Panerola o Granoteta) para Marz
const LISTO = args.perfil === 'listo';
const APOYO = ['panerola', 'granoteta'];
// facil=1: modo fácil (experiencia ×1,5, estanco a mitad y entrenadores 2 niveles menos)
// tupper=1: el Tupper de la iaia activado en cuanto te lo da (los que no luchan se llevan el 50 % de la experiencia)
const FACIL = args.facil === '1';
// objetos=0: en la Liga no compra ni usa curas (para comparar)
const OBJ = args.objetos !== '0';
const ORXATA = OBJ && args.orxata !== '0'; // fase 11: la Orxata (2 de regalo en la recepción de la Liga y a la venta desde la 7ª medalla)
const TUPPER = args.tupper !== '0'; // la iaia es inevitable: todo el mundo tiene el Tupper (tupper=0: lo desactiva)
// fase=1: solo hasta Fredy 2; 2: hasta Félix; 3: hasta Ra y Fredy 4; 4 (por defecto): hasta Joseja. h2, h3, cueva: pasos por la hierba de la Ruta 2, la Ruta 3 y la cueva
const FASE = Number(args.fase || 4);
const CURA_R4 = args.curaR4 !== '0';
const HV11 = Number(args.hv11 || 30); // fase 11: pasos por la hierba de Breslavia y de Mallorca
const GRUPO_NV = (args.grupoNv || '60-65').split('-').map(Number); // el equipo de campeón para el grupo entero
const H2 = Number(args.h2 || 10);
const H3 = Number(args.h3 || 10);
const CUEVA = Number(args.cueva ?? 15);
// fase 3 y 4: pasos por la hierba de las Rutas 4, 5 y 6; fallos en las preguntas de Juan (cada uno, un combate con su vecino)
const H4 = Number(args.h4 || 10), H5 = Number(args.h5 || 10), H6 = Number(args.h6 || 10);
const H7 = Number(args.h7 || 10), H8 = Number(args.h8 || 10), H9 = Number(args.h9 || 6);
const HV = Number(args.hv || 8); // pasos por cada túnel de la Ruta Victòria
const LIGA = ['alto_erika', 'alto_sonia', 'alto_claudia', 'alto_sandra', 'alto_irene', 'campeon_alex'];
const FALLOS = Number(args.fallos ?? 0.3); // probabilidad de fallar cada pregunta

// casillas de hierba que se pisan al cruzar la ruta: el camino más corto de la entrada a Fredy pisando lo mínimo
const ruta = readMap(MAPAS.mapas.ruta1, MAPAS);
const hierbaIda = ruta.hierbaMinima;

const pickW = (lista) => {
  const tot = lista.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * tot;
  for (const [id, w] of lista) { if ((r -= w) < 0) return id; }
  return lista[0][0];
};

function mejorAtaque(b, ahorra = false) {
  const f = b.f.yo, o = b.f.el;
  let best = 0, bv = -1;
  f.m.ataques.forEach((a, i) => {
    if (a.pp <= 0) return;
    const at = ataque(a.id);
    let v = at.potencia > 0 ? calcDano(f, o, a.id, null).dano * at.precision / 100 : 0;
    if (at.efecto?.carga) v *= 0.5;
    if (v > bv) { bv = v; best = i; }
  });
  // en la Liga ahorra PP, como haría cualquiera: si varios lo debilitan seguro, usa el que más PP le quedan
  if (ahorra) {
    let kp = -1;
    f.m.ataques.forEach((a, i) => {
      const at = ataque(a.id);
      if (a.pp <= 0 || !at.potencia || at.efecto?.carga || at.precision < 90) return;
      if (calcDano(f, o, a.id, null).dano * 0.85 >= o.m.ps && a.pp > kp) { kp = a.pp; best = i; }
    });
  }
  return best;
}

const danoMax = (m, foe) => Math.max(0, ...m.ataques.map((a) => (ataque(a.id).potencia ? calcDano({ m, etapas: {} }, { m: foe, etapas: {} }, a.id, null).dano : 0)));

function mejorContra(p, foe) {
  let best = -1, bv = -1;
  p.equipo.forEach((m, i) => {
    if (!vivo(m)) return;
    const f = { m, etapas: {} }, o = { m: foe, etapas: {} };
    const v = Math.max(...m.ataques.map((a) => (ataque(a.id).potencia ? calcDano(f, o, a.id, null).dano : 0))) * (m.ps / maxPs(m));
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}

function combate(p, rival, tipo, ia) {
  // en la hierba entrena al de menos nivel si está sano; si no, el primero que pueda
  // delante va el inicial (o el primero que esté sano); los demás suben con la experiencia repartida
  let sano = p.equipo.findIndex((m) => m.ps > maxPs(m) * 0.5);
  // en la fase 2, en la hierba, entrena al Petardet si lo tiene (para Félix)
  if (p.fase2 && tipo === 'salvaje') { const pt = p.equipo.findIndex((m) => m.id === 'petardet' && m.ps > maxPs(m) * 0.5); if (pt >= 0) sano = pt; }
  if (LISTO && tipo === 'salvaje') {
    const ap = p.equipo.findIndex((m) => APOYO.includes(m.id) && m.ps > maxPs(m) * 0.5);
    if (ap >= 0) sano = ap;
  }
  const lider = sano >= 0 ? sano : p.equipo.findIndex(vivo);
  if (lider == null || lider < 0) return 'derrota';
  const b = crearCombate({ equipo: p.equipo, rival, tipo, ia, primero: lider, expMult: FACIL ? R.facil.exp : 1, resto: p.tupper ? R.exp.restoTupper : 0 });
  inicio(b);
  p.combates++;
  let turnos = 0;
  while (!b.fin && turnos++ < 200) {
    if (b.debeCambiar) { sacar(b, mejorContra(p, b.f.el.m)); continue; }
    const yo = b.f.yo.m;
    let accion;
    // contra entrenadores, si otro del equipo le hace mucho más daño a este rival, cambia (una vez por rival)
    if (tipo === 'entrenador' && b.f.el.m !== p.ultimoVisto) {
      p.ultimoVisto = b.f.el.m;
      const mj = mejorContra(p, b.f.el.m);
      if (mj >= 0 && mj !== b.yo && danoMax(p.equipo[mj], b.f.el.m) > 1.5 * danoMax(yo, b.f.el.m)) accion = { tipo: 'cambio', i: mj };
    }
    if (accion) { turno(b, accion); continue; }
    // capturar
    const quiere = tipo === 'salvaje' && p.bag.taronja > 0 && p.equipo.length < 6
      && (b.f.el.m.id === 'granoteta' || (p.equipo.length < 3 && !p.vistos.has(b.f.el.m.id))
        || (p.fase2 && b.f.el.m.id === 'petardet' && !p.equipo.some((m) => m.id === 'petardet')) // la pista de Paterna: Félix no aguanta los petardos
        || (LISTO && APOYO.includes(b.f.el.m.id) && !p.equipo.some((m) => APOYO.includes(m.id))));
    if (quiere && (b.f.el.m.ps < maxPs(b.f.el.m) * 0.6 || probCaptura(b, 'taronja') > 0.5)) { accion = { tipo: 'bola', id: 'taronja' }; p.bag.taronja--; }
    else if (!p.sinCuras && yo.ps < maxPs(yo) * (p.enLiga ? 0.4 : 1 / 3) && curaMejor(p, yo)) { const id = curaMejor(p, yo); accion = { tipo: 'objeto', id, en: b.yo }; p.bag[id]--; }
    // la Orxata (fase 11) solo se usa fuera del combate; orxcombate=1 simula que también valiera dentro
    else if (!p.sinCuras && args.orxcombate === '1' && p.bag.orxata > 0 && sinPP(yo)) { accion = { tipo: 'objeto', id: 'orxata', en: b.yo }; p.bag.orxata--; }
    else if (quiere && b.f.el.m.ps < maxPs(b.f.el.m) * 0.6) { accion = { tipo: 'ataque', i: mejorAtaqueFlojo(b) }; }
    else accion = { tipo: 'ataque', i: mejorAtaque(b, !!p.enLiga) };
    const ev = turno(b, accion);
    for (const e of ev) if (e.t === 'aprende') aprender(e.m, e.a, e.m.ataques.length >= 4 ? peor(e.m) : null);
  }
  p.vistos.add(rival[0].id);
  if (b.fin === 'captura') { const m = b.f.el.m; m.ps = Math.max(1, m.ps); p.equipo.push(m); p.capturas.push(m.id); }
  for (const m of p.equipo) if (puedeEvolucionar(m)) { evolucionar(m); p.evos.push(m.id); }
  if (b.fin === 'victoria' && tipo === 'entrenador') p.plata += (p.premio || 0) * multPlata(b);
  return b.fin;
}
// ¿le quedan pocos PP de ataques con potencia? (como un jugador que mira los PP: menos de 3 en total)
function sinPP(m) { return m.ataques.filter((a) => ataque(a.id).potencia).reduce((t, a) => t + a.pp, 0) < 3; }
// la cura que usa en combate: la más pequeña que le devuelve al menos la mitad de lo que le falta (o la más grande)
function curaMejor(p, m) {
  const falta = maxPs(m) - m.ps;
  const hay = ['horchata', 'farto', 'bunyol', 'coca_llanda'].filter((o) => p.bag[o] > 0);
  return hay.find((o) => R.objetos[o].ps >= falta / 2) || hay[hay.length - 1] || null;
}
// para no matar al que quieres capturar: el ataque que menos daño hace (pero que hace algo)
function mejorAtaqueFlojo(b) {
  const f = b.f.yo, o = b.f.el;
  let best = 0, bv = Infinity;
  f.m.ataques.forEach((a, i) => {
    const at = ataque(a.id);
    if (a.pp <= 0 || !at.potencia) return;
    const v = calcDano(f, o, a.id, null).dano;
    if (v > 0 && v < bv) { bv = v; best = i; }
  });
  return best;
}
const peor = (m) => m.ataques.map((a, i) => ({ i, p: ataque(a.id).potencia })).sort((a, b) => a.p - b.p)[0].i;

function entrenador(p, id) {
  const E = ENT.entrenadores[id];
  let eq = (E.equipo_por_inicial?.[p.inicial] || E.equipo).slice();
  if (E.segun_inicial) { const S = E.segun_inicial, suyo = ENT.ventaja[p.inicial]; const v = typeof S === 'object' ? S[suyo] ?? S.otro : S; const fid = E.formas?.[suyo] || suyo; eq = [Array.isArray(v) ? [fid, ...v] : [fid, v], ...eq]; }
  // el que va delante es el de más PS
  const rival = eq.map((x, i) => bichoDeEntrenador(x, (FACIL ? R.facil.nivelesMenos : 0) + (i < eq.length - 1 ? E.menos_inicial?.[p.inicial] || 0 : 0)));
  p.premio = plataPremio(E, eq);
  const r = combate(p, rival, 'entrenador', E.ia);
  return r === 'victoria';
}

function hierba(p, n) {
  for (let i = 0; i < n; i++) {
    const zona = ENC.ruta1[i % 5 === 0 ? 'acequia' : 'hierba'];
    if (Math.random() >= zona.prob) continue;
    const [a, c] = zona.niveles;
    const m = crearBicho(pickW(zona.bichos), a + Math.floor(Math.random() * (c - a + 1)));
    const r = combate(p, [m], 'salvaje');
    p.salvajes++;
    // si el equipo va tocado, vuelve al centro a curar (y paga los pasos de vuelta por la hierba)
    if (r !== 'derrota' && p.equipo.filter((x) => x.ps > maxPs(x) / 3).length === 0) { p.vueltas++; centro(p); }
    if (r === 'derrota') { p.blancos++; centro(p); p.plata = Math.floor(p.plata * (1 - R.derrota.pierdes)); }
  }
}
// fase 2: n pasos por una zona de encuentros de un mapa (hierba de las rutas, explanada de la falla, suelo de la cueva)
function pasos(p, mapa, zonaId, n) {
  const zona = ENC[mapa][zonaId];
  for (let i = 0; i < n; i++) {
    if (Math.random() >= zona.prob) continue;
    const [a, c] = zona.niveles;
    const r = combate(p, [crearBicho(pickW(zona.bichos), a + Math.floor(Math.random() * (c - a + 1)))], 'salvaje');
    p.salvajes++;
    if (r !== 'derrota' && p.equipo.filter((x) => x.ps > maxPs(x) / 3).length === 0) { p.vueltas++; centro(p); }
    if (r === 'derrota') { p.blancos++; centro(p); p.plata = Math.floor(p.plata * (1 - R.derrota.pierdes)); }
  }
}
// antes de un combate importante con el centro al lado: si el equipo va tocado, a curar
const curarSiTocado = (p) => { if (p.equipo.reduce((t, m) => t + m.ps, 0) < 0.7 * p.equipo.reduce((t, m) => t + maxPs(m), 0)) centro(p); };
// si pierdes contra un entrenador, apareces en el centro y vuelves a por él (como mucho 3 intentos)
function entrenadorHasta(p, id, intentos = 3) {
  botiquin(p);
  for (let i = 0; i < intentos; i++) {
    const g = entrenador(p, id);
    if (i === 0) p.gana[id] = g; // lo que cuenta en la tabla: ganar a la primera
    if (g) return true;
    p.blancos++; centro(p);
  }
  return false;
}
// fuera de combate, entre entrenador y entrenador, da Horchatas a los que van por debajo del 40 %
function botiquin(p) {
  for (const m of p.equipo) {
    for (const o of ['bunyol', 'farto', 'horchata']) {
      while (vivo(m) && m.ps < maxPs(m) * 0.4 && p.bag[o] > 0) { m.ps = Math.min(maxPs(m), m.ps + R.objetos[o].ps); p.bag[o]--; }
    }
  }
}
function centro(p) { curarEquipo(p.equipo); }
function tienda(p) {
  const O = R.objetos;
  const k = FACIL ? R.facil.precio : 1;
  const pr = (o) => Math.max(1, Math.ceil(O[o].precio * k));
  // con 3 medallas ya venden Bunyols: el jugador normal lleva 3 (y sigue con 5 Horchatas para los combates)
  if ((p.medallas || 0) >= 3) while ((p.bag.bunyol || 0) < 3 && p.plata >= pr('bunyol') + 100) { p.bag.bunyol = (p.bag.bunyol || 0) + 1; p.plata -= pr('bunyol'); }
  while (p.bag.horchata < 5 && p.plata >= pr('horchata')) { p.bag.horchata++; p.plata -= pr('horchata'); }
  while (p.bag.taronja < 5 && p.plata >= pr('taronja')) { p.bag.taronja++; p.plata -= pr('taronja'); }
}

// fotos=fichero (con fase=9): la partida de un jugador normal en 4 puntos (al salir de Félix, al salir de Ra, de
// vuelta de Baleares y de campeón), para las partidas de ?tramo=N (scripts/tramos_aventura.mjs).
// Por inicial se guarda la partida "típica": la de nivel medio del equipo más cerca de la mediana.
const FOTOS = args.fotos || null;
function foto(p, k) {
  if (!FOTOS) return;
  (p.fotos ||= {})[k] = structuredClone({ equipo: p.equipo, bag: p.bag, plata: p.plata, vistos: [...p.vistos], capturas: p.capturas, tupper: !!p.tupper });
}
function partida(inicial) {
  const p = {
    inicial, equipo: [crearBicho(inicial, R.inicio.nivelInicial)], bag: { taronja: 0, horchata: 0 }, plata: R.inicio.plata,
    vistos: new Set(), capturas: [], evos: [], combates: 0, salvajes: 0, blancos: 0, vueltas: 0, gana: {},
  };
  // con el inicial, en el casal te dan unas Horchatas para Fredy (reglas > inicio > conInicial)
  Object.entries(R.inicio.conInicial || {}).forEach(([k, n]) => { p.bag[k] = (p.bag[k] || 0) + n; });
  if (args.h1) p.bag.horchata = Number(args.h1);
  p.nivelesFredy1 = p.equipo[0].nivel;
  p.gana.fredy1 = entrenador(p, 'fredy1');
  centro(p);
  Object.entries(R.inicio.regalo).forEach(([k, n]) => { p.bag[k] = (p.bag[k] || 0) + n; });
  tienda(p);
  hierba(p, hierbaIda);
  p.gana.xiquet = entrenador(p, 'xiquet');
  p.gana.iaia = entrenador(p, 'iaia');
  if (p.gana.iaia && TUPPER) p.tupper = true; // la iaia te da el Tupper
  centro(p);
  hierba(p, hierbaIda);
  for (let i = 0; i < EXTRA; i++) {
    const zona = ENC.ruta1.hierba, [a, c] = zona.niveles;
    combate(p, [crearBicho(pickW(zona.bichos), a + Math.floor(Math.random() * (c - a + 1)))], 'salvaje'); p.salvajes++;
    if (!p.equipo.some(vivo)) centro(p);
  }
  centro(p);
  tienda(p);
  p.gana.faller = entrenador(p, 'faller');
  p.gana.fallera = entrenador(p, 'fallera');
  p.gana.ninot_sin_cabeza = entrenador(p, 'ninot_sin_cabeza');
  // el centro está al lado del gimnasio: antes de Marz, si el equipo va tocado, vuelve a curar
  if (p.equipo.reduce((t, m) => t + m.ps, 0) < 0.7 * p.equipo.reduce((t, m) => t + maxPs(m), 0)) centro(p);
  p.nivelesMarz = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.combatesMarz = p.combates;
  p.gana.marz = p.equipo.some(vivo) && entrenador(p, 'marz');
  // con la medalla, Fredy te espera al final de la ruta
  centro(p);
  hierba(p, hierbaIda);
  p.nivelesFredy = p.equipo[0].nivel;
  p.gana.fredy2 = entrenador(p, 'fredy2');
  if (FASE >= 2) fase2(p);
  if (FASE >= 3) fase3(p);
  if (FASE >= 4) fase4(p);
  if (FASE >= 5) fase5(p);
  if (FASE >= 6) fase6(p);
  if (FASE >= 7) fase7(p);
  if (FASE >= 8) fase8(p);
  if (FASE >= 9) fase9(p);
  if (FASE >= 9) grupoEntero(p);
  return p;
}

// Fase 2 (docs/aventura-rutas.md, Rutas 2 y 3; docs/aventura-gimnasios.md §2). El jugador normal no busca la hierba
// (las rutas se pueden cruzar sin pisarla) pero tampoco la esquiva del todo: H2/H3 pasos por la hierba de cada ruta.
// Entra en la cueva (por los objetos y el estudiante dormido): CUEVA pasos por su suelo.
function fase2(p) {
  p.fase2 = true;
  centro(p); tienda(p); // Benicalap
  pasos(p, 'ruta2', 'hierba', H2);
  entrenadorHasta(p, 'labrador_r2');
  pasos(p, 'ruta2', 'falla', Math.round(H2 / 2));
  entrenadorHasta(p, 'fallero_r2');
  entrenadorHasta(p, 'fallera_r2');
  entrenadorHasta(p, 'musico_r2');
  pasos(p, 'ruta2', 'hierba', H2);
  entrenadorHasta(p, 'xiquet_r2');
  centro(p); tienda(p); // Burjassot
  entrenadorHasta(p, 'recluta_burjassot');
  entrenadorHasta(p, 'estudiante1');
  entrenadorHasta(p, 'estudiante2');
  curarSiTocado(p);
  p.nivelesFredy3 = p.equipo[0].nivel;
  entrenadorHasta(p, 'fredy3');
  pasos(p, 'ruta3', 'hierba', H3);
  entrenadorHasta(p, 'runner_r3');
  if (CUEVA) { pasos(p, 'cueva1', 'cueva', CUEVA); entrenadorHasta(p, 'dormido_cueva'); pasos(p, 'cueva2', 'cueva', Math.round(CUEVA / 2)); }
  centro(p); tienda(p); // Paterna
  entrenadorHasta(p, 'camarero');
  centro(p);
  entrenadorHasta(p, 'dormido_gym');
  entrenadorHasta(p, 'pijama_gym');
  curarSiTocado(p);
  p.nivelesFelix = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.gana.felix = p.equipo.some(vivo) && entrenador(p, 'felix');
  if (!p.gana.felix) entrenadorHasta(p, 'felix');
  p.medallas = 2;
  foto(p, 'felix');
}

// Fase 3 (docs/aventura-rutas.md, Rutas 4 y 5; aventura-gimnasios.md §3 y §4): Ruta 4 → Riba-roja (Juan) → Ruta 5 →
// Mislata (benjamines, Ra y Fredy 4). En el invernadero, cada pregunta se falla con probabilidad FALLOS (combate con el vecino).
function lider(p, id, clave) {
  curarSiTocado(p);
  p[clave] = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.gana[id] = p.equipo.some(vivo) && entrenador(p, id);
  if (!p.gana[id]) entrenadorHasta(p, id); // si pierde, cura y vuelve (no cuenta para la tabla)
  p.medallas = (p.medallas || 0) + 1;
  Object.entries(ENT.entrenadores[id].premio?.objetos || {}).forEach(([k, n]) => { p.bag[k] = (p.bag[k] || 0) + n; }); // Bunyols, Coca de llanda...
}
function fase3(p) {
  centro(p); tienda(p); // Paterna
  pasos(p, 'ruta4', 'hierba', H4);
  for (const id of ['runner_r4a', 'runner_r4b', 'labrador_r4']) entrenadorHasta(p, id);
  if (CURA_R4) centro(p); // la fuente de la labradora a mitad de la Ruta 4 (QA del tramo 2); curaR4=0: sin ella
  pasos(p, 'ruta4', 'pinar', Math.round(H4 / 2));
  for (const id of ['pescador_r4', 'labradora_r4']) entrenadorHasta(p, id);
  centro(p); tienda(p); // Riba-roja
  for (const id of ['labrador_juan', 'labradora_juan', 'futbolin_juan']) {
    entrenadorHasta(p, id);
    while (Math.random() < FALLOS) entrenadorHasta(p, 'vecino_juan');
  }
  lider(p, 'juan', 'nivelesJuan');
  centro(p); tienda(p);
  pasos(p, 'ruta5', 'hierba', H5);
  for (const id of ['abuela_r5', 'labrador_r5']) entrenadorHasta(p, id);
  pasos(p, 'ruta5', 'descampado', Math.round(H5 / 2));
  for (const id of ['estudiante_r5', 'futbolista_r5a', 'futbolista_r5b']) entrenadorHasta(p, id);
  pasos(p, 'ruta5', 'campo', 3);
  centro(p); tienda(p); // Mislata
  for (const id of ['benjamin_delantero', 'benjamin_defensa', 'benjamin_portero']) entrenadorHasta(p, id);
  lider(p, 'ra', 'nivelesRa');
  foto(p, 'ra');
  centro(p);
  p.nivelesFredy4 = p.equipo[0].nivel;
  p.gana.fredy4 = entrenador(p, 'fredy4');
  if (!p.gana.fredy4) entrenadorHasta(p, 'fredy4');
}

const pct = (x) => `${Math.round(x * 100)}%`;
console.log(`Aventura fase ${FASE} · jugador ${LISTO ? 'listo' : 'normal'}${FACIL ? ' · MODO FÁCIL' : ''}${TUPPER ? ' · con Tupper' : ' · sin Tupper'} · ${N} partidas por inicial · hierba pisada por cruce de la ruta: ${hierbaIda} casillas · farmeo extra: ${EXTRA} combates\n`);
const fotosTodas = {};
for (const ini of R.inicio.iniciales.filter((i) => !args.ini || args.ini.split(',').includes(i))) {
  const ps = Array.from({ length: N }, () => partida(ini));
  const avg = (f) => (ps.reduce((s, p) => s + f(p), 0) / N);
  const gana = (k) => pct(avg((p) => (p.gana[k] ? 1 : 0)));
  const lvl = ps.map((p) => p.nivelesMarz[0]).sort((a, b) => a - b);
  console.log(`${especie(ini).nombre.padEnd(10)} contra Marz: ${gana('marz').padStart(4)} | nivel del inicial al llegar: media ${avg((p) => p.nivelesMarz[0]).toFixed(1)} (p10 ${lvl[Math.floor(N * 0.1)]}, p90 ${lvl[Math.floor(N * 0.9)]}) | equipo ${avg((p) => p.nivelesMarz.length).toFixed(1)} bichos, nivel medio ${avg((p) => p.nivelesMarz.reduce((s, n) => s + n, 0) / p.nivelesMarz.length).toFixed(1)}`);
  if (args.tabla === 'principio') {
    const nv = (k) => avg((p) => (Array.isArray(p[k]) ? p[k][0] : p[k]) || 0).toFixed(1);
    console.log(`           PRINCIPIO · Fredy 1 ${gana('fredy1')} (Nv ${nv('nivelesFredy1')}) | Marz ${gana('marz')} (Nv ${nv('nivelesMarz')}) | Fredy 2 ${gana('fredy2')} (Nv ${nv('nivelesFredy')}) | Félix ${FASE >= 2 ? gana('felix') : '-'} (Nv ${FASE >= 2 ? nv('nivelesFelix') : '-'}) | combates hasta Marz ${avg((p) => p.combatesMarz || 0).toFixed(1)}`);
  }
  if (FASE >= 2) {
    const lf = ps.map((p) => p.nivelesFelix[0]).sort((a, b) => a - b);
    console.log(`           FASE 2 · contra Félix: ${gana('felix').padStart(4)} | nivel del inicial al llegar: media ${avg((p) => p.nivelesFelix[0]).toFixed(1)} (p10 ${lf[Math.floor(N * 0.1)]}, p90 ${lf[Math.floor(N * 0.9)]}) | equipo ${avg((p) => p.nivelesFelix.length).toFixed(1)}, nivel medio ${avg((p) => p.nivelesFelix.reduce((s, n) => s + n, 0) / p.nivelesFelix.length).toFixed(1)}`);
    console.log(`           Fredy 3 ${gana('fredy3')} (nivel ${avg((p) => p.nivelesFredy3).toFixed(1)}) | recluta ${gana('recluta_burjassot')}, ruta 2 ${['labrador_r2', 'fallero_r2', 'fallera_r2', 'musico_r2', 'xiquet_r2'].map(gana).join('/')}, estudiantes ${gana('estudiante1')}/${gana('estudiante2')}, runner ${gana('runner_r3')}, cueva ${gana('dormido_cueva')}, camarero ${gana('camarero')}, gimnasio ${gana('dormido_gym')}/${gana('pijama_gym')}`);
  }
  const niv = (k) => { const l = ps.map((p) => p[k][0]).sort((a, b) => a - b); return `media ${avg((p) => p[k][0]).toFixed(1)} (p10 ${l[Math.floor(N * 0.1)]}, p90 ${l[Math.floor(N * 0.9)]}), equipo ${avg((p) => p[k].length).toFixed(1)}, nivel medio ${avg((p) => p[k].reduce((s, n) => s + n, 0) / p[k].length).toFixed(1)}`; };
  if (FASE >= 3) {
    console.log(`           FASE 3 · contra Juan: ${gana('juan').padStart(4)} | inicial al llegar: ${niv('nivelesJuan')}`);
    console.log(`                    contra Ra: ${gana('ra').padStart(4)} | inicial al llegar: ${niv('nivelesRa')}`);
    console.log(`           Fredy 4 ${gana('fredy4')} (nivel ${avg((p) => p.nivelesFredy4).toFixed(1)}) | ruta 4 ${['runner_r4a', 'runner_r4b', 'labrador_r4', 'pescador_r4', 'labradora_r4'].map(gana).join('/')}, gimnasio Juan ${['labrador_juan', 'labradora_juan', 'futbolin_juan'].map(gana).join('/')}, ruta 5 ${['abuela_r5', 'labrador_r5', 'estudiante_r5', 'futbolista_r5a', 'futbolista_r5b'].map(gana).join('/')}, benjamines ${['benjamin_delantero', 'benjamin_defensa', 'benjamin_portero'].map(gana).join('/')}`);
  }
  if (FASE >= 4) fase4Linea(ps, gana, niv);
  if (FASE >= 5) fase5Linea(ps, gana, niv, avg);
  if (FASE >= 6) fase6Linea(ps, gana, niv);
  if (FASE >= 7) fase7Linea(ps, gana, niv);
  if (FASE >= 8) fase8Linea(ps, gana, niv);
  if (FASE >= 9) fase9Linea(ps, gana, niv, avg);
  if (FASE >= 5) faseViajesLinea(ps, gana, niv);
  if (FASE >= 9) grupoLinea(ps, gana);
  if (FOTOS) {
    const elegida = {};
    for (const k of ['felix', 'ra', 'baleares', 'campeon']) {
      const con = ps.filter((p) => p.fotos?.[k]);
      if (!con.length) continue;
      const media = (f) => f.equipo.reduce((t, m) => t + m.nivel, 0) / f.equipo.length;
      const l = con.map((p) => media(p.fotos[k])).sort((a, b) => a - b), med = l[Math.floor(l.length / 2)];
      elegida[k] = con.map((p) => p.fotos[k]).sort((a, b) => Math.abs(media(a) - med) - Math.abs(media(b) - med))[0];
      console.log(`           foto ${k}: ${elegida[k].equipo.map((m) => `${m.id} ${m.nivel}`).join(', ')} | plata ${elegida[k].plata}`);
    }
    fotosTodas[ini] = elegida;
  }
  console.log(`           combates salvajes ${avg((p) => p.salvajes).toFixed(1)}, total ${avg((p) => p.combates).toFixed(1)} | Fredy 1 ${gana('fredy1')}, xiquet ${gana('xiquet')}, iaia ${gana('iaia')}, Fredy 2 ${gana('fredy2')}, faller ${gana('faller')}, fallera ${gana('fallera')} | debilitados ${avg((p) => p.blancos).toFixed(2)}, vueltas a curar ${avg((p) => p.vueltas).toFixed(2)} | Granoteta ${pct(avg((p) => (p.capturas.includes('granoteta') ? 1 : 0)))}`);
}

if (FOTOS) { const { writeFileSync } = await import('node:fs'); writeFileSync(FOTOS, JSON.stringify(fotosTodas)); }

// npm run sim:aventura -- tabla: Marz contra equipos fijos de 3 a cada nivel (curado antes, con 3 Horchatas)
if (process.argv.includes('tabla')) {
  console.log('\nMarz contra equipos de 3 (inicial a nivel n; los otros dos a n-1), curados y con 3 Horchatas:');
  const equipos = { 'con Panerola y Colomet': ['panerola', 'colomet'], 'con Gatet y Rateta': ['gatet', 'rateta'], 'con Granoteta y Colomet': ['granoteta', 'colomet'] };
  for (const [nom, otros] of Object.entries(equipos)) {
    for (const ini of R.inicio.iniciales) {
      const fila = [];
      for (let n = 9; n <= 12; n++) {
        let w = 0;
        for (let k = 0; k < 400; k++) {
          const p = { inicial: ini, equipo: [crearBicho(ini, n), ...otros.map((o) => crearBicho(o, n - 1))], bag: { horchata: 3, taronja: 0 }, plata: 0, vistos: new Set(), capturas: [], evos: [], combates: 0 };
          if (entrenador(p, 'marz')) w++;
        }
        fila.push(`nv ${n}: ${pct(w / 400).padStart(4)}`);
      }
      console.log(`  ${especie(ini).nombre.padEnd(10)} ${nom.padEnd(24)} ${fila.join('  ')}`);
    }
  }
}

// Fase 4 (docs/aventura-rutas.md, Ruta 6; aventura-gimnasios.md §5): Ruta 6 → la nave del Team Visto (4 reclutas
// seguidos, sin curar) → Torrent (escondite) → torre: padre, madre y Joseja.
function fase4(p) {
  centro(p); tienda(p); // Mislata
  pasos(p, 'ruta6', 'hierba', H6);
  for (const id of ['padre_r6', 'labrador_r6']) entrenadorHasta(p, id);
  p.bag.coca_llanda = (p.bag.coca_llanda || 0) + 1; // la del suelo de la Ruta 6
  pasos(p, 'ruta6', 'descampado', Math.round(H6 / 2));
  curarSiTocado(p);
  p.nivelesNave = p.equipo[0].nivel;
  for (const id of ['recluta_n1', 'recluta_n2', 'recluta_n3', 'recluta_n4']) entrenadorHasta(p, id);
  centro(p); tienda(p); // Torrent
  for (const id of ['padre_torre', 'madre_torre']) entrenadorHasta(p, id);
  lider(p, 'joseja', 'nivelesJoseja');
  if (FASE >= 5) viajeBreslavia(p);
}
function fase4Linea(ps, gana, niv) {
  console.log(`           FASE 4 · contra Joseja: ${gana('joseja').padStart(4)} | inicial al llegar: ${niv('nivelesJoseja')}`);
  console.log(`           ruta 6 ${['padre_r6', 'labrador_r6'].map(gana).join('/')}, nave ${['recluta_n1', 'recluta_n2', 'recluta_n3', 'recluta_n4'].map(gana).join('/')}, torre ${['padre_torre', 'madre_torre'].map(gana).join('/')}`);
}

// Fase 5 (acto 3; docs/aventura-fase5.md): Ruta 7 (arrozales; el pescador del pantalán es opcional) → la Albufera:
// Javi sin pasar por un centro → El Saler (el jugador cura si va tocado y Fredy 5 le sale después del centro) →
// gimnasio de Gregor (3 entrenadores y, pescando, de vez en cuando un bicho de agua) → Gregor.
function fase5(p) {
  centro(p); tienda(p); // Torrent
  pasos(p, 'ruta7', 'arrozal', H7);
  for (const id of ['labrador_r7', 'pescador_r7b', 'pescadora_r7']) entrenadorHasta(p, id);
  pasos(p, 'ruta7', 'arrozal', Math.round(H7 / 2));
  for (const id of ['recluta_r7a', 'recluta_r7b']) entrenadorHasta(p, id);
  botiquin(p);
  p.nivelesJavi = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.gana.javi_albufera = p.equipo.some(vivo) && entrenador(p, 'javi_albufera');
  if (!p.gana.javi_albufera) { p.blancos++; centro(p); entrenadorHasta(p, 'javi_albufera'); }
  curarSiTocado(p); tienda(p); // El Saler
  p.nivelesFredy5 = p.equipo[0].nivel;
  p.gana.fredy5 = entrenador(p, 'fredy5');
  if (!p.gana.fredy5) { p.blancos++; centro(p); entrenadorHasta(p, 'fredy5'); }
  centro(p);
  for (const id of ['pescador_gregor', 'pescador_bota', 'pescadora_gregor']) entrenadorHasta(p, id);
  pasos(p, 'gimnasio_gregor', 'pesca', 1);
  lider(p, 'gregor', 'nivelesGregor');
  if (FASE >= 6) viajeBaleares(p);
}
function fase5Linea(ps, gana, niv) {
  console.log(`           FASE 5 · contra Javi (Albufera): ${gana('javi_albufera').padStart(4)} | inicial al llegar: ${niv('nivelesJavi')}`);
  console.log(`                    contra Gregor: ${gana('gregor').padStart(4)} | inicial al llegar: ${niv('nivelesGregor')}`);
  console.log(`           Fredy 5 ${gana('fredy5')} (nivel ${(ps.reduce((s, p) => s + p.nivelesFredy5, 0) / ps.length).toFixed(1)}) | ruta 7 ${['labrador_r7', 'pescador_r7b', 'pescadora_r7', 'recluta_r7a', 'recluta_r7b'].map(gana).join('/')}, gimnasio Gregor ${['pescador_gregor', 'pescador_bota', 'pescadora_gregor'].map(gana).join('/')}`);
}

// Fase 11 (docs/aventura-fase11.md): los viajes y el grupo entero. Se juegan en una copia de la partida (son
// opcionales: así no cambian las cifras de lo que viene después). Regla de siempre: se llega curado (el centro de
// allí), con lo que lleva en la mochila, y cuenta ganar a la primera.
// Breslavia (con 5 medallas): pasos por el parque y la guía (sus 12 enanitos no tienen combates).
function viajeBreslavia(p0) {
  const p = structuredClone(p0);
  centro(p); tienda(p);
  pasos(p, 'breslavia', 'hierba', HV11);
  centro(p);
  p0.nivelesGuia = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p0.gana.guia_breslavia = entrenador(p, 'guia_breslavia');
}
// Baleares (con 6 medallas): pasos por Mallorca, la tarde en el Pingüino (Ra y Cis seguidos, sin curar) y L'Oblit
// (en Ibiza no hay centro: llega como haya salido del Pingüino, con la mochila).
function viajeBaleares(p0) {
  const p = structuredClone(p0);
  centro(p); tienda(p);
  pasos(p, 'palma', 'hierba', HV11);
  centro(p);
  p0.nivelesNoche = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p0.gana.ra_pinguino = entrenador(p, 'ra_pinguino');
  p0.gana.cis_pinguino = p0.gana.ra_pinguino && (botiquin(p), entrenador(p, 'cis_pinguino'));
  p0.gana.pinguino = p0.gana.cis_pinguino;
  if (!p0.gana.pinguino) { centro(p); entrenadorHasta(p, 'ra_pinguino'); entrenadorHasta(p, 'cis_pinguino'); }
  botiquin(p);
  p0.gana.dj_oblit = entrenador(p, 'dj_oblit');
  // y el DJ llegando curado (si volviera a Palma a curarse antes)
  centro(p); p0.gana.dj_curado = entrenador(p, 'dj_oblit');
  centro(p); foto(p, 'baleares'); if (FOTOS) p0.fotos = { ...p0.fotos, baleares: p.fotos.baleares };
}
// El grupo entero (post-juego): el equipo de campeón subido a nivel 60-65 (los mismos bichos), con una mochila
// de jugador que se prepara (Bunyols, Cocas, Cremaets, Paellas y las Orxatas que le queden) y los 10 seguidos,
// sin curar: entre combate y combate solo objetos (como en la Liga).
function grupoEntero(p0) {
  const p = structuredClone(p0);
  p.equipo = p.equipo.map((m) => { const n = crearBicho(m.id, GRUPO_NV[0] + Math.floor(Math.random() * (GRUPO_NV[1] - GRUPO_NV[0] + 1))); return n; });
  p.bag = { ...p.bag, bunyol: 20, coca_llanda: 10, cremaet: 8, paella: 2, orxata: Math.max(2, p.bag.orxata || 0) };
  p.sinCuras = false; p.enLiga = true;
  let ok = true;
  for (const k of R.grupoEntero.orden) {
    botiquinLiga(p);
    if (!p.equipo.some(vivo) || !entrenador(p, `grupo_${k}`)) { ok = false; break; }
    p0.gana[`grupo_${k}`] = true;
  }
  p0.gana.grupo = ok;
  p0.nivelesGrupo = p.equipo.map((m) => m.nivel);
}
function faseViajesLinea(ps, gana, niv) {
  console.log(`           VIAJES · Breslavia, la guía: ${gana('guia_breslavia').padStart(4)} | inicial al llegar: ${niv('nivelesGuia')}`);
  if (FASE >= 6) console.log(`                    Baleares: Pingüino (Ra ${gana('ra_pinguino')} y Cis seguidos) ${gana('pinguino')} | DJ de L'Oblit ${gana('dj_oblit')} (curado ${gana('dj_curado')}) | inicial al llegar: ${niv('nivelesNoche')}`);
}
function grupoLinea(ps, gana) {
  console.log(`           EL GRUPO ENTERO (nv ${GRUPO_NV.join('-')}): ${gana('grupo').padStart(4)} | llega a cada uno: ${R.grupoEntero.orden.map((k) => gana(`grupo_${k}`)).join('/')}`);
}

// Fase 6 (docs/aventura-fase6.md): Ruta 8 (el cauce) → Benimaclet → club de Villa (3 entrenadores) → Villa.
// El jugador normal pasa un poco por Alboraya (H9 pasos) y se lleva los fartons de la horchatera.
function fase6(p) {
  centro(p); tienda(p); // El Saler
  pasos(p, 'ruta8', 'hierba', H8);
  for (const id of ['runner_r8a', 'musico_r8a', 'runner_r8b', 'musico_r8b']) entrenadorHasta(p, id);
  pasos(p, 'ruta8', 'hierba', Math.round(H8 / 2));
  for (const id of ['estudiante_r8', 'turista_r8']) entrenadorHasta(p, id);
  pasos(p, 'alboraya', 'hierba', H9);
  p.bag.farto = (p.bag.farto || 0) + 3;
  p.bag.cremaet = (p.bag.cremaet || 0) + 2;
  centro(p); tienda(p); // Benimaclet
  for (const id of ['musico_villa', 'dj_villa', 'rapero_villa']) entrenadorHasta(p, id);
  lider(p, 'villa', 'nivelesVilla');
}
function fase6Linea(ps, gana, niv) {
  console.log(`           FASE 6 · contra Villa: ${gana('villa').padStart(4)} | inicial al llegar: ${niv('nivelesVilla')}`);
  console.log(`           ruta 8 ${['runner_r8a', 'musico_r8a', 'runner_r8b', 'musico_r8b', 'estudiante_r8', 'turista_r8'].map(gana).join('/')}, club ${['musico_villa', 'dj_villa', 'rapero_villa'].map(gana).join('/')}`);
}

// Fase 7 (docs/aventura-fase7.md): de Benimaclet a Meliana (desvío, H9 pasos) y vuelta por la Ruta 8 a Marxalenes
// en Fallas → gimnasio de Alvarito (2 entrenadores al llegar) → Alvarito.
function fase7(p) {
  centro(p); tienda(p); // Benimaclet
  pasos(p, 'meliana', 'hierba', H9);
  pasos(p, 'ruta8', 'hierba', Math.round(H8 / 2));
  centro(p); tienda(p); // Marxalenes
  for (const id of ['fallero_marx', 'fallera_marx']) entrenadorHasta(p, id); // la calle de la explanada (en Fallas)
  for (const id of ['fallero_alvarito', 'fallera_alvarito']) entrenadorHasta(p, id);
  lider(p, 'alvarito', 'nivelesAlvarito');
}
function fase7Linea(ps, gana, niv) {
  console.log(`           FASE 7 · contra Alvarito: ${gana('alvarito').padStart(4)} | inicial al llegar: ${niv('nivelesAlvarito')}`);
  console.log(`           calle ${['fallero_marx', 'fallera_marx'].map(gana).join('/')}, gimnasio Alvarito ${['fallero_alvarito', 'fallera_alvarito'].map(gana).join('/')}`);
}

// Fase 8 (docs/aventura-fase8.md): de Marxalenes por la Ruta 8 a la plaza de la Catedral y el Micalet (4 reclutas en
// la escalera, sin centro) → Javi arriba. Si pierde, cura en Marxalenes y vuelve a subir.
function fase8(p) {
  centro(p); tienda(p); // Marxalenes
  pasos(p, 'ruta8', 'hierba', Math.round(H8 / 2));
  for (const id of ['recluta_m1a', 'recluta_m1b', 'recluta_m2a', 'recluta_m2b']) entrenadorHasta(p, id);
  botiquin(p);
  p.nivelesJaviM = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.gana.javi_micalet = p.equipo.some(vivo) && entrenador(p, 'javi_micalet');
  if (!p.gana.javi_micalet) { p.blancos++; centro(p); entrenadorHasta(p, 'javi_micalet'); }
}
function fase8Linea(ps, gana, niv) {
  console.log(`           FASE 8 · contra Javi (Micalet): ${gana('javi_micalet').padStart(4)} | inicial al llegar: ${niv('nivelesJaviM')}`);
  console.log(`           escalera ${['recluta_m1a', 'recluta_m1b', 'recluta_m2a', 'recluta_m2b'].map(gana).join('/')}`);
}

// Fase 9 (docs/aventura-fase9.md): la Ruta Victòria (túneles HV pasos, 5 entrenadores, objetos del suelo) → Fredy 6 en
// la puerta (si el equipo va tocado, vuelve a curar en metro) → la Liga: Cis, compras y las 6 salas seguidas, solo con
// objetos. Si pierde, vuelve a empezar desde Erika (como mucho 3 intentos). 'liga' = las 6 de un tirón a la primera.
function tiendaLiga(p) {
  const O = R.objetos, k = FACIL ? R.facil.precio : 1, pr = (o) => Math.max(1, Math.ceil(O[o].precio * k));
  p.plataLiga ??= p.plata;
  if (!OBJ) return;
  // un jugador normal, con la plata que lleva, se carga la mochila en la tienda de la recepcionista
  // (como mucho 20 Bunyols, 10 Cremaets y 10 Cocas, y se guarda 1000 de plata)
  const compra = (o, n) => { while ((p.bag[o] || 0) < n && p.plata >= pr(o) + 1000) { p.bag[o] = (p.bag[o] || 0) + 1; p.plata -= pr(o); } };
  compra('cremaet', 4); compra('bunyol', 10); compra('coca_llanda', 4);
  // fase 11: la primera vez, 2 Orxatas de regalo; y se compra alguna más (cara) si sobra plata
  if (ORXATA && !p.orxataLiga) { p.orxataLiga = true; p.bag.orxata = (p.bag.orxata || 0) + 2; }
  if (ORXATA) compra('orxata', 2 + Number(args.orxcompra ?? 2)); // las 2 de regalo y 2 compradas (600 cada una)
  compra('cremaet', 10); compra('bunyol', 20); compra('coca_llanda', 10);
}
// entre sala y sala de la Liga: reanima a los debilitados (Paella, Cremaet) y cura a los que van por debajo del 85 %
function botiquinLiga(p) {
  if (!OBJ) return;
  for (const m of p.equipo) {
    if (!vivo(m)) for (const o of ['cremaet', 'paella']) if (p.bag[o] > 0 && !vivo(m)) { m.ps = Math.max(1, Math.floor(maxPs(m) * R.objetos[o].ps)); p.bag[o]--; }
    // entre sala y sala: Orxata al que lleva los PP por los suelos (menos de la mitad de los de daño)
    if (ORXATA && args.orxentre !== '0' && vivo(m) && p.bag.orxata > 0 && ppDano(m) < 0.4) { recargarPP(m); p.bag.orxata--; }
    for (const o of ['farto', 'kebab', 'bunyol', 'coca_llanda']) {
      while (vivo(m) && m.ps < maxPs(m) * 0.85 && p.bag[o] > 0) { m.ps = Math.min(maxPs(m), m.ps + R.objetos[o].ps); p.bag[o]--; }
    }
  }
}
function ppDano(m) {
  const at = m.ataques.filter((a) => ataque(a.id).potencia);
  return at.reduce((t, a) => t + a.pp, 0) / Math.max(1, at.reduce((t, a) => t + ataque(a.id).pp, 0));
}
function fase9(p) {
  centro(p); tienda(p); // Marxalenes (después del Micalet)
  pasos(p, 'ruta_victoria', 'tunel', HV);
  for (const id of ['fallera_mayor_rv', 'pescador_veterano_rv', 'runner_medalla_rv']) entrenadorHasta(p, id);
  pasos(p, 'ruta_victoria', 'tunel', HV);
  for (const id of ['musico_banda_rv', 'recluta_reformado_rv']) entrenadorHasta(p, id);
  p.bag.paella = (p.bag.paella || 0) + 1; p.bag.coca_llanda = (p.bag.coca_llanda || 0) + 2;
  curarSiTocado(p);
  p.nivelesFredy6 = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
  p.gana.fredy6 = p.equipo.some(vivo) && entrenador(p, 'fredy6');
  if (!p.gana.fredy6) { p.blancos++; centro(p); entrenadorHasta(p, 'fredy6'); }
  for (let intento = 0; intento < 3; intento++) {
    centro(p); tienda(p); tiendaLiga(p);
    if (intento === 0) p.nivelesLiga = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
    let ok = true;
    p.sinCuras = !OBJ; p.enLiga = true;
    for (const id of LIGA) {
      botiquinLiga(p);
      if (!p.nivelesAlex && id === 'campeon_alex') p.nivelesAlex = [p.equipo[0].nivel, ...p.equipo.slice(1).map((m) => m.nivel)];
      const g = p.equipo.some(vivo) && entrenador(p, id);
      if (!(id in p.gana)) p.gana[id] = g; // la primera vez que llega a cada una
      if (!g) { ok = false; p.blancos++; break; }
    }
    p.sinCuras = false; p.enLiga = false;
    if (intento === 0) p.gana.liga = ok;
    if (ok) { p.campeon = intento + 1; break; }
  }
  if (p.campeon) { centro(p); foto(p, 'campeon'); }
}
function fase9Linea(ps, gana, niv, avg) {
  console.log(`           FASE 9 · contra Fredy 6: ${gana('fredy6').padStart(4)} | inicial al llegar: ${niv('nivelesFredy6')}`);
  console.log(`           ruta Victòria ${['fallera_mayor_rv', 'pescador_veterano_rv', 'runner_medalla_rv', 'musico_banda_rv', 'recluta_reformado_rv'].map(gana).join('/')} | Liga al entrar: ${niv('nivelesLiga')}`);
  console.log(`           Alto Mando (la primera vez que llega a cada una) ${LIGA.slice(0, 5).map(gana).join('/')} | Alex ${gana('campeon_alex')} (llegan ${pct(avg((p) => (p.nivelesAlex ? 1 : 0)))}; inicial al llegar media ${(ps.filter((p) => p.nivelesAlex).reduce((t, p) => t + p.nivelesAlex[0], 0) / Math.max(1, ps.filter((p) => p.nivelesAlex).length)).toFixed(1)})`);
  console.log(`           LIGA DE UN TIRÓN: ${gana('liga')} | campeón en ≤3 intentos: ${pct(avg((p) => (p.campeon ? 1 : 0)))} | plata al llegar ${avg((p) => p.plataLiga || 0).toFixed(0)}`);
}
