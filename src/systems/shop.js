// El estanco sin Phaser (docs/fase5.md, sección 4): comprar, el rasca y gana, el mechero y la quiniela.
// Lo usan el juego (ShopScene y shopWorld.js) y scripts/simulate.mjs.
import { duelMoves } from './battle.js';

export const itemDef = (data, id) => data.estanco.items.find((x) => x.id === id);
export const usableOnMap = (def) => def.use.split('|').includes('mapa');

// devuelve true si se ha podido comprar
export function buy(state, data, id) {
  const def = itemDef(data, id);
  if (state.plata < def.price) return false;
  state.plata -= def.price;
  if (id !== 'quiniela') state.bag[id] = (state.bag[id] || 0) + 1;
  return true;
}

export function spend(state, id) {
  if (!(state.bag[id] > 0)) return false;
  state.bag[id]--;
  if (!state.bag[id]) delete state.bag[id];
  return true;
}

export function rasca(data, rng = Math.random) {
  let r = rng();
  for (const p of data.estanco.rasca) { r -= p.p; if (r < 0) return p; }
  return data.estanco.rasca[0];
}

// el ataque que más le duele a un rival de entre los que lleva el equipo
export function bestMove(data, team, rival) {
  const def = data.rivals[rival];
  const eff = data.effectiveness[def.effectivenessOf || rival] || {};
  let best = null;
  team.forEach((id) => {
    const duel = duelMoves(id, rival, data);
    const list = duel ? duel.map((m) => ({ name: m.n, e: m.eff, d: 1 })) : (data.moves[id] || []).map((m) => ({ name: m.name, e: (eff[m.id] || [1])[0], d: m.dmg || 0 }));
    list.forEach((m) => { if (!best || m.e > best.e || (m.e === best.e && m.d > best.d)) best = { ...m, who: id }; });
  });
  return best;
}

// 50/50 al final de la noche
export const quinielaResult = (rng = Math.random) => (rng() < 0.5 ? 'Valencia' : 'Levante');
