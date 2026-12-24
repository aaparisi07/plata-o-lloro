import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, COLORS, fitText } from '../systems/dialog.js';
import { hiRes, loadMini, fondoMenu, heroe } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';

// Elegir jugadores para los minijuegos (docs/fase5.md, sección 5).
// init({ title, exclude: [ids que ya están], multi: { min, max } | null, onDone(ids | id), onBack })
// Con multi se marcan con A y se empieza con la casilla "¡A JUGAR!".
export default class PickScene extends Phaser.Scene {
  constructor() { super('Pick'); }

  init({ title, exclude, extra, multi, first, onDone, onBack }) {
    this.first = first || null; // en quién empieza el cursor (el último que elegiste)
    this.title = title;
    this.exclude = exclude || [];
    this.extra = extra || []; // los que no salen siempre (Marz en el Gran Premi)
    this.multi = multi || null;
    this.onDone = onDone;
    this.onBack = onBack;
    this.picked = [];
  }

  preload() { loadMini(this, 'menu'); }

  create() {
    hiRes(this);
    fondoMenu(this);
    const T = data.modos.minis;
    this.order = [...data.characters.order, ...this.extra];
    this.head = addText(this, 12, 6, this.title, COLORS.acc);
    const n = this.order.length + (this.multi ? 1 : 0);
    const rowsH = Math.ceil(n / 5) * 56;
    // la rejilla abajo y, en el hueco de arriba, el que está marcado
    const hueco = H - 40 - rowsH;
    const top = hueco >= 112 ? hueco : 22 + Math.max(0, Math.floor((H - 36 - 22 - rowsH) / 2));
    this.heroe = heroe(this, 22, top);
    this.cards = Array.from({ length: n }, (_, i) => {
      const x = 12 + (i % 5) * 61, y = top + Math.floor(i / 5) * 56;
      const frame = this.add.graphics();
      const id = this.order[i];
      if (!id) {
        const t = addText(this, x + 28, y + 22, T.jugar, COLORS.acc).setOrigin(0.5, 0);
        fitText(t, 48);
        return { id: null, x, y, frame, t };
      }
      const sprite = this.add.sprite(x + 28, y + 36, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
      const name = addText(this, x + 28, y + 39, charName(id)).setOrigin(0.5, 0);
      fitText(name, 50);
      const mark = addText(this, x + 50, y + 4, '', COLORS.acc).setOrigin(1, 0);
      return { id, x, y, frame, sprite, name, mark };
    });
    this.help = addText(this, W / 2, H - 14, '', COLORS.soft).setOrigin(0.5, 0);
    fitText(this.head, W - 24);
    this.sel = this.cards.findIndex((c) => c.id && c.id === this.first);
    if (this.sel < 0) this.sel = this.cards.findIndex((c) => c.id && !this.exclude.includes(c.id));
    this.refresh();
  }

  refresh() {
    const marcado = this.cards[this.sel];
    this.heroe.pon(marcado.id || this.picked[this.picked.length - 1] || this.exclude[0]);
    const T = data.modos.minis;
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      const off = c.id && this.exclude.includes(c.id);
      const chosen = c.id && this.picked.includes(c.id);
      const ready = !c.id && this.picked.length >= this.multi.min;
      c.frame.clear().fillStyle(on ? 0xffcf3f : chosen ? 0x25d366 : 0x3d2c66).fillRect(c.x, c.y, 56, 52)
        .fillStyle(off ? 0x0c0a14 : 0x14101e).fillRect(c.x + 2, c.y + 2, 52, 48);
      if (!c.id) { c.t.setColor(ready ? COLORS.acc : '#6b5f8a'); return; }
      c.sprite.setAlpha(off ? 0.25 : 1);
      c.name.setColor(off ? '#6b5f8a' : on ? COLORS.acc : COLORS.ink);
      c.mark.setText(chosen ? String(this.picked.indexOf(c.id) + 2) : '');
      if (on && !off) c.sprite.play(`${c.id}_andar_down`, true); else c.sprite.stop().setFrame(standFrame('down'));
    });
    const m = this.multi;
    this.help.setText(m ? `${this.picked.length + 1}/${m.max + 1}  ${T.ayudaPick}` : T.ayudaPick1);
  }

  update() {
    const n = this.cards.length, d = input.dir;
    if (d) {
      if (d === 'left') this.sel = (this.sel + n - 1) % n;
      if (d === 'right') this.sel = (this.sel + 1) % n;
      if (d === 'down') this.sel = this.sel + 5 < n ? this.sel + 5 : this.sel % 5;
      if (d === 'up') { const s = this.sel - 5; this.sel = s >= 0 ? s : Math.min(n - 1, s + Math.ceil(n / 5) * 5); }
      sfx.cursor();
      this.refresh();
    }
    if (input.b) {
      input.consume();
      if (this.multi && this.picked.length) { this.picked.pop(); sfx.cursor(); this.refresh(); return; }
      this.scene.stop();
      this.onBack?.();
      return;
    }
    if (!input.a) return;
    input.consume();
    const c = this.cards[this.sel];
    if (c.id && this.exclude.includes(c.id)) { sfx.bump(); return; }
    if (!this.multi) { sfx.confirm(); this.scene.stop(); this.onDone(c.id); return; }
    if (!c.id) {
      if (this.picked.length < this.multi.min) { sfx.bump(); return; }
      sfx.confirm(); this.scene.stop(); this.onDone([...this.picked]); return;
    }
    const k = this.picked.indexOf(c.id);
    if (k >= 0) this.picked.splice(k, 1);
    else if (this.picked.length < this.multi.max) this.picked.push(c.id);
    else { sfx.bump(); return; }
    sfx.cursor();
    this.refresh();
  }
}
