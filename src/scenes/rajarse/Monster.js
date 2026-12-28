// Alvarito: a ver quién se acaba antes el Monster. Se elige la lata y se machaca A con la barra de atragantarse.
import { input } from '../../systems/input.js';

import { sfx, beep } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { charName } from '../../data/index.js';
import { W, H, addText, drawBox, fitText, COLORS } from '../../systems/dialog.js';
import { mk, pic, fitPic } from '../../systems/minigfx.js';
import { nuevoMonster, pasoMonster, trago } from '../../systems/rajarse.js';
import { Phaser, Reto, P } from './Reto.js';

export class RetoAlvarito extends Reto {
  constructor() { super('alvarito'); }

  pinta() {
    this.ah = Math.round(H * (H > 330 ? 0.52 : 0.48));
    this.fondo('monster/fondo_barra_2x', { x: 0, y: 0, w: W, h: this.ah }, [0.5, 0.6]);
    this.add.graphics().fillStyle(0x22173f).fillRect(0, this.ah, W, H).fillStyle(0xffcf3f).fillRect(0, this.ah, W, 1);
    const fh = Math.min(this.ah - 14, 140);
    this.fh = fh;
    this.yo = this.figura(this.me, 84, this.ah + 5, fh);
    this.el = this.figura('alvarito', W - 84, this.ah + 5, fh);
    this.latas = {};
  }

  empieza() {
    // la estantería: 12 latas, 6 por fila
    this.paso = 'elige';
    this.sel = 0;
    const J = this.J, c = this.menu = this.add.container(0, 0).setDepth(600);
    const lh = Math.min(76, Math.floor((H - 74) / 2)), y0 = Math.round((H - lh * 2 - 50) / 2);
    const g = this.add.graphics().fillStyle(0x14101e, 0.6).fillRect(0, 0, W, H);
    drawBox(g, 8, y0, W - 16, lh * 2 + 54);
    c.add([g, addText(this, W / 2, y0 + 12, J.elige, COLORS.acc).setOrigin(0.5, 0), fitText(addText(this, W / 2, y0 + lh * 2 + 36, J.eligeAyuda, COLORS.soft).setOrigin(0.5, 0), W - 40)]);
    this.marcoSel = this.add.graphics();
    c.add(this.marcoSel);
    this.huecos = J.latas.map((l, i) => {
      const w = 48, x = 16 + (i % 6) * w, y = y0 + 28 + Math.floor(i / 6) * lh;
      const im = fitPic(this, x + w / 2, y + lh / 2, P(`monster/${l}`), w - 12, lh - 10);
      c.add(im);
      return { x, y, w, h: lh, im };
    });
    this.marcaSel();
    input.quieta();
  }

