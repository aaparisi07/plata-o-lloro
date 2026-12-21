import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx, beep } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { marca } from './MinisScene.js';

// Media maratón de Valencia (docs/fase5.md, sección 5.4): ritmo con ◀ ▶ alternados, vista lateral.
// Ciudad de las Artes → el Turia → meta en la pasarela azul. Ra corre a tu lado (Alex si eres Ra).
// Energía que baja y avituallamientos (A al pasar). En el km 15 a Ra le da la pájara: 20 s con A
// mantenido sin perder el ritmo para tirar de él. init({ me, onEnd }) → onEnd({ kind: 'min', value, lines })

const KM = 21.1;
const BEAT = 0.42; // segundos entre pasos
const WIN = 0.13; // margen para ir al ritmo
const AGUA = [4, 8, 12, 18.5]; // avituallamientos (km)
const PAJARA = 15;
const PULL_SECONDS = 20;

export default class MaratonScene extends Phaser.Scene {
  constructor() { super('Maraton'); }

  init({ me, onEnd }) {
    this.me = me;
    this.mate = me === 'ra' ? 'alex' : 'ra';
    this.onEnd = onEnd;
  }

  create() {
    const T = data.modos.maraton;
    this.T = T;
    this.kmPerSec = KM / T.segundosReales; // a ritmo perfecto
    this.ground = Math.round(H * 0.62);
    this.bg = this.add.graphics();
    this.fg = this.add.graphics().setDepth(5);
    this.runner = this.add.sprite(W * 0.42, this.ground, `${this.me}_mapa`, 7).setOrigin(0.5, 1).setScale(2).setDepth(10);
    this.mateS = this.add.sprite(W * 0.42 - 34, this.ground - 6, `${this.mate}_mapa`, 7).setOrigin(0.5, 1).setScale(2).setDepth(9);
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.tramo = addText(this, W / 2, 16, '', COLORS.soft).setOrigin(0.5, 0).setDepth(50);
    this.bar = this.add.graphics().setDepth(50);
    addText(this, 6, 28, T.energia, COLORS.soft).setDepth(50);
    this.pad = this.add.graphics().setDepth(50);
    this.fb = addText(this, W / 2, this.ground + 18, '', COLORS.acc).setOrigin(0.5, 0).setDepth(51);
    this.msg = addText(this, W / 2, 44, '', COLORS.ink).setOrigin(0.5, 0).setDepth(51).setWordWrapWidth(W - 20, true).setAlign('center');
    this.help = addText(this, W / 2, H - 12, T.ayuda, COLORS.soft).setOrigin(0.5, 0).setDepth(50);
    if (this.help.width > W - 8) this.help.setScale((W - 8) / this.help.width);
    Object.assign(this, {
      t: 0, km: 0, v: 1, energy: 100, beatN: 0, expect: 'left', hitBeat: -1, lastKey: null,
      agua: AGUA.map(() => false), pull: null, pulled: false, dropped: false, phase: 'intro', mateOff: 0,
    });
    this.card([T.intro], () => { this.phase = 'run'; });
  }

  card(lines, cb) {
    const box = addBox(this, 16, H / 2 - 50, W - 32, 100).setDepth(60);
    const t = addText(this, W / 2, H / 2 - 40, lines.join('\n\n'), COLORS.ink).setOrigin(0.5, 0).setDepth(61).setWordWrapWidth(W - 52, true).setAlign('center');
    const a = addText(this, W / 2, H / 2 + 36, 'A', COLORS.acc).setOrigin(0.5, 0).setDepth(61);
    this.cardOn = { items: [box, t, a], cb };
  }

