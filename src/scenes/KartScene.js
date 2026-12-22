import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';
import { marca } from './MinisScene.js';

// Carrera de karts en la explanada de la falla (docs/fase5.md, sección 5.2), vista desde arriba.
// FUERA del menú de MINIJUEGOS (demasiado difícil de esquivar, docs/fase5.md 5.2). Se queda porque el
// modo HISTORIA la usa para el karting de Asturias (sin flotador ni trampas).
// Antes de correr se hincha el flotador a pulmón (aporrear A 5 s). 3 vueltas y 6 corredores.
// Pensado para el móvil: el kart acelera solo. ◀ ▶ giran (con algo de ayuda hacia la pista), B frena y,
// parado, da marcha atrás, y A usa el objeto. Fuera de la pista vas lento pero puedes volver; si pasas 2 s
// atascado o fuera, Gregor te recoge con el i20 y te deja en la pista (perdiendo un segundo).
// init({ me, onEnd }) → onEnd({ kind: 'kart', time, pos, win, lines })

const HALF = 22; // medio ancho de la pista
// el circuito, en proporción del hueco (rodea la carpa del centro, con curvas entre las mesas)
// (curvas abiertas: las entradas hacia dentro son suaves para que se puedan tomar con el dedo)
const WAY = [[0.5, 0.9], [0.76, 0.9], [0.89, 0.8], [0.9, 0.62], [0.87, 0.47], [0.9, 0.32], [0.86, 0.15], [0.68, 0.1],
  [0.5, 0.14], [0.32, 0.1], [0.14, 0.15], [0.1, 0.32], [0.13, 0.47], [0.1, 0.62], [0.11, 0.8], [0.24, 0.9]];
// colores de cada disfraz: gorra, cuerpo, extra (caparazón o corbata). Se pintan encima del sprite.
const COSTUME = {
  gregor: { cap: 0xd93b3b, body: 0x3d6fd6 }, alvarito: { cap: 0xffcf3f, body: 0x7a3e9a },
  villa: { cap: 0x3fbf3f, body: 0x3fbf3f, shell: 0xd93b3b }, alex: { cap: 0xf4ead5, dots: 0xd93b3b, body: 0x3d6fd6 },
  cis: { cap: 0xff8c1a, body: 0x3a9b3a, shell: 0x2e8b3e }, juan: { cap: 0x7a4a22, body: 0x7a4a22, tie: 0xd93b3b },
  ra: { cap: 0xf4f4ff, body: 0xf4f4ff }, javi: { cap: 0xff8c1a, body: 0x3a9b3a, shell: 0x2e8b3e },
  joseja: { cap: 0xd93b3b, body: 0xd93b3b }, felix: { cap: 0xffcf3f, body: 0x3a9b3a, shell: 0x3fbf3f },
};
const DIR_OF = (a) => {
  const d = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (d < Math.PI / 4 || d >= (7 * Math.PI) / 4) return 'right';
  if (d < (3 * Math.PI) / 4) return 'down';
  if (d < (5 * Math.PI) / 4) return 'left';
  return 'up';
};
const FRAME = { down: 0, left: 3, right: 6, up: 9 }; // quieto en cada dirección

export default class KartScene extends Phaser.Scene {
  constructor() { super('Kart'); }

  // rivals: con quién se corre (modo historia: los del viaje); sinFlotador: el karting de Asturias, de verdad
  init({ me, onEnd, rivals, sinFlotador }) {
    this.me = me;
    this.onEnd = onEnd;
    this.rivalPool = rivals || null;
    this.sinFlotador = !!sinFlotador;
    this.T = data.modos.kart;
    this.phase = 'inflate'; // inflate | count | race | end
    this.t = 0;
  }

  create() {
    const T = this.T;
    this.cameras.main.setBackgroundColor('#9c948a');
    this.area = { x: 8, y: 30, w: W - 16, h: H - 54 };
    this.buildTrack();
    this.drawTrack();
    // corredores: tú y 5 al azar
    const pool = this.rivalPool || data.characters.order;
    const others = Phaser.Utils.Array.Shuffle(pool.filter((id) => id !== this.me)).slice(0, T.corredores - 1);
    this.karts = [this.me, ...others].map((id, i) => this.makeKart(id, i));
    this.player = this.karts[0];
    this.hazards = [];
    if (!this.sinFlotador) this.spawnHazards(); // en el karting de verdad no hay plátanos ni petardos
    this.hazGfx = this.add.graphics().setDepth(5);
    // HUD
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.hud2 = addText(this, 6, 15, '', COLORS.soft).setDepth(50);
    this.help = addText(this, W / 2, H - 14, T.ayuda, COLORS.dark).setOrigin(0.5, 0).setDepth(50);
    if (this.help.width > W - 8) this.help.setScale((W - 8) / this.help.width);
    this.blind = this.add.graphics().setDepth(40);
    if (this.sinFlotador) this.startCount(); else this.startInflate();
  }

