import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { showResult, resultWait } from './hres.js';

// El museo (sencillo): Juan te lo explica todo. Cuando te mire, asiente (A) a tiempo. El sueño sube solo;
// cada asentimiento lo baja y cada mirada sin asentir lo sube. Si llega arriba, te duermes de pie.
// init({ T, onEnd }) → onEnd({ ok })

export default class MuseoScene extends Phaser.Scene {
  constructor() { super('Museo'); }

  init({ T, onEnd }) { Object.assign(this, { T, onEnd, waitA: false }); }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    const T = this.T;
    this.cameras.main.setBackgroundColor('#d8d2c4');
    this.g = this.add.graphics();
    this.add.rectangle(0, 0, W, 28, 0x14101e, 0.9).setOrigin(0).setDepth(20);
    addText(this, 4, 3, T.titulo, COLORS.acc).setDepth(21);
    this.hud = addText(this, 4, 15, '', COLORS.ink).setDepth(21);
    this.juan = addText(this, W / 2, 36, '', COLORS.ink).setOrigin(0.5, 0).setDepth(22).setWordWrapWidth(W - 24, true).setAlign('center').setBackgroundColor('#14101ecc').setPadding(4, 3, 4, 3);
    this.prompt = addText(this, W / 2, H * 0.55, T.asiente, COLORS.acc).setOrigin(0.5).setDepth(22).setBackgroundColor('#14101e').setPadding(4, 3, 4, 3).setVisible(false);
    this.fb = addText(this, W / 2, H * 0.55 + 18, '', COLORS.soft).setOrigin(0.5, 0).setDepth(22);
    addText(this, W / 2, H - 12, T.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(21).setBackgroundColor('#14101e');
    Object.assign(this, { t: 0, sleep: 20, line: -1, lineT: 0, look: 0, nextLook: 2.5, nod: 0, fbT: 0 });
  }

  update(time, delta) {
    if (resultWait(this)) return;
    if (this.over) return;
    const dt = Math.min(delta, 50) / 1000;
    const T = this.T;
    this.t += dt;
    this.sleep += dt * 3.2;
    this.lineT -= dt;
    if (this.lineT <= 0) { this.line = (this.line + 1) % T.juan.length; this.juan.setText(`JUAN: ${T.juan[this.line]}`); this.lineT = 6.2; }
    this.nod = Math.max(0, this.nod - dt);
    if ((this.fbT -= dt) <= 0) this.fb.setText('');

    if (this.look > 0) {
      this.look -= dt;
      if (input.a) { input.consume(); this.look = 0; this.sleep = Math.max(0, this.sleep - 22); this.nod = 0.4; this.fb.setText(T.bien); this.fbT = 1; sfx.confirm(); }
      else if (this.look <= 0) { this.sleep += 16; this.fb.setText(T.tarde); this.fbT = 1; sfx.bump(); }
    } else {
      if (input.a) { input.consume(); this.sleep += 4; this.nod = 0.3; }
      this.nextLook -= dt;
      if (this.nextLook <= 0) { this.look = Math.max(0.75, 1.3 - this.t / 80); this.nextLook = 1.8 + Math.random() * 2.2; sfx.cursor(); }
    }
    this.prompt.setVisible(this.look > 0);
    const left = Math.max(0, Math.ceil(T.seg - this.t));
    this.hud.setText(`${left}s`);
    if (this.sleep >= 100) return this.finish(false);
    if (this.t >= T.seg) return this.finish(true);
    this.draw();
  }

  draw() {
    const g = this.g.clear();
    const fy = Math.round(H * 0.8);
    g.fillStyle(0xb8a890).fillRect(0, fy, W, H - fy);
    // vitrina con un coche azul
    g.fillStyle(0x9ab8c8, 0.6).fillRect(40, fy - 70, 120, 60);
    g.fillStyle(0x2a4ab0).fillRect(58, fy - 34, 84, 12).fillRect(84, fy - 44, 30, 10);
    g.fillStyle(0x14101e).fillCircle(70, fy - 20, 6).fillCircle(130, fy - 20, 6);
    // Juan (rojo) y tú (con cabeceo)
    const jx = 210, mx = 260;
    const look = this.look > 0;
    g.fillStyle(0xd93b3b).fillRect(jx - 7, fy - 36, 14, 26);
    g.fillStyle(0xe0b088).fillRect(jx - 6, fy - 50, 12, 12);
    g.fillStyle(0x14101e).fillRect(look ? jx + 2 : jx - 4, fy - 46, 2, 2);
    const drop = Math.min(8, this.sleep / 12) + (this.nod > 0 ? 4 : 0);
    g.fillStyle(0x5a6ad0).fillRect(mx - 7, fy - 36, 14, 26);
    g.fillStyle(0xe0b088).fillRect(mx - 6, fy - 50 + drop * 0.5, 12, 12);
    // barra de sueño
    g.fillStyle(0x14101e).fillRect(W - 90, 18, 84, 6);
    g.fillStyle(this.sleep > 75 ? 0xd04040 : 0x8a7ad0).fillRect(W - 89, 19, 82 * Math.min(1, this.sleep / 100), 4);
    if (this.sleep > 70) g.fillStyle(0x000000, (this.sleep - 70) / 120).fillRect(0, 28, W, H - 40);
  }

  finish(ok) {
    this.over = true;
    this.prompt.setVisible(false);
    showResult(this, [ok ? this.T.ok : this.T.mal], ok, { ok });
  }
}
