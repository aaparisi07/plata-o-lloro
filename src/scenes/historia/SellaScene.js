import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';
import { showResult, resultWait } from './hres.js';

// Descenso del Sella: el río baja hacia ti (vista desde arriba). Remas alternando < y > (cada palada
// también te mueve un poco hacia ese lado, para esquivar piedras). En los rápidos hay que mantener el
// equilibrio con ^ v o vuelcas. Tu compa rema a su manera (Félix a medias, Villa para a hacer fotos).
// init({ T, compa, compaName, onEnd }) → onEnd({ ok, t, vuelcos, golpes, score })

const CURRENT = 40, STROKE = 15, DECAY = 1.5;
const BANK = 34;

export default class SellaScene extends Phaser.Scene {
  constructor() { super('Sella'); }

  init({ T, compa, compaName, onEnd }) {
    Object.assign(this, { T, onEnd, compaName: compaName || '' });
    const R = T.remos;
    this.remo = R[compa] || R._otro;
    this.waitA = false;
  }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    const T = this.T;
    this.cameras.main.setBackgroundColor('#3f7a35');
    this.g = this.add.graphics();
    this.add.rectangle(0, 0, W, 28, 0x14101e, 0.9).setOrigin(0).setDepth(20);
    this.hud = addText(this, 4, 3, T.titulo, COLORS.acc).setDepth(21);
    this.hud2 = addText(this, 4, 15, '', COLORS.ink).setDepth(21);
    this.hudR = addText(this, W - 4, 15, '', COLORS.soft).setOrigin(1, 0).setDepth(21);
    this.bubble = addText(this, W / 2, 34, '', COLORS.ink).setOrigin(0.5, 0).setDepth(22).setWordWrapWidth(W - 20, true)
      .setAlign('center').setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2).setVisible(false);
    addText(this, W / 2, H - 12, T.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(21).setBackgroundColor('#14101e');
    this.D = (CURRENT + 30 + this.remo.fuerza * 30) * T.seg; // distancia del descenso
    this.py = Math.round(H * 0.68);
    Object.assign(this, {
      dist: 0, t: 0, x: W / 2, boost: 0, last: null, bal: 0, balV: 0, vuelcos: 0, golpes: 0, stop: 0,
      rocks: [], nextRock: 120, rapids: [[0.28, 0.36], [0.66, 0.75]], bocata: false, fotoT: null, hitCool: 0,
    });
    if (this.remo.fotos) this.fotoAt = 0.4 + Math.random() * 0.4;
    this.say(fmt(T.compa, { x: this.compaName }) + ' ' + fmt(this.remo.dice, { x: this.compaName }));
  }

  say(text, s = 2.6) { this.bubble.setText(text).setVisible(true); this.bubbleT = s; }

  inRapids(p = this.dist / this.D) { return this.rapids.some(([a, b]) => p >= a && p <= b); }

  riverAt(y) {
    // curvas suaves del río (en coordenadas de mundo)
    const w = this.dist + (this.py - y);
    return { c: W / 2 + Math.sin(w / 420) * 34 + Math.sin(w / 170) * 10, half: W / 2 - BANK - 12 };
  }

  update(time, delta) {
    if (resultWait(this)) return;
    if (this.paused || this.over) return;
    const dt = Math.min(delta, 50) / 1000;
    const T = this.T;
    this.t += dt;
    if (this.bubbleT > 0 && (this.bubbleT -= dt) <= 0) this.bubble.setVisible(false);
    const p = this.dist / this.D;

    if (this.stop > 0) {
      this.stop -= dt;
    } else {
      const d = input.dir;
      if (d === 'left' || d === 'right') {
        if (this.last && this.last !== d) { this.boost += STROKE; sfx.type(); }
        this.x += d === 'left' ? -7 : 7;
        this.last = d;
      }
    }
    this.boost *= Math.exp(-DECAY * dt);

    // el compa
    let compa = this.remo.fuerza * 30;
    if (this.fotoAt && p > this.fotoAt) { this.fotoAt = null; this.fotoT = 3; this.say(this.remo.foto); }
    if (this.fotoT > 0) { this.fotoT -= dt; compa = 0; }

    // bocadillo a mitad
    if (!this.bocata && p > 0.5) {
      this.bocata = true; this.paused = true;
      openDialog(this, T.bocadillo, () => { input.consume(); this.paused = false; });
      return;
    }

    // rápidos: el equilibrio se va y hay que corregirlo
    const rap = this.inRapids();
    if (rap) {
      if (!this.wasRap) this.say(T.rapidos, 1.8);
      const calm = this.remo.calma ? 0.6 : 1;
      this.balV += (Math.random() - 0.5) * 7 * dt * calm + this.bal * 1.6 * dt;
      const hd = input.heldDir();
      if (hd === 'up') this.balV -= 2.4 * dt;
      if (hd === 'down') this.balV += 2.4 * dt;
      this.balV *= Math.exp(-0.8 * dt);
      this.bal += this.balV * dt * 2;
      if (Math.abs(this.bal) > 1) {
        this.vuelcos++; this.bal = 0; this.balV = 0; this.stop = 4; this.boost = 0;
        this.say(T.alAgua, 2); sfx.hitMe(); this.cameras.main.shake(200, 0.01);
      }
    } else { this.bal *= Math.exp(-3 * dt); this.balV = 0; }
    this.wasRap = rap;

    const speed = this.stop > 0 ? 0 : CURRENT + Math.min(70, this.boost) + compa;
    this.dist += speed * dt;

    // orillas
    const rv = this.riverAt(this.py);
    const lim = rv.half - 10;
    if (Math.abs(this.x - rv.c) > lim) { this.x = rv.c + Math.sign(this.x - rv.c) * lim; this.boost *= 0.9; }
    this.x += (rv.c - this.x) * 0.15 * dt; // la corriente te lleva un poco al centro

    // piedras
    if (this.dist > this.nextRock && p < 0.97) {
      const y = -20;
      const r = this.riverAt(y);
      this.rocks.push({ wy: this.dist + this.py + 20, x: r.c + (Math.random() * 2 - 1) * (r.half - 18), r: 6 + Math.random() * 4 });
      this.nextRock = this.dist + 70 + Math.random() * 90 * (rap ? 0.6 : 1);
    }
    this.hitCool -= dt;
    this.rocks = this.rocks.filter((k) => {
      const y = this.py - (k.wy - this.dist);
      k.y = y;
      if (this.hitCool <= 0 && Math.abs(y - this.py) < k.r + 10 && Math.abs(k.x - this.x) < k.r + 6) {
        this.golpes++; this.boost *= 0.3; this.hitCool = 1; sfx.bump(); this.cameras.main.shake(100, 0.006);
        this.x += this.x < k.x ? -8 : 8;
      }
      return y < H + 20;
    });

    this.hud2.setText(fmt(T.tiempo, { t: this.t.toFixed(1) }));
    this.hudR.setText(`${Math.min(100, Math.floor(p * 100))}%`);
    if (this.dist >= this.D) this.finish();
    this.draw();
  }

  draw() {
    const g = this.g.clear();
    for (let y = 28; y < H; y += 4) {
      const r = this.riverAt(y);
      g.fillStyle(0x2f6aa8).fillRect(r.c - r.half, y, r.half * 2, 4);
      if (((y + Math.floor(this.dist)) >> 3) % 5 === 0) g.fillStyle(0x6fa7d8).fillRect(r.c - r.half + ((y * 37) % (r.half * 2)), y, 6, 1);
      g.fillStyle(0xc8b48a).fillRect(r.c - r.half - 4, y, 4, 4).fillRect(r.c + r.half, y, 4, 4);
    }
    // rápidos: espuma
    const top = this.dist + this.py - 28;
    this.rapids.forEach(([a, b]) => {
      const y0 = this.py - (a * this.D - this.dist), y1 = this.py - (b * this.D - this.dist);
      for (let y = Math.max(28, y1); y < Math.min(H, y0); y += 6) {
        const r = this.riverAt(y);
        for (let i = 0; i < 6; i++) g.fillStyle(0xe8f4ff).fillRect(r.c - r.half + ((i * 53 + y * 7 + Math.floor(this.t * 40)) % (r.half * 2)), y, 4, 2);
      }
    });
    void top;
    // meta
    const my = this.py - (this.D - this.dist);
    if (my > 28 && my < H) { const r = this.riverAt(my); for (let i = 0; i < r.half * 2; i += 8) g.fillStyle((i / 8) % 2 ? 0x14101e : 0xf4f4f8).fillRect(r.c - r.half + i, my, 8, 4); }
    this.rocks.forEach((k) => { g.fillStyle(0x6a6a72).fillCircle(k.x, k.y, k.r); g.fillStyle(0x9a9aa2).fillCircle(k.x - 2, k.y - 2, k.r / 2); });
    // canoa (dos plazas, amarilla)
    const x = this.x, y = this.py, tilt = this.bal * 4;
    g.fillStyle(this.stop > 0 ? 0x9a8a30 : 0xffcf3f).fillEllipse(x + tilt, y, 12, 40);
    g.fillStyle(0x14101e).fillCircle(x + tilt, y - 7, 3).fillCircle(x + tilt, y + 8, 3);
    const side = this.last === 'left' ? -1 : 1;
    g.lineStyle(2, 0x8a5a2a).lineBetween(x + tilt - 10 * side, y - 12, x + tilt + 10 * side, y - 2);
    // barra de equilibrio en los rápidos
    if (this.inRapids()) {
      const bx = W - 16, by = 40, bh = 70;
      g.fillStyle(0x14101e).fillRect(bx - 4, by, 8, bh);
      g.fillStyle(0x5ad45a).fillRect(bx - 3, by + bh / 2 - 10, 6, 20);
      g.fillStyle(0xffcf3f).fillRect(bx - 5, by + bh / 2 + this.bal * (bh / 2) - 2, 10, 4);
    }
  }

  finish() {
    this.over = true;
    const T = this.T;
    const t = this.t;
    const ok = t <= T.objetivo;
    const score = Math.round(t * 10) / 10;
    const lines = [T.meta, fmt(T.tiempo, { t: t.toFixed(1) }), fmt(T.vuelcos, { n: this.vuelcos }), fmt(T.choques, { n: this.golpes })];
    showResult(this, lines, ok, { ok, t: score, vuelcos: this.vuelcos, golpes: this.golpes, score });
  }
}
