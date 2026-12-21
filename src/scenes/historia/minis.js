// Minijuegos de los capítulos del modo HISTORIA: cada uno recibe la escena del capítulo (para lanzar
// escenas, diálogos y leer la partida) y el paso o sitio del JSON, y devuelve { ok, foto }.
import { data, charName } from '../../data/index.js';
import { everyone, historia } from '../../systems/historia.js';
import { fmt } from '../../systems/battle.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const capMinis = (ch) => ch.def.minis || {};

// los minijuegos nuevos de un capítulo se desbloquean también en MINIJUEGOS
async function unlock(ch, id) {
  if (!historia.unlockMini(id)) return;
  const name = (data.modos.juegos || data.modos.minis?.juegos || []).find((j) => j.id === id)?.name || id;
  await ch.ask([['', fmt(ch.U.miniNuevo, { x: name })]]);
}

export const MINIS = {
  // la caravana de ida o de vuelta (peajes y gasolina se apuntan al Tricount)
  async caravana(ch, p) {
    const run = ch.run;
    const M = capMinis(ch).caravana;
    const cfg = M.cfg[p.cfg];
    const res = await ch.play('Caravana', { cfg, textos: M, miCoche: run.flags.miCoche });
    (res.tareas || []).forEach((t) => ch.mark(t));
    [...(cfg.peajes || []).map((x) => ({ ...x, concepto: 'peajes' })), ...(cfg.gasolina || []).map((x) => ({ ...x, concepto: 'gasolina' }))]
      .forEach((x) => ch.pay({ who: x.who, concepto: x.concepto, total: x.total }));
    if (cfg.peajes) await ch.ask([['', M.peaje]]);
    await unlock(ch, 'caravana');
    return { ok: res.ok, foto: res.foto || null };
  },

  // descenso del Sella con el compa elegido
  async sella(ch) {
    const run = ch.run;
    const compa = run.flags.compa && run.flags.compa !== run.me ? run.flags.compa : run.team.find((i) => i !== run.me);
    const res = await ch.play('Sella', { T: capMinis(ch).sella, compa, compaName: charName(compa) });
    await unlock(ch, 'sella');
    return { ok: res.ok };
  },

  async sidra(ch) {
    const res = await ch.play('Sidra', { T: capMinis(ch).sidra });
    await unlock(ch, 'sidra');
    return { ok: res.ok, foto: res.ok ? true : null };
  },

  async alpacas(ch) {
    const res = await ch.play('Alpacas', { T: capMinis(ch).alpacas });
    return { ok: res.ok, foto: res.ok ? 'alpaca' : null };
  },

  async museo(ch) {
    const res = await ch.play('Museo', { T: capMinis(ch).museo });
    return { ok: res.ok };
  },

  // chuletón a la barbacoa y curry de Alvarito: la cocina del concurso de paellas con otra receta
  async barbacoa(ch) {
    const res = await ch.play('Cocina', { cfg: { ...capMinis(ch).barbacoa, style: 'parrilla' } });
    return { ok: res.tier !== 'mal', foto: res.score >= 50 ? true : null };
  },

  async curry(ch) {
    const res = await ch.play('Cocina', { cfg: { ...capMinis(ch).curry, style: 'olla' } });
    return { ok: res.tier !== 'mal' };
  },

  // karting de verdad: sin flotador ni trampas, contra los del viaje
  async karting(ch) {
    const run = ch.run;
    const M = capMinis(ch).karting;
    await ch.ask(M.intro);
    const res = await ch.play('Kart', { me: run.me, rivals: run.team.filter((i) => i !== run.me), sinFlotador: true });
    const ok = res.pos <= 3;
    if (ok) await ch.ask([['', M.ok]]);
    return { ok };
  },

  // futbolín de la casa: tú y uno al azar contra otros dos
  async futbolin(ch) {
    const run = ch.run;
    const [p, r1, r2] = shuffle(run.team.filter((id) => id !== run.me));
    const out = await ch.play('Futbolin', { teams: [{ fwd: run.me, gk: p }, { fwd: r1, gk: r2 }], role: 'fwd' });
    return { ok: !!out.win };
  },

  // torneo de truc: los campeones (Alex y Juan) defienden el título
  async truc(ch) {
    const run = ch.run;
    const M = capMinis(ch).truc;
    const champs = M.campeones;
    const others = shuffle(run.team.filter((id) => id !== run.me && !champs.includes(id)));
    let seats;
    if (champs.includes(run.me)) seats = [run.me, others[0], champs.find((c) => c !== run.me), others[1]];
    else seats = [run.me, champs[0], others[0], champs[1]];
    await ch.ask([['', M.intro]]);
    const out = await ch.play('Truc', { mode: 'game', seats });
    await ch.ask([['', out.win ? M.gana : M.pierde]]);
    return { ok: !!out.win };
  },
};

export { shuffle, capMinis, everyone, data };
