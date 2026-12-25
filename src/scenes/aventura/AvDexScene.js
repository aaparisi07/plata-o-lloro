import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { av } from '../../systems/aventura.js';
import { U, tx, typeChip, debilChip, frenteBicho, iconoBicho, cargarBrillantes, cargarGrupos, PARA_TODO } from './avui.js';

// La Bitxodex en el móvil (docs/aventura-fase1.md): los 110 bichos de bichos.json en orden, con los vistos y los
// capturados. Los no vistos salen como ??? y con la silueta en negro. A abre la ficha con sprite, tipos, zona, habilidad y texto.
export default class AvDexScene extends Phaser.Scene {
  constructor() { super('AvDex'); }

  preload() { cargarGrupos(this, PARA_TODO); }

  init(data) { this.d = data || {}; this.sel = this.d.sel || 0; this.ficha = false; }

  create() {
    this.list = AV.bichos.bichos;
    this.D = U.dex;
    // el móvil: una carcasa con la pantalla dentro
    const g = this.add.graphics();
    // la misma carcasa naranja del móvil del kit (ui/kit/movil.png), en grande
    g.fillStyle(0x0c0a14).fillRect(0, 0, W, H);
    g.fillStyle(0x6a1c02).fillRoundedRect(4, 2, W - 8, H - 4, 16);
    g.fillStyle(0xfc6a01).fillRoundedRect(6, 4, W - 12, H - 8, 14);
    g.fillStyle(0xd65303).fillRoundedRect(6, H - 22, W - 12, 18, { tl: 0, tr: 0, bl: 14, br: 14 });
    g.fillStyle(0x771d01).fillRoundedRect(12, 16, W - 24, H - 40, 4);
    g.fillStyle(0x5c1c01).fillRoundedRect(W / 2 - 18, 7, 36, 5, 2);
    this.sx = 14; this.sy = 18; this.sw = W - 28; this.sh = H - 44;
    g.fillStyle(0xf4ead5).fillRect(this.sx, this.sy, this.sw, this.sh);
    g.fillStyle(0xd93b3b).fillRect(this.sx, this.sy, this.sw, 18);
    addText(this, this.sx + 6, this.sy + 5, this.D.titulo, '#ffffff');
    this.sub = addText(this, this.sx + 6, this.sy + 22, tx(this.D.cuenta, { v: av.vistos.length, c: av.capturados.length, n: this.list.length }), '#5a4a86');
    this.help = addText(this, W / 2, H - 17, '', '#fff6e0').setOrigin(0.5, 0);
    this.layer = this.add.container(0, 0);
    this.rowH = 18;
    this.per = Math.floor((this.sh - 38) / this.rowH);
    this.draw();
    if (av.brillantes?.length) cargarBrillantes(this, av.brillantes).then(() => this.draw());
  }

  estado(b) { return av.capturados.includes(b.id) ? 2 : av.vistos.includes(b.id) ? 1 : 0; }

  draw() {
    this.layer.removeAll(true);
    if (this.ficha) { this.drawFicha(); return; }
    this.help.setText(this.D.ayuda);
    const top = Math.max(0, Math.min(this.sel - Math.floor(this.per / 2), this.list.length - this.per));
    this.top = top;
    const g = this.add.graphics();
    this.layer.add(g);
    for (let j = 0; j < this.per && top + j < this.list.length; j++) {
      const i = top + j, b = this.list[i], s = this.estado(b), on = i === this.sel;
      const y = this.sy + 34 + j * this.rowH;
      g.fillStyle(on ? 0xffcf3f : j % 2 ? 0xebe0c8 : 0xf4ead5).fillRect(this.sx + 2, y, this.sw - 4, this.rowH - 1);
      this.layer.add(addText(this, this.sx + 6, y + 5, String(i + 1).padStart(3, '0'), '#5a4a86'));
      if (s) {
        const ic = this.add.image(this.sx + 46, y + this.rowH / 2, iconoBicho({ id: b.id, brillante: av.brillantes?.includes(b.id) })).setScale(0.5);
        this.layer.add(ic);
      }
      this.layer.add(addText(this, this.sx + 62, y + 5, s ? b.nombre : this.D.desconocido, '#14101e'));
      if (s === 2) {
        g.fillStyle(0x14101e).fillCircle(this.sx + this.sw - 12, y + this.rowH / 2, 4);
        g.fillStyle(0xff8a2a).fillCircle(this.sx + this.sw - 12, y + this.rowH / 2, 3);
      }
    }
    // barra de desplazamiento
    const bh = this.sh - 38, f = this.per / this.list.length;
    g.fillStyle(0xc8b898).fillRect(this.sx + this.sw - 3, this.sy + 34, 2, bh);
    g.fillStyle(0xd93b3b).fillRect(this.sx + this.sw - 3, this.sy + 34 + (top / this.list.length) * bh, 2, Math.max(6, bh * f));
  }

