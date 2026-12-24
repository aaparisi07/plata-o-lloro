import Phaser from 'phaser';
import { data } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, drawBox, COLORS } from '../../systems/dialog.js';

// La pausa de los minijuegos de los viajes (la caravana, el Sella, las alpacas, el museo, la cocina, el karting y el
// truc de Asturias), encima del minijuego: ChapterScene.play la lanza con él. B (o el botón de arriba a la derecha,
// en los que B ya hace algo: frenar en el karting, el historial del truc) para el minijuego y abre Seguir / Salir del
// minijuego (¿seguro?). Salir cuenta como no conseguido y el capítulo sigue. Y cuando el minijuego enseña su
// resultado, la A no cuenta durante 1 s, para que machacándola no te lo saltes.
// init({ mini, usaB, salir }): mini = la clave de la escena; salir() = lo que hace el capítulo al dejarlo.
// (La entrada de Phaser va apagada en todo el juego: el botón se mira con input.tocado.)
const FIN = (s) => !!(s.over || s.waitA || ['done', 'gameEnd', 'end'].includes(s.phase));

export default class HPausaMiniScene extends Phaser.Scene {
  constructor() { super('HPausaMini'); }

  init({ mini, usaB = false, salir }) { Object.assign(this, { mini, usaB, salir, box: null, fin: false }); }

  create() {
    const x = W - 26, y = 6;
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(0x14101e, 0.8).fillRoundedRect(x, y, 20, 18, 3).fillStyle(0xf4ead5).fillRect(x + 6, y + 5, 3, 8).fillRect(x + 11, y + 5, 3, 8);
    this.boton = g;
    this.rect = [x - 6, y - 6, 32, 30];
    // antes que el minijuego en cada fotograma: el toque del botón (o B) no le llega como A (o como B) al juego
    this.miraAntes = () => {
      if (this.box || this.fin) return;
      if (input.tocado(...this.rect) || (!this.usaB && input.b)) this.abrir();
    };
    // (sys.events: la caravana usa this.events para su lista de sucesos de la carretera)
    this.escena.sys.events.on('preupdate', this.miraAntes);
    this.sys.events.once('shutdown', () => this.escena?.sys.events.off('preupdate', this.miraAntes));
  }

  get escena() { return this.scene.get(this.mini); }

  abrir() {
    const P = data.historia.ui.pausaMini;
    this.scene.pause(this.mini);
    input.consume();
    sfx.page?.();
    this.show(P.titulo, [
      [P.seguir, () => this.cerrar()],
      [P.salir, () => this.show(P.seguro, [[P.no, () => this.cerrar()], [P.si, () => this.dejar()]])],
    ]);
  }

  show(title, opts) {
    this.box?.destroy();
    this.opts = opts;
    this.sel = 0;
    const w = 220, x = (W - w) / 2;
    const t = addText(this, W / 2, 0, title, COLORS.acc).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 24, true);
    const h = t.height + 26 + opts.length * 18, y = Math.round((H - h) / 2);
    t.setY(y + 10);
    const g = drawBox(this.add.graphics().fillStyle(0x000000, 0.55).fillRect(0, 0, W, H), x, y, w, h);
    this.rows = opts.map(([label], i) => addText(this, x + 16, y + t.height + 22 + i * 18, label));
    this.box = this.add.container(0, 0, [g, t, ...this.rows]).setDepth(20);
    this.paint();
    input.quieta(300);
  }

  paint() { this.rows.forEach((r, i) => r.setText(`${i === this.sel ? '▶' : ' '} ${this.opts[i][0]}`).setColor(i === this.sel ? COLORS.acc : COLORS.ink)); }

  cerrar() {
    this.box?.destroy();
    this.box = null;
    input.consume();
    this.scene.resume(this.mini);
  }

  dejar() {
    this.box?.destroy();
    this.box = null;
    input.consume();
    this.scene.stop(this.mini);
    const fn = this.salir;
    this.scene.stop();
    fn?.();
  }

  update() {
    const s = this.escena;
    if (!s || !s.sys.settings.active && !s.sys.isPaused()) { if (!this.box) this.scene.stop(); return; }
    if (this.box) {
      const n = this.opts.length;
      const d = input.dir;
      if (d === 'up' || d === 'down') { input.consume(); this.sel = (this.sel + (d === 'down' ? 1 : n - 1)) % n; sfx.cursor?.(); this.paint(); return; }
      if (input.b) { this.cerrar(); return; }
      if (input.a) { sfx.confirm?.(); this.opts[this.sel][1](); }
      return;
    }
    // el resultado en pantalla: la A no cuenta el primer segundo, y ya no hay pausa
    const fin = FIN(s);
    if (fin && !this.fin) { input.final(); this.boton.setVisible(false); }
    this.fin = fin;
  }
}
