// Kit de interfaz de la Aventura (public/assets/ui/kit/, estilo azulejo valenciano): cajas en 9-slice, cursor,
// triangulito de "siguiente", iconos de tipo y de estado, y la carga de todos los gráficos nuevos
// (título, intro, efectos, animaciones, mochila, mapa del móvil). Las medidas de las piezas están en los README.md.
import Phaser from 'phaser';
import { FONT } from '../../systems/dialog.js';

// colores para escribir sobre el crema del kit
export const KC = { ink: '#3a2414', acc: '#c8501a', soft: '#8a6a4a', blue: '#1e4c9a', off: '#b9a888', red: '#c0392b', green: '#3a8a3a', white: '#fff6e0' };
export const TIPOS = ['fuego', 'agua', 'huerta', 'petardo', 'tierra', 'volador', 'bicho', 'lucha', 'sonido', 'siesta', 'ninot', 'normal'];
export const ESTADOS = ['quemado', 'paralizado', 'dormido', 'envenenado', 'confuso'];
const KIT = ['caja_dialogo', 'caja_menu', 'panel_rival', 'panel_jugador', 'cursor', 'siguiente', 'estuche_medallas', 'movil', 'carnet', 'carnet_azul', 'carnet_bronce', 'carnet_plata', 'carnet_oro', 'diploma', 'vs_lider',
  'app_bitxodex', 'app_mapa', 'app_mochila', 'app_equipo', 'app_ajustes',
  'copo_1', 'copo_2', 'copo_3'];
const MOCHILA = ['mochila_abierta', 'mochila_cerrada', 'bolsillo_curacion', 'bolsillo_bolas', 'bolsillo_clave', 'bolsillo_medallas', 'pestana_activa', 'pestana_normal'];
const MAPA = ['cabeza_chico', 'cabeza_chica', 'icono_pueblo', 'icono_ciudad', 'icono_gimnasio', 'icono_liga', 'icono_ruta', 'icono_aeropuerto', 'icono_puerto', 'icono_cueva', 'icono_lago', 'pin_1', 'pin_2'];
// en el orden de los gimnasios (docs/aventura-gimnasios.md)
export const MEDALLAS = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'];
// tiras de fotogramas: [archivo, ancho, alto]
const TIRAS = {
  taronja_vuelo: 32, taronja_abre: 32, taronja_tiembla: 32, taronja_exito: 32, taronja_falla: 32,
  hierba_pisada: 16, puerta: 16, objeto_suelo: 16, flores: 16,
};

export function preloadKit(scene) {
  const L = scene.load;
  const once = (key, fn) => { if (!scene.textures.exists(key)) fn(); };
  for (const k of KIT) once(`kit_${k}`, () => L.image(`kit_${k}`, `ui/kit/${k}.png`));
  once('kit_felpudo_entrada', () => L.image('kit_felpudo_entrada', 'ui/kit/felpudo_entrada.png'));
  once('kit_flecha_entrada', () => L.spritesheet('kit_flecha_entrada', 'ui/kit/flecha_entrada.png', { frameWidth: 12, frameHeight: 12 }));
  for (const k of MOCHILA) once(`moch_${k}`, () => L.image(`moch_${k}`, `ui/mochila/${k}.png`));
  for (const k of MAPA) once(`mapa_${k}`, () => L.image(`mapa_${k}`, `ui/mapa/${k}.png`));
  for (const t of TIPOS) once(`tipo_${t}`, () => L.image(`tipo_${t}`, `ui/tipos/${t}.png`));
  for (const e of ESTADOS) once(`est_${e}`, () => L.image(`est_${e}`, `ui/tipos/est_${e}.png`));
  for (const m of MEDALLAS) once(`medalla_${m}`, () => L.image(`medalla_${m}`, `objetos/items/medalla_${m}.png`));
  once('objetos/items/mobil', () => L.image('objetos/items/mobil', 'objetos/items/mobil.png'));
  once('emote_exclamacion', () => L.image('emote_exclamacion', 'ui/emotes/emote_exclamacion.png'));
  for (const k of ['fondo', 'fondo_2x', 'logo']) once(`tit_${k}`, () => L.image(`tit_${k}`, `titulo/${k}.png`));
  for (const k of ['intro_casal', 'intro_plaza', 'intro_casal_2x', 'intro_plaza_2x', 'tienda_fondo', 'evolucion_fondo']) once(`esc_${k}`, () => L.image(`esc_${k}`, `escenas/${k}.png`));
  once('mapa_valencia', () => L.image('mapa_valencia', 'mapa_valencia.png'));
  // efectos de ataque: tiras de 4 × 64×64; curar / subir_stat / bajar_stat sueltos
  for (const t of [...TIPOS.filter((t) => t !== 'normal'), 'golpe']) once(`fx_${t}`, () => L.spritesheet(`fx_${t}`, `efectos/${t}.png`, { frameWidth: 64, frameHeight: 64 }));
  for (const k of ['curar', 'subir_stat', 'bajar_stat']) once(`fx_${k}`, () => L.image(`fx_${k}`, `efectos/${k}.png`));
  for (const [k, s] of Object.entries(TIRAS)) once(`an_${k}`, () => L.spritesheet(`an_${k}`, `anim/${k}.png`, { frameWidth: s, frameHeight: s }));
  once('an_centro_curar', () => L.spritesheet('an_centro_curar', 'anim/centro_curar.png', { frameWidth: 48, frameHeight: 48 }));
  for (const s of ['chico', 'chica']) once(`lanza_${s}`, () => L.spritesheet(`lanza_${s}`, `entrenadores/prota_${s}_lanza.png`, { frameWidth: 96, frameHeight: 96 }));
}

