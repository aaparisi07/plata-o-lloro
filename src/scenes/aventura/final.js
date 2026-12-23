import { av, guardar, flag, setFlag, vencido, addObjeto } from '../../systems/aventura.js';
import { U, say, say1 } from './avui.js';
import { avSfx } from '../../systems/avaudio.js';
import { escena } from './escenas.js';
import { AV } from '../../data/aventura.js';
import { W, H } from '../../systems/dialog.js';
import { jingle } from './avui.js';

// El final de la Aventura, como métodos de AvWorldScene. Fase 8 (docs/aventura-fase8.md): la plaza de la Catedral
// con Fredy, la escalera del Micalet, la pizarra de la Operación Silencio y el combate final contra Javi.
// Fase 9 (docs/aventura-fase9.md): la Ruta Victòria de noche, Fredy 6 en la puerta de la Liga, la recepción, las cinco
// salas del Alto Mando, Alex y la Sala de la fama.
const M = () => U.micalet;
const L = () => U.liga;
export const LIGA = ['alto_erika', 'alto_sonia', 'alto_claudia', 'alto_sandra', 'alto_irene', 'campeon_alex'];
const espera = (s, ms) => new Promise((r) => s.time.delayedCall(ms, r));
const nombreDe = (id) => (AV.entrenadores.entrenadores[id]?.nombre || '').toUpperCase();
const jingleObjeto = (s) => jingle(s, 'jingle_objeto');

