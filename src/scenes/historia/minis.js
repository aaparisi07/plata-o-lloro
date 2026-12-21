// Minijuegos de los capítulos del modo HISTORIA: cada uno recibe la escena del capítulo (para lanzar
// escenas, diálogos y leer la partida) y el paso o sitio del JSON, y devuelve { ok, foto }.
import { data } from '../../data/index.js';
import { everyone } from '../../systems/historia.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const capMinis = (ch) => ch.def.minis || {};

export const MINIS = {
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
