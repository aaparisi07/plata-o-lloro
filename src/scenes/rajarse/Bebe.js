// Joseja: el bebé. Pide cosas con un dibujo y hay que dárselas a tiempo; sin dibujo y con pucheros, el osito.
import { input } from '../../systems/input.js';
import { fmt } from '../../systems/battle.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, fitText } from '../../systems/dialog.js';
import { mk, fitPic } from '../../systems/minigfx.js';
import { nuevoBebe, pasoBebe, da } from '../../systems/rajarse.js';
import { Reto, Marco, P, tinta } from './Reto.js';

export class RetoJoseja extends Reto {
  constructor() { super('joseja'); }

  pinta() {
    const J = this.J, g = H > 330 ? 6 : 3, bh = Math.min(72, Math.max(44, Math.floor((H - 190) / 2.9)));
    const y0 = H - (bh + g) * 2 - 2;
    this.ty = y0 - 20;
    this.ah = this.ty - 4;
    this.fondo('bebe/fondo_2x', { x: 0, y: 0, w: W, h: this.ah }, [0.5, 1]);
    const bs = Math.min(104, this.ah * 0.46);
    this.bebe = fitPic(this, W / 2, this.ah - bs / 2 - 9, P('bebe/bebe_tranquilo'), bs, bs);
    this.figura('joseja', W - 40, this.ah + 5, Math.min(120, this.ah - 8));
    this.boca = [W - 66, Math.max(54, this.ah - 92)];
    this.add.graphics().fillStyle(0x22173f).fillRect(0, this.ah, W, H).fillStyle(0xffcf3f).fillRect(0, this.ah, W, 1);
    this.ponTiempo = this.barraTiempo(8, this.ty, W - 14 - J.lloros * 20);
    this.llantos = Array.from({ length: J.lloros }, (_, i) => fitPic(this, W - 12 - (J.lloros - 1 - i) * 19, this.ty + 8, P('kit/punto_vacio'), 16, 16));
    // lo que pide: una burbuja muy grande pegada al bebé, con el objeto dentro. Encima; si la pantalla es baja, a su izquierda
    const lado = this.ah - bs - 9 < 110;
    const alto = lado ? Math.min(118, this.ah - 8) : Math.min(156, this.ah - bs - 12), an = lado ? Math.min(alto * 1.15, W / 2 - bs / 2 - 14) : alto * 1.25;
    const bx = lado ? W / 2 - bs / 2 - 10 - an / 2 : W / 2, by = lado ? 4 : this.ah - bs - 9 - alto + 3, ab = lado ? alto : alto - 14;
    const g0 = this.add.graphics();
    [[2, 0x14101e], [0, 0xffffff]].forEach(([m, c]) => g0.fillStyle(c)
      .fillRoundedRect(-an / 2 - m, 2 - m, an + m * 2, ab + m * 2, 14).fillTriangle(...(lado ? [an / 2, ab - 34 - m, an / 2, ab - 14 + m, an / 2 + 11 + m * 1.5, ab - 24] : [-9 - m, ab, 9 + m, ab, 0, ab + 11 + m * 1.5])));
    this.cosa = fitPic(this, 0, 2 + ab / 2, P('bebe/biberon'), an - 14, ab - 10);
    this.cosaT = [an - 14, ab - 10];
    this.burT = [an, alto];
    this.bur = this.add.container(bx, by, [g0, this.cosa]).setVisible(false).setDepth(50);
    this.plazo = this.add.graphics().setDepth(60);
    const bw = (W - 8 - g * 2) / 3;
    this.botones = J.botones.map((k, i) => {
      const x = 4 + (i % 3) * (bw + g), y = y0 + Math.floor(i / 3) * (bh + g);
      const marco = new Marco(this, 'kit/boton_azul', x, y, bw, bh);
      fitPic(this, x + bw / 2, y + bh / 2 - 6, P(`bebe/${k}`), bw - 24, bh - 24);
      return { k, x, y, w: bw, h: bh, marco, t: fitText(tinta(this, x + bw / 2, y + bh - 13, J.nombres[k], 0, '#ffffff').setOrigin(0.5, 0.5), bw - 16) };
    });
    this.sel = 0;
    this.marcaSel();
  }