  feedback(text, color) {
    this.fb.setText(text).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.fb);
    this.tweens.add({ targets: this.fb, alpha: 0, delay: 250, duration: 300 });
  }

  // un paso: ◀ o ▶
  step(key) {
    const k = Math.round(this.t / BEAT);
    const near = Math.abs(this.t - k * BEAT) <= WIN;
    const want = k % 2 ? 'right' : 'left';
    if (near && key === want && this.hitBeat !== k) {
      this.hitBeat = k;
      this.v += (1 - this.v) * 0.3;
      this.feedback(this.T.bien, '#5ad45a');
      beep(key === 'left' ? 520 : 620, 0.03, 'square', 0.03);
    } else if (key !== this.lastKey && !near) {
      // alternando fuera del ritmo: vas más rápido pero gastas más
      this.v = Math.min(1.25, this.v + 0.035);
      this.energy -= 1.4;
      this.feedback(this.T.rapido, COLORS.acc);
    } else {
      this.v *= 0.9;
      this.feedback(this.T.fuera, '#ff6b6b');
      sfx.bump();
    }
    this.lastKey = key;
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (this.cardOn) {
      if (input.a) { input.consume(); sfx.confirm(); this.cardOn.items.forEach((o) => o.destroy()); const cb = this.cardOn.cb; this.cardOn = null; cb(); }
      this.draw(time);
      return;
    }
    if (this.phase !== 'run') { this.draw(time); return; }
    this.t += dt;
    // los pulsos que pasan sin pisar
    const k = Math.floor((this.t - WIN) / BEAT);
    if (k > this.beatN) { for (let b = this.beatN + 1; b <= k; b++) if (this.hitBeat !== b) this.v *= 0.94; this.beatN = k; }
    if (input.dir === 'left' || input.dir === 'right') this.step(input.dir);
    // energía
    this.energy -= 0.32 * this.v * dt;
    if (this.energy <= 0) { this.energy = 0; this.v = Math.min(this.v, 0.55); }
    this.v = Phaser.Math.Clamp(this.v, 0.3, 1.25);
    this.km += this.kmPerSec * this.v * dt;
    // avituallamientos: A al pasar
    AGUA.forEach((at, i) => {
      if (this.agua[i]) return;
      const d = this.km - at;
      if (Math.abs(d) < 0.25) {
        this.msg.setText(this.T.agua);
        if (input.a) { this.agua[i] = true; this.energy = Math.min(100, this.energy + 35); sfx.confirm(); this.feedback(this.T.aguaOk, '#5ad45a'); this.msg.setText(''); }
      } else if (d >= 0.25 && d < 0.3) this.msg.setText('');
    });
    // la pájara del km 15: tirar de él con A mantenido 20 s
    const M = data.minijuegos.maraton;
    if (!this.pull && this.km >= PAJARA) {
      this.pull = { left: PULL_SECONDS, off: 0 };
      this.msg.setText(`${charName(this.mate)}: ${M.pajara}\n${this.T.pajaraAyuda}`);
      sfx.bump();
    }
    if (this.pull && !this.pulled && !this.dropped) {
      this.pull.left -= dt;
      if (input.holdA) this.pull.off = Math.max(0, this.pull.off - dt);
      else this.pull.off += dt;
      if (this.pull.off > 0.8) { this.dropped = true; this.msg.setText(M.soltado); sfx.bump(); }
      else if (this.pull.left <= 0) { this.pulled = true; this.msg.setText(`${charName(this.me)}: ${M.tirar}`); }
    }
    if (this.dropped) this.mateOff = Math.min(160, this.mateOff + 40 * dt);
    if (this.km >= KM) this.finish();
    this.draw(time);
  }

  finish() {
    this.phase = 'end';
    const T = this.T, M = data.minijuegos.maraton;
    const pen = this.dropped ? 180 : 0;
    const secs = Math.round(this.t * T.factorMarca + pen);
    sfx.fanfare();
    const lines = [fmt(T.marca, { t: marca(secs) })];
    if (this.dropped) lines.push(fmt(T.penal, { m: pen / 60 }));
    else lines.push(`${charName(this.me)}: ${M.final}`);
    this.card([T.meta, ...lines], () => {
      const cb = this.onEnd;
      this.scene.stop();
      cb({ kind: 'min', value: secs, win: !this.dropped, lines });
    });
  }

  // ---------- pintar ----------

  draw(time) {
    const g = this.bg.clear();
    const T = this.T;
    const tramo = this.km < 7 ? 0 : this.km < 18 ? 1 : 2;
    this.tramo.setText(T.tramos[tramo]);
    const off = this.km * 2600; // los metros a píxeles para el fondo
    // cielo
    g.fillStyle(0x7fc4ec).fillRect(0, 0, W, this.ground);
    g.fillStyle(0xa8daf4).fillRect(0, this.ground * 0.55, W, this.ground * 0.45);
    if (tramo === 0) {
      // Ciudad de las Artes: formas blancas y curvas
      for (let i = -1; i < 4; i++) {
        const x = ((i * 140 - off * 0.25) % 560 + 560) % 560 - 120;
        g.fillStyle(0xf4f4f8).fillEllipse(x + 50, this.ground - 30, 120, 50);
        g.fillStyle(0xdfe8ee).fillEllipse(x + 60, this.ground - 44, 80, 26);
        g.fillStyle(0x6ab0d8).fillRect(x, this.ground - 12, 130, 8);
        g.fillStyle(0xf4f4f8).fillTriangle(x + 90, this.ground - 30, x + 140, this.ground - 30, x + 120, this.ground - 90);
      }
    } else if (tramo === 1) {
      // el Turia: árboles y palmeras
      for (let i = 0; i < 9; i++) {
        const x = ((i * 48 - off * 0.4) % 432 + 432) % 432 - 40;
        if (i % 3) { g.fillStyle(0x5a3b22).fillRect(x + 9, this.ground - 26, 4, 26); g.fillStyle(0x2f6b2c).fillCircle(x + 11, this.ground - 32, 14); g.fillStyle(0x3f8a3a).fillCircle(x + 7, this.ground - 36, 7); }
        else { g.fillStyle(0x8a6a3a).fillRect(x + 10, this.ground - 50, 3, 50); g.fillStyle(0x3a9b3a).fillTriangle(x - 4, this.ground - 44, x + 12, this.ground - 52, x + 6, this.ground - 40).fillTriangle(x + 26, this.ground - 44, x + 12, this.ground - 52, x + 18, this.ground - 40); }
      }
    } else {
      // la pasarela azul y el arco de meta
      g.fillStyle(0x3d6fd6).fillRect(0, this.ground - 34, W, 6);
      for (let x = (-off * 0.5) % 24; x < W; x += 24) g.fillStyle(0x2a4fa8).fillRect(x, this.ground - 28, 3, 28);
      const metaX = W * 0.42 + (KM - this.km) * 2600;
      if (metaX < W + 40) {
        g.fillStyle(0x14101e).fillRect(metaX - 30, this.ground - 70, 6, 70).fillRect(metaX + 24, this.ground - 70, 6, 70);
        g.fillStyle(0xd93b3b).fillRect(metaX - 30, this.ground - 76, 60, 12);
      }
    }
    // suelo y público
    g.fillStyle(0x6a6a72).fillRect(0, this.ground, W, H - this.ground);
    for (let x = (-off) % 32; x < W; x += 32) g.fillStyle(0xd8d2a8).fillRect(x, this.ground + 8, 14, 2);
    // avituallamiento cerca
    AGUA.forEach((at, i) => {
      const x = W * 0.42 + (at - this.km) * 2600;
      if (x < -30 || x > W + 30 || this.agua[i]) return;
      g.fillStyle(0x14101e).fillRect(x - 16, this.ground - 16, 32, 16);
      g.fillStyle(0xf4ead5).fillRect(x - 15, this.ground - 15, 30, 4);
      for (let k = 0; k < 4; k++) g.fillStyle(0x7fc4ec).fillRect(x - 12 + k * 7, this.ground - 22, 4, 7);
    });
    // corredores
    const rate = 4 + 10 * this.v;
    [this.runner, this.mateS].forEach((s) => {
      if (this.phase === 'run') { if (!s.anims.isPlaying) s.play(`${s.texture.key.replace('_mapa', '')}_andar_right`); s.anims.timeScale = rate / 8; }
    });
    this.mateS.x = W * 0.42 - 34 - this.mateOff;
    // HUD: km, marca y energía
    this.hud.setText(fmt(T.km, { n: Math.min(KM, this.km).toFixed(1) }));
    this.hudR.setText(marca(this.t * T.factorMarca));
    const b = this.bar.clear();
    b.fillStyle(0x14101e).fillRect(70, 29, 120, 8);
    b.fillStyle(this.energy > 30 ? 0x5ad45a : 0xff6b6b).fillRect(71, 30, Math.round(118 * this.energy / 100), 6);
    if (this.pull && !this.pulled && !this.dropped) {
      b.fillStyle(0x14101e).fillRect(200, 29, 112, 8);
      b.fillStyle(input.holdA ? COLORS_HEX.acc : 0x8a8a9a).fillRect(201, 30, Math.round(110 * (1 - this.pull.left / PULL_SECONDS)), 6);
    }
    this.drawPad();
  }

  // las dos flechas: la que toca se enciende y un aro se cierra hasta el pulso
  drawPad() {
    const p = this.pad.clear();
    const y = this.ground + 40, cx = W / 2;
    const k = Math.round(this.t / BEAT);
    const want = k % 2 ? 'right' : 'left';
    const phase = (this.t / BEAT) - Math.floor(this.t / BEAT);
    const next = Math.floor(this.t / BEAT) + 1;
    const nextWant = next % 2 ? 'right' : 'left';
    [['left', cx - 44], ['right', cx + 44]].forEach(([d, x]) => {
      const on = this.phase === 'run' && d === want && Math.abs(this.t - k * BEAT) <= WIN;
      p.fillStyle(0x14101e).fillRect(x - 20, y - 16, 40, 32);
      p.fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(x - 18, y - 14, 36, 28);
      p.fillStyle(on ? 0x14101e : 0xf4ead5);
      if (d === 'left') p.fillTriangle(x - 10, y, x + 8, y - 10, x + 8, y + 10); else p.fillTriangle(x + 10, y, x - 8, y - 10, x - 8, y + 10);
      if (this.phase === 'run' && d === nextWant) p.lineStyle(2, 0xffcf3f, 0.9).strokeCircle(x, y, 18 + 22 * (1 - phase));
    });
  }
}

const COLORS_HEX = { acc: 0xffcf3f };
