import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText } from '../../systems/dialog.js';
import { eficacia, todosTipos } from '../../systems/bichos.js';
import { av, guardar } from '../../systems/aventura.js';
import { vol, setVolume } from '../../systems/avaudio.js';
import { kbox, kt, kcursor, KC } from './kit.js';
import { bloquesVisibles, marcarLeidos } from '../../systems/grupo.js';
import { U, tx, say1, flujoExportar, flujoImportar, cargarGrupos, PARA_MAPA } from './avui.js';
import { tipoKey } from './kit.js';

// Apps nuevas del móvil de la Aventura: TIPOS (tabla de eficacias) y GRUPO (el chat con las pistas).

// la carcasa naranja del móvil a pantalla completa (como la Bichodex); devuelve el hueco de la pantalla
export function marcoMovil(scene, titulo, color = 0xd93b3b, fondo = 0xf4ead5) {
  const g = scene.add.graphics();
  g.fillStyle(0x0c0a14).fillRect(0, 0, W, H);
  g.fillStyle(0x6a1c02).fillRoundedRect(4, 2, W - 8, H - 4, 16);
  g.fillStyle(0xfc6a01).fillRoundedRect(6, 4, W - 12, H - 8, 14);
  g.fillStyle(0xd65303).fillRoundedRect(6, H - 22, W - 12, 18, { tl: 0, tr: 0, bl: 14, br: 14 });
  g.fillStyle(0x771d01).fillRoundedRect(12, 16, W - 24, H - 40, 4);
  g.fillStyle(0x5c1c01).fillRoundedRect(W / 2 - 18, 7, 36, 5, 2);
  const s = { x: 14, y: 18, w: W - 28, h: H - 44 };
  g.fillStyle(fondo).fillRect(s.x, s.y, s.w, s.h);
  g.fillStyle(color).fillRect(s.x, s.y, s.w, 18);
  addText(scene, s.x + 6, s.y + 5, titulo, '#ffffff');
  return s;
}

// cara de 16×16 sacada del fotograma de frente de la hoja de mapa de 32×32 (sprites/personajes32/<id>.png)
export function caraTex(scene, sprite) {
  const key = `cara_${sprite}`;
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.exists(`av_${sprite}`) ? scene.textures.get(`av_${sprite}`).getSourceImage() : null;
  if (!src) return null;
  const big = src.width >= 96; // hoja de 32×32 (si no, la vieja de 16×32)
  const t = scene.textures.createCanvas(key, 16, 16);
  const ctx = t.getContext();
  ctx.imageSmoothingEnabled = false;
  if (big) ctx.drawImage(src, 8, 1, 16, 16, 0, 0, 16, 16);
  else ctx.drawImage(src, 0, 0, 16, 16, 0, 0, 16, 16);
  t.refresh();
  return key;
}

// ---------- TIPOS ----------

export class AvTiposScene extends Phaser.Scene {
  constructor() { super('AvTipos'); }

