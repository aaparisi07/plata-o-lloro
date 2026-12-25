import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { save } from '../systems/save.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, addBox, drawBox, drawCoin, fitText, COLORS, OFF_BG } from '../systems/dialog.js';
import { fitCam } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';

// CÓMO SE JUEGA: unas pocas páginas con dibujo (textos en data/ayuda.json). Sale sola la primera vez que se empieza
// LA NOCHE y luego está en el menú de inicio y en el móvil. Se abre encima de otra escena.
// init({ onEnd }) → onEnd() al acabar o al saltarla con B.
export default class ComoScene extends Phaser.Scene {
  constructor() { super('Como'); }

  init({ onEnd }) {
    this.onEnd = onEnd;
    this.i = 0;
  }

  create() {
    fitCam(this);
    save.pref('comoVisto', true);
    this.A = data.ayuda;
    this.add.rectangle(0, 0, W, H, 0x14101e, 0.94).setOrigin(0);
    // en las pantallas altas, la caja se queda centrada y no se estira
    const h = Math.min(H - 8, 300), y = Math.floor((H - h) / 2);
    addBox(this, 4, y, W - 8, h);
    this.y0 = y; this.h = h;
    this.title = addText(this, W / 2, y + 12, '', COLORS.acc).setOrigin(0.5, 0);
    this.art = this.add.container(0, 0);
    this.body = addText(this, 16, 0, '').setWordWrapWidth(W - 30, true);
    this.count = addText(this, 14, y + h - 18, '', COLORS.soft);
    this.foot = addText(this, W - 14, y + h - 18, '', COLORS.acc).setOrigin(1, 0);
    this.show();
    sfx.page();
  }

  show() {
    const pages = this.A.paginas, p = pages[this.i], B = data.balance;
    this.title.setText(p.titulo);
    this.body.setText(this.body.getWrappedText(fmt(p.texto, { hablar: B.hablarMinutos, pique: B.winMinutes, lobo: B.lobo.sale, castigo: B.lobo.castigoMin })).join('\n'));
    const textY = this.y0 + this.h - 26 - this.body.height;
    this.body.setY(textY);
    this.count.setText(`${this.i + 1}/${pages.length}`);
    this.foot.setText(this.i === pages.length - 1 ? this.A.pieFin : this.A.pie);
    // el dibujo, centrado en el hueco entre el título y el texto
    this.art.removeAll(true);
    const top = this.y0 + 26;
    this.draw(p.dibujo, W / 2, Math.round((top + textY - 6) / 2));
  }

  put(...o) { this.art.add(o); return o[0]; }

  who(id, x, y, s = 2, dir = 'down') {
    return this.put(this.add.sprite(x, y, `${id}_mapa`, standFrame(dir)).setOrigin(0.5, 1).setScale(s));
  }

  label(x, y, t, col = COLORS.ink) { return this.put(addText(this, x, y, t, col).setOrigin(0.5, 0)); }

  bar(x, y, w, f, col) {
    this.put(this.add.graphics().fillStyle(0x14101e).fillRect(x, y, w, 8).fillStyle(col).fillRect(x + 1, y + 1, Math.round((w - 2) * f), 6));
  }

