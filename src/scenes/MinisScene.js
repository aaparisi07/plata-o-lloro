import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { save } from '../systems/save.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS, fitText } from '../systems/dialog.js';
import { hiRes } from '../systems/minigfx.js';
import { openDialog } from './DialogScene.js';
import { olvidaCurso } from '../systems/encurso.js';

// Menú del modo MINIJUEGOS (docs/fase5.md, sección 5): cuadrícula con icono, nombre y récord.
// Los minijuegos se arrancan desde minis/launch.js.
export const LAUNCHERS = {};

// corto: en la casilla del menú, lo que cabe
export function recordText(g, corto = false) {
  const T = data.modos.minis;
  const r = save.records[g.id];
  const j = Math.max(save.jugadas[g.id] || 0, g.record === 'ganadas' ? r || 0 : 0);
  if (g.record === 'ganadas' && j > (r || 0)) return fmt(T.ganadasDe, { n: r || 0, j });
  if (!r || (g.record === 'carrera' && !r.total)) return j ? fmt(T.jugadas, { n: j }) : T.sinRecord;
  if (g.record === 'carrera') return fmt(corto ? g.corto : g.unit, { t: marca(r.total, true), v: marca(r.vuelta, true), p: r.pos });
  if (g.record === 'min') return fmt(g.unit, { t: marca(r) });
  // Pasapalabra: aciertos, y los segundos que sobraron en los decimales (desempate)
  if (g.record === 'rosco') { const n = Math.floor(r); return fmt(g.unit, { n, t: Math.round((r - n) * 1000) }); }
  return fmt(g.unit, { n: r });
}

// segundos -> "1:34:12" (o "1:23.4" con décimas para el Gran Premi)
export function marca(s, tenths = false) {
  if (tenths) { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; }
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
}

export default class MinisScene extends Phaser.Scene {
  constructor() { super('Minis'); }

  init({ perdida = null } = {}) { this.perdida = perdida; } // se ha recargado a mitad de este

