import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { showResult, resultWait } from './hres.js';

// Escanciar sidra: la botella arriba quieta y el vaso abajo, que se mueve de lado a lado. Pulsas A para
// soltar el chorro cuando el vaso pasa por debajo (si el chorro cae en el borde, "rompe": perfecto) y
// mantienes A para echar un culín. Si el vaso se escapa del chorro mientras echas, al suelo.
// init({ T, onEnd }) → onEnd({ ok, score })

const GW = 18; // ancho del vaso

export default class SidraScene extends Phaser.Scene {
  constructor() { super('Sidra'); }

  init({ T, onEnd }) { Object.assign(this, { T, onEnd, waitA: false }); }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    const T = this.T;
    this.cameras.main.setBackgroundColor('#3a2a1e');
    this.g = this.add.graphics();
    this.add.rectangle(0, 0, W, 28, 0x14101e, 0.9).setOrigin(0).setDepth(20);
    addText(this, 4, 3, T.titulo, COLORS.acc).setDepth(21);
    this.hud = addText(this, 4, 15, '', COLORS.ink).setDepth(21);
    this.hudR = addText(this, W - 4, 15, '', COLORS.soft).setOrigin(1, 0).setDepth(21);
    this.msg = addText(this, W / 2, 36, T.intro, COLORS.ink).setOrigin(0.5, 0).setDepth(22).setWordWrapWidth(W - 24, true).setAlign('center');
    addText(this, W / 2, H - 12, T.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(21).setBackgroundColor('#14101e');
    this.bx = W / 2;
    this.by = Math.round(H * 0.3);
    this.gy = Math.round(H * 0.78);
    Object.assign(this, { n: 0, score: 0, phase: 'wait', t: 0, gx: W / 2, gv: 70, pour: 0, aim: null, fill: 0, splash: [], pause: 1.2 });
    this.nextGlass();
  }

  nextGlass() {
    this.n++;
    this.phase = 'wait';
    this.pause = this.n === 1 ? 1.6 : 1.1;
    this.fill = 0; this.pour = 0; this.aim = null;
    this.gv = (60 + this.n * 14) * (Math.random() < 0.5 ? -1 : 1);
    this.gx = W / 2 + (Math.random() * 2 - 1) * 60;
    this.hud.setText(fmt(this.T.vaso, { n: this.n, t: this.T.vasos }));
  }

  update(time, delta) {
    if (resultWait(this)) return;
    if (this.over) return;
    const dt = Math.min(delta, 50) / 1000;
    const T = this.T;
    this.hudR.setText(fmt(T.puntos, { n: this.score }));
    this.splash = this.splash.filter((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 300 * dt; return s.y < H; });

    if (this.phase === 'wait') { this.pause -= dt; if (this.pause <= 0) this.phase = 'move'; this.draw(); return; }
    if (this.phase === 'show') { this.pause -= dt; if (this.pause <= 0) { if (this.n >= T.vasos) this.finish(); else this.nextGlass(); } this.draw(); return; }

    // el vaso va y viene
    this.gx += this.gv * dt;
    if (this.gx < 50 || this.gx > W - 50) { this.gv = -this.gv; this.gx = Math.max(50, Math.min(W - 50, this.gx)); }
    const dx = Math.abs(this.gx - this.bx);

    if (this.phase === 'move' && input.a) {
      input.consume();
      this.phase = 'pour';
      this.aim = dx > GW / 2 ? 'fuera' : dx >= GW / 2 - 4 ? 'perfecto' : 'dentro';
      sfx.type();
    } else if (this.phase === 'pour') {
      if (input.holdA && this.aim !== 'fuera') {
        this.pour += dt;
        if (dx > GW / 2) { this.aim = 'fuera'; }
        else this.fill = Math.min(1, this.fill + dt * 0.45);
        if (Math.random() < 0.5) this.splash.push({ x: this.gx + (Math.random() - 0.5) * 8, y: this.gy - 14, vx: (Math.random() - 0.5) * 60, vy: -60 });
      } else this.judge();
      if (this.aim === 'fuera') this.judge();
    }
    this.draw();
  }

  judge() {
    const T = this.T;
    let pts = 0;
    const lines = [];
    if (this.aim === 'fuera') { lines.push(T.fuera); sfx.bump(); }
    else {
      pts += this.aim === 'perfecto' ? 3 : 2;
      lines.push(this.aim === 'perfecto' ? T.perfecto : T.dentro);
      if (this.pour < 0.6) lines.push(T.poco);
      else if (this.pour > 1.8) lines.push(T.mucho);
      else { lines.push(T.culin); pts += 2; }
      sfx.confirm();
    }
    this.score += pts;
    this.msg.setText(lines.join('\n'));
    this.phase = 'show';
    this.pause = 1.3;
  }

  draw() {
    const g = this.g.clear();
    // barra del chigre
    g.fillStyle(0x6a4428).fillRect(0, this.gy + 8, W, H - this.gy);
    g.fillStyle(0x8a5a34).fillRect(0, this.gy + 8, W, 3);
    // brazo y botella
    const bx = this.bx, by = this.by;
    g.fillStyle(0xe0b088).fillRect(bx - 3, 28, 6, by - 40);
    g.fillStyle(0x2f6a2a).fillRect(bx - 6, by - 30, 12, 22).fillRect(bx - 2, by - 8, 4, 8);
    g.fillStyle(0xe8d070).fillRect(bx - 5, by - 22, 10, 6);
    // brazo de abajo con el vaso
    const gx = this.gx, gy = this.gy;
    g.fillStyle(0xe0b088).fillRect(gx + GW / 2, gy - 4, 40, 5);
    g.fillStyle(0xb8d8e8, 0.5).fillRect(gx - GW / 2, gy - 24, GW, 24);
    g.fillStyle(0xe8c050).fillRect(gx - GW / 2 + 1, gy - 1 - this.fill * 22, GW - 2, this.fill * 22);
    g.lineStyle(1, 0xe8f4ff).strokeRect(gx - GW / 2, gy - 24, GW, 24);
    // chorro
    if (this.phase === 'pour') {
      const endY = this.aim === 'fuera' ? gy + 8 : gy - 22 + (1 - this.fill) * 0;
      g.fillStyle(0xe8c050).fillRect(bx - 1, by, 2, endY - by);
      if (this.aim === 'fuera') g.fillStyle(0xe8c050).fillEllipse(bx, gy + 10, 22, 4);
    }
    this.splash.forEach((s) => g.fillStyle(0xf4e0a0).fillRect(s.x, s.y, 2, 2));
    // guía del borde (la zona buena)
    g.fillStyle(0xffcf3f, 0.25).fillRect(bx - 1, gy + 14, 2, 4);
  }

  finish() {
    this.over = true;
    const T = this.T;
    const max = T.vasos * 5;
    const ok = this.score >= Math.ceil(max * 0.6);
    showResult(this, [T.titulo, fmt(T.puntos, { n: this.score }) + ` / ${max}`], ok, { ok, score: this.score });
  }
}
