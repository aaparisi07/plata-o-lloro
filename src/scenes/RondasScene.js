import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { emit } from '../systems/events.js';
import { W, H, addText, drawBox, COLORS, blink } from '../systems/dialog.js';
import {
  newGame, actor, options, apply, decide, nextDeal, step, thinkMs, maniaOf, isAlive, topPlay, valueOf,
} from '../systems/rondas.js';

// LAS RONDAS (docs/fase3.md, sección 6). chars = [tú, ...los demás]; los demás van en círculo arriba
// con su nombre, sus vidas y "apuesta / ganadas"; tus cartas abajo a la izquierda y las apuestas a la derecha.
// Tus manías también cuentan: lo prohibido sale en gris y al pulsarlo sale la frase del personaje.
// Si te eliminan, el resto se juega solo (B para acelerar). Al acabar llama a onEnd({ win, winner }).

const SUIT_LETTER = { oros: 'O', copas: 'C', espadas: 'E', bastos: 'B' };

export default class RondasScene extends Phaser.Scene {
  constructor() { super('Rondas'); }

  init({ chars, onEnd }) {
    this.rd = data.rondas;
    this.U = this.rd.ui;
    this.onEnd = onEnd;
    this.g = newGame(this.rd, chars, { names: chars.map((c) => charName(c)) });
    this.phase = 'play'; // play | summary | sim | end
    this.sel = 0;
    this.say = '';
    this.optsKey = '';
    this.aiAt = 0;
    this.fast = false;
    this.outSaid = new Set();
  }

  create() {
    this.cameras.main.setBackgroundColor('#1d3a4a');
    this.layer = this.add.container(0, Math.max(0, Math.floor((H - 180) / 2)));
    this.aiAt = this.time.now + 600;
    this.redraw();
  }

  // ---------- pintar ----------

  text(x, y, str, color = COLORS.ink) {
    const t = addText(this, x, y, str, color);
    this.layer.add(t);
    return t;
  }

