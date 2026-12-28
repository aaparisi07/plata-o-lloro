import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { comenta, frase, paginas } from '../systems/vida.js';
import { W, H, addText, COLORS, blink } from '../systems/dialog.js';
import { standFrame } from './BootScene.js';
import { openDialog } from './DialogScene.js';
import { Bubbles } from '../systems/bubbles.js';
import { Capa, fitPic, hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { tinyText } from '../systems/tinyfont.js';
import { Pausa } from '../systems/pausa.js';

// El bus fallero por dentro (docs/misiones-falla.md, 2.3). Tres tramos, cada uno:
//   ride   -> todos sentados; comentarios en globo al azar, la promesa de Juan y (en el segundo) Irene
//   guerra -> guerra de cosas contra el de delante (30 s)
//   stop   -> bajas a la plaza: recoge a los del grupo que se han bajado (3-5) y vuelve al bus a tiempo
// init({ aboard: [ids del grupo que sube; tú primero], onEnd(result) })
// result = { completed, leftIdx, kicked, promesasRotas, stranded: [ids], hits, caught, paradas, recogidos, todos }
// (hits, caught, recogidos y todos: para el récord del minijuego, docs/fase5.md, sección 5.1)

const SEAT_W = 34, ROW_H = 30;
const NPCS = ['fran', 'sara', 'sonia', 'claudia', 'erika', 'sandra', 'irene'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const upName = (id) => charName(id).toUpperCase();

// La plaza de cada parada (más grande que la pantalla). Los sitios donde puede estar cada uno, con un margen
// al azar; box es la falla (no se puede pasar), door la puerta del bus.
export const PLAZA = {
  w: 880, h: 780,
  falla: { x: 440, y: 300 },
  box: { x0: 360, y0: 216, x1: 520, y1: 370 },
  door: { x: 520, y: 734 },
  spots: {
    foto: { x: 440, y: 440, dir: 'up' },
    ninots: { x: 236, y: 330, dir: 'left' },
    churreria: { x: 800, y: 130, dir: 'up' },
    petardos: { x: 84, y: 130, dir: 'up' },
    desconocido: { x: 790, y: 450, dir: 'right' },
    charanga: { x: 104, y: 590, dir: 'left' },
    barra: { x: 440, y: 120, dir: 'up' },
  },
  props: {
    churreria: { x: 800, y: 100 }, petardos: { x: 84, y: 100 }, barra: { x: 440, y: 90 },
    ninots: [[196, 300], [206, 360], [180, 332]],
    charanga: [[62, 570], [70, 612], [48, 592]],
  },
};
const JITTER = 26;

// distancia andando en 4 direcciones; rodear la falla cuesta un poco más
function walk(a, b) {
  const f = PLAZA.box;
  let d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const inY = (p) => p.y > f.y0 && p.y < f.y1, inX = (p) => p.x > f.x0 && p.x < f.x1;
  if (Math.min(a.x, b.x) < f.x0 && Math.max(a.x, b.x) > f.x1 && (inY(a) || inY(b))) d += 80;
  if (Math.min(a.y, b.y) < f.y0 && Math.max(a.y, b.y) > f.y1 && (inX(a) || inX(b))) d += 80;
  return d;
}

// el mejor recorrido: puerta -> todos -> puerta (como mucho 5: 120 órdenes)
function bestTour(pts) {
  const door = PLAZA.door;
  let best = Infinity;
  const perm = (rest, from, acc) => {
    if (acc >= best) return;
    if (!rest.length) { best = Math.min(best, acc + walk(from, door)); return; }
    rest.forEach((p, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], p, acc + walk(from, p)));
  };
  perm(pts, door, 0);
  return best;
}

// Elige n sitios distintos para que recogerlos a todos vaya justo. Devuelve { spots, secs }.
export function planStop(n, sitios, B, rnd = Math.random) {
  const kinds = Object.keys(PLAZA.spots).filter((k) => sitios[k]);
  const [lo, hi] = B.paradaBanda;
  const per = B.paradaPorAmigo;
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const pickK = kinds.map((k) => [rnd(), k]).sort((p, q) => p[0] - q[0]).slice(0, n).map((p) => p[1]);
    const spots = pickK.map((kind) => {
      const s = PLAZA.spots[kind];
      return { kind, dir: s.dir, x: Math.round(s.x + (rnd() * 2 - 1) * JITTER), y: Math.round(s.y + (rnd() * 2 - 1) * JITTER) };
    });
    const secs = bestTour(spots) / B.paradaVelocidad + per * n;
    const miss = secs < lo ? lo - secs : secs > hi ? secs - hi : 0;
    if (!best || miss < best.miss) best = { spots, secs, miss };
    if (!miss) break;
  }
  if (!n) best = { spots: [], secs: lo, miss: 0 };
  return { spots: best.spots, best: best.secs, secs: Math.round(best.secs + B.paradaHolgura) };
}

export default class BusScene extends Phaser.Scene {
  constructor() { super('Bus'); }