  marcaSel() {
    const r = this.huecos[this.sel];
    this.marcoSel.clear().fillStyle(0xffcf3f).fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2).fillStyle(0x3d2c66).fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
  }

  elige() {
    const d = input.dir, n = this.huecos.length;
    if (d) { this.sel = (this.sel + { left: n - 1, right: 1, up: n - 6, down: 6 }[d]) % n; sfx.cursor(); this.marcaSel(); }
    if (!input.a) return;
    if (input.aTap) {
      const k = this.huecos.findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
      if (k < 0) { input.consume(); return; }
      this.sel = k;
    }
    input.consume();
    sfx.confirm();
    this.menu.destroy();
    this.monta(this.J.latas[this.sel]);
  }

  // el panel de abajo: la barra de atragantarse, la mano con la lata y lo que le queda a cada una
  monta(lata) {
    const J = this.J, { ah, fh } = this, hp = H - ah;
    this.lata = lata;
    const lh = fh * 0.3;
    this.mano = [fitPic(this, 84 + fh * 0.2, ah - fh * 0.46, P(`monster/${lata}`), 40, lh), fitPic(this, W - 84 - fh * 0.2, ah - fh * 0.46, P(`monster/${J.rival}`), 40, lh)];
    this.mano.forEach((m, i) => m.setAngle(i ? 24 : -24));
    // barras de lo que queda
    const bw = W - 74, by = ah + 10;
    const fila = (y, nombre, l) => {
      fitText(addText(this, 8, y + 3, nombre), 58);
      this.add.image(68, y, mk(P('kit/barra_vacia'))).setOrigin(0, 0).setDisplaySize(bw, 15);
      const im = this.add.image(68, y, mk(P('kit/barra_llena'))).setOrigin(0, 0).setDisplaySize(bw, 15);
      if (l) im.setTint(0x9be86a);
      return (f) => im.setCrop(0, 0, im.width * Phaser.Math.Clamp(f, 0, 1), im.height);
    };
    this.queda = [fila(by, J.tu), fila(by + 19, charName('alvarito'), 1)];
    this.queda.forEach((f) => f(1));
    // el medidor
    const my = by + 40, mh = H - my - 6, ms = Math.min(1.7, mh / 78);
    pic(this, 30, my + mh / 2, P('monster/medidor'), ms);
    this.med = { g: this.add.graphics(), x: 30 - 14 * ms + 3.5 * ms, y: my + mh / 2 - 39 * ms + 3.5 * ms, w: 13 * ms, h: 71 * ms };
    // la mano grande con tu lata
    const cx = 128, cy = my + mh / 2;
    this.bebe = fitPic(this, cx, cy, P('monster/mano_lata'), 110, mh);
    this.grande = fitPic(this, W - 34, cy, P(`monster/${lata}`), 50, mh * 0.8);
    this.aviso = addText(this, 218, cy - 6, '', COLORS.acc, hp > 140 ? 16 : 8).setOrigin(0.5).setAlign('center').setWordWrapWidth(76, true).setDepth(50);
    this.sud = fitPic(this, 84 - fh * 0.24, ah - fh * 0.9, P('monster/sudor'), 14, 22).setVisible(false);
    this.mar = [this.yo, this.el].map((f) => fitPic(this, f.x, Math.max(16, f.y - fh - 4), P('monster/mareo'), 26, 28).setVisible(false).setDepth(60));
    // la regla de la barra, antes de empezar
    this.regla = addText(this, W / 2, ah - 14, fmt(J.barra, { s: J.monster.eructo }), COLORS.ink).setOrigin(0.5).setDepth(70).setBackgroundColor('#b02a2a').setPadding(7, 5, 7, 4);
    fitText(this.regla, W - 10);
    this.S = nuevoMonster(J.monster);
    this.paso = 'cuenta';
    this.t = -J.barraS;
    this.n = -1;
  }

  cuenta(dt) {
    this.t += dt;
    if (this.t < 0) return;
    const n = Math.floor(this.t / 0.65), C = this.J.cuenta;
    if (n !== this.n && n < C.length) { this.n = n; this.aviso.setText(C[n]); beep(n === C.length - 1 ? 990 : 660, 0.08); }
    if (this.t < 0.65 * (C.length - 1) + 0.15) return;
    this.paso = 'bebe';
    this.time.delayedCall(2500, () => this.regla.destroy());
    this.time.delayedCall(600, () => this.aviso.setText(this.J.machaca).setFontSize(8));
  }

  eructa(yo) {
    const f = yo ? this.yo : this.el, dx = yo ? 34 : -34;
    this.destello('monster/eructo', f.x + dx, Math.max(36, f.y - this.fh * 0.72), 66, 60, 1300).setFlipX(!yo);
    const m = this.mar[yo ? 0 : 1].setVisible(true);
    this.tweens.add({ targets: m, angle: 360, duration: 900, repeat: 1, onComplete: () => m.setVisible(false).setAngle(0) });
    this.tweens.add({ targets: f, x: f.x + 3, duration: 50, yoyo: true, repeat: 6 });
    beep(95, 0.35, 'sawtooth', 0.09);
    this.time.delayedCall(180, () => beep(70, 0.3, 'sawtooth', 0.09));
    if (yo) this.cameras.main.shake(160, 0.006);
    if (yo && !this.dicho) { this.dicho = true; this.globo(this.J.perdon, { x: f.x + 12, y: Math.max(54, f.y - this.fh * 0.8), izq: true, w: 150, ms: 1300 }); }
  }

  juega(dt, time) {
    if (this.paso === 'elige') { this.elige(); return; }
    if (this.paso === 'cuenta') { this.cuenta(dt); return; }
    const { S, J } = this, M = J.monster;
    if (input.a) {
      input.consume();
      if (trago(S)) {
        beep(420 + S.barra * 260, 0.03, 'triangle', 0.05);
        this.bebe.setAngle(-9);
        this.mano[0].setAngle(-40);
        const g = fitPic(this, 84 + (S.tragos % 3) * 7, this.ah - this.fh * 0.78, P('monster/glu'), 16, 18).setDepth(40);
        this.tweens.add({ targets: g, y: g.y - 22, alpha: 0, duration: 420, onComplete: () => g.destroy() });
      }
    }
    pasoMonster(S, dt);
    S.ev.splice(0).forEach((e) => this.eructa(e === 'eructo'));
    this.bebe.angle *= Math.max(0, 1 - dt * 12);
    this.mano[0].angle += (-24 - this.mano[0].angle) * Math.min(1, dt * 12);
    if (S.el.parado <= 0) this.mano[1].setAngle(24 + Math.max(0, Math.sin(time / 32)) * 14);
    this.queda[0](1 - S.tragos / M.pulsaciones);
    this.queda[1](1 - S.el.tragos / M.alvarito.pulsaciones);
    this.sud.setVisible(S.barra > M.amarillo);
    const { g, x, y, w, h } = this.med, f = S.parado > 0 ? 0 : Math.min(1, S.barra);
    g.clear().fillStyle(f > 0.72 ? 0xe04a3a : f > 0.42 ? 0xffb300 : 0x63b03a).fillRect(x, y + h * (1 - f), w, h * f);
    this.bebe.setAlpha(S.parado > 0 ? 0.5 : 1);
    if (S.gana === null) return;
    // la lata vacía, aplastada
    this.paso = 'fin';
    const i = S.gana ? 0 : 1;
    this.mano[i].setVisible(false);
    fitPic(this, this.mano[i].x, this.mano[i].y, P('monster/lata_aplastada'), 44, 30);
    sfx.petardo();
    const pc = (a) => Math.min(100, Math.round(a * 100));
    this.acaba(S.gana, [fmt(J.marcador, { a: pc(S.tragos / M.pulsaciones), b: pc(S.el.tragos / M.alvarito.pulsaciones) })]);
  }
}

