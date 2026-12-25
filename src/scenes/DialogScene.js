import Phaser from 'phaser';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addBox, addText, drawBox, TypeWriter, COLORS, blink, pagesOf } from '../systems/dialog.js';
import { portraitOf } from './BootScene.js';
import { fitCam } from '../systems/minigfx.js';

// Caja de diálogo que se pinta encima de otra escena.
// Abrir con openDialog(scene, pages, onEnd, choices, { cancelar, empieza }). pages = [[nombre, texto], ...]
// cancelar: la opción que se elige con B ("Ahora no"); empieza: en cuál sale la marca.
// Si hay choices, en la última página se elige con arriba/abajo y A; onEnd recibe el índice elegido.
// Las opciones cortas van en una columna estrecha a la derecha; si alguna es larga (frases de Sandra,
// Irene o Sonia), ocupan todo el ancho, una encima de otra y partidas en varias líneas.
export function openDialog(scene, pages, onEnd, choices, { cancelar = null, empieza = 0 } = {}) {
  scene.scene.launch('Dialog', { pages, onEnd, choices, cancelar, empieza });
  scene.scene.bringToTop('Dialog');
}

export default class DialogScene extends Phaser.Scene {
  constructor() { super('Dialog'); }

  init({ pages, onEnd, choices, cancelar, empieza }) {
    this.cancelar = cancelar ?? null;
    this.pages = pages;
    this.onEnd = onEnd;
    this.choices = choices || null;
    this.i = 0;
    this.ci = empieza || 0;
    this.eligiendo = false;
    this.rects = [];
  }

  create() {
    fitCam(this); // encima de un minijuego el lienzo va ampliado
    const y = H - 52;
    this.boxY = y;
    // retrato: el sprite de frente del que habla, a la derecha y por detrás de la caja (como en la Aventura)
    this.portrait = this.add.image(W - 52, y + 4, '__DEFAULT').setOrigin(0.5, 1).setVisible(false);
    this.portraitKey = null;
    addBox(this, 4, y, W - 8, 48);
    // etiqueta del nombre: fondo oscuro liso y nombre en blanco con contorno, 4 px de margen a cada lado
    this.nameBox = this.add.graphics();
    this.nameText = addText(this, 0, y - 9, '', '#ffffff').setStroke('#0b1033', 3).setShadow(0, 0, '#000000', 0);
    this.tw = new TypeWriter(this, 14, y + 8, W - 36, 3); // sin llegar a la flecha
    // lo que no cabe en tres líneas sigue en otra página
    this.pages = this.pages.flatMap(([n, t]) => pagesOf(this.tw.text, t, 3).map((x) => [n, x]));
    this.arrow = addText(this, W - 20, y + 33, '▼', COLORS.acc).setVisible(false);
    this.choiceGfx = this.add.graphics();
    this.wide = (this.choices || []).some((c) => c.length > 13);
    this.choiceTexts = (this.choices || []).map(() => addText(this, 0, 0, '').setWordWrapWidth(W - 40, true));
    this.showPage();
    sfx.page();
  }

  showPage() {
    const [name, text] = this.pages[this.i];
    this.nameBox.clear();
    this.nameText.setText(name || '');
    if (name) {
      const w = Math.max(28, Math.ceil(this.nameText.width) + 12);
      this.nameBox.fillStyle(0xf4ead5).fillRect(8, this.boxY - 14, w, 16);
      this.nameBox.fillStyle(0x0b1033).fillRect(9, this.boxY - 13, w - 2, 14);
      this.nameText.setPosition(8 + Math.round((w - this.nameText.width) / 2), this.boxY - 10);
    }
    this.setPortrait(portraitOf(name));
    this.tw.set(text);
    this.drawChoices(false);
  }

  setPortrait(key) {
    if (key === this.portraitKey) return;
    this.portraitKey = key;
    this.tweens.killTweensOf(this.portrait);
    if (!key || !this.textures.exists(key)) { this.portrait.setVisible(false); return; }
    this.portrait.setTexture(key).setVisible(true).setAlpha(0).setX(W - 40);
    this.tweens.add({ targets: this.portrait, x: W - 52, alpha: 1, duration: 160, ease: 'Cubic.easeOut' });
  }

  get last() { return this.i === this.pages.length - 1; }

  drawChoices(show) {
    this.choiceGfx.clear();
    if (this.wide) { this.drawWideChoices(show); return; }
    this.choiceTexts.forEach((t, i) => {
      t.setVisible(show);
      if (!show) return;
      const cy = this.boxY - 16 - (this.choices.length - i) * 17;
      const cx = this.portrait.visible ? 4 : W - 134;
      drawBox(this.choiceGfx, cx, cy, 130, 18);
      this.rects[i] = { x: cx, y: cy, w: 130, h: 17 };
      const on = this.ci === i;
      t.setPosition(cx + 7, cy + 5).setText((on ? '▶ ' : '  ') + this.choices[i]).setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  drawWideChoices(show) {
    if (show) this.portrait.setVisible(false); // las frases largas ocupan todo el ancho
    let y = this.boxY - 16;
    for (let i = this.choices.length - 1; i >= 0; i--) {
      const t = this.choiceTexts[i];
      t.setVisible(show);
      if (!show) continue;
      const on = this.ci === i;
      t.setText(this.choices[i]).setColor(on ? COLORS.acc : COLORS.ink);
      const h = t.height + 10;
      y -= h;
      drawBox(this.choiceGfx, 4, y, W - 8, h);
      this.rects[i] = { x: 4, y, w: W - 8, h };
      t.setPosition(24, y + 5);
      if (on) this.choiceGfx.fillStyle(0xffcf3f).fillTriangle(12, y + 5, 12, y + 13, 17, y + 9);
      y -= 1;
    }
  }

  update(time, delta) {
    this.tw.update(delta);
    const choosing = this.choices && this.last && this.tw.done;
    this.arrow.setVisible(this.tw.done && !choosing && blink(time));
    if (choosing) {
      if (!this.eligiendo) { this.eligiendo = true; input.quieta(); } // que dé tiempo a ver las opciones
      // sin dar la vuelta: bajando del todo se queda en la última ("Ahora no"), no salta a la primera
      if (input.dir === 'up' && this.ci > 0) { this.ci--; sfx.cursor(); }
      if (input.dir === 'down' && this.ci < this.choices.length - 1) { this.ci++; sfx.cursor(); }
      this.drawChoices(true);
    }
    if (choosing && input.b && this.cancelar !== null) this.ci = this.cancelar;
    else if (choosing && input.aTap) { // tocar una opción es elegirla; tocar en otro sitio, nada
      const k = this.rects.findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
      if (k < 0) return;
      this.ci = k;
    }
    if (!(input.a || input.b)) return;
    if (!this.tw.done) { this.tw.skip(); return; }
    if (!this.last) { this.i++; sfx.page(); this.showPage(); return; }
    if (this.choices && !input.a && this.cancelar === null) return; // para elegir hay que pulsar A
    sfx.confirm();
    // Phaser actualiza primero la escena de arriba: sin esto, el mismo A volvería a abrir la conversación
    input.consume();
    const cb = this.onEnd, ci = this.ci;
    this.scene.stop();
    if (cb) cb(ci);
  }
}
