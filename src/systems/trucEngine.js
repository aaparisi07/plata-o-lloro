// Truc valenciano (docs/minijuegos.md y src/data/truc.json), sin Phaser: lo usan TrucScene y scripts/simulate.mjs.
//
// Mesa: n = 4 (2 contra 2) o n = 2 (1 contra 1, la trampa de Cis). Asiento 0 = el jugador (abajo);
// en 2 contra 2 el 1 está a su derecha, el 2 enfrente (compañero) y el 3 a la izquierda. Pareja = asiento % 2.
// El mà rota en sentido antihorario: 0 -> 1 -> 2 -> 3.
//
// Las reglas "forced" de cada personaje (truc.json > ai) se aplican SIEMPRE, lleve el personaje la IA o el jugador:
// options() devuelve qué botones están activos, cuáles son obligados y la frase cuando algo se bloquea,
// y tanto la IA (decide) como la escena solo pueden hacer lo que options() deja.

const TRUC_KEYS = ['truc', 'retruc', 'quatreVal', 'jocFora'];
const BETS = ['envido', 'torno', 'falta', 'truc'];

export const teamOf = (seat) => seat % 2;
const next = (g, seat) => (seat + 1) % g.n;

// ---------- cartas ----------

export const cardLabel = (card) => (card.rank === 1 ? 'AS' : String(card.rank));
export const cardName = (card) => card.name || `${card.rank} de ${card.suit}`;
export const handPower = (cards) => cards.reduce((s, c) => s + c.power, 0);

// Envit: dos del mismo palo ligan (números + 20, el as vale 1); si no, la carta más alta por número.
export function envitOf(cards, truc) {
  let best = Math.max(...cards.map((c) => c.rank));
  const bySuit = {};
  cards.forEach((c) => { (bySuit[c.suit] = bySuit[c.suit] || []).push(c.rank); });
  Object.values(bySuit).forEach((ranks) => {
    if (ranks.length < 2) return;
    ranks.sort((a, b) => b - a);
    best = Math.max(best, ranks[0] + ranks[1] + truc.rules.envitBonusLigado);
  });
  return best;
}

// Seña según la mejor carta y el envit (truc.json > senyes)
export function trueSenyas(cards, truc) {
  const top = Math.max(...cards.map((c) => c.power));
  const bestCard = cards.find((c) => c.power === top);
  let card = 'cec';
  if (bestCard.power >= 11) card = `${bestCard.rank}${bestCard.suit}`;
  else if (bestCard.rank === 3) card = 'tres';
  const e = envitOf(cards, truc);
  const envit = e === 33 ? '33' : e >= 30 ? 'envit' : null;
  return { card, envit };
}
// Fuerza que se le supone a una seña de carta (para que la IA tenga en cuenta a su compañero)
const SENYA_POWER = { '1espadas': 14, '1bastos': 13, '7espadas': 12, '7oros': 11, tres: 10, cec: 5 };

// ---------- personalidades ----------

export function profile(truc, char) {
  const ai = truc.ai;
  const base = ai.base;
  if (truc.noSaben.includes(char)) return { ...base, ...ai.noSaben, char, noSabe: true, line: null };
  return { ...base, bluff: base.bluff, ...(ai[char] || {}), char };
}

// ---------- partida ----------

