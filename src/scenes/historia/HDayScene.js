import Phaser from 'phaser';
import { data } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS, blink } from '../../systems/dialog.js';

// Pantalla de "Día X" entre días (docs/historia.md, 1.1), con el planning de Alex para ese día.
export default class HDayScene extends Phaser.Scene {
  constructor() { super('HDay'); }

  init({ dia, onEnd }) { this.dia = dia; this.onEnd = onEnd; }

  create() {
    const U = data.historia.ui;
    const d = this.dia;
    this.add.rectangle(0, 0, W, H, 0x140e24).setOrigin(0);
    const title = d.n === 'viaje' ? U.dia.viaje : fmt(U.dia.titulo, { n: d.n });
    const top = Math.round(H * 0.18);
    const t = addText(this, W / 2, top, title, COLORS.acc, 16).setOrigin(0.5, 0).setAlpha(0);
    const s = addText(this, W / 2, top + 26, d.titulo, COLORS.ink).setOrigin(0.5, 0).setAlpha(0).setWordWrapWidth(W - 30, true).setAlign('center');
    this.tweens.add({ targets: [t, s], alpha: 1, duration: 500 });
    // el planning del día, como lo manda Alex
    const P = U.movil;
    let y = top + 50 + s.height;
    addText(this, 24, y, `${P.planningTitulo} (${P.planningAutor})`, COLORS.soft); y += 14;
    d.planning.forEach(([, txt]) => { addText(this, 30, y, `- ${txt}`, COLORS.ink).setWordWrapWidth(W - 56, true); y += 12; });
    this.a = addText(this, W / 2, H - 20, 'A', COLORS.acc).setOrigin(0.5, 0);
    this.t0 = 0;
    sfx.page();
  }

  update(time, delta) {
    this.t0 += delta;
    this.a.setVisible(blink(time));
    if (this.t0 > 400 && input.a) {
      input.consume(); sfx.confirm();
      const cb = this.onEnd; this.scene.stop(); cb();
    }
  }
}
