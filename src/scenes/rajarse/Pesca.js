// Gregor: la pesca. Se tocan los peces; con la cruceta se mueve el anzuelo y se pesca con A.
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, drawBox, fitText, COLORS } from '../../systems/dialog.js';
import { mk, pic } from '../../systems/minigfx.js';
import { standFrame } from '../BootScene.js';
import { nuevaPesca, pasoPesca, pesca, ganaPesca } from '../../systems/rajarse.js';
import { Phaser, Reto, P } from './Reto.js';
import { unaDe } from '../../systems/vida.js';

export class RetoGregor extends Reto {
  constructor() { super('gregor'); }

  pinta() {
    // el dibujo es apaisado: el cielo y el fondo van a su tamaño y el agua de en medio se estira lo que haga falta
    const B = 8, k = mk(P('pesca/fondo_2x')), iw = 640 - B * 2, ih = 338 - B * 2;
    const s = Math.max(W / iw, Math.min(0.72, H / ih)), sobra = H - ih * s, cielo = Math.round(Math.min(44, sobra * 0.3));
    this.add.rectangle(0, 0, W, cielo + 2, 0x71bffa).setOrigin(0, 0);
    const trozo = (sy, sh, y, h) => {
      const f = `t${sy}`, tex = this.textures.get(k);
      if (!tex.has(f)) tex.add(f, 0, B, sy, iw, sh);
      this.add.image(0, y, k, f).setOrigin(0, 0).setDisplaySize(iw * s, h);
    };
    const y1 = cielo + (160 - B) * s, y2 = H - (330 - 236) * s;
    trozo(B, 160 - B, cielo, y1 - cielo + 0.5);
    trozo(160, 76, y1, y2 - y1 + 0.5);
    trozo(236, 94, y2, H - y2);
    this.agua = cielo + (150 - B) * s;
    const muelle = cielo + (112 - B) * s, e = 2;
    // los dos en el muelle, con su caña
    const gente = (id, x) => this.add.image(x, muelle + 5, `${id}_mapa`, standFrame('right')).setOrigin(0.5, 1).setScale(e);
    this.greg = gente('gregor', 26); gente(this.me, 82);
    pic(this, 56, muelle - 28, P('pesca/cana'), 0.75);
    this.punta = [82 + 44, muelle - 46];
    pic(this, 112, muelle - 28, P('pesca/cana'), 0.75).setCrop(0, 0, 47, 51);
    this.cubo = [W - 30, this.agua - 16];
    this.sedal = this.add.graphics().setDepth(120);
    this.capa = this.add.container(0, 0).setDepth(100);
    // marcador y tiempo
    const g = this.add.graphics().setDepth(200);
    drawBox(g, 4, 3, W - 8, 34);
    this.marca = addText(this, W / 2, 9, '', COLORS.acc).setOrigin(0.5, 0).setDepth(201);
    const antes = this.children.list.length;
    this.ponTiempo = this.barraTiempo(12, 19, W - 26);
    this.children.list.slice(antes).forEach((o) => o.setDepth(202));
    this.mundo = { x0: -30, x1: W + 30, y0: this.agua + 20, y1: H - 22 };
    this.anz = { x: W / 2, y: this.agua + 60 };
    // el pez que se lleva la A, marcado; y al principio, cómo se pesca
    this.mira = this.add.graphics().setDepth(130);
    this.como = addText(this, W / 2, H - 14, this.J.como, COLORS.ink).setOrigin(0.5).setDepth(210).setBackgroundColor('#14101e').setPadding(6, 4, 6, 3).setVisible(false);
    fitText(this.como, W - 10);
    this.marcador(0, 0);
    this.pintaSedal();
  }

  marcador(a, b) { this.marca.setText(fmt(this.J.marcador, { a, b })); }

  empieza() {
    this.S = nuevaPesca(this.J, this.mundo);
    this.brillo = null;
    this.dib = new Map();
    this.como.setVisible(true);
    this.children.bringToTop(this.capa);
    input.quieta(200);
  }

  pintaSedal() {
    const [x, y] = this.punta, ax = this.anz.x, ay = this.anz.y - 14; // por encima del pez, para no taparlo
    this.sedal.clear().lineStyle(1, 0xf4ead5, 0.9).lineBetween(x, y, ax, ay - 8)
      .fillStyle(0x14101e).fillCircle(ax, ay - 9, 8).fillStyle(0xffffff).fillCircle(ax, ay - 9, 6).fillStyle(0xd93b3b).fillRect(ax - 6, ay - 15, 12, 6);
    [[5, 0x14101e], [3, 0xffffff]].forEach(([g, c]) => this.sedal.lineStyle(g, c).beginPath().arc(ax - 4, ay + 4, 6, 0, Math.PI).strokePath().lineBetween(ax + 2, ay - 3, ax + 2, ay + 4));
  }

