import Phaser from 'phaser';
import { data } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addBox, addText, COLORS, blink } from '../systems/dialog.js';
import { fitPic, fondo, hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { cookScore, cookTier } from '../systems/falla.js';
import { Pausa } from '../systems/pausa.js';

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

  init({ onEnd, onExit }) {
    this.onExit = onExit;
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

  preload() { loadMini(this, 'paella'); }

  create() {
    const T = this.T, G = data.graficos.paella;
    hiRes(this);
    this.G = G;
    // el paellero de fondo, con la paella encima del fuego; abajo, una franja para los avisos
    this.panS = Math.min(G.escalaPaella, (H - G.pie) / 190);
    const area = { x: 0, y: 0, w: W, h: H - G.pie };
    const bg = fondo(this, 'paella/fondo_2x', area, G.foco, [W / 2, area.h - 44 * this.panS]);
    [this.cx, this.cy] = bg.at(...G.foco);
    this.cy = Math.min(this.cy, area.h - 38 * this.panS);
    this.add.rectangle(0, area.h, W, G.pie, 0x2a1d16).setOrigin(0);
    this.add.rectangle(0, area.h, W, 2, 0x14101e).setOrigin(0);
    this.fire = this.add.graphics();
    this.pan = pic(this, this.cx, this.cy, 'paella/vacia', this.panS);
    // tira de arriba con el título, y paneles oscuros para la barra del fuego y los ingredientes
    const ui = this.add.graphics();
    ui.fillStyle(0x14101e, 0.8).fillRect(0, 0, W, 16);
    addText(this, W / 2, 4, T.titulo, COLORS.acc).setOrigin(0.5, 0);
    this.barBox = { x: 15, y: 40, h: H - G.pie - 52 };
    ui.fillStyle(0x14101e, 0.75).fillRoundedRect(3, 20, 42, this.barBox.h + 28, 4);
    addText(this, 24, 26, T.fuego, COLORS.soft).setOrigin(0.5, 0);
    this.bar = this.add.graphics();
    // ingredientes en orden, con su dibujo; el marco dice cómo ha ido cada uno
    const n = this.order.length;
    const sh = Math.min(34, (H - G.pie - 24) / n);
    this.slots = this.order.map((_, i) => ({ x: W - 47, y: 20 + i * sh, w: 44, h: sh - 2 }));
    this.slotG = this.add.graphics();
    this.icons = this.slots.map((s, i) => this.icon(i, s.x + s.w / 2, s.y + s.h / 2, s.w - 6, s.h - 5));
    this.now = null; // el ingrediente que toca, en grande encima de la paella
    this.promptText = addText(this, W / 2, H - 55, '', COLORS.acc).setOrigin(0.5, 0);
    this.msgText = addText(this, W / 2, H - 38, '', COLORS.ink).setOrigin(0.5, 0);
    this.help = addText(this, W / 2, H - 14, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.pausa = new Pausa(this, { mapa: true, salir: () => { this.scene.stop(); this.onExit?.(); } });
    sfx.confirm();
  }

  // el dibujo (o los dos) de un paso, en un contenedor centrado en (x, y)
  icon(i, x, y, w, h) {
    const ps = this.G.iconos[i] || [];
    const cw = w / ps.length;
    return this.add.container(x, y, ps.map((p, k) => fitPic(this, (k - (ps.length - 1) / 2) * cw, 0, `paella/${p}`, cw, h)));
  }

  // al echarlo, cae a la paella
  drop(i) {
    const c = this.icon(i, this.cx, this.cy - 70 * this.panS, 60, 34);
    this.tweens.add({ targets: c, y: this.cy - 12 * this.panS, scale: 0.5, duration: 260, ease: 'Quad.in', onComplete: () => c.destroy() });
  }

  say(text) { this.msg = text; this.msgT = 1800; }

  // ---------- pintar ----------

  draw(time) {
    const { cx, cy } = this;
    // el resplandor y las llamas de debajo, según el calor
    const k = this.panS;
    this.fire.clear();
    this.fire.fillStyle(0xff7a1a, 0.12 + this.heat * 0.3).fillEllipse(cx, cy + 20 * k, 128 * k, 46 * k);
    const n = 5 + Math.round(this.heat * 6);
    for (let i = 0; i < n; i++) {
      const fx = cx - 42 * k + (i * 84 * k) / (n - 1);
      const base = cy + (34 - 14 * (Math.abs(fx - cx) / (42 * k)) ** 2) * k;
      const fh = (4 + this.heat * 20 * (0.7 + 0.3 * Math.sin(time / 90 + i * 1.7))) * k;
      this.fire.fillStyle(0xff7a1a).fillTriangle(fx - 7 * k, base, fx + 7 * k, base, fx + (fx - cx) * 0.08, base - fh);
      this.fire.fillStyle(0xffd23f).fillTriangle(fx - 3 * k, base, fx + 3 * k, base, fx + (fx - cx) * 0.05, base - fh * 0.55);
    }
    // la paella, según cómo va
    const st = this.socResult === 'late' ? 'quemada' : this.phase !== 'cook' ? 'hecha' : this.results.length >= this.G.dorandoDesde ? 'dorando' : 'vacia';
    if (this.pan.texture.key !== mk(`paella/${st}`)) this.pan.setTexture(mk(`paella/${st}`));
    // barra del fuego (vertical, a la izquierda) con la zona verde
    this.bar.clear();
    const { x: bx, y: by, h: bh } = this.barBox;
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
    const sg = this.slotG.clear();
    this.slots.forEach((s, i) => {
      const r = this.results[i], on = this.prompt?.i === i;
      const c = r === 'ok' ? 0x5fd068 : r === 'cold' ? 0xffcf3f : r === 'late' ? 0xff6b6b : on && blink(time, 400, 300) ? 0xffffff : 0x4a3a6a;
      sg.fillStyle(c).fillRoundedRect(s.x, s.y, s.w, s.h, 3).fillStyle(r === 'late' ? 0x4a2030 : 0x2b1f4a, 1).fillRoundedRect(s.x + 1.5, s.y + 1.5, s.w - 3, s.h - 3, 2);
      this.icons[i].setAlpha(r || on ? 1 : 0.55);
    });
    // el que toca, en grande y botando
    const want = this.prompt && this.prompt.i >= 0 ? this.prompt.i : null;
    if (this.now?.i !== want) {
      this.now?.c.destroy();
      this.now = want === null ? null : { i: want, c: this.icon(want, cx, 0, 76, 38) };
    }
    if (this.now) this.now.c.setY(cy - 66 * k + Math.sin(time / 110) * 3);
    this.promptText.setVisible(!!this.prompt && blink(time, 400, 300));
  }

  green() { return this.heat >= GREEN[0] && this.heat <= GREEN[1]; }

  // ---------- bucle ----------

  update(time, delta) {
    const T = this.T;
    if (this.pausa.update()) return;
    if (input.b && this.phase !== 'done') { this.pausa.open(); return; }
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
          this.drop(this.prompt.i);
          this.say(fmt(ok ? T.bien : T.frio, { x: this.order[this.prompt.i] }));
          if (ok) sfx.confirm(); else sfx.bump();
          this.prompt = null;
        } else {
          this.heat = Math.min(1, this.heat + 0.12); // leña
          this.throwWood();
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
    this.help.setText('');
    void box;
    // el socarrat, de premio
    if (this.socResult === 'ok') fitPic(this, W - 44, Math.round(H / 2) + 24, 'paella/socarrat', 40, 30).setDepth(12);
    if (this.tier === 'concurso') sfx.fanfare(); else sfx.page();
    input.consume();
    pantallaFinal(this);
  }

  // un leño que cae al fuego
  throwWood() {
    const l = fitPic(this, this.cx - 100, this.cy + 6, 'paella/lena', 28, 24);
    this.tweens.add({ targets: l, x: this.cx - 34 * this.panS, y: this.cy + 32 * this.panS, scale: l.scale * 0.6, duration: 200, onComplete: () => l.destroy() });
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
