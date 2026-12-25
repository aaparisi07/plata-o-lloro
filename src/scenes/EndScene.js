import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, resetState, missionList } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS, blink } from '../systems/dialog.js';
import { hiRes, loadMini, pic } from '../systems/minigfx.js';
import { clearToasts } from '../systems/chat.js';

// Los finales (docs/fase3.md, sección 3): PLATA si ganas Las Rondas, LLORO si gana otro
// y TE VAS A CASA SOLO si no has bajado a nadie. Abajo, lo que se dice en el grupo.
export default class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  preload() { loadMini(this, 'final'); }

  create() {
    hiRes(this);
    input.final();
    const lineas = []; // lo que va saliendo, en orden
    clearToasts();
    const M = data.missions.main, F = M.final;
    const key = state.ending || 'solo';
    const ending = F.endings[key];
    const vars = { bar: state.final?.name || '', winner: state.winner ? charName(state.winner) : '' };
    this.cameras.main.setBackgroundColor(key === 'plata' ? '#1a2a1a' : '#1a1230');
    // el grupo brindando en la terraza (o la calle vacía si te vas solo). Con pantalla alta, el dibujo entero
    // arriba y el texto debajo; con pantalla baja, de fondo y oscurecido
    const tall = H >= 340;
    const art = pic(this, W / 2, 0, key === 'solo' ? 'menu_fondo_2x' : 'final_noche_2x').setOrigin(0.5, 0);
    art.setScale(Math.max(W / art.width, tall ? 0 : H / art.height));
    const artH = tall ? art.displayHeight : 0;
    if (!tall) this.add.rectangle(0, 0, W, H, 0x14101e, 0.72).setOrigin(0);
    else this.add.rectangle(0, 0, W, 30, 0x14101e, 0.6).setOrigin(0);
    addText(this, W / 2, 8, ending.title, key === 'plata' ? '#ffd84a' : key === 'lloro' ? '#7fb2ff' : COLORS.soft, 16).setOrigin(0.5, 0);
    const story = addText(this, 12, tall ? artH + 6 : 32, fmt(ending.text, vars)).setWordWrapWidth(W - 24, true).setLineSpacing(3);

    // el grupo: el que gana, saltando, delante de la mesa
    const oy = tall ? artH - 98 : Math.max(0, Math.floor((H - 180) / 3));
    const team = [state.me, ...state.rec];
    const gap = Math.min(30, (W - 40) / team.length);
    const x0 = W / 2 - ((team.length - 1) * gap) / 2;
    team.forEach((id, i) => {
      const s = this.add.sprite(x0 + i * gap, 96 + oy, `${id}_mapa`).setOrigin(0.5, 1).play(`${id}_andar_down`);
      if (id === state.winner) this.tweens.add({ targets: s, y: 90 + oy, yoyo: true, repeat: -1, duration: 260 });
    });

    const y0 = tall ? story.y + story.height + 5 : 102 + oy;
    lineas.push([addText(this, 12, y0, fmt(F.endCount, { n: state.rec.length, total: missionList().length }), COLORS.soft)]);

    // lo que se dice en el grupo al acabar
    const msgs = state.chat.slice(state.endChatFrom).slice(-6);
    // enteros: si no caben todos, se quitan los más viejos
    const linea = (m) => `${charName(m.from)}: ${m.text}`;
    const mide = addText(this, 0, 0, '').setVisible(false).setWordWrapWidth(W - 24, true);
    const filas = (m) => mide.getWrappedText(linea(m)).length;
    while (msgs.length && msgs.reduce((a, m) => a + filas(m) * 10 + 2, 0) > H - 16 - (y0 + 25)) msgs.shift();
    let y = y0 + 14;
    if (msgs.length) {
      const titulo = addText(this, 12, y, F.endChat, '#25d366');
      y += 11;
      msgs.forEach((m) => {
        const t = addText(this, 12, y, linea(m)).setLineSpacing(2).setWordWrapWidth(W - 24, true);
        y += filas(m) * 10 + 2;
        lineas.push(lineas.length === 1 ? [titulo, t] : [t]);
      });
    }
    this.restart = addText(this, 12, H - 12, M.endRestart, COLORS.soft).setVisible(false);
    // sale línea a línea, y hasta que no se ve entero (y da tiempo a leer lo último) la A no lo cierra
    const Fin = data.balance.final;
    this.entero = false;
    [story, ...lineas.flat()].forEach((t) => t.setAlpha(0));
    this.tweens.add({ targets: story, alpha: 1, duration: 200 });
    lineas.forEach((ts, i) => this.tweens.add({ targets: ts, alpha: 1, duration: 200, delay: Fin.lineaMs * (i + 1) }));
    this.time.delayedCall(Fin.lineaMs * lineas.length + Fin.leerMs, () => { this.entero = true; });
  }

  update(time) {
    this.restart.setVisible(this.entero && blink(time, 830, 570));
    if (input.a && this.entero) {
      sfx.confirm();
      resetState();
      this.scene.start('Select');
    }
  }
}