  create() {
    olvidaCurso();
    hiRes(this);
    const T = data.modos.minis;
    this.games = T.juegos;
    this.cameras.main.setBackgroundColor('#22173f');
    addText(this, W / 2, 6, T.titulo, COLORS.acc).setOrigin(0.5, 0);
    const cw = 100, ch = Math.min(82, Math.floor((H - 68) / 3)), gx = 8, apretado = ch < 66;
    const top = 20 + Math.max(0, Math.floor((H - 62 - ch * 3) / 2));
    this.sel = this.registry.get('miniSel') || 0;
    this.cells = this.games.map((g, i) => {
      const x = gx + (i % 3) * (cw + 4), y = top + Math.floor(i / 3) * ch;
      const frame = this.add.graphics();
      const icon = this.add.graphics();
      drawIcon(icon, g.id, x + cw / 2, y + (apretado ? 3 : 6) + Math.max(0, ch - 66) / 2);
      if (g.soon) icon.setAlpha(0.35);
      const ny = y + ch - (apretado ? 25 : 30);
      const name = addText(this, x + cw / 2, ny, g.name, g.soon ? '#6b5f8a' : COLORS.ink).setOrigin(0.5, 0);
      const rec = addText(this, x + cw / 2, ny + (apretado ? 10 : 12), g.soon ? T.pronto : recordText(g, true), g.soon ? '#6b5f8a' : COLORS.soft).setOrigin(0.5, 0);
      fitText(rec, cw - 10);
      fitText(name, cw - 10);
      return { g, x, y, w: cw, h: ch - 4, frame, name, rec };
    });
    // los retos de "me piro", en su propio apartado
    const ry = top + ch * 3, rf = this.add.graphics();
    this.cells.push({ g: { id: 'rajarse' }, x: gx, y: ry, w: cw * 3 + 8, h: 24, frame: rf, name: fitText(addText(this, W / 2, ry + 8, T.rajarse.boton).setOrigin(0.5, 0), W - 32) });
    addText(this, W / 2, H - 12, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.refresh();
    if (this.perdida) openDialog(this, [['', fmt(data.texts.perdida, { x: this.perdida })]]);
  }

  refresh() {
    this.cells.forEach((c, i) => {
      const on = i === this.sel;
      c.frame.clear().fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(c.x, c.y, c.w, c.h)
        .fillStyle(c.g.soon ? 0x1a1426 : 0x14101e).fillRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      if (!c.g.soon) c.name.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update() {
    if (this.scene.isActive('Dialog')) return;
    const n = this.games.length, d = input.dir, s = this.sel; // la última casilla (n) es la de Rajarse, a lo ancho
    if (d) {
      if (d === 'left') this.sel = (s + n) % (n + 1);
      if (d === 'right') this.sel = (s + 1) % (n + 1);
      if (d === 'up') this.sel = s === n ? n - 2 : s < 3 ? n : s - 3;
      if (d === 'down') this.sel = s === n ? 1 : Math.min(n, s + 3);
      sfx.cursor();
      this.refresh();
    }
    if (input.b) { this.scene.start('Mode'); return; }
    if (input.a) {
      if (input.aTap) { // tocar una casilla es elegirla
        const k = this.cells.findIndex((c) => input.tocado(c.x, c.y, c.w, c.h));
        if (k < 0) { input.consume(); return; }
        this.sel = k;
      }
      if (this.sel === n) { this.registry.set('miniSel', n); input.consume(); sfx.confirm(); this.scene.start('Rajarse'); return; }
      const g = this.games[this.sel];
      this.registry.set('miniSel', this.sel);
      const go = LAUNCHERS[g.id];
      if (g.soon || !go) { sfx.bump(); this.cameras.main.shake(80, 0.004); return; }
      sfx.confirm();
      go(this);
    }
  }
}

// el icono y el nombre de un minijuego, en grande, arriba de sus menús
export function cartelJuego(scene, g) {
  const c = scene.add.container(W / 2, Math.round(H * 0.2));
  const icon = scene.add.graphics().setScale(2);
  drawIcon(icon, g.id, 0, -15);
  c.add([scene.add.graphics().fillStyle(0x14101e, 0.8).fillRoundedRect(-90, -44, 180, 104, 8), icon, addText(scene, 0, 38, g.name.toUpperCase(), COLORS.acc).setOrigin(0.5, 0)]);
}

// iconos de 40x30 hechos a mano en píxeles (Press Start 2P no tiene emojis)
function drawIcon(g, id, cx, y) {
  const x = cx - 20;
  const R = (c, a, b, w, h) => g.fillStyle(c).fillRect(x + a, y + b, w, h);
  if (id === 'truc') {
    R(0x14101e, 6, 2, 16, 24); R(0xf4ead5, 7, 3, 14, 22); R(0xd93b3b, 11, 8, 6, 6);
    R(0x14101e, 18, 4, 16, 24); R(0xf4ead5, 19, 5, 14, 22); R(0xffa21a, 23, 9, 6, 10); R(0x3d6fd6, 25, 11, 2, 6);
  } else if (id === 'futbolin') {
    R(0x2e8b3e, 2, 6, 36, 20); R(0xf4ead5, 19, 6, 1, 20); R(0x8a8a9a, 0, 12, 40, 2); R(0x8a8a9a, 0, 20, 40, 2);
    R(0xd93b3b, 8, 10, 4, 6); R(0x3d6fd6, 28, 18, 4, 6); R(0xffffff, 18, 14, 4, 4);
  } else if (id === 'rondas') {
    R(0x14101e, 12, 2, 16, 26); R(0xdfe8ee, 13, 3, 14, 24); R(0xffcf3f, 13, 10, 14, 17); R(0xffffff, 13, 6, 14, 4);
  } else if (id === 'paella') {
    R(0x14101e, 0, 12, 40, 12); R(0x555566, 1, 13, 38, 10); R(0xf0b030, 4, 14, 32, 7);
    R(0xd93b3b, 10, 15, 3, 2); R(0x3a9b3a, 20, 17, 4, 2); R(0xf4ead5, 28, 15, 3, 3); R(0x14101e, 0, 16, 2, 2); R(0x14101e, 38, 16, 2, 2);
  } else if (id === 'bus') {
    R(0x14101e, 1, 4, 38, 20); R(0xe8e0c8, 2, 5, 36, 17); R(0x3a4a6a, 4, 7, 8, 6); R(0x3a4a6a, 14, 7, 8, 6); R(0x3a4a6a, 24, 7, 8, 6);
    R(0xd93b3b, 2, 16, 36, 2); R(0x14101e, 7, 22, 6, 5); R(0x14101e, 27, 22, 6, 5);
  } else if (id === 'carrera') { // un coche de lado y la bandera a cuadros
    R(0x14101e, 1, 13, 29, 11); R(0x3d8fe6, 2, 14, 27, 8); R(0x14101e, 7, 7, 16, 8); R(0xbfe3ff, 9, 9, 5, 5); R(0xbfe3ff, 16, 9, 5, 5);
    R(0xffcf3f, 26, 16, 3, 2); R(0x14101e, 4, 20, 7, 7); R(0x14101e, 20, 20, 7, 7); R(0x9a9aa8, 6, 22, 3, 3); R(0x9a9aa8, 22, 22, 3, 3);
    R(0xb9a9e6, 32, 0, 1, 26);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R((i + j) % 2 ? 0x14101e : 0xffffff, 33 + i * 2, j * 3, 2, 3);
  } else if (id === 'i20') {
    R(0x14101e, 2, 8, 36, 16); R(0xc8d8e8, 3, 9, 34, 13); R(0x3a4a6a, 10, 10, 18, 5); R(0xffffff, 6, 8, 2, 2); R(0xffffff, 22, 9, 3, 1);
    R(0x14101e, 6, 22, 7, 6); R(0x14101e, 27, 22, 7, 6); R(0xff8c1a, 36, 18, 3, 8); R(0xffffff, 36, 21, 3, 2);
  } else if (id === 'maraton') {
    R(0x14101e, 6, 14, 28, 10); R(0x3d6fd6, 7, 15, 26, 8); R(0xffffff, 7, 21, 26, 2); R(0xffcf3f, 24, 16, 2, 4);
    R(0x14101e, 26, 6, 2, 8); R(0xf4ead5, 14, 2, 14, 6); R(0x14101e, 15, 4, 12, 1);
  } else if (id === 'pasapalabra') {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillStyle(i === 0 ? 0x3a9b3a : 0x3d6fd6).fillCircle(cx + Math.cos(a) * 11, y + 14 + Math.sin(a) * 11, 3); }
  }
}
