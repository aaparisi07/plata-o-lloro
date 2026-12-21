// Genera el tileset placeholder (casillas de 16x16) y el mapa de Marxalenes en formato Tiled JSON:
//   public/assets/tiles/marxalenes.png
//   public/assets/maps/marxalenes.json   (se puede abrir y editar en Tiled)
// Es el mismo barrio del prototipo. Capas del mapa:
//   suelo     (tiles; los que tienen la propiedad collides no se pueden pisar)
//   carteles  (rectángulos; name = id del texto en src/data/npcs.json > signs)
//   rotulos   (puntos; name = texto del rótulo, propiedad color)
//   inicio    (punto donde empiezas y adonde vuelves si pierdes)
// Ojo: si ya has retocado el mapa en Tiled, volver a lanzar esto lo sobrescribe.
// Uso: npm run placeholders
import { writeFileSync, mkdirSync } from 'node:fs';
import { Canvas } from './png.mjs';

const root = new URL('../', import.meta.url).pathname;
const T = 16, MW = 40, MH = 20, COLS = 8;

// ---------- locales (de oeste a este) ----------
const BUILD = [
  { x0: 0, x1: 9, name: 'LOS ARCOS', col: '#c9a46a', arcos: true },
  { x0: 10, x1: 16, name: 'CHINO CARPA', col: '#b8302b', door: 13 },
  { x0: 17, x1: 22, name: 'TKEDAS', col: '#3b6e8f', door: 20 },
  { x0: 23, x1: 28, name: 'RIOJA', col: '#7a3e5c', door: 26 },
  { x0: 29, x1: 34, name: 'TEU LLOC', col: '#4f7d4a', door: 32 },
  { x0: 35, x1: 39, name: 'SZACIRO', col: '#8a6a2f', door: 37 },
];

// ---------- tileset ----------
const TILES = []; // { name, solid, draw(p) }
const tile = (name, solid, draw) => { TILES.push({ name, solid, draw }); return TILES.length - 1; };
const road = (p) => p(0, 0, 16, 16, '#3a3a46');
const grass = (p) => { p(0, 0, 16, 16, '#3f7a35'); p(11, 12, 1, 1, '#58a046'); };
const side = (p) => { p(0, 0, 16, 16, '#b9a98f'); p(0, 15, 16, 1, '#a69479'); p(15, 0, 1, 16, '#a69479'); };

const ID = {};
ID.road = tile('calle', false, road);
ID.roadSpeck = tile('calle_2', false, (p) => { road(p); p(5, 9, 1, 1, '#45455a'); });
ID.roadLine = tile('calle_linea', false, (p) => { road(p); p(0, 7, 8, 2, '#d8d2a8'); });
ID.crossing = tile('paso_cebra', false, (p) => { road(p); for (let i = 0; i < 16; i += 4) p(0, i, 16, 2, '#e6e6e6'); });
ID.sidewalk = tile('acera', false, side);
ID.table = tile('mesa_terraza', true, (p) => { side(p); p(2, 4, 12, 8, '#14101e'); p(3, 4, 10, 6, '#e9e1cf'); p(7, 11, 2, 4, '#444'); });
// el i20 de Gregor ocupa dos casillas seguidas
const car = (p, off) => {
  road(p);
  const q = (x, y, w, h, c) => { const a = Math.max(x - off, 0), b = Math.min(x + w - off, 16); if (b > a) p(a, y, b - a, h, c); };
  q(1, 2, 30, 12, '#14101e'); q(2, 3, 28, 10, '#e8e8ee'); q(9, 4, 12, 4, '#7fa7d9'); q(5, 12, 5, 3, '#111'); q(21, 12, 5, 3, '#111');
};
ID.carL = tile('i20_izq', true, (p) => car(p, 0));
ID.carR = tile('i20_der', true, (p) => car(p, 16));

