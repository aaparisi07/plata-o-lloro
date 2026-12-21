import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import { openDialog } from './DialogScene.js';
import { Bubbles } from '../systems/bubbles.js';

// El bus fallero por dentro (docs/misiones-falla.md, 2.3). Tres tramos, cada uno:
//   ride   -> todos sentados; comentarios en globo al azar, la promesa de Juan y (en el segundo) Irene
//   guerra -> guerra de cosas contra el de delante (30 s)
//   stop   -> bajas a la plaza: 60 s para volver al bus, con algo que te despista
// init({ aboard: [ids del grupo que sube; tú primero], onEnd(result) })
// result = { completed, leftIdx, kicked, promesasRotas, stranded: [ids], bunuelos, hits, caught, paradas }
// (hits, caught y paradas: para el récord del minijuego, docs/fase5.md, sección 5.1)

const SEAT_W = 34, ROW_H = 30;
const NPCS = ['fran', 'sara', 'sonia', 'claudia', 'erika', 'sandra', 'irene'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const upName = (id) => charName(id).toUpperCase();

export default class BusScene extends Phaser.Scene {
  constructor() { super('Bus'); }

  init({ aboard, onEnd }) {
    this.aboard = aboard;
    this.me = aboard[0];
    this.onEnd = onEnd;
    this.passengers = [...aboard, ...NPCS];
    this.leg = 0;
    this.phase = null;
    this.res = { completed: false, leftIdx: null, kicked: false, promesasRotas: 0, stranded: [], bunuelos: false, hits: 0, caught: 0, paradas: 0 };
    this.caughtTotal = 0;
    this.ireneAsked = false;
    this.B = data.balance.falla;
    this.F = data.falla.bus;
    this.J = data.falla.juego.bus;
  }

  create() {
    this.add.rectangle(0, 0, W, H, 0x101020).setOrigin(0);
    this.layers = { bus: this.add.container(0, 0), guerra: this.add.container(0, 0).setDepth(100), stop: this.add.container(0, 0) };
    this.bubbles = new Bubbles(this, { depth: 9000, place: (it, w, h) => this.placeBubble(it, w, h) });
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(9500);
    this.hud2 = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(9500);
    this.big = addText(this, W / 2, H / 2, '', COLORS.acc, 16).setOrigin(0.5).setDepth(9600).setVisible(false);
    this.prompt = addText(this, W / 2, H - 22, '', COLORS.acc).setOrigin(0.5, 0).setDepth(9600).setVisible(false);
    this.buildBus();
    this.startRide();
  }

  // ---------- globos ----------

  placeBubble(it, w, h) {
    const s = it.who?.spr;
    if (!s) return { x: (W - w) / 2, y: 20 };
    const top = s.y - (s.displayHeight || 32);
    const x = Phaser.Math.Clamp(s.x - w / 2, 2, W - w - 2);
    const y = Phaser.Math.Clamp(top - h - 4, 16, H - h - 2);
    return { x, y, tx: s.x, ty: top };
  }

  say(id, text, opts = {}) {
    const spr = this.sprOf(id);
    this.bubbles.say({ spr }, text, { name: opts.noName ? null : (id === 'conductor' ? this.J.conductor : upName(id)), wait: opts.wait ?? Math.min(3000, 1300 + text.length * 40), big: !!opts.big });
  }

  sprOf(id) {
    if (this.phase === 'guerra' && this.victim === id) return this.victimSpr;
    if (this.phase === 'stop') return this.stopSprites?.[id] || this.stopMe;
    if (id === 'conductor') return this.driver;
    return this.seats?.[id] || null;
  }

  // ---------- el bus por dentro ----------

  buildBus() {
    const L = this.layers.bus;
    const bw = 4 * SEAT_W + 30, bx = (W - bw) / 2;
    this.busBox = { bx, bw };
    const rows = Math.ceil(this.passengers.length / 4);
    const top = Math.max(40, Math.round((H - rows * ROW_H) / 2) - 10);
    const g = this.add.graphics();
    g.fillStyle(0x14101e).fillRoundedRect(bx - 4, top - 24, bw + 8, rows * ROW_H + 52, 10);
    g.fillStyle(0x5d6b8a).fillRoundedRect(bx, top - 20, bw, rows * ROW_H + 44, 8);
    g.fillStyle(0x3a3f55).fillRect(bx + 2 * SEAT_W + 4, top, 22, rows * ROW_H + 18);
    L.add(g);
    // el conductor delante
    this.driver = this.add.sprite(bx + 22, top - 2, 'conductor_mapa', standFrame('up')).setOrigin(0.5, 1);
    L.add(this.driver);
    // asientos: tú en la última fila (para tener a alguien delante en la guerra)
    const order = [...this.passengers.filter((id) => id !== this.me)];
    const slots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) slots.push({ r, c });
    this.slot = {};
    this.seats = {};
    const mySlot = { r: rows - 1, c: 1 };
    const free = slots.filter((s) => !(s.r === mySlot.r && s.c === mySlot.c));
    shuffle(order).forEach((id, i) => { this.slot[id] = free[i]; });
    this.slot[this.me] = mySlot;
    this.seatG = this.add.graphics();
    L.add(this.seatG);
    slots.forEach(({ r, c }) => {
      const x = this.seatX(c), y = top + r * ROW_H + 24;
      this.seatG.fillStyle(0x8a2a2a).fillRect(x - 14, y - 6, 28, 10);
      this.seatG.fillStyle(0xb23a3a).fillRect(x - 14, y - 10, 28, 4);
    });
    Object.entries(this.slot).forEach(([id, { r, c }]) => {
      const spr = this.add.sprite(this.seatX(c), top + r * ROW_H + 20, `${id}_mapa`, standFrame('up')).setOrigin(0.5, 1);
      this.seats[id] = spr;
      L.add(spr);
    });
    this.topY = top;
  }

  seatX(c) {
    const { bx } = this.busBox;
    return bx + 18 + c * SEAT_W + (c >= 2 ? 22 : 0);
  }

  // ---------- tramo: comentarios ----------

  show(layer) {
    Object.entries(this.layers).forEach(([k, l]) => l.setVisible(k === layer || (k === 'bus' && layer === 'guerra')));
  }

  startRide() {
    this.phase = 'ride';
    this.show('bus');
    this.t = 0;
    this.nextAmbient = 600;
    this.rideLen = this.B.trayectoSegundos * 1000;
    // la promesa de Juan: una vez por tramo, a veces
    this.promesa = this.aboard.includes('juan') && Math.random() < 0.75 ? { at: 3000 + Math.random() * (this.rideLen - 6000), state: 'wait' } : null;
    this.irenePending = this.leg === 1 && !this.ireneAsked;
    this.updateHud();
  }

  updateHud() {
    const paradas = this.F.paradas;
    if (this.phase === 'guerra') {
      this.hud.setText(this.J.guerraTitulo);
      this.hud2.setText(`${fmt(this.J.aciertos, { n: this.hits })}  ${fmt(this.J.pillado, { n: this.caughtTotal })}`);
      return;
    }
    if (this.phase === 'stop') {
      this.hud.setText(fmt(this.J.parada, { x: paradas[this.leg] }));
      return;
    }
    this.hud.setText(this.J.titulo);
    this.hud2.setColor(COLORS.ink).setText(this.leg < paradas.length ? fmt(this.J.proxima, { x: paradas[this.leg] }) : '');
  }

  ambientLine() {
    const list = this.F.ambiente.filter((l) => this.aboard.includes('alvarito') || !l.includes('Alvarito'));
    let line = pick(list);
    const others = this.passengers.filter((id) => id !== this.me);
    let who = pick(others);
    const m = line.match(/^([A-ZÁÉÍÓÚÑ]+): (.*)$/);
    if (m) {
      const id = this.passengers.find((p) => upName(p) === m[1]);
      if (id) { who = id; line = m[2]; }
    }
    if (line.includes('{x}')) {
      const target = pick(others.filter((id) => id !== who && id !== 'alvarito')) || who;
      line = fmt(line, { x: charName(target) });
    }
    // Sonia también saca la política
    if (who === 'sonia' && Math.random() < 0.3) line = data.falla.paella.sonia.intro[0][1];
    this.say(who, line);
  }

  updateRide(delta) {
    if (this.dialogOpen()) return;
    this.t += delta;
    // los de los asientos se mueven un poco con los baches
    Object.values(this.seats).forEach((s, i) => { s.y += Math.sin((this.t + i * 300) / 140) * 0.05; });
    const p = this.promesa;
    if (p && p.state === 'wait' && this.t >= p.at) {
      p.state = 'on'; p.until = this.t + this.B.promesaMs;
      this.bubbles.clear();
      this.say('juan', this.F.juanPromesa.empieza, { wait: this.B.promesaMs + 200 });
      this.prompt.setText(this.J.promesaA).setVisible(true);
      sfx.cursor();
      return;
    }
    if (p && p.state === 'on') {
      this.prompt.setVisible(blink(this.t, 300, 200));
      if (input.a) {
        p.state = 'done';
        this.prompt.setVisible(false);
        this.bubbles.clear();
        this.say(this.me, this.F.juanPromesa.tapada);
        sfx.confirm();
      } else if (this.t > p.until) {
        p.state = 'done';
        this.prompt.setVisible(false);
        this.res.promesasRotas++;
        this.bubbles.clear();
        this.say('erika', this.F.juanPromesa.rota, { big: true, wait: 1600 });
        this.cameras.main.shake(150, 0.005);
        sfx.bump();
      }
      return;
    }
    if (this.irenePending && this.t > this.rideLen / 2) { this.irenePending = false; this.askIrene(); return; }
    if (this.t >= this.nextAmbient && !this.bubbles.busy) {
      this.ambientLine();
      this.nextAmbient = this.t + 2200 + Math.random() * 1600;
    }
    if (this.t >= this.rideLen && (!p || p.state !== 'on')) {
      this.bubbles.clear();
      if (this.leg >= this.F.paradas.length) { this.finishRoute(); return; }
      if (this.caughtTotal >= 3) this.arrive(); else this.startGuerra();
    }
  }

  dialogOpen() { return this.scene.isActive('Dialog'); }

  askIrene() {
    this.ireneAsked = true;
    const q = data.falla.paella.irene.preguntas[0];
    const opts = shuffle([q.ok, ...q.ko]);
    this.bubbles.clear();
    openDialog(this, [['IRENE', this.J.ireneQ]], (ci) => {
      const ok = opts[ci] === q.ok;
      this.say('irene', ok ? this.J.ireneBien : data.falla.paella.irene.busFallo);
      if (!ok) sfx.bump(); else sfx.confirm();
    }, opts);
  }

  // ---------- guerra de cosas ----------

  startGuerra() {
    this.phase = 'guerra';
    this.show('guerra');
    const L = this.layers.guerra;
    L.removeAll(true);
    this.t = 0;
    this.hits = 0;
    this.streak = 0;
    this.hidden = 0;
    this.seen = false;
    const others = this.passengers.filter((id) => id !== this.me);
    this.victim = pick(others);
    const G = this.F.guerra;
    const g = this.add.graphics();
    g.fillStyle(0x14101e, 0.92).fillRect(0, 0, W, H);
    g.fillStyle(0x3a3f55).fillRect(0, 0, W, H);
    g.fillStyle(0x5d6b8a).fillRect(0, H * 0.18, W, H * 0.04);
    L.add(g);
    // la víctima de espaldas en el asiento de delante, grande
    this.vy = Math.round(H * 0.62);
    this.victimSpr = this.add.sprite(W / 2, this.vy, `${this.victim}_mapa`, standFrame('up')).setOrigin(0.5, 1).setScale(4);
    const seat = this.add.graphics();
    seat.fillStyle(0x8a2a2a).fillRect(W / 2 - 80, this.vy - 70, 160, 90);
    seat.fillStyle(0xb23a3a).fillRect(W / 2 - 80, this.vy - 78, 160, 12);
    L.add(seat);
    L.add(this.victimSpr);
    this.victimSpr.setDepth(1);
    // tu asiento (detrás del que te escondes) y tu cabeza
    this.meSpr = this.add.sprite(W / 2 + 70, H + 40, `${this.me}_mapa`, standFrame('up')).setOrigin(0.5, 1).setScale(4);
    L.add(this.meSpr);
    const mySeat = this.add.graphics();
    mySeat.fillStyle(0x6e1f1f).fillRect(0, H - 46, W, 46);
    mySeat.fillStyle(0x9a3030).fillRect(0, H - 52, W, 8);
    L.add(mySeat);
    this.help = addText(this, W / 2, H - 30, this.J.guerraAyuda, COLORS.ink).setOrigin(0.5, 0);
    L.add(this.help);
    this.vstate = 'back';
    this.vtimer = this.turnDelay();
    this.objs = [];
    this.guerraLen = this.B.guerraSegundos * 1000;
    this.updateHud();
    void G;
  }

  turnDelay() { return (1700 + Math.random() * 2600) * (this.victim === 'gregor' ? 2.2 : 1); }

  updateGuerra(delta) {
    this.t += delta;
    const G = this.F.guerra;
    // tú: arriba o escondido
    if (input.b) { this.hidden = 1100; sfx.cursor(); }
    if (this.hidden > 0) this.hidden -= delta;
    const hid = this.hidden > 0;
    this.meSpr.y = Phaser.Math.Linear(this.meSpr.y, hid ? H + 92 : H - 4, 0.35);
    // la víctima: de espaldas -> aviso (hombro o "¿eh?") -> se gira -> de espaldas
    this.vtimer -= delta;
    const v = this.victimSpr;
    if (this.vstate === 'back' && this.vtimer <= 0) {
      this.vstate = 'warn'; this.vtimer = 650;
      if (Math.random() < 0.5) this.say(this.victim, this.J.eh, { wait: 650 });
    } else if (this.vstate === 'warn') {
      v.x = W / 2 + (Math.floor(this.t / 60) % 2 ? 2 : -2);
      if (this.vtimer <= 0) { this.vstate = 'look'; this.vtimer = 1150; v.x = W / 2; v.setFrame(standFrame('down')); this.seen = false; }
    } else if (this.vstate === 'look') {
      if (!hid && !this.seen) this.caught();
      if (this.vtimer <= 0) { this.vstate = 'back'; this.vtimer = this.turnDelay(); v.setFrame(standFrame('up')); }
    }
    // A: tirar algo
    this.cool = (this.cool || 0) - delta;
    if (input.a && !hid && this.phase === 'guerra' && this.cool <= 0) { this.cool = 650; this.throwAt(); }
    this.objs = this.objs.filter((o) => o.active);
    this.updateHud();
    if (this.t >= this.guerraLen && this.phase === 'guerra' && !this.bubbles.blocking) this.endGuerra();
    void G;
  }

  throwAt() {
    const G = this.F.guerra;
    const obj = pick(G.objetos);
    const o = this.add.circle(this.meSpr.x - 10, H - 70, 3, 0xf4ead5).setDepth(5);
    this.layers.guerra.add(o);
    sfx.type();
    this.tweens.add({
      targets: o, x: W / 2 + Phaser.Math.Between(-10, 10), y: this.vy - 100, duration: 330, ease: 'Quad.out',
      onComplete: () => {
        o.destroy();
        if (this.phase !== 'guerra' || this.vstate === 'look') return;
        this.hits++; this.streak++; this.res.hits++;
        sfx.hitFoe();
        const special = this.victim === 'juan' ? G.juan : this.victim === 'cis' ? G.cisAcusa : null;
        this.bubbles.clear();
        this.say(this.victim, special || fmt(this.J.golpe, { obj: obj[0].toUpperCase() + obj.slice(1) }), { wait: 1400 });
        if (this.streak >= 5) {
          // culpa a otro
          this.say(this.victim, G.culpaVilla, { wait: 1500 });
          if (this.aboard.includes('villa')) this.say('villa', G.villa, { wait: 1500 });
          this.streak = 0;
        }
      },
    });
  }

  caught() {
    const G = this.F.guerra;
    this.seen = true;
    this.caughtTotal++;
    this.res.caught++;
    if (this.hits > 0) this.res.hits--;
    this.hits = Math.max(0, this.hits - 1);
    this.streak = 0;
    this.bubbles.clear();
    this.say(this.victim, G.pillado, { big: true, wait: 1200 });
    sfx.hitMe();
    // te lo devuelve
    const o = this.add.circle(W / 2, this.vy - 90, 4, 0xffcf3f).setDepth(5);
    this.layers.guerra.add(o);
    this.tweens.add({ targets: o, x: this.meSpr.x, y: H - 60, duration: 300, onComplete: () => { o.destroy(); this.cameras.main.shake(140, 0.006); } });
    if (this.caughtTotal >= 3) {
      this.res.kicked = true;
      this.say('conductor', G.conductor, { big: true, wait: 2200 });
      this.t = this.guerraLen; // se acaba la guerra
    }
  }

  endGuerra() {
    this.bubbles.clear();
    this.layers.guerra.removeAll(true);
    this.phase = 'arriving';
    this.show('bus');
    this.arrive();
  }

  // ---------- parada ----------

  arrive() {
    this.phase = 'arriving';
    this.show('bus');
    this.bubbles.clear();
    this.hud2.setText('');
    this.updateHud();
    this.say('erika', this.F.erikaParadas[this.leg], { big: true, wait: 1700 });
    this.time.delayedCall(1800, () => this.startStop());
  }

  startStop() {
    this.phase = 'stop';
    this.bubbles.clear();
    this.show('stop');
    const L = this.layers.stop;
    L.removeAll(true);
    const g = this.add.graphics();
    // la plaza
    g.fillStyle(0x6c6470).fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) g.fillStyle(0x76707c).fillRect(x, y, 8, 8);
    // la falla grande en el centro
    const fx = W / 2, fy = Math.round(H * 0.42);
    g.fillStyle(0x4a3a2a).fillRect(fx - 50, fy + 20, 100, 14);
    g.fillStyle(0xd94a8a).fillTriangle(fx - 46, fy + 20, fx + 46, fy + 20, fx, fy - 40);
    g.fillStyle(0xffcf3f).fillCircle(fx, fy - 40, 18);
    g.fillStyle(0x3ab0d9).fillTriangle(fx - 30, fy + 20, fx - 6, fy + 20, fx - 22, fy - 16);
    g.fillStyle(0x7ad94a).fillTriangle(fx + 6, fy + 20, fx + 30, fy + 20, fx + 22, fy - 12);
    g.fillStyle(0xf4ead5).fillCircle(fx - 8, fy - 44, 3).fillCircle(fx + 8, fy - 44, 3);
    g.fillStyle(0x14101e).fillCircle(fx - 8, fy - 44, 1.5).fillCircle(fx + 8, fy - 44, 1.5);
    g.fillStyle(0xd93b3b).fillEllipse(fx, fy - 32, 14, 6);
    this.fallaBox = { x0: fx - 52, x1: fx + 52, y0: fy - 60, y1: fy + 34 };
    // el bus abajo, con la puerta
    const by = H - 30;
    g.fillStyle(0x14101e).fillRoundedRect(20, by - 4, W - 40, 34, 6);
    g.fillStyle(0xe8e0c8).fillRoundedRect(22, by - 2, W - 44, 30, 5);
    for (let x = 34; x < W - 40; x += 26) g.fillStyle(0x3a4a6a).fillRect(x, by + 2, 18, 10);
    this.door = { x: W / 2 + 60, y: by - 2 };
    g.fillStyle(0x2a1a10).fillRect(this.door.x - 9, by - 2, 18, 30);
    g.fillStyle(0xffcf3f).fillTriangle(this.door.x - 5, by - 14, this.door.x + 5, by - 14, this.door.x, by - 8);
    L.add(g);
    // el grupo junto al bus
    this.stopSprites = {};
    const friends = this.aboard.filter((id) => id !== this.me);
    friends.forEach((id, i) => {
      const s = this.add.sprite(40 + i * 22, by - 6, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
      this.stopSprites[id] = s; L.add(s);
    });
    // Sara en la puerta, con la lista
    this.stopSprites.sara = this.add.sprite(this.door.x + 20, by - 4, 'sara_mapa', standFrame('down')).setOrigin(0.5, 1);
    L.add(this.stopSprites.sara);
    this.stopMe = this.add.sprite(this.door.x, by - 6, `${this.me}_mapa`, standFrame('up')).setOrigin(0.5, 1);
    L.add(this.stopMe);
    this.pos = { x: this.door.x, y: by - 6 };
    this.dirMe = 'up';
    // lo que te despista
    const kinds = ['foto', 'churreria', ...(friends.length ? ['perdido', 'desconocido'] : [])];
    this.ev = { kind: pick(kinds), done: false };
    const E = this.J.eventos;
    if (this.ev.kind === 'foto') {
      this.ev.at = { x: fx, y: fy + 48 };
      const m = this.add.graphics(); m.lineStyle(2, 0xffcf3f).strokeCircle(fx, fy + 44, 7); L.add(m);
      this.ev.mark = m;
    }
    if (this.ev.kind === 'churreria') {
      this.ev.at = { x: W - 46, y: 74 };
      const c = this.add.graphics();
      c.fillStyle(0x14101e).fillRect(W - 72, 34, 52, 34);
      c.fillStyle(0xf4ead5).fillRect(W - 70, 36, 48, 30);
      for (let i = 0; i < 4; i++) c.fillStyle(0xd93b3b).fillRect(W - 70 + i * 12, 36, 6, 8);
      c.fillStyle(0xc98a3a).fillCircle(W - 56, 56, 4).fillCircle(W - 44, 58, 4).fillCircle(W - 34, 55, 4);
      L.add(c);
    }
    if (this.ev.kind === 'perdido' || this.ev.kind === 'desconocido') {
      const who = pick(friends);
      this.ev.who = who;
      const s = this.stopSprites[who];
      const corner = this.ev.kind === 'perdido' ? pick([{ x: 26, y: 54 }, { x: W - 26, y: 54 }, { x: 26, y: H * 0.55 }]) : { x: W - 50, y: Math.round(H * 0.32) };
      s.setPosition(corner.x, corner.y);
      this.ev.at = corner;
      if (this.ev.kind === 'desconocido') {
        const st = this.add.sprite(corner.x + 16, corner.y, 'santi_mapa', standFrame('left')).setOrigin(0.5, 1).setTint(0x9aa0ff);
        L.add(st);
        this.ev.stranger = st;
      }
    }
    this.remaining = this.B.paradaSegundos * 1000;
    this.honked = false;
    this.t = 0;
    const evText = this.ev.kind === 'perdido' || this.ev.kind === 'desconocido' ? fmt(E[this.ev.kind], { name: charName(this.ev.who) }) : E[this.ev.kind];
    this.say(this.me, evText, { wait: 2600 });
    if (this.ev.kind === 'desconocido') this.say(this.ev.who, this.J.desconocidoLinea, { wait: 2600 });
    this.updateHud();
  }

  near(p, d = 18) { return p && Math.abs(this.pos.x - p.x) < d && Math.abs(this.pos.y - p.y) < d; }

  updateStop(delta) {
    if (this.dialogOpen()) return;
    this.t += delta;
    this.remaining -= delta;
    const secs = Math.max(0, Math.ceil(this.remaining / 1000));
    this.hud2.setText(`${secs} s`).setColor(secs <= this.B.pitaQuedan ? '#ff5a5a' : COLORS.ink);
    if (!this.honked && secs <= this.B.pitaQuedan) {
      this.honked = true;
      this.bubbles.clear();
      this.say('conductor', this.J.pita, { big: true, wait: 1000, noName: true });
      this.cameras.main.shake(200, 0.006);
      sfx.bump();
    }
    if (this.remaining <= 0) { this.leftBehind(); return; }
    // andar
    const dir = input.heldDir();
    const sp = 70 * delta / 1000;
    if (dir) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      const nx = Phaser.Math.Clamp(this.pos.x + d[0] * sp, 10, W - 10);
      const ny = Phaser.Math.Clamp(this.pos.y + d[1] * sp, 40, H - 36);
      const fb = this.fallaBox;
      if (!(nx > fb.x0 && nx < fb.x1 && ny > fb.y0 && ny < fb.y1)) { this.pos.x = nx; this.pos.y = ny; }
      if (this.dirMe !== dir || !this.stopMe.anims.isPlaying) this.stopMe.play(`${this.me}_andar_${dir}`, true);
      this.dirMe = dir;
    } else {
      this.stopMe.stop().setFrame(standFrame(this.dirMe));
    }
    this.stopMe.setPosition(Math.round(this.pos.x), Math.round(this.pos.y));
    this.stopMe.setDepth(this.pos.y);
    // el que has rescatado te sigue
    if (this.ev.following) {
      const s = this.stopSprites[this.ev.who];
      s.x = Phaser.Math.Linear(s.x, this.pos.x - 14, 0.08);
      s.y = Phaser.Math.Linear(s.y, this.pos.y + 2, 0.08);
      s.setDepth(s.y);
    }
    if (!input.a) {
      if (this.near(this.door, 12) && this.dirMe === 'down') this.board();
      return;
    }
    // A: lo de la parada, o subir
    const E = this.ev;
    if (this.near(this.door, 16)) { this.board(); return; }
    if (E.done) return;
    if (E.kind === 'foto' && this.near(E.at, 16)) {
      E.done = true; E.mark?.destroy();
      this.cameras.main.flash(200, 255, 255, 255);
      sfx.confirm();
      this.say(this.me, this.J.fotoHecha);
    } else if (E.kind === 'churreria' && this.near(E.at, 22)) {
      E.done = true; this.res.bunuelos = true;
      sfx.confirm();
      this.say(this.me, this.J['buñuelos']);
    } else if ((E.kind === 'perdido' || E.kind === 'desconocido') && this.near(E.at, 20)) {
      E.done = true; E.following = true;
      sfx.confirm();
      this.say(this.me, fmt(this.J.buscado, { name: charName(E.who) }));
    }
  }

  board() {
    if (this.phase !== 'stop') return;
    this.phase = 'boarding';
    this.res.paradas++;
    const E = this.ev;
    const missing = (E.kind === 'perdido' || E.kind === 'desconocido') && !E.following ? [E.who] : [];
    missing.forEach((id) => {
      this.res.stranded.push(id);
      this.aboard = this.aboard.filter((x) => x !== id);
      this.passengers = this.passengers.filter((x) => x !== id);
      this.seats[id]?.destroy();
      delete this.seats[id];
    });
    this.bubbles.clear();
    const C = this.F.saraCuenta;
    this.say('sara', missing.length ? fmt(C.faltan, { n: missing.length }) : C.todos, { big: true, wait: 1500 });
    missing.forEach((id) => this.say('sara', fmt(this.J.tierra, { name: charName(id) }), { wait: 1500 }));
    sfx.page();
    this.time.delayedCall(missing.length ? 3100 : 1600, () => {
      this.bubbles.clear();
      this.leg++;
      this.startRide();
    });
  }

  leftBehind() {
    this.phase = 'left';
    this.bubbles.clear();
    this.res.leftIdx = this.leg;
    this.stopMe.stop();
    sfx.bump();
    openDialog(this, this.J.andando, () => this.finish());
  }

  finishRoute() {
    this.phase = 'end';
    this.res.completed = true;
    openDialog(this, this.J.fin, () => this.finish());
  }

  finish() {
    input.consume();
    const cb = this.onEnd;
    const res = this.res;
    this.scene.stop();
    if (cb) cb(res);
  }

  // ---------- bucle ----------

  update(time, delta) {
    this.bubbles.update(time);
    if (this.phase === 'ride') this.updateRide(delta);
    else if (this.phase === 'guerra') this.updateGuerra(delta);
    else if (this.phase === 'stop') this.updateStop(delta);
  }
}