  init({ aboard, onEnd, onExit }) {
    this.onExit = onExit;
    this.aboard = aboard;
    this.me = aboard[0];
    this.onEnd = onEnd;
    this.passengers = [...aboard, ...NPCS];
    this.leg = 0;
    this.phase = null;
    this.res = { completed: false, leftIdx: null, kicked: false, promesasRotas: 0, stranded: [], hits: 0, caught: 0, paradas: 0, recogidos: 0, todos: 0 };
    this.caughtTotal = 0;
    this.ireneAsked = false;
    this.B = data.balance.falla;
    this.F = data.falla.bus;
    this.J = data.falla.juego.bus;
  }

  preload() { loadMini(this, 'bus'); }

  create() {
    hiRes(this);
    this.G = data.graficos.bus;
    this.add.rectangle(0, 0, W, H, 0x101020).setOrigin(0);
    this.layers = { bus: this.add.container(0, 0), guerra: this.add.container(0, 0).setDepth(100), stop: this.add.container(0, 0) };
    this.bubbles = new Bubbles(this, { depth: 9000, place: (it, w, h) => this.placeBubble(it, w, h) });
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(9500).setScrollFactor(0);
    this.hud2 = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(9500).setScrollFactor(0);
    this.big = addText(this, W / 2, H / 2, '', COLORS.acc, 16).setOrigin(0.5).setDepth(9600).setVisible(false).setScrollFactor(0);
    this.prompt = addText(this, W / 2, H - 22, '', COLORS.acc).setOrigin(0.5, 0).setDepth(9600).setVisible(false).setScrollFactor(0);
    this.pausa = new Pausa(this, { boton: { x: W - 26, y: 16 }, salir: () => { this.scene.stop(); this.onExit?.(); } });
    this.buildBus();
    this.startRide();
  }

  // ---------- globos ----------

  placeBubble(it, w, h) {
    const s = it.who?.spr;
    if (!s) return { x: (W - w) / 2, y: 20 };
    // los globos van fijos en la pantalla: en la plaza la cámara se mueve
    const cam = this.cameras.main;
    const sx = s.x - cam.scrollX, top = s.y - (s.displayHeight || 32) - cam.scrollY;
    const x = Phaser.Math.Clamp(sx - w / 2, 2, W - w - 2);
    const y = Phaser.Math.Clamp(top - h - 4, 16, H - h - 2);
    return { x, y, tx: sx, ty: top };
  }

  say(id, text, opts = {}) {
    const spr = this.sprOf(id);
    this.bubbles.say({ spr }, text, { name: opts.noName ? null : (id === 'conductor' ? this.J.conductor : upName(id)), wait: opts.wait ?? Math.min(3000, 1300 + text.length * 40), big: !!opts.big });
  }

  sprOf(id) {
    if (this.phase === 'guerra' && this.victim === id) return this.victimSpr;
    if (this.phase === 'stop' || this.phase === 'boarding') return this.stopSprites?.[id] || this.stopMe;
    if (id === 'conductor') return this.driver;
    return this.seats?.[id] || null;
  }

  // ---------- el bus por dentro ----------

  buildBus() {
    const L = this.layers.bus;
    const bw = 4 * SEAT_W + 30, bx = (W - bw) / 2;
    this.busBox = { bx, bw };
    const rows = Math.ceil(this.passengers.length / 4);
    const inside = rows * ROW_H + 52; // lo que ocupa el interior
    const s = Math.min(this.G.escalaMax, (H - 18 - inside - 6) / this.G.alto);
    const strip = s >= this.G.escalaMin;
    this.buildStreet(L, strip ? 16 : 0, strip ? s : H / this.G.alto, strip);
    const room = strip ? 16 + this.G.alto * s : 14;
    const top = Math.round(room + (H - room - inside) / 2) + 22;
    this.inside = this.add.container(0, 0);
    L.add(this.inside);
    const g = this.add.graphics();
    g.fillStyle(0x14101e).fillRoundedRect(bx - 4, top - 24, bw + 8, rows * ROW_H + 52, 10);
    g.fillStyle(0x5d6b8a).fillRoundedRect(bx, top - 20, bw, rows * ROW_H + 44, 8);
    g.fillStyle(0x3a3f55).fillRect(bx + 2 * SEAT_W + 4, top, 22, rows * ROW_H + 18);
    this.inside.add(g);
    // el conductor delante
    this.driver = this.add.sprite(bx + 22, top - 2, 'conductor_mapa', standFrame('up')).setOrigin(0.5, 1);
    this.inside.add(this.driver);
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
    this.inside.add(this.seatG);
    slots.forEach(({ r, c }) => {
      const x = this.seatX(c), y = top + r * ROW_H + 24;
      this.seatG.fillStyle(0x8a2a2a).fillRect(x - 14, y - 6, 28, 10);
      this.seatG.fillStyle(0xb23a3a).fillRect(x - 14, y - 10, 28, 4);
    });
    Object.entries(this.slot).forEach(([id, { r, c }]) => {
      const spr = this.add.sprite(this.seatX(c), top + r * ROW_H + 20, `${id}_mapa`, standFrame('up')).setOrigin(0.5, 1);
      this.seats[id] = spr;
      this.inside.add(spr);
    });
    this.topY = top;
  }

