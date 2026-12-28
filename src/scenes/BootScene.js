import Phaser from 'phaser';
import { SPRITE_IDS, FRONT_IDS, data } from '../data/index.js';
import SHEETS from 'virtual:personajes';
import { TILESETS, MAP_IMAGES } from '../systems/map.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';
import { standalone } from '../systems/avapp.js';

export const DIRS = ['down', 'left', 'right', 'up'];
// Hoja del mapa: 4 filas (abajo, izquierda, derecha, arriba) x 3 fotogramas [quieto, paso 1, paso 2].
// Las hojas nuevas (sprites/personajes/<id>.png) son de 16x32 (Borja, 24x48); las que aún no tienen
// hoja nueva usan su placeholder <id>_mapa.png de 32x32, con el mismo orden de columnas.
export const standFrame = (dir) => Math.max(0, DIRS.indexOf(dir)) * 3;
// al andar: quieto → paso 1 → quieto → paso 2
const WALK = [1, 0, 2, 0];
// el carrito de Joseja: 4 fotogramas de 16x16 (abajo, izquierda, derecha, arriba)
export const cartFrame = (dir) => Math.max(0, DIRS.indexOf(dir));
export const hasNewSheet = (id) => !!SHEETS[id] && id !== 'carrito';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const bar = this.add.graphics();
    addText(this, W / 2, H / 2 - 16, 'CARGANDO...', COLORS.acc).setOrigin(0.5);
    const pc = addText(this, W / 2, H / 2 + 12, '0 %', COLORS.soft).setOrigin(0.5, 0);
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(0x3d2c66).fillRect(60, H / 2, 200, 6).fillStyle(0xffcf3f).fillRect(60, H / 2, 200 * p, 6);
      pc.setText(`${Math.floor(p * 100)} %`);
    });

    this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
    for (const id of SPRITE_IDS) {
      const s = hasNewSheet(id) && SHEETS[id];
      if (s) this.load.spritesheet(`${id}_mapa`, `sprites/personajes/${id}.png`, { frameWidth: s.fw, frameHeight: s.fh });
      else this.load.spritesheet(`${id}_mapa`, `sprites/${id}_mapa.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('carrito', 'sprites/personajes/carrito.png', { frameWidth: 16, frameHeight: 16 });
    // sprites de combate: de espaldas los jugables, de frente también los rivales con sprite propio
    for (const id of FRONT_IDS) this.load.image(`${id}_frente`, `sprites/${id}_frente.png`);
    for (const id of [...data.characters.order, 'marz']) this.load.image(`${id}_espalda`, `sprites/${id}_espalda.png`); // Marz: secreto del álbum
    // (las fotos reales de los combates se bajan por detrás después: AvFondo y BattleScene)
    for (const n of TILESETS) this.load.image(`tiles_${n}`, `tiles/${n}_tiles.png`);
    for (const k of MAP_IMAGES) this.load.image(k, `${k}.png`);
    for (const z of data.npcs.zones.order) this.load.tilemapTiledJSON(`mapa_${z}`, `maps/${z}.json`);
  }

  create() {
    for (const id of SPRITE_IDS) {
      DIRS.forEach((dir, row) => {
        this.anims.create({
          key: `${id}_andar_${dir}`,
          frames: this.anims.generateFrameNumbers(`${id}_mapa`, { frames: WALK.map((c) => row * 3 + c) }),
          frameRate: 8,
          repeat: -1,
        });
      });
    }
    // lo de la Aventura (el título, el mapa y las caras), los sonidos y las fotos, por detrás (docs/aventura-carga.md)
    this.scene.launch('AvFondo');
    // /historia/?tramo=N (partidas preparadas para probar la Aventura por tramos): directo a la Aventura
    const tramo = Number(new URLSearchParams(location.search).get('tramo'));
    if (tramo >= 1 && tramo <= 5) { this.scene.start('AvTitle', { tramo }); return; }
    // la app instalada de la Aventura (docs/aventura-app-instalable.md) abre directamente su título; la Noche tiene su app
    if (standalone()) { this.scene.start('AvTitle'); return; }
    this.scene.start('Title');
  }
}
