// Cartas de la baraja española en pixel art (docs/fase4.md, sección 2), para el truc y Las Rondas.
// En la carta: el número arriba a la izquierda, del color del palo, y el palo dibujado (copa, moneda, espada o basto).
// El comodín lleva su propio diseño: fondo morado con una estrella de colores.
import Phaser from 'phaser';
import { addText } from './dialog.js';

// 9x9: '#' color del palo, 'l' claro, 'd' oscuro, '.' nada
const ART = {
  copas: [
    '.ddddddd.',
    '.d#lll#d.',
    '.d#####d.',
    '..d###d..',
    '...d#d...',
    '....#....',
    '....#....',
    '..d###d..',
    '.ddddddd.',
  ],
  oros: [
    '..ddddd..',
    '.d#####d.',
    'd##lll##d',
    'd#l###l#d',
    'd#l#d#l#d',
    'd#l###l#d',
    'd##lll##d',
    '.d#####d.',
    '..ddddd..',
  ],
  espadas: [
    '....l....',
    '...l#d...',
    '...l#d...',
    '...l#d...',
    '...l#d...',
    '.ddddddd.',
    '...d#d...',
    '...d#d...',
    '....d....',
  ],
  bastos: [
    '..ddd....',
    '.d#l#d...',
    '.d#l##d..',
    '..d#l#d..',
    '..dd#l#d.',
    '...d#l#d.',
    '....d#ld.',
    '....d##d.',
    '.....dd..',
  ],
  joker: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.#.....#.',
  ],
};
const RAINBOW = [0xe5484d, 0xff8a3d, 0xffcf3f, 0xffcf3f, 0x5ad45a, 0x5ad45a, 0x3fa9d9, 0x8a6cff, 0xd96cd9];

const shade = (hex, k) => {
  const c = Phaser.Display.Color.IntegerToColor(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return Phaser.Display.Color.GetColor(f(c.red), f(c.green), f(c.blue));
};

// el dibujo del palo, a escala s, con la esquina de arriba a la izquierda en (x, y)
export function drawSuit(g, x, y, suit, hex, s = 1) {
  const rows = ART[suit];
  const col = { '#': hex, l: shade(hex, 0.55), d: shade(hex, -0.45) };
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    g.fillStyle(suit === 'joker' ? RAINBOW[j] : col[ch]).fillRect(x + i * s, y + j * s, s, s);
  }));
}

// Dibuja una carta y devuelve un contenedor en (x, y).
// opts: { w, h, label (texto del número), color (#rrggbb del palo), back, gray, sel, forced }
export function drawCard(scene, x, y, c, opts = {}) {
  const { w = 22, h = 30, back = false, gray = false, sel = false, forced = false } = opts;
  const box = scene.add.container(x, y);
  const g = scene.add.graphics();
  box.add(g);
  if (sel) g.fillStyle(0xffcf3f).fillRect(-2, -2, w + 4, h + 4);
  g.fillStyle(0x14101e).fillRect(-1, -1, w + 2, h + 2);
  const big = w >= 30;
  if (back) {
    g.fillStyle(0x8a2a2a).fillRect(0, 0, w, h);
    g.fillStyle(0xb04040).fillRect(2, 2, w - 4, h - 4);
    box.add(addText(scene, w / 2, h / 2 - 4, '?', '#f4ead5').setOrigin(0.5, 0));
    return box;
  }
  if (c.joker) {
    g.fillStyle(0x2b1f4a).fillRect(0, 0, w, h);
    g.lineStyle(1, 0xffcf3f).strokeRect(1.5, 1.5, w - 3, h - 3);
    const s = big ? 3 : 2;
    drawSuit(g, Math.floor((w - 9 * s) / 2), Math.floor((h - 9 * s) / 2), 'joker', 0, s);
    return box;
  }
  const hex = Phaser.Display.Color.HexStringToColor(opts.color || '#14101e').color;
  g.fillStyle(gray ? 0xa8a29a : forced ? 0xffe9a8 : 0xf4ead5).fillRect(0, 0, w, h);
  // número grande arriba a la izquierda, del color del palo
  const label = opts.label ?? String(c.rank);
  const size = big ? 16 : 8;
  const fits = label.length * size <= w - 2;
  const t = addText(scene, 2, 2, label, opts.color || '#14101e', fits ? size : 8).setShadow(0, 0, '#000', 0);
  box.add(t);
  // el palo abajo, centrado
  const s = big ? 2 : 1;
  drawSuit(g, Math.floor((w - 9 * s) / 2), h - 9 * s - (big ? 3 : 2), c.suit, gray ? shade(hex, 0.2) : hex, s);
  return box;
}
