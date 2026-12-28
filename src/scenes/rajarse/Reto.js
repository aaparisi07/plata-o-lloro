import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { pantallaFinal } from '../../systems/pantallaFinal.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { save } from '../../systems/save.js';
import { fmt } from '../../systems/battle.js';
import { Pausa } from '../../systems/pausa.js';
import { W, H, addText, drawBox, fitText, COLORS } from '../../systems/dialog.js';
import { loadMini, hiRes, mk, fitPic } from '../../systems/minigfx.js';
import { unaDe } from '../../systems/vida.js';

export const P = (p) => `rajarse/${p}`;
export const D = () => data.rajarse;
export const OSCURO = '#2a1a10';

// texto sobre papel: oscuro y sin sombra
export const tinta = (sc, x, y, str, w = 0, color = OSCURO) => {
  const t = addText(sc, x, y, str, color).setShadow(0, 0, '#000000', 0, false, false);
  return w ? t.setWordWrapWidth(w, true) : t;
};

// Marcos que se estiran sin deformar las esquinas (nueve trozos). m: [izquierda, arriba, derecha, abajo] en px del
// dibujo; liso: trozo del dibujo con el que se rellena el centro, si el suyo lleva algo pintado
const MARCOS = {
  'kit/boton': { m: [10, 9, 10, 10] },
  'kit/panel_pregunta': { m: [15, 14, 15, 14] },
  'villa/bocadillo': { m: [26, 12, 14, 24] }, // el pico, abajo a la izquierda
  'juan/bocadillo': { m: [14, 12, 34, 18] }, // el pico, abajo a la derecha
  'juan/pergamino': { m: [20, 13, 20, 13], liso: [30, 21, 40, 2] },
};
export class Marco {
  constructor(sc, p, x, y, w, h, parent = null) {
    this.sc = sc;
    this.r = { x, y, w, h };
    this.imgs = Array.from({ length: 9 }, () => sc.add.image(0, 0, mk(P(p))).setOrigin(0, 0));
    parent?.add(this.imgs);
    this.pon(p);
  }

  pon(p) {
    const M = MARCOS[p.replace(/_(azul|naranja|pulsado|verde|rojo)$/, '')], [l, t, r, b] = M.m;
    const tex = this.sc.textures.get(mk(P(p))), src = tex.getSourceImage(), { x, y, w, h } = this.r;
    const sx = [0, l, src.width - r], sw = [l, src.width - l - r, r], sy = [0, t, src.height - b], sh = [t, src.height - t - b, b];
    const dx = [x, x + l, x + w - r], dw = [l, w - l - r, r], dy = [y, y + t, y + h - b], dh = [t, h - t - b, b];
    this.imgs.forEach((im, i) => {
      const a = i % 3, c = Math.floor(i / 3), f = `m${i}`;
      const de = i === 4 && M.liso ? M.liso : [sx[a], sy[c], sw[a], sh[c]];
      if (!tex.has(f)) tex.add(f, 0, ...de);
      im.setTexture(mk(P(p)), f).setPosition(dx[a], dy[c]).setDisplaySize(dw[a], dh[c]);
    });
    return this;
  }

  setVisible(v) { this.imgs.forEach((i) => i.setVisible(v)); return this; }
  setDepth(d) { this.imgs.forEach((i) => i.setDepth(d)); return this; }
  destroy() { this.imgs.forEach((i) => i.destroy()); }
}

// Un reto de rajarse: la tarjeta (quién se raja, reglas y EMPEZAR), el juego y el final con su frase.
// init({ me, noche, onEnd }): en la noche avisa con onEnd({ win }); suelto (MINIJUEGOS) vuelve a su menú.
// Cada juego pone: preload de sus dibujos (graficos.json > rajarse_<id>), pinta(), empieza() y juega(dt).
export class Reto extends Phaser.Scene {
  constructor(id) { super(`Reto_${id}`); this.id = id; }

  init({ me, noche = false, onEnd = null } = {}) {
    this.me = me && me !== this.id ? me : data.characters.order.find((x) => x !== this.id);
    this.noche = noche;
    this.onEnd = onEnd;
    this.fase = 'carga';
  }

  preload() { loadMini(this, 'rajarseKit', `rajarse_${this.id}`); }

  create() {
    hiRes(this);
    this.J = D().juegos[this.id];
    this.T = D().textos;
    this.fr = D().frases[this.id];
    this.cameras.main.setBackgroundColor('#22173f');
    this.time.paused = false;
    this.pausa = new Pausa(this, {
      noche: this.noche,
      salir: () => (this.noche ? this.cierra(false) : this.scene.start('Rajarse')),
      alCambiar: (v) => { this.time.paused = v; if (v) this.tweens.pauseAll(); else this.tweens.resumeAll(); },
    });
    this.figuras = [];
    this.pinta();
    this.ficha();
  }

