import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, addBox, drawBox, COLORS, drawCoin } from '../../systems/dialog.js';
import { especie, ataque, maxPs, vivo, nombreDe, statsDe, expDeNivel, curar, habilidad } from '../../systems/bichos.js';
import { av, guardar, quitaObjeto, addObjeto } from '../../systems/aventura.js';
import { U, tx, drawHp, hpColor, say1, typeChip, flujoExportar, flujoImportar } from './avui.js';
import { KC, kbox, kt, kcursor, kbar, tipoKey, MEDALLAS } from './kit.js';

// Menús de la Aventura que se abren encima del mapa o del combate: pausa, equipo, mochila, tienda (estanco),
// Trastero (el PC del centro) y la elección del inicial en el casal. Todos reciben onClose(resultado).

// Escena base: lista con cursor que se mueve con la cruceta. Las hijas pintan sus filas en draw().
class AvList extends Phaser.Scene {
  init(data) { this.data_ = data || {}; this.sel = 0; this.closing = false; }
  close(r) {
    if (this.closing) return;
    this.closing = true;
    input.consume();
    const cb = this.data_.onClose;
    this.scene.stop();
    if (cb) cb(r);
  }
  move(n, len, wrap = true) {
    if (!len) return;
    this.sel = wrap ? (this.sel + n + len) % len : Phaser.Math.Clamp(this.sel + n, 0, len - 1);
    sfx.cursor();
    this.draw();
  }
}

// ---------- pausa ----------

