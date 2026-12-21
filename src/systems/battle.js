// Lógica de combate sin Phaser: daño, eficacia y estados (GDD > Combate).
// Recibe los datos por parámetro para poder usarla tanto en el juego como en scripts/simulate.mjs.
//
// data = { characters, moves, effectiveness, rivals, texts, balance }
// Cada turno devuelve { msg: [...], hit: 'foe' | 'me' | null, next }
// next: 'foe' (le toca al rival), 'menu' (te toca a ti), 'win' o 'lose'.

export function fmt(str, vars = {}) {
  return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBattle(rivalId, playerId, data, opts = {}) {
  const max = data.balance.maxHp;
  return {
    rivalId,
    playerId,
    foe: { hp: max },
    me: { hp: clamp(max - (opts.patiencePenalty || 0), 1, max) },
    breath: data.balance.breathUses,
    used: {}, // acciones 'once' del rival ya usadas
    // estados
    shield: false, guard: false, boost: false, away: false,
    stun: false, weak: false, blind: false, confuse: false,
  };
}

export function playerMoves(b, data) {
  return data.moves[b.playerId];
}

function rivalName(b, data) {
  return data.characters.characters[b.rivalId].name;
}

function nextAfterPlayer(b) {
  if (b.foe.hp <= 0) return 'win';
  if (b.me.hp <= 0) return 'lose';
  return 'foe';
}

// i: 0-2 ataques, 3 respirar
export function playerTurn(b, i, data, rng = Math.random) {
  const T = data.texts.battle;
  const B = data.balance;
  const max = B.maxHp;

  if (i === 3) {
    if (b.breath <= 0) return { msg: [T.noBreath], hit: null, next: 'menu' };
    b.breath--;
    b.me.hp = Math.min(max, b.me.hp + B.breathHeal);
    return { msg: T.breatheUse.map((s) => fmt(s, { n: B.breathHeal })), hit: null, next: 'foe' };
  }

  const mv = data.moves[b.playerId][i];
  const R = rivalName(b, data);
  const say = (mv.sayByRival && mv.sayByRival[b.rivalId]) || mv.say;
  const msg = [say];
  const e = mv.effect;

  if (e === 'heal' || e === 'boost') {
    b.me.hp = Math.min(max, b.me.hp + mv.heal);
    msg.push(fmt(T.heal, { n: mv.heal }));
    if (e === 'boost') { b.boost = true; msg.push(T.boost); }
  }
  if (e === 'dodge') { b.shield = true; msg.push(T.dodge); }
  if (e === 'guard') { b.guard = true; msg.push(T.guard); }
  if (e === 'away') b.away = true;

  if (e === 'stall' && rng() < B.stallChance) {
    msg.push(T.stall);
    return { msg, hit: null, next: nextAfterPlayer(b) };
  }
  if (e === 'gamble' && rng() < B.gambleFailChance) {
    b.me.hp = Math.max(0, b.me.hp - B.gambleFailCost);
    msg.push(fmt(T.gamble, { n: B.gambleFailCost }));
    return { msg, hit: 'me', next: nextAfterPlayer(b) };
  }

  let hit = null;
  if (mv.dmg) {
    if (!mv.sure && rng() < B.missChance) {
      msg.push(T.miss);
      return { msg, hit: null, next: nextAfterPlayer(b) };
    }
    const eff = (data.effectiveness[b.rivalId] || {})[mv.id] || [1];
    const [mult, why] = eff;
    const [lo, hi] = B.damageVariance;
    const dmg = Math.round(mv.dmg * mult * (lo + rng() * (hi - lo)) * (b.boost ? B.boostMultiplier : 1));
    b.boost = false;
    if (why) msg.push(why);
    if (mult > 1) msg.push(T.superEffective);
    else if (mult < 1) msg.push(T.notEffective);
    if (e === 'stun') { b.stun = true; msg.push(fmt(T.status.stun, { rival: R })); }
    if (e === 'weak') { b.weak = true; msg.push(fmt(T.status.weak, { rival: R })); }
    if (e === 'blind') { b.blind = true; msg.push(fmt(T.status.blind, { rival: R })); }
    if (e === 'confuse') { b.confuse = true; msg.push(fmt(T.status.confuse, { rival: R })); }
    if (dmg > 0) {
      b.foe.hp = Math.max(0, b.foe.hp - dmg);
      hit = 'foe';
    }
  }
  return { msg, hit, next: nextAfterPlayer(b) };
}

function pickAction(b, ai, rng) {
  for (const a of ai) {
    if (!a.if) continue;
    if (a.once && b.used[ai.indexOf(a)]) continue;
    if (a.if.foeHpBelow !== undefined && b.foe.hp < a.if.foeHpBelow) {
      if (a.once) b.used[ai.indexOf(a)] = true;
      return a;
    }
  }
  const pool = ai.filter((a) => !a.if);
  const total = pool.reduce((s, a) => s + (a.weight || 1), 0);
  let r = rng() * total;
  for (const a of pool) {
    r -= a.weight || 1;
    if (r < 0) return a;
  }
  return pool[pool.length - 1];
}

export function foeTurn(b, data, rng = Math.random) {
  const T = data.texts.battle;
  const B = data.balance;
  const R = rivalName(b, data);

  if (b.away) {
    b.away = false;
    b.foe.hp = Math.max(0, b.foe.hp - B.awayDamage);
    return { msg: T.awayReturn.map((s) => fmt(s, { rival: R })), hit: 'foe', next: b.foe.hp <= 0 ? 'win' : 'menu' };
  }
  if (b.stun) {
    b.stun = false;
    return { msg: [fmt(T.foeStatus.stun, { rival: R })], hit: null, next: 'menu' };
  }
  if (b.confuse) {
    b.confuse = false;
    if (rng() < B.confuseChance) return { msg: [fmt(T.foeStatus.confuse, { rival: R })], hit: null, next: 'menu' };
  }
  if (b.blind) {
    b.blind = false;
    if (rng() < B.blindChance) return { msg: [fmt(T.foeStatus.blind, { rival: R })], hit: null, next: 'menu' };
  }

  const a = pickAction(b, data.rivals[b.rivalId].ai, rng);
  const pick = a.pick ? a.pick[Math.floor(rng() * a.pick.length)] : '';
  const msg = a.msg.map((s) => fmt(s, { pick, rival: R }));
  if (a.heal) b.foe.hp = Math.min(B.maxHp, b.foe.hp + a.heal);

  let hit = null;
  if (a.dmg) {
    let d = Array.isArray(a.dmg) ? a.dmg[0] + Math.floor(rng() * (a.dmg[1] - a.dmg[0] + 1)) : a.dmg;
    if (b.weak) d = Math.round(d * B.weakMultiplier);
    if (b.guard) { d = Math.round(d * B.guardMultiplier); b.guard = false; }
    if (b.shield) { b.shield = false; d = 0; msg.push(T.shield); }
    if (d) {
      b.me.hp = Math.max(0, b.me.hp - d);
      hit = 'me';
      msg.push(fmt(T.hurt, { n: d }));
    }
  }
  return { msg, hit, next: b.me.hp <= 0 ? 'lose' : 'menu' };
}
