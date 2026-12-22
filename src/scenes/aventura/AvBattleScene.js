import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx, beep } from '../../systems/sfx.js';
import { W, H, addText, addBox, drawBox, TypeWriter, COLORS, blink } from '../../systems/dialog.js';
import {
  crearBicho, bichoDeEntrenador, crearCombate, turno, sacar, especie, ataque, maxPs, vivo, nombreDe, aprender, puedeEvolucionar, evolucionar,
  expDeNivel, plataPremio, inicio, multPlata,
} from '../../systems/bichos.js';
import { av, visto, capturado, recibir, flag, quitaObjeto, curarTodo } from '../../systems/aventura.js';
import { U, tx, drawHp, pedirTexto, prota, say1 } from './avui.js';

// Combate de bichos (docs/aventura-fase1.md, sección 4). Escena nueva (no es la de los duelos de la noche,
// aunque copia el estilo): rival arriba a la derecha de frente, el tuyo abajo a la izquierda de espaldas.
// Menú: LLUITAR (4 atacs amb PP) / MOTXILLA / BITXOS / FUGIR. El motor (systems/bichos.js) devuelve los
// sucesos de cada turno y aquí se cuentan uno a uno con su animación.
// init({ tipo: 'salvaje'|'entrenador', rival?: [bichos], id?: entrenador, fondo }) → vuelve a AvWorld con { tras }
const C = () => U.combate;
export default class AvBattleScene extends Phaser.Scene {
  constructor() { super('AvBattle'); }

  init(opts) {
    this.opts = opts;
    this.busy = true;
    this.mode = 'intro';
  }

  create() {
    const o = this.opts;
    this.E = o.id ? AV.entrenadores.entrenadores[o.id] : null;
    let rival = o.rival;
    if (this.E) {
      let eq = this.E.equipo.slice();
      if (this.E.segun_inicial) {
        const suyo = flag('fredyEligio') ? av.flags.fredyEligio : AV.entrenadores.ventaja[av.equipo[0]?.id] || 'brasilla';
        eq = [[suyo, this.E.segun_inicial], ...eq];
      }
      this.eqDef = eq;
      rival = eq.map(bichoDeEntrenador);
    }
    this.b = crearCombate({ equipo: av.equipo, rival, tipo: o.tipo, ia: this.E?.ia });
    rival.forEach((m) => visto(m.id));
    this.layout();
    this.drawBackground();
    this.foeSpr = this.add.image(this.foeX, this.foeY, `b_frente_${this.b.f.el.m.id}`).setOrigin(0.5, 1).setScale(this.k).setDepth(5);
    this.meSpr = this.add.image(this.meX, this.meY, `b_espalda_${this.b.f.yo.m.id}`).setOrigin(0.5, 1).setScale(this.k * 1.1).setDepth(6);
    this.foeBox = this.add.graphics().setDepth(10);
    this.meBox = this.add.graphics().setDepth(10);
    this.foeName = addText(this, 0, 0, '').setDepth(11);
    this.meName = addText(this, 0, 0, '').setDepth(11);
    this.foeLv = addText(this, 0, 0, '').setDepth(11);
    this.meLv = addText(this, 0, 0, '').setDepth(11);
    this.meHp = addText(this, 0, 0, '').setDepth(11);
    this.foeSt = addText(this, 0, 0, '', '#ffffff').setDepth(12);
    this.meSt = addText(this, 0, 0, '', '#ffffff').setDepth(12);
    this.shown = { yo: this.b.f.yo.m.ps, el: this.b.f.el.m.ps, exp: this.expFrac(this.b.f.yo.m) };
    // el bicho que se ve en cada lado (el motor ya ha resuelto el turno entero; la escena lo va contando)
    this.vis = { yo: this.b.f.yo.m, el: this.b.f.el.m };
    // caja de texto y menús
    this.textBox = addBox(this, 0, this.ty, W, H - this.ty).setDepth(20);
    this.tw = new TypeWriter(this, 12, this.ty + 10, W - 24, 3).setDepth(21);
    this.arrow = addText(this, W - 18, H - 14, '▼', COLORS.acc).setDepth(21).setVisible(false);
    this.menuG = this.add.graphics().setDepth(22);
    this.menuT = [0, 1, 2, 3].map(() => addText(this, 0, 0, '').setDepth(23));
    this.infoT = addText(this, 0, 0, '', COLORS.soft).setDepth(23);
    this.sel = 0;
    this.msel = 0;
    this.refreshBoxes();
    this.intro();
  }

