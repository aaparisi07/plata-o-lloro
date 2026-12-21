import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';

// Aparcar el i20 (docs/fase5.md, sección 5.3): siempre Gregor. Vista desde arriba de la calle del Bar Santi.
// ▲ adelante, ▼ marcha atrás, ◀ ▶ volante, A frena. 3 niveles con reloj hasta las 22:00 (unos 60 s).
// Cada roce resta y con 3 se acaba el nivel. Cuenta si queda recto, quieto y dentro de las líneas.
// init({ onEnd }) → onEnd({ kind: 'max', value: puntos, lines })

const CAR = { hw: 7, hl: 13 }; // medio ancho y medio largo del i20
const SECONDS = 60;

// ¿Se tocan el coche (rectángulo girado) y una caja? Separación de ejes con los 4 ejes posibles.
function hits(cx, cy, a, r) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  const rx = r.x + r.w / 2, ry = r.y + r.h / 2, dx = rx - cx, dy = ry - cy;
  const axes = [[1, 0], [0, 1], [ux, uy], [vx, vy]];
  return axes.every(([ax, ay]) => {
    const carR = CAR.hl * Math.abs(ux * ax + uy * ay) + CAR.hw * Math.abs(vx * ax + vy * ay);
    const boxR = (r.w / 2) * Math.abs(ax) + (r.h / 2) * Math.abs(ay);
    return Math.abs(dx * ax + dy * ay) <= carR + boxR;
  });
}
const corners = (cx, cy, a) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([s, t]) => [
  cx + Math.cos(a) * CAR.hl * s - Math.sin(a) * CAR.hw * t,
  cy + Math.sin(a) * CAR.hl * s + Math.cos(a) * CAR.hw * t,
]);

export default class I20Scene extends Phaser.Scene {
  constructor() { super('I20'); }

  init({ onEnd }) {
    this.onEnd = onEnd;
    this.level = 0;
    this.scores = [];
  }

  create() {
    this.T = data.modos.i20;
    this.cameras.main.setBackgroundColor('#3a3a46');
    this.world = this.add.container(0, 0);
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.hud2 = addText(this, 6, 15, '', COLORS.soft).setDepth(50);
    this.help = addText(this, W / 2, H - 13, this.T.ayuda, COLORS.soft).setOrigin(0.5, 0).setDepth(50);
    if (this.help.width > W - 8) this.help.setScale((W - 8) / this.help.width);
    this.startLevel();
  }

  // ---------- niveles ----------

  layout(n) {
    // la calle: acera arriba, carril de aparcar debajo, la calzada y acera abajo
    const top = 30, curb = top + Math.round((H - 60) * 0.28), road0 = curb + 34, bottom = H - 22;
    const obs = [];
    const car = (x, y, w, h, c) => obs.push({ x, y, w, h, kind: 'car', c });
    let slot, start, want;
    if (n === 0) {
      // en línea con cono: hueco amplio
      car(16, curb + 3, 60, 26, 0x5a7ab0); car(150, curb + 3, 56, 26, 0xb05a5a); car(250, curb + 3, 60, 26, 0x6a9a5a);
      slot = { x: 78, y: curb + 2, w: 70, h: 28 };
      obs.push({ x: 110, y: curb - 12, w: 8, h: 8, kind: 'cono' });
      obs.push({ x: 222, y: curb - 26, w: 24, h: 20, kind: 'cont' });
      start = { x: 40, y: road0 + 26, a: 0 };
      want = 0;
    } else if (n === 1) {
      // en batería, entre dos que aparcan fatal (se meten en el hueco)
      const sy = curb - 18;
      [20, 54, 88, 212, 246, 280].forEach((x, i) => car(x, sy + (i % 2) * 3, 26, 44, [0x5a7ab0, 0xb05a5a, 0x6a9a5a, 0x9a8a5a][i % 4]));
      car(122, sy + 2, 26, 44, 0xd0a040); // se mete por la izquierda
      car(178, sy - 1, 26, 44, 0x8a5ab0); // y otro por la derecha
      slot = { x: 150, y: sy, w: 30, h: 44 };
      obs.push({ x: 300, y: road0 + 50, w: 16, h: 22, kind: 'cont' });
      start = { x: 40, y: road0 + 30, a: 0 };
      want = Math.PI / 2;
    } else {
      // junto a la carpa: hueco mínimo
      obs.push({ x: 196, y: top - 10, w: 130, h: curb + 26 - top, kind: 'carpa' });
      car(20, curb + 3, 60, 26, 0x5a7ab0); car(132, curb + 3, 36, 26, 0xb05a5a);
      slot = { x: 82, y: curb + 2, w: 48, h: 28 };
      obs.push({ x: 170, y: curb + 6, w: 18, h: 20, kind: 'cont' });
      obs.push({ x: 60, y: curb - 14, w: 8, h: 8, kind: 'cono' });
      start = { x: 270, y: road0 + 26, a: Math.PI };
      want = 0;
    }
    // la acera de arriba no se puede pisar (sin contar como roce) ni los bordes
    const walls = [{ x: 0, y: 0, w: W, h: top + 4 + (n === 1 ? -22 : 0) }, { x: 0, y: bottom, w: W, h: 40 }, { x: -20, y: 0, w: 20, h: H }, { x: W, y: 0, w: 20, h: H }];
    return { top, curb, road0, bottom, obs, slot, start, want, walls };
  }

