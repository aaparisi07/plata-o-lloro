import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { comenta } from '../systems/vida.js';
import { W, H, addText, drawBox, COLORS, OFF_BG, fitText, blink, ultimasEnteras } from '../systems/dialog.js';
import { tinyText } from '../systems/tinyfont.js';
import { drawCard, addSuit, cardBack } from '../systems/cards.js';
import { fondo, hiRes, loadMini, pic } from '../systems/minigfx.js';
import { Pausa } from '../systems/pausa.js';
import { Bubbles } from '../systems/bubbles.js';
import {
  newGame, nextHand, actor, options, apply, decide, senya, teamOf, cardLabel, bazaScore, cheat, betBoard, partnerAdvice,
} from '../systems/trucEngine.js';

// Mesa de truc valenciano (docs/minijuegos.md). Dos modos:
//   mode 'game': 2 contra 2 a 2 camas de 12 piedras. seats = [tú, rival derecha, compañero, rival izquierda]
//   mode 'cis' : la trampa de Cis, una mano 1 contra 1. seats = [tú, cis]
// Las reglas forced de tu personaje se aplican con los botones: el obligado lleva OBLIGADO,
// los bloqueados salen en gris y al bloquear algo sale su frase.
// docs/fase4.md: marcador de apuestas siempre a la vista; los cantos salen en globo grande sobre quien canta
// (espera a A, o 2,5 s entre máquinas); los piques en globo pequeño; contestas tú SIEMPRE por tu pareja
// y tu compañero solo aconseja. B: historial de la mano.
// Al acabar llama a onEnd({ win, jocFora, result, score, seats }).

