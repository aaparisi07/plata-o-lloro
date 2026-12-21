import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState, missionList } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS, blink } from '../systems/dialog.js';
import { clearToasts } from '../systems/chat.js';

// Los finales (docs/fase3.md, sección 3): PLATA si ganas Las Rondas, LLORO si gana otro
// y TE VAS A CASA SOLO si no has bajado a nadie. Abajo, lo que se dice en el grupo.
export default class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    this.t0 = this.time.now;
    clearToasts();
    const M = data.missions.main, F = M.final;
    const key = state.ending || 'solo';
    const ending = F.endings[key];
    const vars = { bar: state.final?.name || '', winner: state.winner ? charName(state.winner) : '' };
    this.cameras.main.setBackgroundColor(key === 'plata' ? '#1a2a1a' : '#1a1230');
    addText(this, W / 2, 10, ending.title, key === 'plata' ? '#ffd84a' : key === 'lloro' ? '#7fb2ff' : COLORS.soft, 16).setOrigin(0.5, 0);
    addText(this, 12, 32, fmt(ending.text, vars)).setWordWrapWidth(W - 24, true).setLineSpacing(3);

    // el grupo: el que gana, saltando. Con pantalla alta, todo un poco más abajo
    const oy = Math.max(0, Math.floor((H - 180) / 3));
    const team = [state.me, ...state.rec];
    const gap = Math.min(30, (W - 40) / team.length);
    const x0 = W / 2 - ((team.length - 1) * gap) / 2;
    team.forEach((id, i) => {
      const s = this.add.sprite(x0 + i * gap, 96 + oy, `${id}_mapa`).setOrigin(0.5, 1).play(`${id}_andar_down`);
      if (id === state.winner) this.tweens.add({ targets: s, y: 90 + oy, yoyo: true, repeat: -1, duration: 260 });
    });

    addText(this, 12, 102 + oy, fmt(F.endCount, { n: state.rec.length, total: missionList().length }), COLORS.soft);

    // lo que se dice en el grupo al acabar
    const msgs = state.chat.slice(state.endChatFrom).slice(-6);
    let y = 116 + oy;
    if (msgs.length) {
      addText(this, 12, y, F.endChat, '#25d366');
      y += 11;
      msgs.forEach((m) => {
        const t = addText(this, 12, y, `${charName(m.from)}: ${m.text}`).setWordWrapWidth(W - 24, true);
        const rows = t.getWrappedText(t.text);
        const fit = Math.min(rows.length, 2, Math.floor((H - 16 - y) / 10));
        if (fit < 1) { t.destroy(); return; }
        if (rows.length > fit) t.setText(`${rows.slice(0, fit).join('\n').replace(/\s*\S*$/, '')}…`);
        y += fit * 10 + 2;
      });
    }
    this.restart = addText(this, 12, H - 12, M.endRestart, COLORS.soft);
  }

  update(time) {
    this.restart.setVisible(blink(time, 830, 570));
    if (input.a && time - this.t0 > 800) {
      sfx.confirm();
      resetState();
      this.scene.start('Select');
    }
  }
}
