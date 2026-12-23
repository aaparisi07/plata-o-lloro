// Gran Premi de Marxalenes (docs/karts.md): toda la lógica de la carrera, sin Phaser, para que la usen igual la
// escena (scenes/CarreraScene.js) y el simulador (scripts/sim_carrera.mjs). Los números, en data/carrera.json.
// Las distancias van en unidades del juego (px de circuito.png × pista.escala). Ángulo 0 = hacia la derecha.

export const HIERBA = 0, ASFALTO = 1, PIANO = 2, GRAVA = 3, NEUMATICOS = 4, PROHIBIDO = 5, BOXES = 6, ACERA = 7;
const NOMBRE = ['hierba', 'asfalto', 'piano', 'grava', null, null, 'boxes', 'acera'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const entre = (rng, [a, b]) => a + (b - a) * rng();
const pick = (rng, a) => a[Math.floor(rng() * a.length)];

// ---------- el circuito ----------

// sup: un código por píxel (superficies.png / 30), w × h
export function createTrack(d, sup, w, h) {
  const E = d.pista.escala;
  const W = (p) => ({ x: p[0] * E, y: p[1] * E });
  const mapa = Uint8Array.from(sup);
  const T = { d, E, w, h, mapa, cen: d.pista.centro.map(W), ideal: d.pista.ideal.map(W) };
  const n = T.n = T.cen.length;
  T.at = (x, y) => { const px = Math.floor(x / E), py = Math.floor(y / E); return px < 0 || py < 0 || px >= w || py >= h ? PROHIBIDO : mapa[py * w + px]; };
  T.solido = (x, y) => { const s = T.at(x, y); return s === NEUMATICOS || s === PROHIBIDO; };
  T.cum = [0];
  T.dir = T.cen.map((p, i) => { const a = T.cen[(i + n - 1) % n], b = T.cen[(i + 1) % n]; return Math.atan2(b.y - a.y, b.x - a.x); });
  T.nor = T.dir.map((a) => ({ x: -Math.sin(a), y: Math.cos(a) }));
  for (let i = 0; i < n; i++) { const a = T.cen[i], b = T.cen[(i + 1) % n]; T.cum.push(T.cum[i] + Math.hypot(b.x - a.x, b.y - a.y)); }
  T.L = T.cum[n];
  T.latIdeal = T.ideal.map((p, i) => (p.x - T.cen[i].x) * T.nor[i].x + (p.y - T.cen[i].y) * T.nor[i].y);
  // curva de la línea ideal en cada punto (1 / radio)
  const kk = T.ideal.map((_, i) => {
    const a = T.ideal[(i + n - 2) % n], b = T.ideal[i], c = T.ideal[(i + 2) % n];
    const cr = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    return Math.abs((2 * cr) / (Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(c.x - b.x, c.y - b.y) * Math.hypot(c.x - a.x, c.y - a.y)));
  });
  T.curva = kk.map((_, i) => (kk[(i + n - 1) % n] + 2 * kk[i] + kk[(i + 1) % n]) / 4);
  T.control = d.pista.controles.map((c) => { const p = W(c); return { ...p, s: project(T, p.x, p.y).s }; });
  T.boxes = { entrada: d.pista.boxes.entrada.map(W), cargador: W(d.pista.boxes.cargador), taller: W(d.pista.boxes.taller), salida: d.pista.boxes.salida.map(W) };
  T.entradaS = project(T, T.boxes.entrada[0].x, T.boxes.entrada[0].y).s;
  return T;
}

// una decoración sólida (carrera.json > deco): o.x, o.y en px del circuito, base del dibujo; w × h, el tamaño del PNG
export function solidoEn(T, o, pw, ph) {
  const w = (pw * o.s) / T.E, h = (ph * o.s) / T.E, x = o.x - w / 2, y = o.y - h;
  for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) if (i >= 0 && j >= 0 && i < T.w && j < T.h) T.mapa[j * T.w + i] = PROHIBIDO;
}

function project(T, x, y, near) {
  const n = T.n, W = 8;
  let best = 1e18, bi = 0, bt = 0;
  const m = near == null ? n : 2 * W + 1;
  for (let k = 0; k < m; k++) {
    const i = near == null ? k : (near - W + k + n) % n;
    const a = T.cen[i], b = T.cen[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    const q = (a.x + dx * t - x) ** 2 + (a.y + dy * t - y) ** 2;
    if (q < best) { best = q; bi = i; bt = t; }
  }
  const s = T.cum[bi] + (T.cum[bi + 1] - T.cum[bi]) * bt;
  const lat = (x - T.cen[bi].x) * T.nor[bi].x + (y - T.cen[bi].y) * T.nor[bi].y;
  return { i: bi, s, lat, d: Math.sqrt(best) };
}

// el punto de la pista a s unidades de la meta, separado lat de la línea central
export function puntoEn(T, s, lat = 0) {
  s = ((s % T.L) + T.L) % T.L;
  let i = Math.min(T.n - 1, Math.floor((s / T.L) * T.n));
  while (T.cum[i] > s) i--;
  while (T.cum[i + 1] <= s) i++;
  const t = (s - T.cum[i]) / (T.cum[i + 1] - T.cum[i]);
  const j = (i + 1) % T.n, a = T.cen[i], b = T.cen[j];
  const ang = T.dir[i] + wrapA(T.dir[j] - T.dir[i]) * t;
  return { x: a.x + (b.x - a.x) * t - Math.sin(ang) * lat, y: a.y + (b.y - a.y) * t + Math.cos(ang) * lat, a: ang, i };
}

// ---------- los coches ----------

const nota = (tabla, n) => tabla[clamp(Math.round(n), 1, 5) - 1];

export function createCar(T, id, { nivel = 1, player = false } = {}) {
  const d = T.d, F = d.fisica, C = d.coches[id], M = d.manias[id] || {};
  const sp = d.pista.sprite;
  const c = {
    id, player, nivel, M,
    velMax: nota(F.velMax, C.vel), acel: nota(F.acel, C.acel), lateral: nota(F.lateral, C.agarre),
    derrape: nota(F.derrape, C.agarre), freno: F.freno * (M.freno || 1), masa: M.masa || 1,
    w: (C.px[0] - 8) * sp, l: (C.px[1] - 4) * sp,
  };
  c.perfil = perfil(T, c, nivel);
  colocar(T, c, 0, 0, 0);
  return c;
}

// velocidad a la que se puede ir en cada punto de la línea ideal, frenando a tiempo
function perfil(T, c, nivel) {
  const n = T.n, v = T.curva.map((k) => Math.min(c.velMax, Math.sqrt((c.lateral * T.d.ia.lateral) / Math.max(k, 1e-5))) * nivel);
  for (let r = 0; r < 2; r++) {
    for (let i = n - 1; i >= 0; i--) {
      const ds = T.cum[i + 1] - T.cum[i];
      v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * c.freno * T.d.ia.frenada * ds));
    }
  }
  return v;
}

