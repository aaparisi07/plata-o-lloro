import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, addBox, COLORS, fitText } from '../systems/dialog.js';
import { adelanta, hiRes, loadMini, pic, fitTo } from '../systems/minigfx.js';
import { standFrame } from './BootScene.js';

// Antes del Gran Premi: quién conduce (con la ficha de su coche: tres números y su manía) y la dificultad.
// Los coches, las manías en una línea y los niveles están en data/carrera.json (coches, textos.niveles).
// init({ first, nivel, extra, onDone({ me, nivel }), onBack })

export default class PilotoScene extends Phaser.Scene {
  constructor() { super('Piloto'); }

  init({ first, nivel, extra, onDone, onBack }) {
    Object.assign(this, { first, nivel, extra: extra || [], onDone, onBack });
  }

  preload() { loadMini(this, 'carreraCoches'); }

  create() {
    hiRes(this);
    this.add.rectangle(0, 0, W, H, 0x22173f).setOrigin(0);
    const T = this.T = data.carrera.textos;
    this.head = addText(this, W / 2, 7, '', COLORS.acc).setOrigin(0.5, 0);
    const bajo = H < 300, FICHA = bajo ? 104 : 126, fila = this.fila = bajo ? 13 : 17; // en pantallas bajas, todo más junto
    const top0 = 20, hueco = H - FICHA - 18 - top0;
    // los pilotos
    this.order = [...data.characters.order, ...this.extra];
    const filas = Math.ceil(this.order.length / 5), ch = Math.min(56, Math.floor(hueco / filas));
    const y0 = top0 + Math.floor((hueco - filas * ch) / 2);
    this.cards = this.order.map((id, i) => {
      const r = { x: 12 + (i % 5) * 61, y: y0 + Math.floor(i / 5) * ch, w: 56, h: ch - 4 };
      const frame = this.add.graphics();
      const sprite = this.add.sprite(r.x + 28, r.y + r.h - 14, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(Math.min(1, (r.h - 16) / 34));
      const cabe = r.h > 34; // si no, solo el nombre
      const name = addText(this, r.x + 28, r.y + (cabe ? r.h - 12 : (r.h - 8) / 2), charName(id)).setOrigin(0.5, 0);
      fitText(name, 50);
      return { id, r, frame, sprite, name, cabe };
    });
    // la dificultad
    this.ids = Object.keys(T.niveles);
    const oh = Math.min(46, Math.floor(hueco / 3) - 4), oy = top0 + Math.floor((hueco - 3 * (oh + 4)) / 2);
    this.ops = this.ids.map((id, i) => {
      const r = { x: 24, y: oy + i * (oh + 4), w: W - 48, h: oh };
      const frame = this.add.graphics();
      const s = Math.min(13, oh - 17), m = Math.round((oh - s - 8) / 2);
      const name = addText(this, W / 2, r.y + m, T.niveles[id].nombre).setOrigin(0.5, 0);
      const txt = addText(this, W / 2, r.y + m + s, T.niveles[id].txt, COLORS.soft).setOrigin(0.5, 0);
      fitText(txt, r.w - 16);
      return { id, r, frame, cosas: [name, txt], name };
    });
    // la ficha
    const fy = this.fy = H - FICHA - 14;
    addBox(this, 4, fy, W - 8, FICHA);
    this.fg = this.add.graphics();
    this.quien = addText(this, 88, fy + 11, '', COLORS.acc);
    this.labs = ['vel', 'acel', 'agarre'].map((k, i) => addText(this, 88, fy + 31 + i * fila, T.numeros[k]));
    this.coche = null;
    this.mania = addText(this, W / 2, fy + FICHA - (bajo ? 17 : 20), '').setOrigin(0.5, 0);
    this.help = addText(this, W / 2, H - 11, '', COLORS.soft).setOrigin(0.5, 0);
    this.sel = Math.max(0, this.order.indexOf(this.first));
    this.niv = Math.max(0, this.ids.indexOf(this.nivel));
    this.paso = 'piloto';
    this.refresh();
    adelanta(this, 'carrera', 'carreraBalon'); // los gráficos de la carrera, mientras eliges
  }

  refresh() {
    const T = this.T, elige = this.paso === 'piloto', id = this.order[this.sel];
    this.head.setText(elige ? T.eligeCoche : T.eligeNivel);
    this.help.setText(elige ? T.ayudaPiloto : T.ayudaNivel);
    const caja = (c, on) => c.frame.setVisible(true).clear().fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(c.r.x, c.r.y, c.r.w, c.r.h)
      .fillStyle(0x14101e).fillRect(c.r.x + 2, c.r.y + 2, c.r.w - 4, c.r.h - 4);
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      [c.frame, c.sprite, c.name].forEach((o) => o.setVisible(elige));
      if (!elige) return;
      c.sprite.setVisible(c.cabe);
      caja(c, on);
      c.name.setColor(on ? COLORS.acc : COLORS.ink);
      if (on) c.sprite.play(`${c.id}_andar_down`, true); else c.sprite.stop().setFrame(standFrame('down'));
    });
    this.ops.forEach((o, i) => {
      [o.frame, ...o.cosas].forEach((x) => x.setVisible(!elige));
      if (!elige) { caja(o, i === this.niv); o.name.setColor(i === this.niv ? COLORS.acc : COLORS.ink); }
    });
    const fila = this.fila, alto = fila * 3 + 37; // alto del trozo de carretera
    // la ficha de quien esté marcado (Javi no conduce)
    const C = data.carrera.coches[id], g = this.fg.clear(), fy = this.fy;
    this.coche?.destroy();
    this.coche = null;
    this.quien.setScale(1).setText(C ? `${charName(id)} · ${C.coche}` : charName(id));
    fitText(this.quien, W - 104);
    this.labs.forEach((l) => l.setVisible(!!C));
    this.mania.setScale(1).setText(C ? C.mania : T.javiNo).setColor(COLORS.ink);
    fitText(this.mania, W - 28);
    if (!C) return;
    g.fillStyle(0x4a4852).fillRect(14, fy + 10, 62, alto).fillStyle(0xf4ead5).fillRect(16, fy + 10, 2, alto).fillRect(72, fy + 10, 2, alto);
    this.coche = fitTo(pic(this, 45, fy + 10 + alto / 2, `carrera/coche_${id}`), 44, alto - 12);
    ['vel', 'acel', 'agarre'].forEach((k, i) => {
      for (let n = 0; n < 5; n++) g.fillStyle(n < C[k] ? 0xffcf3f : 0x14101e).fillRect(178 + n * 25, fy + 30 + i * fila, 22, 9);
    });
  }

  update() {
    const elige = this.paso === 'piloto', d = input.dir;
    if (d) {
      if (elige) {
        const n = this.order.length, s = this.sel;
        if (d === 'left') this.sel = (s + n - 1) % n;
        if (d === 'right') this.sel = (s + 1) % n;
        if (d === 'down') this.sel = s + 5 < n ? s + 5 : s % 5;
        if (d === 'up') this.sel = s >= 5 ? s - 5 : Math.min(n - 1, s + (Math.ceil(n / 5) - 1) * 5);
      } else if (d === 'up' || d === 'down') this.niv = (this.niv + (d === 'down' ? 1 : 2)) % 3;
      sfx.cursor();
      this.refresh();
    }
    if (input.b) {
      input.consume();
      sfx.cursor();
      if (!elige) { this.paso = 'piloto'; this.refresh(); input.quieta(); return; }
      this.scene.stop();
      this.onBack?.();
      return;
    }
    if (!input.a) return;
    if (input.aTap) { // tocar a uno enseña su ficha; tocarlo otra vez lo elige. La dificultad, al primer toque
      const L = elige ? this.cards : this.ops, k = L.findIndex(({ r }) => input.tocado(r.x, r.y, r.w, r.h));
      input.consume();
      if (k < 0) return;
      if (elige && k !== this.sel) { this.sel = k; sfx.cursor(); this.refresh(); return; }
      if (!elige) this.niv = k;
    }
    input.consume();
    const id = this.order[this.sel];
    if (elige) {
      if (!data.carrera.coches[id]) { sfx.bump(); return; } // Javi no contesta
      sfx.confirm();
      this.paso = 'nivel';
      this.refresh();
      input.quieta();
      return;
    }
    sfx.confirm();
    this.scene.stop();
    this.onDone({ me: id, nivel: this.ids[this.niv] });
  }
}
