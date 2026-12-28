import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { comenta } from '../systems/vida.js';
import { emit } from '../systems/events.js';
import { W, H, addText, drawBox, COLORS, OFF_BG, blink, ultimasEnteras, fitText } from '../systems/dialog.js';
import { drawCard } from '../systems/cards.js';
import { fitPic, fondo, hiRes, loadMini } from '../systems/minigfx.js';
import { Pausa } from '../systems/pausa.js';
import { Bubbles } from '../systems/bubbles.js';
import {
  newGame, actor, options, apply, decide, nextDeal, step, thinkMs, maniaOf, isAlive, trickOpener,
} from '../systems/rondas.js';

// LAS RONDAS (docs/fase3.md, sección 6, y docs/fase4.md, sección 5). chars = [tú, ...los demás].
// La mesa es una fila de izquierda a derecha en el orden de juego del reparto (con más de 5, dos filas
// que se leen seguidas). Cada uno lleva debajo su nombre, sus vidas, "apuesta/ganadas" y su carta jugada;
// la flecha ▼ marca a quien le toca y la ficha amarilla al que abre la baza. Tu mano va abajo, en grande.
// Las apuestas salen en globo grande; los piques y los rezos, en globo pequeño que no para el juego.
// La caja de abajo cuenta solo la partida; B enseña el historial del reparto.
// Si te eliminan, el resto se juega solo (A para acelerar). Al acabar llama a onEnd({ win, winner }).

const SAY_RE = /^[^\s:]+: /; // "NOMBRE: frase" va en globo, no en la caja de abajo

export default class RondasScene extends Phaser.Scene {
  constructor() { super('Rondas'); }

  init({ chars, onEnd, onExit, noche }) {
    this.noche = !!noche; // dentro de LA NOCHE, dejarlo es perder
    this.onExit = onExit || null; // en MINIJUEGOS se puede salir a mitad
    this.rd = data.rondas;
    this.U = this.rd.ui;
    this.B = data.banter?.rondas || {};
    this.onEnd = onEnd;
    chars = [...new Set(chars)]; // el protagonista nunca sale repetido como rival
    this.g = newGame(this.rd, chars, { names: chars.map((c) => charName(c)) });
    this.phase = 'play'; // play | summary | sim | end
    this.sel = 0;
    this.optsKey = '';
    this.aiAt = 0;
    this.fast = false;
    this.outSaid = new Set();
    this.caidas = []; // quién ha caído y en qué reparto, en orden
    this.history = null;
    this.dealLogStart = 0;
    this.dealSeen = this.g.dealNo;
  }

  preload() { loadMini(this, 'cartas', 'rondas'); }

  create() {
    this.cameras.main.setBackgroundColor('#2a1810');
    hiRes(this);
    // el bar de fondo: el tablero de la barra queda justo encima de la caja de abajo, con las bebidas encima
    const G = data.graficos.rondas;
    const bg = fondo(this, 'rondas/bar_fondo_2x', { x: 0, y: 0, w: W, h: H - 86 + 52 }, G.foco);
    bg.img.setDepth(-3);
    this.add.rectangle(0, H - 90, W, 90, 0x14101e, 0.55).setOrigin(0).setDepth(-2);
    this.barY = Math.min(bg.at(0, G.barraY)[1], H - 94);
    this.layer = this.add.container(0, 0);
    this.bubbles = new Bubbles(this, { depth: 100, place: (it, w, h) => this.placeBubble(it, w, h) });
    this.pausa = new Pausa(this, { historial: () => { this.history = {}; this.redraw(); }, noche: this.noche, salir: () => this.deja() });
    this.aiAt = this.time.now + 600;
    this.layout();
    this.redraw();
  }

  // ---------- sitio de cada uno ----------

  // orden de la fila: el de juego del reparto y, al final, los eliminados
  rowSeats() {
    const g = this.g, d = g.deal;
    return [...d.order, ...g.chars.map((_, s) => s).filter((s) => !d.order.includes(s))];
  }

