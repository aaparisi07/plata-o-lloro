import Phaser from 'phaser';
import { SPRITE_IDS, FRONT_IDS, data } from '../data/index.js';
import { loadPhotos } from '../systems/photos.js';
import SHEETS from 'virtual:personajes';
import NOCHE from 'virtual:noche';
import { preloadAudio } from '../systems/audio.js';
import { TILESETS, MAP_IMAGES } from '../systems/map.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';

export const DIRS = ['down', 'left', 'right', 'up'];
// Hoja del mapa: 4 filas (abajo, izquierda, derecha, arriba) x 3 fotogramas [quieto, paso 1, paso 2].
// Las hojas nuevas (sprites/personajes/<id>.png) son de 16x32 (Borja, 24x48); las que aún no tienen
// hoja nueva usan su placeholder <id>_mapa.png de 32x32, con el mismo orden de columnas.
export const standFrame = (dir) => Math.max(0, DIRS.indexOf(dir)) * 3;
// al andar: quieto → paso 1 → quieto → paso 2
const WALK = [1, 0, 2, 0];
// el carrito de Joseja: 4 fotogramas de 16x16 (abajo, izquierda, derecha, arriba)
export const cartFrame = (dir) => Math.max(0, DIRS.indexOf(dir));
// hojas de 48x48 (sprites/personajes48/): el lobo, con su carro
const GRANDES = ['lobo'];
export const hasNewSheet = (id) => !!SHEETS[id] && id !== 'carrito';
// Gráficos de la Aventura (sprites/personajes32/noche.json): hoja de mapa de 32x32 (3 columnas x 4 filas, el
// mismo orden), de frente (entrenadores/) y de espaldas (espaldas/). El que no está sigue con la suya.
export const sheet32 = (id) => NOCHE[id]?.mapa || null;
export const frontArt = (id) => NOCHE[id]?.frente || null;
// la hoja nueva de Joseja ya lleva el carrito dibujado
export const cartInSheet = () => !!sheet32('joseja');
// los sprites nuevos de combate tienen 2 px vacíos debajo de los pies
export const newArtFoot = (id, kind) => (kind === 'frente' ? !!frontArt(id) : !!NOCHE[id]?.espalda) ? 2 : 0;
// los efectos de ataque (efectos/, 4 fotogramas de 64x64) y animaciones del mapa (anim/, 16x16)
export const EFECTOS = ['agua', 'bicho', 'fuego', 'golpe', 'huerta', 'lucha', 'ninot', 'petardo', 'siesta', 'sonido', 'tierra', 'volador'];
export const EFECTOS_SUELTOS = ['curar', 'subir_stat', 'bajar_stat'];
const ANIM16 = ['hierba_pisada', 'puerta', 'objeto_suelo'];
// quién es quién por el nombre que sale en los diálogos ("FÉLIX" → felix)
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export const portraitOf = (name) => {
  const id = norm(name);
  return NOCHE[id]?.frente ? `ret_${id}` : null;
};

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const bar = this.add.graphics();
    this.cameras.main.setBackgroundColor('#1a1230');
    const y = Math.round(H / 2), frases = data.texts.cargandoFrases;
    const t = addText(this, W / 2, y - 26, data.texts.cargando, COLORS.acc, 16).setOrigin(0.5);
    const sub = addText(this, W / 2, y + 28, frases[0], COLORS.ink).setOrigin(0.5);
    const paint = (p) => {
      t.setText(`${Math.round(p * 100)}%`);
      sub.setText(frases[Math.min(frases.length - 1, Math.floor(p * frases.length))]);
      bar.clear().fillStyle(0x000000).fillRect(38, y - 6, 244, 18).fillStyle(0x3d2c66).fillRect(40, y - 4, 240, 14)
        .fillStyle(0xffcf3f).fillRect(40, y - 4, Math.round(240 * p), 14);
    };
    paint(0);
    this.load.on('progress', paint);

    this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
    for (const id of SPRITE_IDS) {
      const s = hasNewSheet(id) && SHEETS[id];
      if (sheet32(id)) this.load.spritesheet(`${id}_mapa`, `sprites/personajes32/${sheet32(id)}.png`, { frameWidth: 32, frameHeight: 32 });
      else if (s) this.load.spritesheet(`${id}_mapa`, `sprites/personajes/${id}.png`, { frameWidth: s.fw, frameHeight: s.fh });
      else this.load.spritesheet(`${id}_mapa`, `sprites/${id}_mapa.png`, { frameWidth: 32, frameHeight: 32 });
    }
    for (const id of GRANDES) this.load.spritesheet(`${id}_mapa`, `sprites/personajes48/${id}.png`, { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('carrito', 'sprites/personajes/carrito.png', { frameWidth: 16, frameHeight: 16 });
    // sprites de combate: de espaldas los jugables, de frente también los rivales con sprite propio
    for (const id of FRONT_IDS) this.load.image(`${id}_frente`, frontArt(id) ? `entrenadores/${frontArt(id)}.png` : `sprites/${id}_frente.png`);
    for (const id of [...data.characters.order, 'marz']) { // Marz: secreto del álbum
      this.load.image(`${id}_espalda`, NOCHE[id]?.espalda ? `espaldas/${id}.png` : `sprites/${id}_espalda.png`);
    }
    // retratos de los diálogos: el sprite de frente de cada uno
    for (const [id, v] of Object.entries(NOCHE)) if (v.frente) this.load.image(`ret_${id}`, `entrenadores/${v.frente}.png`);
    this.load.image('gato', 'minis/rajarse/animales/gato.png'); // el gato del barrio
    this.load.image('emote_exclamacion', 'ui/emotes/emote_exclamacion.png');
    for (const k of ANIM16) this.load.spritesheet(`anim_${k}`, `anim/${k}.png`, { frameWidth: 16, frameHeight: 16 });
    for (const k of EFECTOS) this.load.spritesheet(`fx_${k}`, `efectos/${k}.png`, { frameWidth: 64, frameHeight: 64 });
    for (const k of EFECTOS_SUELTOS) this.load.image(`fx_${k}`, `efectos/${k}.png`);
    preloadAudio(this);
    // fotos reales de los combates, si las hay (systems/photos.js)
    loadPhotos(this);
    for (const n of TILESETS) this.load.image(`tiles_${n}`, `tiles/${n}_tiles.png`);
    for (const k of MAP_IMAGES) this.load.image(k, `${k}.png`);
    for (const z of data.npcs.zones.order) this.load.tilemapTiledJSON(`mapa_${z}`, `maps/${z}.json`);
  }

  create() {
    for (const id of [...SPRITE_IDS, ...GRANDES]) {
      DIRS.forEach((dir, row) => {
        this.anims.create({
          key: `${id}_andar_${dir}`,
          frames: this.anims.generateFrameNumbers(`${id}_mapa`, { frames: WALK.map((c) => row * 3 + c) }),
          frameRate: 8,
          repeat: -1,
        });
      });
    }
    for (const k of ANIM16) {
      this.anims.create({ key: `anim_${k}`, frames: this.anims.generateFrameNumbers(`anim_${k}`, {}), frameRate: k === 'objeto_suelo' ? 6 : 12, repeat: k === 'objeto_suelo' ? -1 : 0 });
    }
    for (const k of EFECTOS) this.anims.create({ key: `fx_${k}`, frames: this.anims.generateFrameNumbers(`fx_${k}`, {}), frameRate: 10 });
    this.scene.start('Title');
  }
}
