import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText } from '../../systems/dialog.js';
import { AV } from '../../data/aventura.js';
import { U, tx } from './avui.js';
import { kbox, kt, KC } from './kit.js';

// "Que no te cobren la maleta" (docs/aventura-viajes.md, la vuelta de Breslavia): meter las cosas del viaje en la
// mochila de mano (una rejilla de 5×4, "40 × 30 × 20") antes de que se acabe el tiempo, una pieza detrás de otra,
// como en el Tetris pero sin caer: cruceta para moverla, B para girarla, A para meterla. Las bolsas de vacío de
// Alvarito (si hablaste con él) encogen la pieza que tienes a la mitad. Devuelve { ok } por onClose.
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
    this.enBolsa = false;
    this.fin = false;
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
    // la bolsa de vacío (se toca, o ARRIBA desde la primera fila)
    this.bolsaBtn = this.add.rectangle(W / 2, yb + 12, 170, 24, 0xe8eef8).setStrokeStyle(2, 0x3a4a6a).setInteractive({ useHandCursor: true });
    this.bolsaTxt = kt(this, W / 2, yb + 6, '', KC.ink).setOrigin(0.5, 0);
    this.bolsaBtn.on('pointerdown', () => this.usarBolsa());
    this.ayuda = addText(this, W / 2, yb + 34, `${M.ayuda}\n${M.ayudaBolsa}`, '#cfe8ff').setOrigin(0.5, 0).setWordWrapWidth(W - 20, true).setAlign('center');
    this.aviso = addText(this, W / 2, this.oy + (this.ch * this.cs) / 2, '', '#ffef7a').setOrigin(0.5).setStroke('#14101e', 4).setDepth(10).setScale(1.5);
    this.time.addEvent({ delay: 1000, loop: true, callback: () => { if (this.fin) return; this.tiempo--; if (this.tiempo <= 0) this.acabar(false); this.pinta(); } });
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
    this.bolsaBtn.setFillStyle(this.enBolsa ? 0xffef7a : this.bolsas ? 0xe8eef8 : 0x8a96aa);
  }

  mover(dx, dy) {
    const p = this.pieza;
    if (!p) return;
    if (this.enBolsa) { if (dy > 0) { this.enBolsa = false; sfx.cursor(); this.pinta(); } return; }
    // ARRIBA desde la primera fila: a la bolsa de vacío
    if (dy < 0 && this.py === 0) { this.enBolsa = true; sfx.cursor(); this.pinta(); return; }
    const w = Math.max(...p.cells.map(([x]) => x)) + 1, h = Math.max(...p.cells.map(([, y]) => y)) + 1;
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
    if (!this.bolsas || p.encogida || p.cells.length < 2) { sfx.bump?.(); this.enBolsa = false; this.pinta(); return; }
    this.bolsas--;
    p.cells = mitad(p.cells);
    p.encogida = true;
    this.enBolsa = false;
    sfx.confirm();
    this.pinta();
  }

  meter() {
    if (this.enBolsa) { this.usarBolsa(); return; }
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
    this.pinta();
    this.aviso.setText(ok ? M.ok[0][1].split('.')[0] : M.mal[0][1].split('.')[0]);
    if (ok) sfx.fanfare?.(); else sfx.bump?.();
    this.time.delayedCall(1300, () => this.close({ ok }));
  }

  update() {
    if (this.fin) return;
    if (input.a) { input.consume(); this.meter(); return; }
    if (input.b) { input.consume(); this.girar(); return; }
    const d = input.dir;
    if (d) {
      input.consume();
      if (d === 'left') this.mover(-1, 0); else if (d === 'right') this.mover(1, 0); else if (d === 'up') this.mover(0, -1); else this.mover(0, 1);
    }
  }

  close(r) { input.consume(); const cb = this.d.onClose; this.scene.stop(); if (cb) cb(r); }
}
