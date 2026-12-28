import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx, beep, motor } from '../systems/sfx.js';
import { albumComplete } from '../systems/album.js';
import { fmt } from '../systems/battle.js';
import { comenta } from '../systems/vida.js';
import { W, H, addText, addBox, COLORS } from '../systems/dialog.js';
import { fondo, hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { tinyText } from '../systems/tinyfont.js';
import { standFrame } from './BootScene.js';
import { save } from '../systems/save.js';
import { marca } from './MinisScene.js';
import { pintaMano } from '../systems/manos.js';
import * as C from '../systems/carrera.js';
import { Pausa, opcionSolo } from '../systems/pausa.js';

// Gran Premi de Marxalenes (docs/karts.md), visto desde arriba con la cámara siguiendo a tu coche.
// Aquí solo se pinta y se escucha: coches, manías, choques y vueltas están en systems/carrera.js, y los
// números y los textos en data/carrera.json. Sesión: calentamiento → clasificación → parrilla → carrera → podio (el calentamiento
// y la clasificación se pueden saltar).
// init({ me, nivel ('facil' | 'normal' | 'dificil'), onEnd }) → onEnd({ kind: 'carrera', time (mejor vuelta), pos, win, nuevo, lines })

const DT = 1 / 60;
const G = (n) => `carrera/${n}`;
const HUD = 60; // profundidad de los marcadores

export default class CarreraScene extends Phaser.Scene {
  constructor() { super('Carrera'); }

  init({ me, nivel = 'normal', onEnd, onExit }) {
    this.dichos = new Set(); this.mira = 0;
    this.nivel = nivel;
    this.onExit = onExit;
    this.me = me;
    this.onEnd = onEnd;
    this.D = data.carrera;
    this.T = this.D.textos;
    this.modo = 'espera'; // espera | tarjeta | corre | ppt | meta | podio | fin
  }

  preload() { loadMini(this, 'carrera', 'carreraBalon'); }

  create() {
    hiRes(this);
    const D = this.D;
    this.cameras.main.setBackgroundColor('#5f8a1e');
    // circuito y superficies
    const src = this.textures.get(mk(G('superficies'))).getSourceImage();
    const cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(src, 0, 0);
    const px = cx.getImageData(0, 0, cv.width, cv.height).data;
    const sup = new Uint8Array(cv.width * cv.height);
    for (let i = 0; i < sup.length; i++) sup[i] = Math.round(px[i * 4] / 30);
    this.K = C.createTrack(D, sup, cv.width, cv.height);
    this.E = this.K.E;
    this.mundo = { w: cv.width * this.E, h: cv.height * this.E };
    pic(this, 0, 0, G('circuito'), this.E).setOrigin(0);
    D.deco.forEach((o) => {
      const s = pic(this, o.x * this.E, o.y * this.E, G(o.g), o.s).setOrigin(0.5, 1).setDepth(o.solido ? 8 : 6);
      if (o.solido) C.solidoEn(this.K, o, s.width, s.height);
    });
    // el taller del pit lane
    const ta = this.K.boxes.taller;
    this.add.graphics().setDepth(4).lineStyle(3, 0xffcf3f, 0.9).strokeRect(ta.x - 34, ta.y - 20, 68, 40);
    this.add.image(ta.x, ta.y - 28, tinyText(this, this.T.taller)).setDepth(6);
    // corredores: tú y cinco al azar; Javi nunca viene, y Marz solo si está desbloqueado
    const pool = Object.keys(D.coches).filter((id) => id !== this.me && (id !== 'marz' || albumComplete()));
    this.ids = [this.me, ...Phaser.Utils.Array.Shuffle(pool).slice(0, D.rivales)];
    this.R = C.createSession(this.K, this.ids, { me: this.me, nivel: this.nivel });
    this.lineas = this.add.graphics().setDepth(5);
    this.sprites = {};
    this.R.cars.forEach((c) => {
      const p = G(`coche_${c.id}`), s = D.pista.sprite;
      const sombra = pic(this, 0, 0, p, s).setTintFill(0x000000).setAlpha(0.28).setDepth(9);
      const im = pic(this, 0, 0, p, s).setDepth(10);
      const luz = [0, 1].map(() => this.add.rectangle(0, 0, 4, 2, 0xff3020).setDepth(11).setVisible(false));
      const tag = c.player || c.M.oculto ? null : this.add.image(0, 0, tinyText(this, charName(c.id))).setDepth(12);
      this.sprites[c.id] = { im, sombra, luz, tag };
    });
    // cuál eres: una flecha y «TÚ» encima de tu coche y un contorno, del mismo color que tu punto en el minimapa
    this.cTu = parseInt(D.tuColor, 16);
    this.tuC = [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6], [-1.2, -1.2], [1.2, 1.2], [-1.2, 1.2], [1.2, -1.2]].map(([dx, dy]) => pic(this, 0, 0, G(`coche_${this.me}`), D.pista.sprite).setTintFill(this.cTu).setDepth(9.5).setData({ dx, dy }));
    this.tuF = this.add.graphics().setDepth(13).fillStyle(0x14101e).fillTriangle(-11, -14, 11, -14, 0, 3).fillStyle(0xffffff).fillTriangle(-9, -13, 9, -13, 0, 1).fillStyle(this.cTu).fillTriangle(-6.5, -11.8, 6.5, -11.8, 0, -2);
    this.tuT = this.add.image(0, 0, tinyText(this, this.T.tu, 0xffffff)).setScale(1.5).setDepth(13);
    this.grua = pic(this, 0, 0, G('grua_arriba'), D.pista.sprite).setDepth(11).setVisible(false);
    this.guia = this.add.graphics().setDepth(5);
    this.balon = pic(this, 0, 0, 'futbolin/pelota').setDepth(14).setVisible(false);
    this.balon.setScale(17 / this.balon.width);
    this.balonS = this.add.ellipse(0, 0, 10, 6, 0x000000, 0.3).setDepth(9).setVisible(false);
    this.polvo = Array.from({ length: 36 }, () => this.add.rectangle(0, 0, 4, 4, 0xffffff).setDepth(9).setVisible(false).setData('t', 0));
    this.nPolvo = 0;
    this.hud();
    this.acc = 0;
    this.cam = null;
    motor.start(!!(D.manias[this.me] || {}).vueltas);
    this.events.once('shutdown', () => motor.stop());
    this.game.events.on('hidden', motor.mute); this.game.events.on('blur', motor.mute);
    this.events.once('shutdown', () => { this.game.events.off('hidden', motor.mute); this.game.events.off('blur', motor.mute); });
    // tocar la pantalla: el balón de Ra y el piedra, papel o tijera. En el teclado, la C
    this.onTap = (e) => {
      const r = this.game.canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      if (this.modo === 'ppt') this.tocaPpt(x, y);
      else if (this.bBalon && Math.hypot(x - this.bBalon.x, y - this.bBalon.y) < 30) this.chuta = true;
    };
    this.onTecla = (e) => { if (e.code === 'KeyC' && !e.repeat) this.chuta = true; };
    this.game.canvas.addEventListener('pointerdown', this.onTap); addEventListener('keydown', this.onTecla);
    this.events.once('shutdown', () => { this.game.canvas.removeEventListener('pointerdown', this.onTap); removeEventListener('keydown', this.onTecla); });
    // la pausa, con B, con Esc o con el botón de arriba; y desde ahí se sale o se salta la fase (se frena con ▼)
    this.pausa = new Pausa(this, { acciones: () => this.saltos(), opciones: opcionSolo(), boton: { x: W / 2 - 10, y: 4 }, salir: () => { this.scene.stop(); this.onExit?.(); }, alCambiar: () => { motor.set(0, 0); this.acc = 0; this.gracia = this.time.now + 900; } });
    // con un dedo en la diagonal de la cruceta, gas o freno y volante a la vez
    input.diagonales(true);
    this.events.once('shutdown', () => input.diagonales(false));
    this.calentamiento();
  }

  // ---------- marcadores ----------

  fijo(o, d = HUD) { return o.setScrollFactor(0).setDepth(d); }
  texto(x, y, s, col, ox = 0) { return this.fijo(addText(this, x, y, s, col), HUD + 1).setOrigin(ox, 0); }

  hud() {
    this.fTabla = this.fijo(this.add.graphics());
    this.tabla = Array.from({ length: this.D.rivales + 1 }, (_, i) => this.texto(6, 6 + i * 10, ''));
    this.der = [0, 1, 2, 3].map((i) => this.texto(W - 6, 6 + i * 11, '', [COLORS.acc, COLORS.ink, COLORS.soft, COLORS.ink][i], 1));
    // minimapa: la línea central en una esquina
    const mw = 84, k = this.mk = mw / this.mundo.w, mh = Math.round(this.mundo.h * k);
    this.mini = { x: W - mw - 6, y: H - mh - 6, k };
    const g = this.miniF = this.fijo(this.add.graphics());
    g.fillStyle(0x14101e, 0.62).fillRect(this.mini.x - 2, this.mini.y - 2, mw + 4, mh + 4);
    const pts = this.K.cen.map((p) => new Phaser.Math.Vector2(this.mini.x + p.x * k, this.mini.y + p.y * k));
    g.lineStyle(4, 0xf4ead5, 1).strokePoints(pts, true, true).lineStyle(2, 0x4a4852, 1).strokePoints(pts, true, true);
    const m = pts[0];
    g.fillStyle(0xffffff).fillRect(m.x - 1, m.y - 3, 1.5, 6);
    this.miniG = this.fijo(this.add.graphics(), HUD + 1);
    // la frase de alguno
    this.fraseG = this.fijo(this.add.graphics());
    this.fraseT = this.texto(12, 0, '').setWordWrapWidth(W - mw - 34, true);
    this.fraseHasta = 0;
    this.cola = [];
    // la grúa, en una viñeta
    this.vin = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 2).setVisible(false);
    const vy = 66;
    this.vin.add([this.add.rectangle(W - 6, vy, 92, 60, 0x14101e).setOrigin(1, 0), this.add.rectangle(W - 8, vy + 2, 88, 56, 0x6fb6e8).setOrigin(1, 0), this.add.rectangle(W - 8, vy + 44, 88, 14, 0x4a4852).setOrigin(1, 0), pic(this, W - 52, vy + 25, G('grua_lado'), 0.5), this.vinT = addText(this, W - 52, vy + 47, '').setOrigin(0.5, 0)]);
    this.vin.each((o) => o.setScrollFactor(0));
    // semáforo y avisos grandes
    const sx = W / 2, sy = Math.round(H * 0.2);
    this.sem = ['semaforo_apagado', 'semaforo_rojo', 'semaforo_fuera'].map((n) => this.fijo(pic(this, sx, sy, G(n), H > 300 ? 2.5 : 2), HUD + 3).setOrigin(0.5, 0).setVisible(false));
    this.gordo = this.fijo(addText(this, W / 2, Math.max(122, Math.round(H * 0.3)), '', COLORS.acc, 16), HUD + 4).setOrigin(0.5).setAlign('center');
    this.gordoHasta = 0;
    // batería del eléctrico
    if (this.R.player.M.vueltas) {
      this.batG = this.fijo(this.add.graphics(), HUD + 1);
      this.batT = this.texto(6, 72, this.T.bateria, COLORS.ink);
    }
    // noticias de la carrera (arriba) y el globo de quien habla (encima de su coche)
    this.notG = this.fijo(this.add.graphics());
    this.notT = this.texto(11, this.batG ? 103 : 79, '').setWordWrapWidth(198, true).setLineSpacing(2);
    this.notHasta = 0; this.noticias = [];
    this.gloG = this.add.graphics().setDepth(15);
    this.gloT = addText(this, 0, 0, '', '#14101e').setDepth(16).setShadow(0, 0, '#000', 0, false, false).setWordWrapWidth(120, true).setLineSpacing(2);
    this.globo = null;
    // el balón de Ra
    if (this.me === 'ra') {
      const b = this.bBalon = { x: W - 30, y: this.mini.y - 32 };
      this.balG = this.fijo(this.add.graphics());
      this.balI = this.fijo(pic(this, b.x, b.y - 3, 'futbolin/pelota'), HUD + 1);
      this.balI.setScale(20 / this.balI.width);
      this.balT = this.texto(b.x, b.y + 11, this.T.balon, COLORS.ink, 0.5);
    }
    // cómo se salta el calentamiento o la clasificación
    this.salG = this.fijo(this.add.graphics());
    this.salT = this.texto(W / 2, 34, this.T.saltarPista, COLORS.ink, 0.5);
    this.verHud(false);
  }

  pintaSaltar() {
    const on = this.R.fase !== 'carrera' && this.modo === 'corre', g = this.salG.clear(), w = this.salT.width + 12;
    this.salT.setVisible(on);
    if (on) g.fillStyle(0x14101e, 0.8).fillRect(W / 2 - w / 2, 30, w, 16);
  }

  // un aviso arriba, en cola
  noticia(txt, ms = 2800) { if (this.noticias.length > 2) this.noticias.shift(); this.noticias.push({ txt, ms }); }
  // un globo encima del coche de quien habla
  habla(id, txt, ms = 2400) { this.globo = { id, hasta: this.time.now + ms }; this.gloT.setText(txt); }

  pintaAvisos() {
    const now = this.time.now;
    if (now > this.notHasta) {
      const f = this.noticias.shift();
      this.notG.clear(); this.notT.setText(f ? f.txt : '');
      if (f) {
        this.notG.fillStyle(0x14101e, 0.9).fillRect(5, this.notT.y - 6, this.notT.width + 12, this.notT.height + 10).fillStyle(0xffcf3f).fillRect(3, this.notT.y - 6, 3, this.notT.height + 10);
        this.notHasta = now + f.ms;
      }
    }
    const G2 = this.gloG.clear(), o = this.globo;
    if (o && now > o.hasta) this.globo = null;
    const c = this.globo && this.R.cars.find((x) => x.id === o.id), cam = this.cameras.main;
    const ve = c && c.x > cam.scrollX - 10 && c.x < cam.scrollX + W + 10 && c.y > cam.scrollY - 10 && c.y < cam.scrollY + H + 10;
    this.gloT.setVisible(!!ve);
    if (!ve) return;
    const w = this.gloT.width + 12, h = this.gloT.height + 10;
    const x = Phaser.Math.Clamp(c.x - w / 2, cam.scrollX + 4, cam.scrollX + W - w - 4), y = Math.max(cam.scrollY + 4, c.y - (c.player ? 68 : 36) - h);
    G2.fillStyle(0x14101e).fillRect(x - 2, y - 2, w + 4, h + 4).fillTriangle(c.x - 7, y + h, c.x + 7, y + h, c.x, y + h + 11)
      .fillStyle(0xf4ead5).fillRect(x, y, w, h).fillTriangle(c.x - 4, y + h - 1, c.x + 4, y + h - 1, c.x, y + h + 7);
    this.gloT.setPosition(x + 6, y + 6);
  }

  verHud(on) { [this.miniF, this.miniG, this.fTabla, ...this.tabla, ...this.der, this.batG, this.batT, this.balG, this.balI, this.balT, this.notG, this.notT, this.gloG, this.salG, this.salT].forEach((o) => o?.setVisible(on)); }

  aviso(s, ms = 1400, col = COLORS.acc) {
    this.gordo.setText(s).setColor(col).setScale(1);
    if (this.gordo.width > W - 16) this.gordo.setScale((W - 16) / this.gordo.width);
    this.gordoHasta = this.time.now + ms;
  }

  decir(id, txt, ms = 2600) {
    if (this.cola.length > 1) this.cola.pop();
    this.cola.push({ id, txt, ms });
  }

  pintaFrase() {
    const now = this.time.now;
    if (now > this.fraseHasta) {
      const f = this.cola.shift();
      this.fraseG.clear();
      if (!f) { this.fraseT.setText(''); return; }
      this.fraseT.setText(f.id ? `${charName(f.id)}: ${f.txt}` : f.txt).setColor(f.id === this.me ? COLORS.acc : COLORS.ink);
      const h = this.fraseT.height + 12, w = this.fraseT.width + 14;
      this.fraseT.setY(H - h);
      this.fraseG.fillStyle(0x14101e, 0.86).fillRect(5, H - h - 6, w, h);
      this.fraseHasta = now + f.ms;
    }
  }

  // tarjeta entre fases: título, texto y qué hace cada botón
  tarjeta(titulo, cuerpo, pie, onA) {
    this.modo = 'tarjeta';
    this.verHud(false);
    const t = addText(this, W / 2, 0, cuerpo).setWordWrapWidth(W - 56, true).setAlign(cuerpo.includes('\n') ? 'left' : 'center').setOrigin(0.5, 0);
    const h = t.height + 70, y = Math.round((H - h) / 2);
    t.setY(y + 34);
    const cosas = [addBox(this, 14, y, W - 28, h), addText(this, W / 2, y + 14, titulo, COLORS.acc).setOrigin(0.5, 0), t, addText(this, W / 2, y + h - 20, pie, COLORS.soft).setOrigin(0.5, 0)];
    cosas.forEach((o, i) => { this.fijo(o, HUD + 10 + (i ? 1 : 0)); if (o.type === 'Text' && o.width > W - 40) o.setScale((W - 40) / o.width); });
    this.tj = { cosas, onA };
  }

  cierraTarjeta(fn) { this.verHud(true); this.tj.cosas.forEach((o) => o.destroy()); this.tj = null; this.modo = 'corre'; this.acc = 0; this.gracia = this.time.now + 900; fn?.(); }

  // ---------- la sesión ----------

  arranca(fase, orden) {
    C.startFase(this.R, fase, orden);
    this.cam = null;
    this.saltar = 0;
    this.gordo.setText('');
    this.R.cars.forEach((c) => { const v = this.R.vivos.includes(c), s = this.sprites[c.id]; [s.im, s.sombra, s.tag].forEach((o) => o?.setVisible(v)); s.luz.forEach((l) => l.setVisible(false)); });
    this.pinta(0);
  }

  calentamiento() {
    const T = this.T;
    this.arranca('calentamiento', this.ids);
    this.tarjeta(T.calentamiento, T.calentamientoTxt, T.saltar, () => { sfx.confirm(); });
  }

  clasificacion() {
    const T = this.T;
    this.arranca('clasificacion');
    this.tarjeta(T.clasificacion, T.clasificacionTxt, T.saltar, () => sfx.confirm());
  }

  parrilla() {
    const T = this.T;
    this.sale = C.clasificar(this.R, this.R.player.fin);
    const lista = this.sale.map((x, i) => `${i + 1}  ${this.nombre(x.id).padEnd(9)}${x.t === Infinity ? T.sinTiempo : marca(x.t, true)}`.replace(/ /g, '\u00a0')).join('\n');
    this.arranca('carrera', this.sale.map((x) => x.id));
    const sin = this.sale.some((x) => x.id === this.me && x.t === Infinity) && comenta('premi:sinTiempo', [this.me], { siempre: true });
    this.tarjeta(T.parrilla, fmt(T.parrillaTxt, { lista }) + (sin ? `\n\n${sin.nombre}: ${sin.texto}` : ''), T.seguir, () => { sfx.confirm(); this.sem[0].setVisible(true); });
  }

  // Marz no sale en ningún sitio hasta la última vuelta
  oculto(id) { return id !== this.me && !!this.D.manias[id]?.oculto && !(this.R.fase === 'carrera' && Math.max(...this.R.vivos.map((c) => c.vuelta)) >= this.D.vueltas - 1 && this.modo !== 'tarjeta'); }
  nombre(id) { return this.oculto(id) ? '???' : charName(id); }

  // el calentamiento y la clasificación se saltan desde la pausa, los dos igual
  saltos() {
    const f = this.R?.fase, T = this.T;
    if (f !== 'calentamiento' && f !== 'clasificacion') return [];
    return [[T.salta[f], () => {
      sfx.confirm();
      if (this.tj) this.cierraTarjeta(null);
      if (f === 'calentamiento') this.clasificacion(); else this.parrilla();
    }]];
  }

  // ---------- cada fotograma ----------

  update(time, delta) {
    if (this.modo !== 'podio' && this.modo !== 'fin') {
      if (this.pausa.update()) return;
      if (input.b) { this.pausa.open(); return; }
    }
    if (this.modo === 'tarjeta') {
      motor.set(0, 0);
      const t = this.tj;
      if (input.a) { input.consume(); this.cierraTarjeta(t.onA); }
      return;
    }
    if (this.modo === 'podio') { this.updatePodio(); return; }
    if (this.modo === 'ppt') { this.updatePpt(delta); return; }
    if (this.modo !== 'corre' && this.modo !== 'meta') return;
    const R = this.R, p = R.player;
    this.acc += Math.min(0.1, delta / 1000);
    // en la parrilla, el dedo que cerró la tarjeta no cuenta como salida nula
    if (R.sem && !R.sem.fuera && !(input.holdA || input.held.up)) this.gracia = 0;
    const listo = !(R.sem && !R.sem.fuera && time < this.gracia);
    // «Acelerar solo» (se elige en la pausa): gas puesto menos al frenar; en la parrilla espera a que se apaguen las luces
    const solo = save.si('gasSolo') && !(R.sem && !R.sem.fuera) && !input.held.down;
    const inp = { left: input.held.left, right: input.held.right, gas: solo || (listo && (input.holdA || input.held.up)), brake: input.held.down, balon: this.chuta };
    this.chuta = false;
    while (this.acc >= DT) { this.acc -= DT; C.step(R, DT, inp); }
    const ev = R.ev;
    R.ev = [];
    ev.forEach((e) => this.evento(e));
    this.comentan(time);
    if (this.modo === 'podio' || this.modo === 'tarjeta') return;
    if (this.modo === 'ppt') return;
    this.pinta(delta / 1000);
    const cel = R.sem && !R.sem.fuera;
    // el chirrido al frenar fuerte o al derrapar
    if (((p.frenando && p.v > 70) || (p.desliza || 0) > 24) && p.sup === C.ASFALTO && time > (this.chirria || 0)) { this.chirria = time + 70; beep(1050 + Math.random() * 220, 0.06, 'sawtooth', 0.012); }
    motor.set(cel ? (inp.gas ? 0.25 : 0.04) : Math.abs(p.v) / p.velMax, cel ? 0.5 : p.gas || (p.av || p.carga > 0 ? 0 : 0.35));
  }

  evento(e) {
    const T = this.T, D = this.D, R = this.R, p = R.player;
    const F = D.frases;
    if (e.k === 'luz') { beep(440, 0.12, 'square', 0.06); this.sem[1].setVisible(true).setCrop(0, 0, 12 + e.n * 7.7, 37); }
    if (e.k === 'ya') {
      beep(880, 0.45, 'square', 0.07);
      this.sem[0].setVisible(false); this.sem[1].setVisible(false); this.sem[2].setVisible(true);
      this.time.delayedCall(900, () => this.sem[2].setVisible(false));
      if (!p.penal) this.aviso(T.ya, 900);
      this.time.delayedCall(1300, () => { // cuando se quita el semáforo
        if (p.emb) { this.habla(this.me, F[this.me].embrague, 3200); this.noticia(T.embragueAviso, 6000); }
        if (this.bBalon) this.noticia(T.balonAyuda, 5000);
      });
    }
    if (e.k === 'nula') { sfx.bump(); beep(160, 0.4, 'sawtooth', 0.06); this.aviso(fmt(T.nula, { s: D.sesion.penalizacion }), 1900, '#ff6b6b'); }
    if (e.k === 'choque' && (e.id === this.me || e.con === this.me)) { sfx.bump(); this.cameras.main.shake(90, Math.min(0.006, e.f / 22000)); }
    if (e.k === 'frase') {
      const f = F[e.id]?.[e.clave];
      if (this.modo !== 'corre' || !f || this.oculto(e.id)) return;
      if (e.clave !== 'mania' && e.id !== this.me) return;
      this.decir(e.id, Array.isArray(f) ? Phaser.Utils.Array.GetRandom(f) : f);
      if (e.clave === 'cargando') beep(520, 0.1, 'sine', 0.06);
      if (e.clave === 'lleno') sfx.sube();
    }
    if (e.k === 'suceso') this.suceso(e);
    if (e.k === 'balonDa') { sfx.bump(); if (e.id === this.me) { this.cameras.main.shake(180, 0.006); this.aviso(T.balonDa, 1300, '#ff6b6b'); } }
    if (e.k === 'ppt') this.abrePpt(e.con);
    if (e.k === 'averia') {
      sfx.baja();
      if (e.id === this.me) this.aviso(T.grua, 2400);
      this.vin.setVisible(true);
      this.vinT.setText(charName(e.id));
      this.time.delayedCall((R.cars.find((c) => c.id === e.id).M.parado + 1) * 1000, () => this.vin.setVisible(false));
    }
    if (e.k === 'saltado') this.aviso(T.saltado, 1600, '#ff6b6b');
    if (e.k === 'rescate') this.decir(null, T.rescate, 2200);
    if (e.k === 'reves') this.aviso(T.alReves, 1500, '#ff6b6b');
    if (e.k === 'vuelta') {
      if (R.fase === 'calentamiento') { sfx.sube(); this.clasificacion(); return; }
      if (R.fase === 'clasificacion') { sfx.fanfare(); this.aviso(marca(e.t, true), 1800); this.modo = 'meta'; this.time.delayedCall(1700, () => this.parrilla()); return; }
      if (e.n >= D.vueltas) { sfx.fanfare(); this.aviso(T.meta, 2400); this.modo = 'meta'; this.time.delayedCall(D.sesion.podioS * 1000, () => this.podio()); return; }
      sfx.sube();
      this.aviso(e.n === D.vueltas - 1 ? T.ultima : fmt(T.vuelta, { n: e.n + 1, t: D.vueltas }), 1500);
    }
  }

  // lo que le pasa a cada uno (docs/karts.md, 4.1): un globo sobre su coche y un aviso arriba
  suceso(e) {
    const S = this.T.sucesos[e.clave] || {}, mio = e.id === this.me;
    if (this.modo !== 'corre') return;
    const f = this.D.frases[e.id]?.[e.clave];
    if (f && !this.oculto(e.id)) this.habla(e.id, f);
    const txt = (mio && S.tuyo) || (e.con === this.me && S.aTi) || S.otro;
    if (txt && (mio || e.con === this.me || e.clave === 'nah')) { this.noticias = []; this.notHasta = 0; } // lo tuyo, al momento
    if (txt) this.noticia(fmt(txt, { a: this.nombre(e.id), b: e.con ? this.nombre(e.con) : '' }), S.ms || 2800);
    if (e.clave === 'nah') {
      sfx.sube();
      if (mio) this.cam = null;
      const c = this.R.cars.find((x) => x.id === e.id);
      const h = this.add.circle(c.x, c.y, 8, 0xffffff, 0.9).setDepth(13);
      this.tweens.add({ targets: h, radius: 60, alpha: 0, duration: 600, onComplete: () => h.destroy() });
    }
    if (e.clave === 'croacia') { beep(1180, 0.09, 'sine', 0.05); this.time.delayedCall(140, () => beep(1180, 0.09, 'sine', 0.05)); }
    if (e.clave === 'balonazo') beep(210, 0.1, 'triangle', 0.09);
    if (e.clave === 'embragueListo' && mio) sfx.sube();
    if (e.clave === 'piqueGana' && (mio || e.con === this.me)) { if (mio) sfx.sube(); else sfx.baja(); }
  }

  // ---------- piedra, papel o tijera ----------

  abrePpt(con) {
    const T = this.T.ppt, h = 196, y = Math.round((H - h) / 2), D = HUD + 20;
    this.modo = 'ppt';
    this.globo = null; this.gloG.clear(); this.gloT.setVisible(false); // ningún globo a medias detrás
    motor.set(0, 0);
    sfx.page();
    const f = (o, d = 1) => { this.fijo(o, D + d); return o; };
    const velo = f(this.add.rectangle(0, 0, W, H, 0x14101e, 0.6).setOrigin(0), 0);
    const t = (x, yy, s, col) => f(addText(this, x, yy, s, col).setOrigin(0.5, 0).setAlign('center'), 3);
    const cara = (id, x, dir) => f(this.add.sprite(x, y + 98, `${id}_mapa`, standFrame(dir)).setOrigin(0.5, 1).setScale(1.8), 3);
    const P = this.ppt = { con, y, sel: 0, fase: 'elige', t: 0, listo: this.time.now + 450 };
    P.g = f(this.add.graphics(), 3);
    P.msg = t(W / 2, y + 112, T.elige, COLORS.ink).setWordWrapWidth(W - 40, true);
    P.ops = [0, 1, 2].map((i) => ({ x: W / 2 + (i - 1) * 92, y: y + 152 }));
    P.lab = P.ops.map((o, i) => t(o.x, o.y + 22, T.manos[i], COLORS.ink));
    const tit = t(W / 2, y + 12, T.titulo, COLORS.acc);
    if (tit.width > W - 36) tit.setScale((W - 36) / tit.width);
    P.cosas = [velo, f(addBox(this, 8, y, W - 16, h)), P.g, P.msg, ...P.lab, tit, cara(this.me, 54, 'right'), cara(con, W - 54, 'left'), t(54, y + 100, charName(this.me), COLORS.acc), t(W - 54, y + 100, this.nombre(con), COLORS.ink)];
    this.pintaPpt();
  }

  tocaPpt(x, y) {
    const P = this.ppt;
    if (P.fase !== 'elige') return;
    const i = P.ops.findIndex((o) => Math.abs(x - o.x) < 44 && Math.abs(y - o.y) < 36);
    if (i >= 0) { P.sel = i; P.toca = true; }
  }

  pintaPpt() {
    const P = this.ppt, g = P.g.clear();
    const elige = P.fase === 'elige';
    P.ops.forEach((o, i) => {
      const on = P.sel === i;
      g.fillStyle(on ? 0xffcf3f : 0x14101e).fillRect(o.x - 42, o.y - 22, 84, 56).fillStyle(on ? 0x5a3f9a : 0x3d2c66).fillRect(o.x - 40, o.y - 20, 80, 52);
      pintaMano(g, i, o.x, o.y, 2);
      P.lab[i].setColor(on ? COLORS.acc : COLORS.ink);
    });
    if (elige) return;
    pintaMano(g, P.sel, W / 2 - 34, P.y + 66, 3);
    pintaMano(g, P.suya, W / 2 + 34, P.y + 66, 3);
  }

  updatePpt() {
    const P = this.ppt, T = this.T.ppt, now = this.time.now;
    if (P.fase === 'elige') {
      if (now < P.listo) { P.toca = false; return; }
      const d = input.dir;
      if (d === 'left' || d === 'right') { P.sel = (P.sel + (d === 'left' ? 2 : 1)) % 3; sfx.move?.(); this.pintaPpt(); }
      if (P.toca || (input.a && !input.aTap)) {
        input.consume(); P.toca = false;
        const r = C.sacar(this.R, P.sel);
        Object.assign(P, { fase: 'sale', suya: r.suya, r: r.g, hasta: now + (r.g ? 1900 : 1300) });
        P.msg.setText(fmt(r.g > 0 ? T.ganas : r.g < 0 ? T.pierdes : T.empate, { b: this.nombre(P.con) })).setColor(r.g > 0 ? COLORS.acc : r.g < 0 ? '#ff8a8a' : COLORS.ink);
        if (r.g > 0) sfx.sube(); else if (r.g < 0) sfx.baja(); else sfx.bump();
        this.pintaPpt();
      }
      return;
    }
    if (now < P.hasta && !(input.a && now > P.hasta - 1000)) return;
    input.consume();
    if (!P.r) { P.fase = 'elige'; P.msg.setText(T.otra).setColor(COLORS.ink); P.listo = now + 250; this.pintaPpt(); return; }
    P.cosas.forEach((o) => o.destroy());
    this.ppt = null; this.modo = 'corre'; this.acc = 0; this.chuta = false;
    C.acabaPpt(this.R, P.r);
  }

  // ---------- pintar ----------

  pinta(dt) {
    const { R, E } = this, p = R.player, s = this.D.pista.sprite, now = this.time.now;
    R.vivos.forEach((c) => {
      const o = this.sprites[c.id], r = c.a + Math.PI / 2, co = Math.cos(c.a), si = Math.sin(c.a);
      o.im.setPosition(c.x, c.y).setRotation(r);
      o.sombra.setPosition(c.x + 2, c.y + 3).setRotation(r);
      o.tag?.setPosition(Math.round(c.x), Math.round(c.y - 34));
      o.luz.forEach((l, i) => l.setVisible(!!c.frenando).setRotation(r).setPosition(c.x - co * c.l * 0.49 - si * (i ? 1 : -1) * c.w * 0.32, c.y - si * c.l * 0.49 + co * (i ? 1 : -1) * c.w * 0.32));
      const av = Math.abs(c.v);
      if (dt && ((av > 40 && (c.sup === C.HIERBA || c.sup === C.GRAVA)) || c.desliza > 17) && Math.random() < dt * 22) {
        const q = this.polvo[this.nPolvo++ % this.polvo.length];
        q.setPosition(c.x - co * c.l * 0.4 + (Math.random() - 0.5) * c.w, c.y - si * c.l * 0.4 + (Math.random() - 0.5) * c.w)
          .setFillStyle(c.sup === C.GRAVA ? 0xe8bd7c : c.sup === C.HIERBA ? 0x6f9a22 : 0xc8c8d0).setData('t', 0.5).setVisible(true).setScale(1);
      }
    });
    const bote = Math.abs(Math.sin(now / 220)) * 4;
    const alto = (Math.abs(Math.sin(p.a)) * p.l + Math.abs(Math.cos(p.a)) * p.w) / 2 + 3 + bote; // pegada a tu coche, vaya como vaya
    this.tuC.forEach((o) => o.setPosition(p.x + o.getData('dx'), p.y + o.getData('dy')).setRotation(p.a + Math.PI / 2));
    this.tuF.setPosition(p.x, p.y - alto);
    this.tuT.setPosition(p.x, p.y - alto - 20);
    this.polvo.forEach((q) => { if (!q.visible) return; const t = q.getData('t') - dt; q.setData('t', t).setAlpha(Math.max(0, t * 1.5)).setScale(1.8 - t * 1.6); if (t <= 0) q.setVisible(false); });
    const g = R.grua;
    this.grua.setVisible(!!g && g.x !== undefined);
    if (g && g.x !== undefined) this.grua.setPosition(g.x, g.y).setRotation(g.a + Math.PI / 2).setAlpha(g.alpha);
    // la línea ideal, pintada en el suelo solo para Alex
    if (this.me === 'alex') {
      const L = this.lineas.clear(), n = this.K.n;
      for (let k = 1; k < 22; k++) {
        const i = (p.idx + k) % n, q = this.K.ideal[i], q2 = this.K.ideal[(i + 1) % n];
        const sobra = p.v - p.perfil[i];
        L.lineStyle(4, sobra > 14 ? 0xff4a3a : sobra > 0 ? 0xffcf3f : 0x5ad45a, 0.75 * (1 - k / 26)).lineBetween(q.x, q.y, q.x + (q2.x - q.x) * 0.55, q.y + (q2.y - q.y) * 0.55);
      }
    }
    // el balón de Ra, por el aire
    const B = R.balon;
    this.balon.setVisible(!!B); this.balonS.setVisible(!!B);
    if (B) { this.balon.setPosition(B.x, B.y - (B.alto || 0) * 26).setRotation(B.t * 12); this.balonS.setPosition(B.x, B.y + 4); }
    // por dónde se entra a boxes, si te hace falta
    const pa = !p.pit && p.carga <= 0 && p.fin === null && C.paradaDe(R, p), gu = this.guia.clear();
    if (pa && this.K.entradaS - p.s < 1500 && p.s < this.K.L - 60) {
      const pts = [...this.K.boxes.entrada, pa], fa = Math.floor(now / 140) % 3;
      let n = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], q = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x), co = Math.cos(an), si = Math.sin(an);
        for (let u = 0; u < q - 8; u += 26, n++) {
          const x = a.x + co * u, y = a.y + si * u;
          gu.fillStyle(0xffcf3f, n % 3 === fa ? 1 : 0.55).fillTriangle(x + co * 11, y + si * 11, x - si * 9, y + co * 9, x + si * 9, y - co * 9);
        }
      }
      if (p.emb && !p.avisoBox) { p.avisoBox = true; this.aviso(this.T.entraBoxes, 1800); }
    }
    // cámara: un poco por delante del coche
    const tx = p.x + Math.cos(p.dir) * p.v * 0.36, ty = p.y + Math.sin(p.dir) * p.v * 0.36;
    if (!this.cam) this.cam = { x: tx, y: ty }; else { const k = 1 - Math.exp(-3.2 * dt); this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; }
    const Z = this.Z, r = (v) => Math.round(v * Z) / Z;
    this.cameras.main.setScroll(r(Phaser.Math.Clamp(this.cam.x - W / 2, 0, this.mundo.w - W)), r(Phaser.Math.Clamp(this.cam.y - H / 2, 0, this.mundo.h - H)));
    this.pintaHud();
    this.pintaSaltar();
    this.pintaFrase();
    this.pintaAvisos();
    if (now > this.gordoHasta && this.gordo.text) this.gordo.setText('');
  }

  pintaHud() {
    const { R, T, D } = this, p = R.player, M = this.mini;
    // minimapa
    const g = this.miniG.clear();
    R.vivos.forEach((c) => { if (c.player || this.oculto(c.id)) return; g.fillStyle(0x14101e).fillCircle(M.x + c.x * M.k, M.y + c.y * M.k, 3).fillStyle(parseInt(D.coches[c.id].color, 16)).fillCircle(M.x + c.x * M.k, M.y + c.y * M.k, 2.2); });
    const px = M.x + p.x * M.k, py = M.y + p.y * M.k;
    g.fillStyle(0x14101e).fillCircle(px, py, 6.5).fillStyle(0xffffff).fillCircle(px, py, 5.5).fillStyle(this.cTu).fillCircle(px, py, 4);
    // tabla de puestos
    const carrera = R.fase === 'carrera';
    const orden = C.ranking(R).filter((c) => !this.oculto(c.id));
    const f = this.fTabla.clear();
    if (carrera) f.fillStyle(0x14101e, 0.62).fillRect(3, 3, 92, orden.length * 10 + 4);
    this.tabla.forEach((t, i) => {
      const c = carrera && orden[i];
      const s = c ? `${i + 1} ${charName(c.id)}` : '';
      if (t.text !== s) t.setText(s);
      if (c) {
        t.setColor(c.player ? COLORS.acc : COLORS.ink);
        f.fillStyle(c.player ? this.cTu : parseInt(D.coches[c.id].color, 16)).fillRect(89, 6 + i * 10, 4, 7);
      }
    });
    // vuelta, tiempo, mejor y diferencia
    const i = orden.indexOf(p), del = orden[i - 1];
    const tv = p.tVuelta === null ? 0 : R.t - p.tVuelta;
    const L = R.fase === 'calentamiento' ? [T.calentamiento, '', '', '']
      : R.fase === 'clasificacion' ? [T.clasificacion, marca(p.fin ?? tv, true), '', '']
        : [fmt(T.vuelta, { n: Math.min(D.vueltas, p.vuelta + 1), t: D.vueltas }), marca((p.fin ?? R.t + p.penal), true), p.mejor === null ? '' : fmt(T.mejor, { t: marca(p.mejor, true) }), del && R.sem.fuera ? `+${C.diferencia(p, del).toFixed(1)} ${charName(del.id)}` : ''];
    if (!L[2]) { L[2] = L[3]; L[3] = ''; }
    let w = 0;
    this.der.forEach((t, k) => { if (t.text !== L[k]) t.setText(L[k]); w = Math.max(w, t.width); });
    f.fillStyle(0x14101e, 0.62).fillRect(W - w - 11, 3, w + 8, L.filter(Boolean).length * 11 + 4);
    if (this.bBalon) {
      const b = this.bBalon, hay = carrera && C.quedaBalon(R, p), tiro = hay && C.objetivoBalon(R, p);
      [this.balI, this.balT].forEach((o) => o.setVisible(carrera).setAlpha(hay ? 1 : 0.35));
      this.balG.clear();
      if (carrera) this.balG.fillStyle(tiro && this.time.now % 500 < 300 ? 0xffcf3f : 0x14101e, hay ? 1 : 0.5).fillCircle(b.x, b.y, 25).fillStyle(0x2b1f4a, hay ? 1 : 0.5).fillCircle(b.x, b.y, 22);
    }
    if (this.batG) {
      const b = p.bat, y = this.batT.y;
      this.batT.setVisible(carrera);
      this.batG.clear();
      if (carrera) {
        this.batG.fillStyle(0x14101e, 0.62).fillRect(3, y - 3, 92, 24).fillStyle(0x14101e).fillRect(6, y + 10, 86, 8)
          .fillStyle(b > 0.4 ? 0x5ad45a : b > 0.15 ? 0xffcf3f : 0xff4a3a).fillRect(7, y + 11, 84 * b, 6);
        if (b < p.M.paraIA && !p.avisado && p.vuelta < D.vueltas - 1) { p.avisado = true; this.decir(null, T.cargar, 3600); }
        if (b > 0.9) p.avisado = false;
      }
    }
  }

  // lo que sueltan los pilotos cuando les pasa algo (vida.json): cada cosa, una vez por carrera
  comentan(time) {
    const R = this.R;
    if (R.fase !== 'carrera' || this.modo !== 'corre' || time < (this.mira || 0)) return;
    this.mira = time + 400;
    const orden = C.ranking(R), dichos = this.dichos;
    R.vivos.forEach((c) => {
      const pos = orden.indexOf(c), era = c.posEra ?? pos;
      c.posEra = pos;
      const k = c.sup === C.BOXES ? 'boxes' : c.sup === C.HIERBA ? 'hierba' : pos < era && c.dist > 300 ? 'adelanta' : null;
      if (!k || this.globo || dichos.has(k + c.id) || this.oculto(c.id)) return;
      const f = comenta(`premi:${k}`, [c.id], { siempre: true });
      if (!f) return;
      dichos.add(k + c.id);
      this.habla(c.id, f.texto, 3200);
    });
  }

  // ---------- el podio ----------

  podio() {
    const { T, D, R } = this, F = D.frases;
    this.orden = C.acabar(R);
    motor.stop();
    this.modo = 'podio';
    this.cameras.main.setScroll(0, 0);
    this.children.list.slice().forEach((o) => o.setVisible(false));
    const y0 = H > 330 ? 24 : 18, alto = Math.min(H - y0 - 58, 270);
    this.add.rectangle(0, 0, W, H, 0x22173f).setOrigin(0).setDepth(90);
    const f = fondo(this, G('podio_fondo_2x'), { x: 0, y: y0, w: W, h: alto }, [159, 213], [W / 2, y0 + alto]);
    f.img.setDepth(91);
    const caja = y0 + alto;
    this.add.rectangle(0, 0, W, y0, 0x22173f).setOrigin(0).setDepth(92);
    this.add.rectangle(0, caja, W, H - caja, 0x22173f).setOrigin(0).setDepth(92);
    const pos = this.orden.indexOf(R.player) + 1, p = R.player;
    this.cartel = addText(this, W / 2, Math.round(y0 / 2) - 4, `${T.podio}  -  ${fmt(T.fin, { p: pos, t: marca(p.fin, true) })}`, COLORS.acc).setOrigin(0.5, 0).setDepth(94);
    const E = f.s, sitio = [[159, 143], [83, 158], [234, 171]];
    this.orden.slice(0, 3).forEach((c, i) => {
      const [x, y] = f.at(...sitio[i]);
      const m = this.add.sprite(x, y, `${c.id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(1.8 * E).setDepth(93);
      this.tweens.add({ targets: m, y: y - 6, duration: 260, yoyo: true, repeat: -1, delay: i * 130, ease: 'Quad.out' });
      const n = addText(this, x, y + 12 * E, `${i + 1}\n${charName(c.id)}`, '#2b1f4a').setOrigin(0.5, 0).setAlign('center').setShadow(0, 0, '#000', 0, false, false).setDepth(93);
      if (n.width > 66 * E) n.setScale((66 * E) / n.width);
      if (i === 0) this.add.image(x + 22 * E, y - 4, mk(G('trofeo'))).setOrigin(0.5, 1).setDepth(93);
    });
    this.caja = addBox(this, 4, caja + 2, W - 8, H - caja - 6).setDepth(93);
    this.cajaT = addText(this, 14, caja + 12, '').setWordWrapWidth(W - 28, true).setDepth(94);
    const L = ['primero', 'segundo', 'tercero'];
    this.guion = [2, 1, 0].map((i) => ({ id: this.orden[i].id, txt: F[this.orden[i].id][L[i]] }));
    const ult = this.orden[this.orden.length - 1], lento = pos > 3 ? comenta('premi:lento', [this.me], { siempre: true, vars: { t: marca(p.fin, true) } }) : null;
    const cola = comenta('premi:ultimo', [ult.id], { siempre: true }) || lento;
    if (cola) this.guion.push({ id: cola.id, txt: cola.texto });
    if (Math.random() < D.sesion.javiProb) this.guion.push({ id: 'javi', txt: F.javi.podio });
    this.resto = this.orden.slice(3).map((c, i) => `${i + 4} ${charName(c.id)}`).join('   ');
    // el récord se guarda al llegar al podio, aunque luego no se pase de ahí
    const nuevo = save.recordCarrera(p.fin, p.mejor, pos);
    this.resultado = { kind: 'carrera', nuevo, time: p.mejor, pos, win: pos <= 3, lines: [fmt(T.fin, { p: pos, t: marca(p.fin, true) }), fmt(T.finVuelta, { t: marca(p.mejor, true) })] };
    this.podioAt = { x: f.at(0, 0)[0], y: f.at(0, 205)[1], E };
    if (this.orden[0] === p) sfx.fanfare();
    this.siguiente();
  }

  siguiente() {
    const g = this.guion.shift();
    if (!g) { this.modo = 'fin'; this.scene.stop(); this.onEnd(this.resultado); return; }
    if (g.id === 'javi') { // llega cuando ya está todo recogido
      const s = this.add.sprite(W + 14, this.podioAt.y, 'javi_mapa', standFrame('left')).setOrigin(0.5, 1).setScale(1.8 * this.podioAt.E).setDepth(94);
      s.play('javi_andar_left', true);
      this.tweens.add({ targets: s, x: W - 34, duration: 1100, onComplete: () => s.stop().setFrame(standFrame('left')) });
    }
    sfx.page();
    this.cajaT.setText(`${charName(g.id)}: ${g.txt}${this.guion.length ? '' : `\n\n${this.resto}`}`);
    this.sigue = this.time.now + 6000;
    pantallaFinal(this, { x: W - 50, y: H - 3 }); // cada frase del podio, y sobre todo la última
  }

  updatePodio() {
    if (input.a || (input.b && input.acepta)) { input.consume(); this.siguiente(); } else if (this.time.now > this.sigue && this.guion.length) this.siguiente();
  }
}
