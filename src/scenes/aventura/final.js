import { av, guardar, flag, setFlag, vencido } from '../../systems/aventura.js';
import { U, say } from './avui.js';
import { avSfx } from '../../systems/avaudio.js';
import { escena } from './escenas.js';

// El final de la Aventura, como métodos de AvWorldScene. Fase 8 (docs/aventura-fase8.md): la plaza de la Catedral
// con Fredy, la escalera del Micalet, la pizarra de la Operación Silencio y el combate final contra Javi.
const M = () => U.micalet;
const espera = (s, ms) => new Promise((r) => s.time.delayedCall(ms, r));

export const final = {
  setupFinal() {},

  updateFinal() {},

  // eventos de casilla de esta fase (true si ha pasado algo)
  pasoFinal() {
    for (const e of this.def.eventos || []) {
      if (e.x !== av.x || e.y !== av.y) continue;
      if (e.si_no && (flag(e.si_no) || vencido(e.si_no))) continue;
      if (e.si && !flag(e.si)) continue;
      if (e.accion === 'fredyCatedral') { this.fredyCatedral(); return true; }
      if (e.accion === 'silencio') { this.pizarraSilencio(); return true; }
      if (e.accion === 'javiMicalet') { this.javiMicalet(); return true; }
    }
    return false;
  },

  async hablarFinal(a) {
    const n = a.def || {};
    if (n.accion === 'fredyCatedral') {
      if (flag('fredyCatedral')) { await this.talk(M().fredyOtra); return true; }
      await this.fredyCatedral(true);
      return true;
    }
    if (n.accion === 'javiMicalet') { await this.javiMicalet(); return true; }
    return false;
  },

  async afterFinal(tras) {
    if (tras.id === 'javi_micalet' && tras.resultado === 'victoria') { await this.javiPierde(); return true; }
    return false;
  },

  // ---------- fase 8 ----------

  async fredyCatedral(hablando = false) {
    this.busy = true;
    const f = this.actors.find((b) => b.def?.id === 'fredyCatedral');
    if (f && !hablando) { this.exclaim(f.sprite); await espera(this, 500); }
    this.retrato('fredy');
    await say(this, M().fredy, { p: av.prota.nombre });
    this.quitarRetrato();
    setFlag('fredyCatedral');
    guardar();
    this.busy = false;
  },

  async pizarraSilencio() {
    this.busy = true;
    setFlag('silencioVisto');
    await escena(this, 'operacion_silencio', M().silencio);
    this.busy = false;
  },

  async javiMicalet() {
    this.busy = true;
    const j = this.actors.find((b) => b.def?.id === 'javiMicalet');
    if (j) { this.exclaim(j.sprite); await espera(this, 500); }
    this.retrato('boss_javi');
    await say(this, M().javiLlega);
    this.retrato('boss_javi', true);
    await say(this, [['JAVI', U.entrenadores.javi_micalet.reto]]);
    this.battle({ tipo: 'entrenador', id: 'javi_micalet' });
  },

  // al perder Javi: 200 notificaciones, los reclutas se van, la campana suena y el Micalet sale volando
  async javiPierde() {
    this.busy = true;
    avSfx('notificaciones');
    await escena(this, 'javi_notificaciones', M().notificaciones, {
      antes: async (im) => {
        // la pantalla se llena de globos de mensaje
        for (let i = 0; i < 3; i++) { this.cameras.main.shake(140, 0.006); await espera(this, 260); }
        im.setTint(0xffffff);
      },
    });
    this.retrato('clase_recluta_visto');
    await say(this, M().reclutasSeVan);
    await say(this, M().campana);
    this.quitarRetrato();
    avSfx('campana');
    await escena(this, 'micalet_vuela', M().vuela, { antes: async () => { await espera(this, 900); } });
    setFlag('javiMicalet');
    setFlag('javi_vencido');
    setFlag('micaletLibre'); // el Micalet vuelve al campanario después de la Liga (post-juego)
    guardar();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },
};