  // la calle por fuera: cielo con fuegos, fachadas y falleros con parallax, el bus de lado y los semáforos.
  // strip: en una tira encima del interior; si no, de fondo (y al llegar a la parada se ve el bus)
  buildStreet(L, y0, s, strip) {
    const G = this.G;
    const y = (py) => y0 + py * s;
    const st = this.street = { off: 0, s, strip, go: 1, bump: 0 };
    ['lejano', 'fachadas', 'calle'].forEach((k) => { st[k] = new Capa(this, `bus/bus_${k === 'lejano' ? 'fondo_lejano' : k}`, y(G.y[k]), s, L); });
    st.lights = G.semaforos.map((x) => ({ x: x * s, img: pic(this, 0, y(G.y.calle + 44), 'bus/semaforo_verde', s).setOrigin(0.5, 1) }));
    st.stop = pic(this, -500, y(G.y.calle + 44), 'bus/parada_gente', s * 1.15).setOrigin(0.5, 1).setVisible(false);
    st.busY = y(G.rueda);
    // mira hacia la derecha (el dibujo va hacia la izquierda)
    st.bus = pic(this, W * (strip ? 0.42 : 0.4), st.busY, 'rondas/bus_lado', s * G.bus).setOrigin(0.5, 1).setFlipX(true).setVisible(strip);
    L.add([...st.lights.map((l) => l.img), st.stop, st.bus]);
    if (strip) { const e = this.add.graphics(); e.fillStyle(0x14101e).fillRect(0, y(G.alto) - 1, W, 3); L.add(e); }
  }

  updateStreet(delta) {
    const st = this.street, G = this.G;
    const dt = delta / 1000;
    if (this.braking) { this.brakeT = Math.min(G.llegadaMs, this.brakeT + delta); st.go = 1 - this.brakeT / G.llegadaMs; }
    st.off += st.go * dt;
    ['lejano', 'fachadas', 'calle'].forEach((k) => st[k].scroll(st.off * G.vel[k] * st.s / 0.62));
    const road = st.off * G.vel.calle * st.s / 0.62;
    const span = st.calle.w;
    st.lights.forEach((l) => l.img.setX((((l.x - road) % span) + span) % span - 20));
    st.bus.setY(Math.round((st.busY - (st.go > 0.1 && Math.floor(this.time.now / 130) % 5 === 0 ? 1 : 0)) * 2) / 2);
    // la parada llega por la derecha y se queda junto al morro
    if (this.braking) {
      const left = (st.go * st.go * G.llegadaMs * G.vel.calle * st.s) / (2 * 1000 * 0.62);
      st.stop.setX(W * 0.8 + left);
    }
  }

  // en marcha (semáforos en verde) o frenando en la parada (en rojo)
  setBraking(on) {
    const st = this.street;
    this.braking = on;
    this.brakeT = 0;
    if (!on) st.go = 1;
    st.lights.forEach((l) => l.img.setTexture(mk(`bus/semaforo_${on ? 'rojo' : 'verde'}`)));
    st.stop.setVisible(on);
    if (!st.strip) { st.bus.setVisible(on); this.inside.setVisible(!on); }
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
    this.setBraking(false);
    this.show('bus');
    this.t = 0;
    this.nextAmbient = 600;
    this.rideLen = this.B.trayectoSegundos * 1000;
    // la promesa de Juan: una vez por tramo, a veces
    this.promesa = this.aboard.includes('juan') && Math.random() < 0.75 ? { at: 3000 + Math.random() * (this.rideLen - 6000), state: 'wait' } : null;
    this.irenePending = this.leg === 1 && !this.ireneAsked;
    this.updateHud();
    const cm = !this.leg && comenta('bus:sale', null, { siempre: true });
    if (cm) this.say(cm.id, cm.texto);
  }

  updateHud() {
    this.hud2.setX(W - 6); // en las paradas, a la izquierda del botón de pausa
    const paradas = this.F.paradas;
    if (this.phase === 'guerra') {
      this.hud.setText(this.J.guerraTitulo);
      this.hud2.setText(`${fmt(this.J.aciertos, { n: this.hits })}  ${fmt(this.J.pillado, { n: this.caughtTotal })}`);
      return;
    }
    if (this.phase === 'stop') {
      this.hud.setText(fmt(this.J.parada, { x: paradas[this.leg] }));
      this.hud2.setY(16); // la fila y la cuenta atrás, debajo del nombre de la parada
      return;
    }
    this.hud2.setY(4);
    this.hud.setText(this.J.titulo);
    this.hud2.setColor(COLORS.ink).setText(this.leg < paradas.length ? fmt(this.J.proxima, { x: paradas[this.leg] }) : '');
  }

