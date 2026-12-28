// Piezas compartidas de las escenas de la Aventura de bichos: carga de imágenes, textos con variables,
// cuadros de diálogo, la caja de texto HTML (para el nombre y los motes), los paneles de exportar/importar
// partida y dibujitos.
import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { fmt } from '../../systems/battle.js';
import { W, FONT, addText, COLORS } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';
import { DIRS } from '../BootScene.js';
import { debilidades } from '../../systems/bichos.js';
import { av, exportar, leerCodigo, aplicar, resumen, CodigoMalo } from '../../systems/aventura.js';
import { input } from '../../systems/input.js';
import { preloadKit, makeKitAnims, tipoKey } from './kit.js';
import { iconosApps } from './AvApps.js';
import { sfx } from '../../systems/sfx.js';
import { preloadAvAudio, avJingle, setVolume } from '../../systems/avaudio.js';
import { loadPhotos } from '../../systems/photos.js';
import { grupoDeRuta, precargarGrupos } from '../../systems/atlas.js';

// NPC de un mapa, también los que solo salen en Fallas (Marxalenes, fase 7)
const npcsDe = (m) => [...(m.npcs || []), ...(m.fallas?.npcs || [])];
export const U = AV.ui;

// personajes del mapa que salen en la Aventura (sprites/personajes/<id>.png, 3×4 fotogramas de 16×32)
// Además, todos los que salen en mapas_aventura.json (npcs) y entrenadores_aventura.json (sprite).
export const SHEETS = [...new Set(['prota_chico', 'prota_chica', 'prota_chico_sudadera', 'prota_chica_sudadera', 'fredy', 'marz', 'cis', 'estanquero', 'ruta_madre', 'ruta_iaia', 'ruta_xiquet', 'ruta_faller', 'ruta_fallera', 'vigilant',
  ...Object.values(AV.mapas.mapas).flatMap((m) => npcsDe(m).filter((n) => !n.hoja).map((n) => n.sprite).filter(Boolean)),
  ...Object.values(AV.entrenadores.entrenadores).map((e) => e.sprite).filter(Boolean)])];
// el prota en la Valenbisi (sprites/personajes/prota_*_bici.png, ya a 32×32)
export const BICIS = ['prota_chico_bici', 'prota_chica_bici'];
// acto 3: el prota en la barca (2 fotogramas × 4 direcciones, 32×32) y pescando (1 por dirección, 32×32);
// y las hojas de 32×32 de 2 columnas (la Senyora de l'Albufera), con 'hoja': 32 en el NPC
export const BARCAS = ['prota_chico_barca', 'prota_chica_barca'];
export const PESCA = ['prota_chico_pesca', 'prota_chica_pesca'];
export const HOJAS2 = [...new Set(Object.values(AV.mapas.mapas).flatMap((m) => npcsDe(m).filter((n) => n.hoja).map((n) => n.sprite)))];
export const ENTRENADORES_IMG = ['prota_chico', 'prota_chica', 'prota_chico_espalda', 'prota_chica_espalda', 'fredy', 'fredy_reto', 'lider_marz', 'lider_marz_reto', 'enfermero_cis',
  'clase_chaval', 'clase_abuela', 'fallero_despistado', 'fallera_carton', 'madre'];
const TILESETS = { ruta: 'tiles/ruta_tiles', calle: 'tiles/calle_tiles', interior: 'tiles/interior_tiles', ext: 'tiles/exterior_tiles', sext: 'tiles/suelos_exterior', sint: 'tiles/suelos_interior' };
const IMGS = ['edificios/historia/centro_curacion', 'edificios/historia/gimnasio_marz', 'edificios/casal_falla', 'edificios/estanco',
  'edificios/chalet_casa', 'objetos/arbol', 'objetos/banco', 'objetos/farola', 'objetos/papelera', 'objetos/seto', 'objetos/contenedor_verde',
  'objetos/bolas/taronja', 'interiores/marz_antorcha', 'interiores/marz_antorcha_on'];

// Lo que necesita cada pantalla (grupos de src/systems/atlasGrupos.js). El mapa: lo del título, las piezas y los
// personajes, y las caras de los diálogos; los combates y las pantallas con bichos grandes, además lo del combate.
export const PARA_MAPA = ['inicio', 'mundo', 'noche', 'caras'];
export const PARA_TODO = ['inicio', 'mundo', 'noche', 'caras', 'combate'];
const diferidos = new Map(); // key → { tipo, url, config, g, path }: lo apuntado para cuando haga falta

