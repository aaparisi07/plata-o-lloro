import Phaser from 'phaser';
import { data } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS, blink } from '../../systems/dialog.js';
import { capDef, capitulos } from '../../systems/historia.js';
import { drawStar, drawPhoto } from './hui.js';

// Pantalla final de un capítulo (docs/historia.md, Día 6): los km del viaje, las estrellas y el álbum de fotos.
export default class HFinalScene extends Phaser.Scene {
  constructor() { super('HFinal'); }

  init({ run, stars, onEnd }) { Object.assign(this, { run, stars, onEnd }); }

  create() {
    const U = data.historia.ui.final;
    const def = capDef(this.run.cap);
    this.add.rectangle(0, 0, W, H, 0x140e24).setOrigin(0);
    let y = 14;
    addText(this, W / 2, y, fmt(U.km, { n: def.km }), COLORS.acc).setOrigin(0.5, 0).setWordWrapWidth(W - 20, true).setAlign('center'); y += 26;
    addText(this, W / 2, y, U.estrellas, COLORS.soft).setOrigin(0.5, 0); y += 18;
    const g = this.add.graphics();
    for (let k = 0; k < 3; k++) {
      const sx = W / 2 - 24 + k * 24;
      this.time.delayedCall(400 + k * 350, () => { drawStar(g, sx, y + 4, k < this.stars); if (k < this.stars) sfx.confirm(); });
    }
    y += 22;
    addText(this, W / 2, y, U.fotos, COLORS.soft).setOrigin(0.5, 0); y += 14;
    const ids = Object.keys(def.fotos);
    const cols = 4, gap = 6, pw = Math.floor((W - 24 - gap * 3) / cols);
    const ph = Math.min(Math.round(pw * 1.05), Math.floor((H - y - 50) / 2) - gap);
    ids.forEach((id, i) => drawPhoto(g, id, 12 + (i % cols) * (pw + gap), y + Math.floor(i / cols) * (ph + gap), pw, ph, this.run.fotos.includes(id)));
    y += 2 * (ph + gap) + 4;
    addText(this, W / 2, y, `${this.run.fotos.length}/${ids.length}`, COLORS.ink).setOrigin(0.5, 0); y += 14;
    // el siguiente capítulo se abre
    const list = capitulos();
    const next = list[list.findIndex((c) => c.id === this.run.cap) + 1];
    if (next) addText(this, W / 2, y, fmt(U.nuevoCap, { x: next.nombre }), '#5ad45a').setOrigin(0.5, 0);
    this.help = addText(this, W / 2, H - 14, U.volver, COLORS.soft).setOrigin(0.5, 0);
    this.t = 0;
    sfx.fanfare();
  }

  update(time, delta) {
    this.t += delta;
    this.help.setVisible(blink(time));
    if (this.t > 1500 && input.a) { input.consume(); const cb = this.onEnd; this.scene.stop(); cb(); }
  }
}