  // Comentarios de ambiente (falla.json > bus.ambiente). "NOMBRE: texto" solo sale si NOMBRE va en el bus
  // (el conductor siempre). Un par ["SARA: …", "FRAN: …"] sale seguido, como un diálogo. Salen de un mazo
  // barajado: ninguna se repite hasta que han salido las demás, y al barajar de nuevo las últimas no van primero.
  speakerOf(line) {
    const m = line.match(/^([A-ZÁÉÍÓÚÑ]+): (.*)$/);
    if (!m) return { id: null, text: line };
    if (m[1] === 'CONDUCTOR') return { id: 'conductor', text: m[2] };
    return { id: this.passengers.find((p) => upName(p) === m[1]) || false, text: m[2] };
  }

  lineOk(entry) {
    return [entry].flat().every((l) => this.speakerOf(l).id !== false && (this.aboard.includes('alvarito') || !l.includes('Alvarito')));
  }

  drawAmbient() {
    const all = this.F.ambiente;
    const recent = this.recentAmbient || [];
    for (let pass = 0; pass < 2; pass++) {
      if (!this.ambDeck || !this.ambDeck.length) {
        const fresh = shuffle(all.map((_, i) => i));
        // las que acaban de salir, al fondo del mazo nuevo
        this.ambDeck = [...fresh.filter((i) => !recent.includes(i)), ...fresh.filter((i) => recent.includes(i))];
      }
      const k = this.ambDeck.findIndex((i) => this.lineOk(all[i]));
      if (k >= 0) {
        const i = this.ambDeck.splice(k, 1)[0];
        this.recentAmbient = [...recent, i].slice(-6);
        return all[i];
      }
      this.ambDeck = []; // en este mazo no queda ninguna que pueda salir: se baraja otro
    }
    return null;
  }