export function makeKitAnims(scene) {
  const A = scene.anims;
  // (solo si ya ha llegado su hoja: si no, se crea al llegar, desde cargarGrupos)
  const mk = (key, tex, frames, fps, repeat = 0) => { if (!A.exists(key) && scene.textures.exists(tex)) A.create({ key, frames: A.generateFrameNumbers(tex, { frames }), frameRate: fps, repeat }); };
  for (const t of [...TIPOS.filter((t) => t !== 'normal'), 'golpe']) mk(`fx_${t}`, `fx_${t}`, [0, 1, 2, 3], 10);
  mk('taronja_vuelo', 'an_taronja_vuelo', [0, 1, 2, 3], 14, -1);
  mk('taronja_abre', 'an_taronja_abre', [0, 1, 2, 3], 10);
  mk('taronja_tiembla', 'an_taronja_tiembla', [0, 1, 2, 3], 8);
  mk('taronja_exito', 'an_taronja_exito', [0, 1, 2, 3], 8);
  mk('taronja_falla', 'an_taronja_falla', [0, 1, 2, 3], 10);
  mk('hierba_pisada', 'an_hierba_pisada', [0, 1, 2, 3], 12);
  mk('puerta', 'an_puerta', [0, 1, 2, 3], 16);
  mk('objeto_suelo', 'an_objeto_suelo', [0, 1, 2, 3], 6, -1);
  mk('flores', 'an_flores', [0, 1, 2, 3], 3, -1);
  mk('flecha_entrada', 'kit_flecha_entrada', [0, 1], 1000 / 300, -1);
  for (const s of ['chico', 'chica']) mk(`lanza_${s}`, `lanza_${s}`, [0, 1, 2, 3, 4], 10);
}

// caja del kit en 9-slice: 'menu' (caja_menu, márgenes de 8) o 'dialogo' (caja_dialogo, márgenes de 12)
export function kbox(scene, x, y, w, h, kind = 'menu') {
  const m = kind === 'dialogo' ? 12 : 8;
  return scene.add.nineslice(x, y, `kit_caja_${kind}`, null, Math.round(w), Math.round(h), m, m, m, m).setOrigin(0);
}

// panel alto (la caja del kit se deforma si se estira mucho): crema con borde azul, dibujado
export function kpanel(scene, x, y, w, h) {
  const g = scene.add.graphics();
  g.fillStyle(0xfbeed0).fillRoundedRect(x, y, w, h, 4);
  g.lineStyle(3, 0x2a56a8).strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 4);
  g.lineStyle(1, 0x9fb8e0).strokeRoundedRect(x + 5.5, y + 5.5, w - 11, h - 11, 2);
  return g;
}