  drawFicha() {
    const b = this.list[this.sel], s = this.estado(b);
    this.help.setText(this.D.ayudaFicha);
    const g = this.add.graphics();
    this.layer.add(g);
    const x0 = this.sx, y0 = this.sy + 34;
    const nt = addText(this, x0 + 6, y0, `${String(this.sel + 1).padStart(3, '0')}  ${s ? b.nombre : this.D.desconocido}`, '#14101e');
    this.layer.add(nt);
    if (s === 2 && av.brillantes?.includes(b.id)) this.layer.add(this.add.image(x0 + 8 + nt.width, y0, 'av_estrella').setOrigin(0));
    // sprite (silueta si no lo has visto)
    g.fillStyle(0xe0d4b8).fillRect(x0 + 6, y0 + 14, 100, 100);
    const brilla = s === 2 && av.brillantes?.includes(b.id);
    const im = this.add.image(x0 + 56, y0 + 112, frenteBicho({ id: b.id, brillante: brilla })).setOrigin(0.5, 1);
    if (!s) im.setTintFill(0x14101e);
    this.layer.add(im);
    if (!s) {
      this.layer.add(addText(this, x0 + 114, y0 + 20, this.D.noVisto, '#5a4a86').setWordWrapWidth(this.sw - 120, true));
      return;
    }
    let x = x0 + 114;
    b.tipos.forEach((t) => { x += typeChip(this, x, y0 + 16, t, (o) => this.layer.add(o)); });
    debilChip(this, x0 + 114, y0 + 32, b.tipos, this.D.debilA, (o) => this.layer.add(o), '#5a4a86');
    const rz = this.D.rareza[b.rareza];
    if (rz) this.layer.add(addText(this, x0 + 114, y0 + 46, rz, '#d93b3b'));
    const zona = AV.bichos.zonas[b.zona_linea || b.zona] || AV.bichos.zonas[b.zona] || '';
    if (zona) this.layer.add(addText(this, x0 + 114, y0 + 58, tx(this.D.zona, { x: zona }), '#5a4a86').setWordWrapWidth(this.sw - 120, true));
    const hab = AV.habilidades.habilidades[b.habilidad || 'normal'];
    if (hab) this.layer.add(addText(this, x0 + 114, y0 + 92, tx(this.D.habilidad, { x: hab.nombre }), '#3d6fd6'));
    if (s === 2) this.layer.add(addText(this, x0 + 114, y0 + 104, this.D.capturado, '#3a9b3a'));
    const t = addText(this, x0 + 6, y0 + 122, b.texto, '#14101e').setWordWrapWidth(this.sw - 12, true).setLineSpacing(4);
    this.layer.add(t);
  }

  close() {
    input.consume();
    const cb = this.d.onClose;
    this.scene.stop();
    if (cb) cb();
  }

  update() {
    const d = input.dir;
    const n = this.list.length;
    if (this.ficha) {
      if (d === 'left' || d === 'right' || d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'left' || d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.draw(); }
      if (input.b || input.a) { input.consume(); this.ficha = false; sfx.page(); this.draw(); }
      return;
    }
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? n - 1 : 1)) % n; sfx.cursor(); this.draw(); }
    if (d === 'left' || d === 'right') { this.sel = Phaser.Math.Clamp(this.sel + (d === 'left' ? -this.per : this.per), 0, n - 1); sfx.cursor(); this.draw(); }
    if (input.a) { input.consume(); sfx.confirm(); this.ficha = true; this.draw(); }
    if (input.b) this.close();
  }
}
