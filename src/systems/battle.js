// Lógica de combate sin Phaser: daño, eficacia, estados y equipo (GDD > Combate y docs/fase2.md).
// Recibe los datos por parámetro para poder usarla tanto en el juego como en scripts/simulate.mjs.
//
// data = { characters, moves, effectiveness, rivals, texts, balance }
// team = [{ id, hp }, ...]: el equipo. El combate cambia hp en esos mismos objetos,
//        así la Paciencia se arrastra de un combate a otro.
// Cada turno devuelve { msg: [...], hit: 'foe' | 'me' | null, next }
// next: 'foe' (le toca al rival), 'menu' (te toca a ti), 'faint' (el que está en pista se ha ido a casa
//       y hay que elegir a otro), 'win' o 'lose' (todo el equipo se ha ido a casa).

export function fmt(str, vars = {}) {
  return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
}

// Datos del rival con aiOf / effectivenessOf resueltos.
export function rivalDef(id, data) {
  const r = data.rivals[id];
  return {
    ...r,
    id,
    ai: r.ai || data.rivals[r.aiOf].ai,
    eff: data.effectiveness[r.effectivenessOf || id] || {},
    name: r.name || data.characters.characters[id]?.name || id.toUpperCase(),
  };
}

export const nameOf = (id, data) => data.characters.characters[id]?.name || id.toUpperCase();

// Pereza inicial: la del rival más un extra por cada amigo del equipo además del primero.
export function foeMaxHp(def, teamSize, data) {
  return Math.round(def.hp + data.balance.foeHpPerFriend * Math.max(0, teamSize - 1));
}

export function createBattle(rivalId, team, data, opts = {}) {
  const def = rivalDef(rivalId, data);
  const size = opts.scaleAs || team.length; // scaleAs: solo para el simulador
  const max = foeMaxHp(def, size, data);
  const b = {
    rivalId, def, team,
    out: new Set(), // índices que se han ido a casa en este combate
    active: 0,
    foe: { hp: max, max },
    breath: data.balance.breathUses,
    used: {}, flags: {},
    // Cis picado tras el truquet, y el rival aprieta más cuanto más grande es el equipo
    foeDmgMult: (opts.foeDmgMult || 1) * (1 + (data.balance.foeDmgPerFriend || 0) * Math.max(0, size - 1)),
    // a tu favor (se pierden al cambiar de amigo)
    shield: false, guard: false, boost: false,
    // al rival
    stun: false, weak: false, blind: false, confuse: false, away: false,
    foeShield: false, foeGuard: false,
    // a ti (se pierden al cambiar de amigo). weak cuenta los ataques que quedan flojos
    my: { stun: false, weak: false, blind: false, confuse: false, miss: false },
  };
  // empieza el primero que tenga Paciencia
  b.active = Math.max(0, team.findIndex((m) => m.hp > 0));
  if (opts.patiencePenalty) {
    const m = team[b.active];
    m.hp = Math.max(1, m.hp - opts.patiencePenalty);
  }
  return b;
}

export const activeMember = (b) => b.team[b.active];
export const canSwitchTo = (b, i) => i !== b.active && !b.out.has(i) && b.team[i] && b.team[i].hp > 0;
export const switchTargets = (b) => b.team.map((_, i) => i).filter((i) => canSwitchTo(b, i));

function resetMySide(b) {
  b.shield = false; b.guard = false; b.boost = false;
  b.my = { stun: false, weak: false, blind: false, confuse: false, miss: false };
}

// Si el que está en pista se ha quedado sin Paciencia: se va a casa.
function checkFaint(b, msg, data) {
  const m = activeMember(b);
  if (m.hp > 0) return null;
  b.out.add(b.active);
  msg.push(fmt(data.texts.battle.faint, { name: nameOf(m.id, data) }));
  return switchTargets(b).length ? 'faint' : 'lose';
}

function nextAfterPlayer(b, msg, data) {
  if (b.foe.hp <= 0) return 'win';
  return checkFaint(b, msg, data) || 'foe';
}

// Cambio forzado tras irse uno a casa: no gasta turno.
export function forceSwitch(b, i, data) {
  if (!canSwitchTo(b, i)) return null;
  b.active = i;
  resetMySide(b);
  return { msg: [fmt(data.texts.battle.switchIn, { name: nameOf(activeMember(b).id, data) })], hit: null, next: 'menu' };
}