// texto sobre el crema: sin sombra
// etiqueta del nombre (diálogos del mapa y combates): borde de azulejo, fondo azul liso, nombre en blanco
// con contorno azul muy oscuro y, abajo, una franja de 2 px con el color del personaje.
export const NOMBRE = { fondo: 0x1d2a6b, texto: '#ffffff', contorno: '#0b1033', franja: '#f07a1a', alto: 22 };
export function nameTag(scene, x, y) {
  const c = scene.add.container(x, y).setVisible(false);
  const bg = scene.add.nineslice(0, 0, 'kit_caja_menu', null, 40, NOMBRE.alto, 8, 8, 8, 8).setOrigin(0);
  const g = scene.add.graphics();
  const t = scene.add.text(0, 6, '', { fontFamily: FONT, fontSize: '8px', color: NOMBRE.texto }).setStroke(NOMBRE.contorno, 3);
  c.add([bg, g, t]);
  c.poner = (name, color) => {
    if (!name) { c.setVisible(false); return c; }
    t.setText(name);
    const tw = Math.ceil(t.width);
    const w = Math.max(40, tw + 18); // 4 px de margen azul a cada lado del nombre, más el borde
    bg.setSize(w, NOMBRE.alto);
    g.clear().fillStyle(NOMBRE.fondo).fillRect(4, 4, w - 8, NOMBRE.alto - 8);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(color || NOMBRE.franja).color).fillRect(4, NOMBRE.alto - 6, w - 8, 2);
    t.setX(Math.round((w - tw) / 2));
    c.setVisible(true);
    return c;
  };
  return c;
}

export function kt(scene, x, y, str, color = KC.ink, size = 8) {
  return scene.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 4 });
}

// flecha de selección del kit
export const kcursor = (scene, x = 0, y = 0) => scene.add.image(x, y, 'kit_cursor').setOrigin(0, 0);

// triangulito de "siguiente" que rebota
export function ksiguiente(scene, x, y) {
  const im = scene.add.image(x, y, 'kit_siguiente').setOrigin(0.5, 0);
  scene.tweens.add({ targets: im, y: y + 3, duration: 320, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return im;
}

// los tipos vienen con mayúscula en los datos ("Fuego")
export const tipoKey = (tipo) => `tipo_${String(tipo).toLowerCase()}`;
export const tipoIcon = (scene, x, y, tipo) => scene.add.image(x, y, tipoKey(tipo)).setOrigin(0, 0);
export const estIcon = (scene, x, y, est) => (scene.textures.exists(`est_${est}`) ? scene.add.image(x, y, `est_${est}`).setOrigin(0, 0) : null);

// imagen de fondo de 320×213 escalada en modo cover (anclada abajo) o ajustada al ancho (centrada en un hueco)
export function cover(scene, key, area = { y: 0, h: scene.scale.height }, modo = 'cover') {
  const H = area.h;
  const big = scene.textures.exists(`${key}_2x`);
  const s = modo === 'cover' ? Math.max(1, H / 213) : 1;
  const useBig = big && s > 1.01;
  const im = scene.add.image(160, area.y + H, useBig ? `${key}_2x` : key).setOrigin(0.5, 1).setScale(useBig ? s / 2 : s);
  if (modo !== 'cover') im.setY(area.y + Math.round((H + 213) / 2));
  return im;
}

// barra de PS dentro del hueco de los paneles del kit
export function kbar(g, x, y, w, h, f, col) {
  g.fillStyle(0x3a3a3e).fillRect(x, y, w, h);
  g.fillStyle(col).fillRect(x, y, Math.max(0, Math.round(w * Phaser.Math.Clamp(f, 0, 1))), h);
  if (h > 2) g.fillStyle(0xffffff, 0.35).fillRect(x, y, Math.max(0, Math.round(w * Phaser.Math.Clamp(f, 0, 1))), 1);
}

// botones táctiles del HTML con el dibujo del kit mientras se juega la Aventura
export function kitTactil(on) {
  const b = document.body;
  if (!b) return;
  const base = `${import.meta.env.BASE_URL}assets/ui/kit/`;
  b.style.setProperty('--av-a', `url(${base}boton_a.png)`);
  b.style.setProperty('--av-b', `url(${base}boton_b.png)`);
  b.style.setProperty('--av-cruceta', `url(${base}cruceta.png)`);
  b.classList.toggle('av', !!on);
}