function colocar(T, c, x, y, a) {
  const p = project(T, x, y);
  Object.assign(c, {
    x, y, a, dir: a, v: 0, kx: 0, ky: 0, steer: 0, idx: p.i, s: p.s, lat: p.lat, off: p.d, sup: ASFALTO,
    dist: p.s > T.L / 2 ? p.s - T.L : p.s, cp: 0, vuelta: 0, tVuelta: null, vueltas: [], mejor: null, fin: null, penal: 0,
    salio: p.s > T.L / 2 ? p.s - T.L : p.s, marca: null, tFuera: 0, tQuieto: 0, seguidos: 0, ultimoR: null, saltado: null, atasco: 0, fuera: 0, reves: 0, salto: 0, quieto: 0, bat: 1, carga: 0, pit: null, av: null, avs: [], reb: 0, ax: null, ay: 0,
    latT: p.lat, latHold: 0, aparta: 0, emb: null, turbo: 0, flojo: 0, patina: 0, recto: 0, llamada: 0, errI: -1, errV: 1, errL: 0, freno_: 0, gas: 0, tope: null, choqueT: 0, frase: {},
  });
}

// ---------- la sesión ----------

export function createSession(T, ids, { me = null, nivel = 'normal', rng = Math.random } = {}) {
  const N = T.d.ia.nivel[nivel];
  const R = { T, d: T.d, N, rng, me, t: 0, fase: null, ev: [], grua: null, sem: null };
  R.cars = ids.map((id) => createCar(T, id, { nivel: id === me ? 1 : entre(rng, N.rivales), player: id === me }));
  R.player = R.cars.find((c) => c.player) || null;
  return R;
}

// en FÁCIL, a veces te libras de lo malo que te iba a tocar
const libra = (R, c) => c.player && R.rng() < R.N.ayuda;

// orden: los ids en el orden de la parrilla
export function startFase(R, fase, orden = R.cars.map((c) => c.id)) {
  const { T, d } = R, P = d.pista, M = d.sesion;
  R.fase = fase; R.t = 0; R.ev = []; R.grua = null; R.acabada = false; R.orden = orden;
  R.vivos = fase === 'clasificacion' ? R.cars.filter((c) => c.player) : R.cars;
  const S = fase === 'clasificacion' ? [P.salidaClasificacion] : P.parrilla;
  R.vivos.forEach((c) => {
    const k = fase === 'clasificacion' ? 0 : orden.indexOf(c.id);
    colocar(T, c, S[k][0] * T.E, S[k][1] * T.E, Math.PI);
    c.reac = 0.12 + R.rng() * 0.3;
    if (fase === 'carrera') {
      (c.M.averias || []).forEach(([p, a, b]) => { if (R.rng() < p && !libra(R, c)) c.avs.push(entre(R.rng, [a, b])); });
      if (c.M.frenaCada) c.freno_ = entre(R.rng, c.M.frenaCada);
      if (c.M.aparta) c.apartaT = entre(R.rng, c.M.aparta);
      c.fraseT = 14 + R.rng() * 60;
    }
  });
  R.balon = null; R.ppt = null; R.pptT = d.sucesos.pique.desdeS;
  if (fase === 'carrera') sorteo(R);
  R.sem = fase === 'carrera' ? { t: 0, n: 0, apaga: 1000 + M.luzMs * 5 + entre(R.rng, M.apagaMs), fuera: false } : null;
}

// ---------- los sucesos de cada uno (docs/karts.md, 4.1; números en carrera.json > sucesos) ----------

// al salir se sortea qué le va a pasar a cada uno y cuándo
function sorteo(R) {
  const { rng } = R, S = R.d.sucesos;
  R.vivos.forEach((c) => {
    Object.assign(c, { emb: null, embT: 0, nahHecho: false, llamadaT: null, curvaT: null, balonV: 0, balonS: 0, taller: false });
    if (S.embrague.quien.includes(c.id)) {
      // o boxes o la grúa, nunca las dos en la misma carrera
      if (rng() < S.embrague.prob && !libra(R, c)) { c.emb = 'mal'; c.avs = []; }
    }
    if (c.id === 'alex' && !libra(R, c)) c.llamadaT = entre(rng, S.croacia.cuando);
    if (c.id === 'juan' && !libra(R, c)) c.curvaT = entre(rng, S.porAqui.cuando);
    if (c.id === 'ra') c.balonS = 0.1 + rng() * 0.6;
  });
}

const suceso = (R, clave, c, con = null) => R.ev.push({ k: 'suceso', clave, id: c.id, con: con?.id });

function sucesos(R, c, o, dt) {
  const { T, rng } = R, S = R.d.sucesos;
  // Alex: le llaman del curro y se para
  if (c.llamada > 0) {
    if (c.v > 2) { o.gas = 0; o.brake = 1; } else { c.v = 0; o.gas = o.brake = o.steer = 0; c.llamada -= dt; }
  } else if (c.llamadaT !== null && R.t > c.llamadaT && c.sup === ASFALTO && c.v > 40 && !c.pit && !cercaBoxes(T, c)) {
    c.llamadaT = null; c.llamada = S.croacia.parado; suceso(R, 'croacia', c);
  }
  // Juan: en una curva se abre de más
  if (c.recto > 0) { c.recto -= dt; o.steer *= S.porAqui.volante; } else if (c.curvaT !== null && R.t > c.curvaT && T.curva[c.idx] > S.porAqui.curva && Math.abs(c.steer) > 0.3 && c.v > 40) {
    c.curvaT = null; c.recto = S.porAqui.s; suceso(R, 'porAqui', c);
  }
  // el balonazo: el coche patina
  if (c.patina > 0) { c.patina -= dt; o.steer = clamp(o.steer * 0.6 + Math.sin(R.t * 17) * S.balonazo.vaiven, -1, 1); }
  c.turbo = Math.max(0, c.turbo - dt); c.flojo = Math.max(0, c.flojo - dt);
  // Ra, de rival: una vez por vuelta, al que tenga más cerca
  if (c.id === 'ra' && !c.player && puedeBalon(R, c) && c.dist > (c.vuelta + c.balonS) * T.L) balonazo(R, c);
  // el embrague: si no has parado al acabar la primera vuelta, patina y el coche no tira
  if (c.emb === 'mal' && c.vuelta >= 1 && c.sup !== BOXES) { c.emb = 'roto'; suceso(R, 'embragueRoto', c); }
}