  layout() {
    const seats = this.rowSeats();
    const n = seats.length;
    const rows = n > 5 ? 2 : 1;
    const per = Math.ceil(n / rows);
    // cartas grandes con una fila, o con dos si la pantalla es alta (móvil en vertical)
    const big = rows === 1 || H - 104 - rows * 76 >= 60;
    const slotW = Math.min(76, Math.floor((W - 4) / per));
    const slotH = big ? 76 : 66;
    const cw = big ? 30 : 24, ch = big ? 40 : 32;
    const rowsH = rows * slotH;
    // centrado en el hueco de arriba, dejando sitio debajo para los globos
    const free = H - 90 - 14 - rowsH;
    const top = 14 + Math.max(0, Math.floor((free - 44) / 3));
    const x0 = Math.floor((W - per * slotW) / 2);
    this.L = { top, rowsEnd: top + rowsH, slotW, slotH, cw, ch, logY: H - 88, handY: H - 50 };
    this.pos = {};
    seats.forEach((s, i) => {
      const r = Math.floor(i / per), c = i % per;
      this.pos[s] = { x: x0 + c * slotW + Math.floor(slotW / 2), y: top + r * slotH, row: r };
    });
    this.layoutKey = `${this.g.dealNo}|${seats.join(',')}`;
  }

