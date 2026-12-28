// Carga el mapa de una zona de Marxalenes (Tiled JSON, public/assets/maps/<zona>.json) y lee sus capas de objetos.
import { FONT } from './dialog.js';
import { data } from '../data/index.js';

export const TILE = 16;

// Tiled guarda las propiedades como lista; según la versión, Phaser las deja como lista u objeto.
export function prop(obj, name) {
  const p = obj.properties;
  if (!p) return undefined;
  if (Array.isArray(p)) return p.find((x) => x.name === name)?.value;
  return p[name];
}

// Tiled escribe los colores como #AARRGGBB
const tiledColor = (c, fallback) => (c ? (c.length === 9 ? `#${c.slice(3)}` : c) : fallback);

// Casillas que no se pisan de una zona, leídas del JSON: tiles con collides y la base de los objetos
// (propiedad 'solido' = "x0,y0,x1,y1"). Se calcula una vez por zona.
const gridCache = new Map();
export function solidGrid(json) {
  if (gridCache.has(json)) return gridCache.get(json);
  const W = json.width, H = json.height;
  const grid = new Uint8Array(W * H);
  const solidGid = new Set();
  for (const ts of json.tilesets) {
    for (const t of ts.tiles || []) if (prop(t, 'collides')) solidGid.add(ts.firstgid + t.id);
  }
  for (const l of json.layers.filter((x) => x.type === 'tilelayer')) {
    l.data.forEach((g, i) => { if (solidGid.has(g)) grid[i] = 1; });
  }
  for (const o of json.layers.filter((l) => l.name === 'objetos' || l.name === 'senales').flatMap((l) => l.objects)) {
    const v = prop(o, 'solido');
    if (!v) continue;
    const [x0, y0, x1, y1] = v.split(',').map(Number);
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) grid[y * W + x] = 1;
  }
  gridCache.set(json, grid);
  return grid;
}

const zoneJson = (scene, zone) => scene.cache.tilemap.get(`mapa_${zone}`)?.data;

// ¿Se puede pisar la casilla (x, y) de otra zona? Lee el JSON del mapa ya cargado, sin crearlo.
export function walkableIn(scene, zone, x, y) {
  const json = zoneJson(scene, zone);
  if (!json || x < 0 || y < 0 || x >= json.width || y >= json.height) return false;
  return !solidGrid(json)[y * json.width + x];
}

// Fila de la acera de arriba de la calle de cada zona: al pasar de zona se conserva la fila relativa a la calle
export const streetRow = (scene, zone) => prop(zoneJson(scene, zone) || {}, 'calle') ?? 8;

export const zoneWidth = (scene, zone) => scene.cache.tilemap.get(`mapa_${zone}`)?.data.width || 0;

// Si la pantalla es más alta (o más ancha) que la zona, la cámara la centra y lo de fuera se rellena:
// cielo de noche por arriba y parque por abajo, para que no queden franjas negras.
export function frameZone(scene, map, W, H) {
  const mw = map.widthInPixels, mh = map.heightInPixels;
  // un margen por fuera de la zona: en el borde (o debajo del marcador) no te quedas pegado al canto de la pantalla
  const M = data.balance.camara;
  const bx = Math.min(-M.lados, Math.floor((mw - W) / 2)), by = Math.min(-M.arriba, Math.floor((mh - H) / 2));
  const bw = Math.max(mw + M.lados * 2, W), bh = Math.max(mh + M.abajo - by, H);
  if (by < 0) {
    const g = scene.add.graphics().setDepth(-10);
    g.fillStyle(0x1c1636).fillRect(bx, by, bw, -by);
    for (let i = 0; i < 24; i++) g.fillStyle(i % 3 ? 0x3a2a66 : 0xffcf3f).fillRect(bx + ((i * 53) % bw), by + ((i * 29) % -by), 1, 1);
    g.fillStyle(0x24522a).fillRect(bx, mh, bw, bh + by - mh);
    for (let x = bx; x < bx + bw; x += 16) g.fillStyle(0x1f4d22).fillRect(x + 2, mh + 2 + ((x / 16) % 3) * 5, 12, 10);
  }
  // a los lados sigue el suelo del borde, oscurecido: ya no se puede andar por ahí
  if (bx < 0) {
    const g = scene.add.graphics().setDepth(-4.2);
    const dcha = bx + bw - mw;
    [[0, bx, -bx], [map.width - 1, mw, dcha]].forEach(([col, x, w]) => {
      const n = Math.ceil(w / TILE), filas = Array.from({ length: map.height }, (_, y) => Array(n).fill(map.getTileAt(col, y, true, 'suelo')?.index ?? -1));
      const m = scene.make.tilemap({ data: filas, tileWidth: TILE, tileHeight: TILE });
      const ts = map.tilesets.map((t) => m.addTilesetImage(t.name, t.image.key, TILE, TILE, 0, 0, t.firstgid));
      m.createLayer(0, ts, col ? mw : -n * TILE, 0).setDepth(-5);
      g.fillStyle(0x14101e, 0.45).fillRect(x, 0, w, mh);
    });
  }
  scene.cameras.main.setBounds(bx, by, bw, bh);
}