// ¿a quién le daría Ra ahora? (el más cercano, si está a tiro)
export function objetivoBalon(R, c) {
  let q = null, m = R.d.sucesos.balonazo.alcance;
  for (const b of R.vivos) { const x = Math.hypot(b.x - c.x, b.y - c.y); if (b !== c && b.fin === null && x < m) { m = x; q = b; } }
  return q;
}
export const quedaBalon = (R, c) => R.fase === 'carrera' && c.fin === null && c.balonV <= c.vuelta && !!R.sem?.fuera;
const puedeBalon = (R, c) => quedaBalon(R, c) && !R.balon && !c.pit && !c.av && c.carga <= 0;
export function balonazo(R, c) {
  if (!puedeBalon(R, c)) return false;
  const b = objetivoBalon(R, c);
  if (!b) return false;
  c.balonV = c.vuelta + 1; c.balonS = 0.1 + R.rng() * 0.6;
  if (libra(R, b)) return false; // esta vuelta se lo guarda
  R.balon = { x: c.x, y: c.y, x0: c.x, y0: c.y, t: 0, a: b.id };
  suceso(R, 'balonazo', c, b);
  return true;
}
function balonPaso(R, dt) {
  const B = R.balon, b = R.cars.find((c) => c.id === B.a), S = R.d.sucesos.balonazo;
  B.t += dt / S.vuelo;
  const k = Math.min(1, B.t);
  B.x = B.x0 + (b.x - B.x0) * k; B.y = B.y0 + (b.y - B.y0) * k; B.alto = Math.sin(k * Math.PI);
  if (B.t < 1) return;
  R.balon = null;
  b.patina = S.patina; b.v *= S.frena;
  R.ev.push({ k: 'balonDa', id: b.id });
}

// Félix: si acaba último la primera vuelta, aparece el primero
function nah(R, c) {
  const { T, d } = R, orden = ranking(R);
  if (c.nahHecho || c.vuelta !== 1 || orden[orden.length - 1] !== c) return;
  const lider = orden[0];
  if (lider === c || lider.fin !== null) return;
  c.nahHecho = true;
  const dist = Math.min(lider.dist + d.sucesos.nah.ventaja, d.vueltas * T.L - 250), p = puntoEn(T, dist, 0), t = c.tVuelta;
  const vuelta = Math.max(1, Math.floor(dist / T.L)), s = dist - vuelta * T.L;
  Object.assign(c, { x: p.x, y: p.y, a: p.a, dir: p.a, v: Math.max(70, lider.v), kx: 0, ky: 0, steer: 0, idx: p.i, s, dist, lat: 0, latS: 0, latT: 0, latHold: 0, atasco: 0, salto: 0, reves: 0, ax: null, tVuelta: t });
  c.vuelta = vuelta;
  c.cp = T.control.filter((q) => q.s < s - 20).length;
  suceso(R, 'nah', c);
}

// Villa, Cis y Juan: si chocan, piedra, papel o tijera (0, 1, 2). Con el jugador, la carrera se para hasta que elige
const MANOS = 3;
export const ganaA = (x, y) => (x === y ? 0 : (x + MANOS - y) % MANOS === 1 ? 1 : -1); // papel (1) gana a piedra (0)...
function pique(R, A, B) {
  const S = R.d.sucesos.pique;
  if (R.fase !== 'carrera' || R.t < R.pptT || A.fin !== null || B.fin !== null || !S.quien.includes(A.id) || !S.quien.includes(B.id)) return;
  R.pptT = R.t + S.cadaS;
  if (A.player || B.player) { R.ppt = { yo: A.player ? A : B, el: A.player ? B : A }; R.ev.push({ k: 'ppt', id: R.ppt.yo.id, con: R.ppt.el.id }); return; }
  let g = 0;
  while (!g) g = ganaA(Math.floor(R.rng() * MANOS), Math.floor(R.rng() * MANOS));
  suceso(R, 'pique', A, B);
  resuelve(R, g > 0 ? A : B, g > 0 ? B : A);
}
function resuelve(R, gana, pierde) {
  const S = R.d.sucesos.pique;
  gana.turbo = S.turboS; pierde.flojo = S.flojoS;
  suceso(R, 'piqueGana', gana, pierde);
}
// el jugador saca x: devuelve { suya, g } (g: 1 ganas, -1 pierdes, 0 empate y se repite)
export function sacar(R, x) {
  let suya = Math.floor(R.rng() * MANOS);
  if (ganaA(x, suya) < 0 && libra(R, R.player)) suya = (x + 2) % MANOS;
  return { suya, g: ganaA(x, suya) };
}
export function acabaPpt(R, g) {
  const { yo, el } = R.ppt;
  R.ppt = null;
  resuelve(R, g > 0 ? yo : el, g > 0 ? el : yo);
}

const di = (R, c, clave, txt = null) => R.ev.push({ k: 'frase', id: c.id, clave, txt });

// inp: { left, right, gas, brake } del jugador
export function step(R, dt, inp = {}) {
  const { d } = R;
  if (R.ppt) return; // piedra, papel o tijera: la carrera espera
  if (R.sem && !R.sem.fuera) {
    const s = R.sem;
    s.t += dt * 1000;
    const n = clamp(Math.floor((s.t - 1000) / d.sesion.luzMs) + 1, 0, 5);
    if (n > s.n) { s.n = n; R.ev.push({ k: 'luz', n }); }
    const p = R.player;
    if (p && inp.gas && s.n >= 1 && !p.penal && s.t < s.apaga) { p.penal = d.sesion.penalizacion; R.ev.push({ k: 'nula' }); }
    if (s.t >= s.apaga) { s.fuera = true; R.ev.push({ k: 'ya' }); }
    return;
  }
  R.t += dt;
  R.vivos.forEach((c) => {
    const mio = c.player && !c.fin;
    const o = c.av || c.carga > 0 ? { steer: 0, gas: 0, brake: 0 }
      : mio ? { steer: (inp.right ? 1 : 0) - (inp.left ? 1 : 0), gas: inp.gas && !inp.brake ? 1 : 0, brake: inp.brake ? 1 : 0 }
        : piloto(R, c, dt);
    if (R.fase === 'carrera' && c.fin === null) sucesos(R, c, o, dt);
    if (mio && inp.balon && c.id === 'ra') balonazo(R, c);
    manias(R, c, o, dt);
    mover(R, c, o, dt);
  });
  choques(R);
  R.vivos.forEach((c) => progreso(R, c, dt));
  if (R.grua) gruaPaso(R, dt);
  if (R.balon) balonPaso(R, dt);
  // los que sueltan una frase al adelantar (Villa)
  if (R.fase === 'carrera') {
    ranking(R).forEach((c, i) => {
      if (c.M.rima && c.pos !== undefined && i < c.pos && R.t > 6 && R.t > (c.rimaT || 0) && !c.fin) { c.rimaT = R.t + c.M.rima; di(R, c, 'mania'); }
      c.pos = i;
    });
  }
}