  layout() {
    this.ty = H - 58; // caja de texto
    const bh = this.ty;
    this.k = Phaser.Math.Clamp(bh / 290, 0.7, 1);
    // fondo (fondos_combate.json): escalado en modo cover, anclado abajo y centrado entre las dos plataformas
    const F = AV.fondos;
    const f = F.fondos[F.por_zona[this.opts.fondo] || this.opts.fondo] || F.fondos.ciudad;
    const s = Math.max(1, bh / 213);
    const cx = (f.jugador[0] + f.rival[0]) / 2;
    const left = Phaser.Math.Clamp(W / 2 - cx * s, W - 320 * s, 0);
    this.fondo = { f, s, x: left, y: bh - 213 * s };
    const at = ([x, y]) => [Math.round(left + x * s), Math.round(bh - (213 - y) * s)];
    [this.foeX, this.foeY] = at(f.rival);
    [this.meX, this.meY] = at(f.jugador);
    this.foeY += Math.round(14 * this.k); this.meY += Math.round(8 * this.k); // los pies, un poco dentro de la plataforma
    this.foeBoxXY = [6, Math.max(6, Math.round(bh * 0.06))];
    this.meBoxXY = [W - 162, Math.max(this.foeY + 4, bh - 46)];
  }

  drawBackground() {
    const { f, s, x, y } = this.fondo;
    this.add.image(x, y, f.png).setOrigin(0).setScale(s).setDepth(0);
  }

  expFrac(m) {
    const a = expDeNivel(m.nivel), b = expDeNivel(m.nivel + 1);
    return Phaser.Math.Clamp((m.exp - a) / (b - a), 0, 1);
  }

  refreshBoxes() {
    const el = this.vis.el, yo = this.vis.yo;
    const [fx, fy] = this.foeBoxXY, [mx, my] = this.meBoxXY;
    const fg = this.foeBox.clear();
    drawBox(fg, fx, fy, 152, 34);
    this.foeName.setPosition(fx + 8, fy + 7).setText(nombreDe(el));
    this.foeLv.setPosition(fx + 144, fy + 7).setOrigin(1, 0).setText(tx(U.equipo.nivel, { n: el.nivel }));
    drawHp(fg, fx + 26, fy + 22, 118, this.shown.el / maxPs(el));
    fg.fillStyle(0xffcf3f).fillRect(fx + 8, fy + 21, 14, 6);
    this.chip(this.foeSt, fg, fx + 104, fy - 8, el.estado);
    // ya lo tienes: una naranjita al lado del nombre
    if (av.capturados.includes(el.id) && this.opts.tipo === 'salvaje') fg.fillStyle(0x14101e).fillCircle(fx + 8 + this.foeName.width + 7, fy + 11, 4).fillStyle(0xff8a2a).fillCircle(fx + 8 + this.foeName.width + 7, fy + 11, 3);
    const mg = this.meBox.clear();
    drawBox(mg, mx, my, 156, 46);
    this.meName.setPosition(mx + 8, my + 7).setText(nombreDe(yo));
    this.meLv.setPosition(mx + 148, my + 7).setOrigin(1, 0).setText(tx(U.equipo.nivel, { n: yo.nivel }));
    drawHp(mg, mx + 26, my + 20, 122, this.shown.yo / maxPs(yo));
    mg.fillStyle(0xffcf3f).fillRect(mx + 8, my + 19, 14, 6);
    this.meHp.setPosition(mx + 148, my + 27).setOrigin(1, 0).setText(`${Math.max(0, Math.round(this.shown.yo))}/${maxPs(yo)}`);
    mg.fillStyle(0x14101e).fillRect(mx + 7, my + 39, 142, 4);
    mg.fillStyle(0x3d8fe0).fillRect(mx + 8, my + 40, Math.round(140 * this.shown.exp), 2);
    this.chip(this.meSt, mg, mx + 8, my - 8, yo.estado);
  }

  chip(t, g, x, y, st) {
    if (!st) { t.setText(''); return; }
    const col = { quemado: 0xe86a2c, paralizado: 0xe8c23a, dormido: 0x8a8a98, envenenado: 0xa04ad8 }[st] || 0x888888;
    t.setText(U.estados[st]).setPosition(x + 3, y + 1);
    g.fillStyle(0x14101e).fillRect(x - 1, y - 1, t.width + 8, 12).fillStyle(col).fillRect(x, y, t.width + 6, 10);
  }

