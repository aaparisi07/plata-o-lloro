// Reglas del mini-truc de una baza (sin Phaser, para poder probarlas desde Node).

export function makeDeck(truc) {
  const deck = [];
  for (const suit of truc.suits) for (const rank of truc.ranks) deck.push({ rank, suit });
  return deck;
}

// Valor de una carta: 0 es la más alta (as de espadas).
export function cardPower(card, truc) {
  return truc.hierarchy.findIndex((h) => h.rank === card.rank && (!h.suit || h.suit === card.suit));
}

export function cardName(card, truc) {
  const r = truc.rankNames[card.rank] || String(card.rank);
  return `${r} de ${card.suit}`;
}

export function deal(truc, rng = Math.random) {
  const deck = makeDeck(truc);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { mine: deck.slice(0, 3), cis: deck.slice(3, 6) };
}

// 'win' | 'lose' | 'tie' desde tu punto de vista
export function compare(mine, cis, truc) {
  const a = cardPower(mine, truc), b = cardPower(cis, truc);
  if (a === b) return 'tie';
  return a < b ? 'win' : 'lose';
}
