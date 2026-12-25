import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import './style.css';
import { setupInput, input } from './systems/input.js';
import { sinZoom } from './systems/sinZoom.js';
import { state, resetState, startAs } from './systems/state.js';
import { save } from './systems/save.js';
import { data } from './data/index.js';
import { W, H, FONT, setHeight } from './systems/dialog.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import SelectScene from './scenes/SelectScene.js';
import ModeScene from './scenes/ModeScene.js';
import MinisScene from './scenes/MinisScene.js';
import WorldScene from './scenes/WorldScene.js';
import BattleScene from './scenes/BattleScene.js';
import DialogScene from './scenes/DialogScene.js';
import ComoScene from './scenes/ComoScene.js';
import EndScene from './scenes/EndScene.js';
import TrucScene from './scenes/TrucScene.js';
import FutbolinScene from './scenes/FutbolinScene.js';
import RondasScene from './scenes/RondasScene.js';
import PhoneScene from './scenes/PhoneScene.js';
import CocinaScene from './scenes/CocinaScene.js';
import MezclaScene from './scenes/MezclaScene.js';
import BusScene from './scenes/BusScene.js';
import ShopScene from './scenes/ShopScene.js';
import PickScene from './scenes/PickScene.js';
import MiniHostScene from './scenes/MiniHostScene.js';
import KartScene from './scenes/KartScene.js';
import PilotoScene from './scenes/PilotoScene.js';
import CarreraScene from './scenes/CarreraScene.js';
import I20Scene from './scenes/I20Scene.js';
import MaratonScene from './scenes/MaratonScene.js';
import PasapalabraScene from './scenes/PasapalabraScene.js';
import { RAJARSE } from './scenes/rajarse/index.js';
import { setupChat, toasts } from './systems/chat.js';
import * as vida from './systems/vida.js';
import { empiezaCurso, acabaCurso } from './systems/encurso.js';
import { initGameAudio } from './systems/audio.js';

// El alto del juego sale del hueco que hay: en vertical, el 76% de arriba entero (sin franjas);
// en el ordenador o en horizontal, lo que quepa entre la cabecera y los mandos.
function fitGame(parent) {
  const portrait = window.matchMedia('(orientation: portrait) and (max-width: 820px)').matches;
  if (portrait) {
    const r = parent.getBoundingClientRect();
    setHeight((W * r.height) / r.width);
    return;
  }
  const availW = Math.min(window.innerWidth, 980) - 50;
  const availH = window.innerHeight - parent.getBoundingClientRect().top - 24;
  setHeight((W * availH) / availW);
  const size = () => {
    const w = Math.min(Math.min(window.innerWidth, 980) - 50, ((window.innerHeight - parent.getBoundingClientRect().top - 24) * W) / H);
    parent.style.width = `${Math.max(240, Math.floor(w))}px`;
    parent.style.aspectRatio = `${W} / ${H}`;
  };
  size();
  window.addEventListener('resize', size);
}

async function start() {
  sinZoom(); // ninguna pantalla puede hacer zoom ni mover la página
  // La fuente pixelada tiene que estar cargada antes de que Phaser pinte texto.
  try { await document.fonts.load(`8px ${FONT}`, 'AÑñ'); } catch { /* seguimos con la de reserva */ }

  const parent = document.getElementById('game');
  fitGame(parent);
  setupInput(parent);
  setupChat();
  vida.setupVida();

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
    scene: [BootScene, TitleScene, ModeScene, MinisScene, MiniHostScene, SelectScene, WorldScene, BattleScene, TrucScene, FutbolinScene, RondasScene, CocinaScene, MezclaScene, BusScene, ShopScene, PickScene, KartScene, PilotoScene, CarreraScene, I20Scene, MaratonScene, PasapalabraScene, ...RAJARSE, PhoneScene, ComoScene, DialogScene, EndScene],
  });
  initGameAudio(game, state);
  // las pulsaciones duran un fotograma
  game.events.once(Phaser.Core.Events.READY, () => {
    document.getElementById('carga')?.remove();
    // al abrirse o cerrarse cualquier pantalla, la A descansa un momento
    game.scene.scenes.forEach((s) => {
      const k = s.sys.settings.key;
      s.sys.events.on('create', () => { input.quieta(); empiezaCurso(k, state.mode === 'noche' && game.scene.isActive('World')); });
      s.sys.events.on('shutdown', () => { input.quieta(); acabaCurso(k); });
    });
  });
  game.events.on(Phaser.Core.Events.POST_STEP, () => input.endFrame());
  // útiles para depurar desde la consola
  window.__game = game;
  window.__state = state;
  // para las pruebas (scripts/revisar_*.mjs)
  Object.assign(window, { __toasts: toasts, __data: data, __reset: resetState, __startAs: startAs, __save: save, __vida: vida });
}

start();
