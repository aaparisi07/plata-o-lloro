import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { save } from '../../systems/save.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS, fitText } from '../../systems/dialog.js';
import { hiRes, adelanta } from '../../systems/minigfx.js';
import { standFrame } from '../BootScene.js';

// MINIJUEGOS > Rajarse: los nueve retos sueltos, cada uno con el suyo, y las veces que le has ganado.
export default class RajarseScene extends Phaser.Scene {
  constructor() { super('Rajarse'); }

  create() {
    hiRes(this);
    const T = data.modos.minis, R = T.rajarse;
    this.ids = Object.keys(data.rajarse.juegos);
    adelanta(this, 'rajarseKit');
    this.cameras.main.setBackgroundColor('#22173f');
    addText(this, W / 2, 6, R.titulo, COLORS.acc).setOrigin(0.5, 0);
    const cw = 100, ch = Math.min(104, Math.floor((H - 40) / 3)), top = 22 + Math.max(0, Math.floor((H - 38 - ch * 3) / 2));
    this.sel = this.registry.get('rajarseSel') || 0;
    this.cells = this.ids.map((id, i) => {
      const x = 8 + (i % 3) * (cw + 4), y = top + Math.floor(i / 3) * ch, h = ch - 4, frame = this.add.graphics();
      const esc = Math.min(1.6, (h - 37) / 32);
      this.add.image(x + cw / 2, y + h - 34, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(esc);
      const name = addText(this, x + cw / 2, y + h - 32, charName(id)).setOrigin(0.5, 0);
      fitText(addText(this, x + cw / 2, y + h - 22, data.rajarse.juegos[id].nombre, COLORS.ink).setOrigin(0.5, 0), cw - 10);
      const n = save.records[`rajarse_${id}`] || 0;
      fitText(addText(this, x + cw / 2, y + h - 12, n ? fmt(R.veces, { n }) : R.ninguna, COLORS.soft).setOrigin(0.5, 0), cw - 10);
      return { x, y, w: cw, h, frame, name };
    });
    addText(this, W / 2, H - 12, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.refresh();
    input.quieta();
  }

  refresh() {
    this.cells.forEach((c, i) => {
      const on = i === this.sel;
      c.frame.clear().fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(c.x, c.y, c.w, c.h).fillStyle(0x14101e).fillRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      c.name.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update() {
    const d = input.dir, n = this.ids.length;
    if (d) { this.sel = (this.sel + { left: n - 1, right: 1, up: n - 3, down: 3 }[d]) % n; sfx.cursor(); this.refresh(); }
    if (input.b) { input.consume(); this.scene.start('Minis'); return; }
    if (!input.a) return;
    if (input.aTap) {
      const k = this.cells.findIndex((c) => input.tocado(c.x, c.y, c.w, c.h));
      if (k < 0) { input.consume(); return; }
      this.sel = k;
    }
    input.consume();
    this.registry.set('rajarseSel', this.sel);
    sfx.confirm();
    this.scene.start(`Reto_${this.ids[this.sel]}`, { me: save.prefs.miniMe });
  }
}
