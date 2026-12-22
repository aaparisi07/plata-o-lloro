import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';
import { balances, minBizums } from '../../systems/historia.js';
import { euros } from './ChapterScene.js';

// Hacer cuentas del Tricount (docs/historia.md, Día 6): eliges quién paga y a quién; cada bizum es lo
// máximo que cuadra entre los dos. Se acaba cuando todos están a cero. Bien = con los mínimos bizums.
// init({ run, onEnd }) → onEnd({ ok, bizums, min })
export default class HCuentasScene extends Phaser.Scene {
  constructor() { super('HCuentas'); }

  init({ run, onEnd }) { this.run = run; this.onEnd = onEnd; }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    const U = data.historia.ui.cuentas;
    this.U = U;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, W / 2, 5, U.titulo, COLORS.acc).setOrigin(0.5, 0);
    addText(this, W / 2, 16, U.ayuda, COLORS.soft).setOrigin(0.5, 0).setWordWrapWidth(W - 16, true).setAlign('center');
    this.bal = balances(this.run);
    this.min = minBizums(this.bal);
    this.ids = Object.keys(this.bal);
    this.hist = [];
    this.sel = 0;
    this.payer = null;
    this.rows = this.ids.map((id, i) => ({
      id,
      name: addText(this, 22, 40 + i * 12, charName(id), COLORS.ink),
      val: addText(this, W - 14, 40 + i * 12, '', COLORS.ink).setOrigin(1, 0),
    }));
    this.cursor = addText(this, 10, 0, '>', COLORS.acc);
    this.prompt = addText(this, W / 2, 46 + this.ids.length * 12, '', COLORS.acc).setOrigin(0.5, 0);
    this.log = addText(this, 12, 60 + this.ids.length * 12, '', COLORS.soft).setWordWrapWidth(W - 24, true);
    this.counter = addText(this, W - 12, 5, '', COLORS.ink).setOrigin(1, 0);
    addText(this, W / 2, H - 12, U.ayudaTeclas, COLORS.soft).setOrigin(0.5, 0);
    this.refresh();
  }

  refresh() {
    const U = this.U;
    this.rows.forEach((r, i) => {
      const c = this.bal[r.id];
      r.val.setText(c === 0 ? '0 €' : `${c > 0 ? '+' : ''}${euros(c / 100)} €`).setColor(c === 0 ? '#8a8a9a' : c > 0 ? '#5ad45a' : '#ff6b6b');
      r.name.setColor(r.id === this.payer ? COLORS.acc : c === 0 ? '#8a8a9a' : COLORS.ink);
      if (i === this.sel) this.cursor.setY(r.name.y);
    });
    this.prompt.setText(this.payer ? fmt(U.elegirCobra, { x: charName(this.payer) }) : U.elegirPaga);
    this.counter.setText(fmt(U.bizums, { n: this.hist.length }));
    this.log.setText(this.hist.slice(-4).map((h) => fmt(U.bizum, { a: charName(h.a), b: charName(h.b), n: euros(h.c / 100) })).join('\n'));
  }

  update() {
    if (this.over) { if (input.a) { input.consume(); const cb = this.onEnd; this.scene.stop(); cb(this.result); } return; }
    const d = input.dir, n = this.ids.length;
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.refresh(); }
    if (input.b) {
      if (this.payer) this.payer = null;
      else if (this.hist.length) { const h = this.hist.pop(); this.bal[h.a] -= h.c; this.bal[h.b] += h.c; }
      sfx.page(); this.refresh();
    }
    if (input.a) this.pick(this.ids[this.sel]);
  }

  pick(id) {
    const U = this.U;
    const c = this.bal[id];
    if (!this.payer) {
      if (c >= 0) { sfx.bump(); this.prompt.setText(fmt(U.noDebe, { x: charName(id) })); return; }
      this.payer = id; sfx.confirm(); this.refresh(); return;
    }
    if (c <= 0) { sfx.bump(); this.prompt.setText(fmt(U.noCobra, { x: charName(id) })); return; }
    const amount = Math.min(-this.bal[this.payer], c);
    this.bal[this.payer] += amount; this.bal[id] -= amount;
    this.hist.push({ a: this.payer, b: id, c: amount });
    this.payer = null;
    sfx.confirm();
    this.refresh();
    if (Object.values(this.bal).every((v) => v === 0)) this.end();
  }

  end() {
    const U = this.U;
    const ok = this.hist.length <= this.min;
    this.over = true;
    this.result = { ok, bizums: this.hist.length, min: this.min };
    const box = addBox(this, 16, H / 2 - 40, W - 32, 80);
    void box;
    addText(this, W / 2, H / 2 - 30, [fmt(U.hechas, { n: this.hist.length }), ok ? U.perfecto : fmt(U.regular, { n: this.min }), '', 'A'].join('\n'), ok ? COLORS.acc : COLORS.ink)
      .setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 48, true);
    if (ok) sfx.fanfare(); else sfx.page();
  }
}