// ---------- conducir ----------

const RUEDAS = [[0.36, 0.36], [0.36, -0.36], [-0.36, 0.36], [-0.36, -0.36]];
const BORDE = [[0.48, 0.44], [0.48, -0.44], [-0.48, 0.44], [-0.48, -0.44], [0.5, 0], [-0.5, 0], [0, 0.46], [0, -0.46]];
const tocando = (T, c, x, y, a) => {
  const co = Math.cos(a), si = Math.sin(a);
  let n = 0;
  for (const [f, s] of BORDE) if (T.solido(x + co * f * c.l - si * s * c.w, y + si * f * c.l + co * s * c.w)) n++;
  return n;
};

function mover(R, c, o, dt) {
  const { T, d } = R, F = d.fisica;
  c.choqueT = Math.max(0, c.choqueT - dt);
  // lo que pisan las ruedas
  const co = Math.cos(c.a), si = Math.sin(c.a);
  let f = 0;
  for (const [u, w] of RUEDAS) {
    const s = NOMBRE[T.at(c.x + co * u * c.l - si * w * c.w, c.y + si * u * c.l + co * w * c.w)];
    let k = s ? F.factor[s] : 0.5;
    if (c.M.fuera && k < 1 && (s === 'hierba' || s === 'grava')) k = c.M.fuera; // el Toreto no se sale nunca
    f += k / 4;
  }
  c.sup = T.at(c.x, c.y);
  c.agarre = f;
  let max = c.velMax * f * (1 + c.reb);
  if (c.bat <= 0) max *= c.M.sinBateria;
  if (c.emb === 'roto') max *= d.sucesos.embrague.roto;
  if (c.turbo > 0) max *= d.sucesos.pique.turbo; else if (c.flojo > 0) max *= d.sucesos.pique.flojo;
  if (c.tope != null) max = Math.min(max, c.tope);
  if (!c.player) max *= c.nivel * (c.goma || 1) * (R.fase === 'carrera' && c.M.despierta && c.vuelta < 1 ? c.M.despierta : 1); // Félix, a su ritmo hasta que se despierta
  let ac = c.acel;
  if (c.turbo > 0) ac *= 2.2;
  if (c.M.salidaS && R.fase === 'carrera' && R.t < c.M.salidaS) ac *= c.M.salidaAcel;
  c.frenando = o.brake && c.v > 5;
  if (o.brake) c.v = c.v > 3 ? c.v - c.freno * o.brake * dt : Math.max(-F.marchaAtras, c.v - 60 * dt);
  else if (o.gas) c.v += (c.v < 0 ? c.freno : ac * o.gas * Math.max(0, 1 - (Math.max(0, c.v) / Math.max(20, max)) ** 3)) * dt;
  else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), F.rozamiento * dt);
  if (c.v > max) c.v = Math.max(max, c.v - F.frenaFuera * dt);
  c.gas = o.gas;
  // volante: despacio lo limita el radio de giro; deprisa, el agarre
  c.steer += clamp(o.steer - c.steer, -dt * 7, dt * 7);
  const av = Math.abs(c.v);
  const lat = c.lateral * (c.frenando ? c.M.lateralFrenando || 1 : 1) * (0.55 + 0.45 * f) * (c.patina > 0 ? d.sucesos.balonazo.agarre : 1);
  const torcido = wrapA(T.dir[c.idx] - c.a), ayuda = c.player && !c.fin && c.v > 30 && f > 0.7;
  // ayudas del jugador: girando no se cruza el coche más de la cuenta
  const suave = ayuda && Math.abs(torcido) > F.cruzado && Math.sign(c.steer) !== Math.sign(torcido) ? 0.3 : 1;
  const w = c.steer * suave * Math.min(av / F.radioMin, lat / Math.max(20, av)) * Math.sign(c.v);
  if (c.v > 0) c.v = Math.max(0, c.v - F.scrub * Math.abs(c.steer) * (av / c.velMax) * dt);
  let na = c.a + w * dt;
  // y si sueltas el volante, se endereza solo con la carretera
  if (ayuda && !o.steer && Math.abs(torcido) < 1.1) na += clamp(torcido * 3, -1, 1) * F.ayuda * dt;
  // el coche va hacia donde mira, con algo de derrape
  c.dir += wrapA(na - c.dir) * Math.min(1, c.derrape * dt);
  c.desliza = Math.abs(wrapA(na - c.dir)) * av;
  const nx = c.x + (Math.cos(c.dir) * c.v + c.kx) * dt, ny = c.y + (Math.sin(c.dir) * c.v + c.ky) * dt;
  c.kx *= Math.max(0, 1 - 5 * dt); c.ky *= Math.max(0, 1 - 5 * dt);
  // muros: se acepta el paso si no se mete más en el muro; si no, se resbala por él o se para
  const n0 = tocando(T, c, c.x, c.y, c.a);
  const ok = (x, y, a) => { const n = tocando(T, c, x, y, a); return n === 0 || n < n0 || (n === n0 && n < 3); };
  if (ok(nx, ny, na)) { c.x = nx; c.y = ny; c.a = na; } else {
    if (av > 45 && c.choqueT <= 0) { c.choqueT = 0.5; R.ev.push({ k: 'choque', id: c.id, f: av }); }
    if (ok(nx, ny, c.a)) { c.x = nx; c.y = ny; } else if (ok(nx, c.y, c.a)) c.x = nx;
    else if (ok(c.x, ny, c.a)) c.y = ny;
    if (ok(c.x, c.y, na)) c.a = na;
    if (av > 45) { c.kx = -Math.cos(c.dir) * av * 0.3; c.ky = -Math.sin(c.dir) * av * 0.3; c.v *= 0.55; } else { c.kx = 0; c.ky = 0; }
    c.v *= Math.max(0, 1 - 6 * dt);
    // y el morro se va girando hacia la carretera, para no quedarse nunca clavado contra un muro
    if (c.v >= 0) {
      const e = wrapA(T.dir[c.idx] - c.a), g = c.a + clamp(e, -2.2 * dt, 2.2 * dt);
      if (ok(c.x, c.y, g)) c.a = c.dir = g;
      const m = T.cen[c.idx], q = Math.hypot(m.x - c.x, m.y - c.y) || 1, k = c.sup === BOXES ? 0 : (30 * dt) / q;
      if (ok(c.x + (m.x - c.x) * k, c.y + (m.y - c.y) * k, c.a)) { c.x += (m.x - c.x) * k; c.y += (m.y - c.y) * k; }
    }
  }
}

