// Lógica de combate sin Phaser: daño, eficacia, estados y equipo (GDD > Combate y docs/fase2.md).
// Recibe los datos por parámetro para poder usarla tanto en el juego como en scripts/simulate.mjs.
//
// data = { characters, moves, effectiveness, rivals, texts, balance }
// team = [{ id, hp }, ...]: el equipo. El combate cambia hp en esos mismos objetos,
//        así la Paciencia se arrastra de un combate a otro.
// Cada turno devuelve { msg: [...], hit: 'foe' | 'me' | null, next }
// next: 'foe' (le toca al rival), 'menu' (te toca a ti), 'faint' (el que está en pista se ha ido a casa
//       y hay que elegir a otro), 'win' o 'lose' (todo el equipo se ha ido a casa).

// {n} pone el valor, y {n|punto|puntos} el singular o el plural según el valor
export function fmt(str, vars = {}) {
  return str.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (m, k, uno, varios) => (Number(vars[k]) === 1 ? uno : varios)).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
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

// ---------- duelos (src/data/duels.json) ----------
// Cada duelo "a|b" vale en los dos sentidos y trae los 3 ataques de cada uno contra el otro,
// con su eficacia (2 / 1 / 0.5), su frase y sus fx. Juan versión Valencia usa los de Juan.
const charOf = (id, data) => (data.characters.characters[id] ? id : data.rivals[id]?.aiOf || id);

export function duelMoves(attacker, target, data) {
  const a = charOf(attacker, data), t = charOf(target, data);
  const d = data.duels && (data.duels[`${a}|${t}`] || data.duels[`${t}|${a}`]);
  return d && d[a] ? d[a] : null;
}

const FX_ORDER = ['villaRhyme', 'selfHeal', 'skipTurn', 'nextMiss', 'foeRage'];

// Lo que sale en ATACAR: los ataques del duelo contra este rival o, si no hay duelo, los de moves.json.
// El orden de los 3 se baraja una vez por combate y amigo (b.order), para que el súper eficaz no salga
// siempre el primero; playerTurn usa la misma lista, así que el índice elegido es el de este orden.
export function movesOf(b, data) {
  const id = activeMember(b).id;
  const duel = duelMoves(id, b.rivalId, data);
  let list = data.moves[id];
  if (duel) {
    const D = data.texts.battle.duelDesc;
    list = duel.map((m) => {
      const k = FX_ORDER.find((f) => m.fx && m.fx[f] !== undefined);
      return { ...m, name: m.n, duel: true, desc: fmt(D[k] || D.plain, { n: m.fx && m.fx[k] }) };
    });
  }
  const o = b.order && b.order[id];
  return o && list && o.length === list.length ? o.map((i) => list[i]) : list;
}

// Eficacia de un ataque contra el rival de este combate (2 / 1 / 0,5), o null si no hace daño.
export function moveEff(b, mv) {
  if (!mv) return null;
  if (mv.duel) return mv.eff;
  if (!mv.dmg) return null;
  return (b.def.eff[mv.id] || [1])[0];
}