  heart(x, y, full) {
    const g = this.add.graphics();
    g.fillStyle(full ? 0xe5484d : 0x4a3a5a);
    [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]].forEach(([dx, dy, w]) => g.fillRect(x + dx, y + dy, w, 1));
    this.layer.add(g);
  }

  card(x, y, c, { w = 16, h = 22, back = false, gray = false, sel = false, forced = false } = {}) {
    const g = this.add.graphics();
    if (sel) g.fillStyle(0xffcf3f).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0x14101e).fillRect(x - 1, y - 1, w + 2, h + 2);
    this.layer.add(g);
    if (back) {
      g.fillStyle(0x8a2a2a).fillRect(x, y, w, h);
      g.fillStyle(0xb04040).fillRect(x + 2, y + 2, w - 4, h - 4);
      this.layer.add(addText(this, x + w / 2, y + h / 2 - 4, '?', '#f4ead5').setOrigin(0.5, 0));
      return;
    }
    if (c.joker) {
      // el comodín: rayas de colores
      ['#e5484d', '#ffcf3f', '#5ad45a', '#2f6db5', '#b9a9e6'].forEach((col, i) => {
        g.fillStyle(Phaser.Display.Color.HexStringToColor(col).color).fillRect(x, y + (h * i) / 5, w, h / 5 + 1);
      });
      this.layer.add(addText(this, x + w / 2, y + h / 2 - 4, 'J', '#14101e').setOrigin(0.5, 0).setShadow(0, 0, '#000', 0));
      return;
    }
    g.fillStyle(gray ? 0xa8a29a : forced ? 0xffe9a8 : 0xf4ead5).fillRect(x, y, w, h);
    const col = this.rd.suitColors[c.suit];
    g.fillStyle(Phaser.Display.Color.HexStringToColor(col).color).fillRect(x + 1, y + 1, w - 2, 2).fillRect(x + 1, y + h - 3, w - 2, 2);
    const label = c.rank === 1 ? 'A' : String(c.rank);
    this.layer.add(addText(this, x + w / 2, y + 4, label, '#14101e').setOrigin(0.5, 0).setShadow(0, 0, '#000', 0));
    this.layer.add(addText(this, x + w / 2, y + 12, SUIT_LETTER[c.suit], col).setOrigin(0.5, 0).setShadow(0, 0, '#000', 0));
  }

  // dónde va cada uno de los demás: en arco por arriba, de izquierda a derecha
  slots() {
    const others = this.g.chars.map((_, s) => s).filter((s) => s !== 0);
    const k = others.length;
    return others.map((s, i) => {
      const a = Math.PI + ((i + 1) * Math.PI) / (k + 1);
      const r = k > 5 && i % 2 ? 0.6 : 1; // con mucha gente, uno sí y otro no más adentro
      return { s, x: 160 + Math.cos(a) * 138 * r, y: 92 + Math.sin(a) * 80 * r };
    });
  }

  redraw() {
    this.layer.removeAll(true);
    const g = this.g, d = g.deal, U = this.U;
    const o = this.opts;
    const myTurn = this.phase === 'play' && o && o.seat === 0;
    const plays = d.trick.plays;
    const shown = plays.length || !d.tricks.length ? plays : d.tricks[d.tricks.length - 1].plays; // la última baza se queda a la vista
    const playOf = (s) => shown.find((p) => p.seat === s);

    // los demás
    this.slots().forEach(({ s, x, y }) => {
      const alive = isAlive(g, s);
      const col = !alive ? '#6c6577' : actor(g) === s && this.phase === 'play' ? COLORS.acc : COLORS.ink;
      this.text(x, y - 8, g.names[s].slice(0, 8), col).setOrigin(0.5, 0);
      for (let v = 0; v < this.rd.rules.vidas; v++) this.heart(x - 18 + v * 9, y + 2, g.lives[s] > v);
      if (alive && d.bids[s] !== null) this.text(x + 2, y + 1, `${d.bids[s]}/${d.won[s]}`, COLORS.soft);
      // la de la frente: las de los demás se ven
      if (d.frente && alive && d.cards[s][0] && d.phase !== 'done') this.card(x - 8, y + 11, d.cards[s][0]);
      const p = playOf(s);
      if (p) this.card(x + (160 - x) * 0.35 - 8, y + 11 + (70 - y) * 0.25, p.card);
    });

    // tú
    const mine = playOf(0);
    if (mine) this.card(152, 96, mine.card, { sel: d.phase === 'done' && topPlay(g)?.seat === 0 });
    this.text(4, 118, g.names[0], isAlive(g, 0) ? COLORS.acc : '#6c6577');
    for (let v = 0; v < this.rd.rules.vidas; v++) this.heart(4 + g.names[0].length * 8 + 4 + v * 9, 119, g.lives[0] > v);
    if (d.bids[0] !== null) this.text(4 + g.names[0].length * 8 + 26, 118, `${d.bids[0]}/${d.won[0]}`, COLORS.soft);

    // tus cartas (en la frente, la tuya boca abajo)
    if (isAlive(g, 0)) {
      d.cards[0].forEach((c, i) => {
        const oc = myTurn && o.kind === 'card' ? o.cards[i] : null;
        const on = myTurn && o.kind === 'card' && !o.random && i === this.sel;
        this.card(4 + i * 27, 133 - (on ? 3 : 0), c, {
          w: 24, h: 32, back: d.frente && d.phase !== 'done', gray: oc ? !oc.enabled : false, sel: on, forced: oc?.forced,
        });
      });
    }

    // panel de la derecha: lo último que ha pasado y las apuestas
    this.layer.add(drawBox(this.add.graphics(), 140, 116, W - 142, 62));
    const lines = this.say ? [this.say] : g.log.slice(-2);
    const t = this.text(146, 121, '').setWordWrapWidth(W - 154, true).setLineSpacing(2);
    const rows = t.getWrappedText(lines.join('\n'));
    const room = 5;
    t.setText((this.say ? rows.slice(0, room) : rows.slice(-room)).join('\n'));
    if (this.say) t.setColor(COLORS.acc);
    if (myTurn && o.kind === 'bid' && this.betsVisible()) this.drawBids(o);
    if (this.phase === 'sim') this.text(W - 8, 4, this.fast ? U.fast : '', COLORS.acc).setOrigin(1, 0);

    if (this.phase === 'summary') this.drawSummary();
    if (this.phase === 'end') this.drawEnd();
  }

  // Gregor (calma): las apuestas salen tras 1,8 s, también si lo llevas tú
  betsVisible() {
    return maniaOf(this.g, 0).type !== 'calma' || this.time.now - this.turnAt >= this.rd.ai.gregorThinkMs;
  }

  // el selector de apuesta va en el centro de la mesa, que mientras se apuesta está vacío
  drawBids(o) {
    const d = this.g.deal;
    const U = this.U;
    const vals = d.frente ? [...o.values].reverse() : o.values; // en la frente: GANO / PIERDO
    const bw = d.frente ? 64 : 18;
    const total = vals.length * (bw + 4) - 4;
    const x0 = Math.round(W / 2 - total / 2);
    const y = 94;
    this.layer.add(drawBox(this.add.graphics(), 56, y - 16, W - 112, 42));
    this.text(W / 2, y - 10, d.frente ? U.bidFrente : U.bidTitle, COLORS.soft).setOrigin(0.5, 0);
    vals.forEach((v, k) => {
      const x = x0 + k * (bw + 4);
      const on = k === this.sel;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xffcf3f : 0x14101e).fillRect(x - 1, y + 3, bw + 2, 16);
      g.fillStyle(!v.enabled ? 0x55505e : v.forced ? 0x8a2a2a : 0x2b1f4a).fillRect(x, y + 4, bw, 14);
      this.layer.add(g);
      const label = d.frente ? (v.n ? U.gano : U.pierdo) : String(v.n);
      this.text(x + bw / 2, y + 7, label, v.enabled ? COLORS.ink : '#8b8794').setOrigin(0.5, 0);
    });
  }

  drawSummary() {
    const g = this.g, d = g.deal, U = this.U;
    const n = d.order.length;
    this.layer.add(drawBox(this.add.graphics(), 20, 8, W - 40, 22 + n * 10 + 22));
    this.text(28, 14, U.summary, COLORS.acc);
    d.order.forEach((s, i) => {
      const y = 26 + i * 10;
      const lost = d.summary.losers.some((l) => l.seat === s);
      const out = d.summary.out.includes(s);
      this.text(28, y, g.names[s], out ? '#ff6b6b' : lost ? '#ffb3b3' : COLORS.ink);
      this.text(130, y, `${d.bids[s]}/${d.won[s]}`, COLORS.soft);
      for (let v = 0; v < this.rd.rules.vidas; v++) this.heart(170 + v * 9, y + 1, g.lives[s] > v);
      if (out) this.text(196, y, U.outShort, '#ff6b6b');
    });
    const foot = d.summary.repeat ? U.allOut : !d.summary.losers.length ? U.nobody : U.next;
    const f = this.text(28, 26 + n * 10 + 2, '', COLORS.acc).setWordWrapWidth(W - 60, true);
    f.setText(f.getWrappedText(foot).slice(0, 2).join('\n'));
  }

  drawEnd() {
    const g = this.g;
    this.layer.add(drawBox(this.add.graphics(), 40, 50, W - 80, 40));
    this.text(W / 2, 58, fmt(this.U.winner, { name: g.names[g.winner] }), COLORS.acc).setOrigin(0.5, 0);
    this.text(W / 2, 72, this.U.end).setOrigin(0.5, 0);
    if (blink(this.time.now)) this.text(W - 50, 80, '▼', COLORS.acc);
  }

  // ---------- flujo ----------

  refreshOptions() {
    const g = this.g;
    const s = actor(g);
    if (s === null) { this.opts = null; return; }
    const o = options(g, s);
    const key = `${g.dealNo}|${g.deal.phase}|${g.deal.bidIdx}|${g.deal.trick.k}|${g.deal.trick.plays.length}|${s}`;
    const changed = key !== this.optsKey;
    this.opts = o;
    this.optsKey = key;
    if (changed && s === 0) {
      this.turnAt = this.time.now;
      if (o.kind === 'bid') {
        const vals = g.deal.frente ? [...o.values].reverse() : o.values;
        const f = vals.findIndex((v) => v.forced && v.enabled);
        this.sel = f >= 0 ? f : Math.max(0, vals.findIndex((v) => v.enabled));
      } else {
        const f = o.cards.findIndex((c) => c.forced && c.enabled);
        this.sel = f >= 0 ? f : Math.max(0, o.cards.findIndex((c) => c.enabled));
      }
      const line = o.lines[0] || (o.random ? maniaOf(g, 0).line : null);
      this.say = line ? `${g.names[0]}: ${line}` : '';
    }
  }

  afterMove() {
    const g = this.g;
    if (g.deal.phase === 'done') {
      // el chat comenta las eliminaciones
      g.deal.summary.out.forEach((s) => {
        if (this.outSaid.has(s)) return;
        this.outSaid.add(s);
        const alive = g.chars.map((_, k) => k).filter((k) => isAlive(g, k) && k !== 0);
        const mocker = alive.length ? g.chars[alive[Math.floor(Math.random() * alive.length)]] : null;
        emit('rondas_out', { ids: { out: g.chars[s], ...(mocker ? { mocker } : {}) } });
      });
      if (this.phase === 'sim') {
        if (g.over) { this.phase = 'end'; sfx.fanfare(); }
      } else {
        this.phase = 'summary';
        sfx.page();
      }
    }
    this.refreshOptions();
    this.redraw();
  }

  playerAct(a) {
    if (!apply(this.g, 0, a)) { sfx.bump(); return; }
    sfx.confirm();
    this.say = '';
    this.aiAt = this.time.now;
    this.afterMove();
  }

  blocked(reason) {
    sfx.bump();
    this.say = `${this.g.names[0]}: ${reason || maniaOf(this.g, 0).line || ''}`;
    this.redraw();
  }

  finish() {
    const g = this.g;
    input.consume();
    const cb = this.onEnd;
    const out = { win: g.winner === 0, winner: g.chars[g.winner] };
    this.scene.stop();
    if (cb) cb(out);
  }

  update(time) {
    const g = this.g;

    if (this.phase === 'end') {
      if (blink(time) !== this.lastBlink) { this.lastBlink = blink(time); this.redraw(); }
      if (input.a) { sfx.confirm(); this.finish(); }
      return;
    }

    if (this.phase === 'summary') {
      if (!input.a) return;
      sfx.confirm();
      if (g.over) { this.phase = 'end'; sfx.fanfare(); this.redraw(); return; }
      nextDeal(g);
      // si te han eliminado, el resto de la partida se juega solo
      this.phase = isAlive(g, 0) ? 'play' : 'sim';
      if (this.phase === 'sim') this.say = this.U.youOut;
      this.aiAt = time + 400;
      this.refreshOptions();
      this.redraw();
      return;
    }

    if (this.phase === 'sim') {
      if (input.b) { this.fast = !this.fast; sfx.cursor(); }
      if (time - this.aiAt < (this.fast ? 40 : 220)) return;
      this.aiAt = time;
      step(g);
      if (g.deal.phase === 'done') {
        this.afterMove();
        if (!g.over) { nextDeal(g); }
      }
      this.refreshOptions();
      this.redraw();
      return;
    }

    this.refreshOptions();
    const o = this.opts;
    if (!o) return;

    // turno de la máquina
    if (o.seat !== 0) {
      if (time - this.aiAt < thinkMs(g, o.seat)) return;
      apply(g, o.seat, decide(g, o.seat));
      this.aiAt = time;
      sfx.cursor();
      this.afterMove();
      return;
    }

    // tu turno
    const d = input.dir;
    if (o.kind === 'bid') {
      if (!this.betsVisible()) return;
      if (this.turnAt !== this.shownAt) { this.shownAt = this.turnAt; this.redraw(); } // Gregor: salen ahora
      const vals = g.deal.frente ? [...o.values].reverse() : o.values;
      if (d === 'left' || d === 'up') { this.sel = (this.sel + vals.length - 1) % vals.length; sfx.cursor(); this.redraw(); }
      if (d === 'right' || d === 'down') { this.sel = (this.sel + 1) % vals.length; sfx.cursor(); this.redraw(); }
      if (input.a) {
        if (o.random) { this.playerAct({ type: 'bid', random: true }); return; }
        const v = vals[this.sel];
        if (!v.enabled) { this.blocked(v.reason); return; }
        this.playerAct({ type: 'bid', n: v.n });
      }
      return;
    }
    const n = o.cards.length;
    if (!o.random) {
      if (d === 'left') { this.sel = (this.sel + n - 1) % n; sfx.cursor(); this.redraw(); }
      if (d === 'right') { this.sel = (this.sel + 1) % n; sfx.cursor(); this.redraw(); }
    }
    if (input.a) {
      if (o.random) { this.playerAct({ type: 'card', random: true }); return; }
      const c = o.cards[this.sel];
      if (!c.enabled) { this.blocked(c.reason); return; }
      this.playerAct({ type: 'card', index: c.i });
    }
  }
}
