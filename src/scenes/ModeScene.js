import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { hiRes, loadMini, pic } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';

// Pantalla de elegir modo (docs/fase5.md, sección 1): LA NOCHE o MINIJUEGOS.
export default class ModeScene extends Phaser.Scene {
  constructor() { super('Mode'); }

  preload() { loadMini(this, 'menu'); }

  create() {
    const T = data.modos.modo;
    hiRes(this);
    // la calle de noche, pegada abajo; hacia arriba sigue el mismo cielo
    this.cameras.main.setBackgroundColor('#2e0f3c');
    const bg = pic(this, W / 2, H, 'menu_fondo_2x').setOrigin(0.5, 1);
    bg.setScale(Math.max(W / bg.width, (H * 0.68) / bg.height));
    addText(this, W / 2, 18, T.titulo, COLORS.acc, 8).setOrigin(0.5, 0);
    const opts = [[T.noche, T.nocheDesc], [T.minis, T.minisDesc]];
    const bh = 54, gap = 14;
    const top = Math.round((H - (bh * 2 + gap)) * (H >= 320 ? 0.34 : 0.5));
    this.sel = this.registry.get('modeSel') || 0;
    this.items = opts.map(([name, desc], i) => {
      const y = top + i * (bh + gap);
      const frame = this.add.graphics();
      const t = addText(this, W / 2, y + 12, name, COLORS.ink, 16).setOrigin(0.5, 0);
      const d = addText(this, W / 2, y + 36, desc, COLORS.soft).setOrigin(0.5, 0);
      return { y, frame, t, d };
    });
    // los 10 en fila abajo, para decorar
    data.characters.order.forEach((id, i) => {
      this.add.sprite(22 + i * 30, H - 22, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
    });
    addText(this, W / 2, H - 14, T.ayuda, COLORS.ink).setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2).setOrigin(0.5, 0);
    this.refresh();
  }

  refresh() {
    this.items.forEach((it, i) => {
      const on = i === this.sel;
      it.frame.clear();
      addBoxTo(it.frame, 20, it.y, W - 40, 54, on);
      it.t.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update() {
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.sel = 1 - this.sel; sfx.cursor(); this.refresh(); }
    if (input.b) { this.scene.start('Title'); return; }
    if (input.a) {
      sfx.confirm();
      this.registry.set('modeSel', this.sel);
      this.scene.start(this.sel === 0 ? 'Select' : 'Minis');
    }
  }
}

function addBoxTo(g, x, y, w, h, on) {
  g.fillStyle(0x14101e).fillRect(x, y, w, h);
  g.fillStyle(on ? 0xffcf3f : 0x5a4a86).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(x + 4, y + 4, w - 8, h - 8);
}