const shuffled = (n, rng) => {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Villa rima con la última cifra de lo último que ha ganado el otro (o de su Paciencia/Pereza si no ha ganado nada).
function rhymeLine(b, target, data) {
  const n = b.gain[target] ?? (target === 'foe' ? b.foe.hp : activeMember(b).hp);
  return fmt(data.texts.battle.villaRhyme, { n, rima: data.duels._villaRhymes[String(n % 10)] });
}

// El especial de cada uno (data/especiales.json): sale solo, una vez por combate, cuando va justo y ataca.
// Devuelve sus frases ([] si no toca) y deja puesto su efecto; el "fuerte" se queda en b.fuerte para ese ataque.
function especial(b, side, data) {
  const E = data.especiales;
  const me = activeMember(b);
  const id = side === 'me' ? me.id : charOf(b.rivalId, data);
  const S = E && E.personajes[id];
  const frac = side === 'me' ? me.hp / data.balance.maxHp : b.foe.hp / b.foe.max;
  b.especial ||= new Set();
  const key = `${side}:${id}`;
  if (!S || frac > E.umbral || b.especial.has(key)) return [];
  b.especial.add(key);
  const yo = side === 'me' ? nameOf(id, data) : b.def.name, el = side === 'me' ? b.def.name : nameOf(me.id, data);
  const mio = side === 'me';
  if (S.efecto === 'fuerte') b.fuerte = E.fuerte;
  if (S.efecto === 'esquiva') { if (mio) b.shield = true; else b.foeShield = true; }
  if (S.efecto === 'aguanta') { if (mio) b.guard = true; else b.foeGuard = true; }
  if (S.efecto === 'aturde') { if (mio) b.stun = true; else b.my.stun = true; }
  if (S.efecto === 'flojo') { if (mio) b.weak = E.flojo; else b.my.weak = E.flojo; }
  const especialName = (data.characters.characters[id]?.special || '').toUpperCase();
  return [fmt(E.usa, { yo, especial: especialName }), S.say, fmt(E.efectos[S.efecto], { el })];
}

// lo más que puede quitar un golpe del rival (balance.maxGolpe, en fracción de tu Paciencia máxima)
// el golpe que va con su especial de «pega más» puede algo más (maxGolpeEspecial)
const tope = (d, data, especial = false) => Math.min(d, Math.floor(data.balance.maxHp * data.balance[especial ? 'maxGolpeEspecial' : 'maxGolpe']));

// Un ataque de duelo. side: quién ataca ('me' = tu amigo en pista, 'foe' = el rival).
function duelHit(b, m, side, data, rng) {
  const T = data.texts.battle;
  const B = data.balance;
  const me = activeMember(b);
  const R = b.def.name;
  const meName = nameOf(me.id, data);
  const other = side === 'me' ? 'foe' : 'me';
  const fuerte = especial(b, side, data);
  const msg = [...fuerte, m.say];
  const mas = b.fuerte || 1;
  b.fuerte = 0;
  if (m.fx && m.fx.villaRhyme) msg.push(rhymeLine(b, other, data));
  const usa = fuerte.length ? { especial: side } : {}; // para que la pantalla lo celebre
  const fail = (text) => { msg.push(text); return { msg, hit: null, ...usa }; };

  if (side === 'me') {
    const sure = b.sure > 0; // chicles: los 2 siguientes ataques no fallan
    if (sure) b.sure--;
    if (b.my.miss && !sure) { b.my.miss = false; return fail(T.missYou); }
    if (b.my.blind && !sure) { b.my.blind = false; if (rng() < B.blindChance) return fail(T.miss); }
    if (!sure && rng() < B.missChance) return fail(T.miss);
    if (b.foeShield) { b.foeShield = false; return fail(fmt(T.foeDodged, { rival: R })); }
  } else {
    if (b.foeMiss) { b.foeMiss = false; return fail(fmt(T.foeMissed, { rival: R })); }
    if (b.shield) { b.shield = false; return fail(T.shield); }
    if (rng() < B.missChance) return fail(fmt(T.foeMissed, { rival: R }));
  }

  if (m.why) msg.push(m.why);
  if (m.eff > 1) msg.push(T.superEffective);
  else if (m.eff < 1) msg.push(T.notEffective);

  // fx antes del daño, para que una curación "por la culata" no resucite a nadie
  const fx = m.fx || {};
  const names = { me: meName, foe: R };
  const heal = (who, n) => {
    if (who === 'foe') b.foe.hp = Math.min(b.foe.max, b.foe.hp + n);
    else me.hp = Math.min(B.maxHp, me.hp + n);
    b.gain[who] = n;
  };
  if (fx.foeHeal) { heal(other, fx.foeHeal); msg.push(fmt(T.fx.foeHeal, { name: names[other], n: fx.foeHeal })); }
  if (fx.selfHeal) { heal(side, fx.selfHeal); msg.push(fmt(T.fx.selfHeal, { name: names[side], n: fx.selfHeal })); }
  if (fx.foeRage) {
    if (side === 'me') b.foeRage = true; else b.my.rage = true;
    msg.push(fmt(T.fx.foeRage, { name: names[other] }));
  }
  if (fx.skipTurn) {
    if (side === 'me') b.stun = true; else b.my.stun = true;
    msg.push(fmt(T.fx.skipTurn, { name: names[other] }));
  }
  if (fx.nextMiss) {
    if (side === 'me') b.foeMiss = true; else b.my.miss = true;
    msg.push(fmt(T.fx.nextMiss, { name: names[other] }));
  }

  const [lo, hi] = B.damageVariance;
  let d = B.duelDmg * m.eff * mas * (lo + rng() * (hi - lo));
  if (side === 'me') {
    if (b.boost) { d *= B.boostMultiplier; b.boost = false; }
    if (b.moral) { d *= B.moralMultiplier; b.moral = false; }
    if (b.my.rage) { d *= B.rageMultiplier; b.my.rage = false; }
    if (b.my.weak) { d *= B.weakMultiplier; b.my.weak--; }
    if (b.foeGuard) { d *= B.guardMultiplier; b.foeGuard = false; }
  } else {
    d *= b.foeDmgMult;
    if (b.foeRage) { d *= B.rageMultiplier; b.foeRage = false; }
    if (b.weak) { d *= B.weakMultiplier; b.weak--; }
    if (b.guard) { d *= B.guardMultiplier; b.guard = false; }
  }
  d = Math.max(1, Math.round(d));
  if (side === 'foe') d = tope(d, data, mas > 1);
  if (side === 'me') {
    b.foe.hp = Math.max(0, b.foe.hp - d);
    return { msg, hit: 'foe', ...usa };
  }
  me.hp = Math.max(0, me.hp - d);
  msg.push(fmt(T.hurt, { n: d, name: meName }));
  return { msg, hit: 'me', n: d, normal: mas <= 1, ...usa };
}

// Pereza inicial: la del rival más un extra por cada amigo del equipo además del primero.
export function foeMaxHp(def, teamSize, data) {
  return Math.round(def.hp + data.balance.foeHpPerFriend * Math.max(0, teamSize - 1));
}

export function createBattle(rivalId, team, data, opts = {}) {
  const def = rivalDef(rivalId, data);
  const size = opts.scaleAs || team.length; // scaleAs: solo para el simulador
  // el primer combate de la noche es el más fácil (balance.primerCombate): a Alvarito, más todavía
  const PC = opts.primero ? data.balance.primerCombate : null;
  const facil = PC ? PC[rivalId] || PC.otros : { hp: 1, dmg: 1 };
  // lo duro que es cada uno (balance.rivales), ajustado con npm run sim -- combates
  const duro = data.balance.rivales?.[rivalId] || { hp: 1, dmg: 1 };
  const max = Math.round(foeMaxHp(def, size, data) * facil.hp * duro.hp);
  const b = {
    rivalId, def, team,
    out: new Set(), // índices que se han ido a casa en este combate
    active: 0,
    foe: { hp: max, max },
    breath: data.balance.breathUses,
    used: {}, flags: {},
    // Cis picado tras el truquet, y el rival aprieta más cuanto más grande es el equipo
    foeDmgMult: facil.dmg * duro.dmg * (opts.foeDmgMult || 1) * (1 + (data.balance.foeDmgPerFriend || 0) * Math.max(0, size - 1)),
    // a tu favor (se pierden al cambiar de amigo)
    shield: false, guard: false, boost: false,
    // moral alta (ganar al truc o al futbolín): el primer ataque que pega hace x moralMultiplier
    moral: !!opts.moral,
    // la mochila del estanco: { id: cuántos } (el mismo objeto de state.bag, se gasta ahí)
    bag: opts.bag || null,
    sure: 0, // ataques que quedan sin fallar (chicles)
    // al rival
    stun: false, weak: false, blind: false, confuse: false, away: false,
    foeShield: false, foeGuard: false, foeMiss: false, foeRage: false,
    gain: { foe: null, me: null }, // lo último que ha recuperado cada lado (para las rimas de Villa)
    // a ti (se pierden al cambiar de amigo). weak cuenta los ataques que quedan flojos
    my: { stun: false, weak: false, blind: false, confuse: false, miss: false, rage: false },
  };
  // el orden de los ataques de cada amigo, barajado al empezar el combate (no en cada turno)
  b.order = {};
  team.forEach((m) => { b.order[m.id] = shuffled(3, opts.rng || Math.random); });
  // empieza el primero que tenga Paciencia
  b.active = Math.max(0, team.findIndex((m) => m.hp > 0));
  // tabaco a Alvarito antes de su combate: empieza con menos Pereza
  if (opts.foeStartFrac) b.foe.hp = Math.max(1, Math.round(b.foe.max * opts.foeStartFrac));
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
  b.my = { stun: false, weak: false, blind: false, confuse: false, miss: false, rage: false };
  b.gain.me = null;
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

// Objetos del estanco que se usan en combate (docs/fase5.md, sección 4.1). Gastan el turno salvo los chicles;
// el Pack del Tinder solo vale contra Villa: un golpe súper eficaz (con otro rival avisa y no gasta nada).
export const BATTLE_ITEMS = ['tabaco', 'vaper', 'monster', 'pipas', 'chicles', 'tinder'];
export const bagBattleItems = (bag) => BATTLE_ITEMS.filter((id) => bag && bag[id] > 0);

// el Pack del Tinder: Villa tiene que ser el rival
export const valeTinder = (b) => b.rivalId === 'villa';

function useItem(b, id, data, rng) {
  const T = data.modos.objeto;
  const E = data.balance.estanco;
  const max = data.balance.maxHp;
  const me = activeMember(b);
  const name = nameOf(me.id, data);
  if (!b.bag || !(b.bag[id] > 0)) return { msg: [T.vacio], hit: null, next: 'menu' };
  const heal = (m, frac) => { const n = Math.min(max - m.hp, Math.round(max * frac)); m.hp += n; return n; };
  const say = (lines, n) => lines.map((x) => fmt(x, { name, n }));
  if (id === 'tinder' && !valeTinder(b)) return { msg: T.tinderNo.map((x) => fmt(x, { rival: b.def.name })), hit: null, next: 'menu' };
  b.bag[id]--;
  if (id === 'tabaco') {
    const n = heal(me, me.id === 'alvarito' ? E.tabacoAlvarito : E.tabaco);
    b.gain.me = n;
    return { msg: say(T.tabaco, n), hit: null, next: 'foe' };
  }
  if (id === 'vaper') {
    if (rng() < E.vaperPillado) return { msg: say(T.vaperPillado), hit: null, next: 'foe' };
    const n = heal(me, E.vaper);
    b.gain.me = n;
    return { msg: say(T.vaper, n), hit: null, next: 'foe' };
  }
  if (id === 'monster') {
    if (!E.monsterSi.includes(me.id)) return { msg: say(T.monsterNo), hit: null, next: 'foe' };
    const n = heal(me, E.monster);
    b.gain.me = n;
    return { msg: say(T.monster, n), hit: null, next: 'foe' };
  }
  if (id === 'pipas') {
    let n = 0;
    b.team.forEach((m, i) => { if (!b.out.has(i) && m.hp > 0) n = Math.max(n, heal(m, E.pipas)); });
    return { msg: say(T.pipas, Math.round(max * E.pipas)), hit: null, next: 'foe' };
  }
  if (id === 'chicles') {
    b.sure = E.chicles;
    return { msg: say(T.chicles), hit: null, next: 'menu' }; // no gasta el turno
  }
  // le enseñas un match: súper eficaz, y no falla
  const [lo, hi] = data.balance.damageVariance;
  b.foe.hp = Math.max(0, b.foe.hp - Math.round(data.balance.duelDmg * 2 * (lo + rng() * (hi - lo))));
  const msg = say(T.tinder);
  return { msg, hit: 'foe', next: nextAfterPlayer(b, msg, data) };
}

// action: 0-2 ataques, 3 respirar, { switch: i } cambiar de amigo (gasta el turno), { item: id del estanco }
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
  if (typeof action === 'object' && action.item) return useItem(b, action.item, data, rng);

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
    b.gain.me = B.breathHeal;
    return { msg: T.breatheUse.map((s) => fmt(s, { n: B.breathHeal })), hit: null, next: 'foe' };
  }

  const list = movesOf(b, data);
  if (list[action] && list[action].duel) {
    const r = duelHit(b, list[action], 'me', data, rng);
    return { ...r, next: nextAfterPlayer(b, r.msg, data) };
  }

  const mv = list[action];
  const R = b.def.name;
  const say = (mv.sayByRival && mv.sayByRival[b.rivalId]) || mv.say;
  const msg = [say];
  const e = mv.effect;

  if (e === 'heal' || e === 'boost') {
    me.hp = Math.min(B.maxHp, me.hp + mv.heal);
    b.gain.me = mv.heal;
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
    const sure = b.sure > 0; // chicles
    if (sure) b.sure--;
    if (b.my.miss && !sure) { b.my.miss = false; return fail(T.missYou); }
    if (b.my.blind && !sure) { b.my.blind = false; if (rng() < B.blindChance) return fail(T.miss); }
    if (!mv.sure && !sure && rng() < B.missChance) return fail(T.miss);
    if (b.foeShield) { b.foeShield = false; return fail(fmt(T.foeDodged, { rival: R })); }

    const [mult, why] = b.def.eff[mv.id] || [1];
    const [lo, hi] = B.damageVariance;
    let dmg = mv.dmg * mult * (lo + rng() * (hi - lo)) * (b.boost ? B.boostMultiplier : 1);
    if (b.my.weak) { dmg *= B.weakMultiplier; b.my.weak--; }
    if (b.foeGuard) { dmg *= B.guardMultiplier; b.foeGuard = false; }
    if (b.moral) { dmg *= B.moralMultiplier; b.moral = false; }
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

// conditionalOnly: solo mira las acciones con 'if' (las especiales del rival) y si no toca ninguna devuelve null
function pickAction(b, ai, rng, conditionalOnly = false) {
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
  if (conditionalOnly) return null;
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

  // en un duelo el rival usa sus 3 ataques contra el amigo que está en pista (salvo sus jugadas especiales con 'if')
  const duel = duelMoves(b.rivalId, activeMember(b).id, data);
  const special = duel ? pickAction(b, b.def.ai, rng, true) : null;
  if (duel && !special) {
    const r = duelHit(b, duel[Math.floor(rng() * duel.length)], 'foe', data, rng);
    return { ...r, next: checkFaint(b, r.msg, data) || 'menu' };
  }
  const a = special || pickAction(b, b.def.ai, rng);
  const pick = a.pick ? a.pick[Math.floor(rng() * a.pick.length)] : '';
  if (a.sets) b.flags[a.sets] = true;
  if (a.clears) b.flags[a.clears] = false;
  if (a.chance !== undefined && rng() >= a.chance) {
    return { msg: (a.failMsg || [T.foeFail]).map((s) => fmt(s, { pick, rival: R })), hit: null, next: 'menu' };
  }
  const msg = a.msg.map((s) => fmt(s, { pick, rival: R, name: myName() }));
  if (a.heal) { b.foe.hp = Math.min(b.foe.max, b.foe.hp + a.heal); b.gain.foe = a.heal; }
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
    d = tope(Math.round(d), data);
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
