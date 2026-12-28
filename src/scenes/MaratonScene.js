import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { pantallaFinal } from '../systems/pantallaFinal.js';
import { input } from '../systems/input.js';
import { sfx, beep } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { comenta } from '../systems/vida.js';
import { W, H, addText, addBox, COLORS, pie } from '../systems/dialog.js';
import { Pausa } from '../systems/pausa.js';
import { marca } from './MinisScene.js';
import { Capa, fitPic, hiRes, loadMini, mk, pic } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';

// Media maratón de Valencia (docs/fase5.md, sección 5.4): ritmo con ◀ ▶ alternados, vista lateral.
// Ciudad de las Artes → el Turia → meta en la pasarela azul. Ra corre a tu lado (Alex si eres Ra).
// Las huellas de abajo se iluminan cuando toca pisar con ese pie. El ritmo empieza tranquilo y sube poco
// a poco (sin llegar nunca a ser frenético). Fallar un paso solo frena un poco.
// Energía que baja y avituallamientos (A al pasar). En el km 15 a Ra le da la pájara: mantén A para
// tirar de él y sigue pisando cuando toque. init({ me, onEnd }) → onEnd({ kind: 'min', value, lines })
// La carrera dura modos.maraton.segundosReales a ritmo perfecto (antes 150 s, ahora 62: unos 65 s jugando bien).
// Lo que va por km (fondo, energía, ventana del agua) se escala con ese tiempo para que se juegue igual.

const KM = 21.1;
const BEAT_START = 0.84; // segundos entre pasos al principio
const BEAT_END = 0.6; // y al final (nunca más rápido que esto)
const WIN = 0.32; // margen para ir al ritmo, en fracción del paso (antes ±0,13 s)
const MISS = 0.965; // lo que te frena un paso fallado (poco)
const AGUA = [4, 8, 12, 18.5]; // avituallamientos (km)
const PAJARA = 15;
const PULL_SECONDS = 8;
const PULL_GRACE = 2; // segundos que puedes soltar A sin que se quede atrás

export default class MaratonScene extends Phaser.Scene {
  constructor() { super('Maraton'); }

  init({ me, onEnd, onExit }) {
    this.dichos = new Set();
    this.onExit = onExit;
    this.me = me;
    this.mate = me === 'ra' ? 'alex' : 'ra';
    this.onEnd = onEnd;
  }

  preload() { loadMini(this, 'maraton'); }

  create() {
    hiRes(this);
    const T = data.modos.maraton;
    this.T = T;
    this.kmPerSec = KM / T.segundosReales; // a ritmo perfecto
    this.pxKm = 2600 * T.segundosReales / 150; // píxeles de fondo por km (el fondo corre a la misma velocidad que antes)
    this.aguaKm = 1.8 * this.kmPerSec; // medio margen del avituallamiento: ~1,8 s
    this.ground = Math.round(H * 0.62);
    this.buildScene();
    this.runner = this.add.sprite(W * 0.42, this.ground, `${this.me}_mapa`, standFrame('right')).setOrigin(0.5, 1).setScale(2).setDepth(10);
    this.mateS = this.add.sprite(W * 0.42 - 34, this.ground - 6, `${this.mate}_mapa`, standFrame('right')).setOrigin(0.5, 1).setScale(2).setDepth(9);
    this.add.rectangle(0, 0, W, 40, 0x14101e, 0.6).setOrigin(0).setDepth(49);
    this.hud = addText(this, 6, 4, '', COLORS.acc).setDepth(50);
    this.hudR = addText(this, W - 6, 4, '', COLORS.ink).setOrigin(1, 0).setDepth(50);
    this.tramo = addText(this, W / 2, 16, '', COLORS.soft).setOrigin(0.5, 0).setDepth(50);
    this.bar = this.add.graphics().setDepth(50);
    addText(this, 6, 28, T.energia, COLORS.soft).setDepth(50);
    this.pad = this.add.graphics().setDepth(50);
    this.fb = addText(this, W / 2, this.ground + 18, '', COLORS.acc).setOrigin(0.5, 0).setDepth(51);
    this.msg = addText(this, W / 2, 44, '', COLORS.ink).setOrigin(0.5, 0).setDepth(51).setBackgroundColor('#14101ecc').setPadding(4, 3, 4, 3).setVisible(false).setWordWrapWidth(W - 20, true).setAlign('center');
    this.help = pie(this, T.ayuda);
    Object.assign(this, {
      t: 0, km: 0, v: 0.8, energy: 100, bn: 0, bt: 1.2, hit: -1, lit: { left: 0, right: 0 },
      agua: AGUA.map(() => false), pull: null, pulled: false, dropped: false, phase: 'intro', mateOff: 0,
    });
    this.pausa = new Pausa(this, { boton: { x: W - 26, y: H - 24 - this.help.alto }, salir: () => { this.scene.stop(); this.onExit?.(); } });
    this.card([T.intro], () => { this.phase = 'run'; });
  }

