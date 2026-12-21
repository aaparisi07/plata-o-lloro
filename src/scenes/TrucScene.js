import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import {
  newGame, nextHand, actor, options, apply, decide, senya, teamOf, cardLabel,
} from '../systems/trucEngine.js';

// Mesa de truc valenciano (docs/minijuegos.md). Dos modos:
//   mode 'game': 2 contra 2 a 2 camas de 12 piedras. seats = [tú, rival derecha, compañero, rival izquierda]
//   mode 'cis' : la trampa de Cis, una mano 1 contra 1. seats = [tú, cis]
// Las reglas forced de tu personaje se aplican con los botones: el obligado lleva OBLIGADO,
// los bloqueados salen en gris y al bloquear algo sale su frase.
// Al acabar llama a onEnd({ win, jocFora, result, score, seats }).

const SUITS = { oros: 'OROS', copas: 'COPAS', espadas: 'ESPAD', bastos: 'BASTO' };
const BET_TYPES = ['envido', 'torno', 'falta', 'truc'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export default class TrucScene extends Phaser.Scene {
  constructor() { super('Truc'); }

  init({ mode, seats, onEnd }) {
    this.truc = data.truc;
    this.U = this.truc.ui;
    this.modeGame = mode || 'cis';
    this.onEnd = onEnd;
    const cis = this.modeGame === 'cis';
    this.g = newGame(this.truc, seats, { singleHand: cis, mano: cis ? 1 : undefined });
    this.g.charNames = seats.map((id) => charName(id));
    this.zone = 'cards';
    this.sel = 0;
    this.btn = 0;
    this.say = '';
    this.phase = 'play'; // play | handEnd | gameEnd | senya
    this.opts = null;
    this.optsKey = '';
    this.decisionAt = 0;
    this.handLogStart = 0;
    this.buttons = [];
  }

  create() {
    this.cameras.main.setBackgroundColor('#1d4a2c');
    this.layer = this.add.container(0, 0);
    this.aiAt = this.time.now + 400;
    this.refreshOptions();
    this.redraw();
  }

  // ---------- posiciones ----------

  seatPos(s) {
    if (this.g.n === 2) return s === 0 ? { x: 160, y: 140 } : { x: 160, y: 16 };
    return [{ x: 160, y: 140 }, { x: W - 4, y: 50 }, { x: 160, y: 4 }, { x: 4, y: 50 }][s];
  }

  tablePos(s) {
    if (this.g.n === 2) return s === 0 ? { x: 160, y: 72 } : { x: 160, y: 38 };
    return [{ x: 160, y: 72 }, { x: 192, y: 54 }, { x: 160, y: 36 }, { x: 128, y: 54 }][s];
  }

  // ---------- pintar ----------

  card(x, y, c, { big = false, gray = false, sel = false } = {}) {
    const w = big ? 30 : 22, h = big ? 40 : 30;
    const g = this.add.graphics();
    if (sel) g.fillStyle(0xffcf3f).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0x14101e).fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(gray ? 0xa8a29a : 0xf4ead5).fillRect(x, y, w, h);
    const col = this.truc.suitColors[c.suit];
    g.fillStyle(Phaser.Display.Color.HexStringToColor(col).color).fillRect(x + 2, y + 2, w - 4, 2).fillRect(x + 2, y + h - 4, w - 4, 2);
    const t1 = addText(this, x + w / 2, y + (big ? 9 : 7), cardLabel(c), '#14101e').setOrigin(0.5, 0).setShadow(0, 0, '#000', 0);
    const t2 = addText(this, x + w / 2, y + (big ? 25 : 18), SUITS[c.suit].slice(0, 3), col).setOrigin(0.5, 0).setShadow(0, 0, '#000', 0);
    if (!big) t2.setScale(0.75);
    this.layer.add([g, t1, t2]);
  }

  text(x, y, str, color = COLORS.ink) {
    const t = addText(this, x, y, str, color);
    this.layer.add(t);
    return t;
  }

  // texto partido en filas de 26 letras: enseña las primeras (o las últimas) n filas
  rows(x, y, str, n, color, last) {
    const t = this.text(x, y, '', color).setWordWrapWidth(206, true);
    let r = t.getWrappedText(str);
    r = last ? r.slice(-n) : r.slice(0, n);
    t.setText(r.join('\n')).setLineSpacing(2);
    return t;
  }

  box(x, y, w, h) {
    this.layer.add(drawBox(this.add.graphics(), x, y, w, h));
  }

  redraw() {
    this.layer.removeAll(true);
    const g = this.g, h = g.hand, U = this.U;

    // marcador: piedras y camas (palitos)
    if (this.modeGame === 'game') {
      this.box(2, 2, 116, 30);
      [0, 1].forEach((t) => {
        const y = 7 + t * 11;
        this.text(8, y, U.teams[t], t === 0 ? COLORS.acc : COLORS.ink);
        this.text(88, y, String(g.piedras[t]), t === 0 ? COLORS.acc : COLORS.ink).setOrigin(1, 0);
        this.text(94, y, '|'.repeat(g.camas[t]), COLORS.acc);
      });
    } else {
      this.text(4, 4, this.truc.cisTruquet.texts.title, COLORS.acc);
    }

    // los demás jugadores: nombre, cartas boca abajo y seña
    for (let s = 1; s < g.n; s++) {
      const p = this.seatPos(s);
      const align = p.x > 200 ? 1 : p.x < 100 ? 0 : 0.5;
      this.text(p.x, p.y, g.charNames[s], teamOf(s) === 0 ? COLORS.acc : COLORS.ink).setOrigin(align, 0);
      if (h.done) {
        h.dealt[s].forEach((c, i) => {
          const bx = align === 1 ? p.x - 24 * (3 - i) + 2 : align === 0 ? p.x + 24 * i : p.x - 36 + 24 * i;
          this.card(bx, p.y + 10, c);
        });
      } else {
        h.cards[s].forEach((_, i) => {
          const bx = align === 1 ? p.x - 12 * (3 - i) : align === 0 ? p.x + 12 * i : p.x - 18 + 12 * i;
          const gr = this.add.graphics();
          gr.fillStyle(0x14101e).fillRect(bx, p.y + 10, 11, 15);
          gr.fillStyle(0x8a2a2a).fillRect(bx + 1, p.y + 11, 9, 13);
          this.layer.add(gr);
        });
      }
      // señas: la de tu compañero, al lado de su nombre; las rivales que has pillado, debajo de sus cartas
      const sg = h.sent[s];
      if (sg && !h.done && (s === 2 || h.spied[s])) {
        let str = this.truc.senyes[sg.card]?.text || '';
        if (sg.envit && this.truc.senyes[sg.envit]) str += `, ${this.truc.senyes[sg.envit].text}`;
        if (s === 2) {
          this.text(p.x + 44, p.y + 12, str, '#e9edef').setWordWrapWidth(110, true);
        } else {
          this.text(p.x, p.y + 28, `${str}\n${U.spied}`, '#c9c4d6').setOrigin(align, 0).setWordWrapWidth(112, true).setAlign(align === 1 ? 'right' : 'left');
        }
      }
    }

    // la baza en juego (o la última que se ha cerrado)
    const table = h.table.length ? h.table : (h.bazaLog[h.bazaLog.length - 1] || []);
    table.forEach(({ seat, card }) => { const p = this.tablePos(seat); this.card(p.x - 11, p.y, card); });

    // tu mano
    const o = this.opts;
    this.text(4, 138, g.charNames[0], COLORS.acc);
    if (g.profiles[0].forced === 'mentiraCadaMano' && h.lie[0]?.pending && !h.done) this.text(2, 150, U.liePending, '#ff6b6b').setWordWrapWidth(72, true).setLineSpacing(2);
    const mine = h.done ? h.dealt[0] : h.cards[0];
    const cardsOn = o && o.seat === 0 && o.cardsEnabled && this.phase === 'play';
    mine.forEach((c, i) => {
      const on = this.zone === 'cards' && cardsOn && !o.randomCard && i === this.sel;
      this.card(76 + i * 36, 136 - (on ? 3 : 0), c, { big: true, gray: !cardsOn && !h.done, sel: on });
    });

    // registro: lo último que ha pasado
    this.box(2, 100, 216, 26);
    this.rows(7, 104, g.log.slice(-3).join('\n'), 2, COLORS.ink, true);

    this.drawButtons();

    let say = this.say;
    if (!say && cardsOn && o.randomCard) say = U.pickRandom;
    if (say) {
      this.box(2, 74, 216, 27);
      this.rows(7, 78, say, 2, COLORS.acc, false);
    }
    if (this.phase === 'handEnd' || this.phase === 'gameEnd') this.drawEnd();
    if (this.phase === 'senya') this.drawSenyaPicker();
  }

  // los botones del jugador (columna derecha)
  buttonList() {
    const o = this.opts;
    if (!o || o.seat !== 0 || this.phase !== 'play') return [];
    const B = this.U.buttons;
    const p = this.g.profiles[0];
    // Gregor: los botones de apuesta aparecen tras 1,8 s
    const hideBets = p.forced === 'calma' && this.time.now - this.decisionAt < p.thinkMs;
    const list = o.actions
      .filter((a) => !(hideBets && BET_TYPES.includes(a.type)))
      .map((a) => ({ ...a, label: a.type === 'truc' ? B.truc[a.level - 1] : B[a.type] }));
    if (o.canSenya) list.push({ type: 'senya', label: B.senya, enabled: true, forced: false });
    return list;
  }

  drawButtons() {
    const list = this.buttonList();
    this.buttons = list;
    if (this.btn >= list.length) this.btn = Math.max(0, list.length - 1);
    let y = 102;
    const x = 222, w = 95;
    list.forEach((b, i) => {
      const h = b.forced ? 19 : 11;
      const on = this.zone === 'buttons' && i === this.btn;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xffcf3f : 0x14101e).fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle(!b.enabled ? 0x55505e : b.forced ? 0x8a2a2a : 0x2b1f4a).fillRect(x, y, w, h);
      this.layer.add(g);
      this.text(x + w / 2, y + 2, b.label, b.enabled ? COLORS.ink : '#8b8794').setOrigin(0.5, 0);
      if (b.forced) this.text(x + w / 2, y + 11, this.U.forcedTag, '#ffcf3f').setOrigin(0.5, 0).setScale(0.75);
      y += h + 3;
    });
  }

  drawEnd() {
    const g = this.g, U = this.U;
    this.box(8, 18, W - 16, 100);
    let foot = U.nextHand;
    if (this.phase === 'gameEnd') {
      if (this.modeGame === 'cis') foot = this.truc.cisTruquet.texts[this.result()];
      else foot = fmt(g.winner === 0 ? U.gameWin : U.gameLose, { a: g.camas[0], b: g.camas[1] });
    }
    // lo que ha pasado en la mano (sin las cartas tiradas) y, debajo, el resultado
    const f = this.text(16, 0, foot, COLORS.acc).setWordWrapWidth(W - 40, true);
    const fr = f.getWrappedText(foot).slice(0, 3);
    f.setText(fr.join('\n')).setLineSpacing(2);
    const room = 8 - fr.length;
    const t = this.text(16, 24, '').setWordWrapWidth(W - 40, true).setLineSpacing(2);
    const shown = g.log.slice(this.handLogStart).filter((l) => !/ tira /.test(l)).join('\n');
    t.setText(t.getWrappedText(shown).slice(-room).join('\n'));
    f.y = 24 + room * 10 + 2;
    if (blink(this.time.now)) this.text(W - 22, 104, '▼', COLORS.acc);
  }

  senyaKeys() {
    // Ra puede hacer cualquier seña (y así mentir); los demás hacen la suya
    if (this.g.profiles[0].forced === 'mentiraCadaMano') return ['1espadas', '1bastos', '7espadas', '7oros', 'tres', 'cec'];
    return [this.g.hand.senyas[0].card];
  }

  drawSenyaPicker() {
    const keys = this.senyaKeys();
    this.box(30, 20, 260, 20 + keys.length * 11);
    this.text(38, 26, fmt(this.U.senyaTitle, { name: this.g.charNames[2] }), COLORS.acc);
    keys.forEach((k, i) => {
      const on = i === this.senyaSel;
      this.text(38, 37 + i * 11, `${on ? '▶' : ' '} ${this.truc.senyes[k].text}`, on ? COLORS.acc : COLORS.ink);
    });
  }

  // ---------- flujo ----------

  result() {
    const w = this.g.winner;
    return w === null ? 'tie' : w === 0 ? 'win' : 'lose';
  }

  keyOf(o) {
    const h = this.g.hand;
    return `${this.g.handNo}|${o.seat}|${o.mode}|${h.cards[0].length}|${h.envit.state}|${h.truc.level}|${o.actions.map((a) => a.type + a.enabled + a.forced).join()}|${o.cardsEnabled}`;
  }

  refreshOptions() {
    const g = this.g;
    if (g.hand.done || g.over) { this.opts = null; return; }
    const s = actor(g);
    const o = options(g, s);
    const key = this.keyOf(o);
    const changed = key !== this.optsKey;
    this.opts = o;
    this.optsKey = key;
    if (s === 0 && changed) {
      this.decisionAt = this.time.now;
      this.zone = o.cardsEnabled ? 'cards' : 'buttons';
      const f = o.actions.findIndex((a) => a.forced && a.enabled);
      this.btn = f >= 0 ? f : Math.max(0, o.actions.findIndex((a) => a.enabled));
      this.sel = Math.max(0, Math.min(this.sel, g.hand.cards[0].length - 1));
      // al bloquear algo sale la frase del personaje
      this.say = o.lines.length ? `${g.charNames[0]}: ${o.lines[0]}` : '';
    }
  }

  // después de cada jugada
  afterMove(seat, wasCard) {
    const g = this.g;
    // los que no saben jugar: el compañero se enfada y los rivales se ríen
    if (wasCard && g.profiles[seat].noSabe && (seat === 0 || Math.random() < 0.35)) {
      const L = this.truc.lines;
      const own = L[g.chars[seat]];
      if (own && Math.random() < 0.5) g.log.push(`${g.charNames[seat]}: ${pick(own)}`);
      if (g.n === 4) g.log.push(`${g.charNames[(seat + 2) % 4]}: ${pick(L.noSabenCompaneroEnfadado)}`);
      g.log.push(`${g.charNames[(seat + 1) % g.n]}: ${pick(L.noSabenRivalesRien)}`);
    }
    if (g.hand.done) {
      this.phase = g.over ? 'gameEnd' : 'handEnd';
      this.say = '';
      sfx.page();
    }
    this.refreshOptions();
    this.redraw();
  }

  playerAct(action) {
    if (!apply(this.g, 0, action)) { sfx.bump(); return; }
    sfx.confirm();
    this.say = '';
    this.aiAt = this.time.now;
    this.afterMove(0, action.type === 'card');
  }

  blocked(reason) {
    sfx.bump();
    this.say = `${this.g.charNames[0]}: ${reason || this.U.blockedDefault}`;
    this.redraw();
  }

  update(time) {
    const g = this.g;

    if (this.phase === 'handEnd' || this.phase === 'gameEnd') {
      this.redraw();
      if (!input.a) return;
      sfx.confirm();
      if (this.phase === 'gameEnd') {
        input.consume();
        const cb = this.onEnd;
        const out = { win: g.winner === 0, jocFora: g.jocFora && g.winner === 0, result: this.result(), score: [...g.camas], seats: g.chars };
        this.scene.stop();
        if (cb) cb(out);
        return;
      }
      nextHand(g);
      this.handLogStart = g.log.length;
      this.phase = 'play';
      this.aiAt = time;
      this.refreshOptions();
      this.redraw();
      return;
    }

    if (this.phase === 'senya') {
      const keys = this.senyaKeys();
      if (input.dir === 'up') { this.senyaSel = (this.senyaSel + keys.length - 1) % keys.length; sfx.cursor(); this.redraw(); }
      if (input.dir === 'down') { this.senyaSel = (this.senyaSel + 1) % keys.length; sfx.cursor(); this.redraw(); }
      if (input.b) { this.phase = 'play'; this.redraw(); return; }
      if (input.a) {
        const k = keys[this.senyaSel];
        const real = g.hand.senyas[0];
        senya(g, 0, k, k === real.card ? real.envit : null);
        g.log.push(fmt(this.U.senyaSent, { name: g.charNames[2], text: this.truc.senyes[k].text }));
        sfx.confirm();
        this.phase = 'play';
        this.optsKey = '';
        this.refreshOptions();
        this.redraw();
      }
      return;
    }

    this.refreshOptions();
    const o = this.opts;
    if (!o) return;

    // turno de la máquina: piensa un rato (Gregor, 1,8 s)
    if (o.seat !== 0) {
      const wait = g.profiles[o.seat].thinkMs || 700;
      if (time - this.aiAt < wait) return;
      const a = decide(g, o.seat);
      if (!apply(g, o.seat, a)) apply(g, o.seat, o.cardsEnabled ? { type: 'card', random: true } : { type: o.actions.find((x) => x.enabled).type });
      this.aiAt = time;
      if (a.type === 'card') sfx.cursor(); else sfx.page();
      this.afterMove(o.seat, a.type === 'card');
      return;
    }

    // turno del jugador
    const list = this.buttonList();
    let dirty = list.length !== this.buttons.length; // Gregor: cuando salen los botones
    const d = input.dir;
    if (this.zone === 'cards') {
      const n = g.hand.cards[0].length;
      if (d === 'left' && !o.randomCard) { this.sel = (this.sel + n - 1) % n; sfx.cursor(); dirty = true; }
      if (d === 'right' && !o.randomCard) { this.sel = (this.sel + 1) % n; sfx.cursor(); dirty = true; }
      if (d === 'up' && list.length) { this.zone = 'buttons'; sfx.cursor(); dirty = true; }
      if (input.a) {
        if (!o.cardsEnabled) { this.blocked(o.lines[0]); return; }
        this.playerAct(o.randomCard ? { type: 'card', random: true } : { type: 'card', index: this.sel });
        return;
      }
    } else {
      const n = Math.max(1, list.length);
      if (d === 'up') { this.btn = (this.btn + n - 1) % n; sfx.cursor(); dirty = true; }
      if (d === 'down') { this.btn = (this.btn + 1) % n; sfx.cursor(); dirty = true; }
      if ((d === 'left' || input.b) && o.cardsEnabled) { this.zone = 'cards'; sfx.cursor(); dirty = true; }
      if (input.a && list[this.btn]) {
        const b = list[this.btn];
        if (b.type === 'senya') { this.phase = 'senya'; this.senyaSel = 0; sfx.confirm(); this.redraw(); return; }
        if (!b.enabled) { this.blocked(b.reason); return; }
        this.playerAct({ type: b.type });
        return;
      }
      if (!list.length && o.cardsEnabled) { this.zone = 'cards'; dirty = true; }
    }
    if (dirty) this.redraw();
  }
}
