import Phaser from 'phaser';
import { data } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { save } from '../systems/save.js';
import { historia } from '../systems/historia.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';
import { openDialog } from './DialogScene.js';

// Menú del modo MINIJUEGOS (docs/fase5.md, sección 5): cuadrícula con icono, nombre y récord.
// Los minijuegos se arrancan desde minis/launch.js.
export const LAUNCHERS = {};

export function recordText(g) {
  const T = data.modos.minis;
  const r = save.records[g.id];
  if (r == null || (typeof r === 'object' && r.time == null)) return T.sinRecord;
  if (g.record === 'kart') return fmt(g.unit, { t: marca(r.time, true), p: r.pos });
  if (g.record === 'min') return fmt(g.unit, { t: marca(r) });
  if (g.record === 'seg') return fmt(g.unit, { n: Number(r).toFixed(1) });
  return fmt(g.unit, { n: r });
}

// segundos -> "1:34:12" (o "1:23.4" con décimas para el kart)
export function marca(s, tenths = false) {
  if (tenths) { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; }
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
}

export default class MinisScene extends Phaser.Scene {
  constructor() { super('Minis'); }

  create() {
    const T = data.modos.minis;
    // los minijuegos de los capítulos salen bloqueados hasta jugarlos en el modo HISTORIA
    this.games = T.juegos.map((g) => (g.historia && !historia.miniOpen(g.id) ? { ...g, locked: true } : g));
    this.cameras.main.setBackgroundColor('#22173f');
    addText(this, W / 2, 6, T.titulo, COLORS.acc).setOrigin(0.5, 0);
    const rows = Math.ceil(this.games.length / 3);
    const cw = 100, ch = Math.min(82, Math.floor((H - 40) / rows)), gx = 8;
    const top = 20 + Math.max(0, Math.floor((H - 34 - ch * rows) / 2));
    const s = ch >= 66 ? 1 : 0.6;
    this.sel = this.registry.get('miniSel') || 0;
    this.cells = this.games.map((g, i) => {
      const x = gx + (i % 3) * (cw + 4), y = top + Math.floor(i / 3) * ch;
      const frame = this.add.graphics();
      const icon = this.add.graphics();
      drawIcon(icon, g.id, 20, 0);
      icon.setScale(s).setPosition(x + cw / 2 - 20 * s, y + (s < 1 ? 3 : 6 + Math.max(0, ch - 66) / 2));
      const off = g.soon || g.locked;
      if (off) icon.setAlpha(0.35);
      const ny = y + ch - 30;
      const name = addText(this, x + cw / 2, ny, g.name, off ? '#6b5f8a' : COLORS.ink).setOrigin(0.5, 0);
      const rec = addText(this, x + cw / 2, ny + 12, g.soon ? T.pronto : g.locked ? T.bloqueado : recordText(g), off ? '#6b5f8a' : COLORS.soft).setOrigin(0.5, 0);
      if (rec.width > cw - 6) rec.setScale((cw - 6) / rec.width);
      if (name.width > cw - 6) name.setScale((cw - 6) / name.width);
      return { g, x, y, w: cw, h: ch - 4, frame, name, rec };
    });
    addText(this, W / 2, H - 12, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.refresh();
  }

  refresh() {
    this.cells.forEach((c, i) => {
      const on = i === this.sel;
      c.frame.clear().fillStyle(on ? 0xffcf3f : 0x3d2c66).fillRect(c.x, c.y, c.w, c.h)
        .fillStyle(c.g.soon || c.g.locked ? 0x1a1426 : 0x14101e).fillRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      if (!c.g.soon && !c.g.locked) c.name.setColor(on ? COLORS.acc : COLORS.ink);
    });
  }

  update() {
    const n = this.games.length, d = input.dir;
    if (d) {
      if (d === 'left') this.sel = (this.sel + n - 1) % n;
      if (d === 'right') this.sel = (this.sel + 1) % n;
      if (d === 'up') this.sel = (this.sel + n - 3) % n;
      if (d === 'down') this.sel = (this.sel + 3) % n;
      sfx.cursor();
      this.refresh();
    }
    if (input.b) { this.scene.start('Mode'); return; }
    if (input.a) {
      const g = this.games[this.sel];
      this.registry.set('miniSel', this.sel);
      const go = LAUNCHERS[g.id];
      if (g.locked) { sfx.bump(); openDialog(this, [['', data.modos.minis.bloqueadoTxt]], () => input.consume()); return; }
      if (g.soon || !go) { sfx.bump(); this.cameras.main.shake(80, 0.004); return; }
      sfx.confirm();
      go(this);
    }
  }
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
  } else if (id === 'kart') {
    R(0x14101e, 6, 10, 28, 14); R(0xd93b3b, 7, 11, 26, 11); R(0xffcf3f, 14, 4, 12, 8); R(0xd93b3b, 14, 2, 12, 3);
    R(0x14101e, 4, 20, 8, 8); R(0x14101e, 28, 20, 8, 8);
  } else if (id === 'i20') {
    R(0x14101e, 2, 8, 36, 16); R(0xc8d8e8, 3, 9, 34, 13); R(0x3a4a6a, 10, 10, 18, 5); R(0xffffff, 6, 8, 2, 2); R(0xffffff, 22, 9, 3, 1);
    R(0x14101e, 6, 22, 7, 6); R(0x14101e, 27, 22, 7, 6); R(0xff8c1a, 36, 18, 3, 8); R(0xffffff, 36, 21, 3, 2);
  } else if (id === 'maraton') {
    R(0x14101e, 6, 14, 28, 10); R(0x3d6fd6, 7, 15, 26, 8); R(0xffffff, 7, 21, 26, 2); R(0xffcf3f, 24, 16, 2, 4);
    R(0x14101e, 26, 6, 2, 8); R(0xf4ead5, 14, 2, 14, 6); R(0x14101e, 15, 4, 12, 1);
  } else if (id === 'caravana') {
    R(0x555566, 0, 0, 40, 30); R(0xf4ead5, 13, 0, 1, 30); R(0xf4ead5, 26, 0, 1, 30);
    R(0x3d6fd6, 16, 1, 8, 12); R(0xd93b3b, 16, 16, 8, 12); R(0xf4f4f8, 3, 9, 8, 12);
    R(0x9ac8e8, 17, 3, 6, 3); R(0x9ac8e8, 17, 18, 6, 3); R(0x9ac8e8, 4, 11, 6, 3);
  } else if (id === 'sella') {
    R(0x2f6aa8, 0, 0, 40, 30); R(0x6fa7d8, 4, 6, 8, 1); R(0x6fa7d8, 26, 22, 8, 1);
    R(0xffcf3f, 6, 12, 28, 7); R(0x14101e, 13, 13, 4, 4); R(0x14101e, 24, 13, 4, 4); R(0x8a5a2a, 10, 6, 2, 18); R(0x8a5a2a, 28, 6, 2, 18);
  } else if (id === 'sidra') {
    R(0x2f6a2a, 6, 0, 8, 14); R(0x2f6a2a, 9, 14, 2, 3); R(0xe8d070, 7, 4, 6, 4);
    R(0xe8c050, 10, 17, 1, 6); R(0xb8d8e8, 24, 16, 10, 13); R(0xe8c050, 25, 24, 8, 4); R(0xf4e0a0, 22, 15, 2, 2); R(0xf4e0a0, 34, 14, 2, 2);
  } else if (id === 'pasapalabra') {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillStyle(i === 0 ? 0x3a9b3a : 0x3d6fd6).fillCircle(cx + Math.cos(a) * 11, y + 14 + Math.sin(a) * 11, 3); }
  }
}
