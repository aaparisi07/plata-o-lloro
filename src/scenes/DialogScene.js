import Phaser from 'phaser';
import { nameTag } from './aventura/kit.js';
import { input } from '../systems/input.js';
import { textoCfg } from '../systems/dialog.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addBox, addText, drawBox, TypeWriter, COLORS, blink, FONT } from '../systems/dialog.js';

// Caja de diálogo que se pinta encima de otra escena.
// Abrir con openDialog(scene, pages, onEnd, choices). pages = [[nombre, texto], ...]
// Si hay choices, en la última página se elige con arriba/abajo y A; onEnd recibe el índice elegido.
// Las opciones cortas van en una columna estrecha a la derecha; si alguna es larga (frases de Sandra,
// Irene o Sonia), ocupan todo el ancho, una encima de otra y partidas en varias líneas.
// En las escenas de la Aventura (Av*) la caja sale con el kit de azulejo (public/assets/ui/kit/).
export function openDialog(scene, pages, onEnd, choices) {
  const kit = scene.scene.key.startsWith('Av') && scene.textures.exists('kit_caja_dialogo');
  scene.scene.launch('Dialog', { pages, onEnd, choices, kit, desde: scene.scene.key });
  scene.scene.bringToTop('Dialog');
}

export default class DialogScene extends Phaser.Scene {
  constructor() { super('Dialog'); }

  init({ pages, onEnd, choices, kit, desde }) {
    this.kit = !!kit;
    this.desde = desde;
    this.pages = pages;
    this.onEnd = onEnd;
    this.choices = choices || null;
    this.i = 0;
    this.ci = choices?.defecto ?? 0; // choices.defecto: la opción marcada al principio ("No" en lo peligroso)
    this.eligeDesde = null;
    this.ciVisto = null;
  }

  create() {
    this.events.once('shutdown', () => this.game.events.emit('dialogo-fin', { desde: this.desde }));
    if (this.kit) { this.createKit(); return; }
    const y = H - 52;
    this.boxY = y;
    addBox(this, 4, y, W - 8, 48);
    this.nameBox = this.add.graphics();
    this.nameText = addText(this, 13, y - 9, '', COLORS.acc);
    this.tw = new TypeWriter(this, 14, y + 11, W - 28, 3);
    this.paginar();
    this.arrow = addText(this, W - 20, y + 36, '▼', COLORS.acc).setVisible(false);
    this.choiceGfx = this.add.graphics();
    this.wide = (this.choices || []).some((c) => c.length > 13);
    this.choiceTexts = (this.choices || []).map(() => addText(this, 0, 0, '').setWordWrapWidth(W - 40, true));
    this.showPage();
    sfx.page();
  }

  // caja de diálogo del kit (304×63), nombre en una cajita de menú, cursor y triangulito de "siguiente"
  createKit() {
    const y = H - 67;
    this.boxY = y;
    this.add.nineslice(8, y, 'kit_caja_dialogo', null, W - 16, 63, 12, 12, 12, 12).setOrigin(0);
    this.nameTag = nameTag(this, 20, y - 19);
    this.tw = new TypeWriter(this, 34, y + 14, W - 68, 3);
    this.tw.text.setColor('#3a2414').setShadow(0, 0, '#000', 0, false, false);
    this.paginar();
    this.arrow = this.add.image(W - 42, y + 41, 'kit_siguiente').setOrigin(0.5, 0).setVisible(false);
    this.choiceBg = this.add.nineslice(0, 0, 'kit_caja_menu', null, 40, 40, 8, 8, 8, 8).setOrigin(0).setVisible(false);
    this.cur = this.add.image(0, 0, 'kit_cursor').setOrigin(0).setVisible(false);
    this.wide = (this.choices || []).some((c) => c.length > 13);
    this.choiceTexts = (this.choices || []).map(() => this.kt(0, 0, '').setWordWrapWidth(W - 48, true));
    this.showPage();
    sfx.page();
  }

  // los textos que no caben en la caja se parten en varias páginas (A pasa de una a otra)
  paginar() {
    this.pages = this.pages.flatMap(([n, t, o]) => this.tw.trozos(t).map((c) => [n, c, o]));
  }

