// Fotos reales de los 10 jugables para los combates (CLAUDE.md: solo en public/assets/fotos/ y solo en combate).
// Valen <id>.png, <id>.jpg o <id>.jpeg; la lista de las que hay la da vite.config.js ('virtual:fotos').
// - PNG con transparencia: recortada sobre el escenario, como un Pokémon, del tamaño del sprite.
// - JPG/JPEG o PNG sin transparencia: dentro de un marco vertical 5:8 con el borde del juego (se recorta
//   lo que sobra, sin deformar).
// La foto no se pixela: se reescala una vez con buena calidad al tamaño real en pantalla (zoom de la escena)
// y se pinta con filtro LINEAR. Si alguien no tiene foto, se usa su sprite.
import Phaser from 'phaser';
import FOTOS from 'virtual:fotos';
import { data } from '../data/index.js';

const BOX = { w: 60, h: 96 }; // hueco del sprite de combate (96 de alto) con la proporción de las fotos (5:8)
const BORDER = 3;

const photoFile = (id) => (data.characters.order.includes(id) ? FOTOS[id] : null);

export function loadPhotos(scene) {
  data.characters.order.forEach((id) => {
    const f = photoFile(id);
    if (f) scene.load.image(`foto_${id}`, `fotos/${f}`);
  });
}

// interruptor del móvil (pestaña SONIDO): 'fotos' (por defecto) o 'dibujos' (siempre los sprites nuevos)
const KEY = 'pol-combates';
let modo = (() => { try { return localStorage.getItem(KEY) === 'dibujos' ? 'dibujos' : 'fotos'; } catch { return 'fotos'; } })();
export const modoCombates = () => modo;
export function setModoCombates(m) {
  modo = m === 'dibujos' ? 'dibujos' : 'fotos';
  try { localStorage.setItem(KEY, modo); } catch { /* sin almacenamiento */ }
}

export const hasPhoto = (scene, id) => modo === 'fotos' && !!photoFile(id) && scene.textures.exists(`foto_${id}`);

// ¿el PNG tiene transparencia de verdad? (se mira en pequeño)
const cutoutCache = {};
function isCutout(scene, id) {
  if (cutoutCache[id] !== undefined) return cutoutCache[id];
  let res = false;
  if (/\.png$/i.test(photoFile(id))) {
    const img = scene.textures.get(`foto_${id}`).getSourceImage();
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 48, 48);
    const px = ctx.getImageData(0, 0, 48, 48).data;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { res = true; break; }
  }
  cutoutCache[id] = res;
  return res;
}

// reescalado de calidad: a mitades y luego al tamaño final
function drawScaled(ctx, img, sx, sy, sw, sh, dw, dh) {
  let src = img, x = sx, y = sy, w = sw, h = sh;
  while (w / 2 >= dw && h / 2 >= dh) {
    const c = document.createElement('canvas');
    c.width = Math.round(w / 2); c.height = Math.round(h / 2);
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.drawImage(src, x, y, w, h, 0, 0, c.width, c.height);
    src = c; x = 0; y = 0; w = c.width; h = c.height;
  }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, x, y, w, h, 0, 0, dw, dh);
}

// textura del tamaño justo en píxeles de pantalla (w×h del juego por el zoom)
function hdTexture(scene, id, w, h, zoom, cover) {
  const key = `fotohd_${id}_${w}x${h}@${zoom}`;
  if (scene.textures.exists(key)) return key;
  const img = scene.textures.get(`foto_${id}`).getSourceImage();
  const tw = Math.round(w * zoom), th = Math.round(h * zoom);
  const tex = scene.textures.createCanvas(key, tw, th);
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (cover) {
    // se recorta lo que sobra para llenar el marco: de los lados al centro, de arriba y abajo un poco más
    // de abajo (las caras suelen estar arriba)
    if (sw / sh > tw / th) { const nw = sh * (tw / th); sx = (sw - nw) / 2; sw = nw; } else { const nh = sw / (tw / th); sy = (sh - nh) * 0.3; sh = nh; }
  }
  drawScaled(tex.context, img, sx, sy, sw, sh, tw, th);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

// El luchador con foto: un contenedor con el punto (0, 0) abajo en el centro, como los sprites (origin 0.5, 1).
export function photoFighter(scene, id, zoom) {
  const c = scene.add.container(0, 0);
  if (isCutout(scene, id)) {
    const img = scene.textures.get(`foto_${id}`).getSourceImage();
    const s = Math.min(96 / img.width, 96 / img.height);
    const w = Math.round(img.width * s), h = Math.round(img.height * s);
    c.add(scene.add.image(0, 0, hdTexture(scene, id, w, h, zoom, false)).setOrigin(0.5, 1).setDisplaySize(w, h));
    return c;
  }
  const { w, h } = BOX;
  const ow = w + BORDER * 2, oh = h + BORDER * 2;
  const g = scene.add.graphics();
  // borde como las cajas del juego: oscuro, crema y la foto dentro
  g.fillStyle(0x14101e).fillRect(-ow / 2, -oh, ow, oh);
  g.fillStyle(0xf4ead5).fillRect(-ow / 2 + 1, -oh + 1, ow - 2, oh - 2);
  g.fillStyle(0x14101e).fillRect(-w / 2 - 0.5, -oh + BORDER - 0.5, w + 1, h + 1);
  c.add(g);
  c.add(scene.add.image(0, -BORDER, hdTexture(scene, id, w, h, zoom, true)).setOrigin(0.5, 1).setDisplaySize(w, h));
  return c;
}
