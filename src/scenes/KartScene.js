import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';
import { fitPic, hiRes, loadMini, pic } from '../systems/minigfx.js';
import { tinyText } from '../systems/tinyfont.js';
import { marca } from './MinisScene.js';

// Carrera de karts en la explanada de la falla (docs/fase5.md, sección 5.2), vista desde arriba.
// FUERA del menú de MINIJUEGOS (demasiado difícil de esquivar, docs/fase5.md 5.2). Se queda porque el
// modo HISTORIA la usa para el karting de Asturias (sin flotador ni trampas).
// Antes de correr se hincha el flotador a pulmón (aporrear A 5 s). 3 vueltas y 6 corredores.
// Pensado para el móvil: el kart acelera solo. ◀ ▶ giran (con algo de ayuda hacia la pista), B frena y,
// parado, da marcha atrás, y A usa el objeto. Fuera de la pista vas lento pero puedes volver; si pasas 2 s
// atascado o fuera, Gregor te recoge con el i20 y te deja en la pista (perdiendo un segundo).
// init({ me, onEnd }) → onEnd({ kind: 'kart', time, pos, win, lines })

export default class KartScene extends Phaser.Scene {
  constructor() { super('Kart'); }

  init({ me, onEnd }) {
    this.me = me;
    this.onEnd = onEnd;
    this.T = data.modos.kart;
    this.phase = 'inflate'; // inflate | count | race | end
    this.t = 0;
  }

  preload() { loadMini(this, 'kart'); }

  create() {
    const T = this.T;
    hiRes(this);
    this.G = data.graficos.kart;
    this.cameras.main.setBackgroundColor('#3a2a4a');
    this.area = { x: 8, y: 30, w: W - 16, h: H - 54 };
    this.buildTrack();
    this.drawTrack();
    // corredores: tú y 5 al azar
    const others = Phaser.Utils.Array.Shuffle(data.characters.order.filter((id) => id !== this.me)).slice(0, T.corredores - 1);
    this.karts = [this.me, ...others].map((id, i) => this.makeKart(id, i));
    this.player = this.karts[0];
    this.hazards = [];
    this.spawnHazards();
    // HUD
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.hud2 = addText(this, 6, 15, '', COLORS.soft).setDepth(50);
    this.help = addText(this, W / 2, H - 14, T.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(50);
    if (this.help.width > W - 8) this.help.setScale((W - 8) / this.help.width);
    this.startInflate();
  }

  // ---------- pista ----------

  buildTrack() {
    // un rectángulo de esquinas redondas hecho con recta.png, curva.png y meta.png: aquí, su línea central.
    // Empieza en la meta (centro de abajo) y va hacia la derecha. k: lo que se encoge en pantallas bajas
    const A = this.area, G = this.G;
    const k = this.k = Math.min(1, A.h / (G.curva[0] + G.curva[1]));
    this.half = G.ancho * k;
    const m = G.centro * k, r = G.radio * k;
    const x0 = A.x + m, x1 = A.x + A.w - m, y0 = A.y + m, y1 = A.y + A.h - m;
    const path = new Phaser.Curves.Path((x0 + x1) / 2, y1);
    const arc = (cx, cy, from) => { for (let i = 0; i <= 12; i++) { const a = ((from - i * 7.5) * Math.PI) / 180; path.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
    arc(x1 - r, y1 - r, 90);
    arc(x1 - r, y0 + r, 0);
    arc(x0 + r, y0 + r, 270);
    arc(x0 + r, y1 - r, 180);
    path.lineTo((x0 + x1) / 2, y1);
    const pts = path.getSpacedPoints(220);
    pts.pop();
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i <= pts.length; i++) {
      const a = pts[i - 1], b = pts[i % pts.length];
      this.cum.push(this.cum[i - 1] + Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y));
    }
    this.L = this.cum[pts.length];
    // altavoces y mesas en el centro de la carpa (no se pueden atravesar)
    this.tables = G.obstaculos.map((o) => ({ ...o, x: A.x + o.x * A.w, y: A.y + o.y * A.h, w: o.w * k, r: o.r * k }))
      .filter((t) => this.distTrack(t.x, t.y).d > this.half + t.r);
  }

  // distancia a la línea central de la pista y el punto más cercano (con pista: busca cerca del último)
  distTrack(x, y, near = null) {
    const n = this.pts.length;
    let best = 1e9, bi = 0;
    const scan = near === null ? [...Array(n).keys()] : Array.from({ length: 41 }, (_, k) => (near - 20 + k + n) % n);
    for (const i of scan) {
      const p = this.pts[i];
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < best) { best = d; bi = i; }
    }
    return { d: Math.sqrt(best), i: bi };
  }