// Todo lo de la Aventura (al abrir la pantalla de título): se carga ya solo lo de los grupos que se piden
// (lo del título) y lo demás se apunta, para cargarlo cuando entre la pantalla que lo use (cargarGrupos) o por
// detrás (cargaPorDetras). Las hojas de los atlas se van bajando por detrás desde el título.
export function preloadAventura(scene, grupos = ['inicio']) {
  const L = scene.load;
  L.__filtro = (rel, tipo, key, url, config) => {
    const g = grupoDeRuta(rel);
    if (grupos.includes(g)) return true;
    if (!scene.textures.exists(key)) diferidos.set(key, { tipo, url, config, g, path: L.path });
    return false;
  };
  try { preloadTodo(scene); } finally { L.__filtro = null; }
}

// lo que está bajando AvFondo por detrás: key → { g, p } (p: promesa que se cumple al acabar, bien o mal)
const enCurso = new Map();

// fichero de mentira para el cargador de una pantalla: espera a que AvFondo acabe de bajar esa textura (así la
// pantalla espera con su barra de carga en vez de bajarla otra vez)
class EsperaFile extends Phaser.Loader.File {
  constructor(loader, key, p) { super(loader, { type: 'espera', key: `espera_${key}`, url: `espera:${key}` }); this.tex = key; this.p = p; }
  load() {
    this.state = Phaser.Loader.FILE_LOADING;
    this.p.then(() => { const ok = this.loader.textureManager.exists(this.tex); this.state = ok ? Phaser.Loader.FILE_LOADED : Phaser.Loader.FILE_ERRORED; this.loader.nextFile(this, ok); });
  }
  onProcess() { this.state = Phaser.Loader.FILE_PROCESSING; this.onProcessComplete(); }
  addToCache() {}
}

// AvFondo baja por detrás lo apuntado de estos grupos (las ilustraciones sueltas); se cumple al acabar
function bajarDetras(scene, grupos) {
  const F = scene.scene.get('AvFondo');
  const L = F.load;
  const nuevas = [];
  for (const [key, d] of diferidos) {
    if (!grupos.includes(d.g)) continue;
    diferidos.delete(key);
    if (F.textures.exists(key)) continue;
    L.setPath(d.path);
    if (d.tipo === 'spritesheet') L.spritesheet(key, d.url, d.config); else L.image(key, d.url);
    const p = new Promise((res) => { L.once(`filecomplete-${d.tipo}-${key}`, res); L.once('complete', res); });
    enCurso.set(key, { g: d.g, p });
    nuevas.push(p);
  }
  if (nuevas.length && !L.isLoading()) L.start();
  return Promise.all(nuevas);
}

// mete en la cola del cargador de la escena lo apuntado de estos grupos que aún no está; true si hay algo
function encolar(scene, grupos) {
  const L = scene.load;
  let n = 0;
  for (const [key, e] of enCurso) {
    if (!grupos.includes(e.g)) continue;
    if (scene.textures.exists(key)) { enCurso.delete(key); continue; }
    L.addFile(new EsperaFile(L, key, e.p));
    n++;
  }
  for (const [key, d] of diferidos) {
    if (!grupos.includes(d.g)) continue;
    diferidos.delete(key);
    if (scene.textures.exists(key)) continue;
    L.setPath(d.path);
    if (d.tipo === 'spritesheet') L.spritesheet(key, d.url, d.config); else L.image(key, d.url);
    n++;
  }
  return n > 0;
}

// en el preload de cada pantalla: lo que le falte de sus grupos, con la barra de carga (y su porcentaje) si tarda
export function cargarGrupos(scene, grupos = PARA_TODO) {
  if (!encolar(scene, grupos)) return;
  const L = scene.load;
  let objs = null;
  const pinta = (p) => {
    if (!objs) {
      const c = scene.cameras.main;
      const g = scene.add.graphics().setScrollFactor(0).setDepth(99999);
      const t = addText(scene, c.width / 2, c.height / 2 - 16, U.titulo.cargando, COLORS.acc).setOrigin(0.5).setScrollFactor(0).setDepth(99999);
      const pc = addText(scene, c.width / 2, c.height / 2 + 12, '', COLORS.soft).setOrigin(0.5, 0).setScrollFactor(0).setDepth(99999);
      objs = { g, t, pc, w: c.width, h: c.height };
    }
    const { g, pc, w, h } = objs;
    g.clear().fillStyle(0x1a1230, 0.94).fillRect(0, 0, w, h).fillStyle(0x3d2c66).fillRect(40, h / 2, w - 80, 8).fillStyle(0xffcf3f).fillRect(40, h / 2, (w - 80) * p, 8);
    pc.setText(`${Math.floor(p * 100)} %`);
  };
  const t0 = Date.now();
  const onP = (p) => { if (objs || Date.now() - t0 > 150) pinta(p); };
  L.on('progress', onP);
  L.once('complete', () => {
    L.off('progress', onP);
    if (objs) { objs.g.destroy(); objs.t.destroy(); objs.pc.destroy(); }
    makeAnims(scene); // las animaciones de los personajes que acaban de llegar
  });
  // fuera del preload (p. ej. tras el create), arranca el cargador; en el preload lo arranca Phaser al acabar
  if (scene.sys.settings.status !== Phaser.Scenes.LOADING && !L.isLoading()) L.start();
}

