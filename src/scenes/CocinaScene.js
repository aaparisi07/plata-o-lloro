import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addBox, addText, COLORS, blink } from '../systems/dialog.js';
import { cookScore, cookTier } from '../systems/falla.js';

// Concurso de paellas, el minijuego de cocinar (docs/misiones-falla.md, 1.8), en la carpa.
// - Fuego: la barra de calor baja sola (y se mueve un poco); A echa leña. Hay que tenerla en la zona verde.
// - Ingredientes en orden: cuando sale el aviso, A los echa. Si se pasa el aviso, "tarde"; si el fuego no
//   estaba en verde, cuentan menos.
// - Socarrat: al final una barra se tuesta; A corta. En la zona dorada, perfecta.
// onEnd({ score, tier, socarrat })

const GREEN = [0.45, 0.72]; // zona verde del fuego
const GOLD = [0.68, 0.84]; // zona dorada del socarrat
const FIRST = 2600, EVERY = 3900, WINDOW = 1500; // ms: primer aviso, cada cuánto y cuánto dura
const SOC_MS = 3600; // lo que tarda la barra del socarrat en llenarse

export default class CocinaScene extends Phaser.Scene {
  constructor() { super('Cocina'); }

  init({ onEnd }) {
    this.onEnd = onEnd;
    this.T = data.falla.juego.cocina;
    this.order = data.falla.paella.cocina.orden;
    this.heat = 0.55;
    this.t = 0;
    this.results = [];
    this.inGreen = 0; this.total = 0;
    this.phase = 'cook'; // cook | socarrat | done
    this.prompt = null; // { i, until }
    this.soc = 0;
    this.socResult = null;
    this.msg = '';
    this.msgT = 0;
  }