// action: 0-2 ataques, 3 respirar, { switch: i } cambiar de amigo (gasta el turno)
export function playerTurn(b, action, data, rng = Math.random) {
  const T = data.texts.battle;
  const B = data.balance;
  const me = activeMember(b);
  const myName = nameOf(me.id, data);

  if (typeof action === 'object' && action.switch !== undefined) {
    if (!canSwitchTo(b, action.switch)) return { msg: [T.cantSwitch], hit: null, next: 'menu' };
    b.active = action.switch;
    resetMySide(b);
    const inName = nameOf(activeMember(b).id, data);
    return { msg: [fmt(T.switchOut, { name: myName }), fmt(T.switchIn, { name: inName })], hit: null, next: 'foe' };
  }

  if (b.my.stun) {
    b.my.stun = false;
    return { msg: [fmt(T.myStatusTurn.stun, { name: myName })], hit: null, next: 'foe' };
  }
  if (b.my.confuse) {
    b.my.confuse = false;
    if (rng() < B.confuseChance) return { msg: [fmt(T.myStatusTurn.confuse, { name: myName })], hit: null, next: 'foe' };
  }

  if (action === 3) {
    if (b.breath <= 0) return { msg: [T.noBreath], hit: null, next: 'menu' };
    b.breath--;
    me.hp = Math.min(B.maxHp, me.hp + B.breathHeal);
    return { msg: T.breatheUse.map((s) => fmt(s, { n: B.breathHeal })), hit: null, next: 'foe' };
  }

  const mv = data.moves[me.id][action];
  const R = b.def.name;
  const say = (mv.sayByRival && mv.sayByRival[b.rivalId]) || mv.say;
  const msg = [say];
  const e = mv.effect;

  if (e === 'heal' || e === 'boost') {
    me.hp = Math.min(B.maxHp, me.hp + mv.heal);
    msg.push(fmt(T.heal, { n: mv.heal }));
    if (e === 'boost') { b.boost = true; msg.push(T.boost); }
  }
  if (e === 'dodge') { b.shield = true; msg.push(T.dodge); }
  if (e === 'guard') { b.guard = true; msg.push(T.guard); }
  // Desaparecer no cuela dos veces seguidas
  if (e === 'away') {
    if (b.awayLast) { b.awayLast = false; msg.push(T.awayFail); return { msg, hit: null, next: 'foe' }; }
    b.away = true;
  }
  b.awayLast = e === 'away';

  if (e === 'stall' && rng() < B.stallChance) {
    msg.push(T.stall);
    return { msg, hit: null, next: nextAfterPlayer(b, msg, data) };
  }
  if (e === 'gamble' && rng() < B.gambleFailChance) {
    me.hp = Math.max(0, me.hp - B.gambleFailCost);
    msg.push(fmt(T.gamble, { n: B.gambleFailCost }));
    return { msg, hit: 'me', next: nextAfterPlayer(b, msg, data) };
  }

  let hit = null;
  if (mv.dmg) {
    const fail = (text) => { msg.push(text); return { msg, hit: null, next: nextAfterPlayer(b, msg, data) }; };
    if (b.my.miss) { b.my.miss = false; return fail(T.missYou); }
    if (b.my.blind) { b.my.blind = false; if (rng() < B.blindChance) return fail(T.miss); }
    if (!mv.sure && rng() < B.missChance) return fail(T.miss);
    if (b.foeShield) { b.foeShield = false; return fail(fmt(T.foeDodged, { rival: R })); }

    const [mult, why] = b.def.eff[mv.id] || [1];
    const [lo, hi] = B.damageVariance;
    let dmg = mv.dmg * mult * (lo + rng() * (hi - lo)) * (b.boost ? B.boostMultiplier : 1);
    if (b.my.weak) { dmg *= B.weakMultiplier; b.my.weak--; }
    if (b.foeGuard) { dmg *= B.guardMultiplier; b.foeGuard = false; }
    dmg = Math.round(dmg);
    b.boost = false;
    if (why) msg.push(why);
    if (mult > 1) msg.push(T.superEffective);
    else if (mult < 1) msg.push(T.notEffective);
    if (e === 'stun') { b.stun = true; msg.push(fmt(T.status.stun, { rival: R })); }
    if (e === 'weak') { b.weak = B.weakTurns; msg.push(fmt(T.status.weak, { rival: R })); }
    if (e === 'blind') { b.blind = true; msg.push(fmt(T.status.blind, { rival: R })); }
    if (e === 'confuse') { b.confuse = true; msg.push(fmt(T.status.confuse, { rival: R })); }
    if (dmg > 0) {
      b.foe.hp = Math.max(0, b.foe.hp - dmg);
      hit = 'foe';
    }
  }
  return { msg, hit, next: nextAfterPlayer(b, msg, data) };
}

