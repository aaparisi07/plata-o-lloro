import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState, startAs } from '../systems/state.js';
import { W, H, addText, addBox, COLORS, fitText } from '../systems/dialog.js';
import { hiRes } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';
import { albumComplete } from '../systems/album.js';

// los 10 y, con el álbum completo, Marz (docs/fase5.md, sección 4.2)
const roster = () => [...data.characters.order, ...(albumComplete() ? ['marz'] : [])];

export default class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }

  create() {
    hiRes(this); // los nombres largos se encogen: con el lienzo ampliado no pierden letras
    const T = data.texts.select;
    const order = roster();
    this.order = order;
    if (state.sel >= order.length) state.sel = 0;
    this.cameras.main.setBackgroundColor('#22173f');
    addText(this, 12, 6, T.header, COLORS.acc);

    this.cards = order.map((id, i) => {
      const rowsH = Math.ceil(order.length / 5) * 56 + 4;
      const top = 20 + Math.max(0, Math.floor((H - 48 - 20 - rowsH) / 2)); // la rejilla centrada en el hueco de arriba
      const x = 12 + (i % 5) * 61, y = top + Math.floor(i / 5) * 56;
      const frame = this.add.graphics();
      const sprite = this.add.sprite(x + 28, y + 36, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
      const name = addText(this, x + 28, y + 39, charName(id)).setOrigin(0.5, 0);
      fitText(name, 50);
      return { id, x, y, frame, sprite, name };
    });

    addBox(this, 4, H - 48, W - 8, 46);
    this.special = addText(this, 12, H - 41, '', COLORS.acc);
    this.desc = addText(this, 12, H - 29, '').setWordWrapWidth(W - 24, true).setLineSpacing(1);
    this.refresh();
  }

  refresh() {
    const T = data.texts.select;
    this.cards.forEach((c, i) => {
      const on = state.sel === i;
      c.frame.clear().fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(c.x, c.y, 56, 52).fillStyle(0x14101e).fillRect(c.x + 2, c.y + 2, 52, 48);
      c.name.setColor(on ? COLORS.acc : COLORS.ink);
      if (on) c.sprite.play(`${c.id}_andar_down`, true);
      else c.sprite.stop().setFrame(standFrame('down'));
    });
    const ch = data.characters.characters[this.order[state.sel]];
    this.special.setText(T.special + ch.special);
    this.desc.setText(ch.specialDesc);
  }

  update() {
    const n = this.order.length;
    const d = input.dir;
    if (d) {
      if (d === 'left') state.sel = (state.sel + n - 1) % n;
      if (d === 'right') state.sel = (state.sel + 1) % n;
      if (d === 'down') state.sel = state.sel + 5 < n ? state.sel + 5 : state.sel % 5;
      if (d === 'up') { const s = state.sel - 5; state.sel = s >= 0 ? s : Math.min(n - 1, s + Math.ceil(n / 5) * 5); }
      sfx.cursor();
      this.refresh();
    }
    if (input.b) { this.scene.start('Mode'); return; }
    if (input.a) {
      const sel = state.sel;
      resetState('noche');
      state.sel = sel;
      startAs(this.order[sel]);
      sfx.confirm();
      this.scene.start('World', { after: 'intro' });
    }
  }
}
