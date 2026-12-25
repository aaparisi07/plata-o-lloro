// Los cinco retos de preguntas: Ra (animales), Alex (Excel y Tricount), Villa (rimas), Juan (la historia) y Cis.
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { charName } from '../../data/index.js';
import { W, H, addText, fitText, COLORS } from '../../systems/dialog.js';
import { fitPic, pic } from '../../systems/minigfx.js';
import { preguntasRa, preguntasAlex, preguntasVilla, preguntasCis, historiaJuan, kmTxt, uno } from '../../systems/rajarse.js';
import { Marco, P, tinta } from './Reto.js';
import { Preguntas } from './Preguntas.js';

// ---------- Ra: ¿cuál es más rápido? ----------
export class RetoRa extends Preguntas {
  constructor() { super('ra'); }
  get forma() { return { n: 2, cols: 2 }; }
  genera() { return preguntasRa(this.J).map((q) => ({ ...q, texto: this.J.pregunta })); }

  decora({ h }) {
    // la sabana al atardecer, a mano: cielo a franjas, sol, montes y hierba
    const g = this.add.graphics(), suelo = Math.round(h * 0.62);
    [0x6a3d7c, 0x9c4a78, 0xcf6464, 0xf08a4f, 0xf9b65a].forEach((c, i) => g.fillStyle(c).fillRect(0, (suelo * i) / 5, W, suelo / 5 + 1));
    g.fillStyle(0xffe39a).fillCircle(W * 0.27, suelo - 6, h * 0.12);
    g.fillStyle(0x7a4460).fillTriangle(120, suelo, 200, suelo - h * 0.16, 285, suelo).fillTriangle(210, suelo, 290, suelo - h * 0.11, 350, suelo);
    g.fillStyle(0xc98a3c).fillRect(0, suelo, W, h - suelo).fillStyle(0xb0762f);
    for (let i = 0; i < 60; i++) g.fillRect((i * 53) % W, suelo + 4 + ((i * 37) % Math.max(8, h - suelo - 6)), 5, 1);
    const fh = Math.min(h - 8, 116);
    this.fig = this.figura('ra', W - 34, h + 4, Math.min(fh, 92));
    const s = Math.min(1.42, (h - 24) / 58);
    this.vs = { s, x: 4 + 87 * s, y: Math.max(14 + 29 * s, h * 0.52) };
    this.figuras.push(pic(this, this.vs.x, this.vs.y, P('kit/panel_vs'), s)); // no se ve detrás de la tarjeta
    this.boca = [W - 44, Math.max(54, h - 78)];
    this.bichos = [];
    this.marcoB = this.add.graphics().setDepth(18);
  }

  // el bicho que tienes elegido, con su marco y su flecha; y tocar el bicho es elegirlo
  pintaBotones() {
    super.pintaBotones();
    if (!this.sitio) return;
    const { s } = this.vs, g = this.marcoB.clear(), [x, y] = this.sitio[this.sel], w = 62 * s, h = 46 * s;
    g.lineStyle(5, 0x14101e).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6).lineStyle(3, 0xffcf3f).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 6)
      .fillStyle(0x14101e).fillTriangle(x - 10, y - h / 2 - 13, x + 10, y - h / 2 - 13, x, y - h / 2 + 1).fillStyle(0xffcf3f).fillTriangle(x - 7, y - h / 2 - 11, x + 7, y - h / 2 - 11, x, y - h / 2 - 3);
  }

  botonEn() {
    const k = super.botonEn(), { s } = this.vs;
    return k >= 0 ? k : this.sitio.findIndex(([x, y]) => input.tocado(x - 34 * s, y - 26 * s, 68 * s, 52 * s));
  }

  alPreguntar(q) {
    this.bichos.forEach((b) => b.destroy());
    const { s, x, y } = this.vs;
    this.sitio = [-40, 38.5].map((d) => [x + d * s, y + 0.5 * s]);
    this.pintaBotones();
    this.bichos = q.par.map((a, i) => fitPic(this, ...this.sitio[i], P(`animales/${a.id}`), 41 * s, 34 * s));
  }

  alResponder(q, bien) {
    const { s } = this.vs;
    this.marcoB.clear();
    q.par.forEach((a, i) => {
      const [x, y] = this.sitio[i];
      const t = addText(this, x, y - 29 * s - 6, `${kmTxt(a.km)} km/h`, i === q.ok ? COLORS.acc : COLORS.ink).setOrigin(0.5);
      const p = this.add.graphics().fillStyle(0x14101e, 0.8).fillRoundedRect(x - 31 * s, t.y - 7, 62 * s, 14, 3);
      t.setDepth(20); p.setDepth(19);
      this.bichos.push(fitText(t, 58 * s), p);
      if (!a.nota) return;
      this.bichos.push(fitText(addText(this, x, y + 29 * s + 7, `(${a.nota})`).setOrigin(0.5), 76 * s));
    });
    const f = q.par[q.ok], el = this.bichos[q.ok]; // los dos primeros son los animales
    this.tweens.add({ targets: el, y: el.y - 5, duration: 120, yoyo: true, repeat: 3 });
    return fmt(uno(this.J[bien ? 'bien' : 'mal']), { nombre: f.nombre, km: kmTxt(f.km) }) + (f.nota ? ` (${f.nota})` : '');
  }

  habla(txt) { this.texto.setText(txt); }
}