  create() {
    const T = this.T;
    this.add.rectangle(0, 0, W, H, 0x1a1030).setOrigin(0);
    // la carpa por dentro: rayas rojas y blancas arriba
    const g = this.add.graphics();
    for (let i = 0; i < 10; i++) g.fillStyle(i % 2 ? 0xd93b3b : 0xf4ead5).fillRect(i * 32, 0, 32, 18);
    g.fillStyle(0x2a1d16).fillRect(0, H - 70, W, 70);
    this.cx = W / 2 + 20;
    this.cy = Math.round(H * 0.5);
    addText(this, W / 2, 24, T.titulo, COLORS.acc).setOrigin(0.5, 0);
    this.fire = this.add.graphics();
    this.pan = this.add.graphics();
    this.bar = this.add.graphics();
    addText(this, 22, 44, T.fuego, COLORS.soft).setOrigin(0.5, 0);
    this.promptText = addText(this, W / 2, H - 62, '', COLORS.acc).setOrigin(0.5, 0);
    this.msgText = addText(this, W / 2, H - 46, '', COLORS.ink).setOrigin(0.5, 0);
    this.help = addText(this, W / 2, H - 14, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.list = this.order.map((x, i) => addText(this, W - 8, 44 + i * 11, x, COLORS.soft).setOrigin(1, 0).setAlpha(0.5));
    sfx.confirm();
  }

  say(text) { this.msg = text; this.msgT = 1800; }

  // ---------- pintar ----------

  draw(time) {
    const { cx, cy } = this;
    // fuego: llamas según el calor
    this.fire.clear();
    const n = 3 + Math.round(this.heat * 6);
    for (let i = 0; i < n; i++) {
      const fx = cx - 30 + (i * 60) / Math.max(1, n - 1);
      const fh = 8 + this.heat * 22 * (0.7 + 0.3 * Math.sin(time / 90 + i * 1.7));
      this.fire.fillStyle(0xff7a1a).fillTriangle(fx - 5, cy + 34, fx + 5, cy + 34, fx, cy + 34 - fh);
      this.fire.fillStyle(0xffd23f).fillTriangle(fx - 2, cy + 34, fx + 2, cy + 34, fx, cy + 34 - fh * 0.55);
    }
    this.fire.fillStyle(0x6e4521).fillRect(cx - 40, cy + 34, 80, 5);
    // trébede y paella
    this.pan.clear();
    this.pan.lineStyle(2, 0x3a3a44).lineBetween(cx - 34, cy + 40, cx - 22, cy + 14).lineBetween(cx + 34, cy + 40, cx + 22, cy + 14);
    this.pan.fillStyle(0x2c2c34).fillEllipse(cx, cy + 12, 120, 34);
    this.pan.fillStyle(0x4a4a55).fillRect(cx - 74, cy + 8, 16, 5).fillRect(cx + 58, cy + 8, 16, 5);
    const done = this.results.length;
    const rice = this.phase !== 'cook' ? (this.socResult === 'late' ? 0x6b3b12 : 0xf2b632) : done >= 5 ? 0xe8a13a : done >= 2 ? 0xb86a3a : 0xc9a24a;
    this.pan.fillStyle(rice).fillEllipse(cx, cy + 10, 104, 26);
    if (done >= 2) [[-24, 2], [10, -2], [28, 6], [-6, 8]].forEach(([dx, dy]) => this.pan.fillStyle(0xf0d2a0).fillCircle(cx + dx, cy + 10 + dy, 4));
    if (done >= 3) [[-34, 6], [-12, -4], [18, 8], [36, 0]].forEach(([dx, dy]) => this.pan.fillStyle(0x4f9a3a).fillRect(cx + dx, cy + 8 + dy, 7, 2));
    // barra del fuego (vertical, a la izquierda) con la zona verde
    this.bar.clear();
    const bx = 14, by = 56, bh = H - 140;
    this.bar.fillStyle(0x14101e).fillRect(bx - 2, by - 2, 20, bh + 4);
    this.bar.fillStyle(0x2b1f4a).fillRect(bx, by, 16, bh);
    this.bar.fillStyle(0x2f7a3a).fillRect(bx, by + bh * (1 - GREEN[1]), 16, bh * (GREEN[1] - GREEN[0]));
    const hy = by + bh * (1 - this.heat);
    this.bar.fillStyle(this.green() ? 0x5fd068 : 0xff5a3a).fillRect(bx - 3, hy - 2, 22, 4);
    // socarrat: barra horizontal con la zona dorada
    if (this.phase !== 'cook') {
      const sx = 60, sy = H - 80, sw = W - 120;
      this.bar.fillStyle(0x14101e).fillRect(sx - 2, sy - 2, sw + 4, 12);
      this.bar.fillStyle(0x2b1f4a).fillRect(sx, sy, sw, 8);
      this.bar.fillStyle(0xc9952a).fillRect(sx + sw * GOLD[0], sy, sw * (GOLD[1] - GOLD[0]), 8);
      this.bar.fillStyle(0xf4ead5).fillRect(sx + sw * this.soc - 1, sy - 3, 3, 14);
    }
    this.list.forEach((t, i) => {
      const r = this.results[i];
      t.setAlpha(r ? 1 : this.prompt?.i === i ? 1 : 0.5).setColor(r === 'ok' ? '#5fd068' : r === 'cold' ? COLORS.acc : r === 'late' ? '#ff6b6b' : COLORS.soft);
    });
    this.promptText.setVisible(!!this.prompt && blink(time, 400, 300));
  }

  green() { return this.heat >= GREEN[0] && this.heat <= GREEN[1]; }

  // ---------- bucle ----------

  update(time, delta) {
    const T = this.T;
    if (this.msgT > 0) { this.msgT -= delta; if (this.msgT <= 0) this.msg = ''; }
    this.msgText.setText(this.msg);
    if (this.phase === 'done') {
      this.draw(time);
      if (input.a) this.finish();
      return;
    }
    // el fuego se va apagando y baila un poco
    const dt = delta / 1000;
    this.heat = Phaser.Math.Clamp(this.heat - dt * (0.085 + 0.05 * Math.sin(time / 700)), 0, 1);
    if (this.phase === 'cook') {
      this.t += delta;
      this.total += delta;
      if (this.green()) this.inGreen += delta;
      const i = this.results.length;
      const start = FIRST + i * EVERY;
      if (!this.prompt && i < this.order.length && this.t >= start) {
        this.prompt = { i, until: this.t + WINDOW };
        this.promptText.setText(fmt(T.aviso, { x: this.order[i] }));
        sfx.cursor();
      }
      if (this.prompt && this.t > this.prompt.until) {
        this.results.push('late');
        this.say(fmt(T.tarde, { x: this.order[this.prompt.i] }));
        sfx.bump();
        this.prompt = null;
      }
      if (input.a) {
        if (this.prompt) {
          const ok = this.green();
          this.results.push(ok ? 'ok' : 'cold');
          this.say(fmt(ok ? T.bien : T.frio, { x: this.order[this.prompt.i] }));
          if (ok) sfx.confirm(); else sfx.bump();
          this.prompt = null;
        } else {
          this.heat = Math.min(1, this.heat + 0.12); // leña
          sfx.type();
        }
      }
      if (this.results.length === this.order.length && !this.prompt) {
        this.phase = 'socarrat';
        this.promptText.setText(T.socarrat);
        this.prompt = { i: -1 };
        this.help.setText('');
      }
    } else if (this.phase === 'socarrat') {
      this.soc = Math.min(1, this.soc + delta / SOC_MS);
      if (input.a || this.soc >= 1) {
        this.socResult = this.soc < GOLD[0] ? 'early' : this.soc <= GOLD[1] ? 'ok' : 'late';
        this.prompt = null;
        this.end();
      }
    }
    this.draw(time);
  }

  end() {
    const T = this.T;
    const R = data.falla.paella.cocina.resultados;
    this.score = cookScore({ ingredients: this.results, greenFrac: this.inGreen / Math.max(1, this.total), socarrat: this.socResult });
    this.tier = cookTier(this.score);
    this.phase = 'done';
    const raciones = data.balance.falla.raciones[this.tier];
    const box = addBox(this, 20, Math.round(H / 2) - 44, W - 40, 88).setDepth(10);
    const lines = [R[this.tier], fmt(T.puntos, { n: this.score })];
    if (this.socResult === 'early') lines.push(R.sinSocarrat);
    if (this.socResult === 'late') lines.push(R.quemada);
    lines.push(raciones === 1 ? T.racion : fmt(T.raciones, { n: raciones }));
    const t = addText(this, W / 2, Math.round(H / 2) - 34, lines.join('\n'), COLORS.ink).setOrigin(0.5, 0).setAlign('center')
      .setWordWrapWidth(W - 60).setDepth(11);
    t.setColor(this.tier === 'concurso' ? COLORS.acc : COLORS.ink);
    this.help.setText('A').setDepth(11);
    void box;
    if (this.tier === 'concurso') sfx.fanfare(); else sfx.page();
    input.consume();
  }

  finish() {
    sfx.confirm();
    input.consume();
    const cb = this.onEnd;
    const out = { score: this.score, tier: this.tier, socarrat: this.socResult };
    this.scene.stop();
    if (cb) cb(out);
  }
}