// por detrás, desde el título: los sonidos cortos y las hojas de los atlas, primero lo del mapa
export function cargaPorDetras(scene, primero = []) {
  const f = scene.scene.get('AvFondo');
  if (!f.sys.isActive() && !f.sys.isSleeping()) scene.scene.launch('AvFondo');
  // por orden: lo del mapa; las ilustraciones sueltas (intro, tienda, evolución); y lo del combate y los brillantes
  // (con red lenta, bajar varias cosas a la vez solo retrasa la primera)
  precargarGrupos([...primero, 'inicio', 'mundo', 'noche', 'caras'])
    .then(() => bajarDetras(scene, ['intro', 'tienda', 'evolucion']))
    .then(() => precargarGrupos(['combate', 'brillante']));
}

function preloadTodo(scene) {
  const L = scene.load;
  L.setPath(`${import.meta.env.BASE_URL}assets/`);
  const once = (key, fn) => { if (!scene.textures.exists(key)) fn(); };
  // personajes del mapa: primero la hoja nueva de 32×32 (sprites/personajes32/); si no existe, la de 16×32 de siempre.
  // Las dos tienen el mismo orden de fotogramas (3 columnas × 4 direcciones) y los pies abajo del todo.
  if (!scene.__fallback32) {
    scene.__fallback32 = true;
    L.on('loaderror', (f) => {
      const m = /^av_(.+)$/.exec(f.key);
      if (m && f.url.includes('personajes32/')) L.spritesheet(f.key, `sprites/personajes/${m[1]}.png`, { frameWidth: 16, frameHeight: 32 });
    });
  }
  // las cabezas del chat del grupo salen de sus hojas de mapa
  for (const p of Object.values(AV.grupo.personas)) if (p.sprite && !SHEETS.includes(p.sprite)) once(`av_${p.sprite}`, () => L.spritesheet(`av_${p.sprite}`, `sprites/personajes32/${p.sprite}.png`, { frameWidth: 32, frameHeight: 32 }));
  // (mapas_aventura.json > sprites32: las hojas de 32 que hay; las demás, directamente la de 16×32, sin pedir la otra)
  const hay32 = new Set(AV.mapas.sprites32 || []);
  for (const id of SHEETS) {
    if (hay32.size && !hay32.has(id)) once(`av_${id}`, () => L.spritesheet(`av_${id}`, `sprites/personajes/${id}.png`, { frameWidth: 16, frameHeight: 32 }));
    else once(`av_${id}`, () => L.spritesheet(`av_${id}`, `sprites/personajes32/${id}.png`, { frameWidth: 32, frameHeight: 32 }));
  }
  for (const id of BICIS) once(`av_${id}`, () => L.spritesheet(`av_${id}`, `sprites/personajes/${id}.png`, { frameWidth: 32, frameHeight: 32 }));
  for (const id of [...BARCAS, ...HOJAS2]) once(`av2_${id}`, () => L.spritesheet(`av2_${id}`, `sprites/personajes/${id}.png`, { frameWidth: 32, frameHeight: 32 }));
  for (const id of PESCA) once(`av_${id}`, () => L.spritesheet(`av_${id}`, `sprites/personajes/${id}.png`, { frameWidth: 32, frameHeight: 32 }));
  for (const c of Object.values(AV.reglas.clave)) if (c.icono && !c.icono.startsWith('av_')) once(c.icono, () => L.image(c.icono, `${c.icono}.png`));
  for (const k of ['gregor_pasarela_h', 'gregor_palanca_arriba', 'gregor_palanca_abajo', 'gregor_burbujas', 'gregor_bota', 'gregor_lata', 'gregor_llave', 'gregor_cruce', 'villa_suelo_cian', 'villa_suelo_morado', 'villa_puerta_abierta', 'alvarito_aviso', 'alvarito_explosion', 'alvarito_humo', 'alvarito_humo_ancho']) once(`interiores/${k}`, () => L.image(`interiores/${k}`, `interiores/${k}.png`));
  once('exterior/barca_remos', () => L.image('exterior/barca_remos', 'exterior/barca_remos.png'));
  // lo que se pinta encima de algunas casillas (alfombras del gimnasio de Félix...)
  for (const c of Object.values(AV.mapas.leyenda)) if (c.sobre) once(c.sobre, () => L.image(c.sobre, `${c.sobre}.png`));
  for (const k of ['exterior/roca_empujable', 'interiores/felix_burbuja', 'objetos/items/valenbisi', 'interiores/juan_aspersor', 'interiores/juan_aspersor_on', 'interiores/ra_porteria', 'interiores/ra_balon']) once(k, () => L.image(k, `${k}.png`));
  for (const [k, f] of Object.entries(TILESETS)) once(`avt_${k}`, () => L.spritesheet(`avt_${k}`, `${f}.png`, { frameWidth: 16, frameHeight: 16 }));
  for (const k of IMGS) once(k, () => L.image(k, `${k}.png`));
  for (const f of Object.values(AV.fondos.fondos)) once(f.png, () => L.image(f.png, f.png));
  // muebles y objetos que salen en los mapas
  for (const m of Object.values(AV.mapas.mapas)) for (const o of [...(m.objetos || []), ...(m.fallas?.objetos || [])]) {
    for (const k of [o.img, o.on]) if (k && !k.startsWith('av_')) once(k, () => L.image(k, `${k}.png`)); // av_* se dibujan en el juego
  }
  for (const m of Object.values(AV.mapas.mapas)) for (const n of npcsDe(m)) if (n.img) once(n.img, () => L.image(n.img, `${n.img}.png`));
  // retratos: los fijos, los de los NPC con 'retrato' (mapas_aventura.json) y los de los entrenadores.
  // Los personajes de historia (líderes, Alto Mando, campeón, jefe, Fredy, Cis) tienen además la pose <retrato>_reto.
  const retratos = new Set(ENTRENADORES_IMG);
  for (const m of Object.values(AV.mapas.mapas)) for (const n of npcsDe(m)) if (n.retrato) retratos.add(n.retrato);
  for (const e of Object.values(AV.entrenadores.entrenadores)) if (e.retrato) retratos.add(e.retrato);
  for (const r of [...retratos]) if (/^(lider_|alto_|boss_|campeon_|fredy$|enfermero_cis$)/.test(r) && !r.endsWith('_reto')) retratos.add(`${r}_reto`);
  for (const k of retratos) once(`ent_${k}`, () => L.image(`ent_${k}`, `entrenadores/${k}.png`));
  // retratos con expresión (public/assets/retratos/, reglas.caras)
  for (const id of AV.reglas.caras.ids) for (const c of AV.reglas.caras.expresiones) once(`cara_${id}_${c}`, () => L.image(`cara_${id}_${c}`, `retratos/${id}_${c}.png`));
  for (const o of Object.values(AV.reglas.objetos)) {
    if (!o.icono.startsWith('av_')) once(o.icono, () => L.image(o.icono, `${o.icono}.png`)); // av_*: se dibujan en el juego
    if (o.grande) once(o.grande, () => L.image(o.grande, `${o.grande}.png`));
  }
  preloadKit(scene);
  for (const b of AV.bichos.bichos) {
    for (const k of ['frente', 'espalda', 'icono']) once(`b_${k}_${b.id}`, () => L.image(`b_${k}_${b.id}`, `bichos/${k}/${b.id}.png`));
  }
}

