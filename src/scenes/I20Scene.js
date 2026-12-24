import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, addBox, COLORS, pie } from '../systems/dialog.js';
import { save } from '../systems/save.js';
import { Pausa } from '../systems/pausa.js';
import { hiRes, loadMini, mk, pic } from '../systems/minigfx.js';

// Aparcar el i20 (docs/fase5.md, sección 5.3): siempre Gregor. Vista desde arriba de la calle del Bar Santi.
// ▲ adelante, ▼ marcha atrás, ◀ ▶ volante, A frena. 3 niveles con reloj hasta las 22:00 (unos 60 s).
// Cada roce resta y con 3 se acaba el nivel. Cuenta si queda recto, quieto y dentro de las líneas.
// init({ onEnd }) → onEnd({ kind: 'max', value: puntos, lines })

const CAR = data.graficos.i20.coche; // medio ancho (hw) y medio largo (hl) de los coches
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

  init({ onEnd, onExit }) {
    this.onExit = onExit;
    this.onEnd = onEnd;
    this.level = 0;
    this.scores = [];
  }

  preload() { loadMini(this, 'i20'); }

  create() {
    hiRes(this);
    this.G = data.graficos.i20;
    this.T = data.modos.i20;
    this.cameras.main.setBackgroundColor('#3a3a46');
    this.world = this.add.container(0, 0);
    this.add.rectangle(0, 0, W, 26, 0x14101e, 0.65).setOrigin(0).setDepth(49);
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.hud2 = addText(this, 6, 15, '', COLORS.soft).setDepth(50);
    this.help = pie(this, this.T.ayuda);
    this.pausa = new Pausa(this, { salir: this.onExit ? () => { this.scene.stop(); this.onExit(); } : null });
    input.diagonales(true);
    this.events.once('shutdown', () => input.diagonales(false));
    this.startLevel();
  }

  // ---------- niveles ----------

  layout(n) {
    // la calle: acera arriba, carril de aparcar debajo, la calzada y acera abajo (niveles en graficos.json > i20)
    const N = this.G.niveles[n];
    const top = 30, curb = top + Math.round((H - 60) * 0.28), road0 = curb + this.G.carril, bottom = H - this.help.alto - 5;
    const hw = CAR.hw + 0.5, hl = CAR.hl;
    const obs = N.coches.map(([x, y, c]) => (N.bateria ? { x, y: curb + y, w: hw * 2, h: hl * 2, kind: 'car', c } : { x, y: curb + y, w: hl * 2, h: hw * 2, kind: 'car', c }));
    N.cosas.forEach((o) => obs.push({ ...o, y: curb + o.y, kind: 'pic' }));
    if (N.carpa) obs.push({ x: N.carpa, y: top - 10, w: W - N.carpa + 10, h: curb + 26 - top, kind: 'carpa' });
    const slot = { ...N.hueco, y: curb + N.hueco.y };
    const start = { x: N.inicio.x, y: curb + N.inicio.y, a: Phaser.Math.DegToRad(N.inicio.a) };
    const want = Phaser.Math.DegToRad(N.recto);
    // los árboles y las farolas de la acera están pegados a la pared: no estorban
    const walls = [{ x: 0, y: 0, w: W, h: top + 4 + (N.bateria ? -22 : 0) }, { x: 0, y: bottom, w: W, h: 40 }, { x: -20, y: 0, w: 20, h: H }, { x: W, y: 0, w: 20, h: H }];
    return { top, curb, road0, bottom, obs, slot, start, want, walls, plazas: N.plazas };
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
    this.antes = undefined;
    this.still = 0;
    this.phase = 'intro';
    const pages = [fmt(T.nivel, { n: this.level + 1 }), T.niveles[this.level]];
    if (this.level === 0 && !save.prefs.i20Visto) { pages.push(I.intro, `"${I.cono}"`, T.diagonal); save.pref('i20Visto', true); }
    if (this.level === 2) pages.push(`FÉLIX: ${I.felixCarpa}`);
    this.showCard(pages, () => { this.phase = 'drive'; });
  }

  showCard(lines, cb) {
    const t = addText(this, W / 2, 0, lines.join('\n\n'), COLORS.ink).setOrigin(0.5, 0).setDepth(61)
      .setWordWrapWidth(W - 52, true).setAlign('center');
    const h = Math.max(100, t.height + 32), y = Math.round((H - h) / 2);
    t.setY(y + 10);
    const box = addBox(this, 16, y, W - 32, h).setDepth(60);
    const a = addText(this, W / 2, y + h - 15, 'A', COLORS.acc).setOrigin(0.5, 0).setDepth(61);
    const art = this.add.image(W - 40, y, 'objetos/i20').setOrigin(0.5, 0.7).setScale(1.6).setDepth(62);
    this.card = { items: [box, t, a, art], cb };
  }

  drawStreet() {
    const L = this.L, G = this.G;
    const put = (o) => { this.world.add(o); return o; };
    // el suelo: acera, bordillo y asfalto, con recortes de calle.png
    const tex = this.textures.get(mk('i20/calle'));
    Object.entries(G.calle).forEach(([k, r]) => { if (!tex.has(k)) tex.add(k, 0, ...r); });
    const fill = (k, y0, y1) => {
      const [, , w, h] = G.calle[k];
      for (let y = y0; y < y1; y += h) {
        for (let x = 0; x < W; x += w) {
          const im = put(this.add.image(x, y, mk('i20/calle'), k).setOrigin(0, 0));
          if (y + h > y1) im.setCrop(0, 0, w, y1 - y);
        }
      }
    };
    fill('asfalto', L.curb, L.bottom);
    fill('acera', 0, L.curb - 7);
    fill('bordillo', L.curb - 7, L.curb);
    fill('acera', L.bottom, H);
    const deco = (p, x, y, w) => { const im = put(pic(this, x, y, `i20/${p}`)); im.setScale(w / im.width); };
    if (!L.plazas.length) {
      G.arboles.forEach((x) => deco('alcorque', x, L.top + 1, 26));
      G.farolas.forEach((x, i) => deco(i % 2 ? 'farola_base' : 'bolardo', x, L.top + 2, 13));
    }
    const g = put(this.add.graphics());
    for (let x = 4; x < W; x += 24) g.fillStyle(0xd8d2a8).fillRect(x, L.road0 + 40, 12, 2);
    // el hueco: líneas blancas y un poco de luz
    const s = L.slot;
    if (L.plazas.length) {
      // en batería: plaza.png (sus líneas son transparentes: se ven blancas por el rectángulo de debajo)
      const [px, py, pw, ph] = G.plaza;
      const sc = s.w / pw, sy = s.h / ph;
      L.plazas.forEach((x) => {
        g.fillStyle(0xf4f4f4).fillRect(x - 2, s.y - 1, s.w + 4, s.h + 2);
        put(pic(this, x - px * sc, s.y - py * sy, 'i20/plaza').setOrigin(0, 0).setScale(sc, sy).setCrop(px - 2, py - 1, pw + 4, ph + 2));
      });
    } else g.lineStyle(2, 0xf4f4f4).strokeRect(s.x, s.y, s.w, s.h);
    put(this.add.rectangle(s.x, s.y, s.w, s.h, 0xffcf3f, 0.22).setOrigin(0));
    const c = put(this.add.graphics());
    L.obs.forEach((o) => {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      if (o.kind === 'car') put(this.carPic(cx, cy, o.c)).setAngle(o.w > o.h ? 90 : 0);
      if (o.kind === 'pic') {
        c.fillStyle(0x000000, 0.25).fillEllipse(cx, o.y + o.h, o.w, 5);
        put(pic(this, cx, cy, `i20/${o.g}`)).setDisplaySize(o.w, o.h);
      }
      if (o.kind === 'carpa') {
        c.fillStyle(0x14101e).fillRect(o.x - 1, o.y, o.w + 2, o.h + 1);
        for (let x = 0; x < o.w; x += 10) c.fillStyle((x / 10) % 2 ? 0xd93b3b : 0xf4ead5).fillRect(o.x + x, o.y, Math.min(10, o.w - x), o.h);
      }
    });
  }

  // un coche visto desde arriba, con el morro hacia arriba y todos a la misma talla
  carPic(x, y, c) { return pic(this, x, y, `i20/coche_${c}`, (CAR.hl * 2) / CAR.alto); }

  // el i20 mira hacia +x: el coche visto desde arriba, pintado de su celeste
  drawCar() { return this.carPic(0, 0, 'blanco').setAngle(90).setTint(Number(this.G.tinte)); }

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
    const na = c.a + (c.v * Math.tan(c.steer) / CAR.batalla) * dt;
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
    input.final();
    this.showCard([ok ? `GREGOR: ${I.perfecto}` : why, fmt(T.puntosNivel, { n: this.level + 1, p: pts })], () => {
      this.level++;
      if (this.level < 3) { this.startLevel(); return; }
      const total = this.scores.reduce((a, b) => a + b, 0);
      const cb = this.onEnd;
      this.scene.stop();
      cb({ kind: 'max', value: total, win: this.scores.every((p) => p > 0), lines: [...this.scores.map((p, i) => fmt(T.puntosNivel, { n: i + 1, p })), fmt(T.total, { n: total })] });
    });
  }

  update() {
    // el reloj va con la hora de verdad: en un móvil a tirones (o recién vuelto a la pestaña) no se queda parado
    const ahora = performance.now(), real = Math.min(1, (ahora - (this.antes ?? ahora)) / 1000);
    this.antes = ahora;
    if (this.pausa.update()) return;
    if (input.b) { input.consume(); this.pausa.open(); return; }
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
    this.t += real;
    const m = Math.min(60, Math.floor((this.t / SECONDS) * 60));
    this.hud.setText(`${fmt(this.T.nivel, { n: this.level + 1 })}`);
    this.hudR.setText(m >= 60 ? '22:00' : `21:${String(m).padStart(2, '0')}`).setColor(this.t > SECONDS - 10 ? '#ff6b6b' : COLORS.ink);
    if (this.t >= SECONDS) { this.endLevel(false, this.T.tiempo); return; }
    for (let r = Math.min(real, 0.25); r > 0 && this.phase === 'drive'; r -= 0.05) this.drive(Math.min(r, 0.05));
  }
}