  ambientLine() {
    const entry = this.drawAmbient();
    if (!entry) return 0;
    const others = this.passengers.filter((id) => id !== this.me);
    let total = 0;
    [entry].flat().forEach((raw) => {
      const sp = this.speakerOf(raw);
      let who = sp.id || pick(others);
      let line = sp.text;
      if (line.includes('{x}')) {
        const target = pick(others.filter((id) => id !== who && id !== 'alvarito')) || who;
        line = fmt(line, { x: charName(target) });
      }
      // Sonia también saca la política
      if (who === 'sonia' && !Array.isArray(entry) && Math.random() < 0.3) line = data.falla.paella.sonia.intro[0][1];
      const wait = Math.min(3000, 1300 + line.length * 40);
      this.say(who, line, { wait });
      total += wait;
    });
    return total;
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
      const ms = this.ambientLine();
      this.nextAmbient = this.t + Math.max(2200, ms) + Math.random() * 1600;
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
    L.add(g);
    // por las ventanillas se ve pasar la calle
    const V = this.G.ventanillas;
    this.winCapa = new Capa(this, 'bus/bus_fachadas', V.y, V.escala, L);
    const win = this.add.graphics();
    const wb = V.y + this.winCapa.h;
    win.fillStyle(0x5d6b8a).fillRect(0, V.y - 4, W, 5).fillRect(0, wb - 1, W, 6);
    for (let x = -4; x < W; x += 106) win.fillStyle(0x3a3f55).fillRect(x, V.y, 14, wb - V.y).fillStyle(0x5d6b8a).fillRect(x + 12, V.y, 2, wb - V.y);
    L.add(win);
    // la víctima de espaldas en el asiento de delante, grande
    // (en los asientos de la izquierda: el pasillo, en el centro, se queda libre)
    this.vy = Math.round(H * 0.62);
    const pas = this.add.graphics();
    pas.fillStyle(0x4b526d).fillTriangle(W / 2 - 14, wb + 5, W / 2 + 14, wb + 5, W / 2 - 34, H).fillTriangle(W / 2 + 14, wb + 5, W / 2 + 34, H, W / 2 - 34, H);
    pas.fillStyle(0x2c3044).fillRect(W / 2 - 1, wb + 8, 2, H - wb - 8);
    pas.fillStyle(0x8a2a2a).fillRect(232, this.vy - 70, W - 232, 90).fillStyle(0xb23a3a).fillRect(232, this.vy - 78, W - 232, 12);
    L.add(pas);
    this.vx = 66;
    this.victimSpr = this.add.sprite(this.vx, this.vy, `${this.victim}_mapa`, standFrame('up')).setOrigin(0.5, 1).setScale(4);
    const seat = this.add.graphics();
    seat.fillStyle(0x8a2a2a).fillRect(0, this.vy - 70, 118, 90);
    seat.fillStyle(0xb23a3a).fillRect(0, this.vy - 78, 118, 12);
    L.add(seat);
    L.add(this.victimSpr);
    this.victimSpr.setDepth(1);
    // tu asiento (detrás del que te escondes) y tu cabeza
    this.meSpr = this.add.sprite(92, H + 40, `${this.me}_mapa`, standFrame('up')).setOrigin(0.5, 1).setScale(4);
    L.add(this.meSpr);
    const mySeat = this.add.graphics();
    mySeat.fillStyle(0x6e1f1f).fillRect(0, H - 46, 126, 46).fillRect(W - 100, H - 46, 100, 46);
    mySeat.fillStyle(0x9a3030).fillRect(0, H - 52, 126, 8).fillRect(W - 100, H - 52, 100, 8);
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
    this.winCapa.scroll((this.t / 1000) * this.G.vel.calle);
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
      v.x = this.vx + (Math.floor(this.t / 60) % 2 ? 2 : -2);
      if (this.vtimer <= 0) { this.vstate = 'look'; this.vtimer = 1150; v.x = this.vx; v.setFrame(standFrame('down')); this.seen = false; }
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
    const o = fitPic(this, this.meSpr.x - 10, H - 70, 'rondas/vaso_plastico', 14, 16).setDepth(5);
    this.tweens.add({ targets: o, angle: 360, duration: 330 });
    this.layers.guerra.add(o);
    sfx.type();
    this.tweens.add({
      targets: o, x: this.vx + Phaser.Math.Between(-10, 10), y: this.vy - 100, duration: 330, ease: 'Quad.out',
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
    const o = fitPic(this, this.vx, this.vy - 90, 'rondas/vaso_plastico', 18, 20).setDepth(5);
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
    this.setBraking(true);
    this.show('bus');
    this.bubbles.clear();
    this.hud2.setText('');
    this.updateHud();
    this.say('erika', this.F.erikaParadas[this.leg], { big: true, wait: 1700 });
    this.time.delayedCall(1800, () => this.startStop());
  }

  // La plaza es más grande que la pantalla (la cámara te sigue). Entre 3 y 5 del grupo se han bajado y están
  // repartidos, cada uno a lo suyo (sitios de falla.json > juego.bus.sitios). Al tocar a uno se pone en la fila
  // detrás de ti. La cuenta atrás va justa: los sitios se eligen para que el mejor recorrido para recogerlos a
  // todos y volver tarde entre balance.falla.paradaBanda segundos, y se da ese tiempo + paradaHolgura.
  startStop() {
    const B = this.B;
    this.phase = 'stop';
    this.bubbles.clear();
    this.show('stop');
    const L = this.layers.stop;
    L.removeAll(true);
    const PW = PLAZA.w, PH = PLAZA.h;
    const g = this.add.graphics();
    L.add(g);
    // el suelo de la plaza
    g.fillStyle(0x6c6470).fillRect(0, 0, PW, PH);
    for (let y = 0; y < PH; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < PW; x += 16) g.fillStyle(0x76707c).fillRect(x, y, 8, 8);
    g.fillStyle(0x4a4450).fillRect(0, 0, PW, 4).fillRect(0, 0, 4, PH).fillRect(PW - 4, 0, 4, PH);
    // la falla grande en el centro
    const { x: fx, y: fy } = PLAZA.falla;
    const k = 1.6;
    g.fillStyle(0x4a3a2a).fillRect(fx - 50 * k, fy + 20 * k, 100 * k, 14 * k);
    g.fillStyle(0xd94a8a).fillTriangle(fx - 46 * k, fy + 20 * k, fx + 46 * k, fy + 20 * k, fx, fy - 40 * k);
    g.fillStyle(0xffcf3f).fillCircle(fx, fy - 40 * k, 18 * k);
    g.fillStyle(0x3ab0d9).fillTriangle(fx - 30 * k, fy + 20 * k, fx - 6 * k, fy + 20 * k, fx - 22 * k, fy - 16 * k);
    g.fillStyle(0x7ad94a).fillTriangle(fx + 6 * k, fy + 20 * k, fx + 30 * k, fy + 20 * k, fx + 22 * k, fy - 12 * k);
    g.fillStyle(0xf4ead5).fillCircle(fx - 8 * k, fy - 44 * k, 3 * k).fillCircle(fx + 8 * k, fy - 44 * k, 3 * k);
    g.fillStyle(0x14101e).fillCircle(fx - 8 * k, fy - 44 * k, 1.5 * k).fillCircle(fx + 8 * k, fy - 44 * k, 1.5 * k);
    g.fillStyle(0xd93b3b).fillEllipse(fx, fy - 32 * k, 14 * k, 6 * k);
    g.lineStyle(1, 0xd8d2a8).strokeRect(PLAZA.box.x0 - 6, PLAZA.box.y0 - 6, PLAZA.box.x1 - PLAZA.box.x0 + 12, PLAZA.box.y1 - PLAZA.box.y0 + 12);
    this.fallaBox = PLAZA.box;
    this.drawProps(g);
    // abajo, la calle con el bus (la puerta, a la altura del morro), la parada y un semáforo
    const by = PH - 40;
    this.door = { ...PLAZA.door };
    const road = this.G.calle;
    g.fillStyle(0xb9a98f).fillRect(0, by + 2, PW, 8).fillStyle(0x4c4558).fillRect(0, by + 10, PW, road + 40);
    for (let x = 6; x < PW; x += 34) g.fillStyle(0xc9b7c8).fillRect(x, PH + road - 7, 18, 2);
    g.fillStyle(0x000000, 0.3).fillEllipse(this.door.x + 80 - this.G.puerta, PH + road - 10, 156, 10);
    const stop = pic(this, this.door.x - 130, by + 6, 'bus/parada_gente').setOrigin(0.5, 1);
    const light = pic(this, this.door.x + 150, by + 8, 'bus/semaforo_rojo').setOrigin(0.5, 1);
    this.stopBus = pic(this, this.door.x - this.G.puerta, PH + road - 8, 'rondas/bus_lado').setOrigin(0, 1);
    L.add([stop, light, this.stopBus]);
    const mark = this.add.graphics();
    mark.fillStyle(0x14101e).fillTriangle(this.door.x - 8, by - 18, this.door.x + 8, by - 18, this.door.x, by - 7);
    mark.fillStyle(0xffcf3f).fillTriangle(this.door.x - 6, by - 17, this.door.x + 6, by - 17, this.door.x, by - 9);
    // el felpudo delante de la puerta, y «SUBIR» cuando estás en ella
    const mat = this.add.image(this.door.x, by + 8, 'objetos/felpudo').setOrigin(0.5, 1).setScale(1.3);
    this.subirTag = addText(this, this.door.x, by - 48, data.modos.minis.busSubir, COLORS.acc).setOrigin(0.5, 1).setDepth(8500).setBackgroundColor('#14101e').setPadding(5, 4, 5, 3).setVisible(false);
    L.add([mark, mat, this.subirTag]);
    // Sara en la puerta, con la lista
    this.stopSprites = {};
    this.stopSprites.sara = this.add.sprite(this.door.x + 24, by - 2, 'sara_mapa', standFrame('down')).setOrigin(0.5, 1).setDepth(by);
    L.add(this.stopSprites.sara);
    // los que se han bajado, cada uno en su sitio
    const friends = this.aboard.filter((id) => id !== this.me);
    const [lo, hi] = B.paradaAmigos;
    const n = Math.min(friends.length, Phaser.Math.Between(lo, hi));
    const plan = planStop(n, this.J.sitios, B);
    this.outs = shuffle(friends).slice(0, n).map((id, i) => {
      const sp = plan.spots[i];
      const spr = this.add.sprite(sp.x, sp.y, `${id}_mapa`, standFrame(sp.dir || 'down')).setOrigin(0.5, 1).setDepth(sp.y);
      L.add(spr);
      const tag = this.add.image(sp.x, sp.y - 30, tinyText(this, charName(id))).setOrigin(0.5, 1).setDepth(8000);
      L.add(tag);
      this.stopSprites[id] = spr;
      return { id, spr, tag, spot: sp, got: false };
    });
    this.line = []; // la fila detrás de ti, en orden
    this.path = []; // tus últimas posiciones, para que la fila te siga
    this.stopMe = this.add.sprite(this.door.x, by - 6, `${this.me}_mapa`, standFrame('up')).setOrigin(0.5, 1);
    L.add(this.stopMe);
    this.pos = { x: this.door.x, y: by - 6 };
    this.dirMe = 'up';
    // flechas en el borde hacia los que faltan (y hacia el bus)
    this.arrows = this.add.graphics().setScrollFactor(0).setDepth(9400);
    const cam = this.cameras.main;
    cam.setScroll(this.camX(), this.camY());
    this.remaining = plan.secs * 1000;
    this.honked = false;
    this.t = 0;
    this.say(this.me, n ? fmt(this.J.bajan, { n, t: plan.secs }) : fmt(this.J.bajanNadie, { t: plan.secs }), { wait: 2600 });
    this.updateHud();
  }

  // decorado de los sitios: puestos, ninots, la charanga...
  drawProps(g) {
    const P = PLAZA.props;
    // churrería
    const c = P.churreria;
    g.fillStyle(0x14101e).fillRect(c.x - 34, c.y - 30, 68, 34);
    g.fillStyle(0xf4ead5).fillRect(c.x - 32, c.y - 28, 64, 30);
    for (let i = 0; i < 6; i++) g.fillStyle(0xd93b3b).fillRect(c.x - 32 + i * 11, c.y - 28, 6, 8);
    g.fillStyle(0xc98a3a).fillCircle(c.x - 14, c.y - 6, 4).fillCircle(c.x, c.y - 4, 4).fillCircle(c.x + 12, c.y - 7, 4);
    // puesto de petardos
    const p = P.petardos;
    g.fillStyle(0x14101e).fillRect(p.x - 30, p.y - 30, 60, 34);
    g.fillStyle(0x3d6fd6).fillRect(p.x - 28, p.y - 28, 56, 30);
    g.fillStyle(0xffcf3f).fillRect(p.x - 28, p.y - 28, 56, 6);
    for (let i = 0; i < 5; i++) g.fillStyle(0xd93b3b).fillRect(p.x - 22 + i * 10, p.y - 14, 4, 12);
    // la barra del casal
    const b = P.barra;
    this.layers.stop.add(pic(this, b.x, b.y + 4, 'rondas/barra', 0.88).setOrigin(0.5, 1));
    // ninots sueltos al lado de la falla
    P.ninots.forEach(([x, y], i) => {
      g.fillStyle(0x14101e).fillRect(x - 6, y - 22, 12, 22);
      g.fillStyle([0xffcf3f, 0x3ab0d9, 0xd94a8a][i % 3]).fillRect(x - 5, y - 21, 10, 13);
      g.fillStyle(0xf2c28b).fillCircle(x, y - 26, 6);
      g.fillStyle(0x14101e).fillCircle(x - 2, y - 27, 1).fillCircle(x + 2, y - 27, 1);
    });
    // la charanga
    P.charanga.forEach(([x, y], i) => {
      g.fillStyle(0x14101e).fillRect(x - 5, y - 20, 10, 20);
      g.fillStyle(0x2a4fa8).fillRect(x - 4, y - 19, 8, 12);
      g.fillStyle(0xf2c28b).fillCircle(x, y - 24, 5);
      g.fillStyle(0xffcf3f).fillRect(x + 4, y - 16, 8, 3).fillCircle(x + 13, y - 15, 3 + (i % 2));
    });
  }

  // la cámara te sigue a mano (con el lienzo ampliado, el seguimiento de Phaser no centra bien). Por debajo
  // de la plaza se ve la calle con el bus
  camX() { return Phaser.Math.Clamp(this.pos.x - W / 2, 0, PLAZA.w - W); }
  camY() { return Phaser.Math.Clamp(this.pos.y - 16 - H / 2, 0, PLAZA.h + this.G.calle - H); }

  near(p, d = 18) { return p && Math.abs(this.pos.x - p.x) < d && Math.abs(this.pos.y - p.y) < d; }

  updateStop(delta) {
    if (this.dialogOpen()) return;
    this.t += delta;
    this.remaining -= delta;
    const secs = Math.max(0, Math.ceil(this.remaining / 1000));
    this.hud2.setX(W - 30).setText(`${fmt(this.J.fila, { n: this.line.length, t: this.outs.length })}  ${secs} s`).setColor(secs <= this.B.pitaQuedan ? '#ff5a5a' : COLORS.ink);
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
    const sp = this.B.paradaVelocidad * delta / 1000;
    if (dir) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      const nx = Phaser.Math.Clamp(this.pos.x + d[0] * sp, 10, PLAZA.w - 10);
      const ny = Phaser.Math.Clamp(this.pos.y + d[1] * sp, 44, PLAZA.h - 46);
      const fb = this.fallaBox;
      if (!(nx > fb.x0 && nx < fb.x1 && ny > fb.y0 && ny < fb.y1)) {
        const moved = Math.hypot(nx - this.pos.x, ny - this.pos.y);
        this.pos.x = nx; this.pos.y = ny;
        if (moved > 0) this.path.unshift({ x: nx, y: ny, dir });
        if (this.path.length > 600) this.path.length = 600;
      }
      if (this.dirMe !== dir || !this.stopMe.anims.isPlaying) this.stopMe.play(`${this.me}_andar_${dir}`, true);
      this.dirMe = dir;
    } else {
      this.stopMe.stop().setFrame(standFrame(this.dirMe));
    }
    this.stopMe.setPosition(Math.round(this.pos.x), Math.round(this.pos.y));
    this.stopMe.setDepth(this.pos.y);
    const cam = this.cameras.main;
    cam.setScroll(Phaser.Math.Linear(cam.scrollX, this.camX(), 0.2), Phaser.Math.Linear(cam.scrollY, this.camY(), 0.2));
    // tocar a uno: a la fila
    this.outs.forEach((o) => {
      if (o.got || !this.near({ x: o.spr.x, y: o.spr.y }, 14)) return;
      o.got = true;
      o.tag.destroy();
      this.line.push(o);
      sfx.confirm();
      this.say(o.id, pick(this.J.sitios[o.spot.kind].voy));
    });
    // la fila te sigue por donde has pasado
    const GAP = 7; // pasos del camino entre uno y otro (unos 14 px)
    this.line.forEach((o, i) => {
      const p = this.path[Math.min(this.path.length - 1, (i + 1) * GAP)];
      if (!p) return;
      const moving = !!dir;
      o.spr.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y);
      if (moving) { if (!o.spr.anims.isPlaying || o.dir !== p.dir) o.spr.play(`${o.id}_andar_${p.dir}`, true); }
      else o.spr.stop().setFrame(standFrame(p.dir));
      o.dir = p.dir;
    });
    this.drawArrows();
    this.subirTag.setVisible(this.near(this.door, 14));
    if (this.near(this.door, 14) && (input.a || this.dirMe === 'down')) { input.consume(); this.board(); }
  }