const BET_TYPES = ['envido', 'torno', 'falta', 'truc'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export default class TrucScene extends Phaser.Scene {
  constructor() { super('Truc'); }

  init({ mode, seats, onEnd, onExit, noche }) {
    this.noche = !!noche; // dentro de LA NOCHE, dejarlo es perder
    this.onExit = onExit || null; // en MINIJUEGOS se puede salir a mitad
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
    this.endSel = 0; // en el resumen: 0 = siguiente mano, 1 = Sumarme 3 piedras
    this.cheatMsg = null;
    this.history = null; // historial abierto con B: { scroll }
    this.raPanoliHand = -1;
    this.camasVistas = this.camasMias = 0;
    this.trasCanto = 0;
  }

  preload() { loadMini(this, 'cartas', 'truc'); }

  create() {
    this.cameras.main.setBackgroundColor('#1d4a2c');
    hiRes(this);
    this.layer = this.add.container(0, 0);
    // la mesa se reparte con el alto de la pantalla: arriba marcadores, abajo tu mano y en medio la mesa
    const G = data.graficos.truc;
    const size = H >= G.alto ? 'grande' : 'pequena';
    const midTop = 62, midBot = H - 86;
    this.L = { midTop, midBot, c: Math.round((midTop + 28 + midBot) / 2), logY: H - 84, handY: H - 48, card: G.mesa[size], back: G.dorso[size] };
    // el tapete del fondo, con su centro donde van las cartas; y el montón a un lado
    fondo(this, 'truc/mesa_fondo_2x', { x: 0, y: 0, w: W, h: H }, G.foco, [W / 2, this.L.c]).img.setDepth(-2);
    const mz = pic(this, G.mazo.x, Math.min(this.L.c + G.mazo.dy, this.L.logY - 14), 'truc/mazo').setDepth(-1);
    mz.setScale(G.mazo.ancho / mz.width);
    this.pausa = new Pausa(this, { historial: () => { this.history = {}; this.redraw(); }, noche: this.noche, salir: () => this.deja() });
    // con un canto esperándote, se dice que hay que pulsar A
    this.pulsa = addText(this, W - 8, H - 14, `▶ ${this.U.pulsaA}`, COLORS.acc).setOrigin(1, 0).setDepth(200).setBackgroundColor('#14101e').setPadding(4, 3, 4, 3).setVisible(false);
    this.bubbles = new Bubbles(this, { depth: 100, place: (item, w, h) => this.placeBubble(item, w, h) });
    this.aiAt = this.time.now + 400;
    this.refreshOptions();
    this.redraw();
  }

  // ---------- posiciones ----------

  seatPos(s) {
    const { midTop, c } = this.L;
    const top = { x: 160, y: midTop };
    if (this.g.n === 2) return s === 0 ? { x: 160, y: this.L.handY + 2 } : top;
    return [{ x: 160, y: this.L.handY + 2 }, { x: W - 4, y: c - 12 }, top, { x: 4, y: c - 12 }][s];
  }

  tablePos(s) {
    const { c, card: [cw, ch] } = this.L;
    const up = c - ch - 4, mid = c - Math.round(ch / 2), dx = cw + 10;
    if (this.g.n === 2) return s === 0 ? { x: 160, y: c + 4 } : { x: 160, y: up };
    return [{ x: 160, y: c + 4 }, { x: 160 + dx, y: mid }, { x: 160, y: up }, { x: 160 - dx, y: mid }][s];
  }

  // ---------- globos ----------

  // lo que no pueden tapar: cartas de la mesa, tu mano y los marcadores
  protectedRects() {
    const r = [{ x: 0, y: 0, w: W, h: 61 }, { x: 72, y: this.L.handY - 5, w: 118, h: 52 }];
    for (let s = 0; s < this.g.n; s++) { const p = this.tablePos(s); r.push({ x: p.x - this.L.card[0] / 2 - 2, y: p.y - 2, w: this.L.card[0] + 4, h: this.L.card[1] + 4, k: this.g.hand.table.some((c) => c.seat === s) ? 1 : 0.02 }); }
    if (this.g.hand.done) r.push({ x: 8, y: 62, w: W - 16, h: 136 }); // el resumen de la mano
    r.push(...(this.nameRects || []), { x: 2, y: Math.min(this.cajasY ?? H, this.L.logY - 30), w: 216, h: this.L.logY + 28 - Math.min(this.cajasY ?? H, this.L.logY - 30) }); // y los avisos y el registro
    const t = this.senyaT;
    if (t) r.push({ x: t.x - t.width * t.originX - 2, y: t.y - 2, w: t.width + 4, h: t.height + 4, k: 50 });
    return r;
  }

  placeBubble(item, w, h) {
    const s = item.who;
    const p = this.seatPos(s);
    const { c, logY } = this.L;
    const nameW = (this.g.charNames[s] || '').length * 8;
    let cands;
    if (s === 0) {
      cands = [{ x: 4, y: logY - h - 6, tx: 20, ty: logY - 1 }, { x: 4, y: logY - h - 40, tx: 20, ty: logY - 1 }];
    } else if (p.x === 160) {
      // arriba en el centro (tu compañero, o Cis en la trampa): al lado del nombre
      const nx = 160 + nameW / 2;
      // primero a la izquierda, para no tapar la seña, que va a la derecha
      cands = [
        { x: 160 - nameW / 2 - 6 - w, y: p.y - 2, tx: 160 - nameW / 2 - 1, ty: p.y + 4 },
        { x: nx + 6, y: p.y - 2, tx: nx + 1, ty: p.y + 4 },
        { x: nx + 6, y: p.y + 26, tx: nx, ty: p.y + 8 },
      ];
    } else if (p.x > 160) {
      cands = [{ x: W - 4 - w, y: p.y + 30, tx: W - 20, ty: p.y + 26 }, { x: W - 4 - w, y: p.y - 4 - h, tx: W - 20, ty: p.y }];
    } else {
      cands = [{ x: 4, y: p.y + 30, tx: 20, ty: p.y + 26 }, { x: 4, y: p.y - 4 - h, tx: 20, ty: p.y }];
    }
    const prot = this.protectedRects();
    const hit = (b) => prot.some((r) => b.x < r.x + r.w && b.x + w > r.x && b.y < r.y + r.h && b.y + h > r.y);
    // lo que pisa un sitio: la seña de tu compañero cuenta mucho más (hay que poder leerla mientras cantan)
    const cost = (b) => prot.reduce((a, r) => {
      const ox = Math.min(b.x + w, r.x + r.w) - Math.max(b.x, r.x), oy = Math.min(b.y + h, r.y + r.h) - Math.max(b.y, r.y);
      return a + (ox > 0 && oy > 0 ? ox * oy * (r.k ?? 1) : 0);
    }, 0);
    const fit = (b) => ({ ...b, x: Math.max(2, Math.min(W - 2 - w, b.x)), y: Math.max(2, Math.min(H - 2 - h, b.y)) });
    const fits = cands.map(fit);
    const free = fits.find((b) => !hit(b));
    if (free) return free;
    // si no queda ningún sitio de los buenos: el hueco libre más cercano (o el que menos tape)
    let best = null;
    for (let y = 62; y <= H - 2 - h; y += 6) {
      for (let x = 2; x <= W - 2 - w; x += 6) {
        const k = cost({ x, y }) * 10 + Math.hypot(x + w / 2 - fits[0].tx, y + h / 2 - fits[0].ty);
        if (!best || k < best.k) best = { x, y, tx: fits[0].tx, ty: fits[0].ty, k };
      }
    }
    return best;
  }

  // globo grande para un canto: se va solo en un momento (truc.json > ai.base.cantoMs), o antes con A
  canto(ev) {
    const C = this.U.cantos;
    const text = ev.key === 'truc' ? C.truc[ev.level - 1] : C[ev.key];
    this.bubbles.say(ev.seat, text, { big: true, wait: this.truc.ai.base.cantoMs, maxW: this.maxW(ev.seat) });
  }

  maxW(s) {
    const p = this.seatPos(s);
    return s === 0 ? 136 : p.x === 160 ? 128 : 124;
  }

  // lo que dice alguien de la mesa en un momento suyo (vida.json)
  comenta(cuando, vale = () => true, op) {
    if (this.bubbles.busy) return; // ya está hablando alguien
    const f = comenta(cuando, this.g.chars, op), s = f ? this.g.chars.findIndex((id, i) => id === f.id && vale(i)) : -1;
    if (s >= 0) this.pique(s, f.texto);
  }

  pique(seat, text) {
    this.bubbles.say(seat, text, { maxW: this.maxW(seat) });
  }

  // lo que ha pasado en la última jugada: cantos en globo y piques (docs/fase4.md, 3.5)
  takeEvents() {
    const g = this.g, B = data.banter.truc;
    const ch = (s) => g.chars[s];
    g.events.splice(0).forEach((ev) => {
      if (ev.type === 'canto') { this.canto(ev); return; }
      if (ev.type === 'baza' && ev.winner !== null) {
        const wt = teamOf(ev.winner);
        if (ch(ev.winner) === 'cis') this.comenta('truc:cis_baza', (s) => s === ev.winner);
        // Cis le gana una baza a Villa
        if (ch(ev.winner) === 'cis' && ev.plays.some((pl) => ch(pl.seat) === 'villa' && teamOf(pl.seat) !== wt)) this.pique(ev.winner, pick(B.cisGanaVilla));
        // Villa o Javi pierden una baza: su compañero se enfada (una vez por mano cada uno)
        if (g.n === 4) {
          ev.plays.forEach((pl) => {
            if (!['villa', 'javi'].includes(ch(pl.seat)) || teamOf(pl.seat) === wt) return;
            const key = `${g.handNo}:${pl.seat}`;
            if (this.jajasSaid === key) return;
            this.jajasSaid = key;
            this.pique((pl.seat + 2) % 4, pick(B.jajasPierdeBaza));
          });
        }
      }
      if (ev.type === 'envit') {
        this.comenta('truc:alex_envit', (s) => teamOf(s) !== ev.team);
        // Alex o Alvarito pierden un envit: un rival se ríe y el que pierde promete la falta
        const losers = [];
        for (let s = 0; s < g.n; s++) if (teamOf(s) !== ev.team && ['alex', 'alvarito'].includes(ch(s))) losers.push(s);
        if (losers.length) {
          const winners = [];
          for (let s = 0; s < g.n; s++) if (teamOf(s) === ev.team) winners.push(s);
          this.pique(pick(winners), pick(B.envitPerdidoRisa));
          this.pique(pick(losers), pick(B.envitPerdidoPromesa));
        }
      }
    });
  }

  // Ra, el 20% de las manos, a un rival al azar (cuando tira su primera carta)
  raPanoli(seat) {
    const g = this.g, B = data.banter.truc;
    if (g.chars[seat] !== 'ra' || this.raPanoliHand === g.handNo) return;
    this.raPanoliHand = g.handNo;
    if (Math.random() >= B.raPanoliProb) return;
    const rivals = [];
    for (let s = 0; s < g.n; s++) if (teamOf(s) !== teamOf(seat)) rivals.push(s);
    const line = pick(B.raPanoli);
    this.pique(seat, `${g.charNames[pick(rivals)]}, ${line.charAt(0).toLowerCase()}${line.slice(1)}`);
  }

  // ---------- pintar ----------

  // cartas con el palo dibujado y el número de su color (systems/cards.js)
  card(x, y, c, { big = false, gray = false, sel = false, size = [22, 30] } = {}) {
    this.layer.add(drawCard(this, x, y, c, {
      w: big ? 34 : size[0], h: big ? 44 : size[1], label: cardLabel(c), color: this.truc.suitColors[c.suit], gray, sel,
    }));
  }

  text(x, y, str, color = COLORS.ink) {
    const t = addText(this, x, y, str, color);
    this.layer.add(t);
    return t;
  }

  // caja de 216 de ancho con el texto entero: crece hacia arriba desde `abajo` lo que haga falta. Devuelve su borde de arriba.
  caja(abajo, str, color, frases) {
    const t = this.text(7, 0, '', color).setWordWrapWidth(206, true).setLineSpacing(2);
    const r = frases ? ultimasEnteras(t, frases, 2) : t.getWrappedText(str);
    t.setText(r.join('\n'));
    const h = 8 + 10 * Math.max(2, r.length), y = abajo - h;
    this.box(2, y, 216, h);
    this.layer.bringToTop(t.setY(y + 5));
    return y;
  }

  box(x, y, w, h) {
    this.layer.add(drawBox(this.add.graphics(), x, y, w, h));
  }

  redraw() {
    this.layer.removeAll(true);
    this.senyaT = null; // la seña de tu compañero, que los globos no pueden tapar
    const g = this.g, h = g.hand, U = this.U;

    // marcador: piedras y camas (palitos)
    if (this.modeGame === 'game') {
      // el número son las piedras; las camas ganadas, bolitas llenas (nada de palitos: «0 |» parecía un 0 1)
      this.box(2, 2, 134, 31);
      [[U.piedras, 104], [U.camas, 132]].forEach(([s, x]) => this.layer.add(this.add.image(x, 4, tinyText(this, s, 0xb9a9e6)).setOrigin(1, 0)));
      [0, 1].forEach((t) => {
        const y = 12 + t * 9;
        this.text(8, y, U.teams[t], t === 0 ? COLORS.acc : COLORS.ink);
        this.text(100, y, String(g.piedras[t]), t === 0 ? COLORS.acc : COLORS.ink).setOrigin(1, 0);
        const gr = this.add.graphics(), hacen = this.truc.rules.camasParaGanar;
        for (let k = 0; k < hacen; k++) gr.lineStyle(1, 0xffcf3f).strokeCircle(116 + k * 10, y + 4, 3).fillStyle(0xffcf3f, k < g.camas[t] ? 1 : 0).fillCircle(116 + k * 10, y + 4, 3);
        this.layer.add(gr);
      });
    } else {
      this.text(4, 4, this.truc.cisTruquet.texts.title, COLORS.acc);
    }

    // pista del historial
    if (!h.done) this.text(142, this.modeGame === 'game' ? 4 : 18, data.modos.pausa.pista, COLORS.soft).setBackgroundColor('#14101ecc').setPadding(2, 1, 2, 1);
    this.drawBets();

    // los demás jugadores: nombre, cartas boca abajo y seña
    // (con el resumen de la mano delante no se pintan: las cartas de cada uno salen en él)
    this.nameRects = [];
    for (let s = 1; s < g.n && !h.done; s++) {
      const p = this.seatPos(s);
      const align = p.x > 200 ? 1 : p.x < 100 ? 0 : 0.5;
      const nt = this.text(p.x, p.y, g.charNames[s], teamOf(s) === 0 ? COLORS.acc : COLORS.ink).setOrigin(align, 0).setBackgroundColor('#14101ecc').setPadding(2, 1, 2, 1);
      this.nameRects.push({ x: p.x - nt.width * align, y: p.y, w: nt.width, h: nt.height });
      const [bw, bh] = this.L.back, st = bw - 2;
      const all = st * (h.cards[s].length - 1) + bw;
      h.cards[s].forEach((_, i) => {
        const bx = align === 1 ? W - 4 - all + st * i : align === 0 ? p.x + st * i : p.x - all / 2 + st * i;
        this.layer.add(cardBack(this, bx, p.y + 11, bw, bh));
      });
      // señas: la de tu compañero, al lado de su nombre; las rivales que has pillado, encima de su nombre
      const sg = h.sent[s];
      if (sg && (s === 2 || h.spied[s])) {
        // en corto, para que no tape ni cartas ni mesa: el gesto entero sale en el historial
        let str = this.truc.senyes[sg.card]?.corta || '';
        if (sg.envit && this.truc.senyes[sg.envit]) str += ` + ${this.truc.senyes[sg.envit].corta}`;
        if (s === 2) {
          const izq = H < 320 && h.spied[1] && h.sent[1] && !(h.spied[3] && h.sent[3]); // en pantallas bajas, al lado contrario de la que has pillado
          this.senyaT = this.text(p.x + (izq ? -34 : 34), H < 320 ? p.y + 1 : p.y + 11, str, COLORS.acc).setBackgroundColor('#14101e').setPadding(3, 2, 3, 2).setOrigin(izq ? 1 : 0, 0).setWordWrapWidth(118, true);
        } else if (this.phase !== 'senya') {
          // debajo de sus cartas si hay sitio (móvil); si no, encima de su nombre
          const low = H >= 320;
          const sp = this.text(p.x, low ? p.y + 14 + this.L.back[1] : p.y - 2, `${str} ${U.spied}`, '#c9c4d6').setBackgroundColor('#14101ecc').setOrigin(align, low ? 0 : 1).setWordWrapWidth(low ? 124 : 138, true).setAlign(align === 1 ? 'right' : 'left');
          if (!low && sp.height > 46) sp.setLineSpacing(1); // dos señas largas: que no suba hasta los marcadores
          this.nameRects.push({ x: p.x - sp.width * align, y: low ? sp.y : sp.y - sp.height, w: sp.width, h: sp.height, k: 20 });
        }
      }
    }

    // la baza en juego (o la última que se ha cerrado)
    const table = h.table.length ? h.table : (h.bazaLog[h.bazaLog.length - 1] || []);
    if (!h.done) table.forEach(({ seat, card }) => { const p = this.tablePos(seat); this.card(p.x - this.L.card[0] / 2, p.y, card, { size: this.L.card }); });

    // tu mano
    const o = this.opts;
    const { handY, logY } = this.L;
    this.text(4, handY + 2, g.charNames[0], COLORS.acc).setBackgroundColor('#14101ecc').setPadding(2, 1, 2, 1);
    if (g.profiles[0].forced === 'mentiraCadaMano' && h.lie[0]?.pending && !h.done) this.text(2, handY + 14, U.liePending, '#ff6b6b').setBackgroundColor('#14101ecc').setWordWrapWidth(72, true).setLineSpacing(2);
    const mine = h.done ? h.dealt[0] : h.cards[0];
    const cardsOn = o && o.seat === 0 && o.cardsEnabled && this.phase === 'play';
    mine.forEach((c, i) => {
      const on = this.zone === 'cards' && cardsOn && !o.randomCard && i === this.sel;
      this.card(76 + i * 36, handY - (on ? 3 : 0), c, { big: true, gray: !cardsOn && !h.done, sel: on });
    });

    // registro: lo último que ha pasado en la partida (los cantos y piques van en globo)
    this.cajasY = this.caja(logY + 28, '', COLORS.ink, this.gameLog().slice(-3));

    this.drawButtons();

    // marcador de bazas de la mano
    if (!h.done) {
      const [a, b] = bazaScore(g);
      this.text(W - 4, 4, fmt(U.bazas, { a, b }), COLORS.acc).setOrigin(1, 0).setBackgroundColor('#14101e').setPadding(3, 2, 3, 2);
    }

    let say = this.say;
    if (!say && cardsOn && o.randomCard) say = U.pickRandom;
    else if (!say && cardsOn && !h.table.length && !h.results.includes('P') && !this.nameRects.some((r) => r.y + r.h > logY - 32 && r.x < 220)) say = U.pickCard; // abres tú la baza: el juego te espera
    // recordatorio de las pardas cuando hay una
    if (!say && !h.done && h.results.includes('P')) say = h.results[0] === 'P' ? U.pardaRule1 : U.pardaRule2;
    if (say) {
      this.cajasY = this.caja(this.cajasY - 2, say, COLORS.acc);
    }
    if (this.phase === 'handEnd' || this.phase === 'gameEnd') this.drawEnd();
    if (this.phase === 'cama') this.drawCama();
    if (this.phase === 'senya') this.drawSenyaPicker();
    if (this.history) this.drawHistory();
    this.bubbles.setHidden(!!this.history);
  }

  // las líneas del registro que son de la partida (sin los cantos ni los piques, que salen en globo)
  gameLog() {
    const names = this.g.charNames.map((n) => `${n}: `);
    return this.g.log.filter((l) => !names.some((n) => l.startsWith(n)));
  }

  // marcador de apuestas: lo que vale ahora el envit y el truc, y en qué está cada uno
  drawBets() {
    const B = this.U.bets;
    const { envit, truc } = betBoard(this.g);
    const st = (n) => fmt(n === 1 ? B.stone : B.stones, { n });
    const state = (x, v, k) => (x.state === 'pending' ? fmt(B.pending, { v, k }) : x.state === 'accepted' ? fmt(B.accepted, { v }) : x.state === 'rejected' ? fmt(B.rejected, { v }) : v);
    let ev = B.none;
    if (envit.state !== 'none') {
      const falta = envit.seq.startsWith('falta') && envit.state !== 'rejected';
      ev = state(envit, falta ? fmt(B.faltaN, { n: envit.n }) : st(envit.n), B.names[envit.seq]);
    }
    const tv = truc.level === 4 && truc.state !== 'rejected' ? B.partida : st(truc.n);
    const tr = state(truc, tv, truc.level ? B.names.truc[truc.level - 1] : '');
    this.box(2, 34, W - 4, 26);
    this.text(8, 38, fmt(B.envit, { v: ev }), envit.state === 'pending' ? COLORS.acc : COLORS.ink);
    this.text(8, 48, fmt(B.truc, { v: tr }), truc.state === 'pending' ? COLORS.acc : COLORS.ink);
  }

  // B: el historial de la mano (todo lo que ha pasado, cantos incluidos)
  drawHistory() {
    const lines = this.g.log.slice(this.handLogStart);
    if (!lines.length) lines.push('—');
    this.box(4, 4, W - 8, H - 8);
    this.text(12, 10, this.U.history, COLORS.acc);
    this.text(W - 12, 10, this.U.historyHelp, COLORS.soft).setOrigin(1, 0);
    const t = this.text(12, 24, '').setWordWrapWidth(W - 24, true).setLineSpacing(2);
    const rows = t.getWrappedText(lines.join('\n'));
    const fit = Math.floor((H - 34) / 10);
    const max = Math.max(0, rows.length - fit);
    this.history.scroll = Math.max(0, Math.min(max, this.history.scroll ?? max));
    t.setText(rows.slice(this.history.scroll, this.history.scroll + fit).join('\n'));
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
    this.btnRects = [];
    if (this.btn >= list.length) this.btn = Math.max(0, list.length - 1);
    if (this.bubbles.waitingA) return; // primero, el canto que está esperando la A (y ahí va el PULSA A)
    // si hay muchos (o varios OBLIGADO), la columna empieza más arriba para que no se corte por abajo
    // y en el móvil, más altos: que se puedan tocar bien
    const m = H >= 340 ? 3 : 0, alto = (b) => (b.forced ? 19 : 11) + m * 2;
    const total = list.reduce((s, b) => s + alto(b) + 3, 0);
    let y = Math.min(this.L.logY, H - 2 - total);
    const x = 220, w = 96;
    list.forEach((b, i) => {
      const h = alto(b);
      this.btnRects.push({ x: x - 4, y: y - 1.5, w: w + 8, h: h + 3 });
      const on = this.zone === 'buttons' && i === this.btn;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xffcf3f : 0x14101e).fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle(!b.enabled ? OFF_BG : b.forced ? 0x8a2a2a : 0x2b1f4a).fillRect(x, y, w, h);
      this.layer.add(g);
      fitText(this.text(x + w / 2, y + 2 + m, b.label, b.enabled ? COLORS.ink : COLORS.offInk).setOrigin(0.5, 0), w - 6);
      if (b.forced) this.text(x + w / 2, y + 11 + m, this.U.forcedTag, '#ffcf3f').setOrigin(0.5, 0).setScale(0.75);
      y += h + 3;
    });
  }

  // resumen de la mano: quién se lleva el truc y el envit, el envit de cada uno con sus cartas y la trampa
  drawEnd() {
    const g = this.g, h = g.hand, U = this.U;
    const name = (t) => U.teams[t];
    const y0 = 62; // debajo de los marcadores, que siguen a la vista
    this.box(8, y0, W - 16, 136);
    const tr = h.trucRes, en = h.envitRes;
    const st = (n) => `${n} ${U.stones[n === 1 ? 0 : 1]}`;
    if (tr) this.text(16, y0 + 6, tr.jocFora ? fmt(U.sumTrucJocFora, { team: name(tr.team) }) : fmt(U.sumTruc, { team: name(tr.team), n: st(tr.n) }));
    fitText(this.text(16, y0 + 16, en ? fmt(en.no ? U.sumEnvitNo : U.sumEnvit, { team: name(en.team), n: st(en.n) }) : U.sumEnvitNone), W - 32);
    // el envit de todos, enseñando las cartas
    for (let s = 0; s < g.n; s++) {
      const y = y0 + 28 + s * 13;
      this.text(16, y + 1, fmt(U.sumEnvitOf, { name: g.charNames[s], n: h.envitVal[s] }), teamOf(s) === 0 ? COLORS.acc : COLORS.ink);
      // cartitas: número del color del palo y el palo dibujado
      h.dealt[s].forEach((c, k) => {
        const x = 150 + k * 36, col = this.truc.suitColors[c.suit];
        const gr = this.add.graphics();
        gr.fillStyle(0x14101e).fillRect(x - 1, y - 1, 34, 13);
        gr.fillStyle(0xf4ead5).fillRect(x, y, 32, 11);
        this.layer.add(gr);
        this.layer.add(addSuit(this, x + 25, y + 5.5, c.suit, 11, 10));
        this.text(x + 2, y + 2, cardLabel(c), col).setShadow(0, 0, '#000', 0);
      });
    }
    const y = y0 + 32 + g.n * 13;
    if (this.phase === 'gameEnd') {
      const foot = this.modeGame === 'cis' ? this.truc.cisTruquet.texts[this.result()]
        : fmt(g.winner === 0 ? U.gameWin : U.gameLose, { a: g.camas[0], b: g.camas[1] });
      this.text(16, y, foot, COLORS.acc).setWordWrapWidth(W - 40, true).setLineSpacing(2);
    } else {
      // A: siguiente mano / Sumarme 3 piedras (solo en la partida 2 contra 2)
      const opts = [U.nextHand];
      this.endRects = [];
      if (this.modeGame === 'game') opts.push(h.cheated ? U.cheatDone : U.cheatButton);
      opts.forEach((o, k) => {
        const on = k === this.endSel;
        this.endRects[k] = { x: 8, y: y + k * 10 - 2, w: W - 16, h: 11 };
        this.text(16, y + k * 10, `${on ? '▶' : ' '} ${o}`, k === 1 && h.cheated ? COLORS.offInk : on ? COLORS.acc : COLORS.ink);
      });
      if (this.cheatMsg) {
        this.text(16, y + 22, this.cheatMsg, this.cheatOk ? '#5ad45a' : '#ff6b6b').setWordWrapWidth(W - 40, true).setLineSpacing(2);
      }
    }
    if (blink(this.time.now) && !this.bubbles.waitingA) this.text(W - 22, y0 + 124, '▼', COLORS.acc);
  }


  senyaKeys() {
    // Ra puede hacer cualquier seña (y así mentir); los demás hacen la suya
    if (this.g.profiles[0].forced === 'mentiraCadaMano') return ['1espadas', '1bastos', '7espadas', '7oros', 'tres', 'cec'];
    return [this.g.hand.senyas[0].card];
  }

  drawSenyaPicker() {
    const keys = this.senyaKeys();
    const y0 = 62; // debajo de los marcadores
    this.senyaT?.setVisible(false); // la de tu compañero, que está justo ahí, mientras eliges
    this.box(30, y0, 260, 20 + keys.length * 11);
    this.text(38, y0 + 6, fmt(this.U.senyaTitle, { name: this.g.charNames[2] }), COLORS.acc);
    keys.forEach((k, i) => {
      const on = i === this.senyaSel;
      this.text(38, y0 + 17 + i * 11, `${on ? '▶' : ' '} ${this.truc.senyes[k].text}`, on ? COLORS.acc : COLORS.ink);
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
      // si te toca contestar, tu compañero te aconseja (puedes no hacerle caso)
      this.bubbles.clearSticky();
      const adv = partnerAdvice(g);
      const txt = adv && data.banter.truc.consejo[adv];
      if (txt) this.bubbles.say(2, txt, { wait: 'sticky', maxW: this.maxW(2) });
    }
  }

  // después de cada jugada
  afterMove(seat, wasCard) {
    const g = this.g;
    // al cerrarse una baza, un momento para verla antes de que salga el siguiente
    if (wasCard && !g.hand.table.length && !g.hand.done) this.aiAt = this.time.now + this.truc.ai.base.bazaMs;
    // los que no saben jugar: el compañero se enfada y los rivales se ríen
    this.takeEvents();
    if (wasCard) this.raPanoli(seat);
    if (wasCard && g.profiles[seat].noSabe && (seat === 0 || Math.random() < 0.35)) {
      const L = this.truc.lines;
      const own = L[g.chars[seat]];
      if (own && Math.random() < 0.5) this.pique(seat, pick(own));
      if (g.n === 4) this.pique((seat + 2) % 4, pick(L.noSabenCompaneroEnfadado));
      this.pique((seat + 1) % g.n, pick(L.noSabenRivalesRien));
    }
    if (g.hand.done) {
      this.phase = g.over ? 'gameEnd' : 'handEnd';
      if (g.over) pantallaFinal(this); else input.quieta();
      this.say = '';
      sfx.page();
    }
    this.refreshOptions();
    this.redraw();
  }

  playerAct(action) {
    this.toca?.destroy();
    if (!apply(this.g, 0, action)) { sfx.bump(); return; }
    this.bubbles.clearSticky();
    sfx.confirm();
    this.say = '';
    this.aiAt = this.time.now;
    this.afterMove(0, action.type === 'card');
  }

  otraMano(time) {
    const g = this.g;
    [this.camasMias, this.camasVistas] = [g.camas[0], g.camas[0] + g.camas[1]];
    nextHand(g);
    if (this.phase === 'cama') { // empieza otra cama: alguien lo comenta
      const de = this.camaDe, cis = g.chars.findIndex((id, s) => id === 'cis' && teamOf(s) === de);
      this.comenta(cis >= 0 && Math.random() < 0.5 ? 'truc:cis_cama' : 'truc:segunda');
    }
    this.cheatMsg = null;
    this.endSel = 0;
    this.handLogStart = g.log.length;
    this.phase = 'play';
    this.aiAt = time;
    this.refreshOptions();
    this.redraw();
  }

  // la cama que acaba de caer, en grande
  drawCama() {
    const g = this.g, U = this.U, mia = this.camaDe === 0, [a, b] = g.camas;
    const y0 = Math.round(this.L.c - 52);
    this.box(24, y0, W - 48, 104);
    this.text(W / 2, y0 + 12, mia ? U.camaTuya : U.camaSuya, mia ? '#5ad45a' : '#ff6b6b').setOrigin(0.5, 0).setFontSize(16);
    this.text(W / 2, y0 + 38, fmt(U.camaMarca, { a, b }), COLORS.ink).setOrigin(0.5, 0).setFontSize(16);
    this.text(W / 2 - 50, y0 + 42, U.teams[0], COLORS.acc).setOrigin(1, 0);
    this.text(W / 2 + 50, y0 + 42, U.teams[1], COLORS.soft).setOrigin(0, 0);
    this.text(W / 2, y0 + 64, U.camaPie[a > b ? 'gana' : a < b ? 'pierde' : 'empate']).setOrigin(0.5, 0);
  }

  // en grande y un momento: que se note que la mesa te espera a ti
  teToca() {
    this.toca?.destroy();
    const t = this.toca = addText(this, W / 2, Math.round((this.L.midTop + 34 + this.L.c - this.L.card[1]) / 2), this.U.teToca, '#14101e', 16).setShadow(0, 0, '#000', 0).setOrigin(0.5).setDepth(150).setBackgroundColor('#ffcf3f').setPadding(8, 6, 6, 5);
    t.fugaz = true; // un momento y encima de todo a propósito: revisar:textos no lo cuenta
    this.tweens.add({ targets: t, scale: { from: 1.25, to: 1 }, duration: 160 });
    this.tweens.add({ targets: t, alpha: 0, delay: this.truc.ai.base.teTocaMs, duration: 180, onComplete: () => t.destroy() });
  }

  // salir a mitad: al menú o, en la noche, con el reto perdido
  deja() {
    this.scene.stop();
    if (!this.noche) { this.onExit?.(); return; }
    const cs = this.g.camas;
    this.onEnd?.({ dejado: true, win: false, jocFora: false, result: 'lose', score: [cs[0], Math.max(cs[1], this.truc.rules.camasParaGanar)], seats: this.g.chars, cheatsOk: this.cheatsOk || 0 });
  }

  blocked(reason) {
    sfx.bump();
    this.say = `${this.g.charNames[0]}: ${reason || this.U.blockedDefault}`;
    this.redraw();
  }

  update(time) {
    const g = this.g;
    this.bubbles.update(time);

    if (this.pausa.update()) { this.aiAt = time; return; }
    if (this.esperaba !== !!this.bubbles.waitingA) { this.esperaba = !!this.bubbles.waitingA; this.redraw(); }
    this.pulsa.setVisible(this.bubbles.waitingA && !this.history && blink(time));

    // B: historial de la mano (arriba y abajo para moverse)
    if (this.history) {
      if (input.dir === 'up') { this.history.scroll -= 3; this.redraw(); }
      if (input.dir === 'down') { this.history.scroll += 3; this.redraw(); }
      if (input.b || input.a) { this.history = null; sfx.cursor(); this.redraw(); }
      return;
    }
    if (input.b && this.phase !== 'senya') {
      input.consume();
      this.pausa.open();
      return;
    }
    // un canto en pantalla: se quita con A (o solo, si es entre máquinas); mientras, no se mueve nada
    if (this.bubbles.blocking) {
      if (input.a) { this.bubbles.skip(); sfx.cursor(); input.consume(); }
      this.aiAt = time;
      this.trasCanto = time + this.truc.ai.base.descansoMs;
      return;
    }
    // la A con la que quitas un canto no contesta a lo que venga detrás
    if (time < (this.trasCanto || 0)) { input.consume(); if (this.opts?.seat === 0) return; }
    if (this.phase === 'cama') {
      if (!input.a) return;
      sfx.confirm();
      input.consume();
      this.otraMano(time);
      return;
    }
    if (this.phase === 'handEnd' || this.phase === 'gameEnd') {
      this.redraw();
      if (this.phase === 'handEnd' && this.modeGame === 'game' && (input.dir === 'up' || input.dir === 'down')) {
        this.endSel = 1 - this.endSel; sfx.cursor(); return;
      }
      if (!input.a) return;
      if (input.aTap && this.phase === 'handEnd') { // tocar una de las dos opciones es elegirla; en otro sitio, seguir
        const k = (this.endRects || []).findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
        this.endSel = Math.max(0, k);
      }
      if (this.phase === 'handEnd' && this.endSel === 1) {
        if (g.hand.cheated) { sfx.bump(); return; }
        const r = cheat(g);
        this.cheatOk = r.ok;
        if (r.ok) this.cheatsOk = (this.cheatsOk || 0) + 1;
        this.cheatMsg = r.ok ? this.U.cheatOk : this.U.cheatCaught;
        if (r.ok) sfx.fanfare(); else { sfx.hitMe(); this.cameras.main.shake(150, 0.006); }
        if (g.over) { this.phase = 'gameEnd'; pantallaFinal(this); }
        this.endSel = 0;
        return;
      }
      sfx.confirm();
      if (this.phase === 'gameEnd') {
        input.consume();
        const cb = this.onEnd;
        const out = { win: g.winner === 0, jocFora: g.jocFora && g.winner === 0, result: this.result(), score: [...g.camas], seats: g.chars, cheatsOk: this.cheatsOk || 0 };
        this.scene.stop();
        if (cb) cb(out);
        return;
      }
      // si con esta mano ha caído una cama, se ve antes de repartir la siguiente
      if (g.camas[0] + g.camas[1] > this.camasVistas) {
        this.camaDe = g.camas[0] > this.camasMias ? 0 : 1;
        this.phase = 'cama';
        input.consume();
        pantallaFinal(this, { y: Math.round(this.L.c + 48) });
        if (this.camaDe === 0) sfx.fanfare(); else sfx.bump();
        this.redraw();
        return;
      }
      this.otraMano(time);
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
        if (Math.random() < data.balance.vida.senyaProb) this.comenta('truc:senya'); // los rivales también miran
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
      const wait = g.profiles[o.seat].thinkMs || this.truc.ai.base.thinkMs;
      if (time - this.aiAt < wait) return;
      const a = decide(g, o.seat);
      if (!apply(g, o.seat, a)) apply(g, o.seat, o.cardsEnabled ? { type: 'card', random: true } : { type: o.actions.find((x) => x.enabled).type });
      this.aiAt = time;
      if (a.type === 'card') sfx.cursor(); else sfx.page();
      this.afterMove(o.seat, a.type === 'card');
      return;
    }

    // turno del jugador
    if (this.tocaKey !== this.optsKey) { this.tocaKey = this.optsKey; this.teToca(); }
    const list = this.buttonList();
    let dirty = list.length !== this.buttons.length; // Gregor: cuando salen los botones
    const d = input.dir;
    // tocar un botón es elegir ese botón, y tocar una carta, tirarla; tocar en otro sitio no contesta nada
    if (input.aTap) {
      const k = (this.btnRects || []).findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
      const c = g.hand.cards[0].findIndex((_, i) => input.tocado(75 + i * 36, this.L.handY - 5, 36, 52));
      if (k >= 0 && list[k]) {
        if (!list[k].enabled) { this.blocked(list[k].reason); return; } // la marca se queda donde estaba
        this.zone = 'buttons'; this.btn = k;
      } else if (c >= 0) { this.zone = 'cards'; this.sel = c; } else return;
    }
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
      // la marca solo pasa por lo que se puede decir: con ella puesta, A siempre contesta
      // (con NO QUIERO bloqueado por la manía de Alex, se quedaba en él y ya no respondía nada)
      const n = Math.max(1, list.length), v = d === 'up' ? n - 1 : d === 'down' ? 1 : 0;
      if (v || (list[this.btn] && !list[this.btn].enabled)) {
        const paso = v || 1;
        let k = this.btn;
        for (let i = 0; i < n; i++) { k = (k + paso) % n; if (list[k]?.enabled) break; }
        if (k !== this.btn && list[k]?.enabled) { this.btn = k; dirty = true; if (v) sfx.cursor(); } else if (v) this.blocked(list[(this.btn + v) % n]?.reason);
      }
      if (d === 'left' && o.cardsEnabled) { this.zone = 'cards'; sfx.cursor(); dirty = true; }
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
