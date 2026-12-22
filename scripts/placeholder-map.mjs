// Genera el tileset placeholder (casillas de 16x16) y los 4 mapas de Marxalenes en formato Tiled JSON
// (docs/fase3.md, sección 2). Las zonas van en fila, de oeste a este, y se pasa de una a otra por los bordes:
//   public/assets/tiles/marxalenes.png
//   public/assets/maps/chalet.json, bares.json, falla.json, cedro.json   (se pueden abrir y editar en Tiled)
// Capas de cada mapa:
//   suelo     (tiles; los que tienen la propiedad collides no se pueden pisar)
//   carteles  (rectángulos; name = id del texto en src/data/npcs.json > signs)
//   rotulos   (puntos; name = texto del rótulo, propiedad color). Van a media fachada.
//   puertas   (puntos; name = id del sitio, la casilla de delante de la puerta, para el final)
//   inicio    (punto donde empiezas y adonde vuelves si pierdes; solo en la zona de bares)
// Ojo: si ya has retocado los mapas en Tiled, volver a lanzar esto los sobrescribe.
// Uso: npm run placeholders
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { Canvas } from './png.mjs';

const root = new URL('../', import.meta.url).pathname;
const T = 16, MH = 20, COLS = 8;
// ancho de cada zona en casillas: el Chalet y la Falla, lo justo para lo que tienen (docs/fase4.md, sección 1.3)
const WIDTH = { chalet: 22, bares: 40, falla: 26, cedro: 40 };

// ---------- edificios de cada zona (de oeste a este) ----------
// door: columna de la puerta (fila 5). place: id del sitio para el final. label: false = sin rótulo
const ZONES = {
  chalet: [
    { x0: 6, x1: 20, name: 'CHALET DE JUAN', col: '#e6d8b8', door: 13, place: 'chalet' },
  ],
  bares: [
    { x0: 0, x1: 7, name: 'TEU LLOC', col: '#4f7d4a', door: 3, place: 'teu_lloc' },
    { x0: 8, x1: 15, name: 'BAR SANTI', col: '#8a6a2f', door: 11, place: 'bar_santi' },
    { x0: 16, x1: 23, name: 'CHINO CARPA', col: '#b8302b', door: 19, place: 'chino_carpa' },
    { x0: 24, x1: 31, name: 'RIOJA', col: '#7a3e5c', door: 27, place: 'rioja' },
    { x0: 32, x1: 39, name: 'TKEDAS', col: '#3b6e8f', door: 36, place: 'tkedas' },
  ],
  falla: [
    { x0: 0, x1: 6, name: 'FINCA', col: '#9a8a7a', label: false },
    { x0: 7, x1: 19, name: 'CASAL', col: '#c9a46a', label: false },
    // el estanco (docs/fase5.md, sección 4): el estanquero atiende en la puerta
    { x0: 20, x1: 25, name: 'ESTANCO', col: '#6b5a3a', door: 22, place: 'estanco' },
  ],
  cedro: [
    { x0: 0, x1: 2, name: 'FINCA3', col: '#7a6a5a', label: false },
    { x0: 3, x1: 14, name: 'FRIENDS', col: '#2f5f8a', door: 8, place: 'friends' },
    { x0: 15, x1: 23, name: 'FINCA4', col: '#8a7a6a', label: false },
    { x0: 24, x1: 35, name: 'CLUB DE LA BIRRA', col: '#8a5a24', door: 29, place: 'clubbirra' },
    { x0: 36, x1: 39, name: 'FINCA5', col: '#7a6a5a', label: false },
  ],
};
const BUILD = Object.values(ZONES).flat();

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

ID.water = tile('piscina', true, (p) => { p(0, 0, 16, 16, '#3fa9d9'); p(3, 5, 6, 1, '#8fd6f2'); p(9, 11, 5, 1, '#8fd6f2'); });
ID.poolEdge = tile('borde_piscina', false, (p) => { p(0, 0, 16, 16, '#e8e2d2'); p(0, 15, 16, 1, '#c9c1ad'); });
ID.terrace = tile('terraza', false, (p) => { p(0, 0, 16, 16, '#c98b5a'); p(0, 7, 16, 1, '#a9703f'); p(7, 0, 1, 7, '#a9703f'); });
ID.plaza = tile('explanada', false, (p) => { p(0, 0, 16, 16, '#9c948a'); p(0, 15, 16, 1, '#8a8278'); p(4, 4, 1, 1, '#aaa298'); });
ID.hedge = tile('seto', true, (p) => { p(0, 0, 16, 16, '#24522a'); p(2, 2, 5, 4, '#2f6b33'); p(9, 8, 5, 4, '#2f6b33'); });
ID.sky = tile('cielo', true, (p) => { p(0, 0, 16, 16, '#1c1636'); p(5, 6, 1, 1, '#5a5480'); });
ID.carpaDoor = tile('carpa_puerta', true, (p) => { p(0, 0, 16, 16, '#f4ead5'); p(3, 3, 10, 13, '#2a1a10'); p(4, 4, 8, 12, '#ffe9a8'); });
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
const rows_ = rows;

