// Reglas del truc de una baza que se juega antes del combate con Cis (sin Phaser, para poder probarlas desde Node).
// Usa la baraja de 22 cartas de src/data/truc.json: 'power' mayor gana la baza; igual = parda.
// El truc completo con envit (docs/minijuegos.md) llega con los minijuegos.

export const makeDeck = (truc) => truc.deck.map((c) => ({ ...c }));

export const cardPower = (card) => card.power;

export function cardName(card) {
  return card.name || `${card.rank} de ${card.suit}`;
}

// lo que se pinta en grande en la carta
export const cardLabel = (card) => (card.rank === 1 ? 'AS' : String(card.rank));

export function deal(truc, rng = Math.random) {
  const deck = makeDeck(truc);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { mine: deck.slice(0, 3), cis: deck.slice(3, 6) };
}

// 'win' | 'lose' | 'tie' desde tu punto de vista
export function compare(mine, cis) {
  if (mine.power === cis.power) return 'tie';
  return mine.power > cis.power ? 'win' : 'lose';
}