// Texturas que usa el mapa: tilesets y las imágenes de edificios y objetos (public/assets/edificios, objetos)
export const TILESETS = ['calle', 'chalet', 'piscina'];
export const MAP_IMAGES = [
  'edificios/teu_lloc', 'edificios/bar_santi', 'edificios/chino_carpa', 'edificios/mini_rioja', 'edificios/tkedas',
  'edificios/casal_falla', 'edificios/escudo_falla', 'edificios/estanco', 'edificios/friends', 'edificios/club_birra',
  'edificios/chalet_casa',
  'objetos/arbol', 'objetos/banco', 'objetos/barbacoa', 'objetos/coche_blanco', 'objetos/coche_gris', 'objetos/coche_rojo',
  'objetos/contenedor_azul', 'objetos/contenedor_verde', 'objetos/farola', 'objetos/felpudo', 'objetos/futbolin', 'objetos/i20',
  'objetos/mesa_sombrilla', 'objetos/moto', 'objetos/palmera', 'objetos/papelera', 'objetos/seto', 'objetos/tumbonas',
];

export function createZone(scene, zone, offsetY = 0) {
  const map = scene.make.tilemap({ key: `mapa_${zone}` });
  const tilesets = TILESETS.map((n) => map.addTilesetImage(n, `tiles_${n}`));
  const layer = map.createLayer('suelo', tilesets, 0, offsetY).setDepth(-5);
  const top = map.createLayer('encima', tilesets, 0, offsetY)?.setDepth(-4);

  // el agua de la piscina se mueve: alterna las dos fases cada medio segundo
  const ts = tilesets.find((t) => t.name === 'piscina');
  if (ts) {
    const g = ts.firstgid;
    const swap = { [g]: g + 1, [g + 1]: g, [g + 2]: g + 3, [g + 3]: g + 2 };
    const water = [];
    layer.forEachTile((t) => { if (swap[t.index]) water.push(t); });
    if (water.length) {
      scene.time.addEvent({ delay: 520, loop: true, callback: () => water.forEach((t) => { t.index = swap[t.index]; }) });
    }
  }

  // edificios y objetos: imágenes apoyadas por abajo, ordenadas por la y de su base
  const pies = scene.add.graphics().setDepth(-3.6); // la sombra del pie: marca la casilla que no se pisa
  const images = (map.getObjectLayer('objetos')?.objects || []).map((o) => {
    const im = scene.add.image(o.x, o.y + offsetY, o.name).setOrigin(0, 1).setDepth(o.name === 'objetos/felpudo' ? -3 : o.y + offsetY); // el felpudo se pisa
    const s = o.name.startsWith('objetos/') && prop(o, 'solido')?.split(',').map(Number);
    if (s) {
      im.solido = s;
      const w = (s[2] - s[0] + 1) * TILE;
      pies.fillStyle(0x0c0818, 0.4).fillEllipse(s[0] * TILE + w / 2, o.y + offsetY - 1, w + 2, 8);
    }
    return im;
  });

  // el muro de la parcela del chalet es un tile casi del color de la acera: encima va un seto, para que se vea que no se pasa
  const ch = tilesets.find((t) => t.name === 'chalet');
  const esMuro = (x, y) => layer.getTileAt(x, y)?.index === ch?.firstgid + 5;
  for (let y = 0; ch && y < map.height; y++) {
    let g = null;
    for (let x = 0; x < map.width; x++) {
      if (!esMuro(x, y)) continue;
      g ||= scene.add.graphics().setDepth((y + 1) * TILE + offsetY - 1);
      const X = x * TILE, Y = y * TILE + offsetY, izq = esMuro(x - 1, y), der = esMuro(x + 1, y), arr = esMuro(x, y - 1), aba = esMuro(x, y + 1);
      const l = izq ? 0 : 1, w = TILE - l - (der ? 0 : 1);
      g.fillStyle(0x14301a).fillRect(X + (izq ? 0 : 0), Y - (arr ? 0 : 5), TILE, TILE + (arr ? 0 : 5));
      g.fillStyle(0x2f7a2f).fillRect(X + l, Y - (arr ? 0 : 4), w, TILE + (arr ? 0 : 4) - (aba ? 0 : 1));
      if (!aba) g.fillStyle(0x24602a).fillRect(X + l, Y + 8, w, 7);
      // hojas
      for (let i = 0; i < 7; i++) {
        const k = (x * 31 + y * 17 + i * 53) % 97, px = X + l + (k % (w - 3)), py = Y - (arr ? 0 : 3) + ((k * 7) % (aba ? 14 : 11));
        g.fillStyle(i % 3 ? 0x56a83c : 0x8acb50).fillRect(px, py, 3, 1).fillRect(px + 1, py - 1, 1, 1);
      }
    }
  }

  // rótulos sueltos del mapa (los nombres de los bares ya salen en sus letreros)
  const labels = (map.getObjectLayer('rotulos')?.objects || []).map((o) =>
    scene.add.text(o.x, o.y + offsetY, o.name, {
      fontFamily: FONT, fontSize: '8px', color: tiledColor(prop(o, 'color'), '#fff4d6'),
      backgroundColor: '#14101ecc', padding: { x: 4, y: 2 },
    }).setOrigin(0.5, 0).setDepth(-3));

  const signs = (map.getObjectLayer('carteles')?.objects || []).map((o) => ({
    id: o.name,
    x0: Math.round(o.x / TILE), y0: Math.round(o.y / TILE),
    x1: Math.round((o.x + o.width) / TILE) - 1, y1: Math.round((o.y + o.height) / TILE) - 1,
  }));

  // casilla de delante de la puerta de cada sitio (para el final)
  const doors = (map.getObjectLayer('puertas')?.objects || []).map((o) => ({
    id: o.name, x: Math.floor(o.x / TILE), y: Math.floor(o.y / TILE),
  }));

  const sp = map.getObjectLayer('inicio')?.objects?.[0];
  const spawn = sp ? { x: Math.floor(sp.x / TILE), y: Math.floor(sp.y / TILE) } : { x: 0, y: 0 };

  const json = scene.cache.tilemap.get(`mapa_${zone}`).data;
  const grid = solidGrid(json);
  const solidAt = (x, y) => {
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
    return !!grid[y * map.width + x];
  };

  // el césped de Juan (el de dentro de la parcela): segado a rayas y con un bordillo de piedra, para que se vea cuál no se pisa
  const parcela = prop(json, 'parcela')?.split(',').map(Number);
  const esCesped = (x, y) => {
    if (!parcela || x < parcela[0] || y < parcela[1] || x > parcela[2] || y > parcela[3]) return false;
    const i = layer.getTileAt(x, y)?.index;
    return i >= ch.firstgid && i <= ch.firstgid + 2;
  };
  if (parcela) {
    const g = scene.add.graphics().setDepth(-4.5), T = TILE;
    for (let y = parcela[1]; y <= parcela[3]; y++) {
      for (let x = parcela[0]; x <= parcela[2]; x++) {
        if (!esCesped(x, y)) continue;
        const X = x * T, Y = y * T + offsetY;
        g.fillStyle(y % 2 ? 0xb6f27a : 0x0d3a12, y % 2 ? 0.3 : 0.2).fillRect(X, Y, T, T);
        const pisable = (a, b) => !esCesped(a, b) && !solidAt(a, b);
        [[x - 1, y, X, Y, 2, T], [x + 1, y, X + T - 2, Y, 2, T], [x, y - 1, X, Y, T, 2], [x, y + 1, X, Y + T - 2, T, 2]].forEach(([a, b, px, py, w, h]) => {
          if (!pisable(a, b)) return;
          g.fillStyle(0x3a2a1a).fillRect(px, py, w, h);
          for (let k = 0; k < T; k += 4) g.fillStyle(0xf6ecd2).fillRect(px + (h > w ? 0 : k), py + (h > w ? k : 0), h > w ? 2 : 3, h > w ? 3 : 2);
        });
      }
    }
  }

  return { esCesped, map, layer, top, images, labels, signs, doors, spawn: sp ? spawn : null, solidAt, calle: prop(json, 'calle') ?? 8 };
}
