import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, addBox, COLORS } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';
import { capitulos, capEstado, capProgreso, historia, newRun } from '../../systems/historia.js';
import { drawStar } from './hui.js';

// Mapa de España del modo HISTORIA (docs/historia.md, sección 1): chinchetas con nombre, fecha, quién fue
// y estado (bloqueado, disponible o completado con sus estrellas). Breslavia, fuera del mapa, con un avión.

// contorno de España, Portugal y Baleares (lon, lat), a ojo
const SPAIN = [[-9.3, 43.0], [-8.0, 43.7], [-7.0, 43.55], [-5.8, 43.6], [-4.5, 43.42], [-3.0, 43.45], [-1.8, 43.4], [-1.4, 43.25], [0.0, 42.7], [1.5, 42.5], [3.2, 42.4],
  [3.2, 41.9], [2.2, 41.4], [1.0, 41.05], [0.8, 40.7], [0.0, 40.0], [-0.3, 39.4], [0.2, 38.8], [-0.5, 38.3], [-0.8, 37.6], [-1.6, 37.3], [-2.1, 36.7], [-3.5, 36.7], [-4.5, 36.6],
  [-5.3, 36.05], [-6.0, 36.4], [-6.4, 36.8], [-7.4, 37.2], [-7.5, 37.6], [-7.0, 38.2], [-7.3, 38.8], [-7.0, 39.6], [-6.9, 40.3], [-6.8, 41.0], [-8.2, 41.9], [-8.8, 42.0]];
const PORTUGAL = [[-8.8, 42.0], [-8.2, 41.9], [-6.8, 41.0], [-6.9, 40.3], [-7.0, 39.6], [-7.3, 38.8], [-7.0, 38.2], [-7.5, 37.6], [-7.4, 37.2], [-8.9, 37.0], [-8.8, 38.7], [-9.5, 38.8], [-8.9, 40.2]];
const ISLAS = [[[2.35, 39.6], [3.1, 39.95], [3.45, 39.7], [3.1, 39.3], [2.6, 39.4]], [[3.8, 40.0], [4.3, 40.05], [4.3, 39.85], [3.85, 39.9]], [[1.2, 39.0], [1.6, 39.1], [1.6, 38.85], [1.3, 38.85]]];
const FRANCE = [[-1.4, 43.25], [0.0, 42.7], [1.5, 42.5], [3.2, 42.4], [3.3, 43.9], [-1.6, 43.9]];
const LON0 = -9.7, LAT1 = 44.0, LONW = 14.2, LATH = 8.2, KX = 0.77;

export default class HubScene extends Phaser.Scene {
  constructor() { super('Hub'); }

  // directo: id de un capítulo al que se entra nada más llegar (el avión de la Aventura, desde el aeropuerto de Manises)
  init(data) { this.directo = data?.directo || null; }

  create() {
    // de vuelta de un viaje que empezó en el aeropuerto de la Aventura: se vuelve allí
    if (this.registry.get('hubDesde') === 'aeropuerto' && !this.directo) { this.volverAventura(); return; }
    document.body.classList.remove('av'); // fuera de la Aventura, los botones táctiles de siempre
    this.busy = false; // la escena se reutiliza: al volver del capítulo no queda nada a medias
    const U = data.historia.ui.hub;
    this.U = U;
    this.cameras.main.setBackgroundColor('#1d4a78');
    addText(this, W / 2, 5, U.titulo, COLORS.acc).setOrigin(0.5, 0);
    // el mapa: lo que quepa entre el título y el panel de abajo
    const panelH = 76;
    const availH = H - 18 - panelH - 14;
    const s = Math.min((W - 10) / (LONW * KX), availH / LATH);
    this.mw = Math.round(LONW * KX * s); this.mh = Math.round(LATH * s);
    this.mx = Math.round((W - this.mw) / 2); this.my = 17 + Math.round((availH - this.mh) / 2);
    this.s = s;
    this.drawMap();
    this.caps = capitulos();
    this.items = [...this.caps.map((c, i) => ({ c, i })), { fuera: true }];
    this.pins = this.add.graphics().setDepth(5);
    this.labels = this.items.map(() => addText(this, 0, 0, '', COLORS.ink).setDepth(6).setVisible(false));
    // Marxalenes, casa
    const C = data.historia.capitulos.casa;
    const [hx, hy] = this.proj(C.lon, C.lat);
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x14101e).fillRect(hx - 4, hy - 3, 8, 7);
    g.fillStyle(0xf4ead5).fillRect(hx - 3, hy - 1, 6, 4).fillTriangle(hx - 5, hy - 1, hx + 5, hy - 1, hx, hy - 6);
    g.fillStyle(0xd93b3b).fillTriangle(hx - 4, hy - 1, hx + 4, hy - 1, hx, hy - 5);
    // panel de abajo
    this.panelY = H - panelH - 12;
    addBox(this, 4, this.panelY, W - 8, panelH).setDepth(10);
    this.pName = addText(this, 12, this.panelY + 8, '', COLORS.acc).setDepth(11);
    this.pState = addText(this, W - 12, this.panelY + 8, '', COLORS.soft).setOrigin(1, 0).setDepth(11);
    this.pDate = addText(this, 12, this.panelY + 21, '', COLORS.soft).setDepth(11);
    this.pWho = addText(this, 12, this.panelY + 34, '', COLORS.ink).setDepth(11).setWordWrapWidth(W - 28, true);
    this.stars = this.add.graphics().setDepth(11);
    addText(this, W / 2, H - 11, U.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.sel = Math.min(this.registry.get('hubSel') || 0, this.items.length - 1);
    if (this.directo) {
      const k = this.items.findIndex((it) => it.c?.id === this.directo);
      if (k >= 0) this.sel = k;
    }
    this.refresh();
    if (this.directo) { this.directo = null; this.enter(); }
  }