export const final = {
  setupFinal() {
    // en la recepción de la Liga se empieza de cero: las cinco y Alex vuelven a estar (si perdiste o para repetirla)
    if (av.mapa === 'liga_recepcion') av.vencidos = av.vencidos.filter((id) => !LIGA.includes(id));
  },

  updateFinal() {
    // los puentes de la Ruta Victòria se vuelven transparentes cuando pasas por debajo
    if (!this.def.puente || !this.encima) return;
    const dentro = this.def.puente.some(([x0, y0, x1, y1]) => av.x >= x0 && av.x <= x1 && av.y >= y0 && av.y <= y1);
    const a = dentro ? 0.45 : 1;
    if (this.puenteAlfa !== a) { this.puenteAlfa = a; for (const im of this.encima) im.setAlpha(a); }
  },

  // eventos de casilla de esta fase (true si ha pasado algo)
  pasoFinal() {
    for (const e of this.def.eventos || []) {
      if (e.x !== av.x || e.y !== av.y) continue;
      if (e.si_no && (flag(e.si_no) || vencido(e.si_no))) continue;
      if (e.si && !flag(e.si)) continue;
      if (e.accion === 'fredyCatedral') { this.fredyCatedral(); return true; }
      if (e.accion === 'silencio') { this.pizarraSilencio(); return true; }
      if (e.accion === 'javiMicalet') { this.javiMicalet(); return true; }
      if (e.accion === 'fredyLiga') { this.fredyLiga(); return true; }
      if (e.accion === 'altoMando') { this.altoMando(e.quien); return true; }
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
    if (n.accion === 'fredyLiga') {
      if (flag('fredy6Ok')) { this.retrato('fredy'); await this.talk(L().fredyOtra); this.quitarRetrato(); return true; }
      await this.fredyLiga(true);
      return true;
    }
    if (n.accion === 'recepcionLiga') {
      await say(this, L().recepcion);
      this.quitarRetrato();
      await new Promise((res) => this.overlay('AvShop', {}, res));
      this.busy = false;
      return true;
    }
    if (n.accion === 'altoMando') {
      if (vencido(n.quien)) { this.retrato(n.retrato || n.quien); await this.talk([[nombreDe(n.quien), U.entrenadores[n.quien].despues]]); this.quitarRetrato(); return true; }
      await this.altoMando(n.quien, true);
      return true;
    }
    return false;
  },

  // la puerta del fondo de la recepción: se pregunta antes de entrar (dentro no hay vuelta atrás)
  async puertaLiga(p) {
    if (!p.liga || av.mapa !== 'liga_recepcion') return true;
    const r = await say1(this, L().entrar[0][1], {}, [U.centro.si, U.centro.no]);
    return r === 0;
  },

  async afterFinal(tras) {
    if (tras.id === 'javi_micalet' && tras.resultado === 'victoria') { await this.javiPierde(); return true; }
    if (tras.id === 'fredy6' && tras.resultado === 'victoria') { await this.fredyVence(); return true; }
    if (tras.id === 'campeon_alex' && tras.resultado === 'victoria') { await this.campeon(); return true; }
    if (LIGA.includes(tras.id) && tras.resultado === 'victoria') {
      // la puerta de la sala se abre
      this.retrato(tras.id);
      await this.talk([[nombreDe(tras.id), U.entrenadores[tras.id].despues]]);
      this.quitarRetrato();
      avSfx('puerta');
      this.cameras.main.flash(200, 255, 255, 255);
      guardar();
      this.scene.restart({});
      return true;
    }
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
  // ---------- fase 9 ----------

  // Fredy 6 en la puerta de la Liga: escena liga_fredy y el sexto combate (con la última evolución del inicial con ventaja)
  async fredyLiga(hablando = false) {
    this.busy = true;
    const f = this.actors.find((b) => b.def?.id === 'fredyLiga');
    if (f && !hablando) { this.exclaim(f.sprite); await espera(this, 500); }
    await escena(this, 'liga_fredy', L().fredy, { vars: { p: av.prota.nombre } });
    this.retrato('fredy', true);
    await say(this, [['FREDY', U.entrenadores.fredy6.reto]]);
    this.battle({ tipo: 'entrenador', id: 'fredy6' });
  },

  async fredyVence() {
    this.busy = true;
    this.retrato('fredy');
    await say(this, L().fredyVence);
    this.quitarRetrato();
    setFlag('fredy6Ok');
    guardar();
    this.scene.restart({});
  },

  async altoMando(quien, hablando = false) {
    this.busy = true;
    const a = this.actors.find((b) => b.def?.quien === quien);
    if (a && !hablando) { this.exclaim(a.sprite); await espera(this, 500); }
    if (quien === 'campeon_alex') {
      // Alex enseña el planning antes del combate
      this.retrato('campeon_alex');
      await this.planning(L().alexPlanning);
    }
    this.retrato(quien, true);
    await say(this, [[nombreDe(quien), U.entrenadores[quien].reto]]);
    this.battle({ tipo: 'entrenador', id: quien });
  },

  // el planning de Alex (objetos/items/planning_alex.png) en grande encima de la caja de diálogo
  async planning(lineas) {
    const k = 'objetos/items/planning_alex';
    if (!this.textures.exists(k)) {
      this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
      this.load.image(k, `${k}.png`);
      await new Promise((r) => { this.load.once('complete', r); this.load.start(); });
    }
    const im = this.add.image(W / 2, (H - 72) / 2, k).setScrollFactor(0).setDepth(9852).setScale(3).setAlpha(0);
    this.tweens.add({ targets: im, alpha: 1, y: im.y - 4, duration: 300 });
    await say(this, lineas);
    im.destroy();
  },

  // al ganar a Alex: Sala de la fama, la Taronja d'Or (solo la primera vez), el trofeo y tu equipo apuntado con fecha
  async campeon() {
    this.busy = true;
    const primera = !flag('campeon');
    if (!primera) { this.retrato('campeon_alex'); await this.talk(L().otraVez); this.quitarRetrato(); }
    await escena(this, 'sala_fama', L().fama);
    if (primera) {
      addObjeto('taronja_dor', 1);
      jingleObjeto(this);
      await this.talk([['', L().taronja], ['', L().trofeo]]);
    }
    (av.fama ||= []).push({
      fecha: new Date().toLocaleDateString('es-ES'),
      equipo: av.equipo.map((m) => ({ id: m.id, nivel: m.nivel, mote: m.mote || null })), // en la Sala de la fama sale la forma normal
    });
    setFlag('campeon');
    av.ligas = (av.ligas || 0) + 1;
    guardar();
    if (this.finalJuego) { await this.finalJuego(primera); return; }
    this.scene.restart({});
  },
};
