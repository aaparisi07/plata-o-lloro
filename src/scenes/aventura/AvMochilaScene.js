import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText } from '../../systems/dialog.js';
import { AV } from '../../data/aventura.js';
import { U, tx, cargarGrupos, PARA_TODO } from './avui.js';
import { kbox, kt, KC } from './kit.js';
import { AvPausa, finalAv } from './avPausa.js';

// "Que no te cobren la maleta" (docs/aventura-viajes.md, la vuelta de Breslavia): meter las cosas del viaje en la
// mochila de mano (una rejilla de 5×4, "40 × 30 × 20") antes de que se acabe el tiempo, una pieza detrás de otra,
// como en el Tetris pero sin caer: cruceta para moverla y A para meterla. Debajo de la mochila hay dos botones,
// GIRAR y BOLSA DE VACÍO (se tocan, o se baja hasta ellos con la cruceta): las bolsas de Alvarito (si hablaste con él)
// encogen la pieza que tienes a la mitad. B es la pausa (seguir o rendirse), como en los minijuegos de la Noche, y la
// pantalla del final ignora la A durante 1 s. Devuelve { ok } por onClose.
// Las piezas, el tamaño y el tiempo están en reglas_aventura.json > mochila.
export const giro = (cells) => {
  // 90°: (x, y) → (alto-1-y, x), normalizado a la esquina
  const h = Math.max(...cells.map(([, y]) => y)) + 1;
  return cells.map(([x, y]) => [h - 1 - y, x]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
// la mitad de una pieza: se queda con las casillas de la primera mitad de sus filas (o columnas) más largas
export const mitad = (cells) => {
  const w = Math.max(...cells.map(([x]) => x)) + 1, h = Math.max(...cells.map(([, y]) => y)) + 1;
  const n = Math.max(1, Math.ceil(cells.length / 2));
  const orden = [...cells].sort(w >= h ? (a, b) => a[0] - b[0] || a[1] - b[1] : (a, b) => a[1] - b[1] || a[0] - b[0]);
  return orden.slice(0, n);
};
export const cabe = (grid, cells, px, py, cw, ch) => cells.every(([x, y]) => px + x >= 0 && py + y >= 0 && px + x < cw && py + y < ch && !grid[py + y][px + x]);

export default class AvMochilaScene extends Phaser.Scene {
  constructor() { super('AvMochila'); }

  preload() { cargarGrupos(this, PARA_TODO); }
  init(d) {
    this.d = d || {};
    const R = AV.reglas.mochila;
    this.R = R;
    this.cw = R.ancho; this.ch = R.alto;
    this.grid = Array.from({ length: this.ch }, () => Array(this.cw).fill(null));
    this.piezas = R.piezas.map((p) => ({ ...p, cells: p.cells.map((c) => [...c]) }));
    this.i = 0; this.px = 0; this.py = 0;
    this.bolsas = this.d.bolsas || 0;
    this.tiempo = R.segundos;
    this.barra = null; // null (en la mochila), 'girar' o 'bolsa' (los botones de abajo)
    this.fin = false;
    this.pausada = false;
  }

  create() {
    const M = U.viajes.mochila;
    this.add.rectangle(0, 0, W, H, 0x1d2a44).setOrigin(0);
    kbox(this, 6, 4, W - 12, 26);
    kt(this, 16, 12, M.titulo, KC.acc);
    this.cs = Math.min(36, Math.floor((W - 40) / this.cw), Math.floor((H - 190) / this.ch));
    this.ox = Math.floor((W - this.cw * this.cs) / 2);
    this.oy = 74;
    // la mochila: la tela por detrás y el medidor
    const g = this.add.graphics();
    g.fillStyle(0x3d5a3a).fillRoundedRect(this.ox - 10, this.oy - 12, this.cw * this.cs + 20, this.ch * this.cs + 22, 10);
    g.lineStyle(2, 0x9ad08a).strokeRoundedRect(this.ox - 10, this.oy - 12, this.cw * this.cs + 20, this.ch * this.cs + 22, 10);
    for (let y = 0; y < this.ch; y++) for (let x = 0; x < this.cw; x++) g.fillStyle((x + y) % 2 ? 0x2c4630 : 0x314d35).fillRect(this.ox + x * this.cs, this.oy + y * this.cs, this.cs - 1, this.cs - 1);
    addText(this, W / 2, this.oy - 26, M.medidas, '#cfe8ff').setOrigin(0.5, 0);
    this.capa = this.add.graphics();
    this.etiquetas = this.add.container(0, 0);
    this.reloj = addText(this, W - 16, 38, '', '#ffef7a').setOrigin(1, 0);
    this.nombre = addText(this, 16, 38, '', '#ffffff');
    const yb = this.oy + this.ch * this.cs + 22;
    // los dos botones de abajo: GIRAR y la bolsa de vacío (se tocan, o ABAJO desde la última fila e izquierda/derecha)
    const xg = W / 2 - 78, xb = W / 2 + 46;
    // (la entrada de Phaser va apagada: los toques se miran en update() con input.tocado)
    this.girarBtn = this.add.rectangle(xg, yb + 12, 92, 24, 0xe8eef8).setStrokeStyle(2, 0x3a4a6a);
    kt(this, xg, yb + 6, M.girar, KC.ink).setOrigin(0.5, 0);
    this.bolsaBtn = this.add.rectangle(xb, yb + 12, 156, 24, 0xe8eef8).setStrokeStyle(2, 0x3a4a6a);
    this.bolsaTxt = kt(this, xb, yb + 6, '', KC.ink).setOrigin(0.5, 0);
    this.rectGirar = [xg - 46, yb, 92, 24];
    this.rectBolsa = [xb - 78, yb, 156, 24];
    this.ayuda = addText(this, W / 2, yb + 34, `${M.ayuda}\n${M.ayudaBotones}`, '#cfe8ff').setOrigin(0.5, 0).setWordWrapWidth(W - 20, true).setAlign('center');
    this.pausa = new AvPausa(this, { opciones: [[U.pausa.rendirse, () => this.acabar(false), U.pausa.seguroMochila]], alCambiar: (on) => { this.pausada = on; } });
    this.time.addEvent({ delay: 1000, loop: true, callback: () => { if (this.fin || this.pausada) return; this.tiempo--; if (this.tiempo <= 0) this.acabar(false); this.pinta(); } });
    this.pinta();
  }

  get pieza() { return this.piezas[this.i]; }

  pinta() {
    const M = U.viajes.mochila, cs = this.cs;
    const g = this.capa.clear();
    this.etiquetas.removeAll(true);
    // lo que ya está dentro
    for (let y = 0; y < this.ch; y++) for (let x = 0; x < this.cw; x++) {
      const p = this.grid[y][x];
      if (p) g.fillStyle(p.color).fillRect(this.ox + x * cs + 1, this.oy + y * cs + 1, cs - 3, cs - 3);
    }
    // el nombre de cada cosa, en el centro de lo que ocupa (en blanco con borde, para que se lea en cualquier color)
    for (const p of this.piezas.slice(0, this.i)) {
      const xs = p.cells.map(([x]) => x + p.donde[0]), ys = p.cells.map(([, y]) => y + p.donde[1]);
      const cx = this.ox + ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * cs, cy = this.oy + ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * cs;
      const ancho = (Math.max(...xs) - Math.min(...xs) + 1) * cs - 4;
      const t = addText(this, cx, cy, M.piezas[p.id], '#ffffff').setOrigin(0.5).setStroke('#14101e', 3);
      if (t.width > ancho) t.setScale(Math.max(0.7, ancho / t.width));
      this.etiquetas.add(t);
    }
    // la pieza que toca
    const p = this.pieza;
    if (p && !this.fin) {
      const ok = cabe(this.grid, p.cells, this.px, this.py, this.cw, this.ch);
      for (const [x, y] of p.cells) {
        g.fillStyle(p.color, 0.85).fillRect(this.ox + (this.px + x) * cs + 1, this.oy + (this.py + y) * cs + 1, cs - 3, cs - 3);
        g.lineStyle(2, ok ? 0xffffff : 0xff4a4a).strokeRect(this.ox + (this.px + x) * cs + 1, this.oy + (this.py + y) * cs + 1, cs - 3, cs - 3);
      }
      this.nombre.setText(tx(M.pieza, { x: M.piezas[p.id] }) + (p.encogida ? ' ½' : ''));
    } else this.nombre.setText('');
    this.reloj.setText(tx(M.tiempo, { n: Math.max(0, this.tiempo) }));
    this.bolsaTxt.setText(this.bolsas ? tx(M.bolsa, { n: this.bolsas }) : M.sinBolsas);
    this.bolsaBtn.setFillStyle(this.barra === 'bolsa' ? 0xffef7a : this.bolsas ? 0xe8eef8 : 0x8a96aa);
    this.girarBtn.setFillStyle(this.barra === 'girar' ? 0xffef7a : 0xe8eef8);
  }

  mover(dx, dy) {
    const p = this.pieza;
    if (!p) return;
    const w = Math.max(...p.cells.map(([x]) => x)) + 1, h = Math.max(...p.cells.map(([, y]) => y)) + 1;
    // en los botones de abajo: izquierda y derecha cambian de uno a otro; arriba vuelve a la mochila
    if (this.barra) {
      if (dy < 0) this.barra = null; else if (dx) this.barra = dx > 0 ? 'bolsa' : 'girar';
      sfx.cursor(); this.pinta(); return;
    }
    // ABAJO desde la última fila: a los botones
    if (dy > 0 && this.py >= this.ch - h) { this.barra = 'girar'; sfx.cursor(); this.pinta(); return; }
    this.px = Phaser.Math.Clamp(this.px + dx, 0, this.cw - w);
    this.py = Phaser.Math.Clamp(this.py + dy, 0, this.ch - h);
    sfx.cursor();
    this.pinta();
  }

  girar() {
    const p = this.pieza;
    if (!p) return;
    p.cells = giro(p.cells);
    const w = Math.max(...p.cells.map(([x]) => x)) + 1, h = Math.max(...p.cells.map(([, y]) => y)) + 1;
    this.px = Math.min(this.px, this.cw - w); this.py = Math.min(this.py, this.ch - h);
    sfx.cursor();
    this.pinta();
  }

  usarBolsa() {
    const p = this.pieza;
    if (this.fin || !p) return;
    if (!this.bolsas || p.encogida || p.cells.length < 2) { sfx.bump?.(); this.pinta(); return; }
    this.bolsas--;
    p.cells = mitad(p.cells);
    p.encogida = true;
    sfx.confirm();
    this.pinta();
  }

  meter() {
    if (this.barra === 'bolsa') { this.usarBolsa(); return; }
    if (this.barra === 'girar') { this.girar(); return; }
    const p = this.pieza;
    if (!p || !cabe(this.grid, p.cells, this.px, this.py, this.cw, this.ch)) { sfx.bump?.(); return; }
    for (const [x, y] of p.cells) this.grid[this.py + y][this.px + x] = p;
    p.donde = [this.px, this.py];
    sfx.confirm();
    this.i++;
    this.px = 0; this.py = 0;
    if (this.i >= this.piezas.length) { this.acabar(true); return; }
    // si la que viene no cabe en ningún sitio (ni girada, ni con bolsa), se acabó
    if (!this.cabeAlgo(this.pieza)) { this.acabar(false); return; }
    this.pinta();
  }

  cabeAlgo(p) {
    const formas = [p.cells];
    for (let k = 0; k < 3; k++) formas.push(giro(formas[formas.length - 1]));
    if (this.bolsas && p.cells.length > 1) formas.push(mitad(p.cells), giro(mitad(p.cells)));
    for (const f of formas) for (let y = 0; y < this.ch; y++) for (let x = 0; x < this.cw; x++) if (cabe(this.grid, f, x, y, this.cw, this.ch)) return true;
    return false;
  }

  acabar(ok) {
    if (this.fin) return;
    this.fin = true;
    const M = U.viajes.mochila;
    this.barra = null;
    this.pinta();
    if (ok) sfx.fanfare?.(); else sfx.bump?.();
    // la pantalla del final: ignora la A durante 1 s
    finalAv(this, ok ? M.finOk : M.finMal, ok ? [tx(M.finTiempo, { n: Math.max(0, this.tiempo) })] : [], ok ? KC.green : KC.red).then(() => this.close({ ok }));
  }

  update() {
    if (this.fin) return;
    if (this.pausa.update()) return;
    if (input.b) { input.consume(); this.pausa.open(); return; }
    // tocar GIRAR o la bolsa (y no meter la pieza, que tocar la pantalla también es A)
    if (input.tocado(...this.rectGirar)) { input.consume(); this.girar(); return; }
    if (input.tocado(...this.rectBolsa)) { input.consume(); this.usarBolsa(); return; }
    if (input.a) { input.consume(); this.meter(); return; }
    const d = input.dir;
    if (d) {
      input.consume();
      if (d === 'left') this.mover(-1, 0); else if (d === 'right') this.mover(1, 0); else if (d === 'up') this.mover(0, -1); else this.mover(0, 1);
    }
  }

  close(r) { input.consume(); const cb = this.d.onClose; this.scene.stop(); if (cb) cb(r); }
}
