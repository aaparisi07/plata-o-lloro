// Menú de pausa de los minijuegos de mesa (truc, Las Rondas, futbolín...): se abre con B, encima del juego.
// Opciones: seguir, historial (si la escena lo tiene) y salir al menú, que pide confirmación.
// Uso: this.pausa = new Pausa(this, { historial: () => {...} | null, salir: () => {...} | null });
//      en update(): if (this.pausa.update()) return;   abrir: this.pausa.open()
import { data } from '../data/index.js';
import { input } from './input.js';
import { sfx } from './sfx.js';
import { W, H, addText, drawBox, COLORS } from './dialog.js';

export class Pausa {
  constructor(scene, { historial = null, salir = null } = {}) {
    this.sc = scene;
    this.salir = salir;
    this.historial = historial;
    this.box = null;
  }

  get isOpen() { return !!this.box; }

  open() {
    const T = data.modos.pausa;
    const opts = [[T.seguir, () => this.close()]];
    if (this.historial) opts.push([T.historial, () => { this.close(); this.historial(); }]);
    if (this.salir) opts.push([T.salir, () => this.show(T.seguro, [[T.no, () => this.close()], [T.si, () => { this.close(); this.salir(); }]])]);
    this.show(T.titulo, opts);
    sfx.page();
  }

  show(title, opts) {
    this.close();
    this.opts = opts;
    this.sel = 0;
    const sc = this.sc, w = 200;
    const t = addText(sc, W / 2, 0, title, COLORS.acc).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 20, true);
    const h = t.height + 26 + opts.length * 18, y = Math.round((H - h) / 2), x = (W - w) / 2;
    t.setY(y + 10);
    const g = drawBox(sc.add.graphics().fillStyle(0x000000, 0.55).fillRect(0, 0, W, H), x, y, w, h);
    this.rows = opts.map(([label], i) => addText(sc, x + 16, y + t.height + 22 + i * 18, label));
    this.box = sc.add.container(0, 0, [g, t, ...this.rows]).setDepth(20000);
    this.paint();
  }

  paint() { this.rows.forEach((r, i) => r.setText(`${i === this.sel ? '▶' : ' '} ${this.opts[i][0]}`).setColor(i === this.sel ? COLORS.acc : COLORS.ink)); }

  close() {
    this.box?.destroy();
    this.box = null;
  }

  // true si está abierto (el juego se queda quieto)
  update() {
    if (!this.box) return false;
    const n = this.opts.length;
    if (input.dir === 'up' || input.dir === 'down') { this.sel = (this.sel + (input.dir === 'down' ? 1 : n - 1)) % n; sfx.cursor(); this.paint(); }
    if (input.b) { input.consume(); sfx.cursor(); this.close(); } else if (input.a) { input.consume(); sfx.confirm(); this.opts[this.sel][1](); }
    return true;
  }
}