  // ---------- pista ----------

  buildTrack() {
    const A = this.area;
    const P = WAY.map(([x, y]) => new Phaser.Math.Vector2(A.x + x * A.w, A.y + y * A.h));
    const spline = new Phaser.Curves.Spline([...P, P[0]]);
    const pts = spline.getSpacedPoints(220);
    pts.pop();
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i <= pts.length; i++) {
      const a = pts[i - 1], b = pts[i % pts.length];
      this.cum.push(this.cum[i - 1] + Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y));
    }
    this.L = this.cum[pts.length];
    // la carpa en el centro y mesas con sillas entre las curvas (no se pueden atravesar)
    this.carpa = new Phaser.Geom.Rectangle(A.x + 0.32 * A.w, A.y + 0.34 * A.h, 0.36 * A.w, 0.3 * A.h);
    this.tables = [[0.76, 0.47], [0.24, 0.5], [0.5, 0.27], [0.62, 0.78], [0.38, 0.78], [0.97, 0.47], [0.02, 0.5], [0.5, 0.02]]
      .map(([x, y]) => ({ x: A.x + x * A.w, y: A.y + y * A.h, r: 7 }))
      .filter((t) => this.distTrack(t.x, t.y).d > HALF + 6);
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
    const A = this.area;
    // suelo de la explanada con baldosas
    g.fillStyle(0x8a8278);
    for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) if ((x + y) % 32 === 0) g.fillRect(x, y, 16, 16);
    // pista: borde blanco y asfalto
    const loop = (w, c) => {
      g.lineStyle(w, c, 1);
      g.beginPath();
      this.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.closePath();
      g.strokePath();
      this.pts.forEach((p) => g.fillStyle(c).fillCircle(p.x, p.y, w / 2));
    };
    loop(HALF * 2 + 4, 0xf4ead5);
    loop(HALF * 2, 0x3a3a46);
    // línea de meta (cuadros)
    const s = this.pts[0], nx = this.pts[1];
    const ang = Math.atan2(nx.y - s.y, nx.x - s.x) + Math.PI / 2;
    for (let k = -HALF; k < HALF; k += 4) {
      for (let j = 0; j < 2; j++) {
        g.fillStyle((Math.round(k / 4) + j) % 2 ? 0xffffff : 0x14101e)
          .fillRect(s.x + Math.cos(ang) * k + j * 4 - 2, s.y + Math.sin(ang) * k - 2, 4, 4);
      }
    }
    // la carpa
    const c = this.carpa;
    g.fillStyle(0x14101e).fillRect(c.x - 2, c.y - 2, c.width + 4, c.height + 4);
    for (let x = 0; x < c.width; x += 10) g.fillStyle((x / 10) % 2 ? 0xd93b3b : 0xf4ead5).fillRect(c.x + x, c.y, Math.min(10, c.width - x), c.height);
    addText(this, c.centerX, c.centerY, this.T.carpa, COLORS.dark).setOrigin(0.5).setShadow(0, 0);
    // mesas y sillas
    this.tables.forEach((t) => {
      g.fillStyle(0x6e4521).fillRect(t.x - 10, t.y - 3, 3, 6).fillRect(t.x + 7, t.y - 3, 3, 6);
      g.fillStyle(0x14101e).fillRect(t.x - 7, t.y - 7, 14, 14);
      g.fillStyle(0xe9e1cf).fillRect(t.x - 6, t.y - 6, 12, 12);
    });
    g.fillStyle(0x14101e, 0.85).fillRect(0, 0, W, 26);
    g.fillStyle(0xf4ead5, 0.85).fillRect(0, H - 18, W, 18);
    return A;
  }

  spawnHazards() {
    const n = this.pts.length;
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
    const sprite = this.add.sprite(0, 4, `${id}_mapa`, FRAME.right).setOrigin(0.5, 1).setScale(0.75);
    const cos = this.add.graphics();
    const cont = this.add.container(x, y, [ring, sprite, cos]).setDepth(10 + i);
    const k = {
      n: i, id, x, y, a: ang, v: 0, cont, sprite, ring, cos, idx: this.distTrack(x, y).i, lap: 0, dist: 0,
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
    const c = COSTUME[k.id] || { cap: 0xffffff };
    const dir = DIR_OF(k.a);
    k.sprite.setFrame(FRAME[dir]);
    // el flotador a la cintura: más gordo cuanto más hinchado, gris y chafado si ha reventado
    const r = k.ring.clear();
    r.fillStyle(0x000000, 0.25).fillEllipse(0, 6, 22, 7);
    if (this.sinFlotador) { k.cos.clear(); r.fillStyle(0x14101e).fillRect(-9, -9, 18, 8); r.fillStyle([0xd93b3b, 0x3d6fd6, 0xf4d03a, 0x5ad45a, 0x8a5ab0, 0xf4f4f8][k.n % 6]).fillRect(-8, -8, 16, 6); k.cont.setAngle(k.spin > 0 ? (k.spin * 900) % 360 : 0); return; }
    const fat = k.punct ? 2 : 3 + Math.round(k.inflate * 2);
    r.fillStyle(0x14101e).fillEllipse(0, -6, 22 + fat, 8 + fat);
    r.fillStyle(k.punct ? 0x8a8a9a : 0xff5fa2).fillEllipse(0, -6, 20 + fat, 6 + fat);
    r.fillStyle(0xffffff, 0.6).fillRect(-6, -9, 4, 1);
    // disfraz: gorra, y caparazón o corbata
    const g = k.cos.clear();
    if (c.shell && dir !== 'down') g.fillStyle(0x14101e).fillEllipse(0, -11, 13, 8).fillStyle(c.shell).fillEllipse(0, -11, 11, 6);
    g.fillStyle(0x14101e).fillRect(-6, -24, 12, 4);
    g.fillStyle(c.cap).fillRect(-5, -24, 10, 3);
    if (c.dots) g.fillStyle(c.dots).fillRect(-3, -24, 2, 2).fillRect(2, -23, 2, 2);
    if (c.tie && dir !== 'up') g.fillStyle(c.tie).fillRect(-1, -15, 2, 5);
    k.cont.setAngle(k.spin > 0 ? (k.spin * 900) % 360 : 0);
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
    if (k.spin > 0) { k.spin -= dt; k.v *= 0.9; if (k.spin <= 0) k.cont.setAngle(0); }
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
          const help = steer ? 0.15 : off.d > HALF * 0.5 ? 1.0 : 0.4;
          k.a += Phaser.Math.Clamp(diff, -1, 1) * help * dt;
        }
      }
      let max = this.topSpeed(k);
      const fuera = off.d > HALF;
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
    // la carpa, las mesas y los bordes no se pueden atravesar
    const c = this.carpa;
    const hitCarpa = nx > c.x - 5 && nx < c.right + 5 && ny > c.y - 5 && ny < c.bottom + 5;
    const hitTable = this.tables.find((t) => (t.x - nx) ** 2 + (t.y - ny) ** 2 < (t.r + 5) ** 2);
    const out = nx < 4 || nx > W - 4 || ny < 28 || ny > H - 20;
    if (hitCarpa || hitTable || out) {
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
    if (it === 'masclet') { k.turbo = 1.4; if (!k.ai) sfx.fanfare(); }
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
        lines: [fmt(this.T.fin, { p: pos, t: marca(this.player.time, true) }), ...(this.sinFlotador ? [] : [`${charName(this.me)}: ${data.minijuegos.disfraces[this.me] || ''}`])],
      };
      this.scene.stop();
      cb(res);
    });
  }

  drawHazards() {
    const g = this.hazGfx.clear();
    this.hazards.forEach((h) => {
      if (!h.home) return;
      if (h.kind === 'platano') { g.fillStyle(0x14101e).fillRect(h.x - 4, h.y - 2, 8, 4); g.fillStyle(0xffe14a).fillRect(h.x - 3, h.y - 1, 6, 2).fillRect(h.x + 2, h.y - 3, 2, 2); }
      if (h.kind === 'vaso' || h.kind === 'chupito') { g.fillStyle(0x14101e).fillCircle(h.x, h.y, 4); g.fillStyle(h.kind === 'vaso' ? 0xdfe8ee : 0xffcf3f).fillCircle(h.x, h.y, 3); g.fillStyle(0x7a3e1a, 0.7).fillCircle(h.x + 3, h.y + 2, 3); }
      if (h.kind === 'caja') { g.fillStyle(0x14101e).fillRect(h.x - 5, h.y - 5, 10, 10); g.fillStyle(0xd93b3b).fillRect(h.x - 4, h.y - 4, 8, 8); g.fillStyle(0xffcf3f).fillRect(h.x - 1, h.y - 4, 2, 8); }
    });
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
    const bl = this.blind.clear();
    if (this.player.blind > 0) {
      for (let i = 0; i < 70; i++) bl.fillStyle([0xff5fa2, 0xffcf3f, 0x3fbf3f, 0x3d6fd6][i % 4]).fillRect((i * 97 + time * 0.05) % W, (i * 53 + time * 0.08) % H, 5, 5);
    }
  }
}
