import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';

// Pantalla de elegir modo (docs/fase5.md, sección 1): LA NOCHE, MINIJUEGOS o HISTORIA (docs/historia.md, sección 1).
export default class ModeScene extends Phaser.Scene {
  constructor() { super('Mode'); }

  create() {
    document.body.classList.remove('av'); // fuera de la Aventura, los botones táctiles de siempre
    const T = data.modos.modo;
    this.cameras.main.setBackgroundColor('#1a1230');
    addText(this, W / 2, 18, T.titulo, COLORS.acc, 8).setOrigin(0.5, 0);
    const HU = data.historia.ui.modo;
    const opts = [[T.noche, T.nocheDesc], [T.minis, T.minisDesc], [HU.nombre, HU.desc]];
    const n = opts.length;
    const bh = H < 300 ? 46 : 54, gap = H < 300 ? 8 : 14;
    this.bh = bh;
    const top = Math.max(30, Math.round((H - 40 - (bh * n + gap * (n - 1))) / 2));
    // la última modalidad jugada (también después de recargar la página)
    let ultimo = 0;
    try { ultimo = Number(localStorage.getItem('pol-modo')) || 0; } catch { /* nada */ }
    this.sel = this.registry.get('modeSel') ?? ultimo;
    this.items = opts.map(([name, desc], i) => {
      const y = top + i * (bh + gap);
      const frame = this.add.graphics();
      const t = addText(this, W / 2, y + Math.round(bh * 0.2), name, COLORS.ink, 16).setOrigin(0.5, 0);
      const d = addText(this, W / 2, y + Math.round(bh * 0.65), desc, COLORS.soft).setOrigin(0.5, 0);
      return { y, frame, t, d };
    });
    // los 10 en fila abajo, para decorar
    data.characters.order.forEach((id, i) => {
      this.add.sprite(22 + i * 30, Math.min(H - 18, top + n * (bh + gap) + 30), `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setAlpha(0.6);
    });
    addText(this, W / 2, H - 14, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.refresh();
  }

  refresh() {
    this.items.forEach((it, i) => {
      const on = i === this.sel;
      it.frame.clear();
      addBoxTo(it.frame, 20, it.y, W - 40, this.bh, on);
      it.t.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update() {
    const d = input.dir;
    if (d === 'up' || d === 'down') { const n = this.items.length; this.sel = (this.sel + (d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.refresh(); }
    if (input.b) { this.scene.start('Title'); return; }
    if (input.a) {
      sfx.confirm();
      this.registry.set('modeSel', this.sel);
      try { localStorage.setItem('pol-modo', String(this.sel)); } catch { /* nada */ }
      this.scene.start(['Select', 'Minis', 'AvTitle'][this.sel]);
    }
  }
}

function addBoxTo(g, x, y, w, h, on) {
  g.fillStyle(0x14101e).fillRect(x, y, w, h);
  g.fillStyle(on ? 0xffcf3f : 0x5a4a86).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(x + 4, y + 4, w - 8, h - 8);
}