// ---------- Alex: el curro ----------
export class RetoAlex extends Preguntas {
  constructor() { super('alex'); }
  genera() { return preguntasAlex(this.J); }

  decora({ x, y, w, h }) {
    this.fondo('alex/fondo_2x', { x, y, w, h }, [0.48, 0.62]);
    const fh = Math.min(h - 6, 130);
    this.figura('alex', W - 44, h + 6, fh);
    this.boca = [W - 74, Math.max(54, h - fh * 0.72)];
    this.hueco = [56, h - Math.min(40, h * 0.3), Math.min(96, h * 0.9), Math.min(74, h * 0.6)];
  }

  alPreguntar(q) {
    this.deco?.destroy();
    const [x, y, w, h] = this.hueco;
    this.deco = fitPic(this, x, y, P(`alex/${q.deco}`), w, h);
    const s = this.deco.scale;
    this.deco.setScale(s * 0.7);
    this.tweens.add({ targets: this.deco, scale: s, duration: 160, ease: 'Back.easeOut' });
  }
}

// ---------- Villa: batalla de rimas ----------
export class RetoVilla extends Preguntas {
  constructor() { super('villa'); }
  genera() { return preguntasVilla(this.J); }

  decora({ x, y, w, h }) {
    this.fondo('villa/fondo_2x', { x, y, w, h }, [0.5, 0.75]);
    const fh = Math.min(h - 6, 118);
    this.yo = this.figura(this.me, 46, h + 5, fh);
    this.el = this.figura('villa', W - 46, h + 5, fh);
    fitPic(this, 46 + fh * 0.32, h - fh * 0.42, P('villa/micro'), fh * 0.3, fh * 0.32);
    fitPic(this, W - 46 - fh * 0.32, h - fh * 0.42, P('villa/micro'), fh * 0.3, fh * 0.32).setFlipX(true);
    this.boca = [W - 60, Math.max(54, h - fh * 0.8)];
    // el reloj: cinco trozos que se van apagando
    const r = Math.min(27, h * 0.24), cy = h - r - 5;
    fitPic(this, W / 2, cy, P('villa/reloj'), r * 2.3, r * 2.3);
    this.rel = { g: this.add.graphics(), x: W / 2, y: cy, r: r * 0.97 };
  }

  alPreguntar() { this.alTiempo(1); this.globo(`«${this.q.palabra}…»`, { x: this.boca[0], y: this.boca[1], w: 200 }); }

