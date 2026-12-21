// Futbolín 2 contra 2 (docs/fase3.md, sección 5; números en src/data/futbolin.json). Lógica pura: la usan
// FutbolinScene y el simulador. Equipo 0 = el tuyo, 1 = el rival; cada uno con delantero (fwd) y portero (gk).
//
// Flujo de cada bola (igual para los dos equipos):
//   - saca el portero (al azar en la primera bola; luego, el del equipo que ha encajado): chuta o pasa.
//   - el delantero chuta: si marca, +1; si falla, la bola es del portero rival, que solo puede chutar.
//   - el portero chuta (con la mitad de su chute): si marca, +2; si falla, la bola es del portero rival, que solo puede chutar.
//   - el portero pasa: llega el 75% y chuta su delantero; si no, la bola es del delantero rival, que chuta.
// Cada bola acaba con un gol. 7 bolas y gana quien llegue a 4 (siempre hay ganador).
// gol% = chute + timing - (defensa del portero - 40) * 0,5 - parada, entre min y max.

const pickW = (weights, rng) => {
  let r = rng() * Object.values(weights).reduce((a, b) => a + b, 0);
  for (const [k, w] of Object.entries(weights)) { r -= w; if (r <= 0) return k; }
  return Object.keys(weights)[0];
};

// qué timing sale al parar la barra en la posición p (0..1, el centro es 0,5)
export function timingAt(fb, p) {
  const d = Math.abs(p - 0.5) * 2;
  return d <= fb.barra.perfecto ? 'perfecto' : d <= fb.barra.bien ? 'bien' : 'mal';
}

export const aiTiming = (fb, rng = Math.random) => pickW(fb.barra.aiTiming, rng);

// role: 'fwd' o 'gk' del que chuta
export function goalChance(fb, shooter, role, keeper, timing, parada) {
  const s = fb.stats[shooter], k = fb.stats[keeper], F = fb.formula;
  if (s.fijo) return role === 'gk' ? fb.portero.juanFijo : s.chute;
  const chute = role === 'gk' ? s.chute * fb.portero.factor : s.chute;
  const p = chute + F.timing[timing] - (k.defensa - 40) * 0.5 - F.paradaJugador[parada];
  return Math.max(F.min, Math.min(F.max, Math.round(p)));
}

// teams: [{ fwd, gk }, { fwd, gk }]; playerRole: 'fwd' | 'gk' (a quién llevas tú en el equipo 0)
export function newMatch(fb, teams, playerRole = 'fwd', rng = Math.random) {
  const m = {
    fb, teams, playerRole, rng,
    goals: [0, 0], ball: 1,
    poss: null, // { team, role, canPass }
    over: false, winner: null, free: false,
  };
  m.poss = { team: rng() < 0.5 ? 0 : 1, role: 'gk', canPass: true };
  return m;
}

export const holderOf = (m) => m.teams[m.poss.team][m.poss.role];
export const keeperOf = (m) => m.teams[1 - m.poss.team].gk;
const isPlayer = (m, team, role) => team === 0 && role === m.playerRole;

// ¿Qué tiene que hacer el jugador ahora? 'choose' (eres portero y puedes chutar o pasar), 'shoot' (chutas tú),
// 'save' (te chutan y eres el portero) o null (lo hace la máquina)
export function playerInput(m) {
  if (m.over) return null;
  const { team, role, canPass } = m.poss;
  if (isPlayer(m, team, role)) return role === 'gk' && canPass ? 'choose' : 'shoot';
  // al rival con la bola en su portero primero le toca decidir si pasa (eso lo hace la máquina)
  if (team === 1 && m.playerRole === 'gk' && !m.free && !(role === 'gk' && canPass)) return 'save';
  return null;
}

// La máquina con la bola en su portero: ¿pasa?
export function aiPasses(m) {
  return m.poss.role === 'gk' && m.poss.canPass && m.rng() < m.fb.pase.aiPasa;
}

function nextBall(m, scoredTeam) {
  const lim = m.fb.golesParaGanar;
  const [a, b] = m.goals;
  if (a >= lim || b >= lim || m.ball >= m.fb.bolas) { m.over = true; m.winner = a > b ? 0 : 1; return; }
  m.ball++;
  m.free = false;
  m.poss = { team: 1 - scoredTeam, role: 'gk', canPass: true }; // saca el portero del que ha encajado
}

// El portero pasa a su delantero. Devuelve { ok, from, to } (ids).
export function pass(m) {
  const fb = m.fb;
  const { team } = m.poss;
  const from = m.teams[team].gk;
  const ok = m.rng() < fb.pase.prob;
  const nt = ok ? team : 1 - team;
  const to = m.teams[nt].fwd;
  m.poss = { team: nt, role: 'fwd', canPass: false };
  return { ok, from, to };
}

// Un chute del que tiene la bola. timing y parada: 'perfecto' | 'bien' | 'mal' (si no se dan, los pone la máquina).
export function shoot(m, opt = {}) {
  const fb = m.fb, L = fb.lines, rng = m.rng;
  const { team, role } = m.poss;
  const shooter = holderOf(m), keeper = keeperOf(m);
  const timing = opt.timing || aiTiming(fb, rng);
  const parada = m.free ? 'mal' : opt.parada || aiTiming(fb, rng);
  const chance = goalChance(fb, shooter, role, keeper, timing, parada);
  const goal = rng() * 100 < chance;
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  m.free = false;
  let line;
  if (goal) {
    const n = role === 'gk' ? fb.portero.golPortero : 1;
    line = role === 'gk' ? fb.ui.doubleGoal : shooter === 'juan' ? pick(L.golJuan) : pick(L.gol);
    m.goals[team] += n;
    nextBall(m, team);
    return { goal, n, chance, shooter, role, keeper, timing, parada, team, line };
  }
  if (shooter === 'javi') line = L.javiFallo;
  else if (shooter === 'felix') line = L.felixFallo;
  else line = parada === 'perfecto' || rng() < 0.5 ? pick(L.parada) : pick(L.fallo);
  // si falla, la bola es del portero rival, que solo puede chutar
  m.poss = { team: 1 - team, role: 'gk', canPass: false };
  return { goal, chance, shooter, role, keeper, timing, parada, team, line };
}

// Molinillo del jugador: falta. Si chutabas tú, la bola es del portero rival (que puede chutar o pasar);
// si parabas, el rival chuta sin parada.
export function molinillo(m) {
  if (m.poss.team === 0) m.poss = { team: 1, role: 'gk', canPass: true };
  else m.free = true;
  return { line: m.fb.molinillo.line };
}

// Partido entero con la máquina en todo (para el simulador).
export function playAIMatch(fb, teams, rng = Math.random) {
  const m = newMatch(fb, teams, 'fwd', rng);
  for (let i = 0; i < 2000 && !m.over; i++) {
    if (aiPasses(m)) pass(m);
    else shoot(m, { timing: aiTiming(fb, rng), parada: aiTiming(fb, rng) });
  }
  return m;
}

// Comentario de gol (docs/fase4.md, sección 4; frases en banter.json → futbolin). res es lo que devuelve shoot.
// Devuelve { who, to, text } o null. Si encajan varias, una al azar.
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
