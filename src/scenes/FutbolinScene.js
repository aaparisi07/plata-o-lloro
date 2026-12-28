import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { playSfx, jingle } from '../systems/audio.js';
import { fmt } from '../systems/battle.js';
import { comenta } from '../systems/vida.js';
import { W, H, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import { Bubbles } from '../systems/bubbles.js';
import { Pausa } from '../systems/pausa.js';
import { hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { state } from '../systems/state.js';
import { save } from '../systems/save.js';
import { newGame, step, kick, kicking, aiControl, aiParams, menY, ownerOf, goalBanter } from '../systems/futbolin.js';

// Futbolín 2 contra 2 en tiempo real, en la carpa con Borja (lógica en systems/futbolin.js, números en
// futbolin.json). teams = [{ fwd, gk }, { fwd, gk }], el 0 es el tuyo; role = a quién llevas tú ('fwd' | 'gk').
// Cruceta arriba/abajo o arrastrar el dedo por la pantalla (input.dragY): todas tus barras a la vez. A (o tocar): golpe.
// Al acabar llama a onEnd({ win, score: [a, b] }).

const SKIN = ['rojo', 'azul']; // los tuyos rojos, ellos azules

export default class FutbolinScene extends Phaser.Scene {
  constructor() { super('Futbolin'); }

  init({ teams, role, onEnd, onExit, noche }) {
    this.dichoMira = false;
    this.noche = !!noche; // dentro de LA NOCHE, dejarlo es perder
    this.onExit = onExit;
    this.fb = data.futbolin;
    this.U = this.fb.ui;
    this.onEnd = onEnd;
    this.g = newGame(this.fb, teams, role || 'fwd');
    this.ai = aiParams(this.fb, teams, 1, this.ia());
    this.phase = 'intro'; // intro | play | end
  }

  // las primeras partidas de la noche (o del día, desde MINIJUEGOS), con el rival más blando
  ia() {
    const { ia, iaBlanda } = this.fb;
    const hoy = new Date(Date.now() - 6 * 3600e3).toDateString(); // la noche acaba a las 6
    const p = save.prefs.futbolin?.dia === hoy ? save.prefs.futbolin : { dia: hoy, n: 0 };
    const n = this.noche ? (state.futbolines = (state.futbolines || 0) + 1) : p.n + 1;
    if (!this.noche) save.pref('futbolin', { dia: hoy, n });
    this.blanda = n <= iaBlanda.partidas;
    return this.blanda ? { ...ia, ...iaBlanda } : ia;
  }

  preload() { loadMini(this, 'futbolin'); }

  create() {
    const fb = this.fb, M = fb.mesa, g = this.g;
    this.cameras.main.setBackgroundColor('#2a1d3a');
    hiRes(this);
    this.G = data.graficos.futbolin;
    // la mesa a todo el ancho y estirada a lo alto; con pantalla baja (ordenador) ocupa todo menos la línea del marcador
    // (en vertical, estirada hasta llenar la pantalla: el partido se juega en las mismas medidas, `ky` es solo el dibujo)
    const high = H >= 320, V = this.G.vertical;
    const ky = this.ky = high ? Phaser.Math.Clamp((H - V.aire) / (M.h * (1 + (2 * this.G.campo[1]) / this.G.campoAlto)), 1, V.max) : 1;
    const mh = this.mh = Math.round(M.h * ky), gordo = this.gordo = 1 + (ky - 1) * V.gordo;
    const sy = this.sy = mh / this.G.campoAlto, rim = this.rim = this.G.campo[1] * sy; // rim: el canto de madera
    this.TX = Math.floor((W - M.w) / 2);
    this.TY = high ? Math.floor((H - mh) / 2) + 20 : Math.floor(H - mh - rim) - 1;
    const { TX, TY } = this;
    pic(this, TX - this.G.campo[0], TY - rim, 'futbolin/mesa').setOrigin(0, 0).setScale(1, sy);
    this.buildRods();
    // cabezas: la cara del que lleva la barra (su muñeco del mapa, recortado a la cabeza)
    this.heads = g.rods.map((rod) => Array.from({ length: rod.n }, () => this.head(ownerOf(g, rod.team, rod.rol), rod.team)));
    this.ballShadow = this.add.ellipse(0, 0, 11 * gordo, 7 * gordo, 0x000000, 0.35).setDepth(4.4);
    this.ballImg = pic(this, 0, 0, 'futbolin/pelota', 1.55 * gordo).setDepth(5);

    // el marcador de bolitas, con el equipo y los goles a cada lado; debajo, quién juega (si hay sitio)
    const S = this.G.marcador.escala;
    this.scoreY = high ? Math.max(4, TY - rim - 62) : 2;
    this.beads = [];
    if (high) this.buildScore(S);
    const [mine, theirs] = g.teams;
    const nm = (t) => `${charName(t.fwd)} y ${charName(t.gk)}`;
    this.scoreT = [0, 1].map((t) => addText(this, t ? W - 6 : 6, this.scoreY + (high ? 4 : 5), '', t ? '#9bb8ff' : '#ff8a8a').setOrigin(t, 0).setDepth(8));
    if (high) {
      addText(this, 6, this.scoreY + 40, nm(mine), '#ff8a8a', 8).setDepth(8);
      addText(this, W - 6, this.scoreY + 40, nm(theirs), '#9bb8ff', 8).setOrigin(1, 0).setDepth(8);
    }

    // los avisos salen en una caja que se quita sola (o con A, al empezar y al acabar): la mesa no se queda tapada
    this.boxG = this.add.graphics().setDepth(60);
    this.lines = addText(this, W / 2, 0, '').setOrigin(0.5, 0).setDepth(61).setWordWrapWidth(W - 56, true).setLineSpacing(3).setAlign('center');
    this.arrow = addText(this, W / 2, 0, '', COLORS.acc).setOrigin(0.5, 0).setDepth(61).setVisible(false);
    if (high) addText(this, W / 2, H - 14, data.modos.pausa.pista, COLORS.soft).setOrigin(0.5, 0).setDepth(8);
    this.pausa = new Pausa(this, { noche: this.noche, salir: () => this.deja() });

    // los piques de gol, en globo pequeño encima de la caja, con la colita a la cabeza de quien habla
    this.bubbles = new Bubbles(this, {
      depth: 50,
      place: (it, w, h) => {
        const p = this.headOf(it.who);
        const x = Math.max(2, Math.min(W - 2 - w, p.x - w / 2));
        const below = TY + this.mh + 10;
        if (p.y < TY + this.mh / 2 || below + h > H - 2) return { x, y: Math.max(14, p.y + 10), tx: p.x, ty: p.y + 6 };
        return { x, y: Math.max(14, p.y - 12 - h), tx: p.x, ty: p.y - 7 };
      },
    });

    this.refresh();
    this.draw();
    this.mine = this.markMine();
    this.card([fmt(this.U.matchup, { a: charName(mine.fwd), b: charName(mine.gk), c: charName(theirs.fwd), d: charName(theirs.gk) }), fmt(this.U.to, { n: fb.golesParaGanar }), this.U.tuyas, this.U.help], this.U.start);
  }

  // barras (varilla y mango de barra.png) y muñecos: por cada barra, sus imágenes
  buildRods() {
    const { G, g } = this, B = G.barra;
    const tex = this.textures.get(mk('futbolin/barra'));
    ['mango', 'varilla'].forEach((k) => { if (!tex.has(k)) tex.add(k, 0, ...B[k]); });
    this.rodG = g.rods.map((rod) => {
      const x = this.TX + rod.x;
      const len = this.mh + 2 * this.rim + 4;
      this.add.rectangle(x + 3, this.TY + this.mh / 2, 3, this.mh, 0x000000, 0.18).setDepth(1); // sombra en el césped
      const bar = this.add.image(x, this.TY + this.mh / 2, mk('futbolin/barra'), 'varilla').setDisplaySize(B.varilla[2] * B.escala, len).setDepth(2);
      // el mango, fuera de la madera y del lado de cada equipo
      const grip = this.add.image(x, 0, mk('futbolin/barra'), 'mango').setScale(B.escala).setOrigin(0.5, 1).setFlipY(rod.team === 0).setDepth(2);
      if (rod.team === 0) grip.setOrigin(0.5, 0);
      const men = Array.from({ length: rod.n }, () => pic(this, x, 0, `futbolin/${SKIN[rod.team]}`, G.muneco.escala * this.gordo).setFlipX(rod.team === 1).setDepth(3));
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
    s.setScale((this.G.muneco.anchoCara * this.gordo) / Math.max(10, fr.width * 0.55));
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
      return { x: this.TX + rod.x, y: this.TY + ys[Math.floor(ys.length / 2)] * this.ky };
    }
    return { x: W / 2, y: this.TY };
  }

  refresh() {
    const g = this.g;
    this.scoreT.forEach((t, i) => t.setText(H >= 320 ? `${this.U.teams[i]}\n${g.goals[i]}` : i ? `${g.goals[i]} ${this.U.teams[i]}` : `${this.U.teams[i]} ${g.goals[i]}`).setAlign(i ? 'right' : 'left'));
    this.beads.forEach((row, t) => row.forEach((b, i) => b.setVisible(i < g.goals[t])));
  }

  // tus barras: varilla amarilla, un halo en el césped y ▲▼ parpadeando hasta que las mueves
  markMine() {
    const tips = [];
    this.g.rods.forEach((rod, r) => {
      if (rod.team !== 0) return;
      const x = this.TX + rod.x;
      this.add.rectangle(x, this.TY + this.mh / 2, 20, this.mh, 0xffcf3f, 0.2).setDepth(0.9);
      this.rodG[r].bar.setTint(0xffcf3f);
      tips.push(addText(this, x, this.TY + 3, '▲', COLORS.acc).setOrigin(0.5, 0).setDepth(6), addText(this, x, this.TY + this.mh - 11, '▼', COLORS.acc).setOrigin(0.5, 0).setDepth(6));
    });
    return { tips, until: Infinity };
  }

  // caja en el centro que espera a A
  card(lines, foot) {
    this.lines.setText(lines.join('\n\n'));
    const h = this.lines.height + 34, y = Math.round((H - h) / 2);
    drawBox(this.boxG.clear(), 16, y, W - 32, h);
    this.lines.setY(y + 10);
    this.arrow.setText(`▶ ${foot}`).setY(y + h - 16);
    this.hideAt = Infinity;
  }

  // aviso corto debajo de la mesa (o encima, si no hay sitio); se va solo
  show(lines) {
    this.lines.setText(lines.join('\n'));
    const h = this.lines.height + 14, under = this.TY + this.mh + this.rim + 6;
    const y = under + h < H - 16 ? under : this.TY + 6;
    drawBox(this.boxG.clear(), 20, y, W - 40, h);
    this.lines.setY(y + 7);
    this.hideAt = this.time.now + 1800;
  }

  hideBox() { this.boxG.clear(); this.lines.setText(''); this.arrow.setText(''); this.hideAt = Infinity; }

  draw() {
    const g = this.g, { TX, TY, G, ky } = this;
    g.rods.forEach((rod, r) => {
      const R = this.rodG[r];
      // el mango entra y sale un poco al mover las barras
      const off = Math.round(g.py[rod.team] * rod.travel * G.barra.vaiven);
      R.grip.setY(rod.team === 0 ? TY + this.mh + this.rim + off : TY - this.rim + off);
      const skin = mk(`futbolin/${SKIN[rod.team]}${kicking(g, rod.team) ? '_chuta' : ''}`);
      menY(g, rod, g.py[rod.team]).forEach((y, i) => {
        const x = TX + rod.x, yy = TY + y * ky;
        const m = R.men[i];
        if (m.texture.key !== skin) m.setTexture(skin);
        // al chutar el dibujo es más ancho (el pie delante): el cuerpo se queda en la barra
        m.setPosition(x + (m.width > 16 ? (rod.team ? -1 : 1) * 2 : 0), yy);
        const h = this.heads[r][i];
        if (h) h.setPosition(x, yy + G.muneco.cara * this.gordo);
      });
    });
    const b = g.ball;
    this.ballShadow.setPosition(TX + b.x + 1, TY + b.y * ky + 3);
    this.ballImg.setPosition(TX + b.x, TY + b.y * ky);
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
        const mira = !this.dichoMira && Math.random() < 0.35 ? 'mira' : null, cm = comenta(`futbolin:${mira || 'rodillo'}`, null);
        if (mira) this.dichoMira = true;
        if (e.team === 0 && (mira || e.rol === 'fwd') && cm) { this.show([this.lines.text, `${cm.nombre}: ${cm.texto}`]); this.hideAt += 1400; }
        const bt = goalBanter(g, e, data.banter?.futbolin);
        if (bt) this.bubbles.say(bt.who, bt.text, { name: charName(bt.who), wait: 2600 });
      }
    }
  }

  // salir a mitad: al menú o, en la noche, con el partido perdido
  deja() {
    this.scene.stop();
    if (!this.noche) { this.onExit?.(); return; }
    this.onEnd?.({ dejado: true, win: false, score: [this.g.goals[0], this.fb.golesParaGanar] });
  }

  finish() {
    const g = this.g;
    this.phase = 'end';
    const [a, b] = g.goals;
    const L = this.fb.lines;
    if (g.winner === 0) sfx.fanfare(); else jingle('jingle_derrota');
    this.card([g.winner === 0 ? fmt(L.victoria, { a, b }) : fmt(L.derrota, { a, b })], '');
    this.arrow.setText('');
    pantallaFinal(this, { y: this.arrow.y + 12 });
  }

  update(time, delta) {
    const g = this.g;
    this.bubbles.update(time);
    if (this.pausa.update()) return;
    this.arrow.setVisible(this.phase !== 'play' && blink(time));
    if (time > this.hideAt) this.hideBox();
    const M_ = this.mine;
    M_.tips.forEach((t) => t.setVisible(time < M_.until && blink(time, 500, 320)));

    if (input.b && (this.phase === 'intro' || this.phase === 'play')) { this.pausa.open(); return; }
    if (this.phase === 'intro') {
      if (input.a) { sfx.confirm(); input.consume(); this.phase = 'play'; this.hideBox(); this.mine.until = time + 6000; }
      this.draw();
      return;
    }
    if (this.phase === 'play') {
      const dt = Math.min(delta, 50);
      const v = this.fb.jugador.velocidad * dt / 1000;
      if (input.held.up) g.py[0] = Math.max(-1, g.py[0] - v);
      if (input.held.down) g.py[0] = Math.min(1, g.py[0] + v);
      // arrastrar el dedo: relativo, donde lo pongas da igual
      if (input.dragY) g.py[0] = Phaser.Math.Clamp(g.py[0] + input.dragY * (H / this.mh) * this.fb.jugador.arrastre, -1, 1);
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