  volverAventura() {
    const vuelo = this.registry.get('hubDesde') === 'aeropuerto';
    this.registry.remove('hubDesde');
    if (vuelo) this.registry.set('vueltaViaje', true);
    this.scene.start('AvTitle', { volver: true });
  }

  proj(lon, lat) { return [Math.round(this.mx + (lon - LON0) * KX * this.s), Math.round(this.my + (LAT1 - lat) * this.s)]; }

  // España en pixel art: se pinta a media resolución en un canvas y se escala sin suavizar
  drawMap() {
    const key = `hubmap_${this.mw}x${this.mh}`;
    if (!this.textures.exists(key)) {
      const w = Math.ceil(this.mw / 2), h = Math.ceil(this.mh / 2);
      const tex = this.textures.createCanvas(key, w, h);
      const ctx = tex.getContext();
      const pt = ([lon, lat]) => [((lon - LON0) * KX * this.s) / 2, ((LAT1 - lat) * this.s) / 2];
      const poly = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = pt(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };
      poly(FRANCE, '#5a6a5a');
      poly(PORTUGAL, '#7c8a6a');
      poly(SPAIN, '#d8b46a');
      ISLAS.forEach((p) => poly(p, '#d8b46a'));
      // sin medios tonos: cada píxel es tierra o mar
      const img = ctx.getImageData(0, 0, w, h);
      for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
      // un poco de textura en la tierra
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4;
        if (img.data[k + 3] && (x * 7 + y * 13) % 23 === 0) { img.data[k] -= 22; img.data[k + 1] -= 22; img.data[k + 2] -= 12; }
      }
      ctx.putImageData(img, 0, 0);
      tex.refresh();
    }
    // olas
    const sea = this.add.graphics();
    for (let y = 22; y < H - 80; y += 12) for (let x = (y % 24) / 2; x < W; x += 24) sea.fillStyle(0x2a5f94).fillRect(x, y, 6, 1);
    this.add.image(this.mx, this.my, key).setOrigin(0).setScale(2);
  }

  pinPos(it) {
    if (it.fuera) return [W - 22, this.my + 12];
    return this.proj(it.c.lon, it.c.lat);
  }

  refresh() {
    const U = this.U;
    const g = this.pins.clear();
    // las chinchetas de la costa de Valencia van muy juntas: la cabeza se saca al mar con una línea
    const valencia = this.items.filter((it) => !it.fuera && it.c.lon > -1.5 && it.c.lat < 40).sort((a, b) => b.c.lat - a.c.lat);
    this.items.forEach((it, i) => {
      const on = i === this.sel;
      const [x, y] = this.pinPos(it);
      if (it.fuera) {
        // el avión
        g.fillStyle(on ? 0xffcf3f : 0xf4ead5);
        g.fillRect(x - 7, y - 1, 14, 3).fillRect(x - 2, y - 6, 4, 13).fillRect(x + 4, y - 3, 2, 7);
        g.fillStyle(0x14101e).fillRect(x - 8, y, 1, 1);
        this.labels[i].setText(data.historia.capitulos.fuera.nombre).setPosition(W - 4, y + 9).setOrigin(1, 0).setVisible(true).setColor(on ? COLORS.acc : COLORS.soft);
        return;
      }
      const st = capEstado(it.i);
      let hx = x, hy = y;
      const vi = valencia.indexOf(it);
      if (vi >= 0) { hx = x + 22 + (vi % 2) * 14; hy = this.my + this.mh * 0.47 + vi * 13; g.lineStyle(1, 0x14101e, 0.8).lineBetween(x, y, hx, hy); }
      const col = st === 'bloqueado' ? 0x8a8a9a : st === 'completado' ? 0x5ad45a : 0xd93b3b;
      g.fillStyle(0x14101e).fillCircle(x, y, 2);
      if (on) g.fillStyle(0xffcf3f).fillCircle(hx, hy - 1, 7);
      g.fillStyle(0x14101e).fillCircle(hx, hy - 1, 5);
      g.fillStyle(col).fillCircle(hx, hy - 1, 4);
      g.fillStyle(0xffffff, 0.7).fillRect(hx - 2, hy - 3, 1, 1);
      if (st === 'bloqueado') { g.fillStyle(0x14101e).fillRect(hx - 2, hy - 2, 4, 3); g.lineStyle(1, 0x14101e).strokeRect(hx - 1.5, hy - 4.5, 3, 3); }
      this.labels[i].setVisible(false);
    });
    const it = this.items[this.sel];
    this.stars.clear();
    if (it.fuera) {
      const F = data.historia.capitulos.fuera;
      this.pName.setText(F.nombre); this.pState.setText(F.texto); this.pDate.setText(''); this.pWho.setText('');
      return;
    }
    const c = it.c;
    const st = capEstado(it.i);
    this.pName.setText(c.nombre.toUpperCase());
    this.pState.setText(!c.listo && st !== 'bloqueado' ? U.pronto : U[st]).setColor(st === 'completado' ? '#5ad45a' : st === 'bloqueado' ? '#8a8a9a' : COLORS.acc);
    this.pDate.setText(c.fecha || '');
    const who = c.quien.length ? fmt(U.fueron, { x: c.quien.map(charName).join(', ') }) + (c.acompanan?.length ? `. ${fmt(U.acompanan, { x: c.acompanan.map(charName).join(' y ') })}` : '') : U.sinQuien;
    this.pWho.setText(who);
    const p = capProgreso(c.id);
    if (p?.done) for (let k = 0; k < 3; k++) drawStar(this.stars, W - 50 + k * 14, this.panelY + 26, k < p.stars);
  }

  update() {
    if (this.busy) return;
    const d = input.dir;
    const n = this.items.length;
    if (d === 'left' || d === 'up') { this.sel = (this.sel + n - 1) % n; sfx.cursor(); this.refresh(); }
    if (d === 'right' || d === 'down') { this.sel = (this.sel + 1) % n; sfx.cursor(); this.refresh(); }
    if (input.b) {
      sfx.page();
      // si se ha venido desde el avión de la Aventura, se vuelve allí
      if (this.registry.get('hubDesde')) { this.volverAventura(); return; }
      this.scene.start('Mode');
      return;
    }
    if (input.a) this.enter();
  }

  enter() {
    const U = this.U;
    const it = this.items[this.sel];
    this.registry.set('hubSel', this.sel);
    if (it.fuera) { sfx.bump(); return; }
    const st = capEstado(it.i);
    if (st === 'bloqueado') { sfx.bump(); this.say([['', U.candado]]); return; }
    if (!it.c.listo) { sfx.bump(); this.say([['', U.nadaAun]]); return; }
    sfx.confirm();
    const run = historia.run;
    if (run && run.cap === it.c.id) {
      const dia = data.historia[it.c.id].dias[run.day];
      const name = dia.n === 'viaje' ? data.historia.ui.dia.viaje : fmt(data.historia.ui.dia.titulo, { n: dia.n });
      this.say([['', it.c.nombre]], (ci) => {
        if (ci === 0) this.scene.start('Chapter', { run });
        else if (ci === 1) this.pickAndStart(it.c);
      }, [fmt(U.seguir, { d: name.toLowerCase().replace('día', 'Día') }), U.empezar, U.volver]);
      return;
    }
    if (st === 'completado') {
      this.say([['', it.c.nombre]], (ci) => { if (ci === 0) this.pickAndStart(it.c); }, [U.repetir, U.volver]);
      return;
    }
    this.pickAndStart(it.c);
  }

  say(pages, cb, choices) {
    this.busy = true;
    openDialog(this, pages, (ci) => { this.busy = false; input.consume(); if (cb) cb(ci); }, choices);
  }

  pickAndStart(c) {
    this.busy = true;
    const all = data.characters.order;
    this.scene.launch('Pick', {
      title: data.historia.ui.elige,
      only: c.quien.filter((id) => all.includes(id)),
      onDone: (me) => { this.scene.start('Chapter', { run: newRun(c.id, me) }); },
      onBack: () => { this.busy = false; },
    });
    this.scene.bringToTop('Pick');
  }
}
