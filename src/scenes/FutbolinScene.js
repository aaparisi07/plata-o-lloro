import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { playSfx, jingle } from '../systems/audio.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import { Bubbles } from '../systems/bubbles.js';
import { newGame, step, kick, kicking, aiControl, aiParams, menY, ownerOf, goalBanter } from '../systems/futbolin.js';

// Futbolín 2 contra 2 en tiempo real, en la carpa con Borja (lógica en systems/futbolin.js, números en
// futbolin.json). teams = [{ fwd, gk }, { fwd, gk }], el 0 es el tuyo; role = a quién llevas tú ('fwd' | 'gk').
// Cruceta arriba/abajo o arrastrar el dedo por la pantalla (input.dragY): todas tus barras a la vez. A (o tocar): golpe.
// Al acabar llama a onEnd({ win, score: [a, b] }).

const COL = [0xd94b4b, 0x3d6fd6]; // camisetas: los tuyos rojos, ellos azules
const COL_DARK = [0x7a2020, 0x1d3a80];
const BOX_H = 50;

export default class FutbolinScene extends Phaser.Scene {
  constructor() { super('Futbolin'); }

  init({ teams, role, onEnd }) {
    this.fb = data.futbolin;
    this.U = this.fb.ui;
    this.onEnd = onEnd;
    this.g = newGame(this.fb, teams, role || 'fwd');
    this.ai = aiParams(this.fb, teams, 1);
    this.phase = 'intro'; // intro | play | end
  }

  create() {
    const fb = this.fb, M = fb.mesa, g = this.g;
    this.cameras.main.setBackgroundColor('#2a1d3a');
    // la mesa centrada en el hueco entre el marcador y la caja de abajo (el alto de la pantalla cambia)
    this.TX = Math.floor((W - M.w) / 2);
    this.TY = Math.max(20, Math.floor((H - BOX_H - M.h) / 2));
    const { TX, TY } = this;
    const bg = this.add.graphics();
    bg.fillStyle(0x5a3a22).fillRect(TX - 8, TY - 8, M.w + 16, M.h + 16); // madera
    bg.fillStyle(0x14101e).fillRect(TX - 2, TY - 2, M.w + 4, M.h + 4);
    bg.fillStyle(0x2f7d3a).fillRect(TX, TY, M.w, M.h);
    for (let i = 0; i < 8; i += 2) bg.fillStyle(0x2a7034).fillRect(TX + (i * M.w) / 8, TY, M.w / 8, M.h); // franjas
    bg.fillStyle(0xf4ead5).fillRect(TX + M.w / 2, TY, 1, M.h);
    bg.lineStyle(1, 0xf4ead5).strokeCircle(TX + M.w / 2, TY + M.h / 2, 16);
    bg.strokeRect(TX, TY + M.h / 2 - M.porteria / 2 - 10, 18, M.porteria + 20).strokeRect(TX + M.w - 18, TY + M.h / 2 - M.porteria / 2 - 10, 18, M.porteria + 20);
    // porterías: el hueco oscuro detrás de la línea
    bg.fillStyle(0x14101e).fillRect(TX - 8, TY + M.h / 2 - M.porteria / 2, 8, M.porteria).fillRect(TX + M.w, TY + M.h / 2 - M.porteria / 2, 8, M.porteria);
    bg.fillStyle(0xf4ead5).fillRect(TX - 8, TY + M.h / 2 - M.porteria / 2 - 1, 8, 1).fillRect(TX - 8, TY + M.h / 2 + M.porteria / 2, 8, 1)
      .fillRect(TX + M.w, TY + M.h / 2 - M.porteria / 2 - 1, 8, 1).fillRect(TX + M.w, TY + M.h / 2 + M.porteria / 2, 8, 1);

    this.gfx = this.add.graphics(); // barras, muñecos y pelota, cada fotograma
    // cabezas: la cara del que lleva la barra (su muñeco del mapa, recortado a la cabeza)
    this.heads = g.rods.map((rod) => Array.from({ length: rod.n }, () => this.head(ownerOf(g, rod.team, rod.rol), rod.team)));
    this.ballG = this.add.graphics().setDepth(5);

    // marcador arriba, pegado a la mesa si hay sitio
    this.score = addText(this, W / 2, Math.max(4, TY - 34), '', COLORS.acc).setOrigin(0.5, 0);
    const [mine, theirs] = g.teams;
    const nm = (t) => `${charName(t.fwd)} y ${charName(t.gk)}`;
    addText(this, TX - 6, TY - 20, nm(mine), '#ff8a8a', 8).setOrigin(0, 0).setVisible(TY >= 30);
    addText(this, TX + M.w + 6, TY - 20, nm(theirs), '#9bb8ff', 8).setOrigin(1, 0).setVisible(TY >= 30);

    this.box = drawBox(this.add.graphics(), 2, H - BOX_H, W - 4, BOX_H - 2);
    this.lines = addText(this, 10, H - BOX_H + 8, '').setWordWrapWidth(W - 20, true);
    this.arrow = addText(this, W - 20, H - 14, '▼', COLORS.acc).setVisible(false);

    // los piques de gol, en globo pequeño encima de la caja, con la colita a la cabeza de quien habla
    this.bubbles = new Bubbles(this, {
      depth: 50,
      place: (it, w, h) => {
        const p = this.headOf(it.who);
        const x = Math.max(2, Math.min(W - 2 - w, p.x - w / 2));
        const below = TY + M.h + 10;
        if (p.y < TY + M.h / 2 || below + h > H - 2) return { x, y: Math.max(14, p.y + 10), tx: p.x, ty: p.y + 6 };
        return { x, y: Math.max(14, p.y - 12 - h), tx: p.x, ty: p.y - 7 };
      },
    });

    this.refresh();
    this.draw();
    this.show([fmt(this.U.matchup, { a: charName(mine.fwd), b: charName(mine.gk), c: charName(theirs.fwd), d: charName(theirs.gk) }) + ' ' + fmt(this.U.to, { n: fb.golesParaGanar }), this.U.help]);
  }

