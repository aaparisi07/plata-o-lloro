// Globos de cómic encima de quien habla (docs/fase4.md, sección 5b), para el truc, el futbolín, Las Rondas
// y las conversaciones al andar.
// - Cantos y decisiones: globo grande que espera a A (wait: 'a') o un rato si es entre máquinas (wait: ms).
//   Mientras está, el juego se para (blocking).
// - Piques y comentarios: globo pequeño que no para el juego y se va a los 2 s.
// - Consejos: globo pequeño que se queda hasta que el jugador decide (wait: 'sticky').
// Salen en cadena: uno detrás de otro, nunca dos a la vez.
// place(item, w, h) lo pone la escena: devuelve { x, y, tx, ty } (esquina del globo y punta de la colita),
// para que no tape las cartas ni los marcadores.
import { addText } from './dialog.js';

const INK = '#14101e';

// textos que la fuente no tiene (emojis) y se dibujan en píxeles: # borde, s piel, d raya, b manga
const ICONS = {
  '🙏': [
    '....###....',
    '...#sds#...',
    '...#sds#...',
    '...#sds#...',
    '..#ssdss#..',
    '..#ssdss#..',
    '.#sssdsss#.',
    '.#sssdsss#.',
    '.#sssdsss#.',
    '#ssssdssss#',
    '#bbbb#bbbb#',
    '#bbbb#bbbb#',
    '###########',
  ],
};
const ICON_COL = { '#': 0x14101e, s: 0xf2c28b, d: 0xb07a4a, b: 0x3d6fd6 };

function iconGraphics(sc, rows, k = 2) {
  const g = sc.add.graphics();
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ICON_COL[ch] !== undefined) g.fillStyle(ICON_COL[ch]).fillRect(x * k, y * k, k, k); }));
  g.width = rows[0].length * k; g.height = rows.length * k;
  return g;
}

export class Bubbles {
  constructor(scene, { depth = 8000, place, scroll = false } = {}) {
    this.scene = scene;
    this.depth = depth;
    this.place = place;
    this.scroll = scroll; // true: se mueve con la cámara (en el mapa)
    this.queue = [];
    this.cur = null;
  }

  // who: a quién se pega (lo entiende place); text: lo que dice; opts: { big, wait, name, maxW }
  say(who, text, opts = {}) {
    const big = !!opts.big;
    const wait = opts.wait ?? (big ? 'a' : 2000);
    this.queue.push({ who, text, big, wait, name: opts.name || null, maxW: opts.maxW || (big ? 150 : 128) });
  }

  // ¿hay que parar el juego? (un globo grande en pantalla o esperando)
  get blocking() {
    return (this.cur && this.cur.big) || this.queue.some((q) => q.big);
  }

  get busy() { return !!this.cur || this.queue.length > 0; }

  // ¿el globo de ahora espera a A?
  get waitingA() { return !!this.cur && this.cur.wait === 'a'; }

  // A: se quita el globo grande que espera
  dismiss() {
    if (this.waitingA) this.hide();
  }

  // A con un globo grande con tiempo: se adelanta
  skip() {
    if (this.cur && this.cur.big) this.hide();
  }

  // el consejo se va cuando el jugador decide
  clearSticky() {
    if (this.cur && this.cur.wait === 'sticky') this.hide();
    this.queue = this.queue.filter((q) => q.wait !== 'sticky');
  }

  clear() {
    this.queue = [];
    this.hide();
  }

  // para tapar los globos un momento (con el historial abierto, por ejemplo)
  setHidden(v) {
    this.hidden = !!v;
    if (this.cur) this.cur.obj.setVisible(!this.hidden);
  }

  hide() {
    if (this.cur) this.cur.obj.destroy();
    this.cur = null;
  }

  update(time) {
    // un canto o una apuesta no espera a que se vaya un consejo (si no, la mesa se quedaba parada)
    if (this.cur && this.cur.wait === 'sticky' && this.queue.some((q) => q.big)) this.hide();
    if (this.cur) {
      const c = this.cur;
      if (typeof c.wait === 'number' && time - c.t0 >= c.wait) this.hide();
      else { if (c.follow) this.position(c); return; }
    }
    const next = this.queue.shift();
    if (!next) return;
    this.show(next, time);
  }

  show(item, time) {
    const sc = this.scene;
    const pad = item.big ? 5 : 4;
    const icon = ICONS[item.text.trim()];
    const body = icon ? iconGraphics(sc, icon)
      : addText(sc, 0, 0, item.text, INK).setShadow(0, 0, INK, 0).setWordWrapWidth(item.maxW - pad * 2, true).setLineSpacing(2);
    let nameT = null;
    if (item.name) nameT = addText(sc, 0, 0, item.name, '#7a3e9a').setShadow(0, 0, INK, 0);
    const w = Math.max(body.width, nameT ? nameT.width : 0) + pad * 2;
    const h = body.height + pad * 2 + (nameT ? 10 : 0);
    const obj = sc.add.container(0, 0).setDepth(this.depth);
    if (!this.scroll) obj.setScrollFactor(0);
    const g = sc.add.graphics();
    obj.add([g, body]);
    if (nameT) { nameT.setPosition(pad, pad); obj.add(nameT); }
    body.setPosition(pad, pad + (nameT ? 10 : 0));
    item.obj = obj; item.g = g; item.w = w; item.h = h; item.t0 = time;
    item.follow = typeof this.place === 'function' && item.who && typeof item.who === 'object' && item.who.follow;
    this.cur = item;
    obj.setVisible(!this.hidden);
    this.position(item);
  }

  position(item) {
    const { w, h, g } = item;
    const p = this.place(item, w, h);
    item.obj.setPosition(Math.round(p.x), Math.round(p.y));
    // globo blanco con borde oscuro y colita hacia quien habla
    g.clear();
    g.fillStyle(0x14101e).fillRoundedRect(-1, -1, w + 2, h + 2, 4);
    g.fillStyle(item.big ? 0xffffff : 0xf4ead5).fillRoundedRect(0, 0, w, h, 3);
    if (p.tx !== undefined) {
      const tx = p.tx - p.x, ty = p.ty - p.y;
      // la base de la colita, en el borde del globo más cercano a la punta
      const bx = Math.max(6, Math.min(w - 6, tx)), by = Math.max(6, Math.min(h - 6, ty));
      let a, b;
      if (ty >= h) { a = [bx - 4, h - 1]; b = [bx + 4, h - 1]; } else if (ty <= 0) { a = [bx - 4, 1]; b = [bx + 4, 1]; } else if (tx <= 0) { a = [1, by - 4]; b = [1, by + 4]; } else { a = [w - 1, by - 4]; b = [w - 1, by + 4]; }
      g.fillStyle(0x14101e).fillTriangle(a[0], a[1], b[0], b[1], tx, ty);
      g.fillStyle(item.big ? 0xffffff : 0xf4ead5).fillTriangle(a[0] + (a[0] === b[0] ? 0 : 1), a[1] + (a[1] === b[1] ? 0 : 1), b[0] - (a[0] === b[0] ? 0 : 1), b[1] - (a[1] === b[1] ? 0 : 1),
        tx + Math.sign(bx - tx) * 1, ty + Math.sign(by - ty) * 1);
    }
  }
}
