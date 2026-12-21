import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { W, addText, COLORS, blink } from '../systems/dialog.js';

export default class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    this.t0 = this.time.now;
    const M = data.missions.main;
    const ending = M.endings[state.end || 0];
    this.cameras.main.setBackgroundColor('#1a1230');
    addText(this, 12, 12, `DESTINO: ${ending.place}`, COLORS.acc);
    addText(this, 12, 30, ending.text).setWordWrapWidth(W - 24, true).setLineSpacing(3);

    // el grupo reunido
    const team = [state.me, ...state.rec];
    const gap = Math.min(56, (W - 40) / team.length);
    team.forEach((id, i) => {
      this.add.sprite(40 + i * gap + 16, 104, `${id}_mapa`).setOrigin(0.5, 1).play(`${id}_andar_down`);
    });

    // el final depende de cuántos amigos has bajado (máximo 9)
    const n = state.rec.length;
    const tier = M.tiers.find((t) => n >= t.min);
    addText(this, 12, 112, tier.title, COLORS.acc);
    addText(this, 12, 124, `"${tier.text}"`);
    addText(this, 12, 140, fmt(M.endCount, { n, total: data.characters.order.length - 1 }), COLORS.soft);
    this.restart = addText(this, 12, 166, M.endRestart, COLORS.soft);
  }

  update(time) {
    this.restart.setVisible(blink(time, 830, 570));
    if (input.a && time - this.t0 > 800) {
      sfx.confirm();
      resetState();
      this.scene.start('Select');
    }
  }
}