// ---------- choques entre coches (cajas giradas) ----------

function solape(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y;
  if (dx * dx + dy * dy > ((A.l + B.l) / 2 + 8) ** 2) return null;
  let min = 1e9, nx = 0, ny = 0;
  const ej = [A.a, A.a + Math.PI / 2, B.a, B.a + Math.PI / 2];
  for (const a of ej) {
    const x = Math.cos(a), y = Math.sin(a);
    const r = (C) => (Math.abs(Math.cos(C.a) * x + Math.sin(C.a) * y) * C.l + Math.abs(-Math.sin(C.a) * x + Math.cos(C.a) * y) * C.w) / 2;
    const p = dx * x + dy * y, o = r(A) + r(B) - Math.abs(p);
    if (o <= 0) return null;
    if (o < min) { min = o; const s = p < 0 ? -1 : 1; nx = x * s; ny = y * s; }
  }
  return { o: min, nx, ny };
}

function choques(R) {
  const { T, d } = R, V = R.vivos;
  for (let i = 0; i < V.length; i++) {
    for (let j = i + 1; j < V.length; j++) {
      const A = V[i], B = V[j], h = solape(A, B);
      if (!h) continue;
      const antes = Math.max(A.choqueT, B.choqueT);
      const fijo = (c) => c.av || c.carga > 0;
      const mA = fijo(A) ? 60 : A.masa, mB = fijo(B) ? 60 : B.masa;
      const kA = mB / (mA + mB), kB = 1 - kA;
      const aparta = (c, k, s) => {
        const x = c.x + h.nx * h.o * k * s, y = c.y + h.ny * h.o * k * s;
        if (tocando(T, c, x, y, c.a) <= tocando(T, c, c.x, c.y, c.a)) { c.x = x; c.y = y; return true; }
        return false;
      };
      const a = aparta(A, kA, -1), b = aparta(B, kB, 1);
      if (!a && b) aparta(B, kA, 1); else if (a && !b) aparta(A, kB, -1);
      const va = A.v * (Math.cos(A.dir) * h.nx + Math.sin(A.dir) * h.ny), vb = B.v * (Math.cos(B.dir) * h.nx + Math.sin(B.dir) * h.ny);
      const cierra = va - vb;
      if (cierra <= 0) continue;
      const e = d.fisica.empujon * cierra;
      A.kx -= h.nx * e * kA * 0.6; A.ky -= h.ny * e * kA * 0.6; B.kx += h.nx * e * kB; B.ky += h.ny * e * kB;
      // el que da por detrás pierde velocidad y el de delante gana un poco
      A.v = Math.max(0, A.v - Math.abs(va) / Math.max(1, Math.abs(A.v)) * cierra * kA * 0.7);
      if (vb > 0) B.v += cierra * kB * 0.25; else B.v = Math.max(-20, B.v - cierra * kB * 0.4 * Math.sign(B.v));
      if (cierra > d.sucesos.pique.golpe && antes <= 0) pique(R, A, B);
      if (cierra > 22 && A.choqueT <= 0 && B.choqueT <= 0) { A.choqueT = B.choqueT = 0.6; R.ev.push({ k: 'choque', id: A.id, con: B.id, f: cierra }); }
    }
  }
}

// ---------- vueltas, controles y rescates ----------