  // ---------- textos ----------

  msg(text, wait = 1500) {
    return new Promise((res) => {
      this.hideMenu();
      this.tw.text.setWordWrapWidth(W - 24, true);
      this.tw.set(text);
      this.msgDone = res;
      this.msgT = 0;
      this.msgWait = wait;
    });
  }

  hideMenu() {
    this.menuG.clear();
    this.menuT.forEach((t) => t.setVisible(false));
    this.infoT.setVisible(false);
  }

  // ---------- comienzo ----------

  boxes(lado, on) {
    const l = lado === 'el' ? [this.foeBox, this.foeName, this.foeLv, this.foeSt] : [this.meBox, this.meName, this.meLv, this.meHp, this.meSt];
    l.forEach((o) => o.setVisible(on));
  }

  async intro() {
    const E = this.E;
    this.boxes('el', false);
    this.boxes('yo', false);
    this.foeSpr.setVisible(false);
    this.meSpr.setVisible(false);
    const tr = this.add.image(this.meX, this.meY, `ent_${prota()}_espalda`).setOrigin(0.5, 1).setScale(this.k).setDepth(6);
    this.tweens.add({ targets: tr, x: { from: -60, to: this.meX }, duration: 400, ease: 'Cubic.easeOut' });
    let foeTr = null;
    if (E) {
      foeTr = this.trainerImg(false);
      this.tweens.add({ targets: foeTr, x: { from: W + 60, to: this.foeX }, duration: 400, ease: 'Cubic.easeOut' });
      await this.wait(420);
      await this.msg(tx(C().reta, { e: `${E.clase} ${E.nombre}` }));
      this.tweens.add({ targets: foeTr, x: W + 80, duration: 300 });
      await this.msg(tx(C().saca, { e: E.nombre, x: nombreDe(this.b.f.el.m) }), 900);
      this.appear(this.foeSpr);
      this.boxes('el', true);
    } else {
      this.appear(this.foeSpr);
      this.tweens.add({ targets: this.foeSpr, x: { from: W + 60, to: this.foeX }, duration: 420, ease: 'Cubic.easeOut' });
      this.cry(this.b.f.el.m);
      this.boxes('el', true);
      await this.msg(tx(C().salvaje, { x: nombreDe(this.b.f.el.m) }));
    }
    this.tweens.add({ targets: tr, x: -80, duration: 300 });
    await this.msg(tx(C().vamos, { x: nombreDe(this.b.f.yo.m) }), 700);
    tr.destroy();
    this.appear(this.meSpr);
    this.boxes('yo', true);
    this.cry(this.b.f.yo.m);
    await this.play(inicio(this.b)); // habilidades que se activan al salir
    this.root();
  }

  // recuadro pequeño con la habilidad que se acaba de activar ("¡Migdiada de Mantàs!")
  async habPopup(e) {
    const hab = AV.habilidades.habilidades[e.h];
    if (!hab) return;
    const l = this.lado(e) || 'yo';
    const t = addText(this, 0, 0, tx(C().habilidad, { h: hab.nombre, x: nombreDe(e.m) }), COLORS.acc).setDepth(31);
    const w = Math.ceil(t.width) + 14, h = 20;
    const x = l === 'el' ? 6 : W - w - 6;
    const y = l === 'el' ? this.foeBoxXY[1] + 38 : this.meBoxXY[1] - 24;
    const g = this.add.graphics().setDepth(30);
    drawBox(g, x, y, w, h);
    t.setPosition(x + 7, y + 5);
    sfx.cursor?.();
    await this.wait(700);
    this.tweens.add({ targets: [g, t], alpha: 0, delay: 500, duration: 250, onComplete: () => { g.destroy(); t.destroy(); } });
  }

  trainerImg(reto) {
    const E = this.E;
    if (E.retrato) {
      // la pose de reto (_reto) si la hay; si no, la normal
      const k = reto && this.textures.exists(`ent_${E.retrato}_reto`) ? `ent_${E.retrato}_reto` : `ent_${E.retrato}`;
      return this.add.image(this.foeX, this.foeY, k).setOrigin(0.5, 1).setScale(this.k).setDepth(5);
    }
    // sin retrato: el del mapa en grande
    return this.add.sprite(this.foeX, this.foeY, `av_${E.sprite}`, 0).setOrigin(0.5, 1).setScale(3 * this.k).setDepth(5);
  }