// chars: un id por asiento. opts: { rng, mano, singleHand }
export function newGame(truc, chars, opts = {}) {
  const g = {
    truc, chars, n: chars.length,
    rng: opts.rng || Math.random,
    singleHand: !!opts.singleHand,
    camas: [0, 0], piedras: [0, 0],
    mano: opts.mano ?? Math.floor((opts.rng || Math.random)() * chars.length),
    over: false, winner: null, jocFora: false, ninos: null,
    handNo: 0, log: [],
    events: [], // lo que la escena enseña en globos: cantos, bazas, envits (el simulador no los usa)
    profiles: chars.map((c) => profile(truc, c)),
  };
  startHand(g);
  return g;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Cis: un 60% de sus manos se reparten buenas (una pieza o un envit de 30 o más).
const cisGood = (cards, truc) => cards.some((c) => c.power >= 11) || envitOf(cards, truc) >= 30;

function deal(g) {
  const { truc, rng } = g;
  const cisSeat = g.chars.indexOf('cis');
  const want = cisSeat >= 0 ? rng() < g.profiles[cisSeat].goodHandProb : null;
  let hands;
  for (let tries = 0; tries < 200; tries++) {
    let deck = shuffle(truc.deck.map((c, i) => ({ ...c, id: i })), rng);
    // trampa pillada: la mano siguiente al jugador le tocan tres cuatros
    let fours = null;
    if (g.penalty) {
      fours = deck.filter((c) => c.rank === 4).slice(0, 3);
      deck = deck.filter((c) => !fours.includes(c));
    }
    hands = g.chars.map((_, s) => deck.slice(s * 3, s * 3 + 3));
    if (fours) hands = [fours, ...hands.slice(0, g.n - 1)];
    if (want === null || cisGood(hands[cisSeat], truc) === want) break;
  }
  g.penalty = false;
  return hands;
}

export function startHand(g) {
  const { truc } = g;
  const hands = deal(g);
  const h = {
    cards: hands.map((c) => c.slice()),
    dealt: hands,
    power: hands.map(handPower),
    envitVal: hands.map((c) => envitOf(c, truc)),
    table: [], // baza en juego: [{ seat, card }]
    results: [], // por baza: 0, 1 o 'P' (parda)
    bazaLog: [],
    leader: g.mano, turn: g.mano,
    firstPlayed: Array(g.n).fill(false),
    envit: { state: 'open', seq: null, caller: null, responder: null },
    truc: { level: 0, accepted: 0, pending: false, caller: null, responder: null, raiseTeam: null },
    bets: Array(g.n).fill(0), // subidas de cada uno (Gregor: máximo 1)
    bluffed: Array(g.n).fill(false),
    senyas: hands.map((c) => trueSenyas(c, truc)), // la seña real de cada uno
    sent: Array(g.n).fill(null), // la seña que ha hecho cada uno a su compañero (puede ser falsa)
    spied: Array(g.n).fill(false), // señas rivales pilladas por el jugador
    lie: hands.map(() => null), // Ra: { pending, weak, firstChanceUsed }
    stones: [0, 0], // piedras ganadas en esta mano (para la trampa de Cis)
    done: false, summary: [],
  };
  g.hand = h;
  g.handNo++;
  g.profiles.forEach((p, s) => {
    if (p.forced === 'mentiraCadaMano') {
      const base = truc.ai.base;
      h.lie[s] = { pending: true, weak: h.power[s] < base.trucMinPower && h.envitVal[s] < base.envitMin, firstChanceUsed: false };
    }
  });
  if (g.n === 4) {
    // las IAs hacen su seña al compañero; el jugador la hace con el botón SEÑA
    for (let s = 1; s < g.n; s++) h.sent[s] = aiSenya(g, s);
    const prob = truc.senyes.espiarProb;
    [1, 3].forEach((s) => { h.spied[s] = g.rng() < prob; });
  }
}

// Seña que hace la IA: la real; Ra con buena mano a veces miente con una falsa (y así cumple su mentira)
function aiSenya(g, s) {
  const h = g.hand;
  const p = g.profiles[s];
  const real = h.senyas[s];
  if (p.forced === 'mentiraCadaMano' && h.lie[s] && !h.lie[s].weak && g.rng() < 0.5) {
    h.lie[s].pending = false;
    return { card: h.power[s] >= 30 ? 'cec' : '1espadas', envit: null, fake: true };
  }
  return { ...real, fake: false };
}

// Quién contesta una apuesta de la pareja contraria.
// - En la pareja del jugador contesta SIEMPRE él (docs/fase4.md, sección 3.3); su compañero solo aconseja.
// - En una pareja de la máquina contesta el que lleva mejor mano, pero si a uno su regla le obliga, contesta ese.
function obligedToAccept(g, seat, kind) {
  const h = g.hand;
  const slot = kind === 'envit' ? h.envit : h.truc;
  const prev = slot.responder;
  slot.responder = seat;
  const o = options(g, seat);
  slot.responder = prev;
  return o.mode === kind && o.actions.some((a) => a.type === 'noquiero') && !o.actions.find((a) => a.type === 'noquiero').enabled;
}

function pickResponder(g, team, kind) {
  if (g.n === 2) return team === 0 ? 0 : 1;
  const h = g.hand;
  const [a, b] = team === 0 ? [0, 2] : [1, 3];
  if (team === 0) return 0;
  // si uno tiene que envidar antes de contestar al truc (Alex y Alvarito cuando ligan), contesta ese
  if (kind === 'truc') {
    const envida = [a, b].find((s) => {
      const prev = h.truc.responder;
      h.truc.responder = s;
      const o = options(g, s);
      h.truc.responder = prev;
      return o.mode === 'truc' && o.actions.some((x) => x.type === 'envido' && x.forced);
    });
    if (envida !== undefined) return envida;
  }
  const fa = obligedToAccept(g, a, kind), fb = obligedToAccept(g, b, kind);
  if (fa !== fb) return fa ? a : b;
  const val = (s) => (kind === 'envit' ? h.envitVal[s] : h.power[s]);
  return val(a) >= val(b) ? a : b;
}

// quién tiene que decidir ahora
export function actor(g) {
  const h = g.hand;
  if (h.envit.state === 'pending') return h.envit.responder;
  if (h.truc.pending) return h.truc.responder;
  return h.turn;
}

// ---------- qué se puede hacer (con las reglas forced) ----------

function envitOpenFor(h, seat) {
  return h.envit.state === 'open' && !h.firstPlayed[seat] && h.truc.accepted === 0;
}
// "El envit va antes": si te trucan en la primera baza y nadie ha envidado, puedes envidar antes de contestar,
// aunque ya hayas tirado tu carta (subir el truc es quererlo: entonces ya no hay envit)
const envitAntesDelTruc = (h) => h.envit.state === 'open' && h.results.length === 0 && h.truc.accepted === 0;

// Devuelve { seat, mode, cardsEnabled, randomCard, actions: [{ type, level?, enabled, forced, reason }], lines, thinkMs, liePending }
export function options(g, seat) {
  const h = g.hand;
  const p = g.profiles[seat];
  const team = teamOf(seat);
  const acts = [];
  const add = (type, extra = {}) => acts.push({ type, enabled: true, forced: false, reason: null, ...extra });
  let mode = 'turn';
  let cardsEnabled = false;

  if (h.envit.state === 'pending' && h.envit.responder === seat) {
    mode = 'envit';
    add('quiero'); add('noquiero');
    if (h.envit.seq === 'envido') { add('torno'); add('falta'); }
    if (h.envit.seq === 'torno' || h.envit.seq === 'tornoDirecto') add('falta');
  } else if (h.truc.pending && h.truc.responder === seat) {
    mode = 'truc';
    add('quiero'); add('noquiero');
    if (h.truc.level < 4) add('truc', { level: h.truc.level + 1 });
    if (envitAntesDelTruc(h)) { add('envido'); add('torno'); add('falta'); }
  } else if (h.turn === seat && !h.done) {
    cardsEnabled = true;
    if (envitOpenFor(h, seat)) { add('envido'); add('falta'); }
    if (h.truc.level === 0) add('truc', { level: 1 });
    else if (h.truc.level < 4 && h.truc.raiseTeam === team) add('truc', { level: h.truc.level + 1 });
  }

  const o = { seat, mode, cardsEnabled, randomCard: false, actions: acts, lines: [], thinkMs: p.thinkMs, liePending: false };
  if (g.n === 4 && !h.firstPlayed[seat] && !h.sent[seat] && h.turn === seat && mode === 'turn') o.canSenya = true;
  applyForced(g, seat, o);
  return o;
}

const isBet = (a) => BETS.includes(a.type);

function block(o, pred, line) {
  let any = false;
  o.actions.forEach((a) => { if (a.enabled && pred(a)) { a.enabled = false; a.reason = line; any = true; } });
  return any;
}

function applyForced(g, seat, o) {
  const h = g.hand;
  const p = g.profiles[seat];
  const line = p.line || g.truc.ui.blockedDefault;
  const say = (l) => { if (l && !o.lines.includes(l)) o.lines.push(l); };
  const first = !h.firstPlayed[seat];

  switch (p.forced) {
    case 'envitSiLiga': {
      // Alex y Alvarito: si ligan, en su primer turno (o si les trucan antes de que haya envit) solo ENVIDO; si el rival envida, NO QUIERO bloqueado
      const liga = h.envitVal[seat] >= 24;
      if (!liga) break;
      if (o.mode === 'envit' && block(o, (a) => a.type === 'noquiero', line)) say(line);
      const env = o.actions.find((a) => a.type === 'envido' && a.enabled);
      if ((first || o.mode === 'truc') && env && h.envit.state === 'open') {
        block(o, (a) => a.type !== 'envido', line);
        env.forced = true;
        if (o.cardsEnabled) { o.cardsEnabled = false; }
        say(line);
      }
      break;
    }
    case 'trucSiempre': {
      // Villa y Javi: en su primer turno de carta, TRUQUE obligado (pueden envidar antes); si les trucan, NO QUIERO bloqueado
      if (o.mode === 'truc' && block(o, (a) => a.type === 'noquiero', line)) say(line);
      const tr = o.actions.find((a) => a.type === 'truc' && a.level === 1 && a.enabled);
      if (o.mode === 'turn' && first && tr) {
        tr.forced = true;
        o.cardsEnabled = false;
        say(line);
      }
      break;
    }
    case 'nuncaMiente': {
      // Cis: envida solo con 30 o más y truca solo con buena mano
      if (h.envitVal[seat] < p.envitMin) block(o, (a) => ['envido', 'torno', 'falta'].includes(a.type), line);
      if (h.power[seat] < p.trucMinPower) block(o, (a) => a.type === 'truc', line);
      break;
    }
    case 'calma': {
      // Gregor: como mucho una subida por mano
      if (h.bets[seat] >= p.maxSubidas && block(o, isBet, line)) say(line);
      break;
    }
    case 'mentiraCadaMano': {
      const lie = h.lie[seat];
      if (!lie || !lie.pending) break;
      o.liePending = true;
      const bets = o.actions.filter((a) => isBet(a) && a.enabled);
      if (lie.weak) {
        // con mano floja: apostar algo antes de tirar la última carta
        if (o.mode === 'turn' && h.cards[seat].length === 1 && bets.length) {
          o.cardsEnabled = false;
          bets.forEach((a) => { a.forced = true; });
          say(line);
        }
      } else if (bets.length) {
        // con mano buena: seña falsa o pasar en su primera ocasión de apostar
        block(o, isBet, line);
        o.raPass = true;
        say(line);
      }
      break;
    }
    case 'cartaAleatoria':
      o.randomCard = true;
      break;
    default:
  }
  // si al final no queda nada que hacer, se deja tirar carta (no puede quedarse bloqueado)
  if (o.mode === 'turn' && !o.cardsEnabled && !o.actions.some((a) => a.enabled)) o.cardsEnabled = true;
}

// ---------- aplicar ----------

const name = (g, s) => g.charNames?.[s] || g.chars[s].toUpperCase();
const ui = (g) => g.truc.ui;
const fmt = (str, v) => str.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
function log(g, str, v = {}) { g.log.push(fmt(str, v)); }

export function senya(g, seat, key, envitKey = null) {
  const h = g.hand;
  const real = h.senyas[seat];
  const fake = key !== real.card || envitKey !== real.envit;
  h.sent[seat] = { card: key, envit: envitKey, fake };
  const lie = h.lie[seat];
  if (lie && fake) lie.pending = false;
}

// action: { type: 'card', index } | { type: 'card', random: true } | { type: 'envido' | 'torno' | 'falta' | 'truc' | 'quiero' | 'noquiero' }
export function apply(g, seat, action) {
  const h = g.hand;
  if (h.done || g.over) return false;
  const o = options(g, seat);
  if (action.type === 'card') {
    if (!o.cardsEnabled) return false;
    let i = action.index;
    if (o.randomCard || action.random) i = Math.floor(g.rng() * h.cards[seat].length);
    if (i === undefined || !h.cards[seat][i]) return false;
    afterDecision(g, seat, o, action);
    playCard(g, seat, i);
    return true;
  }
  const a = o.actions.find((x) => x.type === action.type && x.enabled);
  if (!a) return false;
  afterDecision(g, seat, o, action);
  const U = ui(g).says;
  const team = teamOf(seat);
  if (isBet(a)) { h.bets[seat]++; if (g.profiles[seat].forced === 'mentiraCadaMano' && h.lie[seat]?.weak) h.bluffed[seat] = true; }
  switch (a.type) {
    case 'envido':
    case 'falta':
    case 'torno': {
      const prev = h.envit.state === 'pending' ? h.envit.seq : null;
      let seq = a.type;
      if (a.type === 'falta') seq = prev?.startsWith('torno') ? 'faltaTrasTorno' : prev === 'envido' ? 'faltaTrasEnvido' : 'faltaDirecta';
      if (a.type === 'torno' && !prev) seq = 'tornoDirecto'; // para contestar a un truc: vale 4, y 1 si no se quiere
      Object.assign(h.envit, { state: 'pending', seq, caller: seat, responder: null });
      h.envit.responder = pickResponder(g, 1 - team, 'envit');
      log(g, a.type === 'falta' ? U.falta : U[a.type], { name: name(g, seat) });
      g.events.push({ type: 'canto', seat, key: a.type, to: h.envit.responder });
      break;
    }
    case 'truc': {
      if (h.truc.pending) { h.truc.accepted = h.truc.level; if (h.envit.state === 'open') h.envit.state = 'closed'; } // subir es aceptar lo anterior
      Object.assign(h.truc, { level: a.level, pending: true, caller: seat, responder: null });
      h.truc.responder = pickResponder(g, 1 - team, 'truc');
      log(g, U.truc[a.level - 1], { name: name(g, seat) });
      g.events.push({ type: 'canto', seat, key: 'truc', level: a.level, to: h.truc.responder });
      break;
    }
    case 'quiero':
    case 'noquiero': {
      const yes = a.type === 'quiero';
      log(g, U[a.type], { name: name(g, seat) });
      g.events.push({ type: 'canto', seat, key: a.type, to: o.mode === 'envit' ? h.envit.caller : h.truc.caller });
      if (o.mode === 'envit') {
        h.envit.state = yes ? 'accepted' : 'rejected';
        h.envit.responder = null;
      } else {
        if (yes) {
          h.truc.accepted = h.truc.level;
          h.truc.pending = false;
          h.truc.raiseTeam = team; // solo puede subir la pareja que acaba de recibir la apuesta
          if (h.envit.state === 'open') h.envit.state = 'closed';
        } else {
          h.truc.pending = false;
          h.truc.rejected = true;
          endHand(g, teamOf(h.truc.caller));
        }
      }
      break;
    }
    default:
  }
  return true;
}

// lo que hay que apuntar tras cualquier decisión (Ra: pasar en su primera ocasión también es mentir)
function afterDecision(g, seat, o, action) {
  const lie = g.hand.lie[seat];
  if (!lie || !lie.pending) return;
  if (BETS.includes(action.type)) lie.pending = false;
  else if (o.raPass) lie.pending = false;
}

function playCard(g, seat, i) {
  const h = g.hand;
  const [card] = h.cards[seat].splice(i, 1);
  h.firstPlayed[seat] = true;
  h.table.push({ seat, card });
  log(g, ui(g).plays, { name: name(g, seat), card: cardName(card) });
  // si ya ha tirado todo el mundo su primera carta sin envidar, el envit se cierra
  if (h.envit.state === 'open' && h.firstPlayed.every(Boolean)) h.envit.state = 'closed';
  if (h.table.length < g.n) { h.turn = next(g, seat); return; }
  // se resuelve la baza
  const top = Math.max(...h.table.map((t) => t.card.power));
  const tops = h.table.filter((t) => t.card.power === top);
  const teams = new Set(tops.map((t) => teamOf(t.seat)));
  const r = teams.size === 1 ? teamOf(tops[0].seat) : 'P';
  h.results.push(r);
  h.bazaLog.push(h.table.slice());
  h.leader = tops[0].seat;
  g.events.push({ type: 'baza', winner: r === 'P' ? null : tops[0].seat, plays: h.table.slice() });
  h.table = [];
  log(g, r === 'P' ? g.truc.lines.parda : ui(g).baza, { team: ui(g).teams[r] });
  const w = bazaWinner(g);
  if (w !== null) endHand(g, w);
  else h.turn = h.leader;
}

// Ganador de la mano por bazas (1.3), o null si hay que seguir
function bazaWinner(g) {
  const r = g.hand.results;
  const manoTeam = teamOf(g.mano);
  if (r.length === 2) {
    const [a, b] = r;
    if (a !== 'P' && (b === a || b === 'P')) return a;
    if (a === 'P' && b !== 'P') return b;
    return null;
  }
  if (r.length === 3) {
    const [a, b, c] = r;
    if (a === 'P' && b === 'P') return c === 'P' ? manoTeam : c;
    if (c === 'P') return a !== 'P' ? a : b;
    return c;
  }
  return null;
}

function addStones(g, team, n) {
  if (g.over || n <= 0) return false;
  const h = g.hand;
  h.stones[team] += n;
  if (g.singleHand) return false;
  g.piedras[team] += n;
  if (g.piedras[team] >= g.truc.rules.piedrasPorCama) {
    g.camas[team]++;
    log(g, ui(g).cama, { team: ui(g).teams[team] });
    if (g.camas[0] + g.camas[1] === 1) {
      // la pareja que pierde la primera cama
      g.ninos = 1 - team;
      log(g, `${ui(g).teams[1 - team]}: ${g.truc.lines.primeraCama}`);
    }
    g.piedras = [0, 0]; // lo que sobra no pasa a la siguiente cama
    if (g.camas[team] >= g.truc.rules.camasParaGanar) { g.over = true; g.winner = team; }
    return true;
  }
  return false;
}

function stonesFor(g, entry) {
  if (entry === 'falta') return g.truc.rules.piedrasPorCama - Math.max(...g.piedras);
  return entry;
}

function endHand(g, trucWinner) {
  const h = g.hand;
  const { truc } = g;
  const U = ui(g);
  h.done = true;
  h.trucWinner = trucWinner;
  let closed = false;
  // 1) el envit (se cuenta al final, enseñando las cartas)
  if (h.envit.state === 'accepted') {
    const best = Math.max(...h.envitVal);
    let s = g.mano;
    for (let k = 0; k < g.n; k++, s = next(g, s)) if (h.envitVal[s] === best) break; // empate: el más cercano al mà
    log(g, U.envitShow, { name: name(g, s), n: best });
    const n = stonesFor(g, truc.rules.envit[h.envit.seq].quiero);
    log(g, U.envitWin, { n, team: U.teams[teamOf(s)] });
    h.envitRes = { team: teamOf(s), n };
    g.events.push({ type: 'envit', team: teamOf(s), seat: s });
    closed = addStones(g, teamOf(s), n);
  } else if (h.envit.state === 'rejected') {
    const n = truc.rules.envit[h.envit.seq].no;
    log(g, U.envitNo, { n, team: U.teams[teamOf(h.envit.caller)] });
    h.envitRes = { team: teamOf(h.envit.caller), n, no: true };
    closed = addStones(g, teamOf(h.envit.caller), n);
  }
  // 2) el truc
  const lvl = h.truc.rejected ? h.truc.level : h.truc.accepted;
  const key = lvl ? TRUC_KEYS[lvl - 1] : null;
  if (key === 'jocFora' && !h.truc.rejected) {
    g.jocFora = true;
    log(g, truc.lines.jocForaQuiero);
    h.stones[trucWinner] += 1;
    h.trucRes = { team: trucWinner, jocFora: true };
    if (!g.singleHand) { g.camas[trucWinner] = truc.rules.camasParaGanar; g.over = true; g.winner = trucWinner; }
  } else {
    const n = !key ? 1 : h.truc.rejected ? truc.rules.truc[key].no : truc.rules.truc[key].quiero;
    log(g, h.truc.rejected ? U.trucNo : U.trucWin, { n, team: U.teams[trucWinner] });
    // si el envit ya ha cerrado la cama, las piedras del truc no cuentan
    h.trucRes = { team: trucWinner, n: closed ? 0 : n };
    if (!closed) addStones(g, trucWinner, n);
  }
  // Ra y Cis enseñan las cartas
  g.profiles.forEach((p, s) => {
    if (p.forced === 'mentiraCadaMano' && h.bluffed[s]) log(g, truc.lines.raPillado);
    if (p.forced === 'nuncaMiente' && h.bets[s] > 0) log(g, truc.lines.cisNoMiente);
  });
  if (g.singleHand) {
    g.over = true;
    g.winner = h.stones[0] === h.stones[1] ? null : h.stones[0] > h.stones[1] ? 0 : 1;
  }
}

// Marcador de bazas de la mano: [nosotros, ellos]; cada uno con sus bazas ganadas o "P" si solo ha habido pardas
export function bazaScore(g) {
  const r = g.hand.results;
  const pardas = r.includes('P');
  return [0, 1].map((t) => {
    const n = r.filter((x) => x === t).length;
    return n === 0 && pardas ? 'P' : String(n);
  });
}

// Trampa del jugador en el resumen de la mano: "Sumarme 3 piedras" (la máquina nunca hace trampa).
// Si no te pillan, +3 a tu pareja; si te pillan, nada y la mano siguiente te tocan tres cuatros.
export function cheat(g) {
  const C = g.truc.trampa;
  const h = g.hand;
  if (!h.done || g.over || h.cheated) return null;
  h.cheated = true;
  if (g.rng() < C.prob) {
    addStones(g, 0, C.piedras);
    return { ok: true };
  }
  g.penalty = true;
  return { ok: false };
}

export function nextHand(g) {
  if (g.over) return;
  g.mano = next(g, g.mano);
  startHand(g);
}

// ---------- IA ----------

// Lo que la IA cree que vale su pareja: su mano y lo que le ha dicho el compañero con la seña
function teamStrength(g, seat) {
  const h = g.hand;
  let s = h.power[seat];
  // bazas ganadas o perdidas ya cuentan
  h.results.forEach((r) => { if (r !== 'P') s += r === teamOf(seat) ? 6 : -6; });
  if (g.n === 4) {
    const mate = (seat + 2) % 4;
    const sg = h.sent[mate];
    if (sg) s += (SENYA_POWER[sg.card] - 8) * 0.5;
  }
  return s;
}
function teamEnvit(g, seat) {
  const h = g.hand;
  let e = h.envitVal[seat];
  if (g.n === 4) {
    const sg = h.sent[(seat + 2) % 4];
    if (sg && sg.envit === '33') e = Math.max(e, 33);
    else if (sg && sg.envit === 'envit') e = Math.max(e, 30);
  }
  return e;
}

function pickCard(g, seat) {
  const h = g.hand;
  const cards = h.cards[seat];
  const idx = cards.map((_, i) => i).sort((a, b) => cards[a].power - cards[b].power); // de menor a mayor
  const low = idx[0], high = idx[idx.length - 1];
  if (!h.table.length) {
    // abre la baza: en la primera, una del medio si la mano es floja; si no, la más alta
    if (h.results.length === 0 && cards.length === 3 && cards[high].power < 11) return idx[1];
    return high;
  }
  const top = Math.max(...h.table.map((t) => t.card.power));
  const topSeat = h.table.find((t) => t.card.power === top).seat;
  const winning = teamOf(topSeat) === teamOf(seat);
  const last = h.table.length === g.n - 1;
  if (winning && (last || top >= 11)) return low;
  const beat = idx.find((i) => cards[i].power > top);
  if (beat !== undefined) return beat;
  const tie = idx.find((i) => cards[i].power === top);
  if (tie !== undefined && !winning) return tie;
  return low;
}

// La IA decide con las mismas opciones que tendría el jugador. Devuelve una acción para apply().
export function decide(g, seat) {
  const h = g.hand;
  const p = g.profiles[seat];
  const rng = g.rng;
  const o = options(g, seat);
  const on = (type) => o.actions.find((a) => a.type === type && a.enabled);
  const forced = o.actions.filter((a) => a.forced && a.enabled);
  const card = () => ({ type: 'card', index: o.randomCard ? undefined : pickCard(g, seat), random: o.randomCard });
  const bluff = p.forced === 'calma' || p.forced === 'nuncaMiente' ? 0 : p.bluff;
  const str = teamStrength(g, seat);
  const env = teamEnvit(g, seat);
  // joc fora solo con una mano muy fuerte o si tu pareja va perdiendo la cama de mucho (docs/fase4.md, 3.4)
  const JF = g.truc.ai.jocFora;
  const team = teamOf(seat);
  const jfOk = str >= JF.fuerza || g.piedras[1 - team] - g.piedras[team] >= JF.perdiendo;
  const okBet = (a) => !(a.type === 'truc' && a.level === 4) || jfOk;

  // los que no saben: todo al azar
  if (p.noSabe) {
    const live = o.actions.filter((a) => a.enabled);
    if (o.mode !== 'turn') {
      const resp = live.filter((a) => a.type === 'quiero' || a.type === 'noquiero');
      return { type: (resp[Math.floor(rng() * resp.length)] || live[0]).type };
    }
    const bets = live.filter(isBet).filter(okBet);
    if (bets.length && (rng() < p.apuestasAleatorias || !o.cardsEnabled)) return { type: bets[Math.floor(rng() * bets.length)].type };
    return card();
  }

  if (forced.length) {
    // obligado: Alex/Alvarito envido, Villa/Javi truque, Ra alguna apuesta
    const pref = forced.find((a) => a.type === 'envido') || forced.find((a) => a.type === 'truc') || forced[Math.floor(rng() * forced.length)];
    // Villa y Javi pueden envidar antes de trucar si tienen envit
    if (pref.type === 'truc' && on('envido') && env >= p.envitMin) return { type: 'envido' };
    return { type: pref.type };
  }

  if (o.mode === 'envit') {
    const need = { envido: 27, torno: 29, tornoDirecto: 29, faltaDirecta: 31, faltaTrasEnvido: 31, faltaTrasTorno: 31 }[h.envit.seq];
    if (on('falta') && env >= 33) return { type: 'falta' };
    if (on('torno') && env >= 31 && rng() < 0.6) return { type: 'torno' };
    if (on('quiero') && (env >= need || rng() < bluff)) return { type: 'quiero' };
    if (on('noquiero')) return { type: 'noquiero' };
    return { type: on('quiero') ? 'quiero' : o.actions.find((a) => a.enabled).type };
  }

  if (o.mode === 'truc') {
    // antes de contestar al truc, si tiene envit, envida
    if (on('envido') && env >= p.envitMin) return { type: env >= 33 && on('falta') ? 'falta' : 'envido' };
    const lvl = h.truc.level;
    const need = 17 + 3 * lvl + (lvl === 3 ? 8 : 0); // el joc fora se lo guarda para cuando lo tiene muy claro
    const raise = on('truc');
    const raiseProb = p.retrucProb ?? 0.5;
    if (raise && okBet(raise) && (str >= need + 7 || (p.forced === 'trucSiempre' && lvl === 1 && rng() < raiseProb)) && rng() < 0.7) return { type: 'truc' };
    if (on('quiero') && (str >= need || rng() < bluff)) return { type: 'quiero' };
    if (on('noquiero')) return { type: 'noquiero' };
    return { type: on('quiero') ? 'quiero' : 'truc' };
  }

  // su turno
  if (on('envido')) {
    const sinLigar = h.envitVal[seat] < 24;
    const b = sinLigar && p.bluffEnvitSinLigar ? p.bluffEnvitSinLigar : bluff;
    if (env >= p.envitMin || rng() < b) return { type: env >= 33 && on('falta') ? 'falta' : 'envido' };
  }
  const tr = on('truc');
  if (tr) {
    const need = tr.level === 1 ? p.trucMinPower : p.trucMinPower + 3 * tr.level;
    // Ra con mano floja: farolea alguna vez antes de su última carta
    const raBluff = o.liePending && h.lie[seat]?.weak && rng() < 0.35;
    if (okBet(tr) && (str >= need || raBluff || rng() < bluff)) return { type: 'truc' };
  }
  if (o.liePending && h.lie[seat]?.weak && on('envido') && rng() < 0.35) return { type: 'envido' };
  if (o.cardsEnabled) return card();
  const any = o.actions.find((a) => a.enabled);
  return any ? { type: any.type } : card();
}

// ---------- marcador de apuestas y consejo del compañero (docs/fase4.md, sección 3) ----------

// Lo que vale ahora el envit y el truc de la mano y en qué estado están.
// { envit: { n, state: 'none'|'pending'|'accepted'|'rejected', seq }, truc: { n, state, level } }
export function betBoard(g) {
  const h = g.hand;
  const R = g.truc.rules;
  const val = (x) => (x === 'falta' ? stonesFor(g, 'falta') : x);
  const e = h.envit;
  let envit = { n: null, state: 'none', seq: null };
  if (e.seq) {
    const r = R.envit[e.seq];
    if (e.state === 'pending') envit = { n: val(r.quiero), state: 'pending', seq: e.seq };
    else if (e.state === 'accepted') envit = { n: val(r.quiero), state: 'accepted', seq: e.seq };
    else if (e.state === 'rejected') envit = { n: r.no, state: 'rejected', seq: e.seq };
  }
  const t = h.truc;
  let truc = { n: 1, state: 'none', level: 0 };
  const q = (lvl) => R.truc[TRUC_KEYS[lvl - 1]];
  if (t.pending) truc = { n: q(t.level).quiero, state: 'pending', level: t.level };
  else if (t.rejected) truc = { n: q(t.level).no, state: 'rejected', level: t.level };
  else if (t.accepted) truc = { n: q(t.accepted).quiero, state: 'accepted', level: t.accepted };
  return { envit, truc };
}

// Consejo del compañero (asiento 2) cuando al jugador le toca contestar un envit o un truc.
// Devuelve la clave del texto en banter.json > truc.consejo, o null si no dice nada.
export function partnerAdvice(g) {
  if (g.n !== 4) return null;
  const h = g.hand;
  const o = options(g, 0);
  if (o.mode !== 'envit' && o.mode !== 'truc') return null;
  const mate = 2;
  const p = g.profiles[mate];
  const envit = o.mode === 'envit';
  const good = envit ? h.envitVal[mate] >= (p.envitMin || 29) : h.power[mate] >= (p.trucMinPower || 22);
  // le ha tocado truc a tu pareja sin envit y él liga: que se envide antes
  if (!envit && p.forced === 'envitSiLiga' && h.envitVal[mate] >= 24 && o.actions.some((a) => a.type === 'envido' && a.enabled)) return 'envidaAntes';
  if (p.noSabe) return 'noSaben';
  switch (p.forced) {
    case 'envitSiLiga': return envit && h.envitVal[mate] >= 24 ? p.char : null;
    case 'trucSiempre': return p.char;
    case 'nuncaMiente': return good ? 'cisLleva' : 'cisNoLleva';
    case 'mentiraCadaMano': return good ? 'raNoLleva' : 'raLleva'; // Ra miente: aconseja lo contrario
    case 'calma': {
      // Gregor aconseja lo lógico: lo que haría él con lo que sabe de la pareja
      const need = envit ? { envido: 27, torno: 29, tornoDirecto: 29 }[h.envit.seq] || 31 : 17 + 3 * h.truc.level;
      const v = envit ? teamEnvit(g, mate) : teamStrength(g, mate);
      return v >= need ? 'gregorSi' : 'gregorNo';
    }
    default: return null;
  }
}

// Una partida entera IA contra IA (para el simulador)
export function playAI(truc, chars, opts = {}) {
  const g = newGame(truc, chars, opts);
  for (let guard = 0; guard < 5000 && !g.over; guard++) {
    if (g.hand.done) { nextHand(g); continue; }
    const s = actor(g);
    const a = decide(g, s);
    if (!apply(g, s, a)) {
      // no debería pasar: si la IA pide algo no permitido, tira carta o contesta lo primero que pueda
      const o = options(g, s);
      const alt = o.cardsEnabled ? { type: 'card', random: true } : { type: o.actions.find((x) => x.enabled).type };
      if (!apply(g, s, alt)) throw new Error(`Bloqueo en la mesa: ${JSON.stringify(o)}`);
    }
  }
  return g;
}