export class AvPauseScene extends AvList {
  constructor() { super('AvPause'); }
  create() {
    const M = U.menu;
    this.opts = Object.entries(M.opciones).map(([i, t]) => ({ t, i })).filter(({ i }) => i !== 'movil' || av.flags.bitxodex);
    const w = 150, h = 16 + this.opts.length * 18;
    this.x0 = W - w - 4; this.y0 = 4;
    addBox(this, this.x0, this.y0, w, h);
    this.items = this.opts.map((o, k) => addText(this, this.x0 + 18, this.y0 + 10 + k * 18, o.t));
    this.cursor = addText(this, this.x0 + 7, 0, '▶', COLORS.acc);
    // plata y medallas
    const g = addBox(this, this.x0, this.y0 + h + 2, w, 34);
    drawCoin(g, this.x0 + 10, this.y0 + h + 12);
    addText(this, this.x0 + 22, this.y0 + h + 11, tx(M.plata, { n: av.plata }));
    addText(this, this.x0 + 10, this.y0 + h + 22, tx(M.medallas, { n: av.medallas.length }), COLORS.soft);
    addText(this, W / 2, H - 12, M.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  draw() {
    this.items.forEach((t, k) => t.setColor(k === this.sel ? COLORS.acc : COLORS.ink));
    this.cursor.setY(this.y0 + 10 + this.sel * 18);
  }
  sub(key, data) {
    this.busy = true;
    this.scene.launch(key, { ...data, onClose: () => { this.busy = false; } });
    this.scene.bringToTop(key);
  }
  async pick() {
    const M = U.menu;
    const i = this.opts[this.sel].i;
    if (i === 'bichos') this.sub('AvParty', { modo: 'ver' });
    if (i === 'mochila') this.sub('AvBag', { modo: 'menu' });
    if (i === 'movil') this.sub('AvDex', {});
    if (i === 'guardar') { this.busy = true; await say1(this, guardar() ? M.guardado : M.noGuardado); this.busy = false; }
    if (i === 'opciones') {
      // Exportar / Importar partida
      const P = U.partida;
      this.busy = true;
      const r = await say1(this, P.titulo, {}, [P.exportar, P.importar, P.volver]);
      if (r === 0) { guardar(); await flujoExportar(this); }
      if (r === 1 && await flujoImportar(this, true)) {
        // la partida nueva: el mapa se vuelve a montar donde estaba guardada
        this.scene.stop('AvWorld');
        this.scene.stop();
        this.scene.start('AvWorld', { cargada: true });
        return;
      }
      this.busy = false;
    }
    if (i === 'viajes') {
      this.busy = true;
      const r = await say1(this, M.viajes, {}, [M.viajesSi, M.viajesNo]);
      this.busy = false;
      if (r === 0) { guardar(); this.game.registry.set('hubDesde', 'aventura'); this.scene.stop('AvWorld'); this.scene.start('Hub'); }
    }
    if (i === 'salir') {
      this.busy = true;
      const r = await say1(this, M.salir, {}, [M.salirSi, M.salirNo]);
      this.busy = false;
      if (r === 0) { guardar(); this.scene.stop('AvWorld'); this.scene.start('AvTitle'); }
    }
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.opts.length);
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- equipo ----------
// modo: 'ver' (desde el menú: ficha y cambiar el orden), 'cambio' (en combate: quién sale), 'usar' (mochila: en quién)

export class AvPartyScene extends AvList {
  constructor() { super('AvParty'); }
  create() {
    this.d = this.data_;
    this.cameras.main.setBackgroundColor('rgba(20,16,30,0.96)');
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, 8, 6, U.equipo.titulo, COLORS.acc);
    this.rowH = Math.min(44, Math.floor((H - 40) / 6));
    this.g = this.add.graphics();
    this.rows = [];
    this.moving = null;
    this.helpT = addText(this, W / 2, H - 12, U.equipo.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.title2 = addText(this, W - 8, 6, '', COLORS.soft).setOrigin(1, 0);
    if (this.d.modo === 'cambio') this.title2.setText(U.equipo.cambiaA);
    if (this.d.modo === 'usar') this.title2.setText(U.mochila.usarEn);
    this.draw();
  }
  draw() {
    this.rows.forEach((o) => o.destroy());
    this.rows = [];
    const g = this.g.clear();
    av.equipo.forEach((m, i) => {
      const y = 20 + i * this.rowH, on = i === this.sel, mv = this.moving === i;
      g.fillStyle(0x14101e).fillRect(4, y, W - 8, this.rowH - 3);
      g.fillStyle(mv ? 0x5a3a2a : on ? 0x3a2a62 : 0x2b1f4a).fillRect(5, y + 1, W - 10, this.rowH - 5);
      if (on) g.fillStyle(0xffcf3f).fillRect(5, y + 1, 2, this.rowH - 5);
      const ic = this.add.image(24, y + this.rowH / 2 - 1, `b_icono_${m.id}`).setAlpha(vivo(m) ? 1 : 0.4);
      const n = addText(this, 44, y + 5, nombreDe(m), on ? COLORS.acc : COLORS.ink);
      const lv = addText(this, 150, y + 5, tx(U.equipo.nivel, { n: m.nivel }), COLORS.soft);
      const ps = addText(this, W - 12, y + 5, tx(U.equipo.ps, { n: m.ps, m: maxPs(m) }), COLORS.ink).setOrigin(1, 0);
      drawHp(g, 44, y + 19, W - 60, m.ps / maxPs(m));
      const st = addText(this, 200, y + 5, m.estado ? U.estados[m.estado] : '', '#ff8a6a');
      this.rows.push(ic, n, lv, ps, st);
    });
    const y = 20 + av.equipo.length * this.rowH;
    if (this.d.modo !== 'cambio' || !this.d.forzado) {
      const t = addText(this, 16, y + 4, U.equipo.opciones[2], this.sel === av.equipo.length ? COLORS.acc : COLORS.soft);
      this.rows.push(t);
    }
  }
  get len() { return av.equipo.length + (this.d.modo === 'cambio' && this.d.forzado ? 0 : 1); }
  async pick() {
    if (this.sel >= av.equipo.length) { this.close(null); return; }
    const m = av.equipo[this.sel];
    if (this.d.modo === 'cambio') {
      if (!vivo(m)) { this.busy = true; await say1(this, tx(U.equipo.debil, { x: nombreDe(m) })); this.busy = false; return; }
      if (this.sel === this.d.actual) { this.busy = true; await say1(this, tx(U.equipo.yaFuera, { x: nombreDe(m) })); this.busy = false; return; }
      this.close(this.sel);
      return;
    }
    if (this.d.modo === 'usar') { this.close(this.sel); return; }
    if (this.moving != null) {
      const a = this.moving;
      [av.equipo[a], av.equipo[this.sel]] = [av.equipo[this.sel], av.equipo[a]];
      this.moving = null;
      sfx.confirm();
      this.draw();
      return;
    }
    this.busy = true;
    const r = await say1(this, nombreDe(m), {}, U.equipo.opciones);
    this.busy = false;
    if (r === 0) { this.busy = true; this.scene.launch('AvFicha', { i: this.sel, onClose: () => { this.busy = false; } }); this.scene.bringToTop('AvFicha'); }
    if (r === 1) { this.moving = this.sel; this.draw(); }
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.len);
    if (input.b && !(this.d.modo === 'cambio' && this.d.forzado)) { if (this.moving != null) { this.moving = null; this.draw(); input.consume(); return; } this.close(null); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ficha de un bicho: sprite, tipos, estadísticas y ataques
export class AvFichaScene extends AvList {
  constructor() { super('AvFicha'); }
  create() {
    this.i = this.data_.i;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    this.objs = [];
    this.g = this.add.graphics();
    this.draw();
  }
  draw() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const m = av.equipo[this.i], e = especie(m.id), g = this.g.clear();
    const keep = (o) => { this.objs.push(o); return o; };
    const T = (x, y, s, c = KC.ink) => keep(kt(this, x, y, s, c));
    // 1: el bicho, tipos, PS y experiencia
    keep(kbox(this, 4, 4, W - 8, 118));
    keep(this.add.image(60, 114, `b_frente_${m.id}`).setOrigin(0.5, 1));
    T(118, 17, nombreDe(m), KC.acc);
    T(118, 29, `${e.nombre} · ${tx(U.equipo.nivel, { n: m.nivel })}`, KC.soft);
    let x = 118;
    e.tipos.forEach((t) => { x += typeChip(this, x, 45, t, keep); });
    T(118, 60, tx(U.equipo.ps, { n: m.ps, m: maxPs(m) }));
    const f = m.ps / maxPs(m);
    kbar(g, 118, 72, 180, 4, f, hpColor(f));
    const b = expDeNivel(m.nivel + 1);
    T(118, 82, tx(U.equipo.exp, { n: m.exp, m: b - m.exp }), KC.soft);
    if (m.mote) T(118, 96, tx(U.equipo.mote, { x: m.mote }), KC.soft);
    if (m.estado && this.textures.exists(`est_${m.estado}`)) keep(this.add.image(W - 44, 14, `est_${m.estado}`).setOrigin(0));
    // 2: estadísticas y habilidad
    keep(kbox(this, 4, 124, W - 8, 88));
    const st = statsDe(m.id, m.nivel);
    ['ataque', 'defensa', 'especial', 'velocidad'].forEach((k, j) => {
      T(18 + (j % 2) * 146, 137 + Math.floor(j / 2) * 14, `${U.equipo.stats[j]} ${st[k]}`);
    });
    const hab = AV.habilidades.habilidades[habilidad(m)];
    T(18, 167, tx(U.equipo.habilidad, { x: hab.nombre }), KC.blue);
    T(18, 179, hab.texto, KC.soft).setWordWrapWidth(W - 36, true);
    // 3: ataques, con el icono de su tipo
    keep(kbox(this, 4, 214, W - 8, Math.min(H - 232, 94)));
    T(18, 226, U.equipo.ataques, KC.acc);
    m.ataques.forEach((x2, j) => {
      const at = ataque(x2.id), y = 242 + j * 15;
      keep(this.add.image(16, y - 4, tipoKey(at.tipo)).setOrigin(0));
      T(36, y, at.nombre);
      T(W - 18, y, tx(U.combate.pp, { n: x2.pp, m: at.pp }), KC.soft).setOrigin(1, 0);
    });
    keep(addText(this, W / 2, H - 13, '▲▼   B', COLORS.soft).setOrigin(0.5, 0));
  }
  update() {
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.i = (this.i + (d === 'up' ? -1 : 1) + av.equipo.length) % av.equipo.length; sfx.cursor(); this.draw(); }
    if (input.a || input.b) this.close();
  }
}

// ---------- mochila ----------
// modo 'menu' (curar fuera del combate) o 'combate' (devuelve { id, en })

export class AvBagScene extends AvList {
  constructor() { super('AvBag'); }
  create() {
    this.d = this.data_;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, 8, 6, U.mochila.titulo, COLORS.acc);
    this.g = this.add.graphics();
    this.objs = [];
    addText(this, W / 2, H - 12, U.mochila.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  get items() { return Object.keys(AV.reglas.objetos).filter((k) => av.bolsa[k] > 0); }
  draw() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const g = this.g.clear();
    const list = this.items;
    if (!list.length) { this.objs.push(addText(this, 16, 30, U.mochila.vacia, COLORS.soft)); return; }
    list.forEach((k, i) => {
      const y = 22 + i * 26, on = i === this.sel;
      g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(4, y, W - 8, 24);
      this.objs.push(this.add.image(20, y + 12, AV.reglas.objetos[k].icono).setScale(0.6));
      this.objs.push(addText(this, 40, y + 8, U.objetos[k].nombre, on ? COLORS.acc : COLORS.ink));
      this.objs.push(addText(this, W - 12, y + 8, `×${av.bolsa[k]}`, COLORS.ink).setOrigin(1, 0));
    });
    const k = list[this.sel];
    if (k) {
      const y = H - 52;
      drawBox(g, 4, y, W - 8, 36);
      this.objs.push(addText(this, 12, y + 9, U.objetos[k].texto, COLORS.ink).setWordWrapWidth(W - 24, true));
    }
  }
  async pick() {
    const k = this.items[this.sel];
    if (!k) return;
    const O = AV.reglas.objetos[k];
    if (O.tipo === 'bola') {
      if (this.d.modo !== 'combate' || !this.d.salvaje) { this.busy = true; await say1(this, this.d.modo === 'combate' ? U.combate.noBola : U.mochila.soloCombate); this.busy = false; return; }
      this.close({ id: k });
      return;
    }
    // curas: en quién
    this.busy = true;
    const en = await new Promise((res) => { this.scene.launch('AvParty', { modo: 'usar', onClose: res }); this.scene.bringToTop('AvParty'); });
    this.busy = false;
    if (en == null) return;
    const m = av.equipo[en];
    const sirve = O.tipo === 'cura' ? vivo(m) && m.ps < maxPs(m) : !!m.estado;
    if (!sirve) { this.busy = true; await say1(this, U.mochila.noHace); this.busy = false; return; }
    if (this.d.modo === 'combate') { this.close({ id: k, en }); return; }
    quitaObjeto(k);
    this.busy = true;
    if (O.tipo === 'cura') { const n = Math.min(O.ps, maxPs(m) - m.ps); m.ps += n; await say1(this, tx(U.mochila.curado, { x: nombreDe(m), n })); } else { m.estado = null; m.sueno = 0; await say1(this, tx(U.mochila.limpio, { x: nombreDe(m) })); }
    this.busy = false;
    this.sel = Math.min(this.sel, Math.max(0, this.items.length - 1));
    this.draw();
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.items.length);
    if (input.b) { this.close(null); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- tienda (estanco) ----------

export class AvShopScene extends AvList {
  constructor() { super('AvShop'); }
  create() {
    const S = U.tienda;
    this.list = AV.reglas.tienda.estanco;
    this.qty = 1;
    this.add.rectangle(0, 0, W, H, 0x1a1230, 0.92).setOrigin(0);
    addText(this, 8, 6, S.titulo, COLORS.acc);
    this.plataT = addText(this, W - 8, 6, '', COLORS.ink).setOrigin(1, 0);
    this.g = this.add.graphics();
    this.objs = [];
    addText(this, W / 2, H - 12, S.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  draw() {
    const S = U.tienda;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const g = this.g.clear();
    this.plataT.setText(tx(S.plata, { n: av.plata }));
    [...this.list, 'salir'].forEach((k, i) => {
      const y = 22 + i * 26, on = i === this.sel;
      g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(4, y, W - 8, 24);
      if (k === 'salir') { this.objs.push(addText(this, 40, y + 8, S.salir, on ? COLORS.acc : COLORS.soft)); return; }
      const O = AV.reglas.objetos[k];
      this.objs.push(this.add.image(20, y + 12, O.icono).setScale(0.6));
      this.objs.push(addText(this, 40, y + 8, U.objetos[k].nombre, on ? COLORS.acc : COLORS.ink));
      this.objs.push(addText(this, W - 12, y + 8, tx(S.precio, { n: O.precio }), COLORS.ink).setOrigin(1, 0));
    });
    const k = this.list[this.sel];
    if (k) {
      const O = AV.reglas.objetos[k], y = H - 62;
      drawBox(g, 4, y, W - 8, 46);
      this.objs.push(addText(this, 12, y + 9, U.objetos[k].texto, COLORS.ink).setWordWrapWidth(W - 24, true));
      this.objs.push(addText(this, 12, y + 30, tx(S.cuantos, { n: this.qty, t: this.qty * O.precio }) + `   (${av.bolsa[k] || 0})`, COLORS.acc));
    }
  }
  async pick() {
    const S = U.tienda;
    const k = this.list[this.sel];
    if (!k) { this.close(); return; }
    const t = this.qty * AV.reglas.objetos[k].precio;
    this.busy = true;
    if (t > av.plata) await say1(this, S.sinPlata);
    else { av.plata -= t; addObjeto(k, this.qty); sfx.fanfare(); await say1(this, tx(S.comprado, { n: this.qty, o: U.objetos[k].nombre })); }
    this.busy = false;
    this.qty = 1;
    this.draw();
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.qty = 1; this.move(d === 'up' ? -1 : 1, this.list.length + 1); }
    if (d === 'left' || d === 'right') { this.qty = Phaser.Math.Clamp(this.qty + (d === 'left' ? -1 : 1), 1, 99); sfx.cursor(); this.draw(); }
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- Trastero (PC del centro) ----------

export class AvTrasteroScene extends AvList {
  constructor() { super('AvTrastero'); }
  create() {
    this.add.rectangle(0, 0, W, H, 0x10283a).setOrigin(0);
    addText(this, 8, 6, U.trastero.titulo, '#9ad0ff');
    this.lado = 'equipo'; // equipo | trastero
    this.g = this.add.graphics();
    this.objs = [];
    addText(this, W / 2, H - 12, U.trastero.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  get list() { return this.lado === 'equipo' ? av.equipo : av.trastero; }
  draw() {
    const R = U.trastero;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const g = this.g.clear();
    // pestañas
    [['equipo', R.dejar], ['trastero', R.sacar]].forEach(([k, s], i) => {
      const on = this.lado === k;
      g.fillStyle(on ? 0x2a6fb0 : 0x1a3a5a).fillRect(4 + i * 104, 20, 100, 16);
      this.objs.push(addText(this, 54 + i * 104, 24, s, on ? '#ffffff' : '#7a9ab0').setOrigin(0.5, 0));
    });
    this.objs.push(addText(this, W - 8, 24, '◀ ▶', COLORS.soft).setOrigin(1, 0));
    const list = this.list;
    if (!list.length) this.objs.push(addText(this, 16, 46, R.vacio, COLORS.soft));
    const per = Math.floor((H - 70) / 22);
    const start = Math.max(0, Math.min(this.sel - per + 1, list.length - per));
    list.slice(start, start + per).forEach((m, j) => {
      const i = start + j, y = 40 + j * 22, on = i === this.sel;
      g.fillStyle(on ? 0x2a4f7a : 0x16324a).fillRect(4, y, W - 8, 20);
      this.objs.push(this.add.image(20, y + 10, `b_icono_${m.id}`).setScale(0.6));
      this.objs.push(addText(this, 40, y + 6, nombreDe(m), on ? COLORS.acc : COLORS.ink));
      this.objs.push(addText(this, W - 12, y + 6, tx(U.equipo.nivel, { n: m.nivel }), COLORS.soft).setOrigin(1, 0));
    });
  }
  async pick() {
    const R = U.trastero;
    const m = this.list[this.sel];
    if (!m) return;
    this.busy = true;
    if (this.lado === 'equipo') {
      if (av.equipo.length <= 1) await say1(this, R.minimo);
      else { av.equipo.splice(this.sel, 1); curar(m); av.trastero.push(m); await say1(this, tx(R.dejado, { x: nombreDe(m) })); }
    } else if (av.equipo.length >= AV.reglas.inicio.equipoMax) await say1(this, R.lleno);
    else { av.trastero.splice(this.sel, 1); av.equipo.push(m); await say1(this, tx(R.sacado, { x: nombreDe(m) })); }
    this.busy = false;
    this.sel = Math.min(this.sel, Math.max(0, this.list.length - 1));
    this.draw();
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.list.length, false);
    if (d === 'left' || d === 'right') { this.lado = this.lado === 'equipo' ? 'trastero' : 'equipo'; this.sel = 0; sfx.cursor(); this.draw(); }
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- elegir inicial (el casal, con Fredy) ----------

export class AvInicialScene extends AvList {
  constructor() { super('AvInicial'); }
  create() {
    this.ids = AV.reglas.inicio.iniciales;
    this.add.rectangle(0, 0, W, H, 0x14101e, 0.85).setOrigin(0);
    addText(this, W / 2, 14, U.apunta.elige, COLORS.acc).setOrigin(0.5, 0);
    this.g = this.add.graphics();
    this.cardW = 100;
    const cy = Math.round(H * 0.42);
    this.cy = cy;
    this.cards = this.ids.map((id, i) => {
      const x = W / 2 + (i - 1) * 104;
      const im = this.add.image(x, cy + 30, `b_frente_${id}`).setOrigin(0.5, 1).setScale(0.9);
      const n = addText(this, x, cy + 38, especie(id).nombre, COLORS.ink).setOrigin(0.5, 0);
      const t = addText(this, x, cy + 52, especie(id).tipos.join('/').toUpperCase(), U.tipos[especie(id).tipos[0]]).setOrigin(0.5, 0);
      return { x, im, n, t };
    });
    this.desc = addText(this, W / 2, cy + 76, '', COLORS.soft).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 20, true);
    this.draw();
  }
  draw() {
    const g = this.g.clear();
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      g.fillStyle(0x14101e).fillRect(c.x - 51, this.cy - 70, 102, 140);
      g.fillStyle(on ? 0xffcf3f : 0x5a4a86).fillRect(c.x - 50, this.cy - 69, 100, 138);
      g.fillStyle(on ? 0x3a2a62 : 0x2b1f4a).fillRect(c.x - 48, this.cy - 67, 96, 134);
      c.im.setAlpha(on ? 1 : 0.55);
      c.n.setColor(on ? COLORS.acc : COLORS.ink);
    });
    this.desc.setText(especie(this.ids[this.sel]).texto);
  }
  async pick() {
    const id = this.ids[this.sel];
    this.busy = true;
    const r = await say1(this, U.apunta.confirma, { x: especie(id).nombre, t: especie(id).tipos.join('/') }, [U.apunta.si, U.apunta.no]);
    this.busy = false;
    if (r === 0) this.close(id);
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'left' || d === 'right') this.move(d === 'left' ? -1 : 1, this.ids.length);
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}
