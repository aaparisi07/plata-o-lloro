import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';
import { hayPartida, cargar, borrar, persistir, resumen, av } from '../../systems/aventura.js';
import { U, preloadAventura, makeAnims, tx, say1, flujoImportar, tiempoTxt } from './avui.js';

const KEY_CONSEJO = 'pol-historia-aventura-consejo';

// Pantalla de título de la Aventura (docs/aventura-fase1.md, sección 0): "PLATA O LLORO — L'AVENTURA".
// Carga aquí todos los gráficos de la Aventura (una vez) y deja continuar la partida guardada o empezar otra.
export default class AvTitleScene extends Phaser.Scene {
  constructor() { super('AvTitle'); }

  init(data) { this.volver = !!data?.volver; }

  preload() {
    const T = U.titulo;
    this.cameras.main.setBackgroundColor('#1a1230');
    const t = addText(this, W / 2, H / 2 - 16, T.cargando, COLORS.acc).setOrigin(0.5);
    const bar = this.add.graphics();
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(0x3d2c66).fillRect(60, H / 2, 200, 6).fillStyle(0xffcf3f).fillRect(60, H / 2, 200 * p, 6);
    });
    this.load.once('complete', () => { t.destroy(); bar.destroy(); });
    preloadAventura(this);
  }

  create() {
    makeAnims(this);
    persistir(); // que el navegador no borre la partida
    // de vuelta de los Viajes (beta): directo a la partida
    if (this.volver && cargar()) { this.scene.start('AvWorld', { cargada: true }); return; }
    this.busy = false;
    const T = U.titulo;
    this.T = T;
    this.cameras.main.setBackgroundColor('#1a1230');
    // fondo: cielo de falla con una traca de puntitos
    const g = this.add.graphics();
    for (let y = 0; y < H; y += 4) g.fillStyle(Phaser.Display.Color.GetColor(26 + y / 12, 18 + y / 18, 48 + y / 10)).fillRect(0, y, W, 4);
    for (let i = 0; i < 40; i++) g.fillStyle([0xffcf3f, 0xe8a04a, 0xf4ead5][i % 3]).fillRect((i * 97) % W, (i * 53) % Math.round(H * 0.45), 1, 1);
    const top = Math.round(H * 0.12);
    addText(this, W / 2, top, T.titulo, COLORS.acc, 16).setOrigin(0.5, 0);
    addText(this, W / 2, top + 24, T.sub, COLORS.ink, 16).setOrigin(0.5, 0);
    // los tres iniciales y los dos protas
    const by = top + 120;
    ['brasilla', 'anguileta', 'xufeta'].forEach((id, i) => {
      const im = this.add.image(W / 2 + (i - 1) * 86, by, `b_frente_${id}`).setOrigin(0.5, 1).setScale(0.75);
      this.tweens.add({ targets: im, y: by - 4, duration: 600 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    this.add.sprite(W / 2 - 14, by + 34, 'av_prota_chico', 0).setOrigin(0.5, 1);
    this.add.sprite(W / 2 + 14, by + 34, 'av_prota_chica', 0).setOrigin(0.5, 1);
    // opciones
    this.hay = hayPartida() && !!cargar();
    this.opts = [...(this.hay ? ['continuar'] : []), 'nueva', 'importar', 'volver'];
    const oy = Math.min(H - 82, by + 64);
    this.boxY = oy;
    addBox(this, 60, oy, W - 120, 14 + this.opts.length * 16);
    this.items = this.opts.map((k, i) => addText(this, 80, oy + 9 + i * 16, T[k], COLORS.ink));
    this.resumen = addText(this, W / 2, oy - 26, '', COLORS.soft).setOrigin(0.5, 0).setAlign('center');
    if (this.hay) {
      const r = resumen(av);
      this.resumen.setText(tx(T.resumen, { p: r.nombre, n: r.medallas, b: r.bichos, t: tiempoTxt(r.segundos) }));
    }
    addText(this, W / 2, H - 12, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.sel = 0;
    this.refresh();
    this.consejo();
  }

  // una vez: recomendar añadir la web a la pantalla de inicio (si no se ha abierto ya como app)
  async consejo() {
    let visto = true;
    try { visto = !!localStorage.getItem(KEY_CONSEJO); } catch { /* nada */ }
    const app = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
    if (visto || app) return;
    try { localStorage.setItem(KEY_CONSEJO, '1'); } catch { /* nada */ }
    this.busy = true;
    await say1(this, this.T.consejo);
    this.busy = false;
  }

  refresh() {
    this.items.forEach((t, i) => t.setText((i === this.sel ? '▶ ' : '  ') + this.T[this.opts[i]]).setColor(i === this.sel ? COLORS.acc : COLORS.ink));
  }

  async choose() {
    const k = this.opts[this.sel];
    if (k === 'volver') { this.scene.start('Mode'); return; }
    if (k === 'continuar') { cargar(); this.scene.start('AvWorld', { cargada: true }); return; }
    if (k === 'importar') {
      this.busy = true;
      const ok = await flujoImportar(this, this.hay);
      this.busy = false;
      if (ok) this.scene.start('AvWorld', { cargada: true });
      return;
    }
    if (this.hay) {
      // partida nueva: confirmación dos veces
      this.busy = true;
      const r = await say1(this, this.T.sobreescribir, {}, [this.T.si, this.T.no]);
      const r2 = r === 0 ? await say1(this, this.T.sobreescribir2, { p: resumen(av).nombre }, [this.T.si, this.T.no]) : 1;
      this.busy = false;
      if (r2 !== 0) return;
      borrar();
    }
    this.scene.start('AvIntro');
  }

  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? this.opts.length - 1 : 1)) % this.opts.length; sfx.cursor(); this.refresh(); }
    if (input.b) { sfx.page(); this.scene.start('Mode'); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.choose(); }
  }
}
