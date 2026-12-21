// Futbolín 2 contra 2 (docs/minijuegos.md, sección 2). Lógica pura: la usan FutbolinScene y el simulador.
// Equipo 0 = el tuyo, equipo 1 = el rival. Cada equipo tiene delantero (fwd) y portero (gk).
// gol% = chute + timing - (defensa del portero - 40) * 0,5 - parada, entre min y max. Juan chuta con su % fijo.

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

export function goalChance(fb, shooter, keeper, timing, parada) {
  const s = fb.stats[shooter], k = fb.stats[keeper], F = fb.formula;
  if (s.fijo) return s.chute;
  const p = s.chute + F.timing[timing] - (k.defensa - 40) * 0.5 - F.paradaJugador[parada];
  return Math.max(F.min, Math.min(F.max, Math.round(p)));
}

// teams: [{ fwd, gk }, { fwd, gk }]; playerRole: 'fwd' | 'gk' (tu sitio en el equipo 0)
export function newMatch(fb, teams, playerRole = 'fwd', rng = Math.random) {
  const first = rng() < 0.5 ? 0 : 1;
  return {
    fb, teams, playerRole, rng,
    goals: [0, 0], ball: 1, golden: false, shots: 0,
    firstPoss: first, poss: first,
    over: false, winner: null, free: false,
  };
}

// ¿Le toca al jugador pulsar? 'shoot' (chutas tú), 'save' (paras tú) o null (lo hace la máquina)
export function playerInput(m) {
  if (m.over) return null;
  if (m.poss === 0 && m.playerRole === 'fwd') return 'shoot';
  if (m.poss === 1 && m.playerRole === 'gk' && !m.free) return 'save';
  return null;
}

export const shooterOf = (m) => m.teams[m.poss].fwd;
export const keeperOf = (m) => m.teams[1 - m.poss].gk;

function nextBall(m) {
  m.shots = 0;
  m.free = false;
  const { golesParaGanar, bolas } = m.fb;
  const [a, b] = m.goals;
  if (a >= golesParaGanar || b >= golesParaGanar) { m.over = true; m.winner = a > b ? 0 : 1; return; }
  if (m.golden && a !== b) { m.over = true; m.winner = a > b ? 0 : 1; return; }
  if (m.ball >= bolas) {
    // se han perdido bolas y nadie llega a 4: gana el que va por delante; si hay empate, bola de oro
    if (a !== b) { m.over = true; m.winner = a > b ? 0 : 1; return; }
    m.golden = true;
  }
  m.ball++;
  m.poss = (m.firstPoss + m.ball - 1) % 2; // la posesión inicial se alterna en cada bola
}

// Un chute. timing y parada: 'perfecto' | 'bien' | 'mal' (si no se dan, los pone la máquina).
// Devuelve { goal, chance, shooter, keeper, timing, parada, lost, line }.
export function shoot(m, opt = {}) {
  const fb = m.fb, L = fb.lines, rng = m.rng;
  const shooter = shooterOf(m), keeper = keeperOf(m);
  const timing = opt.timing || aiTiming(fb, rng);
  const parada = m.free ? 'mal' : opt.parada || aiTiming(fb, rng);
  const chance = goalChance(fb, shooter, keeper, timing, parada);
  const goal = rng() * 100 < chance;
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const team = m.poss;
  let line;
  if (goal) {
    line = shooter === 'juan' ? pick(L.golJuan) : pick(L.gol);
    m.goals[team]++;
    nextBall(m);
    return { goal, chance, shooter, keeper, timing, parada, team, line };
  }
  if (shooter === 'javi') line = L.javiFallo;
  else if (shooter === 'felix') line = L.felixFallo;
  else line = parada === 'perfecto' || rng() < 0.5 ? pick(L.parada) : pick(L.fallo);
  // rebote: la bola pasa al otro equipo; como mucho chutesPorBola chutes por bola
  m.shots++;
  m.free = false;
  let lost = false;
  if (m.shots >= fb.chutesPorBola) { lost = true; nextBall(m); } else m.poss = 1 - m.poss;
  return { goal, chance, shooter, keeper, timing, parada, team, line, lost };
}

// Molinillo del jugador: falta. Si chutabas tú, la bola pasa al rival; si parabas, tiro libre para ellos.
export function molinillo(m) {
  m.shots++;
  if (m.poss === 0) m.poss = 1;
  m.free = true;
  return { line: m.fb.molinillo.line };
}

// Partido entero con la máquina en todo (para el simulador).
export function playAIMatch(fb, teams, rng = Math.random) {
  const m = newMatch(fb, teams, 'fwd', rng);
  for (let i = 0; i < 500 && !m.over; i++) shoot(m, { timing: aiTiming(fb, rng), parada: aiTiming(fb, rng) });
  return m;
}
