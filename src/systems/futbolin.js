// Futbolín 2 contra 2 en tiempo real (números en src/data/futbolin.json). Lógica pura, sin Phaser: la usan
// FutbolinScene y scripts/sim_futbolin.mjs.
//
// Mesa vista desde arriba, en coordenadas de la mesa (0..w, 0..h). El equipo 0 (el tuyo) defiende la portería
// de la izquierda y ataca hacia la derecha; el 1, al revés. Cada equipo tiene sus barras (portero, defensa,
// delantero) y TODAS se mueven a la vez con un solo valor, py[equipo], de -1 (arriba) a 1 (abajo): como
// cuando agarras dos barras. Golpear (kick) hace girar todas las barras del equipo un momento: si la pelota
// toca un muñeco que está girando, sale disparada hacia la portería rival; si no, rebota sin fuerza.
// Las barras del portero y la defensa son del portero del equipo; la del delantero, del delantero.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// barras de un equipo, con la x ya en la mesa (las del equipo 1 en espejo)
function buildRods(fb, team) {
  const M = fb.mesa;
  return fb.barras.map((b) => {
    const x = Math.round((team === 0 ? b.x : 1 - b.x) * M.w);
    const span = (b.munecos - 1) * b.separacion;
    // recorrido: lo que se puede mover el centro de la barra sin que un muñeco se salga de la mesa
    const travel = Math.max(0, (M.h - span) / 2 - fb.muneco.alto / 2 - 2);
    return { team, rol: b.rol, x, n: b.munecos, sep: b.separacion, travel };
  });
}

// y de cada muñeco de una barra con el mando en py
export function menY(g, rod, py) {
  const c = g.fb.mesa.h / 2 + py * rod.travel;
  return Array.from({ length: rod.n }, (_, i) => c + (i - (rod.n - 1) / 2) * rod.sep);
}

// quién juega cada barra: portero y defensa, el portero; delantero, el delantero
export const ownerOf = (g, team, rol) => (rol === 'fwd' ? g.teams[team].fwd : g.teams[team].gk);

const statOf = (fb, id) => fb.stats[id] || fb.stats._default;

// teams: [{ fwd, gk }, { fwd, gk }]; playerRole: a quién llevas tú en el equipo 0 (solo para las caras y el texto)
export function newGame(fb, teams, playerRole = 'fwd', rng = Math.random) {
  const g = {
    fb, teams, playerRole, rng,
    goals: [0, 0], over: false, winner: null,
    rods: [...buildRods(fb, 0), ...buildRods(fb, 1)],
    py: [0, 0],
    kickT: [-1e9, -1e9], // cuándo empezó el último golpe de cada equipo (ms de partido)
    kicked: new Set(), // muñecos que ya han disparado en este golpe (para no disparar dos veces)
    t: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0 },
    pause: 0, // ms parados (antes de un saque)
    last: null, // { team, rol } último en tocarla
    rastro: [], // por dónde ha pasado la pelota en los últimos atascoMs
    ai: [aiState(), aiState()],
  };
  serve(g, rng() < 0.5 ? 0 : 1);
  return g;
}

// saque desde el centro hacia el equipo `to` (el que ha encajado)
export function serve(g, to) {
  const F = g.fb.fisica, M = g.fb.mesa;
  const a = (g.rng() - 0.5) * 2 * F.saqueAngulo * Math.PI / 180;
  const dir = to === 0 ? -1 : 1;
  g.ball = { x: M.w / 2, y: M.h / 2 + (g.rng() - 0.5) * 20, vx: dir * F.saque * Math.cos(a), vy: F.saque * Math.sin(a) };
  g.pause = F.pausaSaqueMs;
  g.last = null;
  g.rastro = [];
}

export const kicking = (g, team) => g.t - g.kickT[team] < g.fb.golpe.duracionMs;

// el equipo golpea (A): si ya está girando, no hace nada
export function kick(g, team) {
  if (g.over || kicking(g, team) || g.t - g.kickT[team] < g.fb.golpe.recargaMs) return false;
  g.kickT[team] = g.t;
  for (const k of [...g.kicked]) if (k.startsWith(`${team}:`)) g.kicked.delete(k);
  return true;
}

