import gimnasios from '../../data/historia/gimnasios.json';
import { W, addText } from '../../systems/dialog.js';
import { input } from '../../systems/input.js';
import { av, guardar, flag, setFlag, vencido } from '../../systems/aventura.js';
import { U, say } from './avui.js';
import { avSfx, avSfxCorto, music } from '../../systems/avaudio.js';
import { premioLider } from './acto2.js';

// Fase 7 del acto 3 (docs/aventura-fase7.md), como métodos de AvWorldScene: la mascletà del gimnasio de Alvarito
// ("Llega antes de la traca") y lo que pasa con la 8ª medalla (la campana del Micalet se corta).
const T = 16;
const G = gimnasios.alvarito;

export const acto3c = {
  setupActo3c() {
    this.masc = null;
    this.franjasIm = [];
    if (!this.def.alvarito) return;
    this.reloj = null;
    // la cuenta atrás, arriba y fija
    this.relojTxt = addText(this, W / 2, 30, '', '#ffffff').setOrigin(0.5, 0).setDepth(9700).setScrollFactor(0).setVisible(false);
    this.relojTxt.setBackgroundColor?.('#b2321e');
    this.relojTxt.setPadding?.(6, 3, 6, 3);
  },

  // ---------- la mascletà ----------
  empezarMascleta() {
    const F = this.def.alvarito.franjas;
    this.masc = { t: 0, fin: G.segundos * 1000, paso: -1, estados: F.map(() => ({ aviso: -1, humo: -1 })), ims: F.map(() => []) };
    music('mascleta');
    avSfx('petardo');
    this.relojTxt.setVisible(true);
    this.aviso(U.alvarito.empieza);
  },

  aviso(t) {
    const a = addText(this, W / 2, 58, t, '#ffffff').setOrigin(0.5, 0).setDepth(9700).setScrollFactor(0);
    a.setWordWrapWidth?.(W - 40, true);
    a.setBackgroundColor?.('#5a1a10');
    a.setPadding?.(6, 4, 6, 4);
    this.tweens.add({ targets: a, alpha: 0, delay: 1800, duration: 400, onComplete: () => a.destroy() });
  },

  enFranja(i, x, y) {
    const f = this.def.alvarito.franjas[i];
    return f.y.includes(y) && x >= f.x[0] && x <= f.x[1];
  },

  // ¿hay humo en esta casilla? (no se puede pasar)
  // y en una franja en rojo tampoco se entra (QA final: entrabas en una que ya iba a explotar); si ya estás dentro,
  // sí puedes moverte por ella para salir
  humoEn(x, y) {
    const m = this.masc;
    if (!m) return false;
    return m.estados.some((e, i) => (e.humo >= 0 || (e.aviso >= 0 && !this.enFranja(i, av.x, av.y))) && this.enFranja(i, x, y));
  },

  pintarFranja(i, tipo) {
    const m = this.masc;
    m.ims[i].forEach((im) => im.destroy());
    m.ims[i] = [];
    if (!tipo) return;
    const f = this.def.alvarito.franjas[i];
    for (const y of f.y) for (let x = f.x[0]; x <= f.x[1]; x++) {
      if (tipo === 'humo' && (x - f.x[0]) % 2 === 1) continue;
      const k = tipo === 'aviso' ? 'interiores/alvarito_aviso' : tipo === 'pum' ? 'interiores/alvarito_explosion' : (x < f.x[1] ? 'interiores/alvarito_humo_ancho' : 'interiores/alvarito_humo');
      const im = this.add.image(x * T + (tipo === 'pum' ? T / 2 : 0), (y + 1) * T, k).setOrigin(tipo === 'pum' ? 0.5 : 0, 1).setDepth(tipo === 'aviso' ? -7 : (y + 1) * T + 2);
      if (tipo === 'aviso') this.tweens.add({ targets: im, alpha: 0.25, duration: 120, yoyo: true, repeat: -1 });
      if (tipo === 'pum') this.tweens.add({ targets: im, scale: { from: 0.6, to: 1.3 }, alpha: { from: 1, to: 0.2 }, duration: 380 });
      if (tipo === 'humo') this.tweens.add({ targets: im, alpha: { from: 0.95, to: 0.75 }, duration: 600, yoyo: true, repeat: -1 });
      m.ims[i].push(im);
    }
  },

  // la casilla del prota (y de la que sale, si va a medio paso)
  protaEn(i) {
    if (this.enFranja(i, av.x, av.y)) return true;
    const w = this.walk;
    return !!(w && w.t < 0.5 && this.enFranja(i, w.fx, w.fy));
  },

  updateActo3c(time, delta) {
    if (!this.def.alvarito) return;
    const A = this.def.alvarito;
    if (!this.masc) {
      if (!flag('alvaritoMascleta') && !this.busy && av.y <= A.salida && av.y > A.meta) this.empezarMascleta();
      return;
    }
    const m = this.masc;
    if (this.busy && !m.parado) return; // los diálogos (no debería haber) paran el reloj
    m.t += delta;
    // llegada
    if (av.y <= A.meta) { this.llegaMascleta(); return; }
    const quedan = Math.max(0, Math.ceil((m.fin - m.t) / 1000));
    this.relojTxt.setText(U.alvarito.tiempo.replace('{s}', quedan));
    if (m.t >= m.fin) { this.pumMascleta('traca'); return; }
    // cada cadaMs, el siguiente grupo de la secuencia: aviso → explota → humo → limpio
    const k = Math.floor((m.t - G.primeraMs + G.avisoMs) / G.cadaMs);
    if (k > m.paso && m.t >= G.primeraMs - G.avisoMs) {
      m.paso = k;
      for (const i of G.secuencia[k % G.secuencia.length]) { m.estados[i].aviso = m.t; this.pintarFranja(i, 'aviso'); }
      avSfx('aviso_franja');
    }
    for (let i = 0; i < m.estados.length; i++) {
      const e = m.estados[i];
      if (e.aviso >= 0 && m.t - e.aviso >= G.avisoMs) {
        e.aviso = -1;
        e.humo = m.t;
        avSfx('pum');
        // temblor flojito: con el fuerte las filas bailaban y no se sabía cuál era cuál
        this.cameras.main.shake(140, 0.0025);
        this.pintarFranja(i, 'pum');
        this.time.delayedCall(260, () => { if (this.masc === m && m.estados[i].humo >= 0) this.pintarFranja(i, 'humo'); });
        if (this.protaEn(i)) { this.pumMascleta('pum'); return; }
      } else if (e.humo >= 0 && m.t - e.humo >= G.humoMs) {
        e.humo = -1;
        this.pintarFranja(i, null);
      }
    }
  },

  pararMascleta() {
    const m = this.masc;
    if (!m) return;
    m.ims.forEach((l) => l.forEach((im) => im.destroy()));
    this.masc = null;
    this.relojTxt.setVisible(false);
  },

  async pumMascleta(tipo) {
    this.pararMascleta();
    this.busy = true;
    this.walk = null;
    if (tipo === 'traca') { avSfx('traca'); this.cameras.main.shake(900, 0.014); } else { avSfx('pum'); this.cameras.main.shake(420, 0.016); }
    this.cameras.main.flash(300, 255, 240, 200);
    // sin diálogo (antes la A para pasarlo se comía la siguiente pulsación): «¡PUM!» en grande un momento
    const t1 = addText(this, W / 2, 96, tipo === 'traca' ? U.alvarito.tracaCorto : U.alvarito.pumCorto, '#ffd23a', 24).setOrigin(0.5).setDepth(9800).setScrollFactor(0).setStroke('#5a1a10', 6);
    const t2 = addText(this, W / 2, 124, U.alvarito.pumVuelves, '#ffffff').setOrigin(0.5).setDepth(9800).setScrollFactor(0);
    t2.setBackgroundColor?.('#5a1a10'); t2.setPadding?.(6, 3, 6, 3);
    await new Promise((r) => this.time.delayedCall(G.pumMs ?? 1100, r));
    t1.destroy(); t2.destroy();
    input.consume();
    // vuelves al inicio con los oídos pitando (sin daño a los bichos)
    await new Promise((r) => { this.cameras.main.fadeOut(200, 0, 0, 0); this.cameras.main.once('camerafadeoutcomplete', r); });
    const [x, y, d] = this.def.inicio;
    Object.assign(av, { x, y, dir: d });
    this.player.setPosition(x * T + T / 2, y * T + T - 2);
    this.sortDepths();
    music('crema');
    this.cameras.main.fadeIn(250, 0, 0, 0);
    this.pitido = this.time.now + G.pitidoMs;
    this.cameras.main.shake(G.pitidoMs, 0.002);
    this.busy = false;
  },

  async llegaMascleta() {
    this.pararMascleta();
    this.busy = true;
    this.walk = null;
    setFlag('alvaritoMascleta');
    avSfx('traca');
    this.cameras.main.shake(700, 0.01);
    await say(this, U.alvarito.llega);
    music('crema');
    guardar();
    this.busy = false;
  },

  // ---------- Alvarito ----------
  async hablarActo3c(a) {
    if (a.def.accion !== 'alvaritoLider') return false;
    if (vencido('alvarito')) { await this.talk([['ALVARITO', U.entrenadores.alvarito.despues]]); return true; }
    if (!flag('alvaritoMascleta')) { await this.talk(U.alvarito.noLlega); return true; }
    this.busy = true;
    await say(this, U.alvarito.lider);
    this.retrato('lider_alvarito', true);
    await say(this, [['ALVARITO', U.entrenadores.alvarito.reto]]);
    this.battle({ tipo: 'entrenador', id: 'alvarito' });
    return true;
  },

  async afterActo3c(tras) {
    if (tras.id !== 'alvarito' || tras.resultado !== 'victoria') return false;
    const nueva = await premioLider(this, 'alvarito', U.alvarito);
    if (nueva && av.medallas.length >= 8) await this.campanaMicalet();
    guardar();
    return true;
  },

  // con la 8ª medalla la campana del Micalet suena a lo lejos y se corta (el chat del grupo avisa solo: bloque medalla8)
  async campanaMicalet() {
    this.busy = true;
    avSfxCorto('campana', 650, 0.8);
    await new Promise((r) => this.time.delayedCall(900, r));
    await say(this, U.alvarito.campana);
    setFlag('micaletCallado');
    this.busy = false;
  },
};