  // ---------- piezas ----------

  // El fondo en un rectángulo, sin su borde blanco. foco: punto (0-1) del dibujo que cae en el centro si sobra.
  // Devuelve { img, s, at }: at(x, y) pasa de px del dibujo (el de 320) a la pantalla
  fondo(p, area, foco = [0.5, 0.5]) {
    const img = this.add.image(0, 0, mk(P(p))).setOrigin(0, 0), B = 8;
    const iw = img.width - B * 2, ih = img.height - B * 2, s = Math.max(area.w / iw, area.h / ih);
    const cw = area.w / s, ch = area.h / s; // lo que se ve, en px del dibujo de 640
    const cx = B + Phaser.Math.Clamp(foco[0] * iw - cw / 2, 0, iw - cw), cy = B + Phaser.Math.Clamp(foco[1] * ih - ch / 2, 0, ih - ch);
    img.setCrop(cx, cy, cw, ch).setScale(s).setPosition(area.x - cx * s, area.y - cy * s);
    return { img, s: s * 2, at: (x, y) => [area.x + (x * 2 - cx) * s, area.y + (y * 2 - cy) * s] };
  }

  // alguien de pie, con los pies en y y h de alto
  figura(id, x, y, h) {
    const f = this.add.image(x, y, `ret_${id}`).setOrigin(0.5, 94 / 96).setScale(h / 94);
    this.figuras.push(f);
    return f;
  }

  // un bocadillo con el pico abajo a la derecha (o a la izquierda), con el pico en (x, y); caja: dónde puede ir
  globo(txt, { x, y, izq = false, w = 170, min = 2, ms = 0 }) {
    this.sinGlobo();
    const c = this.add.container(0, 0).setDepth(500);
    const t = tinta(this, 0, 0, txt, w - 24);
    const an = Math.min(w, Math.max(72, t.width + 24)), al = Math.max(52, t.height + 34);
    // el pico está a 22 px del borde (derecha) o a 9 (izquierda)
    const gx = Phaser.Math.Clamp(izq ? x - 9 : x - an + 26, 4, W - an - 4), gy = Math.max(min, y - al);
    new Marco(this, izq ? 'villa/bocadillo' : 'juan/bocadillo', gx, gy, an, al, c);
    t.setPosition(gx + 12, gy + (al - 14 - t.height) / 2 + 2);
    t.enImagen = true; // su caja es un dibujo, no un rectángulo (para revisar:textos)
    c.add(t);
    this.elGlobo = c;
    if (ms) this.time.delayedCall(ms, () => { if (this.elGlobo === c) this.sinGlobo(); });
    return c;
  }

  sinGlobo() { this.elGlobo?.destroy(); this.elGlobo = null; }

  // tiempo: el cronómetro y la barra amarilla que se vacía
  barraTiempo(x, y, w) {
    fitPic(this, x + 9, y + 8, P('kit/cronometro'), 18, 22);
    const vacia = this.add.image(x + 22, y, mk(P('kit/barra_vacia'))).setOrigin(0, 0);
    const llena = this.add.image(x + 22, y, mk(P('kit/barra_llena'))).setOrigin(0, 0);
    const bw = w - 22;
    vacia.setDisplaySize(bw, 14); llena.setDisplaySize(bw, 14);
    const pon = (f) => { llena.setCrop(0, 0, llena.width * Phaser.Math.Clamp(f, 0, 1), llena.height); llena.setTint(f < 0.25 ? 0xff8a6a : 0xffffff); };
    pon(1);
    return pon;
  }