  // el globo va debajo de la fila (no tapa ninguna carta), con la colita hacia la columna de quien habla
  placeBubble(it, w, h) {
    const L = this.L;
    const p = this.pos[it.who] || { x: W / 2 };
    const x = Math.max(2, Math.min(W - 2 - w, p.x - w / 2));
    let y = L.rowsEnd + 6;
    if (y + h > L.handY - 4) y = L.handY - 4 - h;
    return { x, y, tx: p.x, ty: L.rowsEnd };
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

  // cartas con el palo dibujado y el número de su color; el comodín, con su estrella (systems/cards.js)
  card(x, y, c, { w = 20, h = 28, back = false, gray = false, sel = false, forced = false } = {}) {
    this.layer.add(drawCard(this, x, y, c, {
      w, h, back, gray, sel, forced, label: c.rank === 1 ? 'A' : String(c.rank), color: this.rd.suitColors[c.suit],
    }));
  }

  // la bebida de cada uno en la barra; el eliminado, con el vaso vacío
  drawDrinks() {
    const G = data.graficos.rondas, g = this.g, n = g.chars.length;
    if (this.barY - 24 < this.L.rowsEnd) return; // pantalla baja con dos filas: no caben
    const step = (W - 40) / n;
    g.chars.forEach((_, s) => {
      const p = isAlive(g, s) ? G.bebidas[s % G.bebidas.length] : G.vacio;
      this.layer.add(fitPic(this, 8 + step * (s + 0.5), this.barY + 6, `rondas/${p}`, Math.min(26, step - 3), 36).setOrigin(0.5, 1));
    });
    this.layer.add(fitPic(this, W - 18, this.barY + 6, `rondas/${G.pila}`, 26, 40).setOrigin(0.5, 1));
  }

  redraw() {
    this.layer.removeAll(true);
    const g = this.g, d = g.deal, U = this.U;
    if (this.layoutKey !== `${g.dealNo}|${this.rowSeats().join(',')}`) this.layout();
    const L = this.L;
    const o = this.opts;
    const myTurn = this.phase === 'play' && o && o.seat === 0;
    const plays = d.trick.plays;
    const last = d.tricks[d.tricks.length - 1];
    const showingLast = !plays.length && !!last; // la última baza se queda a la vista hasta que se echa otra
    const shown = showingLast ? last.plays : plays;
    const playOf = (s) => shown.find((p) => p.seat === s);
    const turn = ['play', 'sim'].includes(this.phase) ? actor(g) : null;
    const opener = d.phase === 'play' ? trickOpener(g) : d.phase === 'bid' ? d.order[0] : null;
    const vidas = this.rd.rules.vidas;

    // barra de arriba
    const bar = this.add.graphics().fillStyle(0x14101e, 0.8).fillRect(0, 0, W, 12);
    this.layer.add(bar);
    this.text(4, 2, U.title, COLORS.acc);
    this.text(W - 4, 2, this.phase === 'sim' ? (this.fast ? U.fast : '') : data.modos.pausa.pista, COLORS.soft).setOrigin(1, 0);

    // la fila, sobre una franja oscura para que se lea encima del bar
    this.drawDrinks();
    const shade = this.add.graphics().fillStyle(0x14101e, 0.72);
    for (let y = L.top; y < L.rowsEnd; y += L.slotH) shade.fillRect(0, y + 6, W, L.slotH - 4);
    this.layer.add(shade);
    this.layer.sendToBack(shade);
    this.rowSeats().forEach((s) => {
      const { x, y } = this.pos[s];
      const alive = isAlive(g, s);
      const inDeal = d.order.includes(s);
      if (turn === s) this.text(x, y, '▼', COLORS.acc).setOrigin(0.5, 0);
      const col = !alive ? '#6c6577' : turn === s ? COLORS.acc : s === 0 ? '#9fe6ff' : COLORS.ink;
      this.text(x, y + 9, g.names[s].slice(0, Math.max(8, Math.floor(L.slotW / 8))), col).setOrigin(0.5, 0);
      // ficha del que abre, vidas y apuesta/ganadas
      const hasBid = alive && inDeal && d.bids[s] !== null;
      const lineW = 6 + vidas * 9 + (hasBid ? 26 : 0);
      let lx = x - Math.floor(lineW / 2);
      if (s === opener && alive) {
        const chip = this.add.graphics();
        chip.fillStyle(0x14101e).fillCircle(lx + 2, y + 22, 3).fillStyle(0xffcf3f).fillCircle(lx + 2, y + 22, 2);
        this.layer.add(chip);
      }
      lx += 6;
      for (let v = 0; v < vidas; v++) this.heart(lx + v * 9, y + 19, g.lives[s] > v);
      lx += vidas * 9 + 2;
      if (hasBid) this.text(lx, y + 18, `${d.bids[s]}/${d.won[s]}`, COLORS.soft);
      // su carta: la jugada, o en la de la frente la que lleva en la frente (la tuya no la ves)
      const cx = x - Math.floor(L.cw / 2), cy = y + 30;
      const p = playOf(s);
      if (p) this.card(cx, cy, p.card, { w: L.cw, h: L.ch, sel: showingLast && last.winner === s });
      else if (d.frente && alive && inDeal && d.cards[s][0] && d.phase !== 'done') this.card(cx, cy, d.cards[s][0], { w: L.cw, h: L.ch, back: s === 0 });
    });

    // la caja de abajo: lo que pasa en la partida
    this.layer.add(drawBox(this.add.graphics(), 2, L.logY, W - 4, 34));
    const t = this.text(8, L.logY + 6, '').setWordWrapWidth(W - 16, true).setLineSpacing(2);
    t.setText(ultimasEnteras(t, this.gameLog().slice(-4), 2).join('\n'));

    // tu mano, en grande
    if (isAlive(g, 0)) {
      d.cards[0].forEach((c, i) => {
        const oc = myTurn && o.kind === 'card' ? o.cards[i] : null;
        const on = myTurn && o.kind === 'card' && !o.random && i === this.sel;
        this.card(4 + i * 37, L.handY - (on ? 4 : 0), c, {
          w: 34, h: 44, back: d.frente && d.phase !== 'done', gray: oc ? !oc.enabled : false, sel: on, forced: oc?.forced,
        });
      });
    }
    if (myTurn && o.kind === 'bid' && this.betsVisible()) this.drawBids(o);

    if (this.phase === 'summary') this.drawSummary();
    if (this.phase === 'end') this.drawEnd();
    if (this.history) this.drawHistory();
    this.bubbles.setHidden(!!this.history);
  }

  // el log sin las frases de los personajes (esas van en globo)
  gameLog() {
    return this.g.log.filter((l) => !SAY_RE.test(l));
  }

  // Gregor (calma): las apuestas salen tras 1,8 s, también si lo llevas tú
  // y nunca con un globo que para la mesa: así, si se ve el selector, A siempre confirma
  betsVisible() {
    return !this.bubbles.blocking && (maniaOf(this.g, 0).type !== 'calma' || this.time.now - this.turnAt >= this.rd.ai.gregorThinkMs);
  }

  // el selector de apuesta va a la derecha de tu mano
  drawBids(o) {
    const d = this.g.deal;
    const U = this.U, L = this.L;
    const vals = d.frente ? [...o.values].reverse() : o.values; // en la frente: GANO / PIERDO
    const x0 = 4 + Math.max(1, d.cards[0].length) * 37 + 4;
    const room = W - 4 - x0;
    const bw = d.frente ? Math.floor((room - 4) / 2) : Math.min(18, Math.floor((room + 4) / vals.length) - 4);
    const title = this.text(x0, L.handY, '', COLORS.soft).setWordWrapWidth(room, true);
    title.setText(d.frente ? U.bidFrente : U.bidTitle);
    const y = L.handY + 24;
    this.bidRects = vals.map((v, k) => ({ x: x0 + k * (bw + 4) - 2, y: y - 6, w: bw + 4, h: 30 }));
    vals.forEach((v, k) => {
      const x = x0 + k * (bw + 4);
      const on = k === this.sel;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xffcf3f : 0x14101e).fillRect(x - 1, y - 1, bw + 2, 18);
      g.fillStyle(!v.enabled ? OFF_BG : v.forced ? 0x8a2a2a : 0x2b1f4a).fillRect(x, y, bw, 16);
      this.layer.add(g);
      const label = d.frente ? (v.n ? U.gano : U.pierdo) : String(v.n);
      this.text(x + bw / 2, y + 4, label, v.enabled ? COLORS.ink : COLORS.offInk).setOrigin(0.5, 0);
    });
  }