  startLevel() {
    const T = this.T, I = data.minijuegos.i20;
    this.world.removeAll(true);
    this.L = this.layout(this.level);
    this.drawStreet();
    const s = this.L.start;
    this.car = { x: s.x, y: s.y, a: s.a, v: 0, steer: 0 };
    this.carGfx = this.add.container(s.x, s.y, [this.drawCar()]).setDepth(20);
    this.world.add(this.carGfx);
    this.roces = 0;
    this.cool = 0;
    this.t = 0;
    this.still = 0;
    this.phase = 'intro';
    const pages = [fmt(T.nivel, { n: this.level + 1 }), T.niveles[this.level]];
    if (this.level === 0) pages.push(I.intro, `"${I.cono}"`);
    if (this.level === 2) pages.push(`FÉLIX: ${I.felixCarpa}`);
    this.showCard(pages, () => { this.phase = 'drive'; });
  }

  showCard(lines, cb) {
    const box = addBox(this, 16, H / 2 - 56, W - 32, 112).setDepth(60);
    const t = addText(this, W / 2, H / 2 - 46, lines.join('\n\n'), COLORS.ink).setOrigin(0.5, 0).setDepth(61)
      .setWordWrapWidth(W - 52, true).setAlign('center');
    const a = addText(this, W / 2, H / 2 + 42, 'A', COLORS.acc).setOrigin(0.5, 0).setDepth(61);
    this.card = { items: [box, t, a], cb };
  }

