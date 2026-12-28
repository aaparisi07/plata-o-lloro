// La lógica de "me piro" (docs/rajarse.md), sin nada de pantalla: cuándo se raja alguien y las reglas de los nueve
// minijuegos. La usan las escenas (scenes/rajarse/), la prueba (npm run prueba:rajarse) y la sim (npm run sim:rajarse).
// D es siempre data.rajarse y rng, el azar (0-1).
export const entre = ([a, b], rng = Math.random) => a + rng() * (b - a);
export const uno = (lista, rng = Math.random) => lista[Math.floor(rng() * lista.length)];
export const baraja = (lista, rng = Math.random) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const mezcla = ([a, b], f) => a + (b - a) * f;

// ---------- cuándo se raja alguien (§1) ----------

// tirado: qué le ha salido a cada uno esta noche ('quiere', 'no' o 'hecho'); pasos: casillas de este tramo;
// tope: a cuántas salta; usado: ya se ha rajado alguien en este tramo
export const nuevoRajarse = () => ({ tirado: {}, pasos: 0, tope: 0, usado: false });

// has hecho algo (hablar, pelear, cambiar de zona...): empieza otro trayecto
export function nuevoTramo(st) { Object.assign(st, { pasos: 0, tope: 0, usado: false }); }

// una casilla más. libre: si aquí se puede (nadie al lado, lejos del borde...). Devuelve quién se raja, o null
export function pasoRajarse(st, rec, D, libre = true, rng = Math.random) {
  const G = D.reglas;
  rec.forEach((id) => { if (!st.tirado[id]) st.tirado[id] = rng() < G.prob ? 'quiere' : 'no'; });
  if (!st.tope) st.tope = Math.round(entre(G.pasos, rng));
  st.pasos++;
  if (st.usado || st.pasos < st.tope || !libre) return null;
  const id = uno(rec.filter((x) => st.tirado[x] === 'quiere' && (!G.nunca.includes(x) || G.habla.includes(x))), rng);
  if (!id) return null;
  st.tirado[id] = 'hecho';
  st.usado = true;
  return id;
}

// ---------- Ra: ¿cuál es más rápido? (§3) ----------

export const kmTxt = (km) => String(km).replace('.', ',');

// ¿pueden salir juntos? devuelve 'facil', 'dificil' o null
export function pareja(a, b, J) {
  const r = Math.max(a.km, b.km) / Math.min(a.km, b.km);
  if (r >= J.facil) return 'facil';
  if (r >= J.dificil[0] - 1e-9 && r <= J.dificil[1] + 1e-9 && ![a, b].some((x) => x.discutido || x.picado)) return 'dificil';
  return null;
}

export function preguntasRa(J, rng = Math.random) {
  const L = J.animales, usados = new Set();
  const saca = (tipo) => {
    const todas = [];
    L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (!usados.has(a.id) && !usados.has(b.id) && pareja(a, b, J) === tipo) todas.push([a, b]); }));
    // primero el animal y luego la pareja: que no salgan siempre los que más parejas tienen
    const a = uno([...new Set(todas.flat())], rng);
    const par = baraja(uno(todas.filter((p) => p.includes(a)), rng), rng);
    par.forEach((x) => usados.add(x.id));
    return { tipo, par, opciones: par.map((x) => x.nombre), ok: par[0].km > par[1].km ? 0 : 1 };
  };
  // las difíciles primero (cuesta más encontrarlas) y luego se ordenan: empieza por una fácil
  const dif = Array.from({ length: J.preguntas - J.faciles }, () => saca('dificil'));
  const fac = Array.from({ length: J.faciles }, () => saca('facil'));
  return [fac[0], ...baraja([...fac.slice(1), ...dif], rng)];
}

// ---------- Alex, Villa y Cis (§4, §5 y §10) ----------

const pregunta = (texto, ok, mal, rng, mas = {}) => { const opciones = baraja([ok, ...mal], rng); return { texto, opciones, ok: opciones.indexOf(ok), ...mas }; };

export const preguntasAlex = (J, rng = Math.random) => baraja(J.lista, rng).slice(0, J.preguntas).map((q) => pregunta(q.texto, q.ok, q.mal, rng, { deco: q.deco }));

export function preguntasVilla(J, rng = Math.random) {
  return baraja(J.rimas, rng).slice(0, J.preguntas).map(([palabra, ok, asonante, nada]) => pregunta(J.pregunta.replace('{x}', palabra), ok, [asonante, nada], rng, { palabra, asonante }));
}

// "¿cuál es de verdad?" (1 real y 2 inventados) o "¿cuál me he inventado?" (2 reales y 1 inventado), mezcladas.
// El Permatrago sale siempre, en una de las dos primeras: así da tiempo a verlo aunque la partida acabe antes
export function preguntasCis(J, rng = Math.random) {
  const re = baraja(J.reales, rng), inv = baraja(J.inventados, rng), n = J.preguntas, donde = Math.floor(rng() * 2);
  const tipos = baraja([...Array(n - 1)].map((_, i) => (i % 2 ? 'falso' : 'real')), rng);
  tipos.splice(donde, 0, 'permatrago');
  return tipos.map((t) => (t === 'real' ? pregunta(J.real, re.pop(), [inv.pop(), inv.pop()], rng, { tipo: t })
    : pregunta(J.falso, t === 'permatrago' ? J.permatrago : inv.pop(), [re.pop(), re.pop()], rng, { tipo: t })));
}