  alTiempo(f) {
    const n = Math.min(5, Math.ceil(f * 5 - 1e-6)), { g, x, y, r } = this.rel;
    if (n < this.nReloj && n < 3) sfx.cursor();
    this.nReloj = n;
    g.clear();
    for (let i = 0; i < 5; i++) {
      const a = ((-90 + i * 72) * Math.PI) / 180, b = a + (72 * Math.PI) / 180;
      g.fillStyle(5 - i <= n ? 0xffb300 : 0x8a8a9a).slice(x, y, r, a, b).fillPath();
      g.lineStyle(2, 0x14101e).lineBetween(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.lineStyle(2, 0x14101e).strokeCircle(x, y, r);
  }

  alResponder(q, bien, k) {
    const h = this.arte.h;
    this.destello(bien ? 'villa/aplausos' : 'villa/abucheo', 92, Math.max(32, h * 0.36), 72, Math.min(70, h * 0.6), 1500);
    this.tweens.add({ targets: bien ? this.yo : this.el, y: '-=7', duration: 110, yoyo: true, repeat: 2 });
    return super.alResponder(q, bien, k);
  }
}

// ---------- Juan: la historia ----------
export class RetoJuan extends Preguntas {
  constructor() { super('juan'); }
  get forma() { return { n: 2, cols: 1 }; }
  genera() { this.h_ = historiaJuan(this.J); return this.h_.preguntas; }

  decora({ x, y, w, h }) {
    this.fondo('juan/fondo_2x', { x, y, w, h }, [0.45, 0.8]);
    const fh = Math.min(h - 6, 130);
    this.figura(this.me, 40, h + 5, fh * 0.94);
    this.figura('juan', W - 48, h + 5, fh);
    this.boca = [W - 74, Math.max(54, h - fh * 0.75)];
    this.cabeza = [W - 48, h - fh];
  }

  empieza() {
    this.lista = this.genera();
    this.i = -1; this.bien = 0;
    // primero, un ejemplo de cómo se contesta; luego, el pergamino con la historia: se lee y se quita
    this.paso = 'ejemplo';
    this.pergamino(this.J.ejemploTitulo, this.J.ejemplo, this.J.ejemploSeguir);
  }

  lee() {
    this.paso = 'lee';
    this.t = this.J.leer;
    this.pergamino(this.J.titulo, this.h_.texto, this.J.pasar);
  }

  pergamino(titulo, texto, seguir) {
    this.leido = 0;
    const c = this.perg = this.add.container(0, 0).setDepth(600);
    const t = tinta(this, 34, 0, texto, W - 68);
    const tit = tinta(this, W / 2, 0, titulo, 0, '#a83a1a').setOrigin(0.5, 0), pie = tinta(this, W / 2, 0, seguir, 0, '#7a4a2a').setOrigin(0.5, 0);
    const al = Math.min(H - 8, t.height + 76), y = H - al - 4;
    c.add(this.add.graphics().fillStyle(0x22173f).fillRect(0, this.arte.h + 1, W, H));
    new Marco(this, 'juan/pergamino', 4, y, W - 8, al, c);
    tit.setY(y + 18); t.setY(y + 36); pie.setY(y + al - 28);
    c.add([tit, t, pie]);
    this.pergT = { x: 40, y: y + al - 16, w: W - 80 };
    this.pergG = this.add.graphics();
    c.add(this.pergG);
  }

  otro(dt) {
    this.leido += dt;
    if (this.paso === 'ejemplo') { // sin reloj: hasta que le des a la A
      if (!(input.a && this.leido > 0.5)) return;
      input.consume();
      sfx.page();
      this.perg.destroy();
      this.lee();
      return;
    }
    this.t -= dt;
    const { x, y, w } = this.pergT;
    this.pergG.clear().fillStyle(0x7a4a2a).fillRect(x, y, w, 4).fillStyle(0xffb300).fillRect(x, y, Math.max(0, (w * this.t) / this.J.leer), 4);
    if (this.t > 0 && !(input.a && this.leido > 1)) return;
    input.consume();
    this.perg.destroy();
    this.siguiente();
  }

  alPreguntar() { this.destello('juan/interrogacion', this.cabeza[0] - 50, Math.max(24, this.cabeza[1] + 26), 34, 44, 900); }

  alResponder(q, bien, k) {
    if (bien) this.destello('juan/bombilla', this.cabeza[0] + 22, Math.max(18, this.cabeza[1] + 4), 34, 34, 1500);
    // en el panel, por qué: si salía o no en la historia
    this.texto.setText(fmt(this.J.porque[q.ok ? 'pues' : 'dicho'], { x: q.valor }));
    const J = this.J, tipo = k < 0 ? (q.ok ? 'dicho' : 'pues') : k ? 'pues' : 'dicho';
    return fmt(uno(J[bien ? 'bien' : 'mal'][tipo]), { x: q.valor });
  }
}

// ---------- Cis: ¿real o inventado? ----------
export class RetoCis extends Preguntas {
  constructor() { super('cis'); }
  genera() { return preguntasCis(this.J); }

  decora({ x, y, w, h }) {
    this.fondo('cis/fondo_2x', { x, y, w, h }, [0.75, 0.4]);
    const fh = Math.min(h - 6, 122);
    this.figura('cis', W - 42, h + 5, fh);
    this.boca = [W - 70, Math.max(54, h - fh * 0.72)];
    this.bocaYo = [44, Math.max(54, h - fh * 0.72)];
    this.pul = fitPic(this, W - 96, h - 16, P('cis/pulsador'), 38, 32);
    const cs = Math.min(44, h * 0.42);
    this.cajas = ['azul', 'verde', 'rosa'].map((c, i) => fitPic(this, 30 + i * (cs + 6), h - cs / 2 - 4, P(`cis/caja_${c}`), cs, cs));
    this.sellos = [];
  }

  alPreguntar(q) {
    this.sellos.forEach((s) => s.destroy());
    this.sellos = [];
    this.botones.forEach((b, i) => { const c = fitPic(this, b.x + 18, b.y + b.h / 2, P(`cis/caja_${['azul', 'verde', 'rosa'][i]}`), b.h - 6, b.h - 6); this.sellos.push(c); });
    this.cajas.forEach((c, i) => this.tweens.add({ targets: c, y: c.y - 5, delay: i * 90, duration: 110, yoyo: true }));
    this.sellos.push(fitPic(this, 24, this.py - 24, P('cis/lupa'), 30, 30).setVisible(q.tipo === 'real' && H > 330));
  }

  alResponder(q, bien, k) {
    q.opciones.forEach((o, i) => {
      if (this.J.reales.includes(o)) return;
      const b = this.botones[i], f = fitPic(this, b.x + 18, b.y + b.h / 2, P('cis/falso'), b.h + 4, b.h + 4).setAngle(-12).setDepth(280);
      this.sellos.push(f);
    });
    if (bien) this.tweens.add({ targets: this.pul, y: '+=4', duration: 80, yoyo: true, repeat: 1 });
    return super.alResponder(q, bien, k);
  }

  // el Permatrago: "¿y sabes qué es el permatrago?"
  sigue() {
    if (this.q.tipo !== 'permatrago' || this.contado === this.q) { super.sigue(); return; }
    this.contado = this.q;
    this.paso = 'chiste';
    this.chiste = -1;
    this.otraFrase();
  }

  otraFrase() {
    const f = this.J.chiste[++this.chiste];
    if (!f) { this.yo?.destroy(); this.yo = null; this.cajas.forEach((c) => c.setVisible(true)); super.sigue(); return; }
    const [quien, txt] = f, yo = quien === 'me';
    if (!this.yo) { this.cajas.forEach((c) => c.setVisible(false)); this.yo = this.figura(this.me, 34, this.arte.h + 5, Math.min(this.arte.h - 6, 116)); }
    const [x, y] = yo ? this.bocaYo : this.boca;
    this.globo(txt, { x: yo ? x + 14 : x, y, izq: yo, w: 200 });
    this.texto.setText(`${charName(yo ? this.me : 'cis')}: ${txt}`);
    if (this.chiste === 2) sfx.fanfare(); else sfx.page();
    this.espera = this.chiste === 2 ? 2.6 : 2;
    input.quieta(450);
  }

  otro(dt) { this.espera -= dt; if (this.espera <= 0 || input.a) { input.consume(); this.otraFrase(); } }
}

