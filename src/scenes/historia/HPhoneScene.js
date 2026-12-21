import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { balances, gastado, capDef } from '../../systems/historia.js';
import { drawPhoto } from './hui.js';
import { euros } from './ChapterScene.js';

// El móvil del viaje (docs/historia.md, 1.1): PLANNING (el organizador de Alex, tachando lo hecho),
// TRICOUNT (lo gastado y el saldo de cada uno) y FOTOS (el álbum del viaje).
export default class HPhoneScene extends Phaser.Scene {
  constructor() { super('HPhone'); }

  init({ run, dia, onEnd }) { this.run = run; this.dia = dia; this.onEnd = onEnd; this.tab = this.tab || 0; }

  create() {
    this.U = data.historia.ui.movil;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0);
    const g = this.add.graphics();
    this.px = 14; this.pw = W - 28; this.py = 8; this.ph = H - 16;
    g.fillStyle(0x14101e).fillRoundedRect(this.px - 4, this.py - 4, this.pw + 8, this.ph + 8, 10);
    g.fillStyle(0xf4f0e6).fillRect(this.px, this.py + 18, this.pw, this.ph - 34);
    this.tabsG = this.add.graphics();
    this.tabTexts = this.U.tabs.map((t, i) => addText(this, this.px + (this.pw / 3) * (i + 0.5), this.py + 5, t, COLORS.ink).setOrigin(0.5, 0));
    this.body = this.add.container(0, 0);
    this.gfx = this.add.graphics();
    this.body.add(this.gfx);
    addText(this, W / 2, this.py + this.ph - 12, this.U.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.render();
    sfx.page();
  }

  txt(x, y, s, c = '#2b1f4a') { const t = addText(this, x, y, s, c); this.body.add(t); return t; }

  render() {
    this.body.removeAll(true);
    this.gfx = this.add.graphics(); this.body.add(this.gfx);
    this.tabsG.clear();
    this.tabTexts.forEach((t, i) => {
      const on = i === this.tab;
      t.setColor(on ? COLORS.acc : COLORS.soft);
      if (on) this.tabsG.fillStyle(0x3a2a62).fillRect(this.px + (this.pw / 3) * i, this.py, this.pw / 3, 17);
    });
    const x = this.px + 8;
    let y = this.py + 24;
    if (this.tab === 0) {
      this.txt(x, y, this.U.planningTitulo, '#3a2a62'); this.txt(this.px + this.pw - 8, y, this.U.planningAutor, '#8a7aa6').setOrigin(1, 0); y += 16;
      const list = this.dia.planning;
      if (!list.length) this.txt(x, y, this.U.nadaHoy);
      list.forEach(([id, t]) => {
        const done = !!this.run.hechas[id];
        this.gfx.lineStyle(1, 0x2b1f4a).strokeRect(x, y, 7, 7);
        if (done) this.gfx.fillStyle(0x2f9a4a).fillRect(x + 2, y + 2, 4, 4);
        const tt = this.txt(x + 12, y, t, done ? '#8a8a9a' : '#2b1f4a').setWordWrapWidth(this.pw - 28, true);
        if (done) for (let k = 0; k < tt.height; k += 10) this.gfx.fillStyle(0x8a8a9a).fillRect(x + 12, y + k + 4, Math.min(tt.width, this.pw - 28), 1);
        y += tt.height + 5;
      });
    } else if (this.tab === 1) {
      this.txt(x, y, this.U.tricountTitulo, '#3a2a62'); y += 14;
      const total = gastado(this.run);
      if (!this.run.pagos.length) { this.txt(x, y, this.U.sinGastos); return; }
      this.txt(x, y, fmt(this.U.gastado, { n: euros(total) })); y += 14;
      this.txt(x, y, this.U.saldo, '#8a7aa6'); y += 12;
      const b = balances(this.run);
      Object.entries(b).forEach(([id, c]) => {
        this.txt(x + 4, y, charName(id));
        const v = c / 100;
        this.txt(this.px + this.pw - 10, y, `${v > 0 ? '+' : ''}${euros(v)} €`, v >= 0 ? '#2f8a3a' : '#c03a3a').setOrigin(1, 0);
        y += 11;
      });
    } else {
      const F = capDef(this.run.cap).fotos;
      const ids = Object.keys(F).filter((k) => !k.startsWith('_'));
      this.txt(x, y, fmt(this.U.fotosTitulo, { n: this.run.fotos.length, t: ids.length }), '#3a2a62'); y += 14;
      const cols = 4, gap = 6;
      const pw = Math.floor((this.pw - 16 - gap * (cols - 1)) / cols);
      const ph = Math.min(Math.round(pw * 1.1), Math.floor((this.ph - 34 - 14 - 40) / 2) - gap);
      this.fotoSel = Math.min(this.fotoSel || 0, ids.length - 1);
      ids.forEach((id, i) => {
        const have = this.run.fotos.includes(id);
        const px = x + (i % cols) * (pw + gap), py = y + Math.floor(i / cols) * (ph + gap);
        if (i === this.fotoSel) this.gfx.fillStyle(0xffcf3f).fillRect(px - 3, py - 3, pw + 6, ph + 6);
        drawPhoto(this.gfx, id, px, py, pw, ph, have);
      });
      const sel = ids[this.fotoSel];
      const yy = y + 2 * (ph + gap) + 4;
      this.txt(x, yy, this.run.fotos.includes(sel) ? F[sel] : '?').setWordWrapWidth(this.pw - 16, true);
      this.fotoIds = ids;
    }
  }

  update() {
    const d = input.dir;
    if (d === 'left' || d === 'right') { this.tab = (this.tab + (d === 'left' ? 2 : 1)) % 3; sfx.cursor(); this.render(); }
    if ((d === 'up' || d === 'down') && this.tab === 2) { const n = this.fotoIds.length; this.fotoSel = (this.fotoSel + (d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.render(); }
    if (input.b || input.a) { input.consume(); sfx.page(); const cb = this.onEnd; this.scene.stop(); cb(); }
  }
}