  // el pez que hay en (x, y), o el más cercano a menos de r
  pezEn(x, y, r) {
    let mejor = null, md = 1e9;
    this.S.peces.forEach((p) => {
      const im = this.dib.get(p);
      if (!im) return;
      const dx = Math.max(0, Math.abs(p.x - x) - im.displayWidth / 2), dy = Math.max(0, Math.abs(p.y - y) - im.displayHeight / 2), d = Math.hypot(dx, dy) + (p.puntos > 0 ? 0 : r / 2); // entre un pez y una bota, el pez
      if (d <= r && d < md) { md = d; mejor = p; }
    });
    return mejor;
  }

  // con la cruceta: el que está al alcance del anzuelo
  alcance() { return this.pezEn(this.anz.x, this.anz.y, this.J.anzuelo.radio); }

  // el que se lleva la A brilla: se ilumina, late y lleva un marco
  pintaMira(time) {
    const p = this.alcance(), im = p && this.dib.get(p), g = this.mira.clear();
    this.brillo ||= pic(this, 0, 0, P('pesca/sardina'), 0.85).setDepth(131).setBlendMode('ADD');
    this.brillo.setVisible(!!im);
    if (!im) return;
    this.brillo.setTexture(im.texture.key, im.frame.name).setPosition(im.x, im.y).setFlipX(im.flipX).setScale(im.scale * (1.06 + Math.sin(time / 90) * 0.05)).setAlpha(0.55 + Math.sin(time / 90) * 0.3);
    const w = im.displayWidth / 2 + 5, h = im.displayHeight / 2 + 5;
    g.lineStyle(3, p.puntos > 0 ? 0xffcf3f : 0xff6b6b).strokeRoundedRect(im.x - w, im.y - h, w * 2, h * 2, 5);
  }

  saca(pez) {
    if (!pez) { this.destello('pesca/onda', this.anz.x, this.anz.y, 30, 12, 160); sfx.nada(); return; }
    if (pez.puntos > 0) this.como.setVisible(false);
    const pts = pesca(this.S, pez), im = this.dib.get(pez);
    this.dib.delete(pez);
    this.destello('pesca/salpicadura', pez.x, pez.y, 40, 34, 220);
    this.sube(pez.x, pez.y - 12, pts > 0 ? `+${pts}` : `${pts}`, pts > 0 ? '#ffffff' : '#ff6b6b');
    if (pts > 1) sfx.sube(); else if (pts > 0) sfx.confirm(); else sfx.bump();
    this.tweens.add({ targets: im, x: this.punta[0], y: this.punta[1], scale: im.scale * 0.4, duration: 260, onComplete: () => im.destroy() });
    this.marcador(this.S.yo, this.S.el);
  }

  juega(dt, time) {
    const { S, J } = this, M = this.mundo;
    pasoPesca(S, dt);
    S.ev.splice(0).forEach((e) => {
      if (e.t === 'sale') {
        const im = pic(this, e.pez.x, e.pez.y, P(`pesca/${e.pez.tipo}`), 0.85);
        im.setFlipX(e.pez.dir > 0);
        this.capa.add(im);
        this.dib.set(e.pez, im);
      } else if (e.t === 'pausa') {
        this.globo(unaDe('pesca:pausa', J.rival.frases), { x: 40, y: Math.max(92, this.agua - 84), izq: true, w: 190, ms: J.rival.pausa * 1000 - 300 });
      } else if (e.t === 'va') { this.dib.get(e.pez)?.destroy(); this.dib.delete(e.pez); } else {
        this.sube(26, this.agua - 74, '+1', COLORS.acc);
        this.tweens.add({ targets: this.greg, y: this.greg.y - 5, duration: 90, yoyo: true });
        this.marcador(S.yo, S.el);
      }
    });
    this.dib.forEach((im, p) => im.setPosition(p.x, p.y + Math.sin(time / 260 + p.k) * 2));
    this.ponTiempo(1 - S.t / J.segundos);
    if (S.fin) { this.tanteo = { a: S.yo, b: S.el }; this.acaba(ganaPesca(S), [fmt(J.marcador, { a: S.yo, b: S.el }), ...(S.yo === S.el ? [`«${J.empate}»`] : [])]); return; }
    const h = input.held, v = J.anzuelo.v * dt;
    this.anz.x = Phaser.Math.Clamp(this.anz.x + ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * v, 10, W - 10);
    this.anz.y = Phaser.Math.Clamp(this.anz.y + ((h.down ? 1 : 0) - (h.up ? 1 : 0)) * v, M.y0 - 10, M.y1 + 6);
    // sin tocar la cruceta, el anzuelo se va detrás del pez que brilla
    if (!h.left && !h.right && !h.up && !h.down) {
      const p = this.alcance(), k = J.anzuelo.sigue * dt;
      if (p) { this.anz.x += Phaser.Math.Clamp(p.x - this.anz.x, -k, k); this.anz.y += Phaser.Math.Clamp(p.y - this.anz.y, -k, k); }
    }
    if (input.aTap && input.tap) {
      const { x, y } = input.tap;
      input.consume();
      if (y > this.agua - 6) { this.anz.x = x; this.anz.y = Math.max(M.y0 - 10, y); this.saca(this.pezEn(x, y, J.margen)); }
    } else if (input.a) { input.consume(); this.saca(this.alcance()); }
    if (S.t > J.comoS) this.como.setVisible(false);
    this.pintaSedal();
    this.pintaMira(time);
  }
}

