import Phaser from 'phaser';
import { data } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';

// La caravana (docs/historia.md, viaje de ida y vuelta): autopista vista desde arriba. Llevas tu coche
// entre los otros dos de la caravana: sin separarte demasiado del de delante, adelantando camiones y
// aguantando el tráfico. Tramos con paradas, peajes (hay que frenar) y la rotonda de Zaragoza (hay que
// estar en el carril de la salida buena). La hora de llegada sale de lo bien que vayas.
// init({ cfg, textos, miCoche, onEnd }) → onEnd({ ok, juntos, llegada, tareas, foto, score })

const LANES = 3, LW = 38;
const ROAD_X = (W - LANES * LW) / 2;
const laneX = (l) => ROAD_X + LW * l + LW / 2;
const COLORS_CAR = { joseja: 0x3d6fd6, juan: 0xd93b3b, gregor: 0xf4f4f8 };
const BASE = 150; // px/s a velocidad normal
const FAR = 170; // más de esto con el de delante = separados
const clock = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const hhmm = (m) => { m = Math.round(m); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export default class CaravanaScene extends Phaser.Scene {
  constructor() { super('Caravana'); }

  init({ cfg, textos, miCoche, onEnd }) {
    Object.assign(this, { cfg, X: textos, onEnd });
    const ids = ['joseja', 'juan', 'gregor'];
    this.mine = ids.includes(miCoche) ? miCoche : 'juan';
    this.lead = ids.find((i) => i !== this.mine && i !== 'gregor') || 'joseja';
    this.tail = ids.find((i) => i !== this.mine && i !== this.lead);
  }

  create() {
    // Phaser reutiliza la escena: hay que limpiar lo que quedó de la partida anterior
    this.over = false; this.paused = false; this.waitA = false;
    this.cameras.main.setBackgroundColor('#4f8a3a');
    this.road = this.add.graphics();
    this.cars = this.add.graphics().setDepth(5);
    this.fx = this.add.graphics().setDepth(6);
    const X = this.X;
    this.add.rectangle(0, 0, W, 30, 0x14101e, 0.9).setOrigin(0).setDepth(20);
    this.hud = addText(this, 4, 3, '', COLORS.acc).setDepth(21);
    this.hudR = addText(this, W - 4, 3, '', COLORS.ink).setOrigin(1, 0).setDepth(21);
    this.hud2 = addText(this, 4, 15, '', COLORS.soft).setDepth(21);
    this.together = addText(this, W - 4, 15, '', '#5ad45a').setOrigin(1, 0).setDepth(21);
    this.bubble = addText(this, W / 2, 36, '', COLORS.ink).setOrigin(0.5, 0).setDepth(22).setWordWrapWidth(W - 20, true).setAlign('center').setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2).setVisible(false);
    this.sign = addText(this, W / 2, 70, '', COLORS.ink).setOrigin(0.5, 0).setDepth(22).setBackgroundColor('#2a7a3a').setPadding(6, 4, 6, 4).setVisible(false);
    this.help = addText(this, W / 2, H - 12, X.ayuda, COLORS.ink).setOrigin(0.5, 0).setDepth(21).setBackgroundColor('#14101e');
    this.py = Math.round(H * 0.7);
    Object.assign(this, {
      tramo: -1, t: 0, scroll: 0, lane: 1, x: laneX(1), speed: 1, gap: 90, leadLane: 1, leadX: laneX(1),
      traffic: [], spawnT: 0, sepT: 0, totT: 0, choques: 0, penal: 0, cool: 0, events: [], rotondaOk: true, tareas: [], fotoOk: false,
    });
    this.nextTramo();
  }

  say(text) {
    this.bubble.setText(text).setVisible(true);
    this.bubbleT = 2.6;
  }

  dialog(pages, cb) {
    this.paused = true;
    openDialog(this, pages, () => { input.consume(); this.paused = false; cb(); });
  }

  nextTramo() {
    this.tramo++;
    const tr = this.cfg.tramos[this.tramo];
    if (!tr) { this.finish(); return; }
    if (tr.parada) {
      const pages = [...tr.pages];
      const juntos = this.pct();
      if (tr.foto && juntos >= 70) this.fotoOk = tr.foto;
      if (tr.tarea) this.tareas.push(tr.tarea);
      this.dialog(pages, () => this.nextTramo());
      return;
    }
    this.cur = tr;
    this.t = 0;
    this.events = [];
    (tr.dice || []).forEach(([at, who, txt]) => this.events.push({ at, kind: 'say', txt: who ? `${who}: ${txt}` : txt }));
    if (tr.peaje != null) this.events.push({ at: tr.peaje, kind: 'peajeSign' }, { at: tr.peaje + 0.08, kind: 'peaje' });
    if (tr.rotonda) this.events.push({ at: tr.rotonda.at - 0.16, kind: 'rotSign', r: tr.rotonda }, { at: tr.rotonda.at, kind: 'rotonda', r: tr.rotonda });
    this.events.sort((a, b) => a.at - b.at);
  }

  pct() { return this.totT ? Math.round(100 * (1 - this.sepT / this.totT)) : 100; }

  arrival() { return clock(this.cfg.salida) + this.cfg.minBase + this.penal; }

  fire(e) {
    const X = this.X;
    if (e.kind === 'say') this.say(e.txt);
    if (e.kind === 'peajeSign') { this.sign.setText('PEAJE').setBackgroundColor('#3a5ab0').setVisible(true); this.signT = 2.2; }
    if (e.kind === 'peaje') {
      this.toll = 1; // la barrera pasa por la pantalla
      this.say(X.peaje);
      if (!this.tareas.includes('peajes')) this.tareas.push('peajes');
    }
    if (e.kind === 'rotSign') { this.sign.setText(`ZARAGOZA  ${fmt(X.salidaCartel, { n: e.r.salida })}`).setBackgroundColor('#2a7a3a').setVisible(true); this.signT = 3.2; this.exits = e.r; }
    if (e.kind === 'rotonda') {
      const ok = this.lane === e.r.salida - 1;
      this.rotondaOk = ok;
      if (ok) { this.say(X.rotondaBien); sfx.confirm(); this.tareas.push('rotonda'); } else { this.say(X.rotondaMal); sfx.bump(); this.penal += this.cfg.penal.rotonda; this.cameras.main.shake(250, 0.006); }
      this.exits = null;
    }
  }

  // ---------- bucle ----------

  update(time, delta) {
    // el resultado se cierra con A
    if (this.waitA) { this.draw(); if (input.a) { input.consume(); this.waitA = false; const cb = this.onEnd; this.scene.stop(); cb(this.result); } return; }
    if (this.paused || this.over || !this.cur) { this.draw(); return; }
    const dt = Math.min(0.05, delta / 1000);
    const tr = this.cur;
    this.t += dt;
    const frac = this.t / tr.seg;
    while (this.events.length && this.events[0].at <= frac) this.fire(this.events.shift());
    // mandos
    if (input.dir === 'left' && this.lane > 0) { this.lane--; sfx.cursor(); }
    if (input.dir === 'right' && this.lane < LANES - 1) { this.lane++; sfx.cursor(); }
    const target = input.held.up ? 1.3 : input.held.down ? 0.55 : 1;
    this.speed += (target - this.speed) * Math.min(1, dt * 2.2);
    this.x += (laneX(this.lane) - this.x) * Math.min(1, dt * 9);
    // el de delante: va a su ritmo y cambia de carril si le tapan
    const leadSpeed = 1 + 0.18 * Math.sin(this.t * 0.7 + this.tramo) + 0.08 * Math.sin(this.t * 2.3);
    const blocked = this.traffic.find((c) => c.lane === this.leadLane && c.y < this.py - this.gap && c.y > this.py - this.gap - 70);
    if (blocked) { const free = [0, 1, 2].filter((l) => l !== this.leadLane && !this.traffic.some((c) => c.lane === l && Math.abs(c.y - (this.py - this.gap)) < 60)); if (free.length) this.leadLane = free[0]; }
    this.leadX += (laneX(this.leadLane) - this.leadX) * Math.min(1, dt * 5);
    this.gap += (leadSpeed - this.speed) * BASE * dt;
    this.gap = Phaser.Math.Clamp(this.gap, -60, 320);
    this.totT += dt;
    const sep = this.gap > FAR || this.gap < -40;
    if (sep) { this.sepT += dt; this.penal += this.cfg.penal.separado * dt; }
    this.together.setText(sep ? this.X.separados : this.X.junto).setColor(sep ? '#ff6b6b' : '#5ad45a');
    // tráfico (camiones lentos y coches)
    this.scroll += this.speed * BASE * dt;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.75 + Math.random() * 0.7;
      const lane = Math.floor(Math.random() * LANES);
      if (!this.traffic.some((c) => c.lane === lane && c.y < 40)) {
        const truck = Math.random() < 0.55;
        this.traffic.push({ lane, y: -60, v: truck ? 0.55 : 0.8 + Math.random() * 0.2, truck, col: truck ? [0xe8e0d0, 0xd9643a, 0x5a7ab0][Math.floor(Math.random() * 3)] : [0x8a8a92, 0x2a2a2a, 0x6a9a5a, 0xd0a040][Math.floor(Math.random() * 4)] });
      }
    }
    this.cool = Math.max(0, this.cool - dt);
    this.traffic.forEach((c) => {
      c.y += (this.speed - c.v) * BASE * dt;
      const h = c.truck ? 46 : 24;
      if (this.cool <= 0 && Math.abs(laneX(c.lane) - this.x) < 18 && Math.abs(c.y - this.py) < (h + 24) / 2) {
        this.cool = 1.2; this.choques++; this.penal += this.cfg.penal.choque;
        this.speed = 0.4; sfx.bump(); this.cameras.main.shake(180, 0.01);
        this.say(this.X.choque);
        c.y -= 30;
      }
    });
    this.traffic = this.traffic.filter((c) => c.y < H + 80 && c.y > -200);
    // el peaje: si pasas lanzado, golpe
    if (this.toll != null) {
      this.toll += dt;
      if (this.toll > 1.6 && !this.tollChecked) {
        this.tollChecked = true;
        if (this.speed > 0.85) { this.choques++; this.penal += this.cfg.penal.choque; sfx.bump(); this.say('¡Frena en el peaje!'); } else sfx.confirm();
      }
      if (this.toll > 2.6) { this.toll = null; this.tollChecked = false; }
    }
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.setVisible(false); }
    if (this.signT > 0) { this.signT -= dt; if (this.signT <= 0) this.sign.setVisible(false); }
    // HUD
    const km = Math.round(this.cfg.km * ((this.tramoDone() + Math.min(1, frac)) / this.nTramos()));
    this.hud.setText(fmt(this.X.km, { n: km }));
    this.hudR.setText(fmt(this.X.hora, { h: hhmm(this.arrival()) })).setColor(this.arrival() > clock(this.cfg.objetivo) ? '#ff6b6b' : COLORS.ink);
    this.hud2.setText(`${this.pct()}%`);
    if (frac >= 1) { this.cur = null; this.traffic = []; this.nextTramo(); }
    this.draw();
  }

  nTramos() { return this.cfg.tramos.filter((t) => !t.parada).length; }

  tramoDone() { return this.cfg.tramos.slice(0, this.tramo).filter((t) => !t.parada).length; }

  // ---------- pintar ----------

  draw() {
    const g = this.road.clear();
    g.fillStyle(0x3a3a46).fillRect(ROAD_X - 6, 0, LANES * LW + 12, H);
    g.fillStyle(0xd8d2a8).fillRect(ROAD_X - 4, 0, 2, H).fillRect(ROAD_X + LANES * LW + 2, 0, 2, H);
    const off = this.scroll % 32;
    for (let l = 1; l < LANES; l++) for (let y = -32 + off; y < H; y += 32) g.fillStyle(0xf4f4f8).fillRect(ROAD_X + l * LW - 1, y, 2, 14);
    // árboles a los lados
    for (let y = -40 + (this.scroll * 0.9) % 60; y < H; y += 60) { g.fillStyle(0x2f6b2c).fillCircle(ROAD_X - 30, y, 9).fillCircle(ROAD_X + LANES * LW + 30, y + 30, 9); }
    // salidas de la rotonda marcadas en el suelo
    if (this.exits) for (let l = 0; l < LANES; l++) { g.fillStyle(l === this.exits.salida - 1 ? 0x2a7a3a : 0x6a6a72).fillRect(laneX(l) - 10, 40, 20, 12); }
    if (this.exits) this.exitLabels(true); else this.exitLabels(false);
    // la barrera del peaje
    if (this.toll != null) { const y = -40 + (this.toll / 1.6) * (this.py + 40); g.fillStyle(0x3a5ab0).fillRect(ROAD_X - 8, y - 6, LANES * LW + 16, 6); for (let l = 0; l < LANES; l++) g.fillStyle(0xd93b3b).fillRect(laneX(l) - 12, y, 24, 3); }
    const c = this.cars.clear();
    this.traffic.forEach((t) => this.car(c, laneX(t.lane), t.y, t.col, t.truck));
    this.car(c, this.leadX, this.py - this.gap, COLORS_CAR[this.lead]);
    this.car(c, this.x, this.py, COLORS_CAR[this.mine], false, true);
    this.car(c, this.x * 0.3 + laneX(this.lane) * 0.7, this.py + 52, COLORS_CAR[this.tail]);
  }

  exitLabels(on) {
    if (!this.exitTexts) this.exitTexts = [0, 1, 2].map((l) => addText(this, laneX(l), 42, String(l + 1), COLORS.ink).setOrigin(0.5, 0).setDepth(4));
    this.exitTexts.forEach((t) => t.setVisible(on));
  }

  car(g, x, y, col, truck = false, me = false) {
    const w = truck ? 20 : 16, h = truck ? 46 : 26;
    g.fillStyle(0x14101e).fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
    g.fillStyle(col).fillRect(x - w / 2, y - h / 2, w, h);
    if (truck) { g.fillStyle(0x5a5a62).fillRect(x - w / 2, y - h / 2, w, 10); g.fillStyle(0x9ac8e8).fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, 3); }
    else { g.fillStyle(0x9ac8e8).fillRect(x - w / 2 + 2, y - h / 2 + 5, w - 4, 5).fillRect(x - w / 2 + 2, y + h / 2 - 8, w - 4, 3); }
    if (me) { g.fillStyle(0xffcf3f).fillTriangle(x - 4, y + h / 2 + 4, x + 4, y + h / 2 + 4, x, y + h / 2 + 1); }
  }

  finish() {
    this.over = true;
    const X = this.X, cfg = this.cfg;
    const llegada = this.arrival();
    const ok = llegada <= clock(cfg.objetivo);
    const juntos = this.pct();
    const score = Math.max(0, juntos + Math.max(0, Math.min(60, clock(cfg.objetivo) - llegada)) - this.choques * 5);
    const lines = [fmt(X.llegada, { h: hhmm(llegada) }), ok ? fmt(X.aTiempo, { x: cfg.lugar }) : fmt(X.tarde, { x: cfg.lugar }), fmt(X.juntos, { n: juntos })];
    if (ok) this.tareas.push('camperu');
    addBox(this, 16, H / 2 - 44, W - 32, 88).setDepth(30);
    addText(this, W / 2, H / 2 - 34, [...lines, '', 'A'].join('\n'), ok ? COLORS.acc : COLORS.ink).setOrigin(0.5, 0).setDepth(31).setAlign('center').setWordWrapWidth(W - 48, true);
    if (ok) sfx.fanfare(); else sfx.page();
    this.result = { ok, juntos, llegada, tareas: this.tareas, foto: this.fotoOk, score, lines };
    this.waitA = true;
  }
}