export function makeAnims(scene) {
  const WALK = [1, 0, 2, 0];
  for (const id of [...SHEETS, ...BICIS]) {
    if (!scene.textures.exists(`av_${id}`)) continue; // aún no ha llegado: cargarGrupos vuelve a llamar al acabar
    DIRS.forEach((dir, row) => {
      const key = `av_${id}_andar_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`av_${id}`, { frames: WALK.map((c) => row * 3 + c) }), frameRate: 8, repeat: -1 });
    });
  }
  for (const id of BARCAS) {
    // se rehace como hoja de 3 columnas (quieto, balanceo, quieto) para que valgan standFrame y las animaciones de andar
    const k = `av_${id}`;
    if (!scene.textures.exists(k) && scene.textures.exists(`av2_${id}`)) {
      const src = scene.textures.get(`av2_${id}`).getSourceImage();
      const tex = scene.textures.createCanvas(k, 96, 128);
      const ctx = tex.getContext();
      for (let r = 0; r < 4; r++) [0, 1, 0].forEach((c, j) => ctx.drawImage(src, c * 32, r * 32, 32, 32, j * 32, r * 32, 32, 32));
      tex.refresh();
      for (let i = 0; i < 12; i++) tex.add(i, 0, (i % 3) * 32, Math.floor(i / 3) * 32, 32, 32);
    }
    if (!scene.textures.exists(k)) continue;
    DIRS.forEach((dir, row) => {
      const key = `${k}_andar_${dir}`;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: [1, 0].map((c) => ({ key: k, frame: row * 3 + c })), frameRate: 4, repeat: -1 });
    });
  }
  for (const id of HOJAS2) {
    const key = `av2_${id}_flota`;
    if (!scene.anims.exists(key) && scene.textures.exists(`av2_${id}`)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`av2_${id}`, { frames: [0, 1] }), frameRate: 2, repeat: -1 });
  }
  makeKitAnims(scene);
  iconosApps(scene);
  // icono de la app del carnet (no hay app_carnet en el kit): un carnet pequeñito
  if (!scene.textures.exists('av_app_carnet')) {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0x7a3a12).fillRoundedRect(0, 3, 24, 18, 3);
    g.fillStyle(0xfbeed0).fillRoundedRect(1, 4, 22, 16, 2);
    g.fillStyle(0xe8701e).fillRect(1, 4, 22, 4);
    g.fillStyle(0xf08a2a).fillCircle(7, 13, 3);
    g.fillStyle(0x8a6a4a).fillRect(12, 11, 8, 1).fillRect(12, 14, 8, 1).fillRect(12, 17, 6, 1);
    g.generateTexture('av_app_carnet', 24, 24);
    g.destroy();
  }
  // brillo de 4 puntas (la naranja del logo)
  if (!scene.textures.exists('av_brillo')) {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffffff).fillRect(5, 0, 1, 11).fillRect(0, 5, 11, 1).fillRect(4, 3, 3, 5).fillRect(3, 4, 5, 3);
    g.generateTexture('av_brillo', 11, 11);
    g.destroy();
  }
  // luz del gimnasio a oscuras: un círculo blanco con el borde difuminado (24-72: la tuya en el de Marz, 1-3 casillas)
  for (const r of [24, 36, 40, 44, 56, 72]) {
    const key = `av_luz${r}`;
    if (scene.textures.exists(key)) continue;
    const t = scene.textures.createCanvas(key, r * 2, r * 2);
    const ctx = t.getContext();
    const g = ctx.createRadialGradient(r, r, r * 0.55, r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r * 2, r * 2);
    t.refresh();
  }
}

// texto con las variables de siempre ({p} = el nombre de tu prota)
export const tx = (s, v = {}) => fmt(s, { p: av?.prota?.nombre || '', ...v });
export const pages = (list, v = {}) => list.map(([n, t, o]) => (o ? [tx(n, v), tx(t, v), o] : [tx(n, v), tx(t, v)])); // o: {cara}

// diálogo que devuelve una promesa (con el índice elegido si hay opciones)
// jingle (audio/aventura/jingle_*.ogg|mp3), una vez
export function jingle(scene, key) {
  try { avJingle(key); } catch { /* sin sonido */ }
}

export const say = (scene, list, v, choices) => new Promise((res) => openDialog(scene, pages(list, v), res, choices));
export const say1 = (scene, text, v, choices, name = '') => say(scene, [[name, text]], v, choices);

export const spriteKeyEnt = (id) => `ent_${id}`;
export const prota = () => (av?.prota?.sexo === 'chica' ? 'prota_chica' : 'prota_chico');

// ---------- caja de texto HTML (nombre, motes) ----------

// Pone un <input> encima del canvas con un botón, como el del Pasapalabra (en el móvil sale el teclado).
// Devuelve una promesa con el texto (o el que había por defecto si se deja vacío).
export function pedirTexto(scene, { titulo, placeholder, max = 10, valor = '', boton = 'OK', arriba = 0.18 }) {
  return new Promise((res) => {
    const canvas = scene.game.canvas;
    const wrap = document.createElement('div');
    Object.assign(wrap.style, { position: 'fixed', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch', boxSizing: 'border-box', padding: '10px', background: '#2b1f4a', border: '3px solid #f4ead5', outline: '3px solid #14101e', fontFamily: FONT });
    const lab = document.createElement('div');
    lab.textContent = titulo;
    Object.assign(lab.style, { color: '#ffcf3f', fontSize: '11px', lineHeight: '16px' });
    const el = document.createElement('input');
    Object.assign(el, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder, maxLength: max, value: valor });
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('enterkeyhint', 'done');
    Object.assign(el.style, { fontFamily: FONT, fontSize: '16px', padding: '8px', border: '3px solid #14101e', background: '#f4ead5', color: '#14101e', outline: 'none' });
    const ok = document.createElement('button');
    ok.textContent = boton;
    Object.assign(ok.style, { fontFamily: FONT, fontSize: '12px', padding: '10px', background: '#3a9b3a', color: '#fff', border: '3px solid #14101e', cursor: 'pointer' });
    wrap.append(lab, el, ok);
    document.body.appendChild(wrap);
    const place = () => {
      const r = canvas.getBoundingClientRect();
      wrap.style.left = `${Math.round(r.left + r.width * 0.06)}px`;
      wrap.style.width = `${Math.round(r.width * 0.88)}px`;
      wrap.style.top = `${Math.round(r.top + r.height * arriba)}px`;
    };
    place();
    const t = setInterval(place, 250);
    let fin = false;
    const done = () => {
      if (fin) return;
      fin = true;
      clearInterval(t);
      const v = el.value.trim().slice(0, max);
      wrap.remove();
      res(v);
    };
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
    ok.addEventListener('click', (e) => { e.preventDefault(); done(); });
    ok.addEventListener('pointerup', (e) => { e.preventDefault(); e.stopPropagation(); done(); });
    ok.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); done(); });
    for (const ev of ['pointerdown', 'touchstart', 'mousedown']) wrap.addEventListener(ev, (e) => e.stopPropagation());
    setTimeout(() => el.focus(), 50);
  });
}

// ---------- exportar / importar partida (docs/aventura-menus.md, sección 4) ----------

// panel HTML encima del canvas (como pedirTexto): un texto, una caja y botones. Devuelve { wrap, area, cerrar }.
export function panelHtml(scene, texto, { soloLectura = false, valor = '' } = {}) {
  const canvas = scene.game.canvas;
  const wrap = document.createElement('div');
  Object.assign(wrap.style, { position: 'fixed', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch', boxSizing: 'border-box', padding: '10px', background: '#2b1f4a', border: '3px solid #f4ead5', boxShadow: '0 0 0 3px #14101e', fontFamily: FONT });
  const lab = document.createElement('div');
  lab.textContent = texto;
  Object.assign(lab.style, { color: '#ffcf3f', fontSize: '10px', lineHeight: '15px' });
  const area = document.createElement('textarea');
  Object.assign(area, { readOnly: soloLectura, spellcheck: false, value: valor, rows: 5 });
  area.setAttribute('autocorrect', 'off');
  area.setAttribute('autocapitalize', 'off');
  Object.assign(area.style, { fontFamily: 'monospace', fontSize: '12px', padding: '6px', border: '3px solid #14101e', background: '#f4ead5', color: '#14101e', outline: 'none', resize: 'none', wordBreak: 'break-all' });
  const fila = document.createElement('div');
  Object.assign(fila.style, { display: 'flex', gap: '6px', flexWrap: 'wrap' });
  wrap.append(lab, area, fila);
  document.body.appendChild(wrap);
  const place = () => {
    const r = canvas.getBoundingClientRect();
    wrap.style.left = `${Math.round(r.left + r.width * 0.04)}px`;
    wrap.style.width = `${Math.round(r.width * 0.92)}px`;
    wrap.style.top = `${Math.round(r.top + r.height * 0.08)}px`;
  };
  place();
  const t = setInterval(place, 250);
  // que las teclas y toques del panel no lleguen al juego
  for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'keyup']) wrap.addEventListener(ev, (e) => e.stopPropagation());
  const boton = (txt, color, fn) => {
    const b = document.createElement('button');
    b.textContent = txt;
    Object.assign(b.style, { flex: '1 1 30%', fontFamily: FONT, fontSize: '10px', padding: '10px 4px', background: color, color: '#fff', border: '3px solid #14101e', cursor: 'pointer' });
    let lock = false;
    const go = (e) => { e.preventDefault(); e.stopPropagation(); if (lock) return; lock = true; setTimeout(() => { lock = false; }, 300); fn(b); };
    b.addEventListener('click', go);
    b.addEventListener('touchend', go);
    fila.appendChild(b);
    return b;
  };
  const cerrar = () => { clearInterval(t); wrap.remove(); };
  return { wrap, area, boton, cerrar };
}

// enseña el código de la partida con COPIAR, DESCARGAR y CERRAR
export function panelExportar(scene, codigo, json) {
  const P = U.partida;
  return new Promise((res) => {
    const p = panelHtml(scene, P.codigo, { soloLectura: true, valor: codigo });
    // el código entero a la vista, sin barra de desplazamiento
    p.area.rows = Math.min(14, Math.ceil(codigo.length / 34) + 1);
    p.area.style.overflow = 'hidden';
    p.boton(P.copiar, '#3a9b3a', async (b) => {
      try { await navigator.clipboard.writeText(codigo); } catch { p.area.select(); document.execCommand?.('copy'); }
      b.textContent = P.copiado;
    });
    p.boton(P.descargar, '#3d6fd6', () => {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = P.archivo;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
    p.boton(P.cerrar, '#7a5232', () => { p.cerrar(); input.consume(); res(); });
  });
}

// pide el código (o el archivo); devuelve el texto o null si se cancela
export function panelImportar(scene) {
  const P = U.partida;
  return new Promise((res) => {
    const p = panelHtml(scene, P.pega);
    const file = document.createElement('input');
    Object.assign(file, { type: 'file', accept: '.json,application/json,text/plain' });
    file.style.display = 'none';
    p.wrap.appendChild(file);
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (f) p.area.value = await f.text();
    });
    p.boton(P.elegir, '#3d6fd6', () => file.click());
    p.boton(P.importarBoton, '#3a9b3a', () => { const v = p.area.value; p.cerrar(); input.consume(); res(v); });
    p.boton(P.cancelar, '#7a5232', () => { p.cerrar(); input.consume(); res(null); });
    setTimeout(() => p.area.focus(), 50);
  });
}

// ---------- intercambio de bichos por código ----------

// enseña el código del bicho con COPIAR, COMPARTIR (Web Share si existe; si no, copia) y CERRAR
export function panelCodigoBicho(scene, texto, codigo) {
  const I = U.intercambio;
  return new Promise((res) => {
    const p = panelHtml(scene, texto, { soloLectura: true, valor: codigo });
    p.area.rows = Math.min(10, Math.ceil(codigo.length / 34) + 1);
    p.area.style.overflow = 'hidden';
    const copiar = async (b) => {
      try { await navigator.clipboard.writeText(codigo); } catch { p.area.select(); document.execCommand?.('copy'); }
      b.textContent = I.copiado;
    };
    p.boton(I.copiar, '#3a9b3a', copiar);
    p.boton(I.compartir, '#3d6fd6', async (b) => {
      if (navigator.share) { try { await navigator.share({ text: codigo }); return; } catch { /* cancelado */ return; } }
      await copiar(b);
    });
    p.boton(I.cerrar, '#7a5232', () => { p.cerrar(); input.consume(); res(); });
  });
}

// pide el código de un bicho; devuelve el texto o null
export function panelRecibirBicho(scene) {
  const I = U.intercambio;
  return new Promise((res) => {
    const p = panelHtml(scene, I.pega);
    p.boton(I.recibirBoton, '#3a9b3a', () => { const v = p.area.value; p.cerrar(); input.consume(); res(v); });
    p.boton(I.cancelar, '#7a5232', () => { p.cerrar(); input.consume(); res(null); });
    setTimeout(() => p.area.focus(), 50);
  });
}

export const tiempoTxt = (seg) => tx(U.partida.tiempo, { h: Math.floor(seg / 3600), m: Math.floor((seg % 3600) / 60) });

// el flujo entero de importar: código → revisarlo → resumen → "¿Sustituir?" → aplicar (la de antes queda como copia).
// Si el código no vale, se dice por qué y no se toca nada. Devuelve true si se ha importado.
export async function flujoImportar(scene, hayActual) {
  const P = U.partida;
  const txt = await panelImportar(scene);
  if (txt === null) return false;
  let o;
  try { o = await leerCodigo(txt); } catch (e) { await say1(scene, P.errores[e instanceof CodigoMalo ? e.tipo : 'roto'] || P.mal); return false; }
  const r = resumen(o.partida);
  await say1(scene, tx(P.resumen, { p: r.nombre, n: r.medallas, b: r.bichos, t: tiempoTxt(r.segundos) }));
  if (hayActual && av) {
    const a = resumen(av);
    const k = await say1(scene, P.sustituir, { p: a.nombre, n: a.medallas }, [P.si, P.no]);
    if (k !== 0) return false;
  }
  if (!aplicar(o.partida)) { await say1(scene, P.errores.sitio); return false; }
  if (o.volumen) for (const [k, v] of Object.entries(o.volumen)) setVolume(k, v);
  sfx.fanfare();
  await say1(scene, P.hecho);
  return true;
}

export async function flujoExportar(scene) {
  await panelExportar(scene, await exportar(av), JSON.stringify(av));
}

// ---------- dibujitos ----------

export function hpColor(f) { return f > 0.5 ? 0x5fd068 : f > 0.2 ? 0xffcf3f : 0xe5484d; }

// barra de PS: (x, y) esquina, w ancho
export function drawHp(g, x, y, w, f) {
  g.fillStyle(0x14101e).fillRect(x - 1, y - 1, w + 2, 6);
  g.fillStyle(0x3a2f5a).fillRect(x, y, w, 4);
  g.fillStyle(hpColor(f)).fillRect(x, y, Math.max(0, Math.round(w * Math.max(0, Math.min(1, f)))), 4);
  g.fillStyle(0xffffff, 0.35).fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, f))), 1);
}

// etiqueta de tipo con su color
// icono de tipo (ui/tipos/) y su nombre; track(obj) guarda lo creado para poder borrarlo. Devuelve el ancho.
export function typeChip(scene, x, y, tipo, track = () => {}, color = '#3a2414') {
  const im = scene.add.image(x, y - 4, tipoKey(tipo)).setOrigin(0);
  const t = scene.add.text(x + 18, y, tipo.toUpperCase(), { fontFamily: FONT, fontSize: '8px', color });
  track(im); track(t);
  return t.width + 26;
}

// "Débil a:" y los iconos (a ×0,75) de los tipos que le hacen ×2 o más. Devuelve el ancho.
export function debilChip(scene, x, y, tipos, label, track = () => {}, color = '#3a2414') {
  const t = scene.add.text(x, y, label, { fontFamily: FONT, fontSize: '8px', color });
  track(t);
  let cx = x + t.width + 4;
  for (const d of debilidades(tipos)) { track(scene.add.image(cx, y - 2, tipoKey(d)).setOrigin(0).setScale(0.75)); cx += 13; }
  return cx - x;
}

// ---------- bichos brillantes (public/assets/bichos/brillante/{frente,espalda,icono}/<id>.png) ----------
// No se cargan con el título (pesan ~2 MB): se bajan cuando hace falta (al salir uno o si llevas alguno).

export const frenteBicho = (m) => (m.brillante ? `bs_frente_${m.id}` : `b_frente_${m.id}`);
export const espaldaBicho = (m) => (m.brillante ? `bs_espalda_${m.id}` : `b_espalda_${m.id}`);
export const iconoBicho = (m) => (m.brillante ? `bs_icono_${m.id}` : `b_icono_${m.id}`);

// carga las versiones brillantes de esas especies (si no estaban); resuelve cuando ya están
export function cargarBrillantes(scene, ids) {
  const L = scene.load;
  const falta = [];
  for (const id of new Set(ids)) for (const k of ['frente', 'espalda', 'icono']) if (!scene.textures.exists(`bs_${k}_${id}`)) falta.push([`bs_${k}_${id}`, `bichos/brillante/${k}/${id}.png`]);
  if (!falta.length) return Promise.resolve();
  return new Promise((res) => {
    L.setPath(`${import.meta.env.BASE_URL}assets/`);
    falta.forEach(([k, f]) => L.image(k, f));
    L.once('complete', () => res());
    L.start();
  });
}

// ¿salen todos brillantes? (depuración: ?brillante=1 en la dirección, o __avBrillante = true en la consola)
export const forzarBrillante = () => !!window.__avBrillante || new URLSearchParams(location.search).get('brillante') === '1';

export const centerX = (w) => Math.round((W - w) / 2);

// Escena invisible que se queda abierta desde el arranque para bajar por detrás lo que no hace falta para empezar:
// las hojas de los atlas del título, el mapa y las caras; después, los jingles y los efectos de sonido (si algo pide un
// sonido que no ha llegado, esa vez no suena); y al final las fotos de los combates de la noche (BattleScene las
// espera si aún no están).
export class AvFondoScene extends Phaser.Scene {
  constructor() { super('AvFondo'); }
  create() {
    const L = this.load;
    // se duerme enseguida (no cuenta como escena abierta) y su cargador avanza con el bucle del juego
    this.scene.sleep();
    this.game.events.on(Phaser.Core.Events.STEP, () => { if (L.isLoading()) L.update(); });
    // primero las hojas (el ancho de banda es lo que manda con red lenta), luego sonidos y fotos
    precargarGrupos(['inicio', 'mundo', 'noche', 'caras']).then(() => {
      L.setPath(`${import.meta.env.BASE_URL}assets/`);
      preloadAvAudio(this);
      loadPhotos(this);
      if (!L.isLoading()) L.start();
    });
  }
}