// Un paso de física. dt en ms. Devuelve los eventos: { tipo: 'golpe' | 'rebote' | 'banda' | 'gol' | 'saque', ... }
export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  if (g.pause > 0) { g.pause -= dt; return ev; }
  // subpasos para que la pelota no atraviese los muñecos
  const F = g.fb.fisica;
  const sub = Math.max(1, Math.ceil((Math.hypot(g.ball.vx, g.ball.vy) * dt / 1000) / F.subpasoPx));
  for (let i = 0; i < sub && !g.over && g.pause <= 0; i++) substep(g, dt / sub / 1000, ev);
  // atasco: si la pelota no sale de un cuadradito en un rato, saque desde el centro
  const b = g.ball, R = g.rastro;
  if (g.pause > 0) return ev;
  R.push({ t: g.t, x: b.x, y: b.y });
  if (g.t - R[0].t < F.atascoMs) return ev;
  while (g.t - R[1].t >= F.atascoMs) R.shift();
  const ancho = (k) => Math.max(...R.map((p) => p[k])) - Math.min(...R.map((p) => p[k]));
  if (ancho('x') < F.atascoPx && ancho('y') < F.atascoPx) { serve(g, b.x < g.fb.mesa.w / 2 ? 0 : 1); ev.push({ tipo: 'saque', atasco: true }); }
  return ev;
}

function substep(g, dt, ev) {
  const fb = g.fb, F = fb.fisica, M = fb.mesa, b = g.ball, r = fb.pelota.radio;
  // rozamiento y velocidad mínima (nunca se para del todo, y siempre avanza algo hacia una portería)
  const k = Math.exp(-F.rozamiento * dt);
  b.vx *= k; b.vy *= k;
  if (Math.abs(b.vx) < F.vxMin) b.vx = (b.vx < 0 ? -1 : b.vx > 0 ? 1 : g.rng() < 0.5 ? -1 : 1) * F.vxMin;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp < F.vMin) { b.vx *= F.vMin / sp; b.vy *= F.vMin / sp; }
  if (sp > F.vMax) { b.vx *= F.vMax / sp; b.vy *= F.vMax / sp; }
  b.x += b.vx * dt; b.y += b.vy * dt;

  // bandas de arriba y abajo
  if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * F.reboteBanda; ev.push({ tipo: 'banda' }); }
  if (b.y > M.h - r) { b.y = M.h - r; b.vy = -Math.abs(b.vy) * F.reboteBanda; ev.push({ tipo: 'banda' }); }
  // fondos: portería o rebote
  const boca = Math.abs(b.y - M.h / 2) < M.porteria / 2;
  if (b.x < r || b.x > M.w - r) {
    if (boca) {
      if (b.x < -r || b.x > M.w + r) { goal(g, b.x < 0 ? 1 : 0, ev); return; }
    } else {
      b.x = clamp(b.x, r, M.w - r);
      b.vx = -b.vx * F.reboteBanda;
      b.vy += (g.rng() - 0.5) * F.azarRebote;
      ev.push({ tipo: 'banda' });
    }
  }

  // muñecos
  const hw = fb.muneco.ancho / 2, hh = fb.muneco.alto / 2;
  for (const rod of g.rods) {
    if (Math.abs(b.x - rod.x) > hw + fb.golpe.alcance + r) continue;
    const giro = kicking(g, rod.team);
    const dir = rod.team === 0 ? 1 : -1;
    const ys = menY(g, rod, g.py[rod.team]);
    for (let i = 0; i < ys.length; i++) {
      const my = ys[i], dy = b.y - my;
      if (Math.abs(dy) > hh + r) continue;
      const key = `${rod.team}:${rod.rol}:${i}`;
      // golpe: el pie barre más ancho mientras gira
      if (giro && Math.abs(b.x - rod.x) <= hw + fb.golpe.alcance + r && !g.kicked.has(key)) {
        g.kicked.add(key);
        const owner = ownerOf(g, rod.team, rod.rol);
        const st = statOf(fb, owner);
        const pot = fb.golpe.velocidad * (1 + (st.chute - 50) / 100 * fb.golpe.efectoChute) * (rod.rol === 'gk' ? fb.golpe.factorPortero : 1) * (rod.team === 1 ? fb.ia.factorChute ?? 1 : 1);
        const desvio = (st.desvio ?? fb.golpe.desvio) * Math.PI / 180;
        // el ángulo sale de dónde le da (arriba o abajo del muñeco) más un poco de azar
        const ang = clamp(dy / (hh + r), -1, 1) * fb.golpe.angulo * Math.PI / 180 + (g.rng() - 0.5) * 2 * desvio;
        b.vx = dir * pot * Math.cos(ang);
        b.vy = pot * Math.sin(ang);
        b.x = rod.x + dir * (hw + r + 1);
        g.last = { team: rod.team, rol: rod.rol };
        g.tocada = { t: g.t };
        ev.push({ tipo: 'golpe', team: rod.team, rol: rod.rol, quien: owner });
        continue;
      }
      // rebote sin fuerza contra el muñeco quieto
      if (Math.abs(b.x - rod.x) > hw + r) continue;
      const side = b.x < rod.x ? -1 : 1;
      if (Math.abs(dy) > hh) {
        // le da en la cabeza o los pies: rebota en vertical
        b.vy = Math.sign(dy) * Math.abs(b.vy) * F.reboteMuneco + Math.sign(dy) * 20;
        b.y = my + Math.sign(dy) * (hh + r);
      } else {
        b.vx = side * Math.abs(b.vx) * F.reboteMuneco;
        b.x = rod.x + side * (hw + r);
      }
      b.vy += (g.rng() - 0.5) * F.azarRebote;
      g.last = { team: rod.team, rol: rod.rol };
      ev.push({ tipo: 'rebote', team: rod.team });
    }
  }
}