// ---------- Juan: la historia (§6) ----------

export const DATOS = ['quien', 'donde', 'cuando', 'que', 'con', 'fin'];

// { texto, datos, dichos: [claves que salen], preguntas: [{ dato, dicho }] }
export function historiaJuan(J, rng = Math.random) {
  const P = J.plantilla, datos = Object.fromEntries(DATOS.map((k) => [k, uno(J.datos[k], rng)]));
  const dichos = baraja(DATOS, rng).slice(0, J.cuenta), hay = (k) => dichos.includes(k);
  const mayus = (s) => s[0].toUpperCase() + s.slice(1);
  const trozos = [hay('donde') && datos.donde, hay('cuando') && datos.cuando].filter(Boolean);
  // "un guiri se puso a bailar", pero "a un guiri se le cayó el bocadillo"
  const quien = hay('quien') ? datos.quien : P.sinQuien, a = hay('que') && datos.que.startsWith('se le ');
  const accion = [a ? `a ${quien}`.replace(/^a el /, 'al ') : quien, hay('que') ? datos.que : P.sinQue, hay('con') && datos.con].filter(Boolean).join(' ');
  const texto = [uno(P.empieza, rng), `${mayus([...trozos, accion].join(', '))}.`, hay('fin') && P.fin.replace('{x}', datos.fin), uno(P.acaba, rng)].filter(Boolean).join(' ');
  const preguntas = baraja(DATOS, rng).slice(0, J.preguntas).map((dato) => ({ dato, texto: J.preguntasDe[dato], opciones: [J.dicho, J.pues], ok: hay(dato) ? 0 : 1, valor: datos[dato] }));
  return { texto, datos, dichos, preguntas };
}

// ---------- Gregor: la pesca (§2) ----------

// mundo: { x0, x1 } por donde cruzan (de fuera a fuera) y { y0, y1 }, las alturas
export function nuevaPesca(J, mundo, rng = Math.random) {
  const n = Math.floor(entre([J.dorado.cuantos[0], J.dorado.cuantos[1] + 1], rng));
  return {
    J, mundo, t: 0, yo: 0, el: 0, peces: [], sig: J.primero.despues, primero: true, n: 0, ev: [], fin: false,
    sigRival: J.rival.espera + J.rival.cada * entre([1 - J.rival.azar, 1 + J.rival.azar], rng), tanda: Math.round(entre(J.rival.tanda, rng)), pausa: 0,
    dorados: Array.from({ length: n }, () => entre([4, J.segundos - 6], rng)).sort((a, b) => a - b),
  };
}

export function pasoPesca(P, dt, rng = Math.random) {
  const { J, mundo: M } = P;
  if (P.fin) return;
  P.t += dt;
  const sale = (tipo, v) => {
    const dir = rng() < 0.5 ? 1 : -1;
    const pez = { k: P.n++, tipo, puntos: tipo === 'pez_dorado' ? J.dorado.puntos : J.peces[tipo].puntos, dir, v: entre(v, rng), x: dir > 0 ? M.x0 : M.x1, y: entre([M.y0, M.y1], rng) };
    P.peces.push(pez);
    P.ev.push({ t: 'sale', pez });
  };
  // el primero, despacio y para aprender
  if (P.primero) { P.primero = false; sale(J.primero.tipo, [J.primero.v, J.primero.v]); P.peces[0].y = (M.y0 * 2 + M.y1) / 3; P.peces[0].x += P.peces[0].dir * 40; }
  P.sig -= dt;
  if (P.sig <= 0) {
    P.sig += entre(J.cada, rng);
    const tipos = Object.keys(J.peces).filter((k) => k !== '_info'), total = tipos.reduce((a, k) => a + J.peces[k].peso, 0);
    let r = rng() * total;
    const tipo = tipos.find((k) => (r -= J.peces[k].peso) < 0) || tipos[0];
    sale(tipo, J.peces[tipo].v);
  }
  if (P.dorados.length && P.t >= P.dorados[0]) { P.dorados.shift(); sale('pez_dorado', J.dorado.v); }
  P.peces.forEach((p) => { p.x += p.dir * p.v * dt; });
  P.peces = P.peces.filter((p) => { const dentro = p.dir > 0 ? p.x < M.x1 : p.x > M.x0; if (!dentro) P.ev.push({ t: 'va', pez: p }); return dentro; });
  // Gregor pesca sin prisa, y cada dos o tres peces se para a contar algo (P.pausa: lo que le queda)
  P.pausa = Math.max(0, P.pausa - dt);
  P.sigRival -= dt;
  if (P.sigRival <= 0) {
    P.sigRival += J.rival.cada * entre([1 - J.rival.azar, 1 + J.rival.azar], rng);
    P.el++;
    P.ev.push({ t: 'rival' });
    if (--P.tanda <= 0) { P.tanda = Math.round(entre(J.rival.tanda, rng)); P.pausa = J.rival.pausa; P.sigRival += J.rival.pausa; P.ev.push({ t: 'pausa' }); }
  }
  if (P.t >= J.segundos) { P.t = J.segundos; P.fin = true; }
}

