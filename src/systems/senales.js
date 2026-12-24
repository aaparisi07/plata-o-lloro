// Señales del mapa: las de cambio de zona (como las de tráfico, con flecha y el nombre de la zona de al lado),
// las flechas del suelo en las casillas por las que se sale y los cartelitos de «prohibido pisar el césped».
// Los postes están en la capa 'senales' de cada mapa (scripts/mapas.mjs); los nombres, en npcs.json > zones.senales.
import { data } from '../data/index.js';
import { addText } from './dialog.js';
import { tinyText } from './tinyfont.js';
import { walkableIn, zoneWidth, streetRow, TILE } from './map.js';

const AZUL = 0x1f52b0, NEGRO = 0x14101e, BLANCO = 0xffffff;

// la zona de al lado: -1 (oeste) o 1 (este)
export const vecina = (zone, dx) => { const Z = data.npcs.zones.order; return Z[Z.indexOf(zone) + dx] || null; };

// flecha blanca centrada en (x, y), hacia dx, dy
function flecha(g, x, y, dx, dy) {
  g.fillStyle(BLANCO);
  if (dx) g.fillRect(x - 6 + (dx > 0 ? 0 : 4), y - 1, 8, 3).fillTriangle(x + dx * 7, y + 0.5, x + dx, y - 5, x + dx, y + 6);
  else g.fillRect(x - 1, y - 2, 3, 8).fillTriangle(x + 0.5, y - 7, x - 5, y - 1, x + 6, y - 1);
}

// una señal: poste en la casilla (x, y) y el panel encima, sin salirse del mapa
function senal(scene, x, y, dir, nombre, anchoMapa) {
  const [dx, dy] = { izq: [-1, 0], der: [1, 0], arriba: [0, -1] }[dir];
  const t = addText(scene, 0, 0, nombre, '#ffffff').setLineSpacing(1).setShadow(0, 0, '#000', 0);
  const w = Math.ceil(t.width) + 27, h = Math.max(20, Math.ceil(t.height) + 9);
  const px = x * TILE + TILE / 2, base = (y + 1) * TILE - 2;
  const X = Math.max(2, Math.min(anchoMapa - w - 2, Math.round(px - (dx < 0 ? 10 : dx > 0 ? w - 10 : 12)))), Y = base - 28 - h;
  const poste = scene.add.graphics().setDepth(base);
  poste.fillStyle(0x0c0818, 0.38).fillEllipse(px, base, 14, 5);
  poste.fillStyle(NEGRO).fillRect(px - 2, Y + h - 2, 5, base - Y - h + 2);
  poste.fillStyle(0xb8bcc8).fillRect(px - 1, Y + h - 2, 3, base - Y - h + 1);
  const g = scene.add.graphics();
  g.fillStyle(NEGRO).fillRoundedRect(X - 1, Y - 1, w + 2, h + 2, 4);
  g.fillStyle(BLANCO).fillRoundedRect(X, Y, w, h, 3);
  g.fillStyle(AZUL).fillRoundedRect(X + 2, Y + 2, w - 4, h - 4, 2);
  flecha(g, dx > 0 ? X + w - 12 : X + 11, Y + Math.round(h / 2), dx, dy);
  t.setPosition(dx > 0 ? X + 6 : X + 21, Y + Math.round((h - t.height) / 2) + 1);
  return { dir, x, y, nombre, rect: { x: X, y: Y, w, h }, panel: scene.add.container(0, 0, [g, t]).setDepth(8400) };
}

// cartelito de madera clavado en el césped
function noPisar(scene, x, y) {
  const px = x * TILE + TILE / 2, base = (y + 1) * TILE - 2, g = scene.add.graphics();
  const ims = data.npcs.cesped.cartel.map((l) => tinyText(scene, l, 0x7a1414, 0xf6ecd2));
  const w = Math.max(...ims.map((k) => scene.textures.get(k).getSourceImage().width)) + 6, h = ims.length * 8 + 5, Y = base - 7 - h;
  g.fillStyle(0x2a1a0c).fillRect(px - 2, Y + h, 4, 8).fillRect(Math.round(px - w / 2) - 1, Y - 1, w + 2, h + 2);
  g.fillStyle(0xf6ecd2).fillRect(Math.round(px - w / 2), Y, w, h);
  g.fillStyle(0xd23c3c).fillRect(Math.round(px - w / 2), Y, w, 2);
  return scene.add.container(0, 0, [g, ...ims.map((k, i) => scene.add.image(px, Y + 3 + i * 8, k).setOrigin(0.5, 0))]).setDepth(base);
}

export function ponSenales(scene, zone, world) {
  const Z = data.npcs.zones, ancho = world.map.widthInPixels, salidas = [];
  (world.map.getObjectLayer('senales')?.objects || []).forEach((o) => {
    const x = Math.floor(o.x / TILE), y = Math.floor(o.y / TILE);
    if (o.name === 'cesped') { noPisar(scene, x, y); return; }
    const a = o.name === 'arriba' ? zone : vecina(zone, o.name === 'izq' ? -1 : 1);
    if (a) salidas.push(senal(scene, x, y, o.name, Z.senales[a], ancho));
  });
  // flechas en el suelo, en cada casilla del borde por la que se pasa de verdad
  const suelo = scene.add.graphics().setDepth(-2.8), casillas = [];
  [-1, 1].forEach((dx) => {
    const a = vecina(zone, dx);
    if (!a) return;
    const x = dx < 0 ? 0 : world.map.width - 1, xa = dx < 0 ? zoneWidth(scene, a) - 1 : 0;
    for (let y = 0; y < world.map.height; y++) {
      if (world.solidAt(x, y) || !walkableIn(scene, a, xa, y - world.calle + streetRow(scene, a))) continue;
      casillas.push([x, y]);
      const cx = x * TILE + 8, cy = y * TILE + 8;
      [[0x14101e, 1], [0xffcf3f, 0]].forEach(([c, s]) => [-3, 3].forEach((k) => {
        const px = cx + k + dx * 2;
        g3(suelo, c, px, cy + s, dx);
      }));
    }
  });
  scene.tweens.add({ targets: suelo, alpha: 0.45, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return {
    salidas, casillas,
    // si alguien de los tuyos pasa por detrás de un panel, se ve a través
    tapa: (sprites) => salidas.forEach(({ rect: r, panel }) => {
      const detras = sprites.some((s) => s.visible && s.x > r.x - 8 && s.x < r.x + r.w + 8 && s.y > r.y + 2 && s.y - 26 < r.y + r.h);
      panel.setAlpha(detras ? 0.4 : 1);
    }),
  };
}

// una punta de flecha (») de 4x8 en el suelo
function g3(g, c, x, y, dx) {
  g.fillStyle(c);
  for (let i = -4; i <= 4; i++) g.fillRect(Math.round(x + dx * (2 - Math.abs(i))) - 1, y + i, 3, 1);
}
