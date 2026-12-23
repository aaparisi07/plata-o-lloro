// Cartas de la baraja española con los dibujos de minis/truc/, para el truc y Las Rondas.
// Carta en blanco (frente.png) y encima el número, del color del palo, y el palo; la sota, el caballo y el rey
// llevan su figura y el palo en pequeño en la esquina. El comodín lleva su diseño: fondo morado y una estrella de colores.
import { data } from '../data/index.js';
import { addText } from './dialog.js';
import { fitPic, pic } from './minigfx.js';

const STAR = [
  '....#....',
  '....#....',
  '...###...',
  '#########',
  '.#######.',
  '..#####..',
  '..##.##..',
  '.##...##.',
  '.#.....#.',
];
const RAINBOW = [0xe5484d, 0xff8a3d, 0xffcf3f, 0xffcf3f, 0x5ad45a, 0x5ad45a, 0x3fa9d9, 0x8a6cff, 0xd96cd9];
const GRAY = 0xa8a29a, FORCED = 0xffe08a;

// el dibujo del palo, centrado en (x, y) y sin pasarse de w×h
export const addSuit = (scene, x, y, suit, w, h) => fitPic(scene, x, y, `truc/${suit}`, w, h);

// carta boca abajo con la esquina en (x, y)
export const cardBack = (scene, x, y, w, h) => pic(scene, x, y, 'truc/dorso').setOrigin(0, 0).setDisplaySize(w, h);

// Dibuja una carta y devuelve un contenedor en (x, y).
// opts: { w, h, label (texto del número), color (#rrggbb del palo), back, gray, sel, forced }
export function drawCard(scene, x, y, c, opts = {}) {
  const { w = 22, h = 30, back = false, gray = false, sel = false, forced = false } = opts;
  const box = scene.add.container(x, y);
  const g = scene.add.graphics();
  box.add(g);
  if (sel) g.fillStyle(0xffcf3f).fillRoundedRect(-2, -2, w + 4, h + 4, 3);
  if (back) {
    box.add(cardBack(scene, 0, 0, w, h));
    return box;
  }
  if (c.joker) {
    g.fillStyle(0x14101e).fillRoundedRect(0, 0, w, h, 2);
    g.fillStyle(0x2b1f4a).fillRoundedRect(1, 1, w - 2, h - 2, 2);
    g.lineStyle(1, 0xffcf3f).strokeRect(2.5, 2.5, w - 5, h - 5);
    const s = w >= 30 ? 3 : 2;
    const x0 = Math.floor((w - 9 * s) / 2), y0 = Math.floor((h - 9 * s) / 2);
    STAR.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') g.fillStyle(RAINBOW[j]).fillRect(x0 + i * s, y0 + j * s, s, s); }));
    return box;
  }
  const front = pic(scene, 0, 0, 'truc/frente').setOrigin(0, 0).setDisplaySize(w, h);
  if (gray) front.setTint(GRAY); else if (forced) front.setTint(FORCED);
  box.add(front);
  const label = opts.label ?? String(c.rank);
  const fig = data.graficos.cartas.figuras[c.rank];
  const k = w >= 30 && !fig && label.length * 12 <= w - 4 ? 1.5 : 1;
  const top = 3 + 8 * k; // donde acaba el número
  const num = addText(scene, 3, 3, label, opts.color || '#14101e').setShadow(0, 0, '#000', 0).setScale(k);
  const art = [];
  if (fig) {
    // la figura, de pie en la carta, y el palo arriba a la derecha
    art.push(fitPic(scene, w / 2, h - 3, fig, w - 5, h - top - 2).setOrigin(0.5, 1));
    art.push(addSuit(scene, w - 3, 3, c.suit, w * 0.3, 10).setOrigin(1, 0));
  } else art.push(addSuit(scene, w / 2, (top + h - 2) / 2 + 1, c.suit, w - 8, h - top - 5));
  if (gray) art.forEach((a) => a.setTint(0xb8b0a8));
  box.add([...art, num]);
  return box;
}