  kt(x, y, s, color = '#3a2414') {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: '8px', color, lineSpacing: 4 });
  }

  drawKitChoices(show) {
    this.choiceBg.setVisible(show);
    this.cur.setVisible(show);
    this.choiceTexts.forEach((t) => t.setVisible(show));
    if (!show) return;
    const n = this.choices.length;
    if (!this.wide) {
      const w = 24 + Math.max(...this.choices.map((c) => c.length)) * 8 + 20;
      // con retrato a la derecha (Aventura), las opciones van a la izquierda, por encima del nombre
      const ret = this.registry.get('retrato');
      const h = 30 + n * 16, x = ret ? 8 : W - w - 8, y = this.boxY - h - (ret || this.conNombre() ? 20 : 2);
      this.choiceBg.setPosition(x, y).setSize(w, h);
      this.choiceTexts.forEach((t, i) => t.setPosition(x + 27, y + 16 + i * 16).setText(this.choices[i]).setColor(i === this.ci ? '#c8501a' : '#3a2414'));
      this.cur.setPosition(x + 13, y + 14 + this.ci * 16);
      return;
    }
    // opciones largas: a todo el ancho, una debajo de otra
    let h = 17; // (el marco de azulejos es grueso: la primera opción no puede tocarlo)
    const ys = this.choiceTexts.map((t, i) => { t.setText(this.choices[i]).setColor(i === this.ci ? '#c8501a' : '#3a2414'); const yy = h; h += t.height + 6; return yy; });
    h += 9;
    const y = this.boxY - h - (this.registry.get('retrato') || this.conNombre() ? 20 : 2); // por encima de la etiqueta del nombre
    this.choiceBg.setPosition(8, y).setSize(W - 16, h);
    this.choiceTexts.forEach((t, i) => t.setPosition(32, y + ys[i]));
    this.cur.setPosition(18, y + ys[this.ci] - 1);
  }

  // ¿la línea de ahora lleva nombre? (su etiqueta va encima de la caja y las opciones no la pueden tapar)
  conNombre() { return !!this.pages[this.i]?.[0]; }

  showPage() {
    const [name, text, o] = this.pages[this.i];
    // quién habla y con qué cara (la Aventura cambia el retrato línea a línea; ver AvWorldScene.caraLinea)
    this.game.events.emit('dialogo-linea', { desde: this.desde, name, cara: o?.cara });
    if (this.kit) {
      this.nameTag.poner(name, this.registry.get('colorNombre'));
      this.tw.set(text);
      this.drawKitChoices(false);
      return;
    }
    this.nameBox.clear();
    this.nameText.setText(name || '');
    if (name) drawBox(this.nameBox, 8, this.boxY - 12, this.nameText.width + 10, 14);
    this.tw.set(text);
    this.drawChoices(false);
  }

  get last() { return this.i === this.pages.length - 1; }

  drawChoices(show) {
    if (this.kit) { this.drawKitChoices(show); return; }
    this.choiceGfx.clear();
    if (this.wide) { this.drawWideChoices(show); return; }
    this.choiceTexts.forEach((t, i) => {
      t.setVisible(show);
      if (!show) return;
      const cy = this.boxY - 14 - (this.choices.length - i) * 14;
      drawBox(this.choiceGfx, W - 128, cy, 124, 14);
      const on = this.ci === i;
      t.setPosition(W - 122, cy + 3).setText((on ? '▶ ' : '  ') + this.choices[i]).setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  drawWideChoices(show) {
    let y = this.boxY - 14;
    for (let i = this.choices.length - 1; i >= 0; i--) {
      const t = this.choiceTexts[i];
      t.setVisible(show);
      if (!show) continue;
      const on = this.ci === i;
      t.setText(this.choices[i]).setColor(on ? COLORS.acc : COLORS.ink);
      const h = t.height + 9;
      y -= h;
      drawBox(this.choiceGfx, 4, y, W - 8, h);
      t.setPosition(24, y + 5);
      if (on) this.choiceGfx.fillStyle(0xffcf3f).fillTriangle(12, y + 5, 12, y + 13, 17, y + 9);
      y -= 1;
    }
  }

  update(time, delta) {
    this.tw.update(delta);
    const choosing = this.choices && this.last && this.tw.done;
    this.arrow.setVisible(this.tw.done && !choosing && (this.kit || blink(time)));
    if (this.kit) this.arrow.y = this.boxY + 41 + (Math.floor(time / 300) % 2) * 2;
    if (choosing) {
      if (input.dir === 'up') { this.ci = (this.ci + this.choices.length - 1) % this.choices.length; sfx.cursor(); }
      if (input.dir === 'down') { this.ci = (this.ci + 1) % this.choices.length; sfx.cursor(); }
      // choices.alMover(ci): quien pregunta puede enseñar algo según la opción marcada (la ficha del ataque, por ejemplo)
      if (this.choices.alMover && this.ciVisto !== this.ci) { this.ciVisto = this.ci; this.choices.alMover(this.ci); }
      this.drawChoices(true);
    }
    // las preguntas ignoran la A los primeros 0,4 s: si vienes machacando A, no se elige nada sin verlo
    if (choosing && this.eligeDesde == null) this.eligeDesde = time;
    if (choosing && input.a && time - this.eligeDesde < 400) { input.consume(); return; }
    if (!(input.a || input.b)) return;
    if (!this.tw.done) {
      // en la Aventura, A mantenido acelera el texto (no lo salta); B sí lo completa
      if (textoCfg.mantenerA && input.a && !input.b) return;
      this.tw.skip();
      return;
    }
    if (!this.last) { this.i++; sfx.page(); this.showPage(); return; }
    // con choices.conB, B en la pregunta devuelve -1 (volver un paso atrás); si no, para elegir hay que pulsar A
    if (this.choices && !input.a && !(input.b && this.choices.conB)) return;
    if (this.choices && input.b && !input.a) { sfx.page(); input.consume(); const cb = this.onEnd; this.scene.stop(); if (cb) cb(-1); return; }
    sfx.confirm();
    // Phaser actualiza primero la escena de arriba: sin esto, el mismo A volvería a abrir la conversación
    input.consume();
    const cb = this.onEnd, ci = this.ci;
    this.scene.stop();
    if (cb) cb(ci);
  }
}