  preload() { cargarGrupos(this, PARA_MAPA); }
  init(d) { this.d = d || {}; this.sel = 0; }
  create() {
    const T = U.appTipos;
    this.tipos = todosTipos();
    this.s = marcoMovil(this, T.titulo, 0x3d6fd6);
    addText(this, W / 2, H - 17, T.ayuda, '#fff6e0').setOrigin(0.5, 0);
    this.cols = 6;
    this.g = this.add.graphics();
    this.icons = this.tipos.map((t, i) => {
      const x = this.s.x + 12 + (i % this.cols) * 46, y = this.s.y + 26 + Math.floor(i / this.cols) * 26;
      return this.add.image(x + 12, y + 10, tipoKey(t)).setScale(1.25);
    });
    this.layer = this.add.container(0, 0);
    this.draw();
  }
  // icono + nombre, en filas que se parten si no caben
  chips(x0, y, lista) {
    const S = this.s;
    let x = x0;
    if (!lista.length) { this.layer.add(addText(this, x0, y + 4, U.appTipos.ninguno, '#8a6a4a')); return y + 18; }
    for (const t of lista) {
      const name = t.toUpperCase();
      const w = 20 + name.length * 8 + 8;
      if (x + w > S.x + S.w - 6) { x = x0; y += 18; }
      this.layer.add(this.add.image(x, y, tipoKey(t)).setOrigin(0));
      this.layer.add(addText(this, x + 19, y + 4, name, AV.ui.tipos[t] || '#3a2414').setStroke('#14101e', 2));
      x += w;
    }
    return y + 20;
  }
  draw() {
    const T = U.appTipos, S = this.s;
    this.layer.removeAll(true);
    const g = this.g.clear();
    this.icons.forEach((im, i) => {
      const on = i === this.sel;
      if (on) g.fillStyle(0xffcf3f).fillRoundedRect(im.x - 14, im.y - 14, 28, 28, 5);
      im.setAlpha(on ? 1 : 0.8);
    });
    const t = this.tipos[this.sel];
    const tab = AV.tipos.tabla[t] || {};
    let y = S.y + 82;
    g.fillStyle(0xe0d4b8).fillRect(S.x + 4, y - 4, S.w - 8, 18);
    this.layer.add(this.add.image(S.x + 8, y - 3, tipoKey(t)).setOrigin(0));
    this.layer.add(addText(this, S.x + 28, y + 1, t.toUpperCase(), AV.ui.tipos[t] || '#14101e').setStroke('#14101e', 2));
    y += 22;
    const secc = [
      [T.fuerte, this.tipos.filter((d) => (tab[d] ?? 1) >= 2)],
      [T.poco, this.tipos.filter((d) => (tab[d] ?? 1) > 0 && (tab[d] ?? 1) < 1)],
      [T.nada, this.tipos.filter((d) => (tab[d] ?? 1) === 0)],
      [T.leFuerte, this.tipos.filter((a) => eficacia(a, [t]) >= 2)],
    ];
    for (const [label, lista] of secc) {
      this.layer.add(addText(this, S.x + 8, y, label, '#c8501a'));
      y = this.chips(S.x + 12, y + 12, lista) + 4;
    }
  }
  close() { input.consume(); const cb = this.d.onClose; this.scene.stop(); if (cb) cb(); }
  update() {
    const d = input.dir, n = this.tipos.length, c = this.cols;
    if (d) {
      if (d === 'left') this.sel = (this.sel + n - 1) % n;
      if (d === 'right') this.sel = (this.sel + 1) % n;
      if (d === 'up' || d === 'down') this.sel = (this.sel + c) % n;
      sfx.cursor();
      this.draw();
    }
    if (input.b || input.a) this.close();
  }
}

// ---------- GRUPO (chat) ----------

export class AvGrupoScene extends Phaser.Scene {
  constructor() { super('AvGrupo'); }

