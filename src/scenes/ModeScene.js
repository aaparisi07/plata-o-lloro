import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { hiRes, loadMini, pic } from '../systems/minigfx.js';
import { save } from '../systems/save.js';
import { fmt } from '../systems/battle.js';
import { nocheGuardada, continuarNoche } from '../systems/noche.js';
import { openDialog } from './DialogScene.js';
import { standFrame } from './BootScene.js';
import { tocaAviso } from '../systems/app.js';
import { abreAjustes, abreInstalar, panelAbierto } from '../systems/ajustes.js';

// Pantalla de elegir modo (docs/fase5.md, sección 1): LA NOCHE, MINIJUEGOS o, en pequeño y en
// la misma fila, CÓMO SE JUEGA y AJUSTES.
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
    this.saved = nocheGuardada();
    const opts = [[T.noche, this.saved ? fmt(T.sigue, this.saved) : T.nocheDesc], [T.minis, T.minisDesc], [data.ayuda.menu, null], [data.app.menu, null]];
    const bh = 64, gap = H >= 320 ? 14 : 8, small = 24; // la última, más pequeña
    const top = Math.round((H - (bh * 2 + small + gap * 2)) * (H >= 320 ? 0.34 : 0.5));
    this.sel = this.registry.get('modeSel') || 0;
    this.items = opts.map(([name, desc], i) => {
      const y = top + Math.min(i, 2) * (bh + gap);
      const x = i === 3 ? 172 : 20, w = desc ? W - 40 : i === 3 ? 128 : 144;
      const frame = this.add.graphics();
      const t = addText(this, x + w / 2, y + (desc ? 12 : 8), name, COLORS.ink, desc ? 16 : 8).setOrigin(0.5, 0);
      if (desc) { // entero, en las líneas que haga falta
        const d = addText(this, W / 2, 0, desc, COLORS.soft).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 60, true).setLineSpacing(2);
        d.setY(y + 43 - Math.round(d.height / 2));
      }
      return { x, w, y, h: desc ? bh : small, frame, t };
    });
    // los 10 en fila abajo, para decorar; en una pantalla baja no caben sin tapar los botones
    const pie = this.items[3].y + small;
    if (H - 54 > pie) data.characters.order.forEach((id, i) => {
      this.add.sprite(22 + i * 30, H - 22, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
    });
    addText(this, W / 2, H - 14, T.ayuda, COLORS.ink).setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2).setOrigin(0.5, 0);
    this.refresh();
  }

  refresh() {
    this.items.forEach((it, i) => {
      const on = i === this.sel;
      it.frame.clear();
      addBoxTo(it.frame, it.x, it.y, it.w, it.h, on);
      it.t.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  // sale sola la primera vez que se empieza una noche
  como(then) {
    this.scene.launch('Como', { onEnd: then });
    this.scene.bringToTop('Como');
  }

  nueva() {
    if (save.prefs.comoVisto) this.scene.start('Select');
    else this.como(() => this.scene.start('Select'));
  }

  update() {
    if (this.scene.isActive('Como') || this.scene.isActive('Dialog') || panelAbierto()) return;
    if (tocaAviso()) { abreInstalar(); return; }
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.sel = (Math.min(this.sel, 2) + (d === 'down' ? 1 : 2)) % 3; sfx.cursor(); this.refresh(); }
    if ((d === 'left' || d === 'right') && this.sel > 1) { this.sel = d === 'left' ? 2 : 3; sfx.cursor(); this.refresh(); }
    if (input.b) { this.scene.start('Title'); return; }
    if (input.a) {
      sfx.confirm();
      this.registry.set('modeSel', this.sel);
      if (this.sel === 3) abreAjustes();
      else if (this.sel === 2) this.como();
      else if (this.sel === 1) this.scene.start('Minis');
      else if (this.saved) {
        // hay una noche a medias: seguirla o empezar otra
        input.consume();
        const T = data.modos.modo;
        openDialog(this, [['', fmt(T.medias, this.saved)]], (ci) => {
          if (ci === 0 && continuarNoche()) this.scene.start('World', { after: 'continuar' });
          if (ci === 1) this.nueva();
        }, T.opciones, { cancelar: 2 });
      } else this.nueva();
    }
  }
}

function addBoxTo(g, x, y, w, h, on) {
  g.fillStyle(0x14101e).fillRect(x, y, w, h);
  g.fillStyle(on ? 0xffcf3f : 0x5a4a86).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(x + 4, y + 4, w - 8, h - 8);
}
