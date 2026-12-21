import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import {
  newMatch, playerInput, shoot, molinillo, timingAt, shooterOf,
} from '../systems/futbolin.js';

// Futbolín 2 contra 2 en la carpa (docs/minijuegos.md, sección 2; números en futbolin.json).
// teams = [{ fwd, gk }, { fwd, gk }], el 0 es el tuyo; role = tu sitio ('fwd' | 'gk').
// Cuando chutas tú o paras tú sale la barra: A en el centro. Aporrear A es molinillo.
// Al acabar llama a onEnd({ win, score: [a, b] }).

const ROD = { fwd0: 206, gk0: 62, fwd1: 114, gk1: 258 }; // x de cada barra (tú atacas hacia la derecha)
const TABLE = { x: 40, y: 26, w: 240, h: 76 };

export default class FutbolinScene extends Phaser.Scene {
  constructor() { super('Futbolin'); }

  init({ teams, role, onEnd }) {
    this.fb = data.futbolin;
    this.U = this.fb.ui;
    this.onEnd = onEnd;
    this.m = newMatch(this.fb, teams, role || 'fwd');
    this.phase = 'intro'; // intro | ai | bar | presses | result | end
    this.msg = [];
    this.presses = [];
  }

  create() {
    this.cameras.main.setBackgroundColor('#2a1d3a');
    const g = this.add.graphics();
    // mesa
    g.fillStyle(0x14101e).fillRect(TABLE.x - 4, TABLE.y - 4, TABLE.w + 8, TABLE.h + 8);
    g.fillStyle(0x2f7d3a).fillRect(TABLE.x, TABLE.y, TABLE.w, TABLE.h);
    g.fillStyle(0xf4ead5).fillRect(TABLE.x + TABLE.w / 2, TABLE.y, 1, TABLE.h);
    g.lineStyle(1, 0xf4ead5).strokeCircle(TABLE.x + TABLE.w / 2, TABLE.y + TABLE.h / 2, 12);
    // porterías
    g.fillStyle(0xf4ead5).fillRect(TABLE.x - 4, TABLE.y + 26, 4, 24).fillRect(TABLE.x + TABLE.w, TABLE.y + 26, 4, 24);
    // barras
    Object.values(ROD).forEach((x) => g.fillStyle(0x9aa0a6).fillRect(x, TABLE.y - 4, 2, TABLE.h + 8));

    const [mine, theirs] = this.m.teams;
    const player = (id, x, dir, mineTeam) => {
      this.add.sprite(x + 1, TABLE.y + TABLE.h / 2 + 12, `${id}_mapa`, standFrame(dir)).setOrigin(0.5, 1);
      // los tuyos con el nombre arriba y los rivales abajo, para que no se pisen
      const y = mineTeam ? TABLE.y + TABLE.h / 2 - 32 : TABLE.y + TABLE.h / 2 + 14;
      addText(this, x + 1, y, charName(id), mineTeam ? COLORS.acc : COLORS.ink).setOrigin(0.5, 0);
    };
    player(mine.fwd, ROD.fwd0, 'right', true);
    player(mine.gk, ROD.gk0, 'right', true);
    player(theirs.fwd, ROD.fwd1, 'left', false);
    player(theirs.gk, ROD.gk1, 'left', false);

    this.ball = this.add.circle(TABLE.x + TABLE.w / 2, TABLE.y + TABLE.h / 2 - 8, 3, 0xffffff).setStrokeStyle(1, 0x14101e);
    this.score = addText(this, W / 2, 4, '', COLORS.acc).setOrigin(0.5, 0);
    this.ballText = addText(this, W - 4, 15, '', COLORS.soft).setOrigin(1, 0);
    const roleTag = this.U.roles[this.m.playerRole];
    addText(this, 4, 15, roleTag, COLORS.soft);

    this.box = drawBox(this.add.graphics(), 2, 112, W - 4, 66);
    this.lines = addText(this, 10, 120, '').setWordWrapWidth(W - 20, true);
    this.barG = this.add.graphics();
    this.arrow = addText(this, W - 20, 164, '▼', COLORS.acc).setVisible(false);

    this.refresh();
    this.show([this.U.title, fmt(this.U.matchup, { a: charName(mine.fwd), b: charName(mine.gk), c: charName(theirs.fwd), d: charName(theirs.gk) }), this.U.start]);
  }

  refresh() {
    const m = this.m;
    this.score.setText(`${this.U.teams[0]} ${m.goals[0]} - ${m.goals[1]} ${this.U.teams[1]}`);
    this.ballText.setText(m.golden ? this.U.golden : fmt(this.U.ball, { n: Math.min(m.ball, this.fb.bolas), t: this.fb.bolas }));
  }

  show(lines) {
    this.msg = lines;
    this.lines.setText(lines.join('\n'));
  }

  // la bola delante del que chuta
  placeBall() {
    const m = this.m;
    const x = m.poss === 0 ? ROD.fwd0 + 10 : ROD.fwd1 - 10;
    this.ball.setPosition(x, TABLE.y + TABLE.h / 2 - 8);
  }