  drawSummary() {
    const g = this.g, d = g.deal, U = this.U;
    const n = d.order.length;
    const bh = 22 + n * 10 + 22;
    const y0 = Math.max(8, Math.floor((this.L.handY - bh) / 2));
    this.layer.add(drawBox(this.add.graphics(), 20, y0, W - 40, bh));
    this.text(28, y0 + 6, U.summary, COLORS.acc);
    d.order.forEach((s, i) => {
      const y = y0 + 18 + i * 10;
      const lost = d.summary.losers.some((l) => l.seat === s);
      const out = d.summary.out.includes(s);
      this.text(28, y, g.names[s], out ? '#ff6b6b' : lost ? '#ffb3b3' : COLORS.ink);
      this.text(130, y, `${d.bids[s]}/${d.won[s]}`, COLORS.soft);
      for (let v = 0; v < this.rd.rules.vidas; v++) this.heart(170 + v * 9, y + 1, g.lives[s] > v);
      if (out) this.text(196, y, U.outShort, '#ff6b6b');
    });
    const foot = d.summary.repeat ? U.allOut : !d.summary.losers.length ? U.nobody : U.next;
    const f = this.text(28, y0 + 18 + n * 10 + 2, '', COLORS.acc).setWordWrapWidth(W - 60, true);
    f.setText(foot);
  }

  drawEnd() {
    const g = this.g;
    const caidas = this.caidas, alto = 40 + (caidas.length ? 16 + caidas.length * 10 : 0);
    const y0 = Math.max(4, Math.floor((this.L.handY - alto) / 2));
    this.layer.add(drawBox(this.add.graphics(), 24, y0, W - 48, alto));
    this.text(W / 2, y0 + 8, fmt(this.U.winner, { name: g.names[g.winner] }), COLORS.acc).setOrigin(0.5, 0);
    // el orden en que han ido cayendo
    if (caidas.length) this.text(W / 2, y0 + 22, this.U.caidas, COLORS.soft).setOrigin(0.5, 0);
    caidas.forEach((c, i) => this.text(W / 2, y0 + 34 + i * 10, fmt(this.U.caida, c), '#ff9a9a').setOrigin(0.5, 0));
    this.finalAviso?.t.setY(y0 + alto - 4);
  }

  // B: todo lo que se ha dicho y echado en este reparto
  drawHistory() {
    const lines = this.g.log.slice(this.dealLogStart);
    if (!lines.length) lines.push('—');
    this.layer.add(drawBox(this.add.graphics(), 4, 4, W - 8, H - 8));
    this.text(12, 10, this.U.history, COLORS.acc);
    this.text(W - 12, 10, this.U.historyHelp, COLORS.soft).setOrigin(1, 0);
    const t = this.text(12, 24, '').setWordWrapWidth(W - 24, true).setLineSpacing(2);
    const rows = t.getWrappedText(lines.join('\n'));
    const fit = Math.floor((H - 34) / 10);
    const max = Math.max(0, rows.length - fit);
    this.history.scroll = Math.max(0, Math.min(max, this.history.scroll ?? max));
    t.setText(rows.slice(this.history.scroll, this.history.scroll + fit).join('\n'));
  }

