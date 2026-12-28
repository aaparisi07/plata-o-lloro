import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { nuevaPartida, guardar, av } from '../../systems/aventura.js';
import { U, say, say1, pedirTexto, cargarGrupos, PARA_MAPA } from './avui.js';
import { cover, kbox, kt, KC } from './kit.js';
import { music } from '../../systems/avaudio.js';

// Inicio de la Aventura (docs/aventura-fase1.md, sección 1): fallero o fallera y el nombre (máx. 10 letras,
// con una caja de texto HTML como la del Pasapalabra). Luego te despiertas en tu casa de Marxalenes.
export default class AvIntroScene extends Phaser.Scene {
  constructor() { super('AvIntro'); }

  preload() { cargarGrupos(this, [...PARA_MAPA, 'intro']); }

  create() {
    this.T = U.intro;
    this.cameras.main.setBackgroundColor('#1a1230');
    music(AV.audio.titulo);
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
    this.t0 = this.time.now; // la A que venías machacando no elige sin verlo
    this.sexoT = addText(this, W / 2, 20, T.sexo, COLORS.acc).setOrigin(0.5, 0);
    const cy = Math.round(H * 0.42);
    this.cards = ['chico', 'chica'].map((k, i) => {
      const x = W / 2 + (i ? 64 : -64);
      const g = kbox(this, x - 52, cy - 60, 104, 144);
      const im = this.add.image(x, cy + 44, `ent_prota_${k}`).setOrigin(0.5, 1);
      const t = kt(this, x, cy + 52, T[k], KC.ink).setOrigin(0.5, 0);
      return { x, g, im, t };
    });
    this.cy = cy;
    this.drawCards();
    this.sexo = await new Promise((res) => { this.pickSexo = res; });
    // el nombre
    this.phase = 'nombre';
    // el cuadro del nombre va arriba del todo y las cartas bajan: que no tape las cabezas
    this.cards.forEach((c) => [c.g, c.im, c.t].forEach((o) => { o.y += 46; }));
    this.sexoT.setVisible(false);
    let nombre = '';
    for (;;) {
      nombre = await pedirTexto(this, { titulo: T.nombre, placeholder: T.placeholder, max: AV.reglas.inicio.nombreMax, boton: T.aceptar, arriba: 0.01 });
      if (nombre) break;
      // QA final: VALE sin nombre ya no pasa en silencio: se avisa del nombre que te toca
      const r = await say1(this, T.sinNombre, { n: T.porDefecto[this.sexo] }, [T.sinNombreSi, T.sinNombreNo]);
      if (r === 0) break;
    }
    const n = nombre || T.porDefecto[this.sexo];
    nuevaPartida(AV.reglas, { sexo: this.sexo, nombre: n });
    // ¿modo fácil? (se puede cambiar luego en OPCIONES)
    this.cards.forEach((c) => { c.g.destroy(); c.im.destroy(); c.t.destroy(); });
    this.sexoT.destroy();
    this.add.image(W / 2, Math.round(H * 0.42) + 40, `ent_prota_${this.sexo}`).setOrigin(0.5, 1);
    const r = await say1(this, T.facil, {}, [T.facilSi, T.facilNo]);
    av.facil = r === 1;
    await say(this, av.facil ? T.facilPuesto : T.normalPuesto);
    guardar();
    await say(this, T.listo);
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('AvWorld', { nueva: true }));
  }

  drawCards() {
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      c.g.setTint(on ? 0xffffff : 0xb8b0c8);
      c.t.setColor(on ? KC.acc : KC.ink);
      c.im.setAlpha(on ? 1 : 0.6);
    });
  }

  update() {
    if (this.phase !== 'sexo') return;
    const d = input.dir;
    if (d === 'left' || d === 'right') { this.sel = 1 - this.sel; sfx.cursor(); this.drawCards(); }
    if (input.a && this.time.now - this.t0 < 400) { input.consume(); return; }
    if (input.a) {
      input.consume();
      sfx.confirm();
      this.phase = 'wait';
      this.pickSexo(this.sel ? 'chica' : 'chico');
    }
    if (input.b) { input.consume(); this.scene.start('AvTitle'); }
  }
}