  // siguiente chute: o lo hace la máquina o sale la barra
  nextShot() {
    const m = this.m;
    this.refresh();
    if (m.over) { this.finish(); return; }
    this.placeBall();
    const who = playerInput(m);
    const pre = [];
    if (m.free) pre.push(this.U.freeKick);
    pre.push(fmt(this.U.shoots, { name: charName(shooterOf(m)) }));
    if (who) {
      this.phase = 'bar';
      this.barT0 = this.time.now;
      this.who = who;
      this.show([...pre, who === 'shoot' ? this.U.pressShoot : this.U.pressSave]);
    } else {
      this.phase = 'ai';
      this.aiAt = this.time.now + 900;
      this.show(pre);
    }
  }

  barPos(time) {
    const per = this.fb.barra.periodoMs;
    const t = ((time - this.barT0) % per) / per;
    return t < 0.5 ? t * 2 : 2 - t * 2;
  }

  drawBar(time) {
    const g = this.barG.clear();
    if (this.phase !== 'bar' && this.phase !== 'presses') return;
    const x = 60, y = 158, w = 200, h = 10;
    const B = this.fb.barra;
    g.fillStyle(0x14101e).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0xd94b4b).fillRect(x, y, w, h);
    g.fillStyle(0xffcf3f).fillRect(x + w * (0.5 - B.bien / 2), y, w * B.bien, h);
    g.fillStyle(0x5ad45a).fillRect(x + w * (0.5 - B.perfecto / 2), y, w * B.perfecto, h);
    const p = this.phase === 'bar' ? this.barPos(time) : this.stopAt;
    g.fillStyle(0xffffff).fillRect(x + w * p - 1, y - 4, 3, h + 8);
  }

  resolve(res, pre = []) {
    const m = this.m;
    const out = [...pre];
    if (res.timing && (this.who === 'shoot' || this.who === 'save')) {
      const t = this.who === 'shoot' ? res.timing : res.parada;
      out.push(`${this.U.timing[t]}  ${fmt(this.U.chance, { p: res.chance })}`);
    } else if (res.chance !== undefined) out.push(fmt(this.U.chance, { p: res.chance }));
    out.push(res.line);
    if (res.lost) out.push(this.U.lost);
    if (!m.over && m.golden && m.shots === 0 && !this.goldenSaid) { this.goldenSaid = true; out.push(this.U.goldenStart); }
    // animación de la bola
    if (res.goal) {
      const gx = res.team === 0 ? TABLE.x + TABLE.w + 2 : TABLE.x - 2;
      this.tweens.add({ targets: this.ball, x: gx, y: TABLE.y + TABLE.h / 2, duration: 250 });
      this.cameras.main.shake(150, 0.006);
      if (res.team === 0) sfx.fanfare(); else sfx.hitMe();
    } else {
      sfx.bump();
      this.tweens.add({ targets: this.ball, x: this.ball.x + (res.team === 0 ? 30 : -30), y: this.ball.y + 14, duration: 200, yoyo: true });
    }
    this.who = null;
    this.phase = 'result';
    this.refresh();
    this.show(out.slice(-4));
  }

  finish() {
    const m = this.m;
    this.phase = 'end';
    const [a, b] = m.goals;
    const L = this.fb.lines;
    this.show([m.winner === 0 ? fmt(L.victoria, { a, b }) : fmt(L.derrota, { a, b }), this.U.end]);
  }

  update(time) {
    const m = this.m;
    this.drawBar(time);
    this.arrow.setVisible(['intro', 'result', 'end'].includes(this.phase) && blink(time));

    if (this.phase === 'intro') {
      if (input.a) { sfx.confirm(); this.nextShot(); }
      return;
    }
    if (this.phase === 'ai') {
      if (time >= this.aiAt) this.resolve(shoot(m));
      return;
    }
    if (this.phase === 'bar') {
      if (input.a) {
        // primera pulsación: se para la barra y se cuentan las que vengan detrás (molinillo)
        this.stopAt = this.barPos(time);
        this.presses = [time];
        this.phase = 'presses';
        sfx.cursor();
      }
      return;
    }
    if (this.phase === 'presses') {
      if (input.a) this.presses.push(time);
      const M = this.fb.molinillo;
      if (this.presses.length >= M.pulsaciones) {
        const r = molinillo(m);
        sfx.bump();
        this.cameras.main.shake(120, 0.004);
        this.who = null;
        this.phase = 'result';
        this.show([r.line]);
        return;
      }
      if (time - this.presses[0] >= M.ventanaMs) {
        const t = timingAt(this.fb, this.stopAt);
        this.resolve(shoot(m, this.who === 'shoot' ? { timing: t } : { parada: t }));
      }
      return;
    }
    if (this.phase === 'result') {
      if (input.a) { sfx.confirm(); this.nextShot(); }
      return;
    }
    if (this.phase === 'end' && input.a) {
      sfx.confirm();
      input.consume();
      const cb = this.onEnd;
      const out = { win: m.winner === 0, score: [...m.goals] };
      this.scene.stop();
      if (cb) cb(out);
    }
  }
}
