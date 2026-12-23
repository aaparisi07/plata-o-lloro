import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { playSfx, jingle } from '../systems/audio.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import { Bubbles } from '../systems/bubbles.js';
import { hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { newGame, step, kick, kicking, aiControl, aiParams, menY, ownerOf, goalBanter } from '../systems/futbolin.js';

// Futbolín 2 contra 2 en tiempo real, en la carpa con Borja (lógica en systems/futbolin.js, números en
// futbolin.json). teams = [{ fwd, gk }, { fwd, gk }], el 0 es el tuyo; role = a quién llevas tú ('fwd' | 'gk').
// Cruceta arriba/abajo o arrastrar el dedo por la pantalla (input.dragY): todas tus barras a la vez. A (o tocar): golpe.
// Al acabar llama a onEnd({ win, score: [a, b] }).

const SKIN = ['rojo', 'azul']; // los tuyos rojos, ellos azules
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

  preload() { loadMini(this, 'futbolin'); }

  create() {
    const fb = this.fb, M = fb.mesa, g = this.g;
    this.cameras.main.setBackgroundColor('#2a1d3a');
    hiRes(this);
    this.G = data.graficos.futbolin;
    // la mesa centrada en el hueco entre el marcador y la caja de abajo (el alto de la pantalla cambia)
    this.TX = Math.floor((W - M.w) / 2);
    this.TY = Math.max(44, Math.floor((H - BOX_H - M.h) / 2) + 6);
    const { TX, TY } = this;
    pic(this, TX - this.G.campo[0], TY - this.G.campo[1], 'futbolin/mesa').setOrigin(0, 0);
    this.buildRods();
    // cabezas: la cara del que lleva la barra (su muñeco del mapa, recortado a la cabeza)
    this.heads = g.rods.map((rod) => Array.from({ length: rod.n }, () => this.head(ownerOf(g, rod.team, rod.rol), rod.team)));
    this.ballShadow = this.add.ellipse(0, 0, 8, 5, 0x000000, 0.35).setDepth(4.4);
    this.ballImg = pic(this, 0, 0, 'futbolin/pelota', 1.15).setDepth(5);

    // el marcador de bolitas, con el equipo y los goles a cada lado; debajo, quién juega (si hay sitio)
    const S = this.G.marcador.escala;
    const high = TY >= 90;
    this.scoreY = high ? TY - 74 : 2;
    this.buildScore(S);
    const [mine, theirs] = g.teams;
    const nm = (t) => `${charName(t.fwd)} y ${charName(t.gk)}`;
    this.scoreT = [0, 1].map((t) => addText(this, t ? W - 6 : 6, this.scoreY + 4, '', t ? '#9bb8ff' : '#ff8a8a').setOrigin(t, 0).setDepth(8));
    if (high) {
      addText(this, 6, this.scoreY + 40, nm(mine), '#ff8a8a', 8).setDepth(8);
      addText(this, W - 6, this.scoreY + 40, nm(theirs), '#9bb8ff', 8).setOrigin(1, 0).setDepth(8);
    }

    this.box = drawBox(this.add.graphics().setDepth(9), 2, H - BOX_H, W - 4, BOX_H - 2);
    this.lines = addText(this, 10, H - BOX_H + 8, '').setDepth(9).setWordWrapWidth(W - 20, true).setLineSpacing(1);
    this.arrow = addText(this, W - 20, H - 14, '▼', COLORS.acc).setDepth(9).setVisible(false);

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

  // barras (varilla y mango de barra.png) y muñecos: por cada barra, sus imágenes
  buildRods() {
    const { G, g } = this, B = G.barra, M = this.fb.mesa;
    const tex = this.textures.get(mk('futbolin/barra'));
    ['mango', 'varilla'].forEach((k) => { if (!tex.has(k)) tex.add(k, 0, ...B[k]); });
    this.rodG = g.rods.map((rod) => {
      const x = this.TX + rod.x;
      const len = M.h + 2 * G.campo[1] + 4;
      this.add.rectangle(x + 3, this.TY + M.h / 2, 3, M.h, 0x000000, 0.18).setDepth(1); // sombra en el césped
      const bar = this.add.image(x, this.TY + M.h / 2, mk('futbolin/barra'), 'varilla').setDisplaySize(B.varilla[2] * B.escala, len).setDepth(2);
      // el mango, fuera de la madera y del lado de cada equipo
      const grip = this.add.image(x, 0, mk('futbolin/barra'), 'mango').setScale(B.escala).setOrigin(0.5, 1).setFlipY(rod.team === 0).setDepth(2);
      if (rod.team === 0) grip.setOrigin(0.5, 0);
      const men = Array.from({ length: rod.n }, () => pic(this, x, 0, `futbolin/${SKIN[rod.team]}`, G.muneco.escala).setFlipX(rod.team === 1).setDepth(3));
      return { bar, grip, men };
    });
  }

  // marcador.png sin sus bolitas de muestra: se tapan con la varilla y se ponen las de los goles
  buildScore(S) {
    const m = this.G.marcador;
    const tex = this.textures.get(mk('futbolin/marcador'));
    ['rojo', 'azul', 'rail'].forEach((k) => { if (!tex.has(k)) tex.add(k, 0, ...m[k]); });
    const w = tex.getSourceImage().width * S;
    const x0 = Math.round((W - w) / 2), y0 = this.scoreY;
    pic(this, x0, y0, 'futbolin/marcador', S).setOrigin(0, 0).setDepth(7);
    const [hx, hy, hw, hh] = m.hueco;
    this.add.image(x0 + hx * S, y0 + hy * S, mk('futbolin/marcador'), 'rail').setOrigin(0, 0).setDisplaySize(hw * S, hh * S).setDepth(7);
    this.beads = [0, 1].map((t) => Array.from({ length: this.fb.golesParaGanar }, (_, i) => {
      const bw = m.rojo[2];
      const bx = t === 0 ? hx + i * bw : hx + hw - (i + 1) * bw;
      return this.add.image(x0 + bx * S, y0 + m.rojo[1] * S, mk('futbolin/marcador'), t ? 'azul' : 'rojo').setOrigin(0, 0).setScale(S).setDepth(8).setVisible(false);
    }));
  }

  // cabeza de un personaje vista desde arriba: su muñeco del mapa de frente, recortado
  head(id, team) {
    const key = `${id}_mapa`;
    if (!this.textures.exists(key)) return null;
    const s = this.add.sprite(0, 0, key, standFrame('down')).setDepth(4);
    const fr = s.frame;
    s.setCrop(0, 0, fr.width, Math.round(fr.height * (fr.height > 32 ? 0.32 : 0.55)));
    s.setScale(this.G.muneco.anchoCara / Math.max(10, fr.width * 0.55));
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
    this.scoreT.forEach((t, i) => t.setText(`${this.U.teams[i]}\n${g.goals[i]}`).setAlign(i ? 'right' : 'left'));
    this.beads.forEach((row, t) => row.forEach((b, i) => b.setVisible(i < g.goals[t])));
  }

  show(lines) { this.lines.setText(lines.join('\n')); }

  draw() {
    const g = this.g, M = this.fb.mesa, { TX, TY, G } = this;
    g.rods.forEach((rod, r) => {
      const R = this.rodG[r];
      // el mango entra y sale un poco al mover las barras
      const off = Math.round(g.py[rod.team] * rod.travel * G.barra.vaiven);
      R.grip.setY(rod.team === 0 ? TY + M.h + G.campo[1] + off : TY - G.campo[1] + off);
      const skin = mk(`futbolin/${SKIN[rod.team]}${kicking(g, rod.team) ? '_chuta' : ''}`);
      menY(g, rod, g.py[rod.team]).forEach((y, i) => {
        const x = TX + rod.x, yy = TY + y;
        const m = R.men[i];
        if (m.texture.key !== skin) m.setTexture(skin);
        // al chutar el dibujo es más ancho (el pie delante): el cuerpo se queda en la barra
        m.setPosition(x + (m.width > 16 ? (rod.team ? -1 : 1) * 2 : 0), yy);
        const h = this.heads[r][i];
        if (h) h.setPosition(x, yy + G.muneco.cara);
      });
    });
    const b = g.ball;
    this.ballShadow.setPosition(TX + b.x + 1, TY + b.y + 3);
    this.ballImg.setPosition(TX + b.x, TY + b.y);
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