  drawTrack() {
    const g = this.add.graphics();
    const A = this.area, G = this.G, k = this.k;
    // el suelo de la carpa, a cuadros, y las rayas de la lona alrededor
    for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) if ((x + y) % 32 === 0) g.fillStyle(0x46345a).fillRect(x, y, 16, 16);
    for (let y = 16, i = 0; y < H; y += 12, i++) g.fillStyle(i % 2 ? 0xd93b3b : 0xf4ead5).fillRect(0, y, 5, 12).fillRect(W - 5, y, 5, 12);
    // rectas: se repiten y se ajustan un pelín para que encajen entre las curvas
    const [cw, ch] = G.curva.map((v) => v * k), m = G.centro * k, rw = G.recta[0] * k;
    const X1 = A.x + A.w, Y1 = A.y + A.h;
    const line = (x, y, len, ang, p) => {
      const n = p === 'meta' ? 1 : Math.max(1, Math.round(len / (G.recta[1] * k)));
      for (let i = 0; i < n; i++) {
        // la madera no llega al borde del dibujo: cada tramo se solapa con el siguiente y con la curva
        const step = (len + 6) / n, c = -(len + 6) / 2 + step * (i + 0.5);
        pic(this, ang ? x + c : x, ang ? y : y + c, `kart/${p}`).setDisplaySize(rw, step + 9 * k).setAngle(ang);
      }
    };
    line(A.x + m, (A.y + ch + Y1 - cw) / 2, Y1 - cw - A.y - ch, 0, 'recta');
    line(X1 - m, (A.y + cw + Y1 - ch) / 2, Y1 - ch - A.y - cw, 0, 'recta');
    line((A.x + cw + X1 - ch) / 2, A.y + m, X1 - ch - A.x - cw, 90, 'recta');
    line((A.x + ch + X1 - cw) / 2, Y1 - m, X1 - cw - A.x - ch, 90, 'meta');
    // la curva une abajo con derecha (la esquina de arriba a la izquierda); las otras, girada
    [[A.x + cw / 2, A.y + ch / 2, 0], [X1 - ch / 2, A.y + cw / 2, 90], [X1 - cw / 2, Y1 - ch / 2, 180], [A.x + ch / 2, Y1 - cw / 2, 270]]
      .forEach(([x, y, a]) => pic(this, x, y, 'kart/curva').setDisplaySize(cw, ch).setAngle(a));
    // mesas y altavoces
    this.tables.forEach((t) => {
      g.fillStyle(0x000000, 0.3).fillEllipse(t.x, t.y + t.w * 0.38, t.w, t.w * 0.3);
      const im = pic(this, t.x, t.y, `kart/${t.g}`);
      im.setScale(t.w / im.width);
    });
    const ui = this.add.graphics().setDepth(48);
    ui.fillStyle(0x14101e, 0.85).fillRect(0, 0, W, 26).fillRect(0, H - 18, W, 18);
  }

  spawnHazards() {
    const n = this.pts.length;
    this.hazImgs = new Map();
    const put = (kind, i, off) => {
      const p = this.pts[i % n], q = this.pts[(i + 1) % n];
      const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      this.hazards.push({ kind, x: p.x + Math.cos(a) * off, y: p.y + Math.sin(a) * off, home: true, gone: 0 });
    };
    [40, 95, 150, 200].forEach((i, k) => put('platano', i, k % 2 ? 7 : -7));
    [62, 120, 175, 18].forEach((i, k) => put('vaso', i, k % 2 ? -8 : 8));
    [28, 85, 140, 188].forEach((i) => { put('caja', i, -9); put('caja', i, 9); });
  }

  makeKart(id, i) {
    const s = this.pts[(this.pts.length - 2 - Math.floor(i / 2) * 3) % this.pts.length];
    const nx = this.pts[0];
    const ang = Math.atan2(nx.y - s.y, nx.x - s.x);
    const side = i % 2 ? 7 : -7;
    const x = s.x + Math.cos(ang + Math.PI / 2) * side, y = s.y + Math.sin(ang + Math.PI / 2) * side;
    const ring = this.add.graphics();
    // el flotador con alguien dentro (rojo, azul, verde, amarillo y repetidos con otro tono) y el nombre encima
    const [skin, tint] = this.G.colores[i % this.G.colores.length];
    const sprite = pic(this, 0, 0, `kart/${skin}`);
    this.size = this.G.corredor * Math.max(0.85, this.k);
    if (tint) sprite.setTint(Number(tint));
    const tag = this.add.image(0, -this.size * 0.55, tinyText(this, charName(id), i ? 0xffffff : 0xffcf3f)).setOrigin(0.5, 1);
    const cont = this.add.container(x, y, [ring, sprite, tag]).setDepth(10 + i);
    const k = {
      id, x, y, a: ang, v: 0, cont, sprite, ring, tint, idx: this.distTrack(x, y).i, lap: 0, dist: 0,
      inflate: 1, punct: false, spin: 0, slow: 0, turbo: 0, blind: 0, item: null, itemT: 0, done: false, time: 0,
      ai: i > 0, skill: 0.78 + Math.random() * 0.07, look: 10, stuck: 0, frozen: 0,
    };
    k.dist = this.cum[k.idx] - this.L; // empiezan detrás de la línea
    if (id === 'felix') k.skill = 0.66; // va lento a propósito
    if (id === 'villa') k.look = 20; // siempre coge atajos
    if (k.ai) k.inflate = 0.85 + Math.random() * 0.15;
    this.drawKart(k);
    return k;
  }

  drawKart(k) {
    // más gordo cuanto más hinchado; gris y chafado si ha reventado. Mira hacia donde va
    const s = (this.size / 48) * (k.punct ? 0.85 : 0.85 + 0.2 * k.inflate);
    k.sprite.setScale(s, k.punct ? s * 0.85 : s).setFlipX(Math.cos(k.a) < -0.2);
    if (k.punct) k.sprite.setTint(0x9a9aa8);
    k.ring.clear().fillStyle(0x000000, 0.28).fillEllipse(0, this.size * 0.45, this.size * 0.9, this.size * 0.3);
    k.sprite.setAngle(k.spin > 0 ? (k.spin * 900) % 360 : Math.sin(this.t * 9 + k.x * 0.1) * Math.min(6, Math.abs(k.v) * 0.08));
  }

  // ---------- hinchar ----------

  startInflate() {
    const T = this.T, K = data.minijuegos.kart;
    this.phase = 'inflate';
    this.fill = 0;
    this.inflT = 5;
    const box = this.add.graphics().setDepth(60);
    box.fillStyle(0x14101e, 0.92).fillRect(20, H / 2 - 60, W - 40, 120);
    this.infl = { box, bar: this.add.graphics().setDepth(61), texts: [] };
    const tx = (y, s, c) => { const t = addText(this, W / 2, y, s, c).setOrigin(0.5, 0).setDepth(61).setWordWrapWidth(W - 56, true).setAlign('center'); this.infl.texts.push(t); return t; };
    tx(H / 2 - 52, T.hinchar, COLORS.acc);
    tx(H / 2 - 30, T.hincharAyuda, COLORS.soft);
    if (this.me === 'alex') tx(H / 2 + 34, `ALEX: ${K.hinchar.alex}`, COLORS.ink);
    if (this.me === 'juan') tx(H / 2 + 34, `JUAN: ${K.hinchar.juan}`, COLORS.ink);
    this.inflTimer = tx(H / 2 + 20, '', COLORS.ink);
  }

  updateInflate(dt) {
    if (this.fill <= 100) {
      if (input.a) { this.fill += this.me === 'alex' ? 6 : 4; sfx.type(); }
      this.fill = Math.max(0, this.fill - 9 * dt);
    }
    this.inflT -= dt;
    const g = this.infl.bar.clear();
    const bx = 40, by = H / 2 + 2, bw = W - 80;
    g.fillStyle(0x2b1f4a).fillRect(bx, by, bw, 12);
    g.fillStyle(0x3a9b3a, 0.5).fillRect(bx + bw * 0.8, by, bw * 0.2, 12);
    g.fillStyle(this.fill > 100 ? 0x8a8a9a : 0xff5fa2).fillRect(bx, by + 2, Math.min(bw, (bw * this.fill) / 100), 8);
    this.inflTimer.setText(this.fill > 100 ? data.minijuegos.kart.hinchar.revienta : `${Math.max(0, this.inflT).toFixed(1)} s`);
    if (this.fill > 100 && !this.player.punct) { this.player.punct = true; sfx.bump(); this.cameras.main.shake(200, 0.01); }
    if (this.inflT <= 0) {
      const p = this.player;
      p.inflate = p.punct ? 0.2 : Math.min(1, this.fill / 100);
      this.drawKart(p);
      this.infl.box.destroy(); this.infl.bar.destroy(); this.infl.texts.forEach((t) => t.destroy());
      this.startCount();
    }
  }

  startCount() {
    this.phase = 'count';
    this.t = 0;
    this.big = addText(this, W / 2, H / 2 - 12, '', COLORS.acc, 16).setOrigin(0.5).setDepth(60);
    this.big.setText(this.T.salida[0]);
    sfx.page();
  }

  // ---------- carrera ----------

  topSpeed(k) {
    let v = 100 * (k.punct ? 0.62 : 0.72 + 0.33 * k.inflate) * (k.ai ? k.skill : 1);
    if (k.turbo > 0) v *= 1.6;
    if (k.slow > 0) v *= 0.45;
    return v;
  }

  stepKart(k, dt) {
    if (k.done && !k.ai) return;
    // tú: acelera solo; B frena (y parado, marcha atrás)
    const ins = k.ai ? this.aiInput(k) : { left: input.held.left, right: input.held.right, gas: !input.holdB, brake: input.holdB };
    if (k.frozen > 0) { k.frozen -= dt; k.v = 0; this.drawKart(k); return; }
    k.turbo = Math.max(0, k.turbo - dt);
    k.slow = Math.max(0, k.slow - dt);
    k.blind = Math.max(0, k.blind - dt);
    if (k.spin > 0) { k.spin -= dt; k.v *= 0.9; if (k.spin <= 0) k.sprite.setAngle(0); }
    else {
      const steer = (ins.right ? 1 : 0) - (ins.left ? 1 : 0);
      const off = this.distTrack(k.x, k.y, k.idx);
      k.idx = off.i;
      if (k.ai) {
        const grip = ins.brake ? 3.6 : 2.6;
        k.a += steer * grip * Math.min(1, k.v / 35) * dt;
      } else {
        // giro generoso, también despacio (y al revés si vas marcha atrás)
        const back = k.v < 0 ? -1 : 1;
        k.a += steer * back * 2.9 * Math.max(0.6, Math.min(1, Math.abs(k.v) / 30)) * dt;
        // ayuda: endereza poco a poco hacia la pista (menos si estás girando tú)
        if (k.v > 5) {
          const n = this.pts.length;
          const tgt = this.pts[(k.idx + 9) % n];
          const diff = Phaser.Math.Angle.Wrap(Math.atan2(tgt.y - k.y, tgt.x - k.x) - k.a);
          const help = steer ? 0.15 : off.d > this.half * 0.5 ? 1.0 : 0.4;
          k.a += Phaser.Math.Clamp(diff, -1, 1) * help * dt;
        }
      }
      let max = this.topSpeed(k);
      const fuera = off.d > this.half;
      if (fuera) max *= k.id === 'villa' && k.ai ? 0.8 : 0.5; // fuera de la pista se va lento (Villa ataja igual)
      if (k.turbo > 0) k.v = Math.max(k.v, max * 0.9);
      if (ins.brake) {
        if (k.v > 2) k.v -= 120 * dt;
        else if (!k.ai) k.v = Math.max(-28, k.v - 40 * dt); // marcha atrás
      } else if (ins.gas) k.v += (k.v < 0 ? 120 : 80) * dt;
      else k.v -= 35 * dt;
      if (k.v > max) k.v = Math.max(max, k.v - 150 * dt);
      if (k.ai || !ins.brake) k.v = Math.max(k.ai ? 0 : -28, k.v);
      // atascado o fuera de pista 2 s: Gregor te recoge con el i20
      if (!k.ai) {
        const parado = Math.abs(k.v) < 12 && !ins.brake;
        k.stuck = fuera || parado ? k.stuck + dt : 0;
        if (k.stuck >= 2) { this.rescue(k); return; }
      }
    }
    const nx = k.x + Math.cos(k.a) * k.v * dt, ny = k.y + Math.sin(k.a) * k.v * dt;
    // las mesas, los altavoces y los bordes no se pueden atravesar
    const hitTable = this.tables.find((t) => (t.x - nx) ** 2 + (t.y - ny) ** 2 < (t.r + 5) ** 2);
    const out = nx < 4 || nx > W - 4 || ny < 28 || ny > H - 20;
    if (hitTable || out) {
      if (k.id === 'gregor' && k.ai) { k.a += Math.PI / 2; } // Gregor nunca choca: lo ve venir
      if (k.ai && k.v < 15) k.a += 0.4; // la IA no se queda clavada contra una mesa
      k.v *= 0.3;
      if (!k.ai) sfx.bump();
    } else { k.x = nx; k.y = ny; }
    // vueltas: la distancia recorrida por la pista
    const prev = k.idx0 ?? k.idx;
    let dd = this.cum[k.idx] - this.cum[prev];
    if (dd < -this.L / 2) dd += this.L;
    if (dd > this.L / 2) dd -= this.L;
    k.dist += dd;
    k.idx0 = k.idx;
    k.lap = Math.floor(k.dist / this.L);
    if (!k.done && k.lap >= this.T.vueltas) {
      k.done = true;
      k.time = this.t;
      this.finishOrder.push(k);
      if (!k.ai) this.finish();
    }
    this.touchHazards(k);
    if (k.ai && k.item) { k.itemT -= dt; if (k.itemT <= 0) this.useItem(k); }
    k.cont.setPosition(Math.round(k.x), Math.round(k.y));
    k.cont.setDepth(10 + k.y / 1000);
    this.drawKart(k);
  }

  // te deja en el centro de la pista, mirando hacia delante, y pierdes un segundo
  rescue(k) {
    const n = this.pts.length;
    const p = this.pts[k.idx], q = this.pts[(k.idx + 2) % n];
    k.x = p.x; k.y = p.y;
    k.a = Math.atan2(q.y - p.y, q.x - p.x);
    k.v = 0; k.stuck = 0; k.frozen = 1;
    k.cont.setPosition(Math.round(k.x), Math.round(k.y));
    this.flash(k, this.me === 'gregor' ? this.T.rescateGregor : this.T.rescate);
    sfx.page();
    this.drawKart(k);
  }

  aiInput(k) {
    const n = this.pts.length;
    const tgt = this.pts[(k.idx + k.look) % n];
    let want = Math.atan2(tgt.y - k.y, tgt.x - k.x);
    // Gregor esquiva lo que hay en el suelo
    if (k.id === 'gregor') {
      const h = this.hazards.find((z) => z.home && z.kind !== 'caja' && (z.x - k.x) ** 2 + (z.y - k.y) ** 2 < 900);
      if (h) want += Math.sign(Phaser.Math.Angle.Wrap(Math.atan2(h.y - k.y, h.x - k.x) - k.a)) * -0.6;
    }
    const diff = Phaser.Math.Angle.Wrap(want - k.a);
    const confused = k.blind > 0 && Math.random() < 0.5;
    return { left: diff < -0.08 || (confused && Math.random() < 0.5), right: diff > 0.08 && !confused, gas: true, brake: Math.abs(diff) > 1.1 };
  }

  touchHazards(k) {
    this.hazards.forEach((h) => {
      if (!h.home || (h.x - k.x) ** 2 + (h.y - k.y) ** 2 > 64) return;
      if (h.kind === 'caja') {
        if (k.item) return;
        h.home = false; h.gone = 4;
        k.item = Phaser.Utils.Array.GetRandom(['masclet', 'chupito', 'confeti']);
        k.itemT = 0.6 + Math.random() * 1.8;
        if (!k.ai) sfx.confirm();
        return;
      }
      if (k.id === 'gregor' && k.ai) return; // Gregor no pisa nada
      if (h.kind === 'platano') { k.spin = 0.9; this.flash(k, this.T.platano); }
      else { k.slow = 1.1; this.flash(k, this.T.vaso); }
      if (h.kind === 'chupito') { this.hazards = this.hazards.filter((x) => x !== h); return; }
      h.home = false; h.gone = 6;
      if (!k.ai) sfx.bump();
    });
  }

  flash(k, text) {
    if (k.ai) return;
    const t = addText(this, k.x, Math.max(36, k.y - 30), text, COLORS.acc).setOrigin(0.5).setDepth(70).setBackgroundColor('#14101ecc').setPadding(3, 2, 3, 2);
    t.setX(Phaser.Math.Clamp(k.x, t.width / 2 + 2, W - t.width / 2 - 2));
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 500, duration: 900, onComplete: () => t.destroy() });
  }

  useItem(k) {
    const it = k.item;
    k.item = null;
    if (it === 'masclet') { k.turbo = 1.4; if (!k.ai) sfx.petardo(); }
    if (it === 'chupito') this.hazards.push({ kind: 'chupito', x: k.x - Math.cos(k.a) * 14, y: k.y - Math.sin(k.a) * 14, home: true, gone: 0 });
    if (it === 'confeti') {
      const order = this.ranking();
      const ahead = order[order.indexOf(k) - 1];
      if (ahead) { ahead.blind = 2; if (!ahead.ai) this.flash(ahead, this.T.ciego); }
    }
  }

  ranking() { return [...this.karts].sort((a, b) => (b.done && a.done ? a.time - b.time : b.done ? 1 : a.done ? -1 : b.dist - a.dist)); }

  finish() {
    this.phase = 'end';
    const pos = this.finishOrder.indexOf(this.player) + 1;
    sfx.fanfare();
    this.big.setText(this.T.meta).setVisible(true);
    this.time.delayedCall(1800, () => {
      const cb = this.onEnd;
      const res = {
        kind: 'kart', time: this.player.time, pos, win: pos === 1,
        lines: [fmt(this.T.fin, { p: pos, t: marca(this.player.time, true) }), `${charName(this.me)}: ${data.minijuegos.disfraces[this.me] || ''}`],
      };
      this.scene.stop();
      cb(res);
    });
  }

  drawHazards() {
    this.hazards.forEach((h) => {
      if (!this.hazImgs.has(h)) {
        const p = h.kind === 'chupito' ? 'vaso' : h.kind;
        const w = this.G.objetos[h.kind] * Math.max(0.85, this.k);
        this.hazImgs.set(h, fitPic(this, h.x, h.y, `kart/${p}`, w, w).setDepth(5));
      }
      this.hazImgs.get(h).setVisible(h.home);
    });
    // los chupitos pisados desaparecen
    for (const [h, im] of this.hazImgs) if (!this.hazards.includes(h)) { im.destroy(); this.hazImgs.delete(h); }
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (this.phase === 'inflate') { this.updateInflate(dt); return; }
    if (this.phase === 'count') {
      this.t += dt;
      const k = Math.min(3, Math.floor(this.t / 0.8));
      if (this.big.text !== this.T.salida[k]) { this.big.setText(this.T.salida[k]); sfx.page(); }
      if (this.t >= 3.2) { this.phase = 'race'; this.t = 0; this.finishOrder = []; this.big.setVisible(false); }
      return;
    }
    if (this.phase === 'race') {
      this.t += dt;
      if (input.a && this.player.item) this.useItem(this.player);
      this.karts.forEach((k) => this.stepKart(k, dt));
      this.hazards.forEach((h) => { if (!h.home && (h.gone -= dt) <= 0) h.home = true; });
    }
    this.drawHazards();
    const T = this.T;
    const pos = this.ranking().indexOf(this.player) + 1;
    this.hud.setText(`${fmt(T.vuelta, { n: Phaser.Math.Clamp(this.player.lap + 1, 1, T.vueltas), t: T.vueltas })}  ${fmt(T.pos, { n: pos })}`);
    this.hudR.setText(marca(this.t, true));
    this.hud2.setText(this.player.item ? fmt(T.objeto, { item: T.nombres[this.player.item] }) : '');
    // confeti en la cara
    if (this.player.blind > 0) {
      this.confetti ||= Array.from({ length: 16 }, () => fitPic(this, 0, 0, 'kart/confeti', 34, 40).setDepth(40));
      this.confetti.forEach((c, i) => c.setVisible(true).setAngle(i * 47 + time * 0.03).setPosition((i * 97 + time * 0.05) % (W + 30) - 15, (i * 53 + time * 0.08) % (H + 30) - 15));
    } else this.confetti?.forEach((c) => c.setVisible(false));
  }
}