function pickAction(b, ai, rng) {
  for (let i = 0; i < ai.length; i++) {
    const a = ai[i];
    if (!a.if) continue;
    if (a.once && b.used[i]) continue;
    const ok = (a.if.foeHpBelow === undefined || b.foe.hp < (a.if.foeHpBelow * b.foe.max) / 100)
      && (a.if.flag === undefined || b.flags[a.if.flag]);
    if (ok) {
      if (a.once) b.used[i] = true;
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

const HARMFUL = ['stunYou', 'weakYou', 'blindYou', 'confuseYou', 'missYou'];

export function foeTurn(b, data, rng = Math.random) {
  // Joseja vuelve de Desaparecer con el bebé: hace daño y luego el rival juega su turno normal
  if (b.away) {
    b.away = false;
    b.foe.hp = Math.max(0, b.foe.hp - data.balance.awayDamage);
    const pre = data.texts.battle.awayReturn.map((s) => fmt(s, { rival: b.def.name }));
    if (b.foe.hp <= 0) return { msg: pre, hit: 'foe', next: 'win' };
    const r = foeAct(b, data, rng);
    return { ...r, msg: [...pre, ...r.msg], preHit: 'foe' };
  }
  return foeAct(b, data, rng);
}

function foeAct(b, data, rng) {
  const T = data.texts.battle;
  const B = data.balance;
  const R = b.def.name;
  const myName = () => nameOf(activeMember(b).id, data);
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

  const a = pickAction(b, b.def.ai, rng);
  const pick = a.pick ? a.pick[Math.floor(rng() * a.pick.length)] : '';
  if (a.sets) b.flags[a.sets] = true;
  if (a.clears) b.flags[a.clears] = false;
  if (a.chance !== undefined && rng() >= a.chance) {
    return { msg: (a.failMsg || [T.foeFail]).map((s) => fmt(s, { pick, rival: R })), hit: null, next: 'menu' };
  }
  const msg = a.msg.map((s) => fmt(s, { pick, rival: R, name: myName() }));
  if (a.heal) b.foe.hp = Math.min(b.foe.max, b.foe.hp + a.heal);
  if (a.effect === 'dodge') { b.foeShield = true; msg.push(fmt(T.foeBuff.dodge, { rival: R })); }
  if (a.effect === 'guard') { b.foeGuard = true; msg.push(fmt(T.foeBuff.guard, { rival: R })); }

  const harmful = a.dmg || HARMFUL.includes(a.effect);
  if (harmful && b.shield) {
    b.shield = false;
    msg.push(T.shield);
    return { msg, hit: null, next: 'menu' };
  }
  if (HARMFUL.includes(a.effect)) {
    b.my[a.effect.replace('You', '')] = a.effect === 'weakYou' ? B.weakTurns : true;
    msg.push(fmt(T.myStatus[a.effect], { name: myName() }));
  }

  let hit = null;
  if (a.dmg) {
    let d = Array.isArray(a.dmg) ? a.dmg[0] + Math.floor(rng() * (a.dmg[1] - a.dmg[0] + 1)) : a.dmg;
    d *= b.foeDmgMult;
    if (b.weak) { d *= B.weakMultiplier; b.weak--; }
    if (b.guard) { d *= B.guardMultiplier; b.guard = false; }
    d = Math.round(d);
    if (d) {
      // preparado para rivales que atacan a todo el equipo (target: 'all'); en la Fase 2 no hay ninguno
      const targets = a.target === 'all'
        ? b.team.filter((m, i) => !b.out.has(i) && m.hp > 0)
        : [activeMember(b)];
      targets.forEach((m) => { m.hp = Math.max(0, m.hp - d); });
      hit = 'me';
      msg.push(fmt(a.target === 'all' ? T.hurtAll : T.hurt, { n: d, name: myName() }));
      if (a.target === 'all') b.team.forEach((m, i) => { if (m.hp <= 0 && i !== b.active) b.out.add(i); });
    }
  }
  return { msg, hit, next: checkFaint(b, msg, data) || 'menu' };
}