  draw(kind, cx, cy) {
    const g = this.add.graphics();
    const T = data.texts.battle;
    if (kind === 'pique') {
      this.who('alex', 70, cy + 34, 2, 'right'); this.who('juan', W - 70, cy + 34, 2, 'left');
      this.label(70, cy - 44, T.meBar, COLORS.acc); this.bar(40, cy - 33, 60, 0.7, 0x5fd068);
      this.label(W - 70, cy - 44, T.foeBar, COLORS.acc); this.bar(W - 100, cy - 33, 60, 0.3, 0xffcf3f);
      this.put(this.add.sprite(cx, cy + 6, 'fx_golpe', 1).setScale(0.8));
    }
    if (kind === 'marcas') {
      this.put(g);
      data.moves.alex.slice(0, 3).forEach((m, k) => {
        const y = cy - 24 + k * 20, x = cx - 100;
        g.fillStyle(0x14101e).fillRect(x, y, 200, 16);
        this.put(addText(this, x + 26, y + 4, m.name));
        const mx = x + 9, my = y + 8;
        if (k === 0) g.fillStyle(0x5ad45a).fillTriangle(mx, my + 4, mx + 9, my + 4, mx + 4.5, my - 4);
        if (k === 1) g.fillStyle(0xb9a9e6).fillRect(mx, my - 3, 9, 2).fillRect(mx, my + 1, 9, 2);
        if (k === 2) g.fillStyle(0xff6b6b).fillTriangle(mx, my - 4, mx + 9, my - 4, mx + 4.5, my + 4);
      });
    }
    if (kind === 'estanco') {
      this.put(this.add.image(cx - 30, cy + 34, 'edificios/estanco').setOrigin(0.5, 1).setScale(0.75));
      this.who('estanquero', cx + 66, cy + 34);
      this.put(g);
      const P = data.modos.plata;
      drawCoin(g, cx + 48, cy - 42);
      this.label(cx + 72, cy - 42, `+${P.combate}`, COLORS.acc);
    }
    if (kind === 'minis') {
      const nombre = (id) => data.npcs.npcs.find((n) => n.id === id).name;
      this.who('erika', 62, cy + 30); this.who('borja', W - 62, cy + 30);
      this.put(this.add.image(cx, cy + 34, 'objetos/futbolin').setOrigin(0.5, 1).setScale(1.5));
      this.label(62, cy + 33, nombre('erika') || 'ERIKA', COLORS.soft); this.label(W - 62, cy + 33, nombre('borja') || 'BORJA', COLORS.soft);
    }
    if (kind === 'rajarse') {
      this.who('alvarito', cx + 50, cy + 40, 2, 'left'); this.who('ra', cx - 80, cy + 40, 2, 'right'); this.who('juan', cx - 40, cy + 40, 2, 'right');
      this.put(g);
      drawBox(g, cx - 66, cy - 46, 150, 26);
      this.put(fitText(addText(this, cx + 9, cy - 37, this.A.piro, COLORS.ink).setOrigin(0.5, 0), 134));
    }
    if (kind === 'lobo') {
      this.put(this.add.sprite(cx - 70, cy + 40, 'lobo_mapa', standFrame('right')).setOrigin(0.5, 1).setScale(1.8));
      this.who('juan', cx + 76, cy + 40, 2, 'left');
      this.put(g);
      g.fillStyle(0x2f7a2f).fillRect(cx + 22, cy + 24, 34, 16).fillStyle(0x56a83c);
      for (let i = 0; i < 12; i++) g.fillRect(cx + 24 + ((i * 11) % 30), cy + 26 + ((i * 7) % 12), 3, 1);
    }
    if (kind === 'manias') {
      this.who('gregor', 64, cy + 34);
      this.put(g);
      const B = data.truc.ui.buttons;
      drawBox(g, cx - 38, cy - 30, 150, 62);
      g.fillStyle(OFF_BG).fillRect(cx - 28, cy - 20, 130, 14).fillStyle(0x8a2a2a).fillRect(cx - 28, cy, 130, 22);
      this.label(cx + 37, cy - 17, B.falta, COLORS.offInk);
      this.label(cx + 37, cy + 2, B.quiero); this.label(cx + 37, cy + 12, this.A.obligado, COLORS.acc);
    }
    if (kind === 'reloj') {
      this.label(cx, cy - 42, data.npcs.npcs.find((n) => n.id === 'gregor').from, COLORS.acc).setScale(2);
      ['gregor', 'cis', 'felix'].forEach((id, k) => this.who(id, cx - 60 + k * 60, cy + 40));
    }
    if (kind === 'final') {
      ['alex', 'juan', 'villa', 'ra', 'joseja', 'alvarito'].forEach((id, k) => this.who(id, 60 + k * 40, cy + 40, 1.5));
      const E = data.missions.main.final.endings;
      this.label(cx - 60, cy - 42, E.plata.title, '#ffd84a').setScale(2); this.label(cx + 60, cy - 42, E.lloro.title, '#7fb2ff').setScale(2);
    }
  }

  close() {
    input.consume();
    const cb = this.onEnd;
    this.scene.stop();
    if (cb) cb();
  }

  update() {
    if (input.b) { sfx.cursor(); this.close(); return; }
    if (input.dir === 'left' && this.i > 0) { this.i--; sfx.page(); this.show(); return; }
    const n = this.A.paginas.length;
    if (input.dir === 'right' && this.i < n - 1) { this.i++; sfx.page(); this.show(); return; }
    if (!input.a) return;
    if (this.i === n - 1) { sfx.confirm(); this.close(); return; }
    this.i++;
    sfx.page();
    this.show();
    input.consume();
  }
}