  // flechas en el borde de la pantalla hacia los que siguen en su sitio, y hacia la puerta si llevas a alguien
  drawArrows() {
    const a = this.arrows.clear();
    const cam = this.cameras.main;
    const targets = this.outs.filter((o) => !o.got).map((o) => ({ x: o.spr.x, y: o.spr.y - 12, c: 0xffcf3f }));
    targets.push({ x: this.door.x, y: this.door.y, c: 0x5ad45a });
    targets.forEach(({ x, y, c }) => {
      const sx = x - cam.scrollX, sy = y - cam.scrollY;
      if (sx > 6 && sx < W - 6 && sy > 18 && sy < H - 6) return;
      const cx = Phaser.Math.Clamp(sx, 10, W - 10), cy = Phaser.Math.Clamp(sy, 24, H - 10);
      const ang = Math.atan2(sy - cy, sx - cx) || Math.atan2(sy - H / 2, sx - W / 2);
      const p = (r, t) => [cx + Math.cos(ang + t) * r, cy + Math.sin(ang + t) * r];
      const [x1, y1] = p(7, 0), [x2, y2] = p(6, 2.4), [x3, y3] = p(6, -2.4);
      a.fillStyle(0x14101e).fillTriangle(x1 + 1, y1 + 1, x2 + 1, y2 + 1, x3 + 1, y3 + 1);
      a.fillStyle(c).fillTriangle(x1, y1, x2, y2, x3, y3);
    });
  }