  preload() { cargarGrupos(this, PARA_MAPA); }
  init(d) { this.d = d || {}; }
  create() {
    const G = U.appGrupo;
    const S = marcoMovil(this, '', 0x075e54, 0xe5ddd5);
    this.s = S;
    // cabecera: icono del grupo, nombre y miembros
    this.add.image(S.x + 12, S.y + 9, 'av_grupo_icono');
    addText(this, S.x + 24, S.y, G.titulo, '#ffffff');
    addText(this, S.x + 24, S.y + 9, G.sub, '#bfe8dc').setFontSize(6); // (2 px más arriba: se cortaba por abajo)
    addText(this, W / 2, H - 17, G.ayuda, '#fff6e0').setOrigin(0.5, 0);
    // mensajes de todos los bloques que se cumplen, el último abajo del todo
    this.cont = this.add.container(0, 0);
    const P = AV.grupo.personas;
    const bw = S.w - 40;
    let y = 0;
    const nom = av.prota.nombre;
    for (const b of bloquesVisibles()) {
      for (const [quien, texto] of b.mensajes) {
        const p = P[quien] || {};
        const t = addText(this, 0, 0, tx(texto.replace(/\{nom\}/g, nom)), '#14101e').setWordWrapWidth(bw - 14, true).setLineSpacing(3);
        const n = addText(this, 0, 0, quien, p.color || '#075e54');
        const h = 14 + t.height + 8;
        const w = Math.max(n.width, t.width) + 14;
        const bx = S.x + 26, by = y;
        const g = this.add.graphics();
        g.fillStyle(0xb8b0a0).fillRoundedRect(bx + 1, by + 1, w, h, 5);
        g.fillStyle(0xffffff).fillRoundedRect(bx, by, w, h, 5);
        g.fillTriangle(bx, by + 4, bx - 5, by, bx + 6, by);
        n.setPosition(bx + 7, by + 5);
        t.setPosition(bx + 7, by + 17);
        // cabeza del que escribe
        const cg = this.add.graphics();
        cg.fillStyle(Phaser.Display.Color.HexStringToColor(p.color || '#075e54').color).fillCircle(S.x + 13, by + 9, 10);
        cg.fillStyle(0xfff6e0).fillCircle(S.x + 13, by + 9, 8);
        this.cont.add([g, n, t, cg]);
        const k = p.sprite ? caraTex(this, p.sprite) : 'av_grupo_icono';
        if (k) this.cont.add(this.add.image(S.x + 13, by + 9, k));
        y += h + 6;
      }
      y += 6;
    }
    this.total = y;
    this.areaY = S.y + 24;
    this.areaH = S.h - 28;
    const m = this.make.graphics({ add: false }).fillRect(S.x, this.areaY, S.w, this.areaH);
    this.cont.setMask(m.createGeometryMask());
    this.max = Math.max(0, this.total - this.areaH);
    this.off = this.max; // abajo del todo: lo último
    this.place();
    marcarLeidos();
    this.d.onRead?.();
  }
  // si caben todos, pegados abajo; si no, desplazados 'off' píxeles
  place() { this.cont.setY(this.total < this.areaH ? this.areaY + this.areaH - this.total : this.areaY - this.off); }
  close() { input.consume(); const cb = this.d.onClose; this.scene.stop(); if (cb) cb(); }
  update(time, delta) {
    const dir = input.heldDir();
    if (dir === 'up' || dir === 'down') {
      this.off = Phaser.Math.Clamp(this.off + (dir === 'up' ? -1 : 1) * delta * 0.25, 0, this.max);
      this.place();
    }
    if (input.b || input.a) this.close();
  }
}

