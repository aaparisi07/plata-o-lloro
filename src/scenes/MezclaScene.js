import { data } from '../data/index.js';
import Phaser from 'phaser';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addBox, addText, COLORS } from '../systems/dialog.js';
import { MIX_MARKS, MIX_TOL, mixResult } from '../systems/falla.js';
import { Pausa } from '../systems/pausa.js';

// Agua de Valencia (docs/misiones-falla.md, 2.1): 3 garrafas; en cada una, mantén A para llenar hasta la marca
// de cada ingrediente (zumo de naranja, cava, vodka y ginebra). Al soltar, pasa al siguiente.
// onEnd({ vasos, results })

const COLS = [0xffa21a, 0xf6e7a0, 0xdfe8ee, 0xc9f0e0];
const FILL_PER_S = 0.42;

export default class MezclaScene extends Phaser.Scene {
  constructor() { super('Mezcla'); }

  init({ onEnd, onExit }) {
    this.onExit = onExit;
    this.onEnd = onEnd;
    this.g = 0; // garrafa
    this.k = 0; // ingrediente
    this.levels = [];
    this.level = 0;
    this.pouring = false;
    this.results = [];
    this.wait = 0;
    this.done = false;
  }

  create() {
    const M = data.falla.bus.mezcla, J = data.falla.juego.bus;
    this.add.rectangle(0, 0, W, H, 0x1a1030).setOrigin(0);
    addText(this, W / 2, 14, J.mezclaTitulo, COLORS.acc).setOrigin(0.5, 0);
    this.title = addText(this, W / 2, 28, '', COLORS.ink).setOrigin(0.5, 0);
    this.ing = addText(this, W / 2, H - 58, '', COLORS.acc).setOrigin(0.5, 0);
    this.res = addText(this, W / 2, H - 42, '', COLORS.ink).setOrigin(0.5, 0).setWordWrapWidth(W - 30).setAlign('center');
    addText(this, W / 2, H - 14, J.mezclaAyuda, COLORS.soft).setOrigin(0.5, 0);
    this.gfx = this.add.graphics();
    this.M = M;
    this.pausa = new Pausa(this, { mapa: true, salir: () => { this.scene.stop(); this.onExit?.(); } });
    this.refresh();
  }

  // la garrafa: de abajo arriba, cada ingrediente de su color; las marcas a la derecha
  refresh() {
    const J = data.falla.juego.bus;
    this.title.setText(fmt(J.garrafa, { n: this.g + 1 }));
    this.ing.setText(this.k < 4 ? this.M.ingredientes[this.k].toUpperCase() : '');
    const gx = W / 2 - 40, gw = 80, gy = 52, gh = Math.max(110, H - 130);
    const g = this.gfx.clear();
    g.fillStyle(0x14101e).fillRoundedRect(gx - 3, gy - 3, gw + 6, gh + 6, 8);
    g.fillStyle(0x2b1f4a).fillRoundedRect(gx, gy, gw, gh, 6);
    g.fillStyle(0x14101e).fillRect(gx + gw / 2 - 10, gy - 12, 20, 10);
    let prev = 0;
    const lv = [...this.levels, ...(this.k < 4 ? [this.level] : [])];
    lv.forEach((l, i) => {
      const top = Math.max(prev, l);
      g.fillStyle(COLS[i]).fillRect(gx + 2, gy + gh * (1 - top), gw - 4, gh * (top - prev));
      prev = top;
    });
    // marca del ingrediente que toca, con su margen
    if (this.k < 4) {
      const m = MIX_MARKS[this.k];
      g.fillStyle(0x5fd068, 0.35).fillRect(gx - 14, gy + gh * (1 - m - MIX_TOL), gw + 28, gh * MIX_TOL * 2);
      g.fillStyle(0xffcf3f).fillRect(gx - 16, gy + gh * (1 - m) - 1, gw + 32, 2);
    }
  }

  update(time, delta) {
    if (this.pausa.update()) return;
    if (input.b && !this.done) { this.pausa.open(); return; }
    if (this.done) { if (input.a) this.finish(); return; }
    if (this.wait > 0) { this.wait -= delta; if (this.wait <= 0) this.nextGarrafa(); return; }
    if (input.a && !this.pouring) this.pouring = true;
    if (this.pouring && input.holdA) {
      this.level = Math.min(1, this.level + (FILL_PER_S * delta) / 1000);
      if (Math.floor(time / 90) % 3 === 0) sfx.type();
      this.refresh();
    }
    if (this.pouring && !input.holdA) {
      // soltar: siguiente ingrediente
      this.pouring = false;
      this.levels.push(this.level);
      this.k++;
      if (this.k === 4) this.garrafaDone();
      this.refresh();
    }
  }

  garrafaDone() {
    const r = mixResult(this.levels);
    this.results.push(r);
    this.res.setText(this.M[r]);
    if (r === 'bien') sfx.confirm(); else sfx.bump();
    this.wait = 1400;
  }

  nextGarrafa() {
    this.res.setText('');
    if (this.results.length === 3) { this.end(); return; }
    this.g++;
    this.k = 0;
    this.levels = [];
    this.level = 0;
    this.refresh();
  }

  end() {
    const J = data.falla.juego.bus;
    const vasos = this.results.filter((r) => r === 'bien').length * data.balance.falla.vasosPorGarrafa;
    this.vasos = vasos;
    addBox(this, 30, H / 2 - 24, W - 60, 48);
    addText(this, W / 2, H / 2 - 8, fmt(J.vasos, { n: vasos }), COLORS.acc).setOrigin(0.5, 0);
    this.done = true;
    input.consume();
    pantallaFinal(this, { y: H / 2 + 38 });
  }

  finish() {
    input.consume();
    sfx.confirm();
    const cb = this.onEnd;
    const out = { vasos: this.vasos, results: this.results };
    this.scene.stop();
    if (cb) cb(out);
  }
}
