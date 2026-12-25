// Carga desde los atlas (scripts/atlas.mjs, docs/aventura-carga.md).
// El juego sigue pidiendo cada PNG por su ruta (this.load.image('kit_caja', 'ui/kit/caja.png')): si esa ruta está
// en un atlas, en vez de bajar el fichero suelto se baja la hoja entera una vez (unas pocas en total) y de ella se
// recorta el trozo a un lienzo propio, que entra en el gestor de texturas como si fuera la imagen de siempre.
// Además, las hojas se pueden ir bajando por detrás (precargarGrupos) antes de que nadie las pida.
import Phaser from 'phaser';
import M from 'virtual:atlas';

const BASE = import.meta.env.BASE_URL;
const RAIZ = `${BASE}assets/`;
const blobs = new Map(); // hoja → Promise<Blob>
const abiertas = new Map(); // hoja → { img: Promise<HTMLImageElement>, n: recortes pendientes }
let desactivado = false;

export const enAtlas = (rel) => !desactivado && !!M.trozos[rel];
export const grupoDeHoja = (n) => M.hojas[n]?.g;
export { grupoDe as grupoDeRuta } from './atlasGrupos.js';

// la hoja n, comprimida (se baja una vez; si falla, se vuelve a intentar la próxima vez que se pida)
export function bajarHoja(n) {
  if (!blobs.has(n)) {
    const p = fetch(`${BASE}atlas/${M.hojas[n].f}`).then((r) => { if (!r.ok) throw new Error(`atlas ${r.status}`); return r.blob(); });
    p.catch(() => blobs.delete(n));
    blobs.set(n, p);
  }
  return blobs.get(n);
}

// la hoja decodificada, mientras haya recortes pendientes; al acabar se suelta (solo se queda el comprimido)
function abrir(n) {
  let a = abiertas.get(n);
  if (!a) {
    a = { n: 0, img: bajarHoja(n).then((b) => new Promise((ok, mal) => {
      const im = new Image();
      const url = URL.createObjectURL(b);
      im.onload = () => { URL.revokeObjectURL(url); ok(im); };
      im.onerror = () => { URL.revokeObjectURL(url); mal(new Error('atlas: no se decodifica')); };
      im.src = url;
    })) };
    abiertas.set(n, a);
  }
  a.n++;
  return a;
}
function cerrar(n) {
  const a = abiertas.get(n);
  if (a && --a.n <= 0) setTimeout(() => { if (abiertas.get(n) === a && a.n <= 0) abiertas.delete(n); }, 500);
}

// el trozo de la ruta, en su propio lienzo (con el tamaño del PNG original)
export async function recorte(rel) {
  const [n, x, y, w, h] = M.trozos[rel];
  const a = abrir(n);
  try {
    const im = await a.img;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, w, h);
    c.__rel = rel; // (para la prueba de que el trozo es igual que el PNG original)
    return c;
  } finally { cerrar(n); }
}

// el PNG suelto de la ruta (por si su hoja no llega)
function suelto(rel) {
  return new Promise((ok, mal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => mal(new Error(`no llega ${rel}`));
    im.src = RAIZ + rel;
  });
}

// un "fichero" del cargador de Phaser que sale de un atlas: cuenta en la barra de progreso como los demás
class TrozoFile extends Phaser.Loader.File {
  constructor(loader, tipo, key, rel, config) {
    super(loader, { type: tipo, key, url: `atlas:${rel}`, cache: loader.textureManager, config });
    this.rel = rel;
  }
  load() {
    this.state = Phaser.Loader.FILE_LOADING;
    // si la hoja no llega (sin red un momento, o una página vieja de la caché que pide las hojas de la versión
    // anterior, que ya no están publicadas), el PNG suelto, que sigue en assets/: nunca un cuadro de "falta textura"
    recorte(this.rel).catch(() => suelto(this.rel))
      .then((c) => { this.data = c; this.state = Phaser.Loader.FILE_LOADED; this.loader.nextFile(this, true); })
      .catch(() => { this.state = Phaser.Loader.FILE_ERRORED; this.loader.nextFile(this, false); });
  }
  onProcess() { this.state = Phaser.Loader.FILE_PROCESSING; this.onProcessComplete(); }
  addToCache() {
    if (this.cache.exists(this.key)) return;
    if (this.type === 'spritesheet') this.cache.addSpriteSheet(this.key, this.data, this.config);
    else this.cache.addImage(this.key, this.data);
  }
}

// la ruta dentro de assets/ de lo que pide el cargador (o null si es de otro sitio)
function relDe(loader, url) {
  if (typeof url !== 'string') return null;
  const full = (loader.path || '') + url;
  return full.startsWith(RAIZ) ? full.slice(RAIZ.length) : null;
}

// Una vez, al arrancar: load.image y load.spritesheet miran antes el atlas. ?sinAtlas en la dirección lo apaga
// (para comparar con los ficheros sueltos). Con loader.__filtro puesto (preloadAventura), lo que el filtro no
// deja pasar no se carga ahora: el filtro se lo apunta para más tarde.
export function instalarAtlas() {
  try { desactivado = new URLSearchParams(location.search).has('sinAtlas'); } catch { /* nada */ }
  // (Phaser copia estos métodos en cada cargador al crearlo: se cambian en su registro, antes de crear el juego)
  const FTM = Phaser.Loader.FileTypesManager;
  const orig = {};
  FTM.install(orig);
  const image = orig.image, sheet = orig.spritesheet;
  const P = {};
  P.image = function (key, url, xhr) {
    const rel = typeof key === 'string' ? relDe(this, url) : null;
    if (rel && this.__filtro && !this.__filtro(rel, 'image', key, url)) return this;
    if (!rel || !enAtlas(rel)) return image.call(this, key, url, xhr);
    this.addFile(new TrozoFile(this, 'image', key, rel));
    return this;
  };
  P.spritesheet = function (key, url, config, xhr) {
    const rel = typeof key === 'string' ? relDe(this, url) : null;
    if (rel && this.__filtro && !this.__filtro(rel, 'spritesheet', key, url, config)) return this;
    if (!rel || !enAtlas(rel)) return sheet.call(this, key, url, config, xhr);
    this.addFile(new TrozoFile(this, 'spritesheet', key, rel, config));
    return this;
  };
  FTM.register('image', P.image);
  FTM.register('spritesheet', P.spritesheet);
}

// baja por detrás (sin decodificar) las hojas de estos grupos, en este orden, de una en una
let cola = Promise.resolve();
// (de una en una, en ese orden; la promesa se cumple cuando han llegado las de estos grupos, aunque fallen)
export function precargarGrupos(grupos) {
  const mias = [];
  for (const g of grupos) {
    M.hojas.forEach((h, n) => {
      if (h.g !== g) return;
      cola = cola.then(() => bajarHoja(n)).catch(() => {});
      mias.push(cola);
    });
  }
  return Promise.all(mias);
}
export const hojasListas = (g) => M.hojas.every((h, n) => h.g !== g || blobs.has(n));