// iconos de las apps nuevas (no hay en el kit): se pintan una vez
export function iconosApps(scene) {
  const mk = (key, w, h, fn) => { if (scene.textures.exists(key)) return; const g = scene.make.graphics({ add: false }); fn(g); g.generateTexture(key, w, h); g.destroy(); };
  mk('av_app_tipos', 24, 24, (g) => {
    g.fillStyle(0x14101e).fillRoundedRect(0, 0, 24, 24, 5);
    const c = [0xe86a2c, 0x3d8fe0, 0x4fb04a, 0xe8c23a];
    c.forEach((col, i) => g.fillStyle(col).fillRoundedRect(2 + (i % 2) * 11, 2 + Math.floor(i / 2) * 11, 9, 9, 2));
  });
  mk('av_app_grupo', 24, 24, (g) => {
    g.fillStyle(0x14101e).fillRoundedRect(0, 0, 24, 24, 5);
    g.fillStyle(0x25d366).fillRoundedRect(1, 1, 22, 22, 4);
    g.fillStyle(0xffffff).fillRoundedRect(4, 5, 16, 11, 4);
    g.fillTriangle(6, 15, 6, 20, 11, 15);
    g.fillStyle(0x25d366).fillCircle(8, 10, 1.5).fillCircle(12, 10, 1.5).fillCircle(16, 10, 1.5);
  });
  mk('av_grupo_icono', 16, 16, (g) => {
    g.fillStyle(0xfff6e0).fillCircle(8, 8, 8);
    g.fillStyle(0xe8701e).fillCircle(5, 7, 3).fillCircle(11, 7, 3);
    g.fillStyle(0x3d6fd6).fillCircle(8, 10, 3.5);
    g.fillStyle(0x075e54).fillRect(2, 13, 12, 2);
  });
  // el Tupper de la iaia: táper con la tapa azul y lentejas dentro
  mk('av_tupper', 32, 32, (g) => {
    g.fillStyle(0x14101e).fillRoundedRect(3, 9, 26, 19, 3);
    g.fillStyle(0xe8eef2).fillRoundedRect(4, 12, 24, 15, 2);
    g.fillStyle(0x9a5a2a).fillRect(6, 16, 20, 9);
    g.fillStyle(0x6a3a1a).fillRect(8, 18, 2, 2).fillRect(13, 20, 2, 2).fillRect(19, 17, 2, 2).fillRect(22, 21, 2, 2).fillRect(10, 22, 2, 2);
    g.fillStyle(0x14101e).fillRoundedRect(2, 6, 28, 7, 2);
    g.fillStyle(0x3d8fe0).fillRoundedRect(3, 7, 26, 5, 2);
    g.fillStyle(0x8ac4ff).fillRect(5, 8, 22, 1);
    g.fillStyle(0xffffff, 0.6).fillRect(5, 14, 2, 10);
  });
  // la carpa de la explanada de la falla (Ruta 2): lona a rayas naranjas y blancas sobre cuatro palos
  mk('av_carpa', 96, 64, (g) => {
    g.fillStyle(0x14101e).fillRect(6, 22, 3, 42).fillRect(87, 22, 3, 42).fillRect(30, 26, 2, 38).fillRect(64, 26, 2, 38);
    g.fillStyle(0x8a6a4a).fillRect(7, 22, 1, 42).fillRect(88, 22, 1, 42);
    g.fillStyle(0x14101e).fillTriangle(0, 24, 48, 0, 96, 24).fillRect(0, 22, 96, 8);
    for (let i = 0; i < 8; i++) {
      g.fillStyle(i % 2 ? 0xfbeed0 : 0xe8701e);
      const x0 = i * 12;
      g.fillTriangle(48, 2, x0 + 1, 24, x0 + 12, 24);
      g.fillRect(x0 + 1, 23, 11, 5);
    }
    for (let i = 0; i < 8; i++) { g.fillStyle(i % 2 ? 0xe8701e : 0xfbeed0).fillCircle(i * 12 + 6, 28, 5); }
    g.fillStyle(0x000000, 0.18).fillRect(9, 33, 78, 31);
  });
  // estrellita de los brillantes (7×7)
  mk('av_estrella', 7, 7, (g) => {
    g.fillStyle(0x7a4a00).fillRect(3, 0, 1, 7).fillRect(0, 3, 7, 1).fillRect(2, 2, 3, 3);
    g.fillStyle(0xffd84a).fillRect(3, 1, 1, 5).fillRect(1, 3, 5, 1).fillRect(3, 3, 1, 1);
    g.fillStyle(0xffffff).fillRect(3, 2, 1, 1);
  });
  // globo rojo de "sin leer"
  mk('av_globo', 9, 9, (g) => { g.fillStyle(0xffffff).fillCircle(4.5, 4.5, 4.5); g.fillStyle(0xe53935).fillCircle(4.5, 4.5, 3.5); });
}


// ---------- OPCIONES ----------
// modo fácil, velocidad del texto, volumen de música y efectos, exportar e importar la partida

export class AvOpcionesScene extends Phaser.Scene {
  constructor() { super('AvOpciones'); }