function goal(g, team, ev) {
  g.goals[team]++;
  // quién la ha metido: el último de ese equipo en tocarla; si fue en propia, su delantero
  const rol = g.last && g.last.team === team ? g.last.rol : 'fwd';
  const res = { goal: true, team, shooter: ownerOf(g, team, rol), rol, propia: !!(g.last && g.last.team !== team) };
  if (team === 1) { g.vuelo ||= []; g.vuelo.push(g.t - (g.tocada?.t ?? g.t)); } // lo que has tenido para reaccionar (simulador)
  ev.push({ tipo: 'gol', ...res });
  if (g.goals[team] >= g.fb.golesParaGanar) { g.over = true; g.winner = team; return; }
  serve(g, 1 - team);
}

// ---------- IA ----------
function aiState() { return { hist: [], err: 0, errT: 0, kickRoll: 0 }; }

// Parámetros de la IA de un equipo: la base de futbolin.json ajustada por los dos que juegan
// (la defensa del portero hace que siga mejor la pelota; el chute del delantero, que golpee antes).
export function aiParams(fb, teams, team, base = fb.ia) {
  const t = teams[team];
  const d = statOf(fb, t.gk).defensa, c = statOf(fb, t.fwd).chute;
  const f = 1 - (d - 50) / 100 * fb.ia.efectoDefensa;
  return { ...base, errorPx: base.errorPx * f, reaccionMs: base.reaccionMs * f, golpeProb: clamp(base.golpeProb * (1 + (c - 50) / 100), 0, 1) };
}

