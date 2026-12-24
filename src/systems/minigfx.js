// Piezas comunes para los gráficos de los minijuegos (public/assets/minis/, medidas en data/graficos.json).
// - loadMini(scene, ...grupos): en preload(); cada escena baja solo lo suyo, la primera vez que se abre.
// - hiRes(scene): el lienzo pasa a la resolución de la pantalla (320×H por el zoom) y la cámara amplía, para que
//   los dibujos reducidos y los fondos _2x se vean nítidos. Se deshace solo al cerrar la escena.
// - pic / fitPic / fondo / Capa: imágenes sueltas, fondos a pantalla completa y capas de scroll.
import Phaser from 'phaser';
import { data } from '../data/index.js';
import { W, H, addText, COLORS } from './dialog.js';

export const mk = (p) => `mini:${p}`;

export function loadMini(scene, ...groups) {
  const files = groups.flatMap((g) => data.graficos.cargar[g]).filter((p) => !scene.textures.exists(mk(p)));
  if (!files.length) return;
  // mientras baja: fondo morado (no negro), el aviso y la barra
  scene.cameras.main.setBackgroundColor('#22173f');
  const t = addText(scene, W / 2, H / 2 - 14, data.texts.cargando, COLORS.acc).setOrigin(0.5, 0);
  const bar = scene.add.graphics();
  const pct = addText(scene, W / 2, H / 2 + 18, '0%', COLORS.ink).setOrigin(0.5, 0);
  const paint = (p) => pct.setText(`${Math.round(p * 100)}%`) && bar.clear().fillStyle(0x3d2c66).fillRect(80, H / 2 + 4, 160, 8).fillStyle(0xffcf3f).fillRect(80, H / 2 + 4, 160 * p, 8);
  paint(0);
  scene.load.on('progress', paint);
  scene.load.once('complete', () => { scene.load.off('progress', paint); t.destroy(); bar.destroy(); pct.destroy(); });
  files.forEach((p) => scene.load.image(mk(p), `${import.meta.env.BASE_URL}assets/minis/${p}.png`));
}

// en segundo plano, mientras se elige: así el juego entra ya cargado (llamar en create())
export function adelanta(scene, ...groups) {
  const files = groups.flatMap((g) => data.graficos.cargar[g]).filter((p) => !scene.textures.exists(mk(p)));
  files.forEach((p) => scene.load.image(mk(p), `${import.meta.env.BASE_URL}assets/minis/${p}.png`));
  if (files.length) scene.load.start();
}

const enGrande = new Set(); // escenas abiertas que han pedido el lienzo ampliado

export function hiRes(scene) {
  const r = scene.game.canvas.getBoundingClientRect();
  const Z = Phaser.Math.Clamp(Math.round((r.width * (window.devicePixelRatio || 1)) / W), 2, 4);
  // las escenas de detrás (el mapa, el menú) no se pintan mientras tanto: su cámara no lleva el zoom
  const hidden = scene.scene.manager.getScenes(true).filter((s) => s !== scene && s.sys.isVisible());
  hidden.forEach((s) => s.sys.setVisible(false));
  scene.Z = Z;
  enGrande.add(scene);
  scene.scale.setGameSize(W * Z, H * Z);
  fitCam(scene);
  scene.events.once('shutdown', () => {
    enGrande.delete(scene);
    if (!enGrande.size) scene.scale.setGameSize(W, H);
    hidden.forEach((s) => s.sys.setVisible(true));
  });
  return Z;
}

// para lo que se abre encima (los diálogos): la cámara con el mismo zoom que tenga el lienzo
export function fitCam(scene) {
  const Z = scene.scale.gameSize.width / W;
  if (Z !== 1) scene.cameras.main.setSize(W * Z, H * Z).setOrigin(0, 0).setZoom(Z);
}

// (__BASE: el dibujo entero, aunque a la textura se le hayan añadido recortes)
export const pic = (scene, x, y, p, s = 1) => scene.add.image(x, y, mk(p), '__BASE').setScale(s);

// el fondo de los menús: la calle de noche, oscurecida para que se lea lo de encima (loadMini(this, 'menu') en preload)
export function fondoMenu(scene, a = 0.55) {
  scene.cameras.main.setBackgroundColor('#2e0f3c');
  const bg = pic(scene, W / 2, H, 'menu_fondo_2x').setOrigin(0.5, 1);
  bg.setScale(Math.max(W / bg.width, H / bg.height));
  scene.add.rectangle(0, 0, W, H, 0x1a1230, a).setOrigin(0);
}

// el personaje elegido, en grande, en el hueco de arriba (de y0 a y1); pon(id) lo cambia. En pantallas bajas no cabe.
export function heroe(scene, y0, y1) {
  const alto = y1 - y0;
  if (alto < 90) return { pon() {} };
  const esc = Math.min(2, (alto - 18) / 96), y = y1 - 14;
  scene.add.ellipse(W / 2, y - 2, 86 * esc, 16, 0x0c0818, 0.5);
  const im = scene.add.image(W / 2, y, '__DEFAULT').setOrigin(0.5, 1).setScale(esc);
  return { im, pon(id) { im.setVisible(!!id); if (id) im.setTexture(`${id}_frente`); } };
}

// tamaño que cabe en w×h sin deformar
export function fitTo(img, w, h) { return img.setScale(Math.min(w / img.width, h / img.height)); }
export const fitPic = (scene, x, y, p, w, h) => fitTo(pic(scene, x, y, p), w, h);

// Un fondo que cubre el rectángulo area { x, y, w, h } sin deformarse. foco: punto del dibujo (en px de la
// versión de 320×213) que tiene que caer en `en`, sin dejar huecos. Devuelve { img, s, at(x, y) }.
export function fondo(scene, p, area, foco = [160, 106.5], en = null) {
  const img = scene.add.image(0, 0, mk(p)).setOrigin(0, 0);
  const k = img.width / 320, iw = 320, ih = img.height / k;
  const s = Math.max(area.w / iw, area.h / ih);
  const [tx, ty] = en || [area.x + area.w / 2, area.y + area.h / 2];
  const x = Phaser.Math.Clamp(tx - foco[0] * s, area.x + area.w - iw * s, area.x);
  const y = Phaser.Math.Clamp(ty - foco[1] * s, area.y + area.h - ih * s, area.y);
  img.setPosition(x, y).setScale(s / k);
  return { img, s, at: (px, py) => [x + px * s, y + py * s] };
}

// Capa que se repite en horizontal. Los PNG traen 2 px vacíos alrededor: se recortan.
export class Capa {
  constructor(scene, p, y, s, parent = null) {
    const tex = scene.textures.get(mk(p));
    const src = tex.getSourceImage();
    if (!tex.has('capa')) tex.add('capa', 0, 2, 2, src.width - 4, src.height - 4);
    this.Z = scene.Z || 1;
    this.w = Math.floor((src.width - 4) * s * this.Z) / this.Z;
    this.h = (src.height - 4) * s;
    this.imgs = Array.from({ length: Math.ceil(W / this.w) + 1 }, () => scene.add.image(0, y, mk(p), 'capa').setOrigin(0, 0).setScale(s));
    if (parent) parent.add(this.imgs);
    this.scroll(0);
  }

  // off: px que ha avanzado la cámara respecto a esta capa
  scroll(off) {
    const x0 = -(((off % this.w) + this.w) % this.w);
    this.imgs.forEach((im, i) => im.setX(Math.round((x0 + i * this.w) * this.Z) / this.Z));
    return this;
  }

  each(fn) { this.imgs.forEach(fn); return this; }
}