function progreso(R, c, dt) {
  const { T, d } = R;
  const p = project(T, c.x, c.y, c.idx);
  let ds = p.s - c.s;
  if (ds < -T.L / 2) ds += T.L; if (ds > T.L / 2) ds -= T.L;
  c.idx = p.i; c.s = p.s; c.lat = p.lat; c.off = p.d;
  if (c.M.vueltas) c.bat = Math.max(0, c.bat - (Math.max(0, c.v) * dt / (T.L * c.M.vueltas)) * (c.gas ? 1.08 : 0.45));
  c.dist += ds;
  // controles en orden: si te saltas uno, no cuenta
  const N = T.control.length, sig = T.control[c.cp];
  // (por la calle de boxes se pasa más lejos del control, y también vale)
  if (c.dist > 0 && sig && (c.x - sig.x) ** 2 + (c.y - sig.y) ** 2 < (d.pista.radioControl * (c.sup === BOXES ? 1.8 : 1) * T.E) ** 2) c.cp++;
  const enVuelta = c.dist - c.vuelta * T.L;
  if (sig && c.dist > 0 && c.cp < N && enVuelta > T.control[c.cp].s + 90) {
    c.salto += dt;
    if (c.salto > 1.1) { 
      if (c.player) R.ev.push({ k: 'saltado' });
      // la primera vez, antes del trozo que te has saltado; si te lo vuelves a saltar, ya se da por bueno
      const k = c.vuelta * N + c.cp, otra = c.saltado === k;
      c.saltado = k;
      if (otra) c.cp++;
      rescatar(R, c, (otra ? sig.s + d.sesion.adelanto : sig.s - 60) + c.vuelta * T.L);
      return;
    }
  } else c.salto = 0;
  // la línea de meta
  if (c.tVuelta === null) { if (c.dist >= 0) { c.tVuelta = R.t; if (c.player) R.ev.push({ k: 'linea' }); } } else if (c.dist >= (c.vuelta + 1) * T.L && c.cp >= N) {
    const t = R.t - c.tVuelta;
    c.vuelta++; c.cp = 0; c.tVuelta = R.t; c.vueltas.push(t);
    c.mejor = c.mejor === null ? t : Math.min(c.mejor, t);
    if (R.fase === 'carrera' && c.vuelta >= d.vueltas && c.fin === null) c.fin = R.t + c.penal;
    if (R.fase !== 'carrera' && c.fin === null && c.vuelta >= 1) c.fin = t;
    if (c.player) R.ev.push({ k: 'vuelta', n: c.vuelta, t });
    if (R.fase === 'carrera' && c.id === 'felix' && c.fin === null) nah(R, c);
  }
  // atascado, perdido por el campo o al revés
  if (c.av || c.carga > 0 || c.llamada > 0) { c.atasco = 0; return; }
  // salio: hasta dónde llegaste por la pista; marca: lo más lejos que has llegado
  const S = d.sesion, enPista = [ASFALTO, PIANO, BOXES].includes(c.sup);
  if (enPista && !c.reves) c.salio = c.marca === null ? c.dist : Math.max(c.salio, c.dist);
  if (c.marca === null || c.dist > c.marca + 40) { c.marca = c.dist; c.tQuieto = 0; } else if (!c.pit && (c.gas || Math.abs(c.v) > 5)) c.tQuieto += dt;
  c.tFuera = enPista || c.M.fuera ? Math.max(0, c.tFuera - 2 * dt) : c.tFuera + dt;
  const quiere = c.player && !c.fin ? c.gas || c.v < -5 : true;
  if (c.ax == null || Math.hypot(c.x - c.ax, c.y - c.ay) > 22) { c.ax = c.x; c.ay = c.y; c.atasco = 0; } else if (quiere) c.atasco += dt;
  c.fuera = c.off > 75 * T.E && c.sup !== BOXES ? c.fuera + dt : 0;
  c.reves = c.v > 25 && Math.cos(c.dir - T.dir[c.idx]) < -0.5 ? c.reves + dt : 0;
  if (c.player && c.reves > 1.2 && c.reves - dt <= 1.2) R.ev.push({ k: 'reves' });
  if (c.atasco > S.rescateS || c.fuera > S.rescateS || c.tFuera > S.fueraS || c.tQuieto > S.fueraS) {
    if (c.player) R.ev.push({ k: 'rescate' });
    // un poco más adelante de donde te saliste, y si te vuelves a salir enseguida, un poco más cada vez
    c.seguidos = c.ultimoR != null && c.salio - c.ultimoR < S.adelanto * 3 ? Math.min(4, c.seguidos + 1) : 1;
    const meta = (Math.floor(c.salio / T.L) + 1) * T.L - 40; // la línea la cruzas tú
    const a = Math.min(meta, c.salio + S.adelanto * c.seguidos);
    while (T.control[c.cp] && c.dist > 0 && T.control[c.cp].s + c.vuelta * T.L < a + 20) c.cp++;
    rescatar(R, c, a);
    c.ultimoR = a;
  }
}

function rescatar(R, c, dist) {
  const { T } = R;
  let s = dist, p = null;
  for (let k = 0; k < 30; k++, s -= 30) { // un sitio libre en el asfalto
    p = puntoEn(T, s, 0);
    if (!R.vivos.some((o) => o !== c && Math.hypot(o.x - p.x, o.y - p.y) < 48)) break;
  }
  Object.assign(c, { x: p.x, y: p.y, a: p.a, dir: p.a, v: 0, kx: 0, ky: 0, steer: 0, idx: p.i, s: ((s % T.L) + T.L) % T.L, dist: s, atasco: 0, fuera: 0, salto: 0, reves: 0, latT: 0, pit: null, ax: null, salio: s, marca: s, tFuera: 0, tQuieto: 0 });
  c.rescates = (c.rescates || 0) + 1;
}

// ---------- manías ----------

function manias(R, c, o, dt) {
  const { T, rng } = R, M = c.M;
  // rebufo: detrás de alguien se corre un poco más (Villa, bastante más)
  let reb = 0;
  if (R.fase === 'carrera') {
    const F = R.d.fisica, co = Math.cos(c.a), si = Math.sin(c.a);
    for (const b of R.vivos) {
      if (b === c) continue;
      const f = (b.x - c.x) * co + (b.y - c.y) * si, l = -(b.x - c.x) * si + (b.y - c.y) * co;
      if (f > 15 && f < F.rebufoDist && Math.abs(l) < 20) reb = M.rebufo || F.rebufo;
    }
  }
  c.reb += clamp(reb - c.reb, -dt * 0.12, dt * 0.12);
  // para que sea fácil parar: el coche del jugador frena solo al llegar a su sitio en los boxes
  if (c.player) {
    const q = c.carga <= 0 && c.sup === BOXES && c.fin === null ? paradaDe(R, c) : null, ds = q ? c.x - q.x : 0; // la calle va hacia la izquierda
    c.tope = q && ds > -10 && ds < 170 ? 28 + Math.max(0, ds) * 0.6 : null;
  }
  // la batería de Cis: se carga parándose en el punto de carga
  if (M.vueltas) {
    if (c.carga > 0) {
      c.carga -= dt; c.v = 0; c.bat = Math.min(1, c.bat + dt / M.cargaS);
      if (c.carga <= 0) { c.bat = 1; di(R, c, 'lleno'); }
    } else {
      const g = T.boxes.cargador;
      if (c.bat < 0.95 && c.sup === BOXES && Math.hypot(c.x - g.x, c.y - g.y) < 30 && Math.abs(c.v) < 45) { c.carga = M.cargaS; c.v = 0; di(R, c, 'cargando'); }
      if (c.bat <= 0 && !c.sinB) { c.sinB = true; di(R, c, 'mania', 0); }
      if (c.bat > 0.1) c.sinB = false;
    }
  }
  if (R.fase !== 'carrera' || c.fin) return;
  // Alvarito y Gregor: cambio de embrague en el taller del pit lane
  if (c.taller) {
    c.carga -= dt; c.v = 0;
    if (c.carga <= 0) { c.taller = false; c.emb = null; suceso(R, 'embragueListo', c); }
  } else if (c.emb && c.sup === BOXES && Math.hypot(c.x - T.boxes.taller.x, c.y - T.boxes.taller.y) < 34 && Math.abs(c.v) < 50) {
    c.taller = true; c.carga = R.d.sucesos.embrague.parado; c.v = 0; suceso(R, 'embragueCambia', c);
  }
  // Joseja: el crío
  if (M.frenaCada) {
    c.freno_ -= dt;
    if (c.freno_ < 0) {
      o.gas = 0; o.brake = c.v > 25 ? 0.8 : 0;
      if (c.freno_ + dt >= 0) di(R, c, 'mania');
      if (c.freno_ < -M.frenaS) c.freno_ = entre(rng, M.frenaCada);
    }
  }
  // Ra: el de delante, a veces, se aparta
  if (M.aparta) {
    c.apartaT -= dt;
    if (c.apartaT < 0) {
      const b = R.vivos.filter((q) => q !== c && !q.fin && q.dist > c.dist && q.dist - c.dist < 110).sort((p, q) => p.dist - q.dist)[0];
      c.apartaT = b ? entre(rng, M.aparta) : 0.5;
      if (b) { di(R, c, 'mania'); if (!b.player && !b.av) b.aparta = M.apartaS; }
    }
  }
  // averías: Alvarito y Gregor
  if (c.av) averia(R, c, dt);
  else if (c.avs.length && R.t > Math.min(...c.avs) && !R.grua && c.sup === ASFALTO && c.v > 40 && c.dist < (R.d.vueltas - 0.12) * T.L && !cercaBoxes(T, c)) {
    c.avs.splice(c.avs.indexOf(Math.min(...c.avs)), 1);
    c.av = { t: 0, s: null, lat: 0 };
    di(R, c, 'mania');
    R.ev.push({ k: 'averia', id: c.id });
  }
  // la frase de los que no hacen nada raro
  if (R.t > c.fraseT) { c.fraseT = R.t + 45 + rng() * 40; if (['felix', 'juan', 'alex'].includes(c.id)) di(R, c, 'mania'); }
}

