// Genera los sprites placeholder con los colores de cada personaje, al mismo tamaño que los definitivos:
//   public/assets/sprites/<id>_mapa.png     96x128: 4 filas (abajo, izquierda, derecha, arriba) x 3 fotogramas de 32x32
//   public/assets/sprites/<id>_frente.png   96x96 combate de frente
//   public/assets/sprites/<id>_espalda.png  96x96 combate de espaldas
// Los fotogramas siguen el orden de las hojas nuevas: [quieto, paso 1, paso 2].
// Si ya hay hoja definitiva en sprites/personajes/<id>.png, no se genera su <id>_mapa.png.
// El dibujo es el mismo pixel-art 16x16 del prototipo, escalado sin suavizar.
// Uso: npm run placeholders
import { readFileSync, existsSync } from 'node:fs';
import { Canvas } from './png.mjs';

const root = new URL('../', import.meta.url).pathname;
const chars = JSON.parse(readFileSync(root + 'src/data/characters.json')).characters;
const npcLooks = JSON.parse(readFileSync(root + 'src/data/npcs.json')).looks;
const OUT = root + 'public/assets/sprites/';
const hasSheet = (id) => existsSync(`${OUT}personajes/${id}.png`);

const O = '#14101e', SK = '#f0c49a', SKD = '#d49c72';

// Port directo de mkSprite() del prototipo. frame: 0 quieto, 1 y 2 pasos.
function mkSprite(c, dir, frame) {
  const s = new Canvas(16, 16);
  const p = (x, y, w, h, col) => s.rect(x, y, w, h, col);
  const wide = c.wide, bx = wide ? 2 : c.slim ? 4 : 3, bw = wide ? 12 : c.slim ? 8 : 10;
  p(4, 2, 8, 8, O); p(bx, 9, bw, 5, O); p(4, 13, 8, 3, O);
  if (c.hs === 'quiff') p(5, 0, 6, 2, O);
  if (c.hs === 'curly') p(3, 1, 10, 4, O);
  if (c.hs === 'long') p(3, 2, 10, 10, O);
  const l1 = frame === 1 ? -1 : 0, l2 = frame === 2 ? -1 : 0;
  p(5, 13 + l1, 2, 2, c.pants); p(9, 13 + l2, 2, 2, c.pants);
  const shoe = c.sandals ? '#8b5a2b' : '#f2f2f2';
  p(5, 15 + l1, 2, 1, shoe); p(9, 15 + l2, 2, 1, shoe);
  if (c.sandals) { p(5, 15 + l1, 1, 1, SK); p(9, 15 + l2, 1, 1, SK); }
  p(bx + 1, 10, bw - 2, 3, c.shirt); p(6, 9, 4, 1, SK);
  if (c.tank) { p(bx + 1, 10, 2, 3, SK); p(bx + bw - 3, 10, 2, 3, SK); }
  else { p(bx + 1, 12, 1, 1, SK); p(bx + bw - 2, 12, 1, 1, SK); }
  if (dir === 'up') {
    p(5, 3, 6, 6, SK); p(5, 2, 6, 6, c.hair);
    if (c.hs === 'long') p(4, 3, 8, 8, c.hair);
    if (c.hs === 'curly') p(4, 1, 8, 5, c.hair);
    if (c.hs === 'quiff') p(5, 0, 5, 2, c.hair);
    if (c.hs === 'buzz') { p(5, 2, 6, 5, c.hair); p(5, 6, 6, 1, SKD); }
    if (c.beard === 'long') p(6, 9, 4, 1, c.hair);
    return s;
  }
  const side = dir === 'left' || dir === 'right';
  p(5, 3, 6, 6, SK);
  const hp = {
    short: () => { p(5, 2, 6, 2, c.hair); p(5, 4, 1, 1, c.hair); p(10, 4, 1, 1, c.hair); },
    fringe: () => { p(5, 2, 6, 3, c.hair); p(7, 4, 1, 1, SK); },
    buzz: () => { p(5, 2, 6, 1, c.hair); p(5, 3, 1, 2, SKD); p(10, 3, 1, 2, SKD); },
    quiff: () => { p(5, 0, 5, 1, c.hair); p(5, 1, 6, 2, c.hair); p(10, 3, 1, 1, c.hair); },
    combed: () => { p(5, 2, 6, 2, c.hair); p(10, 3, 1, 2, c.hair); p(5, 3, 1, 1, c.hair); },
    curly: () => { p(4, 1, 8, 3, c.hair); p(4, 4, 1, 2, c.hair); p(11, 4, 1, 2, c.hair); p(5, 1, 1, 1, O); p(8, 1, 1, 1, O); },
    long: () => { p(4, 2, 8, 2, c.hair); p(4, 4, 1, 7, c.hair); p(11, 4, 1, 7, c.hair); },
  };
  (hp[c.hs] || hp.short)();
  if (side) p(dir === 'left' ? 9 : 5, 3, 2, 4, c.hair);
  if (side) {
    p(dir === 'left' ? 6 : 9, 5, 1, 1, O);
    if (c.nose) p(dir === 'left' ? 4 : 11, 6, 1, 2, SKD);
  } else {
    p(6, 5, 1, 1, O); p(9, 5, 1, 1, O);
    if (c.nose) p(7, 6, 2, 2, SKD);
  }
  if (c.glasses && !side) { p(5, 5, 2, 1, '#bfe3ff'); p(9, 5, 2, 1, '#bfe3ff'); p(7, 5, 2, 1, O); p(6, 5, 1, 1, O); p(9, 5, 1, 1, O); }
  if (c.glasses && side) p(dir === 'left' ? 5 : 9, 5, 2, 1, '#bfe3ff');
  const B = c.hair;
  if (c.beard === 'stubble') p(5, 7, 6, 2, '#c79a77');
  if (c.beard === 'short') { p(5, 7, 6, 2, B); p(7, 7, 2, 1, SKD); }
  if (c.beard === 'full') { p(5, 6, 6, 4, B); p(4, 6, 1, 3, B); p(11, 6, 1, 3, B); p(7, 7, 2, 1, '#b07050'); }
  if (c.beard === 'long') { p(5, 7, 6, 2, B); p(6, 9, 4, 2, B); p(7, 11, 2, 1, B); }
  if (c.beard === 'goatee') p(7, 7, 2, 2, B);
  if (c.earring) p(side ? (dir === 'left' ? 10 : 5) : 4, 6, 1, 1, '#ffd34d');
  if (c.chain && !side) p(6, 10, 4, 1, '#ffd34d');
  if (c.scarf) { p(4, 9, 8, 1, '#1d3f8a'); p(5, 9, 2, 1, '#c8102e'); p(9, 9, 2, 1, '#c8102e'); p(6, 10, 2, 2, '#c8102e'); }
  if (c.phone && !side) { p(11, 11, 2, 2, '#222'); p(11, 11, 1, 1, '#7ff0e0'); }
  if (c.crest && !side) { p(bx + 1, 10, bw - 2, 1, '#111'); p(8, 11, 2, 1, c.crest); }
  // la cobaya de Sandra, pequeña, en brazos (marrón y blanca)
  if (c.pet) { const px = side ? (dir === 'left' ? 4 : 9) : 6; p(px, 10, 4, 3, O); p(px + 1, 10, 2, 2, '#a0662e'); p(px + 3, 11, 1, 1, '#f5f0e6'); p(px, 11, 1, 1, '#f5f0e6'); }
  return s;
}

