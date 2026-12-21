// Carga el mapa de Marxalenes (Tiled JSON) y lee sus capas de objetos.
import { FONT } from './dialog.js';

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

export function createMarxalenes(scene, offsetY = 0) {
  const map = scene.make.tilemap({ key: 'marxalenes' });
  const tileset = map.addTilesetImage('marxalenes', 'tiles_marxalenes');
  const layer = map.createLayer('suelo', tileset, 0, offsetY);

  // rótulos de los bares, como texto del juego (no en el tileset)
  const labels = (map.getObjectLayer('rotulos')?.objects || []).map((o) =>
    scene.add.text(o.x, o.y + offsetY, o.name, {
      fontFamily: FONT, fontSize: '8px', color: tiledColor(prop(o, 'color'), '#fff4d6'),
      backgroundColor: '#14101e', padding: { x: 4, y: 2 },
    }).setOrigin(0.5, 0));

  const signs = (map.getObjectLayer('carteles')?.objects || []).map((o) => ({
    id: o.name,
    x0: Math.round(o.x / TILE), y0: Math.round(o.y / TILE),
    x1: Math.round((o.x + o.width) / TILE) - 1, y1: Math.round((o.y + o.height) / TILE) - 1,
  }));

  const sp = map.getObjectLayer('inicio')?.objects?.[0];
  const spawn = sp ? { x: Math.floor(sp.x / TILE), y: Math.floor(sp.y / TILE) } : { x: 0, y: 0 };

  const solidAt = (x, y) => {
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
    const t = layer.getTileAt(x, y);
    return !t || !!t.properties?.collides;
  };

  return { map, layer, labels, signs, spawn, solidAt };
}
