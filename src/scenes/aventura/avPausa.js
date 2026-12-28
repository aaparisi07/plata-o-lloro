// Pausa de los minijuegos de la Aventura (la mochila del avión y el talaiot), como la de la Noche
// (src/systems/pausa.js en main): B la abre, encima del juego, con SEGUIR y las opciones que dé la escena.
// Uso: this.pausa = new AvPausa(this, { opciones: [[texto, fn, seguro?], ...] });
//      en update(): if (this.pausa.update()) return;   abrir: this.pausa.open()
// Una opción con 'seguro' (texto) pide confirmación antes. Los textos, en ui_aventura.json > pausa.
// Y finalAv(scene, lineas, onSeguir): la pantalla del final, que ignora la A durante 1 s.
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H } from '../../systems/dialog.js';
import { U } from './avui.js';
import { kbox, kt, KC } from './kit.js';

export class AvPausa {
  constructor(scene, { opciones = [], alCambiar = null } = {}) {
    this.sc = scene;
    this.opciones = opciones;
    this.alCambiar = alCambiar; // avisa al abrirse (true) y al cerrarse (false): para parar el reloj
    this.box = null;
  }

  get isOpen() { return !!this.box; }

  open() {
    const P = U.pausa;
    const opts = [[P.seguir, () => this.close()]];
    for (const [t, fn, seguro] of this.opciones) {
      opts.push([t, seguro ? () => this.show(seguro, [[P.no, () => this.close()], [P.si, () => { this.close(); fn(); }]]) : () => { this.close(); fn(); }]);
    }
    input.consume();
    this.alCambiar?.(true);
    this.show(P.titulo, opts);
    sfx.page();
  }

  show(title, opts) {
    this.box?.destroy();
    this.opts = opts;
    this.sel = 0;
    const sc = this.sc, w = 236, x = (W - w) / 2;
    const t = kt(sc, W / 2, 0, title, KC.acc).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 32, true);
    // el texto, 4 px por debajo de la cenefa de arriba (si no, la primera línea la toca)
    const h = t.height + 38 + opts.length * 18, y = Math.round((H - h) / 2);
    t.setY(y + 18);
    const fondo = sc.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0);
    const caja = kbox(sc, x, y, w, h);
    this.rows = opts.map(([label], i) => kt(sc, x + 30, y + t.height + 28 + i * 18, label));
    this.cur = sc.add.image(x + 14, 0, 'kit_cursor').setOrigin(0, 0);
    this.y0 = y + t.height + 26;
    this.box = sc.add.container(0, 0, [fondo, caja, t, ...this.rows, this.cur]).setScrollFactor(0).setDepth(20000);
    this.paint();
    input.quieta();
  }

  paint() {
    this.rows.forEach((r, i) => r.setColor(i === this.sel ? KC.acc : KC.ink));
    this.cur.setY(this.y0 + this.sel * 18);
  }

  close() {
    this.box?.destroy();
    this.box = null;
    this.alCambiar?.(false);
  }

  // true si está abierta (el juego se queda quieto)
  update() {
    if (!this.box) return false;
    const n = this.opts.length;
    const d = input.dir;
    // QA final: izquierda/derecha también mueven (en interiores y gimnasios se buscaba con las flechas de lado)
    if (d) { input.consume(); this.sel = (this.sel + (d === 'down' || d === 'right' ? 1 : n - 1)) % n; sfx.cursor(); this.paint(); return true; }
    if (input.b) { input.consume(); sfx.cursor(); this.close(); return true; }
    if (!input.a) return true;
    input.consume();
    sfx.confirm();
    this.opts[this.sel][1]();
    return true;
  }
}

// la pantalla del final de un minijuego: el resultado en grande y "A: seguir". La A no cuenta durante 1 s, para que
// machacándola no te saltes lo que ha pasado. Devuelve una promesa que se cumple al pulsar A.
export function finalAv(scene, titulo, lineas = [], color = KC.acc) {
  return new Promise((res) => {
    const P = U.pausa, w = 260, x = (W - w) / 2;
    const t = kt(scene, W / 2, 0, titulo, color).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 32, true).setScale(1.25);
    const cuerpo = kt(scene, W / 2, 0, lineas.join('\n'), KC.ink).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 32, true);
    const pie = kt(scene, W / 2, 0, P.finalA, KC.soft).setOrigin(0.5, 0);
    const h = 24 + t.height * 1.25 + (lineas.length ? cuerpo.height + 12 : 0) + 30, y = Math.round((H - h) / 2);
    t.setY(y + 14); cuerpo.setY(y + 22 + t.height * 1.25); pie.setY(y + h - 22).setVisible(false);
    const caja = kbox(scene, x, y, w, h);
    const fondo = scene.add.rectangle(0, 0, W, H, 0x000000, 0.45).setOrigin(0);
    const c = scene.add.container(0, 0, [fondo, caja, t, cuerpo, pie]).setScrollFactor(0).setDepth(20000);
    scene.pantallaFinal = titulo; // (para las pruebas)
    input.consume();
    input.final();
    scene.time.delayedCall(1000, () => pie.setVisible(true));
    const ev = scene.events;
    const mira = () => {
      if (!input.a) return;
      input.consume();
      sfx.confirm();
      ev.off('update', mira);
      c.destroy();
      scene.pantallaFinal = null;
      res();
    };
    ev.on('update', mira);
  });
}