export function pesca(P, pez) {
  if (!P.peces.includes(pez)) return 0;
  P.peces = P.peces.filter((p) => p !== pez);
  P.yo += pez.puntos;
  return pez.puntos;
}

export const ganaPesca = (P) => P.yo > P.el; // el empate es de Gregor

// ---------- Alvarito: el Monster (§7) ----------

export function nuevoMonster(M, rng = Math.random) {
  const A = M.alvarito;
  return { M, t: 0, tragos: 0, barra: 0, parado: 0, eructos: 0, ev: [], gana: null, el: { tragos: 0, parado: 0, eructado: false, ritmo: A.ritmo * entre([1 - A.azar, 1 + A.azar], rng) } };
}

// una pulsación: un trago, si no estás eructando
export function trago(S) {
  const { M } = S;
  if (S.gana !== null || S.parado > 0) return false;
  S.tragos++;
  S.barra += M.sube;
  if (S.tragos >= M.pulsaciones) { S.gana = true; return true; }
  if (S.barra >= 1) { S.barra = 0; S.parado = M.eructo; S.eructos++; S.ev.push('eructo'); }
  return true;
}

export function pasoMonster(S, dt) {
  const { M, el } = S, A = M.alvarito;
  if (S.gana !== null) return;
  S.t += dt;
  S.barra = Math.max(0, S.barra - M.baja * dt);
  S.parado = Math.max(0, S.parado - dt);
  if (el.parado > 0) el.parado = Math.max(0, el.parado - dt);
  else {
    el.tragos += el.ritmo * dt;
    if (!el.eructado && el.tragos >= A.pulsaciones * A.eructaA) { el.eructado = true; el.parado = M.eructo; S.ev.push('eructaEl'); }
    if (el.tragos >= A.pulsaciones) S.gana = false;
  }
}

// ---------- Joseja: el bebé (§8) ----------

export function nuevoBebe(J) { return { J, t: 0, lloros: 0, hechos: 0, pide: null, limite: 0, plazo: 0, visto: 0, pausa: 0, n: 0, sig: 0.8, ev: [], fin: null }; }

export function pasoBebe(S, dt, rng = Math.random) {
  const { J } = S;
  if (S.fin !== null) return;
  if (S.pausa > 0) { S.pausa -= dt; return; }
  S.t += dt;
  if (S.t >= J.segundos) { S.fin = true; return; }
  const f = S.t / J.segundos;
  S.sig -= dt;
  if (S.pide) {
    S.limite -= dt; S.visto += dt;
    if (S.limite <= 0) llora(S);
  } else if (S.sig <= 0) {
    const trampa = rng() < J.trampa && S.hechos > 0;
    S.pide = trampa ? J.osito : uno(J.pide, rng);
    S.trampa = trampa;
    S.plazo = S.limite = S.n++ ? mezcla(J.plazo, f) : J.primera;
    S.visto = 0;
    S.sig = mezcla(J.cada, f);
    S.ev.push('pide');
  }
}

function llora(S) {
  S.lloros++;
  S.pide = null;
  S.pausa = S.J.pausa.llora;
  S.sig = Math.max(S.sig, 0.9); // un momento para coger aire
  S.ev.push('llora');
  if (S.lloros >= S.J.lloros) S.fin = false;
}

export function da(S, cosa) {
  if (!S.pide || S.fin !== null) return null;
  if (S.visto < S.J.gracia[S.n > 1 ? 1 : 0]) return null; // que dé tiempo a ver lo que pide: machacando no se falla
  if (cosa !== S.pide) { llora(S); return false; }
  S.pide = null;
  S.hechos++;
  S.pausa = S.J.pausa.feliz;
  S.sig = Math.max(S.sig, 0.35);
  S.ev.push('feliz');
  return true;
}

// ---------- Félix: despiértale (§9) ----------

export const mejorSuma = (ids, J) => ids.map((id) => J.objetos[id].valor).sort((a, b) => b - a).slice(0, J.usas).reduce((a, b) => a + b, 0);

// cuántas combinaciones de 3 llegan a despertarle
export function combinaciones(ids, J) {
  let n = 0;
  const v = ids.map((id) => J.objetos[id].valor);
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) for (let c = b + 1; c < v.length; c++) if (v[a] + v[b] + v[c] >= J.llega) n++;
  return n;
}

// 7 de los 10, siempre con alguna combinación que llegue (y sin que valga casi cualquiera)
export function sacaFelix(J, rng = Math.random) {
  for (;;) {
    const ids = baraja(Object.keys(J.objetos), rng).slice(0, J.salen);
    const n = combinaciones(ids, J);
    if (n >= J.combinaciones[0] && n <= J.combinaciones[1]) return ids;
  }
}
export const ruidoDe = (valor, J) => J.ruidos.find(([, hasta]) => valor <= hasta)[0];
