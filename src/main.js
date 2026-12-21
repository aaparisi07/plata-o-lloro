import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import './style.css';
import { setupInput, input } from './systems/input.js';
import { state } from './systems/state.js';
import { W, H, FONT } from './systems/dialog.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import SelectScene from './scenes/SelectScene.js';
import WorldScene from './scenes/WorldScene.js';
import BattleScene from './scenes/BattleScene.js';
import DialogScene from './scenes/DialogScene.js';
import EndScene from './scenes/EndScene.js';
import TrucScene from './scenes/TrucScene.js';
import FutbolinScene from './scenes/FutbolinScene.js';
import RondasScene from './scenes/RondasScene.js';
import PhoneScene from './scenes/PhoneScene.js';
import { setupChat } from './systems/chat.js';

async function start() {
  // La fuente pixelada tiene que estar cargada antes de que Phaser pinte texto.
  try { await document.fonts.load(`8px ${FONT}`); } catch { /* seguimos con la de reserva */ }

  const parent = document.getElementById('game');
  setupInput(parent);
  setupChat();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: W,
    height: H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#000000',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene: [BootScene, TitleScene, SelectScene, WorldScene, BattleScene, TrucScene, FutbolinScene, RondasScene, PhoneScene, DialogScene, EndScene],
  });
  // las pulsaciones duran un fotograma
  game.events.on(Phaser.Core.Events.POST_STEP, () => input.endFrame());
  // útiles para depurar desde la consola
  window.__game = game;
  window.__state = state;
}

start();
