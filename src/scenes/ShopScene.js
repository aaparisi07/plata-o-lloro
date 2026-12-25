import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, clock } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { buy } from '../systems/shop.js';
import { guardarNoche } from '../systems/noche.js';
import { W, H, addBox, addText, COLORS, drawCoin } from '../systems/dialog.js';
import { openDialog } from './DialogScene.js';
import { frase, paginas } from '../systems/vida.js';

// El menú del estanco (docs/fase5.md, sección 4): productos con su precio y, abajo, qué es y qué hace.
// A → "¿Qué es esto?" / Comprar / Nada. B sale.
export default class ShopScene extends Phaser.Scene {
  constructor() { super('Shop'); }

  init({ onClose }) {
    this.onClose = onClose;
    this.sel = 0;
  }

  create() {
    const E = data.estanco, T = data.modos.estanco;
    this.items = E.items;
    const bottom = H - 58;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.5).setOrigin(0);
    addBox(this, 4, 4, W - 8, bottom - 4);
    addText(this, 14, 12, T.titulo, COLORS.acc);
    // la hora, la misma que fuera
    this.hora = addText(this, W / 2, 12, '', COLORS.soft).setOrigin(0.5, 0);
    drawCoin(this.add.graphics(), W - 50, 12);
    this.plata = addText(this, W - 40, 12, '', COLORS.ink);
    this.rowH = 11;
    this.listTop = 26;
    // la descripción más larga manda: que quepan todas enteras
    this.desc = addText(this, 14, 0, '', COLORS.soft).setWordWrapWidth(W - 28, true).setLineSpacing(2);
    const rows = Math.max(...this.items.map((it) => this.desc.getWrappedText(it.info).length));
    this.descY = bottom - 8 - rows * 10;
    this.desc.setY(this.descY);
    this.visible = Math.max(3, Math.floor((this.descY - 4 - this.listTop) / this.rowH));
    this.rows = Array.from({ length: Math.min(this.visible, this.items.length) }, (_, i) => ({
      name: addText(this, 14, this.listTop + i * this.rowH, ''),
      price: addText(this, W - 18, this.listTop + i * this.rowH, '').setOrigin(1, 0),
    }));
    this.add.graphics().fillStyle(0x5a4a86).fillRect(12, this.descY - 3, W - 24, 1);
    this.refresh();
  }

  refresh() {
    this.plata.setText(String(state.plata));
    this.hora.setText(clock());
    const first = Phaser.Math.Clamp(this.sel - Math.floor(this.visible / 2), 0, Math.max(0, this.items.length - this.visible));
    this.rows.forEach((r, i) => {
      const it = this.items[first + i];
      const on = first + i === this.sel;
      const can = state.plata >= it.price;
      r.name.setText(`${on ? '▶' : ' '} ${it.name}`).setColor(on ? COLORS.acc : can ? COLORS.ink : COLORS.soft);
      r.price.setText(String(it.price)).setColor(can ? COLORS.ink : '#ff6b6b');
    });
    const it = this.items[this.sel];
    this.desc.setText(this.desc.getWrappedText(it.info).join('\n'));
  }

  dialog(pages, cb, choices, opciones) {
    openDialog(this, pages, cb, choices, opciones);
  }

  ask() {
    const E = data.estanco, T = data.modos.estanco;
    const it = this.items[this.sel];
    const who = E.npc;
    this.dialog([[who, fmt(T.pregunta, { item: it.name, p: it.price })]], (ci) => {
      if (ci === 0) this.dialog([[who, it.say]], (c2) => { if (c2 === 0) this.purchase(); }, T.comprar, { cancelar: 1 });
      if (ci === 1) this.purchase();
    }, T.opciones, { cancelar: 2 });
  }

  purchase() {
    const E = data.estanco, T = data.modos.estanco, M = data.modos.mochila;
    const it = this.items[this.sel];
    const who = E.npc;
    if (state.plata < it.price) { sfx.bump(); this.dialog([[who, fmt(E.sinPlata, { p: it.price })]]); return; }
    if (it.id === 'quiniela') {
      if (state.quiniela) { this.dialog([[who, fmt(M.quinielaApuesta, { x: state.quiniela })]]); return; }
      // Alex y Juan te dicen lo contrario el uno del otro
      this.dialog([...paginas(frase('compra:quiniela')), ['ALEX', it.alex], ['JUAN', it.juan], ['', M.quinielaElige]], (ci) => {
        buy(state, data, 'quiniela');
        state.quiniela = M.quinielaOpc[ci];
        guardarNoche();
        sfx.confirm();
        this.refresh();
        this.dialog([['', fmt(M.quinielaApuesta, { x: state.quiniela })], ...paginas(frase(`compra:quiniela:${state.quiniela}`))]);
      }, M.quinielaOpc);
      return;
    }
    buy(state, data, it.id);
    guardarNoche();
    sfx.confirm();
    this.refresh();
    this.dialog([['', fmt(T.comprado, { item: it.name })], ...paginas(frase(`compra:${it.id}`, { una: true }))]);
  }

  update() {
    // con el menú de compra encima, la descripción se quita (si no, se pisan)
    const talking = this.scene.isActive('Dialog');
    this.desc.setVisible(!talking);
    if (talking) return;
    const n = this.items.length;
    if (input.dir === 'up') { this.sel = (this.sel + n - 1) % n; sfx.cursor(); this.refresh(); }
    if (input.dir === 'down') { this.sel = (this.sel + 1) % n; sfx.cursor(); this.refresh(); }
    if (input.b) {
      input.consume();
      sfx.cursor();
      const cb = this.onClose;
      this.scene.stop();
      if (cb) cb();
      return;
    }
    if (input.a) { input.consume(); sfx.confirm(); this.ask(); }
  }
}