ID.grass = tile('cesped', false, grass);
ID.grassA = tile('cesped_2', false, (p) => { grass(p); p(4, 6, 1, 2, '#58a046'); });
ID.grassB = tile('cesped_3', false, (p) => { grass(p); p(9, 6, 1, 2, '#58a046'); });
ID.tree = tile('arbol', true, (p) => { grass(p); p(2, 2, 12, 10, '#1f4d22'); p(3, 1, 10, 10, '#2f6b2c'); p(5, 3, 4, 3, '#3f8a3a'); p(7, 11, 2, 4, '#5a3b22'); });
ID.bench = tile('banco', true, (p) => { grass(p); p(2, 6, 12, 3, '#8b5a2b'); p(2, 10, 12, 2, '#6e4521'); p(3, 12, 1, 3, '#333'); p(12, 12, 1, 3, '#333'); });
ID.path = tile('camino', false, (p) => p(0, 0, 16, 16, '#c8ae7a'));
ID.pathSpeck = tile('camino_2', false, (p) => { p(0, 0, 16, 16, '#c8ae7a'); p(6, 7, 2, 1, '#b39a68'); });
ID.carpaA = tile('carpa_blanca', true, (p) => { p(0, 0, 16, 16, '#f4ead5'); p(0, 15, 16, 1, '#00000033'); });
ID.carpaB = tile('carpa_roja', true, (p) => { p(0, 0, 16, 16, '#d93b3b'); p(0, 15, 16, 1, '#00000033'); });

ID.roof = [0, 1, 2].map((y) => tile(`tejado_${y}`, true, (p) => {
  p(0, 0, 16, 16, '#7c3b2a'); p(0, (y * 5) % 16, 16, 1, '#6a2f20'); p(0, (y * 5 + 8) % 16, 16, 1, '#8f4a36');
  if (y === 2) p(0, 14, 16, 2, '#4a2018');
}));
ID.arcos = tile('arcos_suelo', false, (p) => { p(0, 0, 16, 16, '#4a3b2e'); p(0, 0, 16, 3, '#2d241c'); });
ID.pillar = tile('arcos_pilar', true, (p) => {
  p(0, 0, 16, 16, '#4a3b2e'); p(0, 0, 16, 3, '#2d241c'); p(4, 0, 8, 16, '#d9c39a'); p(4, 0, 8, 2, '#b79f74'); p(11, 0, 1, 16, '#a58c62');
});
const wallBase = (p, col) => { p(0, 0, 16, 16, col); p(0, 15, 16, 1, '#00000040'); };
for (const b of BUILD) {
  b.wall = tile(`pared_${b.name}`, true, (p) => wallBase(p, b.col));
  if (b.arcos) continue;
  b.win = tile(`ventana_${b.name}`, true, (p) => {
    wallBase(p, b.col); p(3, 3, 10, 9, '#1c1c2c'); p(4, 4, 8, 7, '#ffd76a'); p(8, 4, 1, 7, '#1c1c2c'); p(4, 7, 8, 1, '#1c1c2c');
  });
  b.doorT = tile(`puerta_${b.name}`, true, (p) => {
    wallBase(p, b.col); p(2, 1, 12, 15, '#2a1a10'); p(3, 2, 10, 14, '#ffe9a8'); p(3, 2, 10, 2, '#ffcf3f');
  });
}

const rows = Math.ceil(TILES.length / COLS);
const ts = new Canvas(COLS * T, rows * T);
TILES.forEach((t, i) => {
  const ox = (i % COLS) * T, oy = Math.floor(i / COLS) * T;
  t.draw((x, y, w, h, c) => ts.rect(ox + x, oy + y, w, h, c));
});
ts.save(root + 'public/assets/tiles/marxalenes.png');

// ---------- mapa (misma rejilla que el prototipo) ----------
const map = Array.from({ length: MH }, () => Array(MW).fill('.'));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < MW && y < MH) map[y][x] = c; };
const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
fill(0, 0, 39, 2, 'R'); fill(0, 3, 39, 5, '#');
for (const b of BUILD) {
  if (b.arcos) { fill(1, 3, 9, 5, 'a'); [1, 4, 7].forEach((x) => set(x, 5, 'P')); set(0, 3, '#'); }
  else { for (let x = b.x0 + 1; x < b.x1; x += 2) set(x, 4, 'w'); set(b.door, 5, 'D'); }
}
fill(0, 6, 39, 7, ',');
const TABLES = [11, 15, 19, 25, 31];
TABLES.forEach((x) => set(x, 7, 't'));
fill(0, 8, 39, 10, '.');
fill(18, 8, 19, 10, '='); fill(30, 8, 31, 10, '=');
fill(0, 11, 39, 11, ',');
fill(0, 12, 15, 19, ','); fill(3, 14, 11, 17, 'C');
fill(16, 12, 39, 19, 'G'); fill(16, 15, 39, 15, '_');
[[17, 13], [20, 12], [24, 13], [28, 12], [33, 13], [36, 12], [18, 17], [23, 18], [27, 17], [32, 18], [35, 16], [38, 17], [37, 17], [39, 15], [39, 13]].forEach(([x, y]) => set(x, y, 'T'));
fill(0, 19, 39, 19, 'T'); fill(39, 12, 39, 18, 'T');
[[22, 14], [30, 14], [26, 16]].forEach(([x, y]) => set(x, y, 'B'));
fill(3, 10, 4, 10, 'K');

