// Reúne todos los JSON de contenido en un solo objeto.
import characters from './characters.json';
import moves from './moves.json';
import effectiveness from './effectiveness.json';
import rivals from './rivals.json';
import npcs from './npcs.json';
import missions from './missions.json';
import texts from './texts.json';
import balance from './balance.json';
import truc from './truc.json';
import futbolin from './futbolin.json';
import chat from './chat.json';
import duels from './duels.json';
import rondas from './rondas.json';
import banter from './banter.json';
import falla from './falla.json';
import estanco from './estanco.json';
import minijuegos from './minijuegos.json';
import modos from './modos.json';
import pasapalabra from './pasapalabra.json';
import audio from './audio.json';
import graficos from './graficos.json';
import carrera from './carrera.json';
import ayuda from './ayuda.json';
import rajarse from './rajarse.json';
import especiales from './especiales.json';
import vida from './vida.json';
import app from './app.json';

export const data = { characters, moves, effectiveness, rivals, npcs, missions, texts, balance, truc, futbolin, chat, duels, rondas, banter, falla, estanco, minijuegos, modos, pasapalabra, audio, graficos, carrera, ayuda, rajarse, especiales, vida, app };

export const charName = (id) => characters.characters[id]?.name || rivals[id]?.name || id.toUpperCase();

// Todos los sprites que hay que cargar: los 10 jugables + los NPC con aspecto propio.
export const SPRITE_IDS = [
  ...characters.order,
  ...Object.keys(npcs.looks).filter((k) => !k.startsWith('_')),
];
// Sprites de combate de frente: los jugables y los rivales con sprite propio (Juan versión Valencia).
export const FRONT_IDS = [...new Set([
  ...characters.order,
  ...Object.entries(rivals).filter(([k]) => !k.startsWith('_')).map(([k, r]) => r.sprite || k),
])];