  // un "+1" que sube y se va
  sube(x, y, txt, color = COLORS.acc) {
    const t = addText(this, x, y, txt, color).setOrigin(0.5).setDepth(400);
    this.tweens.add({ targets: t, y: y - 22, alpha: 0, duration: 800, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  // un dibujo que sale un momento
  destello(p, x, y, w, h, ms = 500) {
    const i = fitPic(this, x, y, P(p), w, h).setDepth(350), s = i.scale;
    i.setScale(s * 0.5);
    this.tweens.add({ targets: i, scale: s, duration: 110, ease: 'Back.easeOut' });
    this.tweens.add({ targets: i, alpha: 0, delay: ms, duration: 180, onComplete: () => i.destroy() });
    return i;
  }

  // ---------- la tarjeta ----------

  ficha() {
    this.fase = 'ficha';
    const figuras = this.figuras.splice(0); // los de detrás no se ven mientras tanto: sale grande el que se raja
    figuras.forEach((f) => f.setVisible(false));
    this.alEmpezar = () => { this.figuras = figuras; figuras.forEach((f) => f.setVisible(true)); };
    const c = this.tarjeta = this.add.container(0, 0).setDepth(1000), J = this.J;
    const N = { s: J.segundos ?? J.monster?.eructo, n: J.aciertos ?? J.lloros ?? J.usas, l: J.leer };
    const nombre = addText(this, W / 2, 0, J.nombre, COLORS.acc, 16).setOrigin(0.5, 0);
    fitText(nombre, W - 40);
    const reglas = addText(this, 20, 0, fmt(J.reglas, N)).setWordWrapWidth(W - 40, true);
    const ayuda = addText(this, 20, 0, fmt(J.ayuda, N), COLORS.soft).setWordWrapWidth(W - 40, true);
    const alto = 34 + reglas.height + 6 + ayuda.height + 10, bh = 30, by = H - bh - 8, y = by - alto - 8;
    const g = this.add.graphics().fillStyle(0x14101e, 0.72).fillRect(0, 0, W, H).fillStyle(0x14101e).fillRect(0, 0, W, 21).fillStyle(0xffcf3f).fillRect(0, 21, W, 1);
    drawBox(g, 8, y, W - 16, alto);
    nombre.setY(y + 11); reglas.setY(y + 34); ayuda.setY(reglas.y + reglas.height + 6);
    const tit = addText(this, W / 2, 7, fmt(this.noche ? this.T.titulo : this.T.contra, { name: charName(this.id) }), COLORS.acc).setOrigin(0.5, 0);
    fitText(tit, W - 12);
    const fig = this.figura(this.id, W - 62, y + 2, Math.min(130, y - 22));
    const boton = new Marco(this, 'kit/boton_naranja', 60, by, W - 120, bh);
    const et = tinta(this, W / 2, by + bh / 2, this.T.empezar).setOrigin(0.5);
    c.add([g, tit, fig, nombre, reglas, ayuda, ...boton.imgs, et]);
    const gl = this.globo(unaDe(`rajarse:${this.id}:aviso`, this.fr.aviso), { x: W - 92, y: Math.min(y - 24, 24 + (y - 24) * 0.55), w: 190, min: 22 });
    this.elGlobo = null;
    c.add(gl);
    input.quieta();
  }

  // ---------- el final ----------

  acaba(win, lineas = []) {
    if (this.fase === 'fin') return;
    this.fase = 'fin';
    this.win = win;
    this.sinGlobo();
    this.figuras.forEach((f) => f.setVisible(false));
    if (!this.noche) save.record(`rajarse_${this.id}`, win, 'count');
    const c = this.add.container(0, 0).setDepth(2000);
    const txt = [`«${unaDe(`rajarse:${this.id}:${win ? 'gana' : 'pierde'}`, this.fr[win ? 'gana' : 'pierde'], { vars: this.tanteo })}»`, ...lineas, ...(this.noche && !win ? [fmt(this.T.seBaja, { name: charName(this.id) })] : [])];
    const g = this.add.graphics().fillStyle(0x14101e, 0.72).fillRect(0, 0, W, H);
    const ts = txt.map((l, i) => addText(this, W / 2, 0, l, i ? COLORS.soft : COLORS.ink).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 44, true));
    const alto = 40 + ts.reduce((a, t) => a + t.height + 8, 0) + 18, fh = Math.min(120, H - alto - 40), y0 = Math.round((H - alto - fh) / 2);
    drawBox(g, 10, y0 + fh, W - 20, alto);
    const T = this.T, tit = addText(this, W / 2, y0 + fh + 12, this.noche ? (win ? T.gana : T.pierde) : win ? T.ganaSuelto : T.pierdeSuelto, win ? '#5ad45a' : '#ff6b6b', 16).setOrigin(0.5, 0);
    let y = y0 + fh + 40;
    ts.forEach((t) => { t.setY(y); y += t.height + 8; });
    c.add([g, this.figura(this.id, W / 2, y0 + fh + 2, fh), fitText(tit, W - 40), ...ts]);
    if (win) sfx.fanfare(); else sfx.baja();
    pantallaFinal(this, { y: y + 13 });
  }

  cierra(win) {
    if (!this.noche) { this.scene.start('Rajarse'); return; }
    const fin = this.onEnd;
    this.scene.stop();
    fin?.({ win });
  }

  update(time, delta) {
    if (this.pausa.update()) return;
    if (this.fase === 'fin') { if (input.a) { input.consume(); sfx.confirm(); this.cierra(this.win); } return; }
    if (input.b) { this.pausa.open(); return; }
    if (this.fase === 'ficha') {
      if (!input.a) return;
      input.consume();
      sfx.confirm();
      this.tarjeta.destroy();
      this.alEmpezar();
      this.fase = 'juego';
      input.quieta();
      this.empieza();
      return;
    }
    this.juega(Math.min(delta, 100) / 1000, time);
  }
}
export { Phaser };