  // cabeza de un personaje vista desde arriba: su muñeco del mapa de frente, recortado
  head(id, team) {
    const key = `${id}_mapa`;
    if (!this.textures.exists(key)) return null;
    const s = this.add.sprite(0, 0, key, standFrame('down')).setDepth(4);
    const fr = s.frame;
    s.setCrop(0, 0, fr.width, Math.round(fr.height * (fr.height > 32 ? 0.32 : 0.55)));
    s.setScale(10 / Math.max(10, fr.width * 0.55));
    s.setOrigin(0.5, 0.3);
    s.team = team;
    return s;
  }

  headOf(id) {
    const g = this.g;
    for (let r = 0; r < g.rods.length; r++) {
      const rod = g.rods[r];
      if (ownerOf(g, rod.team, rod.rol) !== id) continue;
      const ys = menY(g, rod, g.py[rod.team]);
      return { x: this.TX + rod.x, y: this.TY + ys[Math.floor(ys.length / 2)] };
    }
    return { x: W / 2, y: this.TY };
  }

  refresh() {
    const g = this.g;
    this.score.setText(`${this.U.teams[0]} ${g.goals[0]} - ${g.goals[1]} ${this.U.teams[1]}`);
  }

  show(lines) { this.lines.setText(lines.join('\n')); }