  drawStreet() {
    const L = this.L;
    const g = this.add.graphics();
    this.world.add(g);
    g.fillStyle(0xb9a98f).fillRect(0, 0, W, L.curb);
    for (let x = 0; x < W; x += 16) g.fillStyle(0xa69479).fillRect(x, 0, 1, L.curb);
    g.fillStyle(0x8a6a2f).fillRect(0, 0, W, L.top - 4);
    g.fillStyle(0xd8d2a8).fillRect(0, L.curb, W, 2);
    g.fillStyle(0x3a3a46).fillRect(0, L.curb + 2, W, L.bottom - L.curb - 2);
    for (let x = 4; x < W; x += 24) g.fillStyle(0xd8d2a8).fillRect(x, L.road0 + 34, 12, 2);
    g.fillStyle(0xb9a98f).fillRect(0, L.bottom, W, H - L.bottom);
    // las líneas del hueco
    const s = L.slot;
    g.lineStyle(2, 0xf4f4f4).strokeRect(s.x, s.y, s.w, s.h);
    g.fillStyle(0xffcf3f, 0.12).fillRect(s.x, s.y, s.w, s.h);
    L.obs.forEach((o) => {
      if (o.kind === 'car') {
        g.fillStyle(0x14101e).fillRoundedRect(o.x, o.y, o.w, o.h, 3);
        g.fillStyle(o.c).fillRoundedRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2, 3);
        const hor = o.w > o.h;
        g.fillStyle(0x1c2a3a);
        if (hor) g.fillRect(o.x + o.w * 0.3, o.y + 3, o.w * 0.35, o.h - 6); else g.fillRect(o.x + 3, o.y + o.h * 0.3, o.w - 6, o.h * 0.35);
      }
      if (o.kind === 'cont') { g.fillStyle(0x14101e).fillRect(o.x, o.y, o.w, o.h); g.fillStyle(0x2e7a3e).fillRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2); g.fillStyle(0x1f5a2c).fillRect(o.x + 1, o.y + 3, o.w - 2, 2); }
      if (o.kind === 'cono') { g.fillStyle(0x14101e).fillTriangle(o.x - 1, o.y + o.h, o.x + o.w + 1, o.y + o.h, o.x + o.w / 2, o.y - 3); g.fillStyle(0xff8c1a).fillTriangle(o.x, o.y + o.h - 1, o.x + o.w, o.y + o.h - 1, o.x + o.w / 2, o.y - 1); g.fillStyle(0xffffff).fillRect(o.x + 2, o.y + 3, o.w - 4, 2); }
      if (o.kind === 'carpa') {
        g.fillStyle(0x14101e).fillRect(o.x - 1, o.y, o.w + 2, o.h + 1);
        for (let x = 0; x < o.w; x += 10) g.fillStyle((x / 10) % 2 ? 0xd93b3b : 0xf4ead5).fillRect(o.x + x, o.y, Math.min(10, o.w - x), o.h);
      }
    });
  }

  drawCar() {
    // el i20 mira hacia +x: blanco, cristales azules, faros delante
    const g = this.add.graphics();
    const { hl, hw } = CAR;
    g.fillStyle(0x14101e).fillRoundedRect(-hl - 1, -hw - 1, hl * 2 + 2, hw * 2 + 2, 3);
    g.fillStyle(0xf4f6fa).fillRoundedRect(-hl, -hw, hl * 2, hw * 2, 3);
    g.fillStyle(0x7fa7d9).fillRect(hl - 11, -hw + 2, 4, hw * 2 - 4).fillRect(-hl + 4, -hw + 2, 3, hw * 2 - 4);
    g.fillStyle(0xdfe4ea).fillRect(-hl + 8, -hw + 2, 12, hw * 2 - 4);
    g.fillStyle(0xffe9a8).fillRect(hl - 2, -hw + 1, 2, 3).fillRect(hl - 2, hw - 4, 2, 3);
    g.fillStyle(0xd93b3b).fillRect(-hl, -hw + 1, 2, 3).fillRect(-hl, hw - 4, 2, 3);
    g.fillStyle(0xffffff).fillRect(-2, -hw + 2, 3, 1);
    return g;
  }

  // ---------- conducir ----------

  roce() {
    const I = data.minijuegos.i20;
    this.roces++;
    this.cool = 0.7;
    sfx.bump();
    this.cameras.main.shake(140, 0.008);
    const t = addText(this, this.car.x, this.car.y - 24, `GREGOR: ${I.roce[(this.roces - 1) % I.roce.length]}`, '#ff6b6b').setOrigin(0.5).setDepth(70);
    if (t.x - t.width / 2 < 2) t.x = t.width / 2 + 2;
    if (t.x + t.width / 2 > W - 2) t.x = W - 2 - t.width / 2;
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 700, duration: 600, onComplete: () => t.destroy() });
    if (this.roces >= 3) this.endLevel(false, this.T.tresRoces);
  }

  drive(dt) {
    const c = this.car;
    const up = input.held.up, down = input.held.down;
    const target = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
    c.steer = Phaser.Math.Linear(c.steer, target * 0.55, Math.min(1, dt * 8));
    if (input.holdA) c.v *= Math.max(0, 1 - dt * 6);
    else if (up) c.v = Math.min(55, c.v + 55 * dt);
    else if (down) c.v = Math.max(-35, c.v - 55 * dt);
    else c.v *= Math.max(0, 1 - dt * 2.2);
    if (Math.abs(c.v) < 0.5 && !up && !down) c.v = 0;
    const na = c.a + (c.v * Math.tan(c.steer) / 20) * dt;
    const nx = c.x + Math.cos(na) * c.v * dt, ny = c.y + Math.sin(na) * c.v * dt;
    this.cool = Math.max(0, this.cool - dt);
    const wall = this.L.walls.some((r) => hits(nx, ny, na, r));
    const obj = this.L.obs.find((r) => hits(nx, ny, na, r));
    if (wall || obj) {
      c.v = 0;
      if (obj && this.cool <= 0) this.roce();
      return;
    }
    c.x = nx; c.y = ny; c.a = na;
    this.carGfx.setPosition(c.x, c.y).setRotation(c.a);
    // ¿aparcado? quieto, dentro de las líneas y recto
    const s = this.L.slot;
    const inside = corners(c.x, c.y, c.a).every(([x, y]) => x >= s.x - 1 && x <= s.x + s.w + 1 && y >= s.y - 1 && y <= s.y + s.h + 1);
    const err = this.angErr();
    if (inside && c.v === 0 && err < 10) {
      this.still += dt;
      this.hud2.setText(this.T.rectoYa);
      if (this.still >= 1) this.endLevel(true);
    } else { this.still = 0; this.hud2.setText(fmt(this.T.roces, { n: this.roces })); }
  }

  // grados que le faltan para estar recto (da igual hacia qué lado mire)
  angErr() {
    let d = Math.abs(Phaser.Math.Angle.Wrap(this.car.a - this.L.want)) * (180 / Math.PI);
    if (d > 90) d = 180 - d;
    return d;
  }

  endLevel(ok, why) {
    if (this.phase !== 'drive') return;
    this.phase = 'done';
    const I = data.minijuegos.i20, T = this.T;
    let pts = 0;
    if (ok) {
      const left = Math.max(0, SECONDS - this.t);
      const recto = Math.round(20 * (1 - this.angErr() / 10));
      pts = Math.max(0, Math.round(left) + recto - this.roces * 10);
      sfx.fanfare();
    } else sfx.bump();
    this.scores.push(pts);
    this.showCard([ok ? `GREGOR: ${I.perfecto}` : why, fmt(T.puntosNivel, { n: this.level + 1, p: pts })], () => {
      this.level++;
      if (this.level < 3) { this.startLevel(); return; }
      const total = this.scores.reduce((a, b) => a + b, 0);
      const cb = this.onEnd;
      this.scene.stop();
      cb({ kind: 'max', value: total, win: this.scores.every((p) => p > 0), lines: [...this.scores.map((p, i) => fmt(T.puntosNivel, { n: i + 1, p })), fmt(T.total, { n: total })] });
    });
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (this.card) {
      if (input.a) {
        input.consume();
        sfx.confirm();
        this.card.items.forEach((o) => o.destroy());
        const cb = this.card.cb;
        this.card = null;
        cb();
      }
      return;
    }
    if (this.phase !== 'drive') return;
    this.t += dt;
    const m = Math.min(60, Math.floor((this.t / SECONDS) * 60));
    this.hud.setText(`${fmt(this.T.nivel, { n: this.level + 1 })}`);
    this.hudR.setText(m >= 60 ? '22:00' : `21:${String(m).padStart(2, '0')}`).setColor(this.t > SECONDS - 10 ? '#ff6b6b' : COLORS.ink);
    if (this.t >= SECONDS) { this.endLevel(false, this.T.tiempo); return; }
    this.drive(dt);
  }
}
