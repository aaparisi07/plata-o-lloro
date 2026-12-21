import Phaser from 'phaser';
import { SPRITE_IDS, FRONT_IDS, data } from '../data/index.js';
import { loadPhotos } from '../systems/photos.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';

export const DIRS = ['down', 'left', 'right', 'up'];
// Hoja del mapa: 4 filas (abajo, izquierda, derecha, arriba) x 3 fotogramas [paso 1, quieto, paso 2].
export const standFrame = (dir) => DIRS.indexOf(dir) * 3 + 1;

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const bar = this.add.graphics();
    addText(this, W / 2, H / 2 - 16, 'CARGANDO...', COLORS.acc).setOrigin(0.5);
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(0x3d2c66).fillRect(60, H / 2, 200, 6).fillStyle(0xffcf3f).fillRect(60, H / 2, 200 * p, 6);
    });

    this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
    for (const id of SPRITE_IDS) {
      this.load.spritesheet(`${id}_mapa`, `sprites/${id}_mapa.png`, { frameWidth: 32, frameHeight: 32 });
    }
    // sprites de combate: de espaldas los jugables, de frente también los rivales con sprite propio
    for (const id of FRONT_IDS) this.load.image(`${id}_frente`, `sprites/${id}_frente.png`);
    for (const id of [...data.characters.order, 'marz']) this.load.image(`${id}_espalda`, `sprites/${id}_espalda.png`); // Marz: secreto del álbum
    // fotos reales de los combates, si las hay (systems/photos.js)
    loadPhotos(this);
    this.load.image('tiles_marxalenes', 'tiles/marxalenes.png');
    for (const z of data.npcs.zones.order) this.load.tilemapTiledJSON(`mapa_${z}`, `maps/${z}.json`);
  }

  create() {
    for (const id of SPRITE_IDS) {
      DIRS.forEach((dir, row) => {
        this.anims.create({
          key: `${id}_andar_${dir}`,
          frames: this.anims.generateFrameNumbers(`${id}_mapa`, { frames: [row * 3, row * 3 + 1, row * 3 + 2, row * 3 + 1] }),
          frameRate: 8,
          repeat: -1,
        });
      });
    }
    this.scene.start('Title');
  }
}
