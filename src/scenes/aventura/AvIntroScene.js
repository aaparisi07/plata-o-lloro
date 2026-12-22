import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { nuevaPartida, guardar } from '../../systems/aventura.js';
import { U, say, pedirTexto } from './avui.js';
import { cover } from './kit.js';

// Inicio de la Aventura (docs/aventura-fase1.md, sección 1): fallero o fallera y el nombre (máx. 10 letras,
// con una caja de texto HTML como la del Pasapalabra). Luego te despiertas en tu casa de Marxalenes.
export default class AvIntroScene extends Phaser.Scene {
  constructor() { super('AvIntro'); }

  create() {
    this.T = U.intro;
    this.cameras.main.setBackgroundColor('#1a1230');
    this.phase = 'talk';
    this.sel = 0;
    this.run();
  }

  // la premisa (docs/aventura-historia.md) sobre las ilustraciones de la Apuntà y de la plaza del Ayuntamiento
  async premisa() {
    const area = { y: 0, h: H - 72 };
    for (const k of ['casal', 'plaza']) {
      const im = cover(this, `esc_intro_${k}`, area, 'ancho').setAlpha(0);
      this.tweens.add({ targets: im, alpha: 1, duration: 600 });
      this.tweens.add({ targets: im, scale: im.scale * 1.06, duration: 9000, ease: 'Sine.easeInOut' });
      await say(this, this.T.premisa[k]);
      await new Promise((r) => this.tweens.add({ targets: im, alpha: 0, duration: 450, onComplete: () => { im.destroy(); r(); } }));
    }
  }

  async run() {
    const T = this.T;
    await this.premisa();
    await say(this, T.bienvenida);
    // elegir fallero o fallera
    this.phase = 'sexo';
    addText(this, W / 2, 20, T.sexo, COLORS.acc).setOrigin(0.5, 0);
    const cy = Math.round(H * 0.42);
    this.cards = ['chico', 'chica'].map((k, i) => {
      const x = W / 2 + (i ? 64 : -64);
      const g = this.add.graphics();
      const im = this.add.image(x, cy + 44, `ent_prota_${k}`).setOrigin(0.5, 1);
      const t = addText(this, x, cy + 54, T[k], COLORS.ink).setOrigin(0.5, 0);
      return { x, g, im, t };
    });
    this.cy = cy;
    this.drawCards();
    this.sexo = await new Promise((res) => { this.pickSexo = res; });
    // el nombre
    this.phase = 'nombre';
    const nombre = await pedirTexto(this, { titulo: T.nombre, placeholder: T.placeholder, max: AV.reglas.inicio.nombreMax, boton: T.aceptar });
    const n = nombre || T.porDefecto[this.sexo];
    nuevaPartida(AV.reglas, { sexo: this.sexo, nombre: n });
    guardar();
    await say(this, T.listo);
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('AvWorld', { nueva: true }));
  }

  drawCards() {
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      c.g.clear();
      c.g.fillStyle(0x14101e).fillRect(c.x - 52, this.cy - 60, 104, 132);
      c.g.fillStyle(on ? 0xffcf3f : 0x5a4a86).fillRect(c.x - 50, this.cy - 58, 100, 128);
      c.g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(c.x - 48, this.cy - 56, 96, 124);
      c.t.setColor(on ? COLORS.acc : COLORS.ink);
      c.im.setAlpha(on ? 1 : 0.6);
    });
  }

  update() {
    if (this.phase !== 'sexo') return;
    const d = input.dir;
    if (d === 'left' || d === 'right') { this.sel = 1 - this.sel; sfx.cursor(); this.drawCards(); }
    if (input.a) {
      input.consume();
      sfx.confirm();
      this.phase = 'wait';
      this.pickSexo(this.sel ? 'chica' : 'chico');
    }
    if (input.b) { input.consume(); this.scene.start('AvTitle'); }
  }
}