// ---------- mapas ----------
// Rejilla común: 0-2 tejados, 3-5 fachadas (puerta en la fila 5), 6-7 acera y terrazas, 8-10 calle,
// 11 acera y 12-19 lo propio de cada zona. La calle y las aceras cruzan de borde a borde para pasar de zona.
function makeZone(id) {
  const blds = ZONES[id];
  const MW = WIDTH[id], E = MW - 1;
  const map = Array.from({ length: MH }, () => Array(MW).fill('.'));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < MW && y < MH) map[y][x] = c; };
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const signs = [], extraLabels = [], doors = [];
  let spawn = null;

  fill(0, 0, E, 2, 'S'); fill(0, 3, E, 5, 'H');
  for (const b of blds) {
    fill(b.x0, 0, b.x1, 2, 'R'); fill(b.x0, 3, b.x1, 5, '#');
    for (let x = b.x0 + 1; x < b.x1; x += 2) set(x, 4, 'w');
    if (b.door !== undefined) { set(b.door, 5, 'D'); signs.push(['puerta', b.door, 5, 1, 1]); doors.push([b.place, b.door, 6]); }
  }
  fill(0, 6, E, 7, ','); fill(0, 8, E, 10, '.'); fill(0, 11, E, 11, ',');

  if (id === 'chalet') {
    // terraza con mesa delante del chalet y jardín con piscina; por el oeste no se sale
    fill(6, 6, 20, 7, 'e'); set(11, 7, 't'); signs.push(['mesa_juan', 11, 7, 1, 1]);
    fill(0, 12, E, 19, 'G'); fill(5, 13, 18, 17, 'E'); fill(6, 14, 17, 16, 'W'); signs.push(['piscina', 6, 14, 12, 3]);
    fill(0, 0, 0, 19, 'T'); fill(0, 19, E, 19, 'T');
    [[20, 13], [20, 17], [3, 14], [2, 17]].forEach(([x, y]) => set(x, y, 'T'));
  }
  if (id === 'bares') {
    [1, 14, 23, 30, 38].forEach((x) => { set(x, 7, 't'); signs.push(['mesa', x, 7, 1, 1]); });
    fill(9, 10, 10, 10, 'K'); signs.push(['i20', 9, 10, 2, 1]);
    fill(17, 8, 18, 10, '='); fill(30, 8, 31, 10, '=');
    fill(0, 12, 39, 19, 'G'); fill(0, 15, 39, 15, '_');
    [[3, 13], [7, 12], [12, 13], [17, 13], [24, 13], [28, 12], [33, 13], [36, 12], [5, 17], [11, 18], [18, 17], [23, 18], [27, 17], [32, 18], [35, 16], [38, 17]]
      .forEach(([x, y]) => set(x, y, 'T'));
    fill(0, 19, 39, 19, 'T');
    [[22, 14], [30, 14], [14, 16]].forEach(([x, y]) => set(x, y, 'B'));
    signs.push(['banco_joseja', 30, 14, 1, 1], ['banco_piti', 22, 14, 1, 1], ['banco', 14, 16, 1, 1]);
    spawn = [20, 11];
    extraLabels.push(['PARQUE', 20 * T, 12 * T + 3, '#ffc9f0a8']);
  }
  if (id === 'falla') {
    // explanada grande con la carpa en medio
    fill(0, 12, E, 19, 'p');
    fill(5, 12, 20, 15, 'C'); set(13, 15, 'c'); signs.push(['carpa', 5, 12, 16, 4]);
    doors.push(['falla', 13, 16]);
    fill(0, 19, E, 19, 'T'); [[1, 18], [24, 18]].forEach(([x, y]) => set(x, y, 'T'));
    extraLabels.push(['FALLA PORTUGAL-FRAGATA', 13 * T, 13 * T + 2, '#ffffcf3f']);
  }
  if (id === 'cedro') {
    // Friends y Club de la Birra; el parque de abajo, y por el este no se sale
    fill(0, 12, 39, 19, 'G'); fill(0, 15, 39, 15, '_');
    fill(39, 0, 39, 19, 'T'); fill(0, 19, 39, 19, 'T');
    [[4, 13], [12, 12], [20, 13], [27, 12], [33, 13], [6, 17], [15, 18], [24, 17], [31, 18], [36, 17], [37, 17], [36, 19]].forEach(([x, y]) => set(x, y, 'T'));
    [[9, 7], [30, 7]].forEach(([x, y]) => { set(x, y, 't'); signs.push(['mesa', x, y, 1, 1]); });
    extraLabels.push(['CEDRO', 20 * T, 12 * T + 3, '#ffc9f0a8']);
  }

  const buildAt = (x) => blds.find((b) => x >= b.x0 && x <= b.x1) || blds[0];
  const noise = (x, y) => (x * 73 + y * 151) % 7;
  const tileFor = (c, x, y) => {
    const n = noise(x, y);
    switch (c) {
      case '.': return y === 9 ? ID.roadLine : n === 2 ? ID.roadSpeck : ID.road;
      case '=': return ID.crossing;
      case 'K': return x === 9 ? ID.carL : ID.carR;
      case ',': return ID.sidewalk;
      case 't': return ID.table;
      case 'G': return n === 0 ? ID.grassA : n === 1 ? ID.grassB : ID.grass;
      case 'T': return ID.tree;
      case 'B': return ID.bench;
      case '_': return n === 1 ? ID.pathSpeck : ID.path;
      case 'C': return (x + y) % 2 ? ID.carpaB : ID.carpaA;
      case 'c': return ID.carpaDoor;
      case 'R': return ID.roof[y];
      case 'S': return ID.sky;
      case 'H': return ID.hedge;
      case 'W': return ID.water;
      case 'E': return ID.poolEdge;
      case 'e': return ID.terrace;
      case 'p': return ID.plaza;
      case '#': return buildAt(x).wall;
      case 'w': return buildAt(x).win;
      case 'D': return buildAt(x).doorT;
      default: return ID.road;
    }
  };
  const data = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) data.push(tileFor(map[y][x], x, y) + 1);

  let oid = 1;
  const rectObj = (name, x, y, w, h) => ({ id: oid++, name, type: '', x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true });
  const pointObj = (name, x, y, props = []) => ({ id: oid++, name, type: '', point: true, x, y, width: 0, height: 0, rotation: 0, visible: true, properties: props });
  const color = (c) => [{ name: 'color', type: 'color', value: c }];
  // rótulos a media fachada (fila 4), con fondo oscuro para que se lean siempre
  const labels = [
    ...blds.filter((b) => b.label !== false).map((b) => pointObj(b.name, ((b.x0 + b.x1 + 1) / 2) * T, 4 * T - 2, color('#fffff4d6'))),
    ...extraLabels.map(([n, x, y, c]) => pointObj(n, x, y, color(c))),
  ];
  const group = (gid, name, objects) => ({ id: gid, name, type: 'objectgroup', draworder: 'topdown', objects, opacity: 1, visible: true, x: 0, y: 0 });
  const tiled = {
    compressionlevel: -1,
    type: 'map', version: '1.10', tiledversion: '1.10.2',
    orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
    width: MW, height: MH, tilewidth: T, tileheight: T,
    nextlayerid: 6, nextobjectid: 0,
    layers: [
      { id: 1, name: 'suelo', type: 'tilelayer', width: MW, height: MH, x: 0, y: 0, opacity: 1, visible: true, data },
      group(2, 'carteles', signs.map(([n, x, y, w, h]) => rectObj(n, x, y, w, h))),
      group(3, 'rotulos', labels),
      group(4, 'puertas', doors.map(([n, x, y]) => pointObj(n, x * T + T / 2, y * T + T / 2))),
      group(5, 'inicio', spawn ? [pointObj('inicio', spawn[0] * T + T / 2, spawn[1] * T + T / 2)] : []),
    ],
    tilesets: [{
      firstgid: 1, name: 'marxalenes', image: '../tiles/marxalenes.png',
      imagewidth: COLS * T, imageheight: rows_ * T, tilewidth: T, tileheight: T,
      tilecount: TILES.length, columns: COLS, margin: 0, spacing: 0,
      tiles: TILES.map((t, i) => ({
        id: i,
        properties: [{ name: 'nombre', type: 'string', value: t.name }, { name: 'collides', type: 'bool', value: t.solid }],
      })),
    }],
  };
  tiled.nextobjectid = oid;
  writeFileSync(root + `public/assets/maps/${id}.json`, JSON.stringify(tiled));
}

mkdirSync(root + 'public/assets/maps', { recursive: true });
rmSync(root + 'public/assets/maps/marxalenes.json', { force: true });
Object.keys(ZONES).forEach(makeZone);
console.log(`Tileset con ${TILES.length} casillas y ${Object.keys(ZONES).length} mapas de ${MH} filas en public/assets/maps/`);