const buildAt = (x) => BUILD.find((b) => x >= b.x0 && x <= b.x1) || BUILD[0];
const noise = (x, y) => (x * 73 + y * 151) % 7;
function tileFor(c, x, y) {
  const n = noise(x, y);
  switch (c) {
    case '.': return y === 9 ? ID.roadLine : n === 2 ? ID.roadSpeck : ID.road;
    case '=': return ID.crossing;
    case 'K': return x === 3 ? ID.carL : ID.carR;
    case ',': return ID.sidewalk;
    case 't': return ID.table;
    case 'G': return n === 0 ? ID.grassA : n === 1 ? ID.grassB : ID.grass;
    case 'T': return ID.tree;
    case 'B': return ID.bench;
    case '_': return n === 1 ? ID.pathSpeck : ID.path;
    case 'C': return (x + y) % 2 ? ID.carpaB : ID.carpaA;
    case 'R': return ID.roof[y];
    case 'a': return ID.arcos;
    case 'P': return ID.pillar;
    case '#': return buildAt(x).wall;
    case 'w': return buildAt(x).win;
    case 'D': return buildAt(x).doorT;
    default: return ID.road;
  }
}
const data = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) data.push(tileFor(map[y][x], x, y) + 1);

// ---------- objetos ----------
let oid = 1;
const rectObj = (name, x, y, w, h) => ({ id: oid++, name, type: '', x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true });
const pointObj = (name, x, y, props = []) => ({ id: oid++, name, type: '', point: true, x, y, width: 0, height: 0, rotation: 0, visible: true, properties: props });

const signs = [
  rectObj('carpa', 3, 14, 9, 4),
  rectObj('banco_joseja', 30, 14, 1, 1),
  rectObj('banco_piti', 22, 14, 1, 1),
  rectObj('i20', 3, 10, 2, 1),
  ...BUILD.filter((b) => b.door).map((b) => rectObj('puerta', b.door, 5, 1, 1)),
  ...TABLES.map((x) => rectObj('mesa', x, 7, 1, 1)),
];
const color = (c) => [{ name: 'color', type: 'color', value: c }];
const labels = [
  ...BUILD.map((b) => pointObj(b.name, ((b.x0 + b.x1 + 1) / 2) * T, 2 * T + 3, color(b.arcos ? '#ffffcf3f' : '#fffff4d6'))),
  pointObj('CARPA FALLA', 7.5 * T, 13 * T + 2, color('#ffffcf3f')),
  pointObj('PARQUE', 27 * T, 12 * T + 3, color('#ffc9f0a8')),
];
const spawn = [pointObj('inicio', 19 * T + T / 2, 11 * T + T / 2)];

const group = (id, name, objects) => ({ id, name, type: 'objectgroup', draworder: 'topdown', objects, opacity: 1, visible: true, x: 0, y: 0 });
const tiled = {
  compressionlevel: -1,
  type: 'map', version: '1.10', tiledversion: '1.10.2',
  orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
  width: MW, height: MH, tilewidth: T, tileheight: T,
  nextlayerid: 5, nextobjectid: oid,
  layers: [
    { id: 1, name: 'suelo', type: 'tilelayer', width: MW, height: MH, x: 0, y: 0, opacity: 1, visible: true, data },
    group(2, 'carteles', signs),
    group(3, 'rotulos', labels),
    group(4, 'inicio', spawn),
  ],
  tilesets: [{
    firstgid: 1, name: 'marxalenes', image: '../tiles/marxalenes.png',
    imagewidth: COLS * T, imageheight: rows * T, tilewidth: T, tileheight: T,
    tilecount: TILES.length, columns: COLS, margin: 0, spacing: 0,
    tiles: TILES.map((t, i) => ({
      id: i,
      properties: [{ name: 'nombre', type: 'string', value: t.name }, { name: 'collides', type: 'bool', value: t.solid }],
    })),
  }],
};
mkdirSync(root + 'public/assets/maps', { recursive: true });
writeFileSync(root + 'public/assets/maps/marxalenes.json', JSON.stringify(tiled));
console.log(`Tileset con ${TILES.length} casillas y mapa ${MW}x${MH} en public/assets/`);
