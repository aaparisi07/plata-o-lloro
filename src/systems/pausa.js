// Menú de pausa de todos los minijuegos: se abre con B, con Esc o con el botón de pausa, encima del juego.
// Opciones: seguir, historial (si la escena lo tiene) y salir, que pide confirmación.
// Uso: this.pausa = new Pausa(this, { historial, salir, noche, mapa, boton: { x, y } });
//      noche: dentro de LA NOCHE, salir es perder el reto; mapa: salir devuelve al mapa (los textos cambian)
//      acciones: () => [[texto, alElegir]], cosas que cierran la pausa y se hacen (saltar una fase)
//      opciones: [[() => texto, alElegir]], ajustes que se cambian sin cerrar la pausa
//      boton: además, un botón de pausa en la pantalla (donde B hace otra cosa o no se ve, con el teclado del móvil)
//      en update(): if (this.pausa.update()) return;   abrir: this.pausa.open()
import { data } from '../data/index.js';
import { input } from './input.js';
import { sfx } from './sfx.js';
import { save } from './save.js';
import { fmt } from './battle.js';
import { W, H, addText, drawBox, COLORS } from './dialog.js';

// el ajuste «Acelerar solo» del Gran Premi y del i20: para conducir con una mano
export const opcionSolo = () => [[() => fmt(data.modos.pausa.gasSolo, { v: save.si('gasSolo') ? data.audio.ui.si : data.audio.ui.no }), () => save.cambia('gasSolo')]];

export class Pausa {
  constructor(scene, { historial = null, salir = null, noche = false, mapa = false, boton = null, alCambiar = null, opciones = [], acciones = null } = {}) {
    this.acciones = acciones;
    this.sc = scene;
    this.salir = salir;
    this.opciones = opciones;
    this.noche = noche;
    this.mapa = mapa;
    this.historial = historial;
    this.alCambiar = alCambiar; // avisa al abrirse (true) y al cerrarse (false)
    this.box = null;
    this.boton = null;
    if (boton) {
      const { x, y } = boton;
      const g = scene.add.graphics().setScrollFactor(0).setDepth(19000);
      g.fillStyle(0x14101e, 0.85).fillRoundedRect(x, y, 20, 18, 3).fillStyle(0xf4ead5).fillRect(x + 6, y + 5, 3, 8).fillRect(x + 11, y + 5, 3, 8);
      this.boton = { x: x - 6, y: y - 6, w: 32, h: 30, g };
    }
  }

  get isOpen() { return !!this.box; }

  open() {
    const T = data.modos.pausa;
    const opts = [[T.seguir, () => this.close()]];
    (this.acciones?.() || []).forEach(([texto, hacer]) => opts.push([texto, () => { this.close(); hacer(); }]));
    this.opciones.forEach(([texto, hacer]) => opts.push([texto, () => { hacer(); this.paint(); }]));
    if (this.historial) opts.push([T.historial, () => { this.close(); this.historial(); }]);
    if (this.salir) {
      opts.push([this.noche ? T.salirNoche : this.mapa ? T.salirMapa : T.salir,
        () => this.show(this.noche ? T.seguroNoche : T.seguro, [[T.no, () => this.close()], [T.si, () => { this.close(); this.salir(); }]])]);
    }
    input.consume();
    this.alCambiar?.(true);
    this.show(T.titulo, opts);
    sfx.page();
  }

  show(title, opts) {
    this.box?.destroy();
    this.opts = opts;
    this.sel = 0;
    const sc = this.sc, w = 200;
    const t = addText(sc, W / 2, 0, title, COLORS.acc).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 20, true);
    const h = t.height + 26 + opts.length * 18, y = Math.round((H - h) / 2), x = (W - w) / 2;
    t.setY(y + 10);
    const g = drawBox(sc.add.graphics().fillStyle(0x000000, 0.55).fillRect(0, 0, W, H), x, y, w, h);
    this.rows = opts.map(([label], i) => addText(sc, x + 16, y + t.height + 22 + i * 18, ''));
    this.rects = opts.map((_, i) => ({ x, y: y + t.height + 17 + i * 18, w, h: 18 }));
    // fijo en la pantalla aunque la cámara se mueva (el Gran Premi, las paradas del bus)
    [g, t, ...this.rows].forEach((o) => o.setScrollFactor(0));
    this.box = sc.add.container(0, 0, [g, t, ...this.rows]).setScrollFactor(0).setDepth(20000);
    this.paint();
    input.quieta();
  }

  paint() { this.rows.forEach((r, i) => r.setText(`${i === this.sel ? '▶' : ' '} ${typeof this.opts[i][0] === 'function' ? this.opts[i][0]() : this.opts[i][0]}`).setColor(i === this.sel ? COLORS.acc : COLORS.ink)); }

  close() {
    this.box?.destroy();
    this.box = null;
    this.alCambiar?.(false);
  }

  // true si está abierto (el juego se queda quieto)
  update() {
    if (!this.box) {
      const b = this.boton;
      if (!(b && (input.esc || input.tocado(b.x, b.y, b.w, b.h)))) return false;
      this.open();
      return true;
    }
    const n = this.opts.length;
    if (input.dir === 'up' || input.dir === 'down') { this.sel = (this.sel + (input.dir === 'down' ? 1 : n - 1)) % n; sfx.cursor(); this.paint(); }
    if (input.b) { input.consume(); sfx.cursor(); this.close(); return true; }
    if (!input.a) return true;
    if (input.aTap) { // tocar una opción es elegirla
      const k = this.rects.findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
      if (k < 0) { input.consume(); return true; }
      this.sel = k;
    }
    input.consume();
    sfx.confirm();
    this.opts[this.sel][1]();
    return true;
  }
}
