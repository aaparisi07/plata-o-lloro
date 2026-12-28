// Félix: despiértale. Se eligen 3 de 7 objetos; cada uno suma lo suyo (no se ve) y hay que llegar a 12.
import { input } from '../../systems/input.js';
import { sfx, beep } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, fitText, COLORS } from '../../systems/dialog.js';
import { fitPic } from '../../systems/minigfx.js';
import { sacaFelix, ruidoDe } from '../../systems/rajarse.js';
import { Reto, Marco, P, tinta } from './Reto.js';

export class RetoFelix extends Reto {
  constructor() { super('felix'); }

  pinta() {
    const g = H > 330 ? 5 : 3, bh = Math.min(76, Math.max(46, Math.floor((H - 175) / 2.8)));
    this.y0 = H - (bh + g) * 2 - 1; this.bh = bh; this.g_ = g;
    this.ah = this.y0 - 18;
    this.f = this.fondo('felix/fondo_2x', { x: 0, y: 0, w: W, h: this.ah }, [0.5, 0.6]);
    const { at, s } = this.f, [cx, cy] = at(166, 122);
    this.cama = [cx, cy];
    // solo la cabeza, en la almohada (el cuerpo va debajo de la manta)
    const im = this.felix = this.add.image(cx, cy + 12 * s, 'ret_felix').setOrigin(0.5, 0.29);
    im.setScale(1.25 * s).setCrop(0, 0, im.width, im.height * 0.29);
    this.zzz = fitPic(this, cx + 44 * s, cy - 36 * s, P('felix/burbuja_zzz'), 46 * s, 40 * s);
    this.tweens.add({ targets: this.zzz, y: this.zzz.y - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.graphics().fillStyle(0x22173f).fillRect(0, this.ah, W, H).fillStyle(0xffcf3f).fillRect(0, this.ah, W, 1);
    this.msg = addText(this, W / 2, this.ah + 6, '', COLORS.acc).setOrigin(0.5, 0);
  }

  empieza() {
    const J = this.J, { y0, bh, g_: g } = this;
    this.ids = sacaFelix(J);
    this.usados = [];
    this.suma = 0;
    this.sel = 0;
    this.paso = 'elige';
    const fila = (ids, y, k0) => {
      const bw = (W - 6 - g * (ids.length - 1)) / ids.length;
      return ids.map((id, i) => {
        const x = 3 + i * (bw + g), marco = new Marco(this, 'kit/boton_azul', x, y, bw, bh);
        const im = fitPic(this, x + bw / 2, y + bh / 2 - 6, P(`felix/${id}`), bw - 16, bh - 24);
        return { id, k: k0 + i, x, y, w: bw, h: bh, marco, im, t: fitText(tinta(this, x + bw / 2, y + bh - 12, J.objetos[id].nombre, 0, '#ffffff').setOrigin(0.5), bw - 20) };
      });
    };
    this.botones = [...fila(this.ids.slice(0, 4), y0, 0), ...fila(this.ids.slice(4), y0 + bh + g, 4)];
    this.marcaSel();
    this.quedan();
    this.pintaDespierto(0);
  }

  // lo despierto que está: hay que llenarla
  pintaDespierto(f) {
    const g = this.desp ||= this.add.graphics().setDepth(40), w = 120;
    g.clear().fillStyle(0x14101e, 0.9).fillRoundedRect(4, 4, w + 8, 27, 4).fillStyle(0x2b1f4a).fillRect(8, 19, w, 8).fillStyle(f >= 1 ? 0x5ad45a : 0xffcf3f).fillRect(8, 19, Math.round(w * Math.min(1, f)), 8);
    this.despT ||= fitText(addText(this, 8, 8, this.J.despierto, COLORS.ink).setDepth(41), w);
  }

  quedan() { this.msg.setText(fmt(this.J.elige, { n: this.J.usas - this.usados.length })); }

  marcaSel() {
    this.botones.forEach((b, i) => {
      const u = this.usados.includes(b.id);
      b.marco.pon(u ? 'kit/boton_pulsado' : i === this.sel ? 'kit/boton_naranja' : 'kit/boton_azul');
      b.im.setAlpha(u ? 0.35 : 1);
      b.t.setAlpha(u ? 0.5 : 1).setColor(i === this.sel && !u ? '#2a1a10' : '#ffffff');
    });
  }

  mueve(d) {
    const k = this.sel, arriba = k < 4;
    if (d === 'left') this.sel = (k + 6) % 7;
    if (d === 'right') this.sel = (k + 1) % 7;
    if (d === 'up' || d === 'down') this.sel = arriba ? 4 + Math.min(2, Math.floor(k * 0.75)) : Math.min(3, Math.round((k - 4) * 1.4));
    sfx.cursor();
    this.marcaSel();
  }

  usa(i) {
    const b = this.botones[i], J = this.J;
    if (this.usados.includes(b.id)) { sfx.nada(); return; }
    this.sel = i;
    const o = J.objetos[b.id];
    this.usados.push(b.id);
    this.suma += o.valor;
    this.marcaSel();
    this.quedan();
    this.paso = 'mira';
    this.espera = 1.9;
    const [cx, cy] = this.cama, s = this.f.s, ox = cx - 96 * s, oy = this.ah - 34 * s;
    const im = fitPic(this, b.x + b.w / 2, b.y + b.h / 2, P(`felix/${b.id}`), 62 * s, 54 * s).setDepth(100);
    this.tweens.add({ targets: im, x: ox, y: oy, duration: 260, onComplete: () => {
      this.destello(`felix/${ruidoDe(o.valor, J)}`, ox + 40 * s, oy - 26 * s, 64 * s, 54 * s, 1100);
      beep(220 + o.valor * 90, 0.12 + o.valor * 0.02, 'square', 0.03 + o.valor * 0.006);
      this.pintaDespierto(this.suma / J.llega);
      if (o.valor >= 6) { sfx.petardo(); this.cameras.main.shake(180, 0.006); }
      if (o.valor) this.tweens.add({ targets: this.felix, y: this.felix.y - 1 - o.valor, duration: 90, yoyo: true, repeat: o.valor >= 6 ? 3 : 1 });
      this.globo(o.txt, { x: cx + 6 * s, y: cy - 14 * s, izq: true, w: 176, ms: 1600 });
    } });
    this.time.delayedCall(1750, () => im.destroy());
    input.quieta(600);
  }

  juega(dt) {
    if (this.paso === 'mira') {
      this.espera -= dt;
      if (this.espera > 0) return;
      this.sinGlobo();
      if (this.usados.length < this.J.usas) { this.paso = 'elige'; input.quieta(150); return; }
      this.paso = 'fin';
      this.espera = 1.5;
      const ok = this.suma >= this.J.llega, [cx, cy] = this.cama, s = this.f.s;
      if (ok) { this.zzz.setVisible(false); this.tweens.add({ targets: this.felix, y: this.felix.y - 16, duration: 160, yoyo: true, repeat: 2, ease: 'Quad.easeOut' }); sfx.sube(); }
      this.globo(ok ? this.fr.gana[0] : this.J.vuelta, { x: cx + 6 * s, y: cy - 14 * s, izq: true, w: 176 });
      return;
    }
    if (this.paso === 'fin') { this.espera -= dt; if (this.espera <= 0) this.acaba(this.suma >= this.J.llega, [fmt(this.J.marcador, { n: this.suma, t: this.J.llega })]); return; }
    if (input.dir) this.mueve(input.dir);
    if (input.aTap) {
      const k = this.botones.findIndex((b) => input.tocado(b.x, b.y, b.w, b.h));
      input.consume();
      if (k >= 0) this.usa(k);
    } else if (input.a) { input.consume(); this.usa(this.sel); }
  }
}