  // capas de fondo (lejos → público → asfalto), mesas de agua, arco de meta y huellas
  buildScene() {
    const G = this.G = data.graficos.maraton;
    const gy = this.ground;
    this.add.rectangle(0, 0, W, gy, 0x6cb5fa).setOrigin(0); // el cielo del dibujo, hacia arriba
    this.add.rectangle(0, gy, W, H - gy, 0x625e6f).setOrigin(0);
    const top = gy - 60 * G.publico.escala;
    this.add.rectangle(0, top - 60, W, 60, 0x8fb4c8).setOrigin(0); // el hueco de la cúpula del dibujo
    this.far = new Capa(this, 'maraton/fondo_lejano', top - 78 * G.lejano.escala, G.lejano.escala);
    this.crowd = new Capa(this, 'maraton/publico', gy - 84 * G.publico.escala, G.publico.escala);
    this.crowd.each((im) => im.setTint(0xc4c8dc)); // un poco más apagado, para que resalten los que corren
    this.road = new Capa(this, 'maraton/asfalto', gy - 5, G.asfalto.escala);
    this.tables = AGUA.map(() => pic(this, -200, gy + 3, 'maraton/mesa_agua', G.mesa).setOrigin(0.5, 1).setDepth(4));
    // el arco: por detrás de los que corren
    this.arch = pic(this, -400, gy + 6, 'maraton/arco_meta', G.arco).setOrigin(0.5, 1).setDepth(5);
    this.cup = fitPic(this, 0, 0, 'maraton/vaso_agua', 20, 22).setDepth(52).setVisible(false);
    // las huellas: apagada (oscura) y encendida encima
    this.padY = Math.min(H - 64, gy + 48);
    this.feet = {};
    [['left', 'izq', -34], ['right', 'der', 34]].forEach(([d, f, dx]) => {
      const mkFoot = () => pic(this, W / 2 + dx, this.padY, `maraton/huella_${f}`, G.huella).setDepth(51);
      this.feet[d] = { off: mkFoot().setTint(0x4a4a78), on: mkFoot().setAlpha(0), x: W / 2 + dx };
    });
  }

  // el vaso que coges al pasar
  drink() {
    const c = this.cup.setPosition(this.runner.x + 26, this.ground - 40).setVisible(true).setAlpha(1);
    this.tweens.add({ targets: c, x: this.runner.x + 6, y: this.ground - 52, alpha: 0, delay: 180, duration: 420, onComplete: () => c.setVisible(false) });
  }

  card(lines, cb) {
    const box = addBox(this, 16, H / 2 - 50, W - 32, 100).setDepth(60);
    const t = addText(this, W / 2, H / 2 - 40, lines.join('\n\n'), COLORS.ink).setOrigin(0.5, 0).setDepth(61).setWordWrapWidth(W - 52, true).setAlign('center');
    const a = addText(this, W / 2, H / 2 + 36, 'A', COLORS.acc).setOrigin(0.5, 0).setDepth(61);
    this.cardOn = { items: [box, t, a], cb };
  }