// dónde tiene que parar en los boxes, si le hace falta: el taller (embrague) o el cargador (batería)
export const paradaDe = (R, c) => (R.fase !== 'carrera' ? null : c.emb && c.dist > 0 ? R.T.boxes.taller : c.M.paraIA && c.bat < c.M.paraIA ? R.T.boxes.cargador : null);

const cercaBoxes = (T, c) => c.s > T.entradaS - 200 || c.s < 200;

// se para, viene la grúa, se lo lleva un trozo y lo suelta: M.parado segundos en total
function averia(R, c, dt) {
  const { T } = R, P = c.M.parado, A = c.av;
  if (A.s === null) {
    c.v = Math.max(0, c.v - 170 * dt);
    if (c.v < 2) { c.v = 0; A.s = c.dist; A.lat = clamp(c.lat, -26, 26); A.a = c.a; A.x = c.x; A.y = c.y; R.grua = { id: c.id, t: 0, lat: A.lat, s: c.dist - 420, alpha: 0 }; }
    return;
  }
  A.t += dt; c.v = 0;
  const k = clamp((A.t - P * 0.55) / (P * 0.35), 0, 1);
  if (k > 0) { // remolcado
    const q = puntoEn(T, A.s + 70 * k, A.lat), m = Math.min(1, k * 3);
    c.x = A.x + (q.x - A.x) * (k < 0.34 ? m : 1); c.y = A.y + (q.y - A.y) * (k < 0.34 ? m : 1);
    c.a = c.dir = A.a + wrapA(q.a - A.a) * m;
  }
  if (A.t >= P) c.av = null;
}

function gruaPaso(R, dt) {
  const G = R.grua, c = R.cars.find((x) => x.id === G.id), P = c.M.parado;
  G.t += dt;
  const base = c.av ? c.av.s : G.base;
  G.base = base;
  const gan = 66; // por delante, con el gancho en el morro
  const e = (k) => 1 - (1 - k) ** 2;
  if (G.t < P * 0.45) G.s = base - 420 + (420 + gan) * e(G.t / (P * 0.45));
  else if (G.t < P * 0.55) G.s = base + gan;
  else if (G.t < P * 0.9) G.s = base + gan + 70 * ((G.t - P * 0.55) / (P * 0.35));
  else G.s += 210 * dt;
  G.alpha = clamp(Math.min(G.t * 4, (P + 1.8 - G.t) * 2), 0, 1);
  const p = puntoEn(R.T, G.s, G.lat);
  G.x = p.x; G.y = p.y; G.a = p.a; G.tirando = G.t > P * 0.45 && G.t < P * 0.9;
  if (G.t > P + 1.8) R.grua = null;
}

// ---------- los rivales ----------

function piloto(R, c, dt) {
  const { T, d, rng, N } = R, I = d.ia, F = d.fisica;
  if (R.fase === 'carrera' && R.t < c.reac) return { steer: 0, gas: 0, brake: 0 };
  if (c.pit) return boxes(R, c);
  if (c.emb && !c.fin && c.s > T.entradaS - 260 && c.s < T.entradaS && c.dist > 0 && c.dist < (d.vueltas - 0.05) * T.L && (c.emb === 'mal' || c.vuelta < d.vueltas - 1)) { c.pit = { i: 0, fase: 'entrada' }; return boxes(R, c); }
  if (c.M.paraIA && R.fase === 'carrera' && !c.fin && c.bat < c.M.paraIA && c.s > T.entradaS - 260 && c.s < T.entradaS && c.dist < (d.vueltas - 1) * T.L) { c.pit = { i: 0, fase: 'entrada' }; return boxes(R, c); }
  const seg = T.L / T.n;
  const mira = I.mirar + I.mirarVel * Math.max(0, c.v);
  const j = (c.idx + Math.max(1, Math.round(mira / seg))) % T.n;
  // un fallo de vez en cuando: entra colado en una curva
  const e = c.M.error || 1, tramo = Math.floor(c.idx / 15);
  if (tramo !== c.errI) {
    c.errI = tramo;
    const falla = rng() < N.error * e;
    c.errV = falla ? N.errorVel : 1; c.errL = (rng() * 2 - 1) * N.errorPx * e;
  }
  let quiere = T.latIdeal[j] + c.errL;
  let vT = c.perfil[(c.idx + 1) % T.n] * c.errV * (1 + c.reb) * (R.fase === 'calentamiento' ? I.calentamiento : 1) * (c.fin ? 0.6 : 1);
  // adelantar, esquivar y no comerse al de delante
  const co = Math.cos(c.a), si = Math.sin(c.a), lim = 42 - c.w / 2;
  c.latHold -= dt;
  let cerca = null;
  for (const b of R.vivos) {
    if (b === c) continue;
    const f = (b.x - c.x) * co + (b.y - c.y) * si, l = -(b.x - c.x) * si + (b.y - c.y) * co;
    const anchos = (b.w + c.w) / 2 + 3, largos = (b.l + c.l) / 2;
    const ve = c.M.esquiva ? 1.4 : 1;
    if (f > 0 && f < (70 + (c.v - b.v) * 1.1) * ve + largos && Math.abs(l) < anchos + 2 && b.v < c.v + 6 && (!cerca || f < cerca.f)) cerca = { b, f, l, anchos, largos };
    // al lado: no cerrarse encima
    if (Math.abs(f) < largos + 4 && Math.abs(b.lat - c.lat) > anchos * 0.6) {
      const s = Math.sign(b.lat - c.lat);
      if (s * (b.lat - quiere) < anchos + 3) quiere = b.lat - s * (anchos + 3);
    }
  }
  if (cerca) {
    const b = cerca.b, op = [b.lat + cerca.anchos + 3, b.lat - cerca.anchos - 3].filter((x) => Math.abs(x) <= lim + 4);
    if (op.length) { c.latT = op.sort((p, q) => Math.abs(p - c.lat) - Math.abs(q - c.lat))[0]; c.latHold = 0.7; }
    const hueco = cerca.f - cerca.largos;
    if (Math.abs(cerca.l) < cerca.anchos - 5 && hueco < 26) vT = Math.min(vT, Math.max(b.v - 4, b.v < 12 ? 22 : 0) + Math.max(0, hueco) * 1.2);
  }
  if (c.latHold > 0) quiere = c.latT;
  if (c.aparta > 0) { c.aparta -= dt; quiere = c.lat > 0 ? lim : -lim; vT *= 0.9; }
  quiere = clamp(quiere, -lim - 4, lim + 4);
  if (R.fase === 'calentamiento' && R.player) { // detrás de ti, sin adelantar
    const p = R.player, h = p.dist - c.dist - 60 * (1 + R.vivos.indexOf(c));
    vT = Math.min(vT, Math.max(0, h > 0 ? Math.max(40, p.v) + h * 0.5 : p.v * 0.7 + h));
  }
  if (R.player && R.fase === 'carrera') c.goma = 1 + clamp((R.player.dist - c.dist) / I.gomaDist, -1, 1) * I.goma;
  c.latS = (c.latS ?? c.lat) + clamp(quiere - (c.latS ?? c.lat), -55 * dt, 55 * dt);
  const q = T.cen[j], nn = T.nor[j];
  return hacia(c, q.x + nn.x * c.latS, q.y + nn.y * c.latS, vT);
}

