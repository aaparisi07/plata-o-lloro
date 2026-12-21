import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { save } from '../systems/save.js';
import { fmt } from '../systems/battle.js';
import { state, resetState, startAs } from '../systems/state.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { openDialog } from './DialogScene.js';
import { LAUNCHERS, recordText } from './MinisScene.js';

// Lleva un minijuego suelto del modo MINIJUEGOS (docs/fase5.md, sección 5): elegir jugadores, jugar,
// guardar el récord y enseñar el resultado. init({ game }) para empezar o init({ game, result }) al acabar.
// result = { lines: [textos], value, kind: 'max' | 'min' | 'count' | 'kart', win }
export default class MiniHostScene extends Phaser.Scene {
  constructor() { super('MiniHost'); }

  init({ game, result }) {
    this.game_ = game;
    this.result = result || null;
  }

  create() {
    this.cameras.main.setBackgroundColor('#1a1230');
    if (this.result) { this.showResult(); return; }
    this.flow().catch(() => this.scene.start('Minis'));
  }

  def() { return data.modos.minis.juegos.find((g) => g.id === this.game_); }

  // ---------- elegir ----------

  pick(title, exclude = [], multi = null) {
    return new Promise((resolve, reject) => {
      this.scene.launch('Pick', { title, exclude, multi, onDone: resolve, onBack: () => reject(new Error('back')) });
      this.scene.bringToTop('Pick');
    });
  }

  ask(pages, choices) {
    return new Promise((resolve) => openDialog(this, pages, resolve, choices));
  }

  play(key, params) {
    return new Promise((resolve) => {
      this.scene.launch(key, { ...params, onEnd: resolve });
      this.scene.bringToTop(key);
    });
  }

  async flow() {
    const T = data.modos.minis;
    const g = this.game_;
    if (g === 'i20') { this.finish(await this.play('I20', {})); return; }
    const me = await this.pick(T.elige);
    if (g === 'truc') {
      const partner = await this.pick(T.eligeCompa, [me]);
      const r1 = await this.pick(T.eligeRival1, [me, partner]);
      const r2 = await this.pick(T.eligeRival2, [me, partner, r1]);
      const out = await this.play('Truc', { mode: 'game', seats: [me, r1, partner, r2] });
      this.finish({ win: out.win, kind: 'count', value: out.win, lines: [fmt(T.camas, { a: out.score[0], b: out.score[1] })] });
      return;
    }
    if (g === 'futbolin') {
      const partner = await this.pick(T.eligeCompa, [me]);
      const r1 = await this.pick(T.eligeRival1, [me, partner]);
      const r2 = await this.pick(T.eligeRival2, [me, partner, r1]);
      const ci = await this.ask([['', T.eligeRol]], T.roles);
      const role = ci === 1 ? 'gk' : 'fwd';
      const mine = role === 'fwd' ? { fwd: me, gk: partner } : { fwd: partner, gk: me };
      const out = await this.play('Futbolin', { teams: [mine, { fwd: r1, gk: r2 }], role });
      this.finish({ win: out.win, kind: 'count', value: out.win, lines: [`${out.score[0]}-${out.score[1]}`] });
      return;
    }
    if (g === 'rondas') {
      const others = await this.pick(T.eligeOtros, [me], { min: 2, max: 9 });
      const out = await this.play('Rondas', { chars: [me, ...others] });
      this.finish({ win: out.win, kind: 'count', value: out.win, lines: out.winner ? [fmt(T.gana, { name: charName(out.winner) })] : [] });
      return;
    }
    if (g === 'paella' || g === 'bus') { this.mapGame(g, me); return; }
    if (g === 'kart') { this.finish(await this.play('Kart', { me })); return; }
    if (g === 'maraton') { this.finish(await this.play('Maraton', { me })); return; }
    // los del modo HISTORIA (capítulo de Asturias)
    const A = data.historia.asturias.minis;
    if (g === 'caravana') {
      const coche = ['joseja', 'juan', 'gregor'].includes(me) ? me : ['joseja', 'juan', 'gregor'][Math.floor(Math.random() * 3)];
      const out = await this.play('Caravana', { cfg: A.caravana.cfg.ida, textos: A.caravana, miCoche: coche });
      this.finish({ win: out.ok, kind: 'max', value: out.score, lines: out.lines });
      return;
    }
    if (g === 'sella') {
      const compa = await this.pick(T.eligeCompaCanoa, [me]);
      const out = await this.play('Sella', { T: A.sella, compa, compaName: charName(compa) });
      this.finish({ win: out.ok, kind: 'min', value: out.t, lines: [fmt(A.sella.tiempo, { t: out.t.toFixed(1) })] });
      return;
    }
    if (g === 'sidra') {
      const out = await this.play('Sidra', { T: A.sidra });
      this.finish({ win: out.ok, kind: 'max', value: out.score, lines: [fmt(A.sidra.puntos, { n: out.score })] });
    }
  }