  draw() {
    const g = this.g, fb = this.fb, M = fb.mesa, { TX, TY } = this;
    const gf = this.gfx.clear();
    const hw = fb.muneco.ancho / 2, hh = fb.muneco.alto / 2;
    g.rods.forEach((rod, r) => {
      const x = TX + rod.x;
      // la barra, con el mango en la madera (del lado de cada equipo) que sube y baja un poco
      const off = g.py[rod.team] * rod.travel;
      gf.fillStyle(0x9aa0a6).fillRect(x - 1, TY - 8, 2, M.h + 16);
      gf.fillStyle(0x14101e).fillRect(x - 2, (rod.team === 0 ? TY + M.h + 1 : TY - 7) + Math.round(off * 0.04), 4, 6);
      const spin = kicking(g, rod.team);
      const dir = rod.team === 0 ? 1 : -1;
      menY(g, rod, g.py[rod.team]).forEach((y, i) => {
        const yy = TY + y;
        // el pie: hacia atrás quieto, barre hacia delante al golpear
        gf.fillStyle(COL_DARK[rod.team]);
        if (spin) gf.fillRect(dir > 0 ? x : x - hw - fb.golpe.alcance - 2, yy - 2, hw + fb.golpe.alcance + 2, 4);
        else gf.fillRect(dir > 0 ? x - hw - 2 : x, yy - 2, hw + 2, 4);
        gf.fillStyle(COL[rod.team]).fillRect(x - hw, yy - hh, hw * 2, hh * 2);
        gf.fillStyle(0x14101e).fillRect(x - hw, yy - hh, hw * 2, 1).fillRect(x - hw, yy + hh - 1, hw * 2, 1);
        const h = this.heads[r][i];
        if (h) h.setPosition(x, yy - 2);
        else gf.fillStyle(0xf2c28b).fillCircle(x, yy, 3);
      });
    });
    const b = g.ball;
    this.ballG.clear().fillStyle(0x000000, 0.3).fillCircle(TX + b.x + 1, TY + b.y + 2, fb.pelota.radio)
      .fillStyle(0xffffff).fillCircle(TX + b.x, TY + b.y, fb.pelota.radio)
      .lineStyle(1, 0x14101e).strokeCircle(TX + b.x, TY + b.y, fb.pelota.radio);
  }

  onEvents(ev) {
    const g = this.g;
    for (const e of ev) {
      if (e.tipo === 'golpe') playSfx('golpe', 0.6) || sfx.hitMe();
      else if (e.tipo === 'rebote' || e.tipo === 'banda') sfx.bump();
      else if (e.tipo === 'saque' && e.atasco) this.show([this.fb.lines.atasco]);
      else if (e.tipo === 'gol') {
        this.refresh();
        sfx.exclamacion();
        this.cameras.main.shake(180, 0.006);
        const L = this.fb.lines;
        const pick = (a) => a[Math.floor(Math.random() * a.length)];
        this.show([e.team === 0 ? (e.shooter === 'juan' ? pick(L.golJuan) : `${pick(L.gol)} ${charName(e.shooter)}.`) : pick(L.encajas)]);
        const bt = goalBanter(g, e, data.banter?.futbolin);
        if (bt) this.bubbles.say(bt.who, bt.text, { name: charName(bt.who), wait: 2600 });
      }
    }
  }

  finish() {
    const g = this.g;
    this.phase = 'end';
    const [a, b] = g.goals;
    const L = this.fb.lines;
    if (g.winner === 0) sfx.fanfare(); else jingle('jingle_derrota');
    this.show([g.winner === 0 ? fmt(L.victoria, { a, b }) : fmt(L.derrota, { a, b }), this.U.end]);
  }

  update(time, delta) {
    const g = this.g;
    this.bubbles.update(time);
    this.arrow.setVisible(this.phase !== 'play' && blink(time));

    if (this.phase === 'intro') {
      if (input.a) { sfx.confirm(); input.consume(); this.phase = 'play'; this.show([this.U.help]); }
      this.draw();
      return;
    }
    if (this.phase === 'play') {
      const dt = Math.min(delta, 50);
      const v = this.fb.jugador.velocidad * dt / 1000;
      if (input.held.up) g.py[0] = Math.max(-1, g.py[0] - v);
      if (input.held.down) g.py[0] = Math.min(1, g.py[0] + v);
      // arrastrar el dedo: relativo, donde lo pongas da igual
      if (input.dragY) g.py[0] = Phaser.Math.Clamp(g.py[0] + input.dragY * (H / this.fb.mesa.h) * this.fb.jugador.arrastre, -1, 1);
      if (input.a) kick(g, 0);
      aiControl(g, 1, dt, this.ai);
      this.onEvents(step(g, dt));
      this.draw();
      if (g.over) { this.refresh(); this.time.delayedCall(700, () => this.finish()); this.phase = 'wait'; }
      return;
    }
    if (this.phase === 'end' && input.a) {
      sfx.confirm();
      input.consume();
      const cb = this.onEnd;
      const out = { win: g.winner === 0, score: [...g.goals] };
      this.scene.stop();
      if (cb) cb(out);
    }
  }
}