  marcaSel() { this.botones.forEach((b, i) => { b.marco.pon(i === this.sel ? 'kit/boton_naranja' : 'kit/boton_azul'); b.t.setColor(i === this.sel ? '#2a1a10' : '#ffffff'); }); }

  cara(c, ms = 0) { this.bebe.setTexture(mk(P(`bebe/bebe_${c}`)), '__BASE'); this.caraHasta = ms ? this.S.t + ms / 1000 : 0; }

  empieza() { this.S = nuevoBebe(this.J); this.caraHasta = 0; }

  dale(i) {
    const { S } = this, b = this.botones[i];
    const r = da(S, b.k);
    if (r === null) { sfx.nada(); return; }
    b.marco.pon(r ? 'kit/boton_verde' : 'kit/boton_rojo');
    this.time.delayedCall(260, () => this.fase === 'juego' && this.marcaSel());
    if (r) { const v = fitPic(this, b.x + b.w / 2, b.y + b.h / 2, P(`bebe/${b.k}`), 40, 40).setDepth(200); this.tweens.add({ targets: v, x: W / 2, y: this.bebe.y, alpha: 0.2, duration: 260, onComplete: () => v.destroy() }); }
  }

  juega(dt, time) {
    const { S, J } = this;
    pasoBebe(S, dt);
    const n = this.botones.length, d = input.dir;
    if (d) { this.sel = (this.sel + { left: n - 1, right: 1, up: n - 3, down: 3 }[d]) % n; sfx.cursor(); this.marcaSel(); }
    if (input.aTap) {
      const k = this.botones.findIndex((b) => input.tocado(b.x, b.y, b.w, b.h));
      input.consume();
      if (k >= 0) { this.sel = k; this.marcaSel(); this.dale(k); }
    } else if (input.a) { input.consume(); this.dale(this.sel); }
    S.ev.splice(0).forEach((e) => {
      if (e === 'pide') {
        this.cara('puchero');
        this.bur.setVisible(!S.trampa);
        if (!S.trampa) {
          this.cosa.setTexture(mk(P(`bebe/${S.pide}`)), '__BASE');
          this.cosa.setScale(Math.min(this.cosaT[0] / this.cosa.width, this.cosaT[1] / this.cosa.height));
          this.tweens.killTweensOf(this.bur);
          this.tweens.add({ targets: this.bur.setScale(0.6), scale: 1, duration: 160, ease: 'Back.easeOut' });
        }
        sfx.page();
      } else if (e === 'feliz') { this.cara('feliz', 700); sfx.confirm(); } else {
        this.cara('llora', 900);
        this.llantos[S.lloros - 1]?.setTexture(mk(P('kit/fallo')), '__BASE').setDisplaySize(16, 16);
        this.tweens.add({ targets: this.bebe, x: W / 2 + 3, duration: 50, yoyo: true, repeat: 6 });
        this.cameras.main.shake(120, 0.005);
        sfx.bump();
      }
    });
    if (!S.pide) { this.bur.setVisible(false); if (S.t > this.caraHasta) this.cara('tranquilo'); }
    this.plazo.clear();
    if (S.pide) {
      const f = S.limite / S.plazo, x = W / 2 - 30, y = this.ah - 7;
      this.plazo.fillStyle(0x14101e).fillRect(x - 1, y - 1, 62, 6).fillStyle(f < 0.35 ? 0xe04a3a : 0x63b03a).fillRect(x, y, 60 * f, 4);
      this.bebe.setAngle(Math.sin(time / 90) * (f < 0.35 ? 4 : 1.5));
    } else this.bebe.setAngle(0);
    this.ponTiempo(1 - S.t / J.segundos);
    if (S.fin !== null) this.acaba(S.fin, [fmt(J.marcador, { n: S.lloros, t: J.lloros })]);
  }
}

