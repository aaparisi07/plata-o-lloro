import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState, startAs } from '../systems/state.js';
import { W, H, addText, addBox, COLORS, fitText } from '../systems/dialog.js';
import { hiRes, loadMini, fondoMenu, heroe } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';
import { albumComplete } from '../systems/album.js';

// los 10 y, con el álbum completo, Marz (docs/fase5.md, sección 4.2)
const roster = () => [...data.characters.order, ...(albumComplete() ? ['marz'] : [])];

export default class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }

  preload() { loadMini(this, 'menu'); }

  create() {
    hiRes(this); // los nombres largos se encogen: con el lienzo ampliado no pierden letras
    const T = data.texts.select;
    const order = roster();
    this.order = order;
    if (state.sel >= order.length) state.sel = 0;
    fondoMenu(this);
    addText(this, 12, 6, T.header, COLORS.acc);

    // de abajo arriba: la ficha (la más larga manda), la rejilla y, en lo que quede, el elegido en grande
    this.ficha = addText(this, 12, 0, '').setWordWrapWidth(W - 24, true).setLineSpacing(2);
    const rowsH = Math.ceil(order.length / 5) * 56 - 4;
    const lineas = Math.min(Math.max(...order.map((id) => this.filasDe(id).length)), Math.floor((H - 24 - rowsH - 24) / 10));
    this.lineas = lineas;
    const boxH = 27 + lineas * 10, boxY = H - 2 - boxH, top = boxY - 4 - rowsH;
    this.heroe = heroe(this, 20, top);
    this.cards = order.map((id, i) => {
      const x = 12 + (i % 5) * 61, y = top + Math.floor(i / 5) * 56;
      const frame = this.add.graphics();
      const sprite = this.add.sprite(x + 28, y + 36, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
      const name = addText(this, x + 28, y + 39, charName(id)).setOrigin(0.5, 0);
      fitText(name, 50);
      return { id, x, y, frame, sprite, name };
    });

    addBox(this, 4, boxY, W - 8, boxH);
    this.special = addText(this, 12, boxY + 8, '', COLORS.acc);
    this.children.bringToTop(this.ficha.setY(boxY + 20));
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
    const ch0 = this.order[state.sel], ch = data.characters.characters[ch0];
    this.special.setText(T.special + ch.special);
    this.heroe.pon(ch0);
    // la ficha entera; si la pantalla es muy baja, en dos veces
    const rows = this.filasDe(ch0), n = this.lineas;
    this.partes = [];
    for (let i = 0; i < rows.length; i += n) this.partes.push(rows.slice(i, i + n).join('\n'));
    this.parte = 0;
    this.parteAt = this.time.now;
    this.ficha.setText(this.partes[0]);
  }

  // lo que dice la ficha: el especial, cómo van sus ataques y su manía de combate
  filasDe(id) {
    const T = data.texts.select, E = data.especiales.personajes[id];
    return [data.characters.characters[id].specialDesc, T.piques, T.mania + (E?.mania || '')].flatMap((t) => this.ficha.getWrappedText(t));
  }

  update(time) {
    if (this.partes.length > 1 && time - this.parteAt > 3200) { this.parteAt = time; this.parte = (this.parte + 1) % this.partes.length; this.ficha.setText(this.partes[this.parte]); }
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
