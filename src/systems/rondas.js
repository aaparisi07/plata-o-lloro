// LAS RONDAS (docs/fase3.md, sección 6; datos en src/data/rondas.json). Lógica pura, sin Phaser:
// la usan RondasScene y scripts/simulate.mjs.
//
// Cada reparto: 5, 4, 3, 2, 1 cartas y vuelta a empezar. Primero se apuesta cuántas bazas vas a ganar
// (el último no puede cuadrar la suma con el número de bazas), luego se juegan las bazas (cada una la abre
// un jugador distinto, por turnos) y quien no acierta pierde una vida. El reparto de 1 es "la de la frente":
// ves las cartas de los demás y no la tuya, y se dice GANO o PIERDO.
//
// Las manías de cada personaje se aplican SIEMPRE, lleve el personaje la máquina o el jugador
// (salvo la de Alex, Ra y Alvarito, que desde la fase 4 solo toca la apuesta: las cartas las echan libres):
// bidOptions()/playOptions() devuelven qué se puede elegir, qué es obligado y la frase cuando algo se bloquea,
// y tanto la IA (decide) como la escena solo pueden hacer lo que esas opciones dejan.

export const valueOf = (c) => (c.joker ? 14 : c.rank === 1 ? 13 : c.rank);

export function makeDeck(rd) {
  const deck = [];
  rd.rules.suits.forEach((suit) => { for (let rank = 1; rank <= 12; rank++) deck.push({ rank, suit }); });
  for (let i = 0; i < rd.rules.comodines; i++) deck.push({ joker: true, rank: 0, suit: 'comodin' });
  return deck.map((c, id) => ({ ...c, id }));
}