// La IA mueve las barras del equipo `team` (cambia g.py[team]) y golpea cuando la tiene cerca.
// P = aiParams(...). dt en ms.
export function aiControl(g, team, dt, P) {
  const A = g.ai[team], b = g.ball, M = g.fb.mesa, rng = g.rng;
  A.hist.push({ t: g.t, x: b.x, y: b.y, vx: b.vx, vy: b.vy });
  while (A.hist.length > 2 && A.hist[1].t <= g.t - P.reaccionMs) A.hist.shift();
  const seen = A.hist[0]; // lo que "ve": la pelota de hace reaccionMs
  if ((A.errT -= dt) <= 0) { A.err = (rng() - 0.5) * 2 * P.errorPx; A.errT = P.cambioErrorMs; }
  const dir = team === 0 ? 1 : -1;
  const mine = g.rods.filter((r) => r.team === team);
  // la barra que tiene que cubrir: la siguiente por delante de la pelota según hacia dónde va
  const ahead = mine.filter((r) => (seen.vx > 0 ? r.x >= seen.x - 4 : r.x <= seen.x + 4));
  const pool = ahead.length ? ahead : mine;
  const rod = pool.reduce((a, r) => (Math.abs(r.x - seen.x) < Math.abs(a.x - seen.x) ? r : a));
  // dónde estará la pelota al llegar a esa barra (con los rebotes en las bandas)
  let ty = seen.y;
  if (Math.abs(seen.vx) > 1 && Math.sign(rod.x - seen.x) === Math.sign(seen.vx)) {
    const tt = Math.min((rod.x - seen.x) / seen.vx, P.anticipaS);
    ty = fold(seen.y + seen.vy * tt, M.h);
  }
  ty += A.err;
  // el muñeco de esa barra que llega mejor
  let best = null;
  for (let i = 0; i < rod.n; i++) {
    const rel = (i - (rod.n - 1) / 2) * rod.sep;
    const py = rod.travel ? clamp((ty - M.h / 2 - rel) / rod.travel, -1, 1) : 0;
    const miss = Math.abs(M.h / 2 + py * rod.travel + rel - ty);
    const cost = miss * 4 + Math.abs(py - g.py[team]);
    if (!best || cost < best.cost) best = { py, cost };
  }
  const maxd = P.velocidad * dt / 1000;
  g.py[team] = clamp(g.py[team] + clamp(best.py - g.py[team], -maxd, maxd), -1, 1);

  // golpear: si la pelota (la de verdad: la tiene delante de los ojos) está al alcance de un muñeco suyo
  const reach = g.fb.muneco.ancho / 2 + g.fb.golpe.alcance + g.fb.pelota.radio + P.golpeAntes;
  const near = mine.some((r) => Math.abs(b.x - r.x) <= reach && (b.x - r.x) * dir > -reach &&
    menY(g, r, g.py[team]).some((y) => Math.abs(y - b.y) <= g.fb.muneco.alto / 2 + g.fb.pelota.radio));
  if (near) {
    if (A.kickRoll === 0) A.kickRoll = rng() < P.golpeProb ? 1 : -1;
    if (A.kickRoll === 1) kick(g, team);
  } else A.kickRoll = 0;
}

// rebote en las bandas para predecir la y
function fold(y, h) {
  const p = 2 * h;
  let m = ((y % p) + p) % p;
  return m > h ? p - m : m;
}

// Comentario de gol (docs/fase4.md, sección 4; frases en banter.json → futbolin). res: el evento 'gol'
// ({ goal, team, shooter }). Devuelve { who, to, text } o null. Si encajan varias, una al azar.
export function goalBanter(m, res, B, rng = Math.random) {
  if (!res.goal || !B) return null;
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const scoring = m.teams[res.team], conceding = m.teams[1 - res.team];
  const rivals = [conceding.gk, conceding.fwd];
  const others = [scoring.fwd, scoring.gk, ...rivals].filter((c) => c !== res.shooter);
  const opts = [];
  // Juan y Villa: lo suelta alguien del equipo rival
  if (res.shooter === 'juan' && B.golJuan) opts.push({ who: pick(rivals), text: pick(B.golJuan) });
  if (res.shooter === 'villa' && B.golVilla) opts.push({ who: pick(rivals), text: pick(B.golVilla) });
  // Cis: alguien, riéndose
  if (res.shooter === 'cis' && B.golCis) opts.push({ who: pick(others), text: pick(B.golCis) });
  // los que encajan y no lo aceptan: primero el portero, si no el delantero
  const P = B.encajaPotra;
  if (P) {
    const who = rivals.find((c) => P.who.includes(c));
    if (who) opts.push({ who, text: pick(P.lines) });
  }
  if (!opts.length) return null;
  return { ...pick(opts), to: res.shooter };
}

// Partido entero sin pantalla (simulador): el equipo 0 con la IA `P0` (un jugador de mentira) y el 1 con la
// suya. Devuelve la partida al acabar (o al pasar maxMs).
export function playSim(fb, teams, P0, rng = Math.random, maxMs = 15 * 60 * 1000, base = fb.ia) {
  const g = newGame(fb, teams, 'fwd', rng);
  const P1 = aiParams(fb, teams, 1, base);
  const dt = 1000 / 60;
  while (!g.over && g.t < maxMs) {
    aiControl(g, 0, dt, P0);
    aiControl(g, 1, dt, P1);
    step(g, dt);
  }
  return g;
}
