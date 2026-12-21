// Reúne todos los JSON de contenido en un solo objeto.
import characters from './characters.json';
import moves from './moves.json';
import effectiveness from './effectiveness.json';
import rivals from './rivals.json';
import npcs from './npcs.json';
import missions from './missions.json';
import texts from './texts.json';
import balance from './balance.json';

export const data = { characters, moves, effectiveness, rivals, npcs, missions, texts, balance };

export const charName = (id) => characters.characters[id]?.name || id.toUpperCase();

// Todos los sprites que hay que cargar: los 10 jugables + los NPC con aspecto propio.
export const SPRITE_IDS = [
  ...characters.order,
  ...Object.keys(npcs.looks).filter((k) => !k.startsWith('_')),
];