  // ---------- globos ----------

  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  // lo que ha pasado en el motor: apuestas (globo grande), rezos, piques y manías (pequeño)
  takeEvents() {
    const g = this.g;
    const evs = g.events.splice(0);
    const sim = this.phase === 'sim';
    if (sim && this.fast) return;
    const R = this.B.rezo;
    const pique = (s) => maniaOf(g, s).type === 'pique';
    evs.forEach((ev) => {
      if (ev.type === 'bid' && !sim) {
        const text = ev.frente ? fmt(this.U.bidSayFrente, { word: ev.n ? this.U.gano : this.U.pierdo }) : fmt(this.U.bidSay, { n: ev.n });
        this.bubbles.say(ev.seat, text, { big: true, wait: ev.seat === 0 ? 900 : 1500, name: g.names[ev.seat] });
      }
      if (ev.type === 'say') this.bubbles.say(ev.seat, ev.line, { name: g.names[ev.seat] });
      // Alex, Ra y Alvarito echan una del 7 al 11 sin querer ganar y va ganando: rezan antes de que se cierre
      if (ev.type === 'play' && R && R.who.includes(g.chars[ev.seat]) && !ev.needed && ev.top && !ev.last
        && !ev.card.joker && ev.card.rank >= 7 && ev.card.rank <= 11) {
        this.bubbles.say(ev.seat, this.pick(R.lines), { name: g.names[ev.seat] });
      }
      // Villa, Juan o Cis le quitan a otro de los tres una baza que necesitaba
      if (ev.type === 'trick' && ev.victim !== null && ev.victimNeeded && pique(ev.winner) && pique(ev.victim) && this.B.piqueGanador) {
        this.bubbles.say(ev.winner, this.pick(this.B.piqueGanador), { name: g.names[ev.winner] });
        this.bubbles.say(ev.victim, this.pick(this.B.piqueAfectado), { name: g.names[ev.victim], wait: 2400 });
      }
    });
  }

  // tu manía o por qué no puedes: en globo pequeño encima de ti, hasta que decides
  mySay(line) {
    if (!line) return;
    this.bubbles.clearSticky();
    this.bubbles.say(0, line, { name: this.g.names[0], wait: 'sticky' });
  }

  // ---------- flujo ----------

