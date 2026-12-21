import Phaser from 'phaser';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addBox, addText, drawBox, TypeWriter, COLORS, blink } from '../systems/dialog.js';

// Caja de diálogo que se pinta encima de otra escena.
// Abrir con openDialog(scene, pages, onEnd, choices). pages = [[nombre, texto], ...]
// Si hay choices, en la última página se elige con arriba/abajo y A; onEnd recibe el índice elegido.
export function openDialog(scene, pages, onEnd, choices) {
  scene.scene.launch('Dialog', { pages, onEnd, choices });
  scene.scene.bringToTop('Dialog');
}

export default class DialogScene extends Phaser.Scene {
  constructor() { super('Dialog'); }

  init({ pages, onEnd, choices }) {
    this.pages = pages;
    this.onEnd = onEnd;
    this.choices = choices || null;
    this.i = 0;
    this.ci = 0;
  }

  create() {
    const y = H - 52;
    this.boxY = y;
    addBox(this, 4, y, W - 8, 48);
    this.nameBox = this.add.graphics();
    this.nameText = addText(this, 13, y - 9, '', COLORS.acc);
    this.tw = new TypeWriter(this, 14, y + 11, W - 28, 3);
    this.arrow = addText(this, W - 20, y + 36, '▼', COLORS.acc).setVisible(false);
    this.choiceGfx = this.add.graphics();
    this.choiceTexts = (this.choices || []).map(() => addText(this, 0, 0, ''));
    this.showPage();
    sfx.page();
  }

  showPage() {
    const [name, text] = this.pages[this.i];
    this.nameBox.clear();
    this.nameText.setText(name || '');
    if (name) drawBox(this.nameBox, 8, this.boxY - 12, this.nameText.width + 10, 14);
    this.tw.set(text);
    this.drawChoices(false);
  }

  get last() { return this.i === this.pages.length - 1; }

  drawChoices(show) {
    this.choiceGfx.clear();
    this.choiceTexts.forEach((t, i) => {
      t.setVisible(show);
      if (!show) return;
      const cy = this.boxY - 14 - (this.choices.length - i) * 14;
      drawBox(this.choiceGfx, W - 128, cy, 124, 14);
      const on = this.ci === i;
      t.setPosition(W - 122, cy + 3).setText((on ? '▶ ' : '  ') + this.choices[i]).setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update(time, delta) {
    this.tw.update(delta);
    const choosing = this.choices && this.last && this.tw.done;
    this.arrow.setVisible(this.tw.done && !choosing && blink(time));
    if (choosing) {
      if (input.dir === 'up') { this.ci = (this.ci + this.choices.length - 1) % this.choices.length; sfx.cursor(); }
      if (input.dir === 'down') { this.ci = (this.ci + 1) % this.choices.length; sfx.cursor(); }
      this.drawChoices(true);
    }
    if (!(input.a || input.b)) return;
    if (!this.tw.done) { this.tw.skip(); return; }
    if (!this.last) { this.i++; sfx.page(); this.showPage(); return; }
    if (this.choices && !input.a) return; // para elegir hay que pulsar A
    sfx.confirm();
    // Phaser actualiza primero la escena de arriba: sin esto, el mismo A volvería a abrir la conversación
    input.consume();
    const cb = this.onEnd, ci = this.ci;
    this.scene.stop();
    if (cb) cb(ci);
  }
}
