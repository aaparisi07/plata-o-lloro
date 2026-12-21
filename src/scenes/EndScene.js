import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState } from '../systems/state.js';
import { W, addText, COLORS, blink } from '../systems/dialog.js';

export default class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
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

    addText(this, 12, 112, M.endTitle, COLORS.acc);
    this.restart = addText(this, 12, 166, M.endRestart, COLORS.soft);
  }

  update(time) {
    this.restart.setVisible(blink(time, 830, 570));
    if (input.a) {
      sfx.confirm();
      resetState();
      this.scene.start('Select');
    }
  }
}