  refreshOptions() {
    const g = this.g;
    if (g.dealNo !== this.dealSeen) {
      this.dealSeen = g.dealNo;
      const head = this.U.deal.split('{')[0];
      this.dealLogStart = Math.max(0, g.log.map((l) => l.startsWith(head)).lastIndexOf(true));
    }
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
      this.mySay(o.lines[0] || (o.random ? maniaOf(g, 0).line : null));
    }
  }

  afterMove() {
    const g = this.g;
    this.takeEvents();
    if (g.deal.phase === 'done') {
      // el chat comenta las eliminaciones
      g.deal.summary.out.forEach((s) => {
        if (this.outSaid.has(s)) return;
        this.outSaid.add(s);
        this.caidas.push({ name: g.names[s], n: g.dealNo });
        this.anuncia(s);
        const cm = comenta('rondas:fuera', [g.chars[s]], { siempre: true });
        if (cm) this.bubbles.say(s, cm.texto, { wait: 2600, name: g.names[s] });
        const alive = g.chars.map((_, k) => k).filter((k) => isAlive(g, k) && k !== 0);
        const mocker = alive.length ? g.chars[alive[Math.floor(Math.random() * alive.length)]] : null;
        emit('rondas_out', { ids: { out: g.chars[s], ...(mocker ? { mocker } : {}) } });
      });
      if (this.phase === 'sim') {
        if (g.over) { this.phase = 'end'; pantallaFinal(this, { y: this.L.handY - 2 }); sfx.fanfare(); }
      } else {
        this.phase = 'summary';
        input.quieta();
        sfx.page();
      }
    }
    this.refreshOptions();
    this.redraw();
  }

  // en grande: quién se ha quedado sin vidas (también cuando la partida ya se juega sola)
  anuncia(s) {
    const g = this.g, n = (this.carteles = (this.carteles || []).filter((c) => c.active)).length;
    const t = addText(this, W / 2, 16 + n * 20, s === 0 ? this.U.outTu : fmt(this.U.out, { name: g.names[s] }), '#ffffff')
      .setOrigin(0.5, 0).setDepth(140).setBackgroundColor(s === 0 ? '#b02a2a' : '#8a2a2a').setPadding(8, 5, 8, 4);
    fitText(t, W - 16);
    this.carteles.push(t);
    sfx.baja();
    this.tweens.add({ targets: t, alpha: 0, delay: this.rd.ai.eliminadoMs, duration: 250, onComplete: () => t.destroy() });
  }

  playerAct(a) {
    if (!apply(this.g, 0, a)) { sfx.bump(); return; }
    sfx.confirm();
    this.bubbles.clearSticky();
    this.aiAt = this.time.now;
    this.afterMove();
  }

  // la marca solo pasa por lo que se puede elegir: con ella puesta, A siempre vale
  mueve(list, paso) {
    const n = list.length;
    let k = this.sel;
    do k = (k + paso + n) % n; while (!list[k].enabled && k !== this.sel);
    if (k === this.sel) { sfx.bump(); return; }
    this.sel = k;
    sfx.cursor();
    this.redraw();
  }

  blocked(reason) {
    sfx.bump();
    this.mySay(reason || maniaOf(this.g, 0).line || this.U.noVale);
  }

  // salir a mitad: al menú o, en la noche, gana otro
  deja() {
    this.scene.stop();
    if (!this.noche) { this.onExit?.(); return; }
    const g = this.g, vivos = g.chars.map((_, s) => s).filter((s) => s !== 0 && isAlive(g, s));
    this.onEnd?.({ dejado: true, win: false, winner: g.chars[this.pick(vivos)] || g.chars[1] });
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
    this.bubbles.update(time);

    if (this.history) {
      if (input.dir === 'up') { this.history.scroll -= 3; this.redraw(); }
      if (input.dir === 'down') { this.history.scroll += 3; this.redraw(); }
      if (input.b || input.a) { this.history = null; sfx.cursor(); this.redraw(); }
      return;
    }

    if (this.pausa.update()) return;
    if (this.phase === 'end') {
      if (blink(time) !== this.lastBlink) { this.lastBlink = blink(time); this.redraw(); }
      if (input.a) { sfx.confirm(); this.finish(); }
      return;
    }

    // B: pausa, con el historial del reparto (en la partida sola, A acelera)
    if (input.b) {
      input.consume();
      this.pausa.open();
      return;
    }

    // las apuestas en globo grande paran la mesa un momento (A las adelanta)
    if (this.bubbles.blocking) {
      if (input.a) this.bubbles.skip();
      this.aiAt = time;
      return;
    }

    if (this.phase === 'summary') {
      if (!input.a) return;
      sfx.confirm();
      this.bubbles.clear();
      if (g.over) { this.phase = 'end'; pantallaFinal(this, { y: this.L.handY - 2 }); sfx.fanfare(); this.redraw(); return; }
      nextDeal(g);
      // si te han eliminado, el resto de la partida se juega solo
      this.phase = isAlive(g, 0) ? 'play' : 'sim';
      if (this.phase === 'sim') this.bubbles.say(0, this.U.youOut, { wait: 3000 });
      this.aiAt = time + 400;
      this.refreshOptions();
      this.redraw();
      return;
    }

    if (this.phase === 'sim') {
      if (input.a) { this.fast = !this.fast; sfx.cursor(); }
      if (time - this.aiAt < (this.fast ? 40 : 320)) return;
      this.aiAt = time;
      step(g);
      this.takeEvents();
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
      if (this.turnAt !== this.shownAt) { this.shownAt = this.turnAt; this.redraw(); } // salen ahora (Gregor, o tras el globo del anterior)
      const vals = g.deal.frente ? [...o.values].reverse() : o.values;
      if (d) this.mueve(vals, d === 'left' || d === 'up' ? -1 : 1);
      // tocar un número es decir ese número; tocar en otro sitio no confirma nada
      if (input.aTap) {
        const k = (this.bidRects || []).findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
        if (k < 0) return;
        if (!vals[k].enabled && !o.random) { this.blocked(vals[k].reason); return; }
        this.sel = k;
      }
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
      if (d === 'left' || d === 'right') this.mueve(o.cards, d === 'left' ? -1 : 1);
    }
    // tocar una carta es echar esa carta
    if (input.aTap) {
      const k = o.cards.findIndex((_, i) => input.tocado(3 + i * 37, this.L.handY - 6, 36, 54));
      if (k < 0) return;
      this.sel = k;
    }
    if (input.a) {
      if (o.random) { this.playerAct({ type: 'card', random: true }); return; }
      const c = o.cards[this.sel];
      if (!c.enabled) { this.blocked(c.reason); return; }
      this.playerAct({ type: 'card', index: c.i });
    }
  }
}