  preload() { cargarGrupos(this, PARA_MAPA); }
  init(d) { this.d = d || {}; this.sel = 0; this.busy = false; }
  create() {
    const O = U.opciones;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, 8, 6, O.titulo, '#ffcf3f');
    this.filas = ['facil', 'texto', 'ritmo', 'flecha', 'musica', 'efectos', 'exportar', 'importar', 'volver'];
    this.objs = [];
    this.g = this.add.graphics();
    this.ayuda = kbox(this, 4, H - 70, W - 8, 48);
    this.ayudaT = kt(this, 16, H - 58, '', KC.soft).setWordWrapWidth(W - 32, true);
    addText(this, W / 2, H - 14, O.ayuda, '#b8a8d8').setOrigin(0.5, 0);
    this.draw();
  }
  valor(k) {
    const O = U.opciones;
    if (k === 'facil') return av.facil ? O.si : O.no;
    if (k === 'texto') return O.velocidades[av.opciones?.texto || 'rapida'];
    if (k === 'ritmo') return av.opciones?.ritmoAmplio ? O.si : O.no;
    if (k === 'flecha') return av.opciones?.sinFlecha ? O.no : O.si;
    return null;
  }
  draw() {
    const O = U.opciones;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const g = this.g.clear();
    const keep = (o) => { this.objs.push(o); return o; };
    const rh = Math.min(20, Math.floor((H - 70 - 36) / this.filas.length)); // filas más juntas en pantallas bajas
    keep(kbox(this, 4, 20, W - 8, this.filas.length * rh + 14));
    this.filas.forEach((k, i) => {
      const y = 30 + i * rh, on = i === this.sel;
      if (on) keep(kcursor(this, 12, y - 2));
      keep(kt(this, 30, y, O[k], on ? KC.acc : KC.ink));
      const v = this.valor(k);
      if (v) keep(kt(this, W - 20, y, `◀ ${v} ▶`, on ? KC.acc : KC.soft).setOrigin(1, 0));
      if (k === 'musica' || k === 'efectos') {
        const f = vol[k];
        g.setDepth(5);
        g.fillStyle(0x3a2414).fillRect(W - 132, y + 1, 92, 6);
        g.fillStyle(0xc8b898).fillRect(W - 131, y + 2, 90, 4);
        g.fillStyle(k === 'musica' ? 0xe8701e : 0x3d8fe0).fillRect(W - 131, y + 2, Math.round(90 * f), 4);
        keep(kt(this, W - 18, y, `${Math.round(f * 10)}`, on ? KC.acc : KC.soft).setOrigin(1, 0));
      }
    });
    const k = this.filas[this.sel];
    const ay = { facil: O.ayudaFacil, texto: O.ayudaTexto, ritmo: O.ayudaRitmo, flecha: O.ayudaFlecha, musica: O.ayudaVolumen, efectos: O.ayudaVolumen, exportar: O.ayudaPartida, importar: O.ayudaPartida }[k] || '';
    this.ayudaT.setText(ay);
  }
  cambia(dir) {
    const k = this.filas[this.sel];
    if (k === 'facil') { av.facil = !av.facil; guardar(); }
    else if (k === 'texto') {
      const v = ['lenta', 'normal', 'rapida'];
      const i = v.indexOf(av.opciones?.texto || 'rapida');
      av.opciones ||= {};
      av.opciones.texto = v[(i + dir + 3) % 3];
      guardar();
    } else if (k === 'ritmo') { av.opciones ||= {}; av.opciones.ritmoAmplio = !av.opciones.ritmoAmplio; guardar(); }
    else if (k === 'flecha') { av.opciones ||= {}; av.opciones.sinFlecha = !av.opciones.sinFlecha; guardar(); }
    else if (k === 'musica' || k === 'efectos') setVolume(k, vol[k] + dir * 0.1);
    else return;
    sfx.cursor();
    this.draw();
  }
  async pick() {
    const k = this.filas[this.sel];
    if (k === 'volver') { this.close(); return; }
    if (k === 'exportar') { this.busy = true; guardar(); await flujoExportar(this); this.busy = false; return; }
    if (k === 'importar') {
      this.busy = true;
      if (await flujoImportar(this, true)) { this.close('importada'); return; }
      this.busy = false;
      return;
    }
    this.cambia(1);
  }
  close(r) { input.consume(); const cb = this.d.onClose; this.scene.stop(); if (cb) cb(r); }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? this.filas.length - 1 : 1)) % this.filas.length; sfx.cursor(); this.draw(); }
    if (d === 'left' || d === 'right') this.cambia(d === 'left' ? -1 : 1);
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}