const DIRS = ['down', 'left', 'right', 'up'];
const COLS = [0, 1, 2]; // [quieto, paso 1, paso 2] -> fotogramas del prototipo (el orden de las hojas nuevas)

function mapSheet(look) {
  const sheet = new Canvas(96, 128);
  DIRS.forEach((d, row) => COLS.forEach((f, col) => sheet.blit(mkSprite(look, d, f), col * 32, row * 32, 2)));
  return sheet;
}
function battle(look, dir) {
  const c = new Canvas(96, 96);
  c.blit(mkSprite(look, dir, 0), 0, 0, 6);
  return c;
}

let n = 0;
for (const [id, ch] of Object.entries(chars)) {
  if (!hasSheet(id)) mapSheet(ch.look).save(`${OUT}${id}_mapa.png`);
  battle(ch.look, 'down').save(`${OUT}${id}_frente.png`);
  battle(ch.look, 'up').save(`${OUT}${id}_espalda.png`);
  n += 3;
}
for (const [id, look] of Object.entries(npcLooks)) {
  if (id.startsWith('_')) continue;
  if (!hasSheet(id)) { mapSheet(look).save(`${OUT}${id}_mapa.png`); n++; }
  if (look.battle) {
    battle(look, 'down').save(`${OUT}${id}_frente.png`);
    battle(look, 'up').save(`${OUT}${id}_espalda.png`);
    n += 2;
  }
}
console.log(`${n} sprites placeholder en public/assets/sprites/`);
