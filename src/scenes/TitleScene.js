import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { W, H, addText, addBox, COLORS, blink } from '../systems/dialog.js';
import { createZone } from '../systems/map.js';
import { fmt } from '../systems/battle.js';
import { openDialog } from './DialogScene.js';
import { loQueHabia, olvidaCurso, sigueMapa } from '../systems/encurso.js';
import { continuarNoche } from '../systems/noche.js';
import { app, mira, actualiza } from '../systems/app.js';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const T = data.texts.title;
    this.cameras.main.setBackgroundColor('#1a1230');

    // estrellas
    this.stars = this.add.graphics().setDepth(-10);

    // la fila de locales de fondo, de noche
    createZone(this, 'bares', 90).labels.forEach((l) => l.setVisible(false));
    this.add.rectangle(0, 90, W, H - 90, 0x1a1230, 0.55).setOrigin(0).setDepth(5000); // encima de edificios y objetos

    const title = addText(this, W / 2, 30, T.name, COLORS.acc, 16).setOrigin(0.5, 0).setDepth(5001);
    title.setShadow(2, 2, '#000000', 0, false, true);
    addText(this, W / 2, 56, T.subtitle).setOrigin(0.5, 0).setDepth(5001);

    // los 10 del grupo andando
    data.characters.order.forEach((id, i) => {
      const s = this.add.sprite(22 + i * 30, H - 28, `${id}_mapa`).setOrigin(0.5, 1).setDepth(5001);
      this.time.delayedCall(i * 90, () => s.play(`${id}_andar_down`));
    });

    this.press = addText(this, W / 2, H - 18, T.press, '#ffffff').setOrigin(0.5, 0).setDepth(5001);
    this.aviso = null; // la caja de «Hay versión nueva»
    this.yendo = false;
    this.luego = false; // has dicho que ahora no
    mira();
  }

  update(time) {
    this.stars.clear();
    for (let i = 0; i < 40; i++) {
      this.stars.fillStyle(i % 3 ? 0x3a2a66 : 0xffcf3f).fillRect((i * 53 + time * 0.012) % W, (i * 37) % 90, 1, 1);
    }
    this.press.setVisible(!this.aviso && blink(time, 830, 570));
    if (this.aviso) { this.avisoNueva(); return; }
    if (app.nueva && !this.luego && !this.scene.isActive('Dialog')) { this.ponNueva(); return; }
    if (input.a && !this.scene.isActive('Dialog')) {
      sfx.confirm();
      this.entra();
    }
  }

  // hay otra versión ya bajada: solo se pregunta aquí, donde recargar no pierde nada
  ponNueva() {
    const T = data.app.nueva, y = 76;
    this.avisoT = addText(this, W / 2, y + 24, T.opciones, COLORS.ink).setOrigin(0.5, 0).setDepth(5003);
    this.aviso = [addBox(this, 24, y, W - 48, 42).setDepth(5002), addText(this, W / 2, y + 9, T.texto, COLORS.acc).setOrigin(0.5, 0).setDepth(5003), this.avisoT];
    input.quieta();
  }

  avisoNueva() {
    if (this.yendo) return;
    if (input.a) { sfx.confirm(); this.yendo = true; this.avisoT.setText(data.app.nueva.yendo); actualiza(); return; }
    if (!input.b) return;
    this.luego = true;
    this.aviso.forEach((o) => o.destroy());
    this.aviso = null;
    input.consume();
  }

  // si se había quedado un minijuego a medias (se ha recargado la página), a donde estaba
  entra() {
    const c = loQueHabia(), T = data.texts;
    if (!c) { this.scene.start('Mode'); return; }
    if (c.mapa) {
      input.consume();
      const juego = data.modos.minis.juegos.find((g) => g.id === c.state.mode).name;
      openDialog(this, [['', fmt(T.aMedias.pregunta, { x: juego })]], (ci) => {
        if (ci === 0) { sigueMapa(c); this.scene.start('World', { after: 'continuar' }); return; }
        olvidaCurso();
        this.scene.start('Mode');
      }, T.aMedias.opciones, { cancelar: 1 });
      return;
    }
    olvidaCurso();
    if (c.noche && continuarNoche()) this.scene.start('World', { perdida: c.nombre });
    else this.scene.start('Minis', { perdida: c.nombre });
  }
}
