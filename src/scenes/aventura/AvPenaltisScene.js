import Phaser from 'phaser';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText } from '../../systems/dialog.js';
import { standFrame } from '../BootScene.js';
import { avSfx } from '../../systems/avaudio.js';
import { U, tx, cargarGrupos, PARA_TODO } from './avui.js';
import { kbox, kt, KC } from './kit.js';
import { AvPausa, finalAv } from './avPausa.js';

// Tanda de penaltis del gimnasio de Ra (docs/aventura-gimnasios.md §4): 3 tiros eligiendo izquierda / centro /
// derecha con la cruceta (o tocando los botones); el portero se tira según un patrón con un poco de azar.
// Hacen falta 2 goles. B es la pausa (seguir o dejarlo para luego: Ra te espera para repetir). Al acabar, la pantalla
// del final, que ignora la A el primer segundo. Devuelve { goles } por onClose ({ goles, salir: true } si lo dejas).
const DIRS = ['izq', 'centro', 'der'];
const PATRON = ['der', 'izq', 'centro']; // lo que hace el portero si no improvisa
const AZAR = 0.35; // a veces se tira a otro lado

export default class AvPenaltisScene extends Phaser.Scene {
  constructor() { super('AvPenaltis'); }

  preload() { cargarGrupos(this, PARA_TODO); }
  init(d) { this.d = d || {}; this.tiro = 0; this.goles = 0; this.busy = false; }

  create() {
    const P = U.ra.pen;
    this.add.rectangle(0, 0, W, H, 0x3f8f3a).setOrigin(0);
    // rayas del césped
    const g = this.add.graphics();
    for (let y = 0; y < H; y += 24) if ((y / 24) % 2) g.fillStyle(0x4a9c44).fillRect(0, y, W, 12);
    // medidas según el alto de la pantalla (240 a 432)
    const big = H >= 340, k = big ? 4 : 3;
    this.gx = W / 2; this.gy = 50 + 25 * k;
    this.by = Math.min(H - 80, this.gy + (big ? 100 : 64));
    g.lineStyle(2, 0xffffff, 0.9).strokeRect(W / 2 - 110, this.gy - 4, 220, this.by - this.gy + 20).strokeRect(W / 2 - 50, this.gy - 4, 100, 40);
    g.fillStyle(0xffffff).fillCircle(W / 2, this.by + 4, 3);
    // la portería (interiores/ra_porteria a ×4) y el portero
    this.add.image(this.gx, this.gy, 'interiores/ra_porteria').setScale(k).setOrigin(0.5, 1);
    // QA final: la hoja que se carga es la del entrenador (clase_benjamin_portero); 'ruta_benjamin_portero' no se
    // cargaba nunca y salía el cuadrado negro de textura que falta
    this.portero = this.add.sprite(this.gx, this.gy + 2, 'av_clase_benjamin_portero', standFrame('down')).setOrigin(0.5, 1).setScale(big ? 2.5 : 2);
    this.balon = this.add.image(W / 2, this.by, 'interiores/ra_balon').setScale(3);
    this.dx = big ? 70 : 52;
    kbox(this, 6, 4, W - 12, 26);
    kt(this, 16, 12, P.titulo, KC.acc);
    this.marcador = addText(this, W / 2, 36, '', '#ffffff').setOrigin(0.5, 0).setStroke('#14301a', 3);
    this.ayuda = addText(this, W / 2, this.by + 14, P.ayuda, '#ffffff').setOrigin(0.5, 0).setStroke('#14301a', 3).setWordWrapWidth(W - 20, true);
    this.grande = addText(this, W / 2, this.gy + 40, '', '#ffef7a').setOrigin(0.5).setStroke('#14101e', 4).setScale(2).setDepth(10);
    // botones táctiles (además de la cruceta)
    this.botones = DIRS.map((d, i) => {
      const x = 52 + i * ((W - 104) / 2), y = H - 22;
      const b = this.add.rectangle(x, y, 82, 30, 0xfff6e0).setStrokeStyle(2, 0x3a2414);
      const t = kt(this, x, y - 6, P[d], KC.ink).setOrigin(0.5, 0);
      return [b, t, [x - 41, y - 15, 82, 30]]; // (los toques se miran en update() con input.tocado)
    });
    const P2 = U.ra.pen;
    this.pausa = new AvPausa(this, { opciones: [[P2.dejar, () => this.close(true), P2.seguroDejar]] });
    this.pinta();
  }

  pinta() {
    const P = U.ra.pen;
    this.marcador.setText(`${tx(P.tiro, { n: Math.min(3, this.tiro + 1) })}  ·  ${tx(P.marcador, { g: this.goles })}`);
  }

  async tirar(dir) {
    if (this.busy || this.tiro >= 3 || this.pausa.isOpen) return;
    this.busy = true;
    const P = U.ra.pen;
    const sale = Math.random() < AZAR ? DIRS[Math.floor(Math.random() * 3)] : PATRON[this.tiro];
    const dx = { izq: -this.dx, centro: 0, der: this.dx };
    if (!avSfx('choque')) sfx.confirm();
    const t = (targets, props, ms) => new Promise((r) => this.tweens.add({ targets, ...props, duration: ms, ease: 'Sine.easeOut', onComplete: r }));
    await Promise.all([
      t(this.balon, { x: this.gx + dx[dir], y: this.gy - 44, scale: 2 }, 420),
      t(this.portero, { x: this.gx + dx[sale], angle: sale === 'izq' ? -60 : sale === 'der' ? 60 : 0 }, 380),
    ]);
    const gol = sale !== dir;
    if (gol) { this.goles++; sfx.fanfare?.(); } else sfx.bump?.();
    this.grande.setText(gol ? P.gol : P.parada).setAlpha(1);
    this.tiro++;
    this.pinta();
    await new Promise((r) => this.time.delayedCall(900, r));
    this.grande.setText('');
    this.balon.setPosition(W / 2, this.by).setScale(3);
    this.portero.setPosition(this.gx, this.gy + 2).setAngle(0);
    // se acaba cuando ya hay 2 goles, o cuando ya no se puede llegar
    if (this.goles >= 2 || this.tiro >= 3 || this.goles + (3 - this.tiro) < 2) {
      const gana = this.goles >= 2;
      await finalAv(this, gana ? P.finGana : P.finPierde, [tx(P.finGoles, { g: this.goles })], gana ? KC.green : KC.red);
      this.close();
      return;
    }
    this.busy = false;
  }

  update() {
    if (this.pausa.update()) return;
    if (this.busy) return;
    if (input.b) { this.pausa.open(); return; }
    const toca = this.botones.findIndex(([, , r]) => input.tocado(...r));
    if (toca >= 0) { input.consume(); this.tirar(DIRS[toca]); return; }
    const d = input.dir;
    if (d) { input.consume(); if (d === 'left') this.tirar('izq'); else if (d === 'right') this.tirar('der'); else if (d === 'up') this.tirar('centro'); }
  }

  close(salir = false) { input.consume(); const cb = this.d.onClose; const r = { goles: this.goles, salir }; this.scene.stop(); if (cb) cb(r); }
}