export function cardText(rd, c) {
  if (c.joker) return rd.ui.joker;
  return `${c.rank === 1 ? rd.ui.as : c.rank} de ${c.suit}`;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const fmt = (str, v) => str.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

export const maniaOf = (g, seat) => g.rd.manias[g.chars[seat]] || { type: 'logica', line: null };
export const isAlive = (g, seat) => g.lives[seat] > 0;
export const aliveSeats = (g) => g.chars.map((_, s) => s).filter((s) => isAlive(g, s));
const nextAlive = (g, seat) => {
  for (let k = 1; k <= g.n; k++) { const s = (seat + k) % g.n; if (isAlive(g, s)) return s; }
  return seat;
};

// chars: un id por asiento (el 0 es el jugador en la escena). opts: { rng, names }
export function newGame(rd, chars, opts = {}) {
  const rng = opts.rng || Math.random;
  const g = {
    rd, chars, n: chars.length, rng,
    names: opts.names || chars.map((c) => c.toUpperCase()),
    lives: chars.map(() => rd.rules.vidas),
    cycle: 0, opener: Math.floor(rng() * chars.length),
    over: false, winner: null, log: [], dealNo: 0,
    events: [], // para la escena: apuestas, cartas echadas y bazas (globos y piques); el simulador no las mira
  };
  startDeal(g);
  return g;
}

export function startDeal(g) {
  const rd = g.rd;
  const size = rd.rules.ciclo[g.cycle % rd.rules.ciclo.length];
  const order = [];
  let s = isAlive(g, g.opener) ? g.opener : nextAlive(g, g.opener);
  for (let k = 0; k < aliveSeats(g).length; k++) { order.push(s); s = nextAlive(g, s); }
  const deck = shuffle(makeDeck(rd), g.rng);
  const cards = g.chars.map(() => []);
  order.forEach((seat, i) => { cards[seat] = deck.slice(i * size, i * size + size); });
  g.deal = {
    size, frente: size === 1, order, cards,
    dealt: cards.map((c) => c.slice()),
    bids: g.chars.map(() => null), bidIdx: 0,
    won: g.chars.map(() => 0),
    trick: { k: 0, plays: [] }, tricks: [],
    phase: 'bid', summary: null,
  };
  g.dealNo++;
  g.log.push(fmt(rd.ui.deal, { n: size, name: g.names[order[0]] }));
  if (size === 1) g.log.push(rd.ui.dealFrente);
}

// quién tiene que decidir ahora (null si el reparto ha acabado)
export function trickOpener(g) {
  const d = g.deal;
  return d.order[d.trick.k % d.order.length];
}

export function actor(g) {
  const d = g.deal;
  if (g.over || d.phase === 'done') return null;
  if (d.phase === 'bid') return d.order[d.bidIdx];
  return trickOrder(g)[d.trick.plays.length];
}

// orden de juego de la baza en curso: la abre el k-ésimo de la ronda, aunque la anterior la ganara otro
function trickOrder(g) {
  const d = g.deal;
  const o = d.order;
  const start = d.trick.k % o.length;
  return [...o.slice(start), ...o.slice(0, start)];
}

// la carta que va ganando la baza (empate: la que se echó primero)
export function topPlay(g) {
  let top = null;
  g.deal.trick.plays.forEach((p) => { if (!top || valueOf(p.card) > valueOf(top.card)) top = p; });
  return top;
}

const needs = (g, seat) => g.deal.won[seat] < g.deal.bids[seat];

// ---------- opciones con las manías ----------

// { seat, kind: 'bid', values: [{ n, enabled, forced, reason }], random, lines }
export function bidOptions(g, seat) {
  const d = g.deal;
  const m = maniaOf(g, seat);
  const values = [];
  for (let n = 0; n <= d.size; n++) values.push({ n, enabled: true, forced: false, reason: null });
  const o = { seat, kind: 'bid', values, random: false, lines: [] };
  // el último no puede decir la cifra que cuadra la suma (en la frente no hay restricción)
  const last = d.bidIdx === d.order.length - 1;
  if (last && !d.frente) {
    const sum = d.order.slice(0, -1).reduce((t, s) => t + d.bids[s], 0);
    const bad = d.size - sum;
    const v = values.find((x) => x.n === bad);
    if (v) { v.enabled = false; v.reason = fmt(g.rd.ui.forbidden, { n: bad, t: d.size }); }
  }
  const allowed = values.filter((x) => x.enabled).map((x) => x.n);
  if (m.type === 'azar') o.random = true;
  if (m.type === 'aCero') {
    // tantas como reyes, ases y comodines; si está prohibida, la más cercana permitida, primero por arriba
    let want = d.frente ? 0 : d.cards[seat].filter((c) => c.joker || c.rank === 1 || c.rank === 12).length;
    for (let k = 0; k <= d.size && !allowed.includes(want); k++) {
      if (allowed.includes(want + k)) { want += k; break; }
      if (allowed.includes(want - k)) { want -= k; break; }
    }
    values.forEach((x) => {
      if (x.n === want) x.forced = true;
      else if (x.enabled) { x.enabled = false; x.reason = m.line; }
    });
    o.lines.push(m.line);
  }
  return o;
}

// { seat, kind: 'card', cards: [{ i, enabled, forced, reason }], random, lines }
export function playOptions(g, seat) {
  const d = g.deal;
  const m = maniaOf(g, seat);
  const hand = d.cards[seat];
  const cards = hand.map((c, i) => ({ i, enabled: true, forced: false, reason: null }));
  const o = { seat, kind: 'card', cards, random: false, lines: [] };
  const only = (i) => {
    cards.forEach((x) => { if (x.i === i) x.forced = true; else { x.enabled = false; x.reason = m.line; } });
    o.lines.push(m.line);
  };
  const byVal = hand.map((c, i) => i).sort((a, b) => valueOf(hand[a]) - valueOf(hand[b]));
  const top = topPlay(g);
  const topV = top ? valueOf(top.card) : 0;
  if (m.type === 'azar') o.random = true;
  if (m.type === 'pique' && top && top.seat !== seat && maniaOf(g, top.seat).type === 'pique' && needs(g, top.seat)) {
    // Juan, Villa y Cis: si otro de los tres va ganando una baza que necesita y puedo superarla, la supero con la más alta
    const high = byVal[byVal.length - 1];
    if (valueOf(hand[high]) > topV) only(high);
  }
  // aCero (Alex, Ra, Alvarito): sin bloqueo de cartas (docs/fase4.md, 5.2). La máquina juega a no ganar (logicCard).
  if (m.type === 'inconsciente' && !needs(g, seat) && hand.length > 1) {
    // Javi: si ya no necesita bazas, en vez de la más baja echa un 6 o un 7 (o la del medio)
    const six = byVal.find((i) => !hand[i].joker && (hand[i].rank === 7 || hand[i].rank === 6));
    only(six !== undefined ? six : byVal[Math.floor(byVal.length / 2)]);
  }
  return o;
}

export function options(g, seat) {
  return g.deal.phase === 'bid' ? bidOptions(g, seat) : playOptions(g, seat);
}

export const thinkMs = (g, seat) => (maniaOf(g, seat).type === 'calma' ? g.rd.ai.gregorThinkMs : g.rd.ai.thinkMs);

// ---------- aplicar ----------

// action: { type: 'bid', n } | { type: 'card', index } (random: true para tirar al azar)
export function apply(g, seat, action) {
  const d = g.deal;
  if (g.over || actor(g) !== seat) return false;
  const rd = g.rd;
  const o = options(g, seat);
  if (action.type === 'bid' && o.kind === 'bid') {
    const live = o.values.filter((x) => x.enabled);
    let v = o.random || action.random ? live[Math.floor(g.rng() * live.length)] : live.find((x) => x.n === action.n);
    if (!v) return false;
    d.bids[seat] = v.n;
    d.bidIdx++;
    g.events.push({ type: 'bid', seat, n: v.n, frente: d.frente });
    g.log.push(d.frente ? fmt(rd.ui.saysFrente, { name: g.names[seat], word: v.n ? rd.ui.gano : rd.ui.pierdo })
      : fmt(rd.ui.says, { name: g.names[seat], n: v.n }));
    if (d.bidIdx >= d.order.length) {
      if (d.frente) resolveFrente(g);
      else d.phase = 'play';
    }
    return true;
  }
  if (action.type === 'card' && o.kind === 'card') {
    const live = o.cards.filter((x) => x.enabled);
    let c = o.random || action.random ? live[Math.floor(g.rng() * live.length)] : live.find((x) => x.i === action.index);
    if (!c) return false;
    // Joseja: el 25% de las veces echa una al azar, mirando al bebé (también si lo llevas tú)
    const m = maniaOf(g, seat);
    if (m.type === 'bebe' && g.rng() < rd.ai.josejaRandom) {
      c = o.cards[Math.floor(g.rng() * o.cards.length)];
      g.log.push(`${g.names[seat]}: ${m.line}`);
      g.events.push({ type: 'say', seat, line: m.line });
    }
    const needed = needs(g, seat);
    const prev = topPlay(g);
    const [card] = d.cards[seat].splice(c.i, 1);
    d.trick.plays.push({ seat, card });
    g.log.push(fmt(rd.ui.plays, { name: g.names[seat], card: cardText(rd, card) }));
    // si pasa a ganar la baza, a quién se la quita (y si ese la necesitaba)
    const isTop = topPlay(g).seat === seat;
    if (isTop && prev) (d.trick.beats ||= {})[seat] = { victim: prev.seat, needed: needs(g, prev.seat) };
    g.events.push({ type: 'play', seat, card, needed, top: isTop, last: d.trick.plays.length === d.order.length });
    if (d.trick.plays.length === d.order.length) closeTrick(g);
    return true;
  }
  return false;
}

function closeTrick(g) {
  const d = g.deal;
  const w = topPlay(g).seat;
  d.won[w]++;
  d.tricks.push({ plays: d.trick.plays, winner: w });
  const beat = d.trick.beats && d.trick.beats[w];
  g.events.push({ type: 'trick', winner: w, victim: beat ? beat.victim : null, victimNeeded: !!(beat && beat.needed) });
  g.log.push(fmt(g.rd.ui.trick, { name: g.names[w] }));
  d.trick = { k: d.trick.k + 1, plays: [] };
  if (d.trick.k >= d.size) endDeal(g);
}

// la de la frente: se descubren todas; gana la más alta y, si hay empate, la de quien habló antes
function resolveFrente(g) {
  const d = g.deal;
  let best = null;
  d.order.forEach((s) => { if (!best || valueOf(d.cards[s][0]) > valueOf(d.cards[best][0])) best = s; });
  d.order.forEach((s) => g.log.push(fmt(g.rd.ui.plays, { name: g.names[s], card: cardText(g.rd, d.cards[s][0]) })));
  d.tricks.push({ plays: d.order.map((s) => ({ seat: s, card: d.cards[s][0] })), winner: best });
  d.won[best] = 1;
  g.log.push(fmt(g.rd.ui.trick, { name: g.names[best] }));
  endDeal(g);
}

function endDeal(g) {
  const d = g.deal;
  const U = g.rd.ui;
  d.phase = 'done';
  const losers = d.order.filter((s) => d.won[s] !== d.bids[s]);
  const summary = { losers: losers.map((s) => ({ seat: s, bid: d.bids[s], won: d.won[s] })), out: [], repeat: false };
  d.summary = summary;
  // si todos los que quedan pierden su última vida a la vez, nadie se va y se repite el reparto
  if (losers.length === d.order.length && losers.every((s) => g.lives[s] === 1)) {
    summary.repeat = true;
    g.log.push(U.allOut);
    return;
  }
  if (!losers.length) g.log.push(U.nobody);
  losers.forEach((s) => {
    g.lives[s]--;
    g.log.push(fmt(U.loses, { name: g.names[s], b: d.bids[s], w: d.won[s] }));
    if (g.lives[s] === 0) { summary.out.push(s); g.log.push(fmt(U.out, { name: g.names[s] })); }
  });
  const alive = aliveSeats(g);
  if (alive.length <= 1) { g.over = true; g.winner = alive[0] ?? null; }
}

// siguiente reparto (o se repite el mismo si os habíais quedado todos a cero)
export function nextDeal(g) {
  if (g.over) return;
  if (!g.deal.summary.repeat) {
    g.cycle++;
    g.opener = nextAlive(g, g.opener);
  }
  startDeal(g);
}

// ---------- IA lógica ----------

// probabilidad de llevar la más alta en la frente, con las cartas que se ven
function frenteChance(g, seat) {
  const d = g.deal;
  const seen = d.order.filter((s) => s !== seat).map((s) => d.cards[s][0]);
  const seenIds = new Set(seen.map((c) => c.id));
  const myPos = d.order.indexOf(seat);
  const unknown = makeDeck(g.rd).filter((c) => !seenIds.has(c.id));
  let wins = 0;
  unknown.forEach((c) => {
    const v = valueOf(c);
    const beat = d.order.every((s, pos) => s === seat || valueOf(d.cards[s][0]) < v || (valueOf(d.cards[s][0]) === v && myPos < pos));
    if (beat) wins++;
  });
  return wins / unknown.length;
}

function logicBid(g, seat, o) {
  const d = g.deal;
  const live = o.values.filter((x) => x.enabled).map((x) => x.n);
  if (d.frente) {
    const want = frenteChance(g, seat) > 0.5 ? 1 : 0;
    return live.includes(want) ? want : live[0];
  }
  const players = d.order.length;
  const A = g.rd.ai;
  const want = d.cards[seat].filter((c) => c.joker || c.rank === 1
    || (c.rank === 12 && players <= A.twelveMax) || (c.rank === 11 && players <= A.elevenMax)).length;
  // la más cercana permitida
  return live.reduce((best, n) => (Math.abs(n - want) < Math.abs(best - want) ? n : best), live[0]);
}

function logicCard(g, seat, o) {
  const hand = g.deal.cards[seat];
  const live = o.cards.filter((x) => x.enabled).map((x) => x.i).sort((a, b) => valueOf(hand[a]) - valueOf(hand[b]));
  const top = topPlay(g);
  const topV = top ? valueOf(top.card) : 0;
  if (needs(g, seat)) {
    if (!top) return live[live.length - 1]; // abre con la más alta
    const justa = live.find((i) => valueOf(hand[i]) > topV); // la carta justa para ganar
    return justa !== undefined ? justa : live[0];
  }
  // no necesita: la más alta que no gane; si todas ganan, la más baja
  const lose = live.filter((i) => top && valueOf(hand[i]) <= topV);
  return lose.length ? lose[lose.length - 1] : live[0];
}

// La IA decide con las mismas opciones que tendría el jugador. Devuelve una acción para apply().
export function decide(g, seat) {
  const o = options(g, seat);
  // todos menos Gregor se despistan alguna vez (solo en lo que no es obligado)
  const slip = maniaOf(g, seat).type !== 'calma' && g.rng() < g.rd.ai.error;
  if (o.kind === 'bid') {
    if (o.random) return { type: 'bid', random: true };
    const forced = o.values.find((x) => x.forced && x.enabled);
    if (forced) return { type: 'bid', n: forced.n };
    let n = logicBid(g, seat, o);
    if (slip) {
      const alt = o.values.filter((x) => x.enabled && Math.abs(x.n - n) === 1);
      if (alt.length) n = alt[Math.floor(g.rng() * alt.length)].n;
    }
    return { type: 'bid', n };
  }
  if (o.random) return { type: 'card', random: true };
  const forced = o.cards.find((x) => x.forced && x.enabled);
  if (forced) return { type: 'card', index: forced.i };
  if (slip) return { type: 'card', random: true };
  return { type: 'card', index: logicCard(g, seat, o) };
}

// Una partida entera con la máquina en todo (para el simulador y cuando te eliminan)
export function step(g) {
  if (g.over) return false;
  if (g.deal.phase === 'done') { nextDeal(g); return true; }
  const s = actor(g);
  if (!apply(g, s, decide(g, s))) throw new Error(`Bloqueo en Las Rondas: ${JSON.stringify(options(g, s))}`);
  return true;
}

export function playAI(rd, chars, opts = {}) {
  const g = newGame(rd, chars, opts);
  for (let guard = 0; guard < 20000 && !g.over; guard++) step(g);
  return g;
}