  // paella y bus se juegan en el mapa de la falla (fallaWorld.js), sin rivales ni combates
  mapGame(g, me) {
    resetState(g);
    startAs(me);
    if (g === 'paella') {
      // Juan va contigo: es el que pone la paella
      if (me !== 'juan') this.joinGroup(['juan']);
      Object.assign(state, { zone: 'bares', x: 20, y: 11, dir: 'up' });
    } else {
      // al bus vais TODOS, Félix también
      this.joinGroup(data.characters.order.filter((id) => id !== me));
      Object.assign(state, { zone: 'bares', x: 20, y: 11, dir: 'up' });
      state.busEndsAt = null; // la cuenta atrás empieza cuando Gregor da la orden
    }
    state.trail = state.rec.map(() => ({ x: state.x, y: state.y, dir: state.dir }));
    this.scene.start('World', { after: 'mini' });
  }

  joinGroup(ids) {
    ids.forEach((id) => { state.rec.push(id); state.team.push({ id, hp: data.balance.maxHp }); state.done[id] = true; });
  }

  // ---------- resultado ----------

  finish(result) {
    this.scene.start('MiniHost', { game: this.game_, result });
  }

  showResult() {
    const T = data.modos.minis;
    const r = this.result;
    const g = this.def();
    let nuevo = false;
    if (r.kind === 'count') nuevo = save.record(g.id, r.value, 'count');
    else if (r.kind === 'kart') {
      const old = save.records.kart || {};
      nuevo = old.time == null || r.time < old.time || r.pos < old.pos;
      save.set('kart', { time: Math.min(r.time, old.time ?? Infinity), pos: Math.min(r.pos, old.pos ?? Infinity) });
    } else if (r.value != null && !r.noRecord) nuevo = save.record(g.id, r.value, r.kind || 'max');
    addBox(this, 8, 20, W - 16, H - 60);
    addText(this, W / 2, 32, g.name.toUpperCase(), COLORS.acc, 16).setOrigin(0.5, 0);
    let y = 62;
    if (r.win !== undefined) { addText(this, W / 2, y, r.win ? T.ganas : T.pierdes, r.win ? '#5ad45a' : '#ff6b6b').setOrigin(0.5, 0); y += 16; }
    (r.lines || []).forEach((l) => {
      const t = addText(this, W / 2, y, l).setOrigin(0.5, 0).setWordWrapWidth(W - 40, true).setAlign('center');
      y += t.height + 6;
    });
    y += 6;
    if (nuevo) { addText(this, W / 2, y, T.nuevoRecord, COLORS.acc).setOrigin(0.5, 0); y += 14; sfx.fanfare(); }
    addText(this, W / 2, y, fmt(T.record, { r: recordText(g) }), COLORS.soft).setOrigin(0.5, 0);
    addText(this, W / 2, H - 30, T.volver, COLORS.soft).setOrigin(0.5, 0);
  }

  update() {
    if (!this.result) return;
    if (input.a || input.b) { input.consume(); sfx.confirm(); this.scene.start('Minis'); }
  }
}

// los minijuegos del menú arrancan aquí
['truc', 'futbolin', 'rondas', 'paella', 'bus', 'kart', 'i20', 'maraton', 'caravana', 'sella', 'sidra'].forEach((id) => {
  LAUNCHERS[id] = (scene) => scene.scene.start('MiniHost', { game: id });
});
