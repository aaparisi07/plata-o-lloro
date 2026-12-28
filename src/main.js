import { data } from './data/index.js';
import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import './style.css';
import { setupInput, input } from './systems/input.js';
import { sinZoom } from './systems/sinZoom.js';
import { state } from './systems/state.js';
import { W, H, FONT, setHeight } from './systems/dialog.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import SelectScene from './scenes/SelectScene.js';
import ModeScene from './scenes/ModeScene.js';
import MinisScene from './scenes/MinisScene.js';
import WorldScene from './scenes/WorldScene.js';
import BattleScene from './scenes/BattleScene.js';
import DialogScene from './scenes/DialogScene.js';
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
import I20Scene from './scenes/I20Scene.js';
import MaratonScene from './scenes/MaratonScene.js';
import HubScene from './scenes/historia/HubScene.js';
import ChapterScene from './scenes/historia/ChapterScene.js';
import HDayScene from './scenes/historia/HDayScene.js';
import HChatScene from './scenes/historia/HChatScene.js';
import HMapScene from './scenes/historia/HMapScene.js';
import HPhoneScene from './scenes/historia/HPhoneScene.js';
import HCochesScene from './scenes/historia/HCochesScene.js';
import HCuentasScene from './scenes/historia/HCuentasScene.js';
import HFinalScene from './scenes/historia/HFinalScene.js';
import CaravanaScene from './scenes/historia/CaravanaScene.js';
import HPausaMiniScene from './scenes/historia/HPausaMiniScene.js';
import SellaScene from './scenes/historia/SellaScene.js';
import SidraScene from './scenes/historia/SidraScene.js';
import AlpacasScene from './scenes/historia/AlpacasScene.js';
import MuseoScene from './scenes/historia/MuseoScene.js';
import PasapalabraScene from './scenes/PasapalabraScene.js';
import AvTitleScene from './scenes/aventura/AvTitleScene.js';
import { AvFondoScene } from './scenes/aventura/avui.js';
import { instalarAtlas } from './systems/atlas.js';
import AvIntroScene from './scenes/aventura/AvIntroScene.js';
import AvWorldScene from './scenes/aventura/AvWorldScene.js';
import AvBattleScene from './scenes/aventura/AvBattleScene.js';
import AvDexScene from './scenes/aventura/AvDexScene.js';
import AvPenaltisScene from './scenes/aventura/AvPenaltisScene.js';
import AvMochilaScene from './scenes/aventura/AvMochilaScene.js';
import { AvPauseScene, AvPartyScene, AvFichaScene, AvBagScene, AvShopScene, AvTrasteroScene, AvInicialScene, AvCarnetScene, AvMapaScene, AvFamaScene, AvDiplomaScene } from './scenes/aventura/AvMenus.js';
import { AvTiposScene, AvGrupoScene, AvOpcionesScene } from './scenes/aventura/AvApps.js';
import { setupChat } from './systems/chat.js';
import { initAvAudio } from './systems/avaudio.js';
import { av as avViva } from './systems/aventura.js';
const avPartida = () => avViva;

// El alto del juego sale del hueco que hay: en vertical, el 70% de arriba entero (sin franjas);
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
  // La fuente pixelada tiene que estar cargada antes de que Phaser pinte texto.
  try { await document.fonts.load(`8px ${FONT}`); } catch { /* seguimos con la de reserva */ }

  const parent = document.getElementById('game');
  fitGame(parent);
  sinZoom();
  setupInput(parent);
  setupChat();

  instalarAtlas(); // los PNG pequeños salen de unas pocas hojas (docs/aventura-carga.md)
  // la segunda vez, las hojas y el juego salen de la caché del service worker (solo en la web construida)
  if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('sinSW')) {
    // (pronto: así ya pasan por él las hojas que se piden al arrancar)
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  }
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
    scene: [BootScene, TitleScene, ModeScene, HubScene, ChapterScene, HDayScene, HChatScene, HMapScene, HCochesScene, HCuentasScene, HFinalScene, MinisScene, MiniHostScene, SelectScene, WorldScene, BattleScene, TrucScene, FutbolinScene, RondasScene, CocinaScene, MezclaScene, BusScene, ShopScene, PickScene, KartScene, I20Scene, MaratonScene, PasapalabraScene, CaravanaScene, SellaScene, SidraScene, AlpacasScene, MuseoScene, HPausaMiniScene, PhoneScene, HPhoneScene, AvTitleScene, AvIntroScene, AvWorldScene, AvBattleScene, AvInicialScene, AvPauseScene, AvPartyScene, AvFichaScene, AvBagScene, AvShopScene, AvTrasteroScene, AvDexScene, AvCarnetScene, AvMapaScene, AvFamaScene, AvDiplomaScene, AvTiposScene, AvGrupoScene, AvOpcionesScene, AvPenaltisScene, AvMochilaScene, AvFondoScene, DialogScene, EndScene],
  });
  document.getElementById('precarga')?.remove(); // el texto de antes de que llegue el juego
  initAvAudio(game);
  // las pulsaciones duran un fotograma
  game.events.on(Phaser.Core.Events.POST_STEP, () => input.endFrame());
  // el tiempo de juego de la Aventura cuenta en cualquier escena suya (QA final: solo contaba andando por el mapa)
  game.events.on(Phaser.Core.Events.STEP, (t, d) => {
    if (avPartida() && game.scene.getScenes(true).some((sc) => sc.sys.settings.key.startsWith('Av'))) avPartida().segundos += Math.min(d, 250) / 1000;
  });
  // útiles para depurar desde la consola
  window.__game = game;
  window.__state = state;
  window.__hdata = data.historia;
}

start();
