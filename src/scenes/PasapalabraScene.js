import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx, beep } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { comenta, V } from '../systems/vida.js';
import { W, H, addText, addBox, COLORS, FONT } from '../systems/dialog.js';
import { fitTo, hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { Pausa } from '../systems/pausa.js';
import { standFrame } from './BootScene.js';
import { makeRosco, nextPending, isRight } from '../systems/pasapalabra.js';

// Pasapalabra (docs/minijuegos.md, sección 5). Arriba el rosco con las 23 letras (azul pendiente, verde acierto,
// rojo fallo, la actual resaltada) y en el centro el tiempo, los aciertos y los fallos. Debajo, "EMPIEZA POR X" /
// "CONTIENE LA X" y la pista. Abajo, la caja de texto (un <input> HTML encima del canvas, para que salga el
// teclado del móvil) y los botones RESPONDER y PASAPALABRA. Enter o A responden; B, Esc o el botón de pausa abren el menú.
// Las preguntas están en pasapalabra.json y los textos en minijuegos.json > pasapalabra.
// init({ me, onEnd }) → onEnd({ kind: 'max', value: aciertos + segundos sobrantes / 1000, lines })

const TOTAL = data.pasapalabra.segundos;
const REVEAL = 1.5; // segundos con el reloj parado enseñando la buena tras un fallo
const BURBUJA = { pendiente: 'azul', acierto: 'verde', fallo: 'roja' };

export default class PasapalabraScene extends Phaser.Scene {
  constructor() { super('Pasapalabra'); }

  init({ me, onEnd, onExit }) {
    this.onExit = onExit;
    this.me = me;
    this.onEnd = onEnd;
  }

  preload() { loadMini(this, 'pasapalabra'); }

  create() {
    hiRes(this);
    this.T = data.minijuegos.pasapalabra;
    this.rosco = makeRosco(data.pasapalabra);
    this.cur = 0;
    this.left = TOTAL;
    this.hold = 0; // reloj parado (tras un fallo)
    this.phase = 'intro'; // intro | play | reveal | end
    this.cameras.main.setBackgroundColor('#1a1230');
    this.layout();
    this.buildStudio();
    this.g = this.add.graphics().setDepth(3);
    this.fx = this.add.graphics().setDepth(50);
    // las letras del rosco
    this.letters = this.rosco.map((q, i) => {
      const a = -Math.PI / 2 + (i / this.rosco.length) * Math.PI * 2;
      const x = Math.round(this.cx + Math.cos(a) * this.R), y = Math.round(this.cy + Math.sin(a) * this.R);
      const b = pic(this, x, y, 'pasapalabra/burbuja_azul').setDepth(4);
      const t = addText(this, x, y + 1, q.letra, '#ffffff').setOrigin(0.5).setDepth(5);
      return { x, y, t, b };
    });
    // el centro: quien concursa, el tiempo, aciertos y fallos
    const up = this.rich ? 34 : 10;
    this.add.sprite(this.cx, this.cy - up + (this.rich ? 4 : 0), `${this.me}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(this.rich ? 1.6 : 1).setDepth(5);
    if (this.rich) {
      pic(this, this.cx, this.cy - 4, 'pasapalabra/atril', 1).setOrigin(0.5, 1).setDepth(5);
      fitTo(pic(this, this.cx - 24, this.cy + 26, 'pasapalabra/reloj'), 26, 26).setDepth(5);
    }
    this.oy = this.rich ? 14 : 0; // lo que baja el resto con el atril
    addText(this, this.cx, this.cy - (this.rich ? 0 : 8), charName(this.me), COLORS.soft).setOrigin(0.5, 0).setDepth(5);
    this.clock = addText(this, this.cx + (this.rich ? 16 : 0), this.cy + 4 + this.oy, '', COLORS.acc, 16).setOrigin(0.5, 0).setDepth(5);
    this.okT = addText(this, this.cx - 6, this.cy + 24 + this.oy * 1.6, '', '#5ad45a').setOrigin(1, 0).setDepth(5);
    this.koT = addText(this, this.cx + 6, this.cy + 24 + this.oy * 1.6, '', '#ff6b6b').setOrigin(0, 0).setDepth(5);
    if (!this.rich) this.oy = 0;
    // la pregunta
    this.kind = addText(this, W / 2, this.qY, '', COLORS.acc).setOrigin(0.5, 0);
    this.clue = addText(this, W / 2, this.qY + 11, '', COLORS.ink).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 16, true);
    this.msg = addText(this, W / 2, this.msgY, '', '#ffffff').setOrigin(0.5, 0).setDepth(20).setAlign('center').setWordWrapWidth(W - 16, true);
    // la caja de texto y los botones
    this.makeInput();
    this.btns = [
      { id: 'responder', x: 6, w: W / 2 - 9, color: 0x3a9b3a },
      { id: 'pasapalabra', x: W / 2 + 3, w: W / 2 - 9, color: 0x3d6fd6 },
    ].map((b) => ({ ...b, y: this.btnY, h: 22, label: addText(this, b.x + (W / 2 - 9) / 2, this.btnY + 7, this.T[b.id], '#ffffff').setOrigin(0.5, 0).setDepth(6) }));
    // el pulsador, en el botón de responder
    this.push = fitTo(pic(this, 20, this.btnY + 10, 'pasapalabra/pulsador'), 22, 16).setDepth(6);
    this.onTap = (e) => this.tap(e);
    this.game.canvas.addEventListener('pointerdown', this.onTap);
    this.events.once('shutdown', () => this.cleanup());
    // con la pausa abierta la caja de texto se quita (y con ella el teclado del móvil)
    this.pausa = new Pausa(this, {
      boton: { x: W - 26, y: 6 }, salir: () => { this.scene.stop(); this.onExit?.(); },
      alCambiar: (abierta) => {
        if (!this.el) return;
        // con la pausa abierta, la caja no escucha: la Z y la X son A y B. Y al cerrarla, la tecla que la ha cerrado no escribe
        this.el.blur();
        this.el.disabled = true;
        this.placeInput();
        if (abierta) return;
        this.time.delayedCall(180, () => {
          if (!this.el || this.pausa.isOpen) return;
          this.el.disabled = false;
          if (this.phase === 'play' && !window.matchMedia('(pointer: coarse)').matches) this.el.focus();
        });
      },
    });
    // la intro
    this.card = [
      // debajo del rosco (que se ve entero), en el sitio de la pregunta y los botones
      addBox(this, 4, this.qY, W - 8, H - this.qY - 4).setDepth(60),
      addText(this, W / 2, this.qY + 8, this.T.titulo, COLORS.acc).setOrigin(0.5, 0).setDepth(61),
      addText(this, W / 2, this.qY + 22, fmt(this.T.intro, { t: TOTAL }), COLORS.ink).setOrigin(0.5, 0).setDepth(61).setAlign('center').setWordWrapWidth(W - 28, true).setLineSpacing(2),
      addText(this, W / 2, H - 18, this.T.empezar, COLORS.acc).setOrigin(0.5, 0).setDepth(61),
    ];
    this.draw(); // la primera pista no sale hasta que empieza
  }

  // el plató: el círculo de la pantalla queda dentro del rosco, apagado para que se lea lo de encima
  buildStudio() {
    const G = this.G = data.graficos.pasapalabra;
    const [px, py, pr] = G.pantalla;
    const s = Math.max(1, (this.R - 13) / pr);
    pic(this, this.cx - px * s, this.cy - py * s, 'pasapalabra/estudio', s).setOrigin(0, 0);
    this.add.circle(this.cx, this.cy, pr * s + 4, 0x16245c, 0.93);
    this.add.circle(this.cx, this.cy - pr * s * 0.25, pr * s * 0.62, 0x2a4aa8, 0.35);
    this.rich = this.R >= G.radioRico; // sitio de sobra en el centro (móvil): atril y reloj
    const y = this.qY - 14;
    this.add.rectangle(0, y, W, H - y, 0x14101e, 0.88).setOrigin(0);
  }

  // dónde va cada cosa según el alto de la pantalla (el 70% de arriba en el móvil)
  layout() {
    this.btnY = H - 28;
    this.boxY = H - 54;
    // el rosco deja sitio debajo para "EMPIEZA POR X" y 2 líneas de pista antes de la caja
    this.R = Math.max(52, Math.min(W * 0.4, (this.boxY - 74) / 2));
    this.cy = 8 + this.R + 8;
    this.cx = W / 2;
    this.qY = this.cy + this.R + 12;
    this.msgY = this.boxY - 14;
  }

  // ---------- la caja de texto (HTML encima del canvas) ----------

  makeInput() {
    const el = document.createElement('input');
    Object.assign(el, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: this.T.placeholder });
    el.setAttribute('autocapitalize', 'characters');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('enterkeyhint', 'send');
    el.setAttribute('aria-label', this.T.placeholder);
    Object.assign(el.style, {
      position: 'absolute', zIndex: 20, boxSizing: 'border-box', margin: 0, padding: '0 8px',
      border: '3px solid #14101e', borderRadius: '3px', background: '#f4ead5', color: '#14101e',
      fontFamily: FONT, fontSize: '16px', outline: 'none', textTransform: 'uppercase', display: 'none',
      // el body lleva user-select: none y en iOS eso impide escribir en la caja: aquí se vuelve a permitir
      userSelect: 'text', webkitUserSelect: 'text', touchAction: 'manipulation', pointerEvents: 'auto',
    });
    // una tecla que ya venía apretada de antes (de un menú) tampoco escribe
    const apretadas = new Set();
    el.addEventListener('keyup', (e) => apretadas.delete(e.code));
    el.addEventListener('keydown', (e) => {
      if (e.repeat && !apretadas.has(e.code)) { e.preventDefault(); return; }
      apretadas.add(e.code);
      if (e.key === 'Enter') { e.preventDefault(); this.answer(); }
      if (e.key === 'Escape') { e.preventDefault(); if (this.phase !== 'end') this.pausa.open(); }
    });
    // tocar la caja no es "tocar la pantalla" (no responde)
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    // iOS solo saca el teclado si el foco se pide dentro del propio toque
    el.addEventListener('touchend', () => { if (document.activeElement !== el) el.focus(); });
    // va dentro del contenedor del canvas: así, cuando iOS mueve la página al sacar el teclado, la caja se mueve con el juego
    const box = this.game.canvas.parentElement;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    box.appendChild(el);
    this.el = el;
    this.placeInput();
  }

  // la caja sigue al canvas (cambia al girar el móvil o al salir el teclado)
  placeInput() {
    const c = this.game.canvas;
    const k = c.getBoundingClientRect().width / W;
    const s = this.el.style;
    s.left = `${Math.round(c.offsetLeft + 6 * k)}px`;
    s.top = `${Math.round(c.offsetTop + this.boxY * k)}px`;
    s.width = `${Math.round((W - 12) * k)}px`;
    s.height = `${Math.max(30, Math.round(22 * k))}px`;
    s.display = (this.phase === 'play' || this.phase === 'reveal') && !this.pausa?.isOpen ? 'block' : 'none';
  }

  cleanup() {
    this.game.canvas.removeEventListener('pointerdown', this.onTap);
    this.el?.remove();
    this.el = null;
  }

  // toques en el canvas: los botones RESPONDER y PASAPALABRA (cualquier otro toque no hace nada)
  tap(e) {
    if (this.phase !== 'play' || this.pausa.isOpen) return;
    const r = this.game.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
    const b = this.btns.find((o) => x >= o.x && x <= o.x + o.w && y >= o.y - 4 && y <= o.y + o.h + 4);
    if (!b) return;
    const typing = document.activeElement === this.el;
    e.preventDefault(); // que no se vaya el foco de la caja (y no se esconda el teclado)
    if (b.id === 'responder') this.answer(); else this.pass();
    if (typing) this.el?.focus();
  }

  // ---------- jugar ----------

  start() {
    this.card.forEach((o) => o.destroy());
    this.card = null;
    this.phase = 'play';
    this.showQuestion();
    this.placeInput();
    // en el ordenador se escribe directamente; en el móvil, el teclado sale al tocar la caja
    if (!window.matchMedia('(pointer: coarse)').matches) this.el.focus();
    beep(660, 0.06); this.time.delayedCall(90, () => beep(990, 0.08));
  }

  showQuestion() {
    const q = this.rosco[this.cur];
    this.kind.setText(fmt(q.tipo === 'contiene' ? this.T.contiene : this.T.empieza, { x: q.letra }));
    this.clue.setText(q.pista);
  }

  say(text, color) {
    this.msg.setText(text).setColor(color).setAlpha(1);
    // si ocupa varias líneas, crece hacia arriba, con fondo para que se lea sobre la pregunta
    const varias = this.msg.height > 16;
    this.msg.setBackgroundColor(varias ? '#14101e' : null).setY(varias ? this.boxY - this.msg.height - 3 : this.msgY);
    this.tweens.killTweensOf(this.msg);
    this.tweens.add({ targets: this.msg, alpha: 0, delay: 1100, duration: 300 });
  }

  answer() {
    if (this.phase !== 'play') return;
    const q = this.rosco[this.cur];
    const txt = this.el.value.trim();
    if (!txt) { this.pass(); return; }
    this.el.value = '';
    if (isRight(txt, q.respuestas, q)) {
      q.estado = 'acierto';
      this.say(this.T.correcto, '#5ad45a');
      beep(784, 0.06); this.time.delayedCall(80, () => beep(1175, 0.1));
      this.advance();
    } else {
      q.estado = 'fallo';
      const cm = comenta(V().internas.some((x) => q.pista.toLowerCase().includes(x)) ? 'pasapalabra:interna' : 'pasapalabra:fallo', null, { una: true });
      this.say([fmt(this.T.fallo, { respuesta: q.respuestas[0] }), ...(cm ? [`${cm.nombre}: ${cm.texto}`] : [])].join('\n'), '#ff6b6b');
      this.msg.setAlpha(1);
      this.tweens.killTweensOf(this.msg);
      beep(220, 0.15, 'triangle', 0.06); this.time.delayedCall(140, () => beep(165, 0.2, 'triangle', 0.06));
      this.cameras.main.shake(120, 0.004);
      // el reloj se para mientras sale la respuesta buena
      this.phase = 'reveal';
      this.hold = REVEAL * (cm ? 1.7 : 1);
    }
  }

  pass() {
    if (this.phase !== 'play') return;
    this.el.value = '';
    this.say(this.T.pasa, '#7fc4ec');
    beep(523, 0.05); this.time.delayedCall(70, () => beep(523, 0.05));
    this.advance();
  }

  advance() {
    const j = nextPending(this.rosco, this.cur);
    if (j < 0) { this.end(false); return; }
    this.cur = j;
    this.showQuestion();
  }

  end(timeUp) {
    this.phase = 'end';
    this.card?.forEach((o) => o.destroy());
    this.card = null;
    input.final();
    this.placeInput();
    this.el.blur();
    const n = this.rosco.filter((q) => q.estado === 'acierto').length;
    const ko = this.rosco.filter((q) => q.estado === 'fallo').length;
    const secs = Math.max(0, Math.floor(this.left));
    const bote = n === this.rosco.length;
    this.lines = [fmt(this.T.fin, { n }), fmt(this.T.fallos, { n: ko }), fmt(this.T.sobra, { t: secs })];
    if (bote) this.lines.unshift(this.T.bote);
    this.value = n + secs / 1000;
    this.kind.setText(timeUp ? this.T.finTiempo : this.T.finRosco);
    this.clue.setText('');
    this.msg.setText('');
    const box = addBox(this, 12, this.qY - 4, W - 24, H - this.qY).setDepth(60);
    const t = addText(this, W / 2, this.qY + 6, this.lines.join('\n'), COLORS.ink).setOrigin(0.5, 0).setDepth(61).setAlign('center');
    const a = addText(this, W / 2, H - 18, this.T.seguir, COLORS.acc).setOrigin(0.5, 0).setDepth(61);
    void box; void t; void a;
    if (bote) { this.boom(); sfx.fanfare(); } else sfx.page();
    this.endAt = this.time.now + 600;
  }

  // ¡BOTE!: confeti de píxeles
  boom() {
    const colors = [0xffcf3f, 0xd93b3b, 0x3a9b3a, 0x3d6fd6, 0xd94a8a, 0xffffff];
    this.confetti = Array.from({ length: 140 }, () => ({
      x: this.cx + Phaser.Math.Between(-20, 20), y: this.cy + Phaser.Math.Between(-10, 10),
      vx: Phaser.Math.FloatBetween(-140, 140), vy: Phaser.Math.FloatBetween(-260, -60),
      c: Phaser.Utils.Array.GetRandom(colors), s: Phaser.Math.Between(2, 3), life: Phaser.Math.FloatBetween(2.2, 3.6),
    }));
    this.bigBote = addText(this, this.cx, this.cy - 40, this.T.bote, COLORS.acc, 16).setOrigin(0.5).setDepth(70);
    this.tweens.add({ targets: this.bigBote, scale: 1.4, yoyo: true, repeat: 5, duration: 220 });
  }

  update(time, delta) {
    const dt = delta / 1000;
    if (this.pausa.update()) return;
    this.placeInput();
    if (input.b && this.phase !== 'end') { this.pausa.open(); return; }
    if (this.phase === 'intro') {
      if (input.a) { input.consume(); this.start(); }
    } else if (this.phase === 'play') {
      this.left -= dt;
      if (this.left <= 0) { this.left = 0; this.end(true); }
      // A (botón o teclado, no un toque suelto en la pantalla) responde
      else if (input.a && !input.aTap) { input.consume(); this.answer(); }
    } else if (this.phase === 'reveal') {
      this.hold -= dt;
      if (this.hold <= 0) {
        this.phase = 'play';
        this.tweens.add({ targets: this.msg, alpha: 0, duration: 250 });
        this.advance();
      }
    } else if (this.phase === 'end' && time > this.endAt && (input.a || input.b)) {
      input.consume();
      const cb = this.onEnd;
      const res = { kind: 'max', value: this.value, lines: this.lines };
      this.scene.stop();
      cb(res);
      return;
    }
    if (this.confetti) this.updateConfetti(dt);
    this.draw();
  }

  updateConfetti(dt) {
    const f = this.fx.clear();
    this.confetti.forEach((p) => {
      p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life > 0) f.fillStyle(p.c).fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    });
    if (this.confetti.every((p) => p.life <= 0)) { this.confetti = null; f.clear(); }
  }

  // ---------- pintar ----------

  draw() {
    const g = this.g.clear();
    // el rosco
    const blink = this.phase === 'play' || this.phase === 'reveal' ? Math.floor(this.time.now / 300) % 2 : 0;
    this.rosco.forEach((q, i) => {
      const { x, y, b, t } = this.letters[i];
      const on = i === this.cur && this.phase !== 'end' && this.phase !== 'intro';
      const size = on ? this.G.burbujaActual : this.G.burbuja;
      const key = mk(`pasapalabra/burbuja_${on ? 'amarilla' : BURBUJA[q.estado]}`);
      if (b.texture.key !== key) b.setTexture(key);
      fitTo(b, size, size).setDepth(on ? 4.5 : 4);
      t.setColor(on ? '#14101e' : '#ffffff').setShadow(1, 1, on ? '#ffffff00' : '#000000', 0);
      if (on && blink) g.fillStyle(0xfff1a8, 0.9).fillCircle(x, y, size / 2 + 2);
    });
    // el centro
    const ok = this.rosco.filter((q) => q.estado === 'acierto').length;
    const ko = this.rosco.filter((q) => q.estado === 'fallo').length;
    this.clock.setText(String(Math.ceil(this.left))).setColor(this.left <= 15 ? '#ff6b6b' : COLORS.acc);
    g.fillStyle(0x3a9b3a).fillCircle(this.cx - 31, this.cy + 28 + this.oy * 1.6, 4);
    g.fillStyle(0xd93b3b).fillCircle(this.cx + 31, this.cy + 28 + this.oy * 1.6, 4);
    this.okT.setText(fmt(this.T.aciertosC, { n: ok }));
    this.koT.setText(fmt(this.T.fallosC, { n: ko }));
    // la caja (detrás del <input>) y los botones
    g.fillStyle(0x14101e).fillRect(6, this.boxY, W - 12, 22);
    const live = this.phase === 'play';
    this.btns.forEach((b) => {
      g.fillStyle(0x14101e).fillRoundedRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 4);
      g.fillStyle(live ? b.color : 0x4a4458).fillRoundedRect(b.x, b.y, b.w, b.h, 3);
      g.fillStyle(0xffffff, 0.18).fillRect(b.x + 3, b.y + 2, b.w - 6, 3);
      b.label.setVisible(live || this.phase === 'reveal');
    });
    this.push.setVisible(this.phase === 'play' || this.phase === 'reveal');
  }
}
