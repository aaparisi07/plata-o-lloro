import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS, FONT } from '../../systems/dialog.js';
import { drawPig } from './hui.js';

// El prólogo en el chat del grupo (docs/historia.md, Día 0): los mensajes salen de uno en uno con A.
// msgs = [[id o '' para avisos del grupo, texto]]; "[cerdo]" se pinta como un cerdito en píxeles.
const LH = 10;

export default class HChatScene extends Phaser.Scene {
  constructor() { super('HChat'); }

  init({ titulo, msgs, onEnd }) { this.titulo = titulo; this.msgs = msgs; this.onEnd = onEnd; this.i = 0; }

  create() {
    this.done = false;
    this.add.rectangle(0, 0, W, H, 0x0f1a14).setOrigin(0);
    const g = this.add.graphics();
    g.fillStyle(0x1f3a2a).fillRect(0, 0, W, 22);
    addText(this, 10, 7, this.titulo, COLORS.ink);
    this.list = this.add.container(0, 0);
    this.y = 30;
    this.help = addText(this, W / 2, H - 12, 'A', COLORS.soft).setOrigin(0.5, 0);
    this.next();
  }

  // escribe un texto palabra a palabra para poder meter el cerdito en medio
  words(text, x0, y0, maxW, color) {
    const objs = [];
    let x = x0, y = y0;
    const space = 8;
    text.split(' ').forEach((w) => {
      const pig = w.startsWith('[cerdo]');
      const rest = pig ? w.slice(7) : w;
      const ww = pig ? 9 + (rest ? rest.length * 8 : 0) : w.length * 8;
      if (x + ww > x0 + maxW && x > x0) { x = x0; y += LH; }
      if (pig) {
        const g = this.add.graphics(); drawPig(g, x, y); objs.push(g);
        if (rest) objs.push(addText(this, x + 9, y, rest, color));
      } else objs.push(addText(this, x, y, w, color));
      x += ww + space;
    });
    return { objs, h: y - y0 + LH };
  }

  next() {
    if (this.i >= this.msgs.length) { this.done = true; this.help.setText('A: seguir'); return; }
    const [who, text] = this.msgs[this.i++];
    const g = this.add.graphics();
    this.list.add(g);
    if (!who) {
      const t = addText(this, W / 2, this.y, text, '#9ab89a').setOrigin(0.5, 0);
      this.list.add(t);
      this.y += 14;
    } else {
      const me = who === 'alex';
      const bw = 230;
      const x = me ? W - bw - 8 : 8;
      const name = addText(this, x + 6, this.y + 4, charName(who), me ? '#ffcf3f' : '#7fd0ff');
      const w = this.words(text, x + 6, this.y + 15, bw - 12, COLORS.ink);
      const h = w.h + 20;
      g.fillStyle(me ? 0x2f5a3a : 0x2b2f3a).fillRoundedRect(x, this.y, bw, h, 4);
      this.list.add([name, ...w.objs]);
      this.y += h + 6;
    }
    // que lo último se vea siempre
    const over = this.y - (H - 20);
    if (over > 0) this.list.y = -over;
    sfx.type();
  }

  update() {
    if (!input.a) return;
    input.consume();
    if (this.done) { sfx.confirm(); const cb = this.onEnd; this.scene.stop(); cb(); return; }
    this.next();
  }
}