  appear(spr) {
    spr.setVisible(true).setAlpha(1);
    const s = spr.scale;
    this.tweens.add({ targets: spr, scale: { from: s * 0.2, to: s }, duration: 260, ease: 'Back.easeOut' });
  }

  cry(m) { const b = 200 + (especie(m.id).stats.velocidad % 50) * 8; beep(b, 0.08, 'square', 0.05); this.time.delayedCall(90, () => beep(b * 1.3, 0.1, 'square', 0.05)); }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }

  // ---------- menús ----------

  root() {
    if (this.b.debeCambiar) { this.forceSwitch(); return; }
    this.mode = 'root';
    this.busy = false;
    this.tw.set(tx(C().pregunta, { x: nombreDe(this.b.f.yo.m) }));
    this.tw.skip();
    this.drawRoot();
  }

  drawRoot() {
    const g = this.menuG.clear();
    const x0 = W - 150, y0 = this.ty;
    drawBox(g, x0, y0, 150, H - y0);
    C().menu.forEach((s, i) => {
      const t = this.menuT[i].setVisible(true);
      const x = x0 + 12 + (i % 2) * 70, y = y0 + 12 + Math.floor(i / 2) * 18;
      const off = i === 3 && this.opts.tipo !== 'salvaje';
      t.setPosition(x, y).setText((i === this.sel ? '▶' : ' ') + s).setColor(off ? '#6a5a8a' : i === this.sel ? COLORS.acc : COLORS.ink);
    });
    this.infoT.setVisible(false);
    this.tw.text.setWordWrapWidth(W - 170, true);
  }

  drawMoves() {
    const g = this.menuG.clear();
    const y0 = this.ty;
    drawBox(g, 0, y0, W, H - y0);
    const m = this.b.f.yo.m;
    for (let i = 0; i < 4; i++) {
      const t = this.menuT[i].setVisible(true);
      const a = m.ataques[i];
      const x = 12 + (i % 2) * 150, y = y0 + 9 + Math.floor(i / 2) * 15;
      t.setPosition(x, y).setText(a ? (i === this.msel ? '▶' : ' ') + ataque(a.id).nombre : ' -').setColor(!a ? '#6a5a8a' : i === this.msel ? COLORS.acc : a.pp > 0 ? COLORS.ink : '#e5484d');
    }
    const a = m.ataques[this.msel];
    if (a) {
      const at = ataque(a.id);
      this.infoT.setVisible(true).setPosition(12, y0 + 40).setText(`${tx(C().pp, { n: a.pp, m: at.pp })}   ${tx(C().tipo, { x: at.tipo.toUpperCase() })}`).setColor(U.tipos[at.tipo] || COLORS.soft);
    }
    this.tw.text.setText('');
  }

  async forceSwitch() {
    this.mode = 'overlay';
    const i = await this.party('cambio', true);
    this.tw.text.setWordWrapWidth(W - 24, true);
    const ev = sacar(this.b, i);
    this.meSpr.setTexture(`b_espalda_${this.b.f.yo.m.id}`).setVisible(false);
    this.vis.yo = this.b.f.yo.m;
    this.shown.yo = this.b.f.yo.m.ps;
    this.shown.exp = this.expFrac(this.b.f.yo.m);
    await this.play(ev);
    this.root();
  }

  party(modo, forzado = false) {
    return new Promise((res) => {
      this.scene.launch('AvParty', { modo, actual: this.b.yo, forzado, onClose: res });
      this.scene.bringToTop('AvParty');
    });
  }

  bag() {
    return new Promise((res) => {
      this.scene.launch('AvBag', { modo: 'combate', salvaje: this.opts.tipo === 'salvaje', onClose: res });
      this.scene.bringToTop('AvBag');
    });
  }

  async choose() {
    if (this.mode === 'root') {
      if (this.sel === 0) { this.mode = 'moves'; this.drawMoves(); return; }
      if (this.sel === 1) {
        this.mode = 'overlay';
        const r = await this.bag();
        if (!r) { this.root(); return; }
        quitaObjeto(r.id);
        const O = AV.reglas.objetos[r.id];
        if (O.tipo === 'bola') { this.doTurn({ tipo: 'bola', id: r.id }); return; }
        this.doTurn({ tipo: 'objeto', id: r.id, en: r.en });
        return;
      }
      if (this.sel === 2) {
        this.mode = 'overlay';
        const i = await this.party('cambio');
        if (i == null || i === this.b.yo) { this.root(); return; }
        this.doTurn({ tipo: 'cambio', i });
        return;
      }
      if (this.sel === 3) {
        if (this.opts.tipo !== 'salvaje') { this.busy = true; this.tw.text.setWordWrapWidth(W - 24, true); await this.msg(C().noHuir); this.root(); return; }
        this.doTurn({ tipo: 'huir' });
      }
      return;
    }
    if (this.mode === 'moves') {
      const a = this.b.f.yo.m.ataques[this.msel];
      if (!a) return;
      if (a.pp <= 0 && this.b.f.yo.m.ataques.some((x) => x.pp > 0)) { this.busy = true; this.tw.text.setWordWrapWidth(W - 24, true); await this.msg(C().sinPP, 900); this.mode = 'moves'; this.busy = false; this.drawMoves(); return; }
      this.doTurn({ tipo: 'ataque', i: a.pp > 0 ? this.msel : -1 });
    }
  }

  async doTurn(accion) {
    this.busy = true;
    this.mode = 'play';
    this.hideMenu();
    this.tw.text.setWordWrapWidth(W - 24, true);
    if (accion.tipo === 'objeto') await this.msg(tx(C().usaObjeto, { o: U.objetos[accion.id].nombre }), 800);
    if (accion.tipo === 'bola') await this.msg(tx(C().lanza, { o: U.objetos[accion.id].nombre }), 500);
    const ev = turno(this.b, accion);
    await this.play(ev);
    if (this.b.fin) { this.end(); return; }
    this.root();
  }

  // ---------- contar los sucesos ----------

  async play(evs) {
    for (const e of evs) await this.event(e);
  }

  lado(e) { return e.lado || (e.m === this.vis.yo ? 'yo' : e.m === this.vis.el ? 'el' : null); }

  async event(e) {
    const c = C();
    const v = e.v ? { ...e.v } : {};
    if (v.s) v.s = c.estadisticas[v.s] || v.s;
    switch (e.t) {
      case 'msg': {
        let k = e.k;
        await this.msg(tx(c[k] || k, v), 1100);
        break;
      }
      case 'usa': {
        const k = e.lado === 'yo' ? 'usa' : this.opts.tipo === 'salvaje' ? 'usaSalvaje' : 'usaRival';
        await this.msg(tx(c[k], v), 650);
        await this.lunge(e.lado);
        break;
      }
      case 'dano': {
        const l = this.lado(e);
        if (e.k) await this.msg(tx(c[e.k], v), 800);
        if (l) {
          if (e.n > 0) { (l === 'el' ? sfx.hitFoe : sfx.hitMe)(); await this.flash(l === 'el' ? this.foeSpr : this.meSpr); }
          await this.hp(l, e.m.ps);
        }
        break;
      }
      case 'cura': {
        const l = this.lado(e);
        if (l) await this.hp(l, e.m.ps);
        if (e.objeto) await this.msg(tx(c.cura, { x: nombreDe(e.m), n: e.n }), 900);
        else if (e.k) await this.msg(tx(c[e.k], v), 900);
        break;
      }
      case 'limpia': this.refreshBoxes(); await this.msg(tx(c.limpia, { x: nombreDe(e.m) }), 900); break;
      case 'estado': {
        this.refreshBoxes();
        const k = e.k === 'dormido' ? 'dormidoPuesto' : e.k;
        await this.msg(tx(c[k], v), 1000);
        break;
      }
      case 'ko': {
        const l = this.lado(e);
        const spr = l === 'el' ? this.foeSpr : this.meSpr;
        beep(300, 0.25, 'triangle', 0.06); this.time.delayedCall(180, () => beep(160, 0.3, 'triangle', 0.06));
        await new Promise((r) => this.tweens.add({ targets: spr, y: spr.y + 40, alpha: 0, duration: 380, onComplete: r }));
        const k = l === 'yo' ? 'ko' : this.opts.tipo === 'salvaje' ? 'koSalvaje' : 'koRival';
        await this.msg(tx(c[k], v), 1000);
        break;
      }
      case 'sale': {
        if (e.lado === 'el') {
          this.foeSpr.setTexture(`b_frente_${e.m.id}`).setPosition(this.foeX, this.foeY).setVisible(false);
          this.vis.el = e.m;
          this.shown.el = e.m.ps;
          this.refreshBoxes();
          await this.msg(tx(c.saca, { e: this.E?.nombre || '', x: nombreDe(e.m) }), 900);
          this.appear(this.foeSpr);
          visto(e.m.id);
        } else {
          this.meSpr.setTexture(`b_espalda_${e.m.id}`).setPosition(this.meX, this.meY).setVisible(false);
          this.vis.yo = e.m;
          this.shown.yo = e.m.ps;
          this.shown.exp = this.expFrac(e.m);
          this.refreshBoxes();
          await this.msg(tx(c.vamos, { x: nombreDe(e.m) }), 700);
          this.appear(this.meSpr);
        }
        this.cry(e.m);
        break;
      }
      case 'cambio': {
        await this.msg(tx(c.cambio, { x: nombreDe(e.vuelve), y: nombreDe(e.sale) }), 800);
        await new Promise((r) => this.tweens.add({ targets: this.meSpr, alpha: 0, scale: 0.2, duration: 220, onComplete: r }));
        this.meSpr.setTexture(`b_espalda_${e.sale.id}`).setScale(this.k * 1.1);
        this.vis.yo = e.sale;
        this.shown.yo = e.sale.ps;
        this.shown.exp = this.expFrac(e.sale);
        this.refreshBoxes();
        this.appear(this.meSpr);
        this.cry(e.sale);
        await this.wait(300);
        break;
      }
      case 'exp': {
        await this.msg(tx(e.resto ? c.expResto : c.exp, { x: nombreDe(e.m), n: e.n }), 900);
        if (e.m === this.vis.yo) await this.expBar(e.m);
        break;
      }
      case 'nivel': {
        sfx.fanfare();
        if (e.m === this.vis.yo) { this.shown.yo = e.m.ps; this.shown.exp = 0; this.refreshBoxes(); }
        await this.msg(tx(c.nivel, { x: nombreDe(e.m), n: e.nivel }), 1200);
        if (e.m === this.vis.yo) await this.expBar(e.m);
        break;
      }
      case 'aprende': await this.learn(e.m, e.a); break;
      case 'bola': await this.ball(e); break;
      case 'hab': await this.habPopup(e); break;
      default: break;
    }
  }

  lunge(l) {
    const spr = l === 'el' ? this.foeSpr : this.meSpr;
    const dx = l === 'el' ? -14 : 14;
    return new Promise((r) => this.tweens.add({ targets: spr, x: spr.x + dx, duration: 90, yoyo: true, onComplete: r }));
  }

  flash(spr) {
    return new Promise((r) => this.tweens.add({ targets: spr, alpha: 0.1, duration: 70, yoyo: true, repeat: 2, onComplete: () => { spr.setAlpha(1); r(); } }));
  }

  hp(l, to) {
    return new Promise((r) => {
      this.tweens.addCounter({
        from: this.shown[l], to, duration: Math.min(700, 80 + Math.abs(this.shown[l] - to) * 25),
        onUpdate: (tw) => { this.shown[l] = tw.getValue(); this.refreshBoxes(); },
        onComplete: () => { this.shown[l] = to; this.refreshBoxes(); r(); },
      });
    });
  }

  expBar(m) {
    const to = this.expFrac(m);
    return new Promise((r) => {
      this.tweens.addCounter({
        from: this.shown.exp, to, duration: 450,
        onUpdate: (tw) => { this.shown.exp = tw.getValue(); this.refreshBoxes(); },
        onComplete: () => { this.shown.exp = to; this.refreshBoxes(); r(); },
      });
    });
  }

  async learn(m, a) {
    const c = C();
    const nom = ataque(a).nombre;
    if (m.ataques.length < 4) { aprender(m, a); sfx.confirm(); await this.msg(tx(c.aprende, { x: nombreDe(m), a: nom }), 1100); return; }
    const r = await say1(this, tx(c.aprendeLleno, { x: nombreDe(m), a: nom }), {}, [c.aprendeSi, c.aprendeNo]);
    if (r === 0) {
      const opts = m.ataques.map((x) => ataque(x.id).nombre);
      const k = await say1(this, c.olvidaCual, {}, [...opts, c.aprendeNo]);
      if (k < 4) {
        const b = ataque(m.ataques[k].id).nombre;
        aprender(m, a, k);
        sfx.confirm();
        await this.msg(tx(c.olvida, { x: nombreDe(m), a: nom, b }), 1400);
        return;
      }
    }
    await this.msg(tx(c.noAprende, { x: nombreDe(m), a: nom }), 1000);
  }

  // la Taronja vuela, el bicho se mete dentro, se mueve 1-3 veces y... ¡Capturat! (o se escapa)
  async ball(e) {
    const O = AV.reglas.objetos[e.bola];
    const ball = this.add.image(this.meX + 20, this.meY - 60, O.grande).setScale(0.28).setDepth(15);
    const tx0 = this.foeX, ty0 = this.foeY - 40 * this.k;
    await new Promise((r) => this.tweens.add({
      targets: ball, x: tx0, duration: 520, onComplete: r,
      onUpdate: (tw) => { const p = tw.progress; ball.y = Phaser.Math.Linear(this.meY - 60, ty0, p) - Math.sin(p * Math.PI) * 70; ball.angle = p * 540; },
    }));
    beep(880, 0.06);
    // el bicho entra en la naranja
    this.foeSpr.setTintFill(0xffffff);
    await new Promise((r) => this.tweens.add({ targets: this.foeSpr, scale: 0.05, y: ty0 + 10, duration: 300, onComplete: r }));
    this.foeSpr.setVisible(false);
    await new Promise((r) => this.tweens.add({ targets: ball, y: this.foeY - 14, angle: 0, duration: 260, ease: 'Bounce.easeOut', onComplete: r }));
    for (let i = 0; i < e.meneos; i++) {
      await this.wait(380);
      beep(330, 0.05, 'triangle', 0.05);
      await new Promise((r) => this.tweens.add({ targets: ball, angle: { from: 0, to: i % 2 ? 22 : -22 }, duration: 120, yoyo: true, onComplete: r }));
    }
    await this.wait(380);
    const c = C();
    if (e.ok) {
      sfx.fanfare();
      for (let i = 0; i < 6; i++) {
        const s = this.add.rectangle(ball.x, ball.y - 6, 3, 3, 0xffcf3f).setDepth(16);
        this.tweens.add({ targets: s, x: ball.x + Math.cos(i) * 24, y: ball.y - 6 + Math.sin(i) * 18, alpha: 0, duration: 500 });
      }
      ball.setTint(0xbbbbbb);
      await this.msg(tx(c.capturado, { x: nombreDe(e.m) }), 1500);
      this.caught = e.m;
    } else {
      ball.destroy();
      this.foeSpr.clearTint().setVisible(true).setScale(this.k).setPosition(this.foeX, this.foeY);
      this.cry(e.m);
      await this.msg(c.escapa[Math.min(c.escapa.length - 1, Math.max(0, e.meneos - 1))], 1000);
    }
  }

  // ---------- final ----------

  async end() {
    const c = C();
    const fin = this.b.fin;
    const E = this.E;
    const tras = { tipo: this.opts.tipo, id: this.opts.id, resultado: fin };
    this.busy = true;
    if (fin === 'victoria' && E) {
      const tr = this.trainerImg(true);
      this.foeSpr.setVisible(false);
      this.tweens.add({ targets: tr, x: { from: W + 60, to: this.foeX }, duration: 400 });
      await this.msg(tx(c.victoria, { e: `${E.clase} ${E.nombre}` }), 1100);
      await this.msg(`${E.nombre.toUpperCase()}: ${U.entrenadores[this.opts.id].gana}`, 2200);
      const n = plataPremio(E, this.eqDef) * multPlata(this.b);
      av.plata += n;
      if (!av.vencidos.includes(this.opts.id)) av.vencidos.push(this.opts.id);
      sfx.fanfare();
      await this.msg(tx(c.plata, { n }), 1100);
    }
    if (fin === 'captura') await this.afterCatch(this.caught);
    if (fin === 'derrota') {
      if (E && U.entrenadores[this.opts.id].pierde) {
        const tr = this.trainerImg(false);
        this.tweens.add({ targets: tr, x: { from: W + 60, to: this.foeX }, duration: 400 });
        this.foeSpr.setVisible(false);
        await this.msg(`${E.nombre.toUpperCase()}: ${U.entrenadores[this.opts.id].pierde}`, 2200);
      }
      if (this.opts.id === 'fredy1') {
        // la primera vez con Fredy no pasa nada si pierdes: la historia sigue
        curarTodo();
      } else {
        await this.msg(c.derrota, 1300);
        await this.msg(c.derrotaTodo, 1200);
        av.plata = Math.floor(av.plata * (1 - AV.reglas.derrota.pierdes));
        curarTodo();
        const R = AV.mapas.mapas[av.centro?.mapa || 'centro'];
        const [x, y, d] = R.respawn;
        Object.assign(av, { mapa: av.centro?.mapa || 'centro', x, y, dir: d });
        tras.blanco = true;
      }
    }
    // evoluciones de los que han subido de nivel
    for (const m of av.equipo) {
      if (m.subioEnCombate && vivo(m) && puedeEvolucionar(m)) await this.evolve(m);
      delete m.subioEnCombate;
    }
    this.cameras.main.fadeOut(260, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('AvWorld', { tras, sinBanner: true }));
  }

  async afterCatch(m) {
    const c = C();
    const nuevo = !av.capturados.includes(m.id);
    m.estado = null; m.sueno = 0;
    capturado(m.id);
    if (nuevo) await this.msg(tx(c.dexNuevo, { x: especie(m.id).nombre }), 1300);
    const r = await say1(this, tx(c.mote, { x: especie(m.id).nombre }), {}, [c.moteSi, c.moteNo]);
    if (r === 0) {
      const n = await pedirTexto(this, { titulo: tx(c.mote, { x: especie(m.id).nombre }), placeholder: c.moteHolder, max: AV.reglas.inicio.nombreMax });
      if (n) m.mote = n;
    }
    const donde = recibir(m, AV.reglas.inicio.equipoMax);
    if (donde === 'trastero') await this.msg(tx(c.alTrastero, { x: nombreDe(m) }), 1400);
  }

  async evolve(m) {
    const c = C();
    const antes = nombreDe(m), antesId = m.id;
    const bg = this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setDepth(100);
    const yC = Math.round(this.ty * 0.62);
    const a = this.add.image(W / 2, yC, `b_frente_${antesId}`).setOrigin(0.5, 1).setDepth(101);
    const nuevoId = especie(antesId).evoluciona_a;
    const b = this.add.image(W / 2, yC, `b_frente_${nuevoId}`).setOrigin(0.5, 1).setDepth(101).setVisible(false);
    await this.msg(tx(c.evoluciona, { x: antes }), 1200);
    // parpadeo en blanco, cada vez más rápido
    a.setTintFill(0xffffff); b.setTintFill(0xffffff);
    for (let i = 0; i < 14; i++) {
      const on = i % 2 === 0;
      a.setVisible(on); b.setVisible(!on);
      beep(400 + i * 40, 0.05, 'square', 0.03);
      await this.wait(Math.max(70, 360 - i * 22));
    }
    a.setVisible(false); b.setVisible(true).clearTint();
    this.cameras.main.flash(300, 255, 255, 255);
    evolucionar(m);
    capturado(m.id);
    sfx.fanfare();
    await this.msg(tx(c.evolucionado, { x: antes, y: especie(m.id).nombre }), 1800);
    bg.destroy(); a.destroy(); b.destroy();
  }

  // ---------- bucle ----------

  update(time, delta) {
    this.tw.update(delta);
    if (this.msgDone) {
      this.arrow.setVisible(this.tw.done && blink(time));
      if (this.tw.done) this.msgT += delta;
      if (input.a || input.b) { input.consume(); if (!this.tw.done) { this.tw.skip(); return; } }
      else if (!(this.tw.done && this.msgT > this.msgWait)) return;
      if (!this.tw.done) return;
      const r = this.msgDone;
      this.msgDone = null;
      this.arrow.setVisible(false);
      r();
      return;
    }
    if (this.busy) return;
    const d = input.dir;
    if (this.mode === 'root') {
      if (d) {
        const s = this.sel;
        if (d === 'left' || d === 'right') this.sel = s ^ 1;
        if (d === 'up' || d === 'down') this.sel = s ^ 2;
        sfx.cursor();
        this.drawRoot();
      }
      if (input.a) { input.consume(); sfx.confirm(); this.choose(); }
      return;
    }
    if (this.mode === 'moves') {
      if (d) {
        const s = this.msel;
        if (d === 'left' || d === 'right') this.msel = s ^ 1;
        if (d === 'up' || d === 'down') this.msel = s ^ 2;
        sfx.cursor();
        this.drawMoves();
      }
      if (input.a) { input.consume(); sfx.confirm(); this.choose(); }
      if (input.b) { input.consume(); this.root(); }
    }
  }
}