  board() {
    if (this.phase !== 'stop') return;
    this.phase = 'boarding';
    this.res.paradas++;
    this.arrows.clear();
    const missing = this.outs.filter((o) => !o.got).map((o) => o.id);
    this.res.recogidos += this.line.length;
    if (this.outs.length && !missing.length) this.res.todos++;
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
    missing.forEach((id) => this.say('sara', fmt(this.J.tierra, { name: charName(id) }), { wait: 1300 }));
    sfx.page();
    this.time.delayedCall(1600 + missing.length * 1300, () => {
      this.leaveStop();
      this.bubbles.clear();
      this.leg++;
      this.startRide();
    });
  }

  // vuelta a la cámara fija del bus
  leaveStop() {
    const cam = this.cameras.main;
    cam.setScroll(0, 0);
    this.arrows?.clear();
  }

  leftBehind() {
    this.phase = 'left';
    this.arrows?.clear();
    this.bubbles.clear();
    this.res.leftIdx = this.leg;
    this.stopMe.stop();
    sfx.bump();
    // el bus se va sin vosotros: se le ve por detrás, alejándose
    this.show('bus');
    this.cameras.main.setScroll(0, 0);
    const L = this.layers.bus;
    L.removeAll(true);
    const hor = Math.round(H * 0.36); // el horizonte
    L.add(this.add.rectangle(0, 0, W, hor + 2, 0x3c1754).setOrigin(0, 0));
    const far = new Capa(this, 'bus/bus_fondo_lejano', 0, 0.9, L);
    far.each((im) => im.setY(hor - far.h + 2));
    const g = this.add.graphics();
    g.fillStyle(0xb9a98f).fillRect(0, hor, W, H - hor);
    g.fillStyle(0x4c4558).fillPoints([{ x: W / 2 - 14, y: hor }, { x: W / 2 + 14, y: hor }, { x: W + 60, y: H }, { x: -60, y: H }], true);
    for (let i = 0; i < 6; i++) {
      const a = hor + (H - hor) * (i / 6) ** 2 + 2, b = a + 3 + i * 5, w = 0.6 + i * 0.7;
      g.fillStyle(0xf4ead5).fillPoints([{ x: W / 2 - w, y: a }, { x: W / 2 + w, y: a }, { x: W / 2 + w * 1.4, y: b }, { x: W / 2 - w * 1.4, y: b }], true);
    }
    const back = pic(this, W / 2, H * 0.72, 'rondas/bus_detras', 1.6).setOrigin(0.5, 1);
    L.add([g, back]);
    this.tweens.add({ targets: back, scale: 0.16, y: hor + 8, duration: 4200, ease: 'Cubic.out' });
    openDialog(this, [...paginas(frase('bus:perdido', { hay: this.aboard, vars: { t: this.aboard.length } })), ...this.J.andando], () => this.finish());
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
    if (!this.dialogOpen()) {
      if (this.pausa.update()) return;
      // en la guerra, B es esconderse: ahí, Esc o el botón de pausa
      if (input.b && (this.phase === 'ride' || this.phase === 'stop')) { this.pausa.open(); return; }
    }
    this.bubbles.update(time);
    if ((this.phase === 'ride' && !this.dialogOpen()) || this.phase === 'arriving') this.updateStreet(delta);
    if (this.phase === 'ride') this.updateRide(delta);
    else if (this.phase === 'guerra') this.updateGuerra(delta);
    else if (this.phase === 'stop') this.updateStop(delta);
  }
}

