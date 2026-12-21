import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';
import { everyone } from '../../systems/historia.js';
import { standFrame } from '../BootScene.js';

// Repartir los coches (docs/historia.md, Día 0): cada dueño va en su coche, los fijos con él, y el resto
// se reparte con un mínimo de conductores por coche. Por sorteo (al azar) o a dedo (tú eliges).
// init({ cfg, run, sorteo, onEnd }) → onEnd({ coches: { id: [ids] }, mio })
export default class HCochesScene extends Phaser.Scene {
  constructor() { super('HCoches'); }

  init({ cfg, run, sorteo, onEnd }) { Object.assign(this, { cfg, run, sorteo, onEnd }); }

  create() {
    const cfg = this.cfg;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, W / 2, 6, data.historia.ui.dia.cero, COLORS.acc).setOrigin(0.5, 0);
    this.fixed = {};
    cfg.coches.forEach((c, i) => { this.fixed[c.id] = i; (c.fijos || []).forEach((f) => { this.fixed[f] = i; }); });
    this.people = everyone(this.run).filter((id) => this.fixed[id] === undefined);
    this.car = Object.fromEntries(this.people.map((id, i) => [id, 1 + (i % (cfg.coches.length - 1))]));
    if (this.sorteo) this.shuffle();
    this.sel = 0;
    this.cw = Math.floor((W - 16) / cfg.coches.length);
    this.top = 22;
    this.carH = Math.min(118, Math.floor(H * 0.42));
    this.gfx = this.add.graphics();
    this.objs = [];
    this.msg = addText(this, W / 2, H - 26, '', '#ff6b6b').setOrigin(0.5, 0);
    addText(this, W / 2, H - 13, cfg.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.render();
  }

  occupants(i) {
    const c = this.cfg.coches[i];
    return [c.id, ...(c.fijos || []), ...this.people.filter((p) => this.car[p] === i)];
  }

  valid() {
    const cfg = this.cfg;
    for (let i = 0; i < cfg.coches.length; i++) {
      const o = this.occupants(i);
      if (o.length > cfg.plazas + 1) return fmt(cfg.lleno, {});
      if (o.filter((id) => cfg.conductores.includes(id)).length < cfg.minConductores) return fmt(cfg.error, { n: cfg.minConductores });
    }
    return null;
  }

  shuffle() {
    const n = this.cfg.coches.length;
    for (let k = 0; k < 300; k++) {
      this.people.forEach((id) => { this.car[id] = Math.floor(Math.random() * n); });
      if (!this.valid()) return;
    }
    this.people.forEach((id, i) => { this.car[id] = 1 + (i % (n - 1)); });
  }

  render() {
    const cfg = this.cfg;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const g = this.gfx.clear();
    cfg.coches.forEach((c, i) => {
      const x = 8 + i * this.cw, y = this.top;
      g.fillStyle(0x14101e).fillRect(x + 2, y, this.cw - 4, this.carH);
      g.fillStyle(0x2b1f4a).fillRect(x + 4, y + 2, this.cw - 8, this.carH - 4);
      // el coche, de lado
      const col = [0x3d6fd6, 0xd93b3b, 0xf4f4f8][i % 3];
      g.fillStyle(col).fillRect(x + 14, y + 16, this.cw - 28, 10).fillRect(x + 22, y + 9, this.cw - 44, 8);
      g.fillStyle(0x14101e).fillCircle(x + 22, y + 27, 3).fillCircle(x + this.cw - 22, y + 27, 3);
      const name = addText(this, x + this.cw / 2, y + 34, c.corto || c.nombre, COLORS.acc).setOrigin(0.5, 0);
      if (name.width > this.cw - 10) name.setScale((this.cw - 10) / name.width);
      this.objs.push(name);
      this.occupants(i).forEach((id, k) => {
        const t = addText(this, x + 8, y + 48 + k * 11, `${charName(id)}${cfg.conductores.includes(id) ? '*' : ''}`, this.people.includes(id) ? COLORS.ink : COLORS.soft);
        if (t.width > this.cw - 14) t.setScale((this.cw - 14) / t.width);
        this.objs.push(t);
      });
    });
    // la lista para mover
    let y = this.top + this.carH + 8;
    this.objs.push(addText(this, 10, y, `* ${cfg.conductor}`, COLORS.soft)); y += 12;
    this.people.forEach((id, i) => {
      const on = i === this.sel;
      const row = addText(this, 18, y, `${on ? '>' : ' '} ${charName(id)}`, on ? COLORS.acc : COLORS.ink);
      const car = addText(this, W - 12, y, `< ${cfg.coches[this.car[id]].nombre} >`, on ? COLORS.acc : COLORS.soft).setOrigin(1, 0);
      if (car.width > 170) car.setScale(170 / car.width);
      const sp = this.add.sprite(12, y + 9, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(0.4);
      this.objs.push(row, car, sp);
      y += 12;
    });
  }

  update() {
    const d = input.dir;
    const n = this.people.length, nc = this.cfg.coches.length;
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.render(); }
    if (d === 'left' || d === 'right') {
      const id = this.people[this.sel];
      this.car[id] = (this.car[id] + (d === 'left' ? nc - 1 : 1)) % nc;
      this.msg.setText('');
      sfx.cursor(); this.render();
    }
    if (input.a) {
      const err = this.valid();
      if (err) { sfx.bump(); this.msg.setText(err); return; }
      sfx.confirm();
      input.consume();
      const coches = Object.fromEntries(this.cfg.coches.map((c, i) => [c.id, this.occupants(i)]));
      const mio = Object.keys(coches).find((k) => coches[k].includes(this.run.me));
      const cb = this.onEnd; this.scene.stop(); cb({ coches, mio });
    }
  }
}