  feedback(text, color) {
    this.fb.setText(text).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.fb);
    this.tweens.add({ targets: this.fb, alpha: 0, delay: 250, duration: 300 });
  }

  beatGap() { return BEAT_START - (BEAT_START - BEAT_END) * Math.min(1, this.km / KM); }
  win() { return this.beatGap() * WIN; }
  want(n) { return n % 2 ? 'right' : 'left'; }

  // un paso: ◀ o ▶
  step(key) {
    const near = Math.abs(this.t - this.bt) <= this.win();
    if (near && key === this.want(this.bn) && this.hit !== this.bn) {
      this.hit = this.bn;
      this.v += (1 - this.v) * 0.28;
      this.lit[key] = 1;
      this.feedback(this.T.bien, '#5ad45a');
      beep(key === 'left' ? 520 : 620, 0.03, 'square', 0.03);
    } else if (this.hit !== this.bn || !near) {
      this.v *= MISS;
      this.feedback(this.T.fuera, '#ff6b6b');
      sfx.bump();
    }
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (this.pausa.update()) return;
    if (input.b && this.phase !== 'end') { this.pausa.open(); return; }
    if (this.cardOn) {
      if (input.a) { input.consume(); sfx.confirm(); this.cardOn.items.forEach((o) => o.destroy()); const cb = this.cardOn.cb; this.cardOn = null; cb(); }
      this.draw(time);
      return;
    }
    if (this.phase !== 'run') { this.draw(time); return; }
    this.t += dt;
    if (input.dir === 'left' || input.dir === 'right') this.step(input.dir);
    // los pasos que se pasan sin pisar frenan un poco; el siguiente llega según el ritmo de ese km
    while (this.t > this.bt + this.win()) {
      if (this.hit !== this.bn) this.v *= MISS;
      this.bn++;
      this.bt += this.beatGap();
    }
    this.lit.left = Math.max(0, this.lit.left - dt * 3);
    this.lit.right = Math.max(0, this.lit.right - dt * 3);
    // energía
    this.energy -= 2.27 * this.kmPerSec * this.v * dt; // la misma energía por km que antes
    if (this.energy <= 0) { this.energy = 0; this.v = Math.min(this.v, 0.55); }
    this.v = Phaser.Math.Clamp(this.v, 0.3, 1.25);
    this.km += this.kmPerSec * this.v * dt;
    // avituallamientos: A al pasar
    AGUA.forEach((at, i) => {
      if (this.agua[i]) return;
      const d = this.km - at;
      if (Math.abs(d) < this.aguaKm) {
        this.msg.setText(this.T.agua);
        if (input.a) { this.agua[i] = true; this.drink(); this.energy = Math.min(100, this.energy + 35); sfx.confirm(); this.feedback(this.T.aguaOk, '#5ad45a'); this.msg.setText(''); }
      } else if (d >= this.aguaKm && d < this.aguaKm * 1.3) this.msg.setText('');
    });
    // lo que se dice por el camino (vida.json), en su kilómetro y si no hay otro aviso puesto
    [['maraton:15', PAJARA - 0.5], ['maraton:turia', PAJARA + 2.6], ['maraton:meta', KM - 0.7]].forEach(([k, at]) => {
      if (this.km < at || this.dichos.has(k)) return;
      this.dichos.add(k);
      const c = comenta(k, k === 'maraton:meta' ? null : [this.me, this.mate], { siempre: true });
      if (c && !(this.pull && !this.pulled && !this.dropped)) this.msg.setText(`${c.nombre}: ${c.texto}`);
    });
    // la pájara del km 15: tirar de él con A mantenido PULL_SECONDS
    const M = data.minijuegos.maraton;
    if (!this.pull && this.km >= PAJARA) {
      this.pull = { left: PULL_SECONDS, off: 0 };
      this.msg.setText(`${charName(this.mate)}: ${M.pajara}\n${this.T.pajaraAyuda}`);
      sfx.bump();
    }
    if (this.pull && !this.pulled && !this.dropped) {
      this.pull.left -= dt;
      if (input.holdA) this.pull.off = Math.max(0, this.pull.off - dt * 2);
      else this.pull.off += dt;
      if (this.pull.off > PULL_GRACE) { this.dropped = true; this.msg.setText(M.soltado); sfx.bump(); }
      else if (this.pull.left <= 0) { this.pulled = true; this.msg.setText(`${charName(this.me)}: ${M.tirar}`); }
    }
    if (this.dropped) this.mateOff = Math.min(160, this.mateOff + 40 * dt);
    if (this.km >= KM) this.finish();
    this.draw(time);
  }

  finish() {
    this.phase = 'end';
    const T = this.T, M = data.minijuegos.maraton;
    const pen = this.dropped ? 180 : 0;
    const secs = Math.round(this.t * T.factorMarca + pen);
    sfx.fanfare();
    const lines = [fmt(T.marca, { t: marca(secs) })];
    if (this.dropped) lines.push(fmt(T.penal, { m: pen / 60 }));
    else lines.push(`${charName(this.me)}: ${M.final}`);
    this.card([T.meta, ...lines], () => {
      const cb = this.onEnd;
      this.scene.stop();
      cb({ kind: 'min', value: secs, win: !this.dropped, lines });
    });
    this.cardOn.items[2].setVisible(false);
    pantallaFinal(this, { y: H / 2 + 47 });
  }

  // ---------- pintar ----------

  draw(time) {
    this.msg.setVisible(!!this.msg.text);
    const T = this.T;
    const tramo = this.km < 7 ? 0 : this.km < 18 ? 1 : 2;
    this.tramo.setText(T.tramos[tramo]);
    const off = this.km * this.pxKm; // los metros a píxeles para el fondo
    const G = this.G;
    this.far.scroll(off * G.lejano.vel);
    this.crowd.scroll(off * G.publico.vel);
    this.road.scroll(off * G.asfalto.vel);
    // la pasarela azul del final: el asfalto se vuelve azul
    if (this.blue !== (tramo === 2)) { this.blue = tramo === 2; this.road.each((im) => (this.blue ? im.setTint(0x6f9dff) : im.clearTint())); }
    AGUA.forEach((at, i) => this.tables[i].setX(W * 0.42 + (at - this.km) * this.pxKm).setAlpha(this.agua[i] ? 0.6 : 1));
    this.arch.setX(W * 0.42 + (KM - this.km) * this.pxKm);
    // corredores
    const rate = 4 + 10 * this.v;
    [this.runner, this.mateS].forEach((s) => {
      if (this.phase === 'run') { if (!s.anims.isPlaying) s.play(`${s.texture.key.replace('_mapa', '')}_andar_right`); s.anims.timeScale = rate / 8; }
    });
    this.mateS.x = W * 0.42 - 34 - this.mateOff;
    // HUD: km, marca y energía
    this.hud.setText(fmt(T.km, { n: Math.min(KM, this.km).toFixed(1) }));
    this.hudR.setText(marca(this.t * T.factorMarca));
    const b = this.bar.clear();
    b.fillStyle(0x14101e).fillRect(70, 29, 120, 8);
    b.fillStyle(this.energy > 30 ? 0x5ad45a : 0xff6b6b).fillRect(71, 30, Math.round(118 * this.energy / 100), 6);
    if (this.pull && !this.pulled && !this.dropped) {
      b.fillStyle(0x14101e).fillRect(200, 29, 112, 8);
      b.fillStyle(input.holdA ? COLORS_HEX.acc : 0x8a8a9a).fillRect(201, 30, Math.round(110 * (1 - this.pull.left / PULL_SECONDS)), 6);
    }
    this.drawPad();
  }

  // las huellas: la del pie que toca se ilumina en su ventana, y se va llenando antes de que llegue
  drawPad() {
    const p = this.pad.clear();
    const y = this.padY, cx = W / 2;
    const run = this.phase === 'run';
    const gap = this.beatGap(), win = this.win();
    const want = this.want(this.bn);
    const until = this.bt - this.t; // segundos hasta el paso que toca
    [['left', cx - 34, -1], ['right', cx + 34, 1]].forEach(([d, x, side]) => {
      const mine = run && d === want;
      const inWin = mine && Math.abs(until) <= win;
      const coming = mine ? Phaser.Math.Clamp(1 - (until - win) / (gap - win), 0, 1) : 0;
      const ok = this.lit[d];
      // marco de la huella
      p.fillStyle(0x14101e, 0.92).fillRoundedRect(x - 22, y - 27, 44, 54, 8);
      if (inWin) p.lineStyle(2, 0xffcf3f).strokeRoundedRect(x - 23, y - 28, 46, 56, 9);
      // apagada → se va llenando → encendida (y en verde si has pisado bien)
      const on = this.feet[d].on;
      if (ok > 0) on.setAlpha(0.5 + 0.5 * ok).setTint(0x9dff6a);
      else if (inWin) on.setAlpha(1).clearTint();
      else on.setAlpha(0.45 * coming).clearTint();
      // qué tecla es: la flecha de debajo
      p.fillStyle(0xf4ead5).fillTriangle(x + side * 6, y + 32, x - side * 5, y + 28, x - side * 5, y + 36);
    });
  }
}

const COLORS_HEX = { acc: 0xffcf3f };
