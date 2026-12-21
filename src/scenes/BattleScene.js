import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, addMinutes, recruit } from '../systems/state.js';
import { emit } from '../systems/events.js';
import { createBattle, playerTurn, foeTurn, fmt } from '../systems/battle.js';
import { W, H, addBox, addText, TypeWriter, COLORS, blink } from '../systems/dialog.js';

// Pantalla de combate al estilo Blanco/Negro:
// rival arriba a la derecha (barra de PEREZA), tú abajo a la izquierda de espaldas (barra de PACIENCIA).
export default class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  init({ rivalId, opts }) {
    this.rivalId = rivalId;
    this.b = createBattle(rivalId, state.team.slice(0, 1), data, opts || {});
    this.menu = 0;
    this.queue = [];
    this.after = 'menu';
    this.mode = 'msg';
    this.shake = { who: null, t: 0 };
    this.shownHp = { foe: this.b.foe.hp, me: this.b.team[0].hp };
  }

  create() {
    const TB = data.texts.battle;
    // fondo
    const g = this.add.graphics();
    g.fillStyle(0xffe7b8).fillRect(0, 0, W, H);
    g.fillStyle(0xf6c98a).fillRect(0, 60, W, 60);
    g.fillStyle(0x8fc46a).fillEllipse(248, 88, 120, 26).fillEllipse(84, 130, 136, 30);
    g.fillStyle(0x6fa64e).fillEllipse(248, 90, 96, 16).fillEllipse(84, 132, 110, 18);

    this.foeSprite = this.add.image(248, 92, `${this.b.def.sprite || this.rivalId}_frente`).setOrigin(0.5, 1);
    this.meSprite = this.add.image(84, 140, `${state.me}_espalda`).setOrigin(0.5, 1);
    this.foeBase = { x: this.foeSprite.x };
    this.meBase = { x: this.meSprite.x };

    // barras
    addBox(this, 8, 8, 140, 32);
    addText(this, 16, 15, this.b.def.name);
    addText(this, 16, 27, TB.foeBar, COLORS.acc);
    addBox(this, 172, 92, 140, 32);
    addText(this, 180, 99, charName(state.me));
    addText(this, 180, 111, TB.meBar, COLORS.acc);
    this.hpGfx = this.add.graphics();

    // caja de mensajes y menú
    addBox(this, 4, H - 52, W - 8, 48);
    this.tw = new TypeWriter(this, 14, H - 41, W - 28, 3, 78);
    this.arrow = addText(this, W - 20, H - 16, '▼', COLORS.acc).setVisible(false);
    this.menuTexts = [0, 1, 2, 3].map((i) => addText(this, 14 + (i % 2) * 152, H - 45 + (i >> 1) * 14, ''));
    this.menuDesc = addText(this, 14, H - 18, '', COLORS.soft);

    this.drawHp();
    this.showMenu(false);
    sfx.battleStart();
    this.cameras.main.flash(250, 255, 255, 255);
    this.say([data.rivals[this.rivalId].appear], 'menu');
  }

  say(msgs, after) {
    this.queue = msgs.slice();
    this.after = after;
    this.mode = 'msg';
    this.showMenu(false);
    this.tw.set(this.queue[0]);
  }

  showMenu(show) {
    this.menuTexts.forEach((t) => t.setVisible(show));
    this.menuDesc.setVisible(show);
    this.tw.text.setVisible(!show);
    if (!show) return;
    const moves = data.moves[state.me];
    const names = [...moves.map((m) => m.name), fmt(data.texts.battle.breathe, { n: this.b.breath })];
    this.menuTexts.forEach((t, i) => {
      const on = this.menu === i;
      t.setText((on ? '▶ ' : '  ') + names[i]).setColor(on ? COLORS.acc : COLORS.ink);
    });
    const d = this.menu < 3 ? moves[this.menu].desc : data.texts.battle.breatheDesc;
    this.menuDesc.setText(d.length > 36 ? `${d.slice(0, 35)}…` : d);
  }

  drawHp() {
    const bar = (x, y, hp, max) => {
      const col = hp > 50 ? 0x5fd068 : hp > 20 ? 0xffcf3f : 0xe5484d;
      this.hpGfx.fillStyle(0x14101e).fillRect(x, y, 48, 8);
      this.hpGfx.fillStyle(col).fillRect(x + 1, y + 1, Math.round((46 * hp) / max), 6);
    };
    this.hpGfx.clear();
    bar(8 + 84, 8 + 19, this.shownHp.foe, this.b.foe.max);
    bar(172 + 84, 92 + 19, this.shownHp.me, data.balance.maxHp);
  }

  apply(result) {
    if (result.hit === 'foe') { this.shake = { who: 'foe', t: 240 }; sfx.hitFoe(); }
    if (result.hit === 'me') { this.shake = { who: 'me', t: 240 }; sfx.hitMe(); }
    this.say(result.msg, result.next);
  }

  next() {
    const a = this.after;
    if (a === 'menu') { this.mode = 'menu'; this.showMenu(true); }
    else if (a === 'foe') this.apply(foeTurn(this.b, data));
    else if (a === 'win') this.win();
    else if (a === 'lose') this.lose();
  }

  win() {
    const id = this.rivalId;
    recruit(id);
    addMinutes(data.balance.winMinutes);
    this.scene.start('World', { after: 'win', id });
  }

  lose() {
    emit('lose');
    addMinutes(data.balance.loseMinutes);
    state.team.forEach((m) => { m.hp = Math.max(m.hp, data.balance.loseRestore); });
    state.x = null; // vuelves al punto de inicio
    state.y = null;
    state.dir = 'down';
    state.trail = [];
    this.scene.start('World', { after: 'lose' });
  }

  update(time, delta) {
    // barras animadas
    let changed = false;
    for (const k of ['foe', 'me']) {
      const target = k === 'foe' ? this.b.foe.hp : this.b.team[0].hp, cur = this.shownHp[k];
      if (cur !== target) {
        const step = Math.max(1, Math.round(delta / 16));
        this.shownHp[k] = cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
        changed = true;
      }
    }
    if (changed) this.drawHp();

    // parpadeo al recibir
    if (this.shake.t > 0) {
      this.shake.t -= delta;
      const s = this.shake.who === 'foe' ? this.foeSprite : this.meSprite;
      const base = this.shake.who === 'foe' ? this.foeBase : this.meBase;
      const phase = Math.floor(this.shake.t / 33) % 2;
      s.setVisible(phase === 0 || this.shake.t <= 0);
      s.x = base.x + (this.shake.t > 0 ? (phase ? -3 : 3) : 0);
    }

    if (this.mode === 'msg') {
      this.tw.update(delta);
      this.arrow.setVisible(this.tw.done && blink(time));
      if (!input.a) return;
      if (!this.tw.done) { this.tw.skip(); return; }
      sfx.page();
      this.queue.shift();
      if (this.queue.length) { this.tw.set(this.queue[0]); return; }
      this.arrow.setVisible(false);
      this.next();
      return;
    }

    // menú: 2x2
    const d = input.dir;
    if (d === 'left' || d === 'right') { this.menu ^= 1; sfx.cursor(); this.showMenu(true); }
    if (d === 'up' || d === 'down') { this.menu ^= 2; sfx.cursor(); this.showMenu(true); }
    if (input.a) {
      sfx.confirm();
      this.apply(playerTurn(this.b, this.menu, data));
    }
  }
}
