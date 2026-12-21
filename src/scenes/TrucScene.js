import Phaser from 'phaser';
import truc from '../data/truc.json';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { deal, compare, cardName } from '../systems/truc.js';
import { fmt } from '../systems/battle.js';
import { W, H, addBox, addText, COLORS, blink } from '../systems/dialog.js';

// Truquet de una baza antes del combate con Cis. Cis tira primero; tú eliges una de tus 3 cartas.
// Al acabar llama a onEnd('win' | 'lose' | 'tie').
export default class TrucScene extends Phaser.Scene {
  constructor() { super('Truc'); }

  init({ onEnd }) {
    this.onEnd = onEnd;
    this.hand = deal(truc);
    this.cisCard = this.hand.cis[Math.floor(Math.random() * 3)];
    this.sel = 0;
    this.result = null;
  }

  drawCard(x, y, card, selected = false) {
    const g = this.add.graphics();
    g.fillStyle(selected ? 0xffcf3f : 0x14101e).fillRect(x - 2, y - 2, 64, 60);
    g.fillStyle(0xf4ead5).fillRect(x, y, 60, 56);
    const col = truc.suitColors[card.suit];
    g.fillStyle(Phaser.Display.Color.HexStringToColor(col).color).fillRect(x + 4, y + 4, 52, 3).fillRect(x + 4, y + 49, 52, 3);
    const r = truc.rankNames[card.rank] ? truc.rankNames[card.rank].toUpperCase() : String(card.rank);
    const big = r.length > 2 ? 8 : 16;
    const t1 = this.add.text(x + 30, y + (big === 16 ? 14 : 18), r, { fontFamily: '"Press Start 2P"', fontSize: `${big}px`, color: '#14101e' }).setOrigin(0.5, 0);
    const t2 = this.add.text(x + 30, y + 37, card.suit.toUpperCase(), { fontFamily: '"Press Start 2P"', fontSize: '8px', color: col }).setOrigin(0.5, 0);
    return [g, t1, t2];
  }

  create() {
    this.cameras.main.setBackgroundColor('#1d4a2c');
    this.title = addText(this, 6, 2, truc.texts.title, COLORS.acc);
    addText(this, 70, 34, 'CIS');
    this.drawCard(W / 2 - 30, 14, this.cisCard);
    addText(this, 6, 96, 'TÚ');
    this.cardObjs = [];
    this.renderHand();
    addBox(this, 4, H - 42, W - 8, 40);
    this.msg = addText(this, 12, H - 35, '').setWordWrapWidth(W - 24, true).setLineSpacing(1);
    this.msg.setText(fmt(truc.texts.cisPlays, { card: cardName(this.cisCard, truc) }));
    this.cont = addText(this, W - 6, 2, '', COLORS.soft).setOrigin(1, 0).setDepth(10);
  }

  renderHand() {
    this.cardObjs.flat().forEach((o) => o.destroy());
    this.cardObjs = this.hand.mine.map((c, i) => {
      const lift = this.result === null && i === this.sel ? -4 : 0;
      return this.drawCard(46 + i * 84, 78 + lift, c, this.result === null ? i === this.sel : c === this.played);
    });
  }

  update(time) {
    if (this.result === null) {
      if (input.dir === 'left') { this.sel = (this.sel + 2) % 3; sfx.cursor(); this.renderHand(); }
      if (input.dir === 'right') { this.sel = (this.sel + 1) % 3; sfx.cursor(); this.renderHand(); }
      if (input.a) {
        this.played = this.hand.mine[this.sel];
        this.result = compare(this.played, this.cisCard, truc);
        this.renderHand();
        this.msg.setText(`${fmt(truc.texts.youPlay, { card: cardName(this.played, truc) })} ${truc.texts[this.result]}`);
        if (this.result === 'win') sfx.fanfare(); else sfx.hitMe();
      }
      return;
    }
    this.title.setVisible(false);
    this.cont.setText(blink(time) ? truc.texts.continue : '');
    if (input.a) {
      input.consume();
      sfx.confirm();
      const cb = this.onEnd, r = this.result;
      this.scene.stop();
      cb(r);
    }
  }
}