function hacia(c, x, y, vT) {
  const err = wrapA(Math.atan2(y - c.y, x - c.x) - c.a);
  return { steer: clamp(err * 3.2, -1, 1), gas: c.v < vT ? 1 : 0, brake: c.v > vT + 7 ? clamp((c.v - vT) / 25, 0.3, 1) : 0 };
}

// Cis entra en boxes, para en el cargador y sale; Alvarito y Gregor, en el taller
export function boxes(R, c) {
  const { T } = R, B = T.boxes, P = c.pit, V = R.d.ia.boxes;
  P.que ||= c.emb ? 'taller' : 'cargador';
  const pts = P.fase === 'entrada' ? [...B.entrada, B[P.que]] : B.salida;
  const q = pts[P.i], ds = Math.hypot(q.x - c.x, q.y - c.y);
  const ultimo = P.i === pts.length - 1;
  // hay cola: se espera detrás del que está parado
  const co = Math.cos(c.a), si = Math.sin(c.a), hueco = 64 + c.v ** 2 / 200;
  if (c.sup === BOXES && R.vivos.some((b) => { const f = (b.x - c.x) * co + (b.y - c.y) * si; return b !== c && f > 0 && f < hueco && Math.abs(-(b.x - c.x) * si + (b.y - c.y) * co) < 20 && b.v < 8; })) { c.atasco = 0; c.ax = null; return { steer: 0, gas: 0, brake: c.v > 4 ? 1 : 0 }; }
  if (P.fase === 'entrada' && ultimo) {
    if (P.que === 'taller' ? !c.emb : c.bat > 0.97) { P.fase = 'salida'; P.i = 0; c.latS = c.lat; return { steer: 0, gas: 1, brake: 0 }; }
    return hacia(c, q.x, q.y, Math.min(V, Math.sqrt(Math.max(0, 2 * 60 * (ds - 6)))) + 8);
  }
  if (ds < 34) { if (ultimo) { c.pit = null; c.latS = c.lat; } else P.i++; }
  return hacia(c, q.x, q.y, V);
}

// ---------- resultados ----------

export function ranking(R) {
  return [...R.vivos].sort((a, b) => (a.fin !== null && b.fin !== null ? a.fin - b.fin : a.fin !== null ? -1 : b.fin !== null ? 1 : R.sem && !R.sem.fuera ? R.orden.indexOf(a.id) - R.orden.indexOf(b.id) : b.dist - a.dist));
}

// segundos que le saca b (el de delante) a a
export const diferencia = (a, b) => (a.fin !== null && b.fin !== null ? a.fin - b.fin : Math.max(0, b.dist - a.dist) / Math.max(70, a.v));

// tras llegar tú, el resto acaba a toda prisa sin pintarse (por la sanción de 3 s y para tener todos los tiempos)
export function acabar(R, max = 150) {
  for (let t = 0; t < max && R.vivos.some((c) => c.fin === null); t += 1 / 30) step(R, 1 / 30, {});
  R.vivos.forEach((c) => { if (c.fin === null) c.fin = R.t + (R.d.vueltas * R.T.L - c.dist) / 100 + c.penal; });
  R.ev = [];
  return ranking(R);
}

// la parrilla: tu vuelta y la de cada rival, con un poco de suerte. Devuelve [{ id, t }] del primero al último
// (sin clasificación —mio null—, sales el último)
export function clasificar(R, mio) {
  const S = R.d.sesion;
  return R.cars.map((c) => ({ id: c.id, t: c.player ? mio ?? Infinity : vueltaSola(R.T, c.id, c.nivel, R.rng, R.N) * entre(R.rng, S.suerte) })).sort((a, b) => a.t - b.t);
}

// el tiempo de clasificación de un rival: su propia IA dando una vuelta sola
export function vueltaSola(T, id, nivel, rng = Math.random, N = null) {
  const R = createSession(T, [id], { rng });
  if (N) R.N = N;
  R.cars[0].nivel = nivel; R.cars[0].perfil = perfil(T, R.cars[0], nivel);
  startFase(R, 'calentamiento');
  R.fase = 'clasificacion'; R.vivos = R.cars;
  const S = T.d.pista.salidaClasificacion;
  colocar(T, R.cars[0], S[0] * T.E, S[1] * T.E, Math.PI);
  for (let i = 0; i < 30 * 200 && R.cars[0].fin === null; i++) step(R, 1 / 30);
  return R.cars[0].fin ?? 99;
}
