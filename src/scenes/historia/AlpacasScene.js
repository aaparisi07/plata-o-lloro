import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { showResult, resultWait } from './hres.js';

// Las alpacas (sencillo): la alpaca acerca y aleja la cabeza. Dale de comer (A) cuando la tenga cerca;
// si pulsas cuando tiene las orejas para atrás, escupe. Después, la foto: cuando esté tranquila.
// init({ T, onEnd }) → onEnd({ ok, escupitajos })

export default class AlpacasScene extends Phaser.Scene {
  constructor() { super('Alpacas'); }

  init({ T, onEnd }) { Object.assign(this, { T, onEnd, waitA: false }); }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    const T = this.T;
    this.cameras.main.setBackgroundColor('#7ab0d8');
    this.g = this.add.graphics();
    this.add.rectangle(0, 0, W, 16, 0x14101e, 0.9).setOrigin(0).setDepth(20);
    addText(this, 4, 4, T.titulo, COLORS.acc).setDepth(21);
    this.msg = addText(this, W / 2, 24, '', COLORS.ink).setOrigin(0.5, 0).setDepth(22).setWordWrapWidth(W - 24, true).setAlign('center').setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2);
    addText(this, W / 2, H - 12, T.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(21).setBackgroundColor('#14101e');
    Object.assign(this, { t: 0, fed: 0, escupe: 0, angry: false, moodT: 2, phase: 'comer', flash: 0, spit: 0 });
    this.setMsg();
  }

  setMsg(extra) {
    const T = this.T;
    const base = this.phase === 'comer' ? fmt(T.comer, { n: this.fed, t: T.veces }) : T.foto;
    this.msg.setText(extra ? `${extra}\n${base}` : base);
  }

  update(time, delta) {
    if (resultWait(this)) return;
    if (this.over) return;
    const dt = Math.min(delta, 50) / 1000;
    const T = this.T;
    this.t += dt;
    this.moodT -= dt;
    if (this.moodT <= 0) { this.angry = !this.angry && Math.random() < 0.45; this.moodT = this.angry ? 1.1 : 1.5 + Math.random() * 1.5; }
    this.near = (Math.sin(this.t * 2.2) + 1) / 2; // 1 = cabeza cerca
    this.flash = Math.max(0, this.flash - dt);
    this.spit = Math.max(0, this.spit - dt);

    if (input.a) {
      input.consume();
      if (this.angry) {
        this.escupe++; this.spit = 0.8; sfx.hitMe(); this.cameras.main.shake(150, 0.008);
        if (this.phase === 'foto') { this.flash = 0.3; return this.finish(false); }
        this.setMsg(T.escupe);
      } else if (this.phase === 'comer') {
        if (this.near > 0.75) {
          this.fed++; sfx.confirm();
          if (this.fed >= T.veces) this.phase = 'foto';
          this.setMsg(T.bien);
        } else { sfx.bump(); this.setMsg(T.pronto); }
      } else { this.flash = 0.3; sfx.confirm(); return this.finish(true); }
    }
    this.draw();
  }

  draw() {
    const g = this.g.clear();
    const gy = Math.round(H * 0.62);
    g.fillStyle(0x5aa040).fillRect(0, gy, W, H - gy);
    // valla
    g.fillStyle(0x8a5a2a); for (let x = 6; x < W; x += 30) g.fillRect(x, gy - 30, 4, 34);
    g.fillRect(0, gy - 24, W, 3).fillRect(0, gy - 12, W, 3);
    // alpaca
    const ax = W / 2 + 40, ay = gy - 10;
    const hx = ax - 30 - this.near * 50, hy = ay - 56 + this.near * 8;
    g.fillStyle(0xf0e6d0).fillEllipse(ax, ay - 14, 56, 30);
    g.fillRect(ax - 22, ay - 6, 6, 20).fillRect(ax + 16, ay - 6, 6, 20);
    g.lineStyle(10, 0xf0e6d0).lineBetween(ax - 18, ay - 20, hx + 4, hy + 8);
    g.fillStyle(0xf0e6d0).fillEllipse(hx, hy, 18, 14).fillEllipse(hx + 6, hy - 6, 16, 14);
    // orejas (para atrás si está enfadada)
    g.fillStyle(this.angry ? 0xd04040 : 0xe0d2b8);
    if (this.angry) g.fillTriangle(hx + 8, hy - 10, hx + 18, hy - 8, hx + 10, hy - 6).fillTriangle(hx + 4, hy - 11, hx + 14, hy - 12, hx + 6, hy - 7);
    else g.fillTriangle(hx + 2, hy - 12, hx + 6, hy - 22, hx + 8, hy - 12).fillTriangle(hx + 9, hy - 12, hx + 13, hy - 22, hx + 15, hy - 12);
    g.fillStyle(0x14101e).fillRect(hx + 4, hy - 7, 2, 2).fillRect(hx - 6, hy, 2, 2);
    if (this.spit > 0) g.fillStyle(0xe8f4ff).fillCircle(hx - 14 - (0.8 - this.spit) * 80, hy + (0.8 - this.spit) * 30, 3);
    // tu mano con comida
    const mx = 60, my = gy - 46;
    g.fillStyle(0xe0b088).fillRect(0, my, mx, 8);
    g.fillStyle(0xc8a050).fillCircle(mx + 2, my + 2, 4);
    // zona buena
    g.fillStyle(this.near > 0.75 ? 0x5ad45a : 0x14101e, 0.6).fillRect(8, gy + 10, 40 * this.near, 4);
    if (this.flash > 0) g.fillStyle(0xffffff, this.flash * 3).fillRect(0, 0, W, H);
  }

  finish(ok) {
    this.over = true;
    this.flash = 0;
    this.draw();
    const T = this.T;
    showResult(this, [ok ? T.ok : T.mal], ok, { ok, escupitajos: this.escupe });
  }
}
