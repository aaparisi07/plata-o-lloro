import { capProgreso } from '../../systems/historia.js';
import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx, beep } from '../../systems/sfx.js';
import { W, H, TypeWriter, textoCfg } from '../../systems/dialog.js';
import {
  crearBicho, bichoDeEntrenador, crearCombate, turno, sacar, especie, ataque, maxPs, vivo, nombreDe, aprender, puedeEvolucionar, evolucionar,
  expDeNivel, plataPremio, inicio, multPlata, eficaciaContra,
} from '../../systems/bichos.js';
import { av, visto, capturado, recibir, flag, quitaObjeto, curarTodo } from '../../systems/aventura.js';
import { U, tx, hpColor, pedirTexto, prota, say1, frenteBicho, espaldaBicho, cargarBrillantes, cargarGrupos, PARA_TODO } from './avui.js';
import { KC, kbox, kt, kcursor, kbar, tipoKey, cover, nameTag } from './kit.js';
import { music, temaDeCombate, avJingle, avSfx, musicKey } from '../../systems/avaudio.js';

// Combate de bichos (docs/aventura-fase1.md, sección 4). Escena nueva (no es la de los duelos de la noche,
// aunque copia el estilo): rival arriba a la derecha de frente, el tuyo abajo a la izquierda de espaldas.
// Menú: LLUITAR (4 atacs amb PP) / MOTXILLA / BITXOS / FUGIR. El motor (systems/bichos.js) devuelve los
// sucesos de cada turno y aquí se cuentan uno a uno con su animación.
// init({ tipo: 'salvaje'|'entrenador', rival?: [bichos], id?: entrenador, fondo }) → vuelve a AvWorld con { tras }
const C = () => U.combate;
export default class AvBattleScene extends Phaser.Scene {
  constructor() { super('AvBattle'); }

  preload() { cargarGrupos(this, [...PARA_TODO, 'evolucion']); } // bichos, fondos y la evolución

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
      // equipo distinto si ya jugaste un capítulo del modo historia (el rapero de Villa y Asturias)
      if (this.E.equipo_si && capProgreso(this.E.equipo_si.capitulo)?.done) eq = this.E.equipo_si.equipo.slice();
      const menos = (av.facil ? AV.reglas.facil.nivelesMenos : 0) + (o.menos || 0); // modo fácil; o.menos: revanchas (final.js)
      let menosEq = 0;
      if (this.E.equipo_por_inicial) { // otro equipo según tu inicial (Alex contra Xufeta: menos Fuego y Volador)
        const V = AV.entrenadores.ventaja, suyo = av.flags.fredyEligio;
        const mio = Object.keys(V).find((k) => V[k] === suyo) || av.equipo[0]?.id;
        if (this.E.equipo_por_inicial[mio]) eq = this.E.equipo_por_inicial[mio].slice();
      }
      if (this.E.menos_inicial) { // niveles de menos según tu inicial, para todos menos el as (Alex: al de Xufeta le pega más fuerte su equipo)
        const V = AV.entrenadores.ventaja, suyo = av.flags.fredyEligio;
        const mio = Object.keys(V).find((k) => V[k] === suyo) || av.equipo[0]?.id;
        menosEq = this.E.menos_inicial[mio] || 0;
      }
      if (this.E.segun_inicial) {
        const suyo = flag('fredyEligio') ? av.flags.fredyEligio : AV.entrenadores.ventaja[av.equipo[0]?.id] || 'brasilla';
        const S = this.E.segun_inicial; // un nivel, o uno por cada bicho de Fredy ({ xufeta: 31, ... }), o [nivel, ataques]
        const v = typeof S === 'object' ? S[suyo] ?? S.otro : S;
        const id = this.E.formas?.[suyo] || suyo; // 'formas': Fredy 6 lleva ya la última evolución
        eq = [Array.isArray(v) ? [id, ...v] : [id, v], ...eq];
      }
      this.eqDef = eq;
      rival = eq.map((x, i) => bichoDeEntrenador(x, menos + (i < eq.length - 1 ? menosEq : 0)));
    }
    music(o.musica || temaDeCombate(o.tipo, this.E)); // los legendarios traen su música
    this.b = crearCombate({
      equipo: av.equipo, rival, tipo: o.tipo, ia: this.E?.ia,
      expMult: o.sinPremio ? 0 : av.facil ? AV.reglas.facil.exp : 1, // modo fácil; sinPremio: revancha sin experiencia
      resto: av.flags.tupperOn ? AV.reglas.exp.restoTupper : 0, // Tupper de la iaia: los que no luchan se llevan su parte
    });
    // los tipos del rival solo se ven si esa especie ya estaba vista o capturada ANTES del combate
    this.conocidos = new Set([...av.vistos, ...av.capturados]);
    rival.forEach((m) => visto(m.id));
    this.layout();
    this.drawBackground();
    this.foeSpr = this.add.image(this.foeX, this.foeY, frenteBicho(this.b.f.el.m)).setOrigin(0.5, 1).setScale(this.k).setDepth(5);
    // el tuyo, de espaldas y más cerca: más grande que el de enfrente (reglas_aventura.json > espaldaEscala)
    this.escalaYo = this.k * (AV.reglas.espaldaEscala ?? 1.3);
    this.meSpr = this.add.image(this.meX, this.meY, espaldaBicho(this.b.f.yo.m)).setOrigin(0.5, 1).setScale(this.escalaYo).setDepth(6);
    // paneles del kit (160×49): nombre, nivel, icono de estado y barras dentro de los huecos
    this.foePanel = this.add.image(...this.foeBoxXY, 'kit_panel_rival').setOrigin(0).setDepth(10);
    this.mePanel = this.add.image(...this.meBoxXY, 'kit_panel_jugador').setOrigin(0).setDepth(10);
    this.foeBox = this.add.graphics().setDepth(11);
    this.meBox = this.add.graphics().setDepth(11);
    this.foeName = kt(this, 0, 0, '').setDepth(11);
    this.meName = kt(this, 0, 0, '').setDepth(11);
    this.foeLv = kt(this, 0, 0, '').setDepth(11);
    this.meLv = kt(this, 0, 0, '').setDepth(11);
    this.meHp = kt(this, 0, 0, '').setDepth(11);
    this.foeSt = this.add.image(0, 0, 'est_quemado').setOrigin(0).setDepth(12).setVisible(false);
    this.meSt = this.add.image(0, 0, 'est_quemado').setOrigin(0).setDepth(12).setVisible(false);
    // tipos del rival en su panel (o un ? gris si es la primera vez que lo ves)
    this.foeTipos = [0, 1].map(() => this.add.image(0, 0, 'tipo_normal').setOrigin(0).setDepth(12).setVisible(false));
    this.foeQ = kt(this, 0, 0, '?', KC.off).setDepth(12).setVisible(false);
    this.foeStar = this.add.image(0, 0, 'av_estrella').setOrigin(0).setDepth(12).setVisible(false);
    this.meStar = this.add.image(0, 0, 'av_estrella').setOrigin(0).setDepth(12).setVisible(false);
    this.foeOwn = this.add.image(0, 0, 'objetos/bolas/taronja').setOrigin(0).setScale(0.375).setDepth(12).setVisible(false);
    this.shown = { yo: this.b.f.yo.m.ps, el: this.b.f.el.m.ps, exp: this.expFrac(this.b.f.yo.m) };
    // el bicho que se ve en cada lado (el motor ya ha resuelto el turno entero; la escena lo va contando)
    this.vis = { yo: this.b.f.yo.m, el: this.b.f.el.m };
    // caja de texto y menús
    this.textBox = kbox(this, 8, this.ty, W - 16, 63, 'dialogo').setDepth(20);
    this.tw = new TypeWriter(this, 34, this.ty + 14, W - 68, 3).setDepth(21);
    this.nameTag = nameTag(this, 20, this.ty - 19).setDepth(22);
    this.tw.text.setColor(KC.ink).setShadow(0, 0, '#000', 0, false, false);
    this.arrow = this.add.image(W - 42, this.ty + 41, 'kit_siguiente').setOrigin(0.5, 0).setDepth(21).setVisible(false);
    this.menuBox = kbox(this, 0, 0, 10, 10).setDepth(22).setVisible(false);
    this.menuCur = kcursor(this).setDepth(24).setVisible(false);
    this.menuT = [0, 1, 2, 3].map(() => kt(this, 0, 0, '').setDepth(23));
    this.menuIc = [0, 1, 2, 3].map(() => this.add.image(0, 0, 'tipo_normal').setOrigin(0).setScale(0.75).setDepth(23).setVisible(false));
    this.menuMk = this.add.graphics().setDepth(23);
    // cuadro con el texto del ataque elegido, encima de la caja, a la izquierda
    this.atBox = kbox(this, 4, 0, 150, 52).setDepth(22).setVisible(false);
    this.atT = kt(this, 14, 0, '', KC.ink).setDepth(23).setWordWrapWidth(130, true).setLineSpacing(2).setVisible(false);
    this.infoT = kt(this, 0, 0, '', KC.soft).setDepth(23);
    this.sel = 0;
    this.msel = 0;
    this.refreshBoxes();
    this.intro();
  }

  layout() {
    this.ty = H - 67; // caja de texto (caja_dialogo, 63 de alto)
    const bh = this.ty;
    this.k = Phaser.Math.Clamp(bh / 290, 0.7, 1);
    // fondo (fondos_combate.json): escalado en modo cover, anclado abajo y centrado entre las dos plataformas
    const F = AV.fondos;
    const f = F.fondos[F.por_zona[(this.E?.fondo || this.opts.fondo)] || (this.E?.fondo || this.opts.fondo)] || F.fondos.ciudad;
    const s = Math.max(1, bh / 213);
    const cx = (f.jugador[0] + f.rival[0]) / 2;
    const left = Phaser.Math.Clamp(W / 2 - cx * s, W - 320 * s, 0);
    this.fondo = { f, s, x: left, y: bh - 213 * s };
    const at = ([x, y]) => [Math.round(left + x * s), Math.round(bh - (213 - y) * s)];
    [this.foeX, this.foeY] = at(f.rival);
    [this.meX, this.meY] = at(f.jugador);
    this.foeY += Math.round(14 * this.k); this.meY += Math.round(8 * this.k); // los pies, un poco dentro de la plataforma
    this.foeBoxXY = [4, Math.max(6, Math.round(bh * 0.05))];
    this.meBoxXY = [W - 164, Math.max(this.foeY + 2, bh - 52)];
  }

  drawBackground() {
    const { f, s, x, y } = this.fondo;
    this.add.image(x, y, f.png).setOrigin(0).setScale(s).setDepth(0);
  }

  expFrac(m) {
    const a = expDeNivel(m.nivel), b = expDeNivel(m.nivel + 1);
    return Phaser.Math.Clamp((m.exp - a) / (b - a), 0, 1);
  }

  // «DJ Nando», no «DJ DJ Nando»; «Recluta del Team Visto», no «Recluta del Team Visto Recluta» (QA final)
  quien() {
    const E = this.E, pal = (E.clase || '').split(' ')[0].toLowerCase();
    if (!E.clase) return E.nombre;
    if (E.nombre.toLowerCase().startsWith(pal)) return E.nombre.length <= pal.length + 1 ? E.clase : E.nombre;
    return `${E.clase} ${E.nombre}`;
  }

  refreshBoxes() {
    const el = this.vis.el, yo = this.vis.yo;
    const [fx, fy] = this.foeBoxXY, [mx, my] = this.meBoxXY;
    const fg = this.foeBox.clear();
    this.foeName.setPosition(fx + 27, fy + 7).setText(nombreDe(el));
    this.foeName.setScale(Math.min(1, 80 / Math.max(1, this.foeName.width)), 1); // QA final: «Ratpenat Reial» se pegaba al «Nv41»
    this.foeLv.setPosition(fx + 112, fy + 17).setText(tx(U.equipo.nivel, { n: el.nivel }));
    const fe = this.shown.el / maxPs(el);
    kbar(fg, fx + 28, fy + 35, 98, 5, fe, hpColor(fe));
    this.estado(this.foeSt, fx + 126, fy - 1, this.stDe('el'), this.foePanel.visible);
    // ya lo tienes: una Taronja pequeñita al lado del nombre
    const own = av.capturados.includes(el.id) && this.opts.tipo === 'salvaje';
    this.foeOwn.setPosition(fx + 29 + this.foeName.displayWidth, fy + 5).setVisible(own && this.foePanel.visible);
    this.foeStar.setPosition(fx + 28 + this.foeName.displayWidth + (own ? 14 : 0), fy + 6).setVisible(!!el.brillante && this.foePanel.visible);
    const tipos = this.conocidos.has(el.id) ? especie(el.id).tipos : [];
    this.foeTipos.forEach((im, i) => {
      if (tipos[i]) im.setTexture(tipoKey(tipos[i])).setPosition(fx + 27 + i * 17, fy + 16).setVisible(this.foePanel.visible);
      else im.setVisible(false);
    });
    this.foeQ.setPosition(fx + 29, fy + 19).setVisible(!tipos.length && this.foePanel.visible);
    const mg = this.meBox.clear();
    this.meName.setPosition(mx + 27, my + 7).setText(nombreDe(yo));
    this.meName.setScale(Math.min(1, 80 / Math.max(1, this.meName.width)), 1);
    this.meStar.setPosition(mx + 28 + this.meName.displayWidth, my + 6).setVisible(!!yo.brillante && this.mePanel.visible);
    this.meLv.setPosition(mx + 112, my + 17).setText(tx(U.equipo.nivel, { n: this.expVis?.m === yo ? this.expVis.nivel : yo.nivel }));
    const me = this.shown.yo / maxPs(yo);
    kbar(mg, mx + 27, my + 31, 102, 4, me, hpColor(me));
    this.meHp.setPosition(mx + 106, my + 18).setOrigin(1, 0).setText(`${Math.max(0, Math.round(this.shown.yo))}/${maxPs(yo)}`);
    kbar(mg, mx + 31, my + 40, 94, 2, this.shown.exp, 0x3d8fe0);
    this.estado(this.meSt, mx + 126, my - 1, this.stDe('yo'), this.mePanel.visible);
  }

  // el estado que se enseña: el de ese momento de la narración (el motor ya ha resuelto el turno entero;
  // si no, el icono de dormido salía antes de que el bicho atacara y parecía que atacaba dormido)
  stDe(l) { const v = this.shownSt?.[l]; return v === undefined ? this.vis[l].estado : v; }
  fotoSt() {
    this.shownSt = { yo: this.vis.yo.estado ?? null, el: this.vis.el.estado ?? null };
    const m = this.vis.yo; this.expVis = { m, nivel: m.nivel, meta: m.exp }; // el nivel y la exp de antes del turno
  }
  ponSt(l, st) { this.shownSt ??= {}; this.shownSt[l] = st ?? null; }

  // icono de estado (ui/tipos/est_*) en la muesca de arriba a la derecha del panel
  estado(im, x, y, st, on) {
    if (!st || !this.textures.exists(`est_${st}`)) { im.setVisible(false); return; }
    im.setTexture(`est_${st}`).setPosition(x, y).setVisible(on);
  }

  // ---------- textos ----------

  msg(text, wait = 1500) {
    return new Promise((res) => {
      this.hideMenu();
      // "NOMBRE: frase" de un entrenador → etiqueta con su nombre encima de la caja y la frase sola
      const m = /^([A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ .]+): ([\s\S]*)$/.exec(text);
      if (m) { this.nameTag.poner(m[1], this.E?.color); text = m[2]; } else this.nameTag.setVisible(false);
      this.tw.text.setWordWrapWidth(W - 68, true);
      // si no cabe, se parte en páginas: la promesa acaba con la última
      this.msgCola = this.tw.trozos(text);
      this.tw.set(this.msgCola.shift());
      this.msgDone = res;
      this.msgT = 0;
      this.msgWait = wait;
    });
  }

  hideMenu() {
    this.menuBox.setVisible(false);
    this.menuCur.setVisible(false);
    this.menuT.forEach((t) => t.setVisible(false));
    this.menuIc.forEach((t) => t.setVisible(false));
    this.infoT.setVisible(false);
    this.menuMk?.clear();
    this.atBox?.setVisible(false);
    this.atT?.setVisible(false);
  }

  // ---------- comienzo ----------

  boxes(lado, on) {
    const l = lado === 'el' ? [this.foePanel, this.foeBox, this.foeName, this.foeLv] : [this.mePanel, this.meBox, this.meName, this.meLv, this.meHp];
    l.forEach((o) => o.setVisible(on));
    this.refreshBoxes();
  }

  // franja VS (ui/kit/vs_lider.png) antes de los combates importantes: entra la franja y el rival desliza por encima
  async vs() {
    const E = this.E;
    const k = `kit_vs_${E.vs}`;
    if (!this.textures.exists(k)) return;
    const y = Math.round(this.ty / 2);
    const neg = this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setDepth(40);
    const f = this.add.image(-W, y, k).setOrigin(0, 0.5).setDepth(41);
    const r = this.add.image(W + 60, y + 22, `ent_${E.retrato}`).setOrigin(0.5, 1).setDepth(42).setScale(0.75);
    const n = kt(this, W - 12, y + 26, E.nombre.toUpperCase(), KC.white, 16).setOrigin(1, 0).setDepth(42).setShadow(2, 2, '#14101e', 0, false, true).setAlpha(0);
    sfx.notif?.();
    await new Promise((res) => this.tweens.add({ targets: f, x: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: res }));
    beep(220, 0.12, 'square', 0.06); this.time.delayedCall(120, () => beep(330, 0.16, 'square', 0.06));
    this.tweens.add({ targets: r, x: W - 70, duration: 340, ease: 'Back.easeOut' });
    this.tweens.add({ targets: n, alpha: 1, duration: 300, delay: 200 });
    this.cameras.main.shake(180, 0.006);
    await this.wait(1500);
    await new Promise((res) => this.tweens.add({ targets: [f, r, n, neg], alpha: 0, duration: 300, onComplete: res }));
    [f, r, n, neg].forEach((o) => o.destroy());
  }

  async intro() {
    const E = this.E;
    if (E?.vs) await this.vs();
    this.boxes('el', false);
    this.boxes('yo', false);
    this.foeSpr.setVisible(false);
    this.meSpr.setVisible(false);
    // el prota espera de espaldas (primer fotograma del lanzamiento)
    const key = `lanza_${av.prota?.sexo === 'chica' ? 'chica' : 'chico'}`;
    const tr = this.add.sprite(this.meX, this.meY + 6, key, 0).setOrigin(0.5, 1).setScale(this.k).setDepth(6);
    this.tweens.add({ targets: tr, x: { from: -60, to: this.meX }, duration: 400, ease: 'Cubic.easeOut' });
    let foeTr = null;
    if (E) {
      foeTr = this.trainerImg('reto');
      this.tweens.add({ targets: foeTr, x: { from: W + 60, to: this.foeX }, duration: 400, ease: 'Cubic.easeOut' });
      await this.wait(420);
      // con quién peleas: su nombre en una placa debajo del retrato, mientras te reta
      const placa = this.placaEntrenador(`${E.clase} ${E.nombre}`.toUpperCase());
      await this.msg(tx(C().reta, { e: this.quien() }));
      this.tweens.add({ targets: [foeTr, ...placa], x: `+=${W}`, duration: 300, onComplete: () => placa.forEach((o) => o.destroy()) });
      await this.msg(tx(C().saca, { e: E.nombre, x: nombreDe(this.b.f.el.m) }), 900);
      this.appear(this.foeSpr);
      this.boxes('el', true);
    } else {
      this.appear(this.foeSpr);
      this.tweens.add({ targets: this.foeSpr, x: { from: W + 60, to: this.foeX }, duration: 420, ease: 'Cubic.easeOut' });
      this.cry(this.b.f.el.m);
      this.boxes('el', true);
      if (this.b.f.el.m.brillante) await this.destello(this.foeSpr);
      await this.msg(tx(C().salvaje, { x: nombreDe(this.b.f.el.m) }));
    }
    // ¡Adelante! lanza la Taronja (en el 4º fotograma sale la naranja), se abre y sale tu bicho
    const vamos = this.msg(tx(C().vamos, { x: nombreDe(this.b.f.yo.m) }), 700);
    const bola = await new Promise((r) => {
      tr.on('animationupdate', (an, fr) => { if (fr.index === 4) r(this.add.sprite(tr.x + 18 * this.k, tr.y - 70 * this.k, 'an_taronja_vuelo', 0).setDepth(15).play('taronja_vuelo')); });
      tr.play(key);
    });
    tr.once('animationcomplete', () => this.tweens.add({ targets: tr, x: -80, duration: 300, onComplete: () => tr.destroy() }));
    await this.vuelo(bola, this.meX + 10, this.meY - 30 * this.k, 380, 40);
    bola.stop();
    await this.playAnim(bola, 'taronja_abre');
    bola.destroy();
    await vamos;
    this.appear(this.meSpr);
    this.boxes('yo', true);
    this.cry(this.b.f.yo.m);
    await this.play(inicio(this.b)); // habilidades que se activan al salir
    this.root();
  }

  // brillante: estrellitas alrededor del bicho y sfx/exclamacion
  async destello(spr) {
    avSfx('exclamacion');
    await this.wait(300);
    const cx = spr.x, cy = spr.y - spr.displayHeight * 0.5;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, r = 26 + (i % 2) * 10;
      const st = this.add.image(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'av_brillo').setDepth(9).setScale(0);
      this.tweens.add({ targets: st, scale: { from: 0, to: 1.4 }, angle: 90, duration: 220, delay: i * 70, yoyo: true, onComplete: () => st.destroy() });
    }
    this.tweens.add({ targets: spr, alpha: 0.5, duration: 90, yoyo: true, repeat: 3, delay: 100 });
    await this.wait(900);
    await this.msg(C().brillante, 700);
  }

  // recuadro pequeño con la habilidad que se acaba de activar ("¡Siestecita de Mantàs!")
  async habPopup(e) {
    const hab = AV.habilidades.habilidades[e.h];
    if (!hab) return;
    const l = this.lado(e) || 'yo';
    const t = kt(this, 0, 0, tx(C().habilidad, { h: hab.nombre, x: nombreDe(e.m) }), KC.acc).setDepth(31);
    const w = Math.ceil(t.width) + 24, h = 26;
    const x = l === 'el' ? 6 : W - w - 6;
    const y = l === 'el' ? this.foeBoxXY[1] + 50 : this.meBoxXY[1] - 28;
    const g = kbox(this, x, y, w, h).setDepth(30);
    t.setPosition(x + 12, y + 9);
    sfx.cursor?.();
    await this.wait(700);
    this.tweens.add({ targets: [g, t], alpha: 0, delay: 500, duration: 250, onComplete: () => { g.destroy(); t.destroy(); } });
  }

  // modo: 'reto' (al empezar), 'pierde' (le has ganado) o 'gana' (te ha ganado). Con retratos con expresión
  // (reglas.caras) sale la cara de E.caras[modo] (por defecto chulo / triste / feliz); si no, el dibujo de entrenadores/.
  // la placa con el nombre del entrenador (al empezar el combate), debajo de su retrato
  placaEntrenador(texto) {
    const t = kt(this, this.foeX, 0, texto, KC.ink).setOrigin(0.5, 0).setDepth(7);
    const w = Math.min(W - 8, t.width + 26), h = t.height + 16; // el marco del kit es grueso: el texto, dentro
    const x = Phaser.Math.Clamp(Math.round(this.foeX - w / 2), 4, W - w - 4);
    const b = kbox(this, x, this.foeY + 2, w, h).setDepth(6);
    t.setPosition(x + w / 2, this.foeY + 2 + 8);
    return [b, t];
  }

  trainerImg(modo) {
    const E = this.E, C = AV.reglas.caras;
    const id = E.retrato && (C.alias[E.retrato] || E.retrato);
    if (id && C.ids.includes(id)) {
      const cara = E.caras?.[modo] || { reto: 'chulo', pierde: 'triste', gana: 'feliz' }[modo];
      if (this.textures.exists(`cara_${id}_${cara}`)) return this.add.image(this.foeX, this.foeY, `cara_${id}_${cara}`).setOrigin(0.5, 1).setScale(this.k).setDepth(5);
    }
    const reto = modo === 'pierde'; // como antes: la pose _reto al acabar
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
    // siempre a su tamaño de verdad (si no, un cambio a mitad de otra animación lo dejaba pequeño)
    const s = spr === this.meSpr ? this.escalaYo : spr === this.foeSpr ? this.k : spr.scale;
    this.tweens.add({ targets: spr, scale: { from: s * 0.2, to: s }, duration: 260, ease: 'Back.easeOut' });
  }

  cry(m) { const b = 200 + (especie(m.id).stats.velocidad % 50) * 8; beep(b, 0.08, 'square', 0.05); this.time.delayedCall(90, () => beep(b * 1.3, 0.1, 'square', 0.05)); }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }

  // ---------- menús ----------

  root() {
    if (this.b.debeCambiar) { this.forceSwitch(); return; }
    this.mode = 'root';
    this.busy = false;
    // cada turno empieza en LUCHAR, y la A que pasa los textos no elige nada: solo una A pulsada 350 ms después de
    // salir el menú y de la A anterior (machacándola no cuenta nunca; QA final de Muse)
    this.sel = 0;
    this.menuT0 = performance.now();
    input.consume();
    this.tw.set(tx(C().pregunta, { x: nombreDe(this.b.f.yo.m) }));
    this.tw.skip();
    this.drawRoot();
  }

  drawRoot() {
    const x0 = W - 164, y0 = this.ty;
    this.menuIc.forEach((t) => t.setVisible(false));
    this.menuMk.clear(); this.atBox.setVisible(false); this.atT.setVisible(false);
    this.menuBox.setPosition(x0, y0).setSize(156, 63).setVisible(true);
    C().menu.forEach((s, i) => {
      const t = this.menuT[i].setVisible(true);
      const x = x0 + 26 + (i % 2) * 66, y = y0 + 18 + Math.floor(i / 2) * 18;
      const off = i === 3 && this.opts.tipo !== 'salvaje';
      t.setPosition(x, y).setText(s).setColor(off ? KC.off : i === this.sel ? KC.acc : KC.ink);
      if (i === this.sel) this.menuCur.setPosition(x - 13, y - 2).setVisible(true);
    });
    this.infoT.setVisible(false);
    this.tw.text.setWordWrapWidth(W - 200, true);
  }

  // eficacia de un ataque contra el rival (null si no conoces sus tipos o si el ataque es de estado)
  eficaciaDe(aId) {
    const el = this.b.f.el.m, at = ataque(aId);
    if (!this.conocidos.has(el.id) || !at.potencia) return null;
    return eficaciaContra(at.tipo, el.id);
  }

  // marca de eficacia: ▲▲ (×2 o más, verde), ▲ (×1, blanco), ▼ (×0,5 o menos, naranja), ✕ (×0, gris)
  marca(g, x, y, ef) {
    const tri = (cx, up, col) => {
      g.fillStyle(0x3a2414).fillTriangle(cx - 4, up ? y + 6 : y, cx + 4, up ? y + 6 : y, cx, up ? y - 1 : y + 7);
      g.fillStyle(col).fillTriangle(cx - 3, up ? y + 5 : y + 1, cx + 3, up ? y + 5 : y + 1, cx, up ? y + 1 : y + 5);
    };
    if (ef === 0) { g.lineStyle(2, 0x9a9a9a).lineBetween(x - 3, y, x + 3, y + 6).lineBetween(x + 3, y, x - 3, y + 6); return; }
    if (ef >= 2) { tri(x - 5, true, 0x45c04a); tri(x + 4, true, 0x45c04a); return; }
    if (ef <= 0.5) { tri(x, false, 0xf08a1a); return; }
    tri(x, true, 0xffffff);
  }

  // la lista de ataques: recuerda el último, pero nunca uno sin PP; la A, como en el menú (aCalma)
  abreAtaques() {
    const ats = this.b.f.yo.m.ataques;
    if (!ats[this.msel] || (ats[this.msel].pp <= 0 && ats.some((x) => x.pp > 0))) this.msel = Math.max(0, ats.findIndex((x) => x.pp > 0));
    this.mode = 'moves';
    this.menuT0 = performance.now();
    this.drawMoves();
  }

  drawMoves() {
    const y0 = this.ty;
    this.menuBox.setPosition(8, y0).setSize(W - 16, 63).setVisible(true);
    const m = this.b.f.yo.m;
    const g = this.menuMk.clear();
    for (let i = 0; i < 4; i++) {
      const t = this.menuT[i].setVisible(true).setLetterSpacing(-1);
      const a = m.ataques[i];
      const x = 22 + (i % 2) * 140, y = y0 + 12 + Math.floor(i / 2) * 13;
      const ic = this.menuIc[i];
      if (a) ic.setTexture(tipoKey(ataque(a.id).tipo)).setPosition(x + 10, y - 2).setVisible(true);
      else ic.setVisible(false);
      t.setPosition(x + 24, y).setText(a ? ataque(a.id).nombre : '-').setColor(!a ? KC.off : i === this.msel ? KC.acc : a.pp > 0 ? KC.ink : KC.red);
      if (i === this.msel) this.menuCur.setPosition(x - 3, y - 2).setVisible(true);
      const ef = a ? this.eficaciaDe(a.id) : null;
      if (ef != null) this.marca(g, x + 128, y, ef);
    }
    const a = m.ataques[this.msel];
    if (a) {
      const at = ataque(a.id);
      const c = C();
      this.infoT.setVisible(true).setPosition(22, y0 + 38).setLetterSpacing(-1)
        .setText(tx(c.infoAtaque, { t: at.tipo.toUpperCase(), p: at.potencia || '-', a: at.precision, n: a.pp, m: at.pp })).setColor(KC.soft);
      // la caja del texto del ataque crece con el texto y queda justo encima del menú, a la izquierda (sin pisar la
      // placa del bicho, que va a la derecha)
      this.atT.setText(at.texto || '');
      const n = this.atT.getWrappedText(at.texto || '').length;
      const h = 24 + n * 10;
      this.atBox.setPosition(4, y0 - h - 2).setSize(150, h).setVisible(true);
      this.atT.setPosition(14, y0 - h - 2 + 11).setVisible(true);
    }
    this.tw.text.setText('');
  }

  async forceSwitch() {
    this.mode = 'overlay';
    const i = await this.party('cambio', true);
    this.tw.text.setWordWrapWidth(W - 68, true);
    this.fotoSt();
    const ev = sacar(this.b, i);
    this.meSpr.setTexture(espaldaBicho(this.b.f.yo.m)).setVisible(false);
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
      if (this.sel === 0) { this.abreAtaques(); return; }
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
        if (this.opts.tipo !== 'salvaje') { this.busy = true; this.tw.text.setWordWrapWidth(W - 68, true); await this.msg(this.E ? tx(C().noHuirDe, { e: this.quien() }) : C().noHuir); this.root(); return; }
        this.doTurn({ tipo: 'huir' });
      }
      return;
    }
    if (this.mode === 'moves') {
      const a = this.b.f.yo.m.ataques[this.msel];
      if (!a) return;
      if (a.pp <= 0 && this.b.f.yo.m.ataques.some((x) => x.pp > 0)) { this.busy = true; this.tw.text.setWordWrapWidth(W - 68, true); await this.msg(C().sinPP, 900); this.busy = false; this.abreAtaques(); return; }
      this.doTurn({ tipo: 'ataque', i: a.pp > 0 ? this.msel : -1 });
    }
  }

  async doTurn(accion) {
    this.busy = true;
    this.mode = 'play';
    this.hideMenu();
    this.tw.text.setWordWrapWidth(W - 68, true);
    if (accion.tipo === 'objeto') await this.msg(tx(C().usaObjeto, { o: U.objetos[accion.id].nombre }), 800);
    if (accion.tipo === 'bola') await this.msg(tx(C().lanza, { o: U.objetos[accion.id].nombre }), 500);
    this.fotoSt(); // los iconos de estado de antes del turno
    const ev = turno(this.b, accion);
    await this.play(ev);
    if (this.b.fin) { this.end(); return; }
    this.root();
  }

  // ---------- contar los sucesos ----------

  async play(evs) {
    for (const e of evs) await this.event(e);
    this.shownSt = {}; this.expVis = null; // al acabar de contarlo, lo que hay de verdad
    this.refreshBoxes();
  }

  lado(e) { return e.lado || (e.m === this.vis.yo ? 'yo' : e.m === this.vis.el ? 'el' : null); }

  async event(e) {
    const c = C();
    const v = e.v ? { ...e.v } : {};
    if (v.s) v.s = c.estadisticas[v.s] || v.s;
    switch (e.t) {
      case 'msg': {
        let k = e.k;
        if (k === 'huyes') avSfx('huir');
        if ((k === 'sube' || k === 'baja') && e.lado) this.fxStat(k === 'sube' ? 'subir_stat' : 'bajar_stat', e.lado);
        await this.msg(tx(c[k] || k, v), 1100);
        break;
      }
      case 'usa': {
        const k = e.lado === 'yo' ? 'usa' : this.opts.tipo === 'salvaje' ? 'usaSalvaje' : 'usaRival';
        await this.msg(tx(c[k], v), 650);
        await this.lunge(e.lado);
        this.ultimo = { a: e.a, lado: e.lado, hecho: false };
        break;
      }
      case 'dano': {
        const l = this.lado(e);
        if (e.k) await this.msg(tx(c[e.k], v), 800);
        if (l) {
          // el golpe de un ataque: su efecto encima del que lo recibe (efectos/<tipo>.png)
          const u = this.ultimo;
          if (!e.k && u && !u.hecho && u.lado !== l) { u.hecho = true; await this.fxAtaque(u.a, l); }
          if (e.n > 0) { if (!avSfx(e.k ? 'bajar_ps' : e.ef > 1 ? 'golpe_eficaz' : e.ef < 1 ? 'golpe_poco' : 'golpe')) (l === 'el' ? sfx.hitFoe : sfx.hitMe)(); await this.flash(l === 'el' ? this.foeSpr : this.meSpr); }
          await this.hp(l, e.ps ?? e.m.ps); // los PS de ese momento, no los del final del turno
        }
        break;
      }
      case 'cura': {
        const l = this.lado(e);
        if (l) { this.fxStat('curar', l); await this.hp(l, e.ps ?? e.m.ps); }
        if (e.objeto) await this.msg(tx(c.cura, { x: nombreDe(e.m), n: e.n }), 900);
        else if (e.k) await this.msg(tx(c[e.k], v), 900);
        else await this.msg(tx(c.curaPs, { x: nombreDe(e.m), n: e.n }), 900); // ninguna cura sin decirlo
        break;
      }
      case 'limpia': { const l = this.lado(e); if (l) this.ponSt(l, e.st); } this.refreshBoxes(); await this.msg(tx(c.limpia, { x: nombreDe(e.m) }), 900); break;
      case 'estado': {
        { const l = this.lado(e); if (l) this.ponSt(l, e.k === 'despierta' ? null : e.st ?? e.k); }
        this.refreshBoxes();
        const k = e.k === 'dormido' ? 'dormidoPuesto' : e.k;
        if (e.k !== 'despierta') avSfx('estado');
        await this.msg(tx(c[k], v), 1000);
        break;
      }
      case 'ko': {
        const l = this.lado(e);
        const spr = l === 'el' ? this.foeSpr : this.meSpr;
        if (!avSfx('debilitado')) { beep(300, 0.25, 'triangle', 0.06); this.time.delayedCall(180, () => beep(160, 0.3, 'triangle', 0.06)); }
        await new Promise((r) => this.tweens.add({ targets: spr, y: spr.y + 40, alpha: 0, duration: 380, onComplete: r }));
        const k = l === 'yo' ? 'ko' : this.opts.tipo === 'salvaje' ? 'koSalvaje' : 'koRival';
        await this.msg(tx(c[k], v), 1000);
        break;
      }
      case 'sale': {
        if (e.lado === 'el') {
          this.foeSpr.setTexture(frenteBicho(e.m)).setPosition(this.foeX, this.foeY).setVisible(false);
          this.vis.el = e.m;
          this.shown.el = e.ps ?? e.m.ps;
          if ('st' in e) this.ponSt('el', e.st);
          this.refreshBoxes();
          await this.msg(tx(c.saca, { e: this.E?.nombre || '', x: nombreDe(e.m) }), 900);
          this.appear(this.foeSpr);
          visto(e.m.id);
        } else {
          this.meSpr.setTexture(espaldaBicho(e.m)).setPosition(this.meX, this.meY).setVisible(false);
          this.vis.yo = e.m;
          this.shown.yo = e.ps ?? e.m.ps;
          if ('st' in e) this.ponSt('yo', e.st);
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
        this.meSpr.setTexture(espaldaBicho(e.sale)).setScale(this.escalaYo);
        this.vis.yo = e.sale;
        this.shown.yo = e.ps ?? e.sale.ps;
        if ('st' in e) this.ponSt('yo', e.st);
        this.shown.exp = this.expFrac(e.sale);
        this.refreshBoxes();
        this.appear(this.meSpr);
        this.cry(e.sale);
        await this.wait(300);
        break;
      }
      case 'exp': {
        await this.msg(tx(e.resto ? c.expResto : c.exp, { x: nombreDe(e.m), n: e.n }), 900);
        if (e.m === this.vis.yo) {
          // la barra se llena hasta el final si sube de nivel; lo que sobra se ve después de cada "sube al nivel"
          this.expVis = { m: e.m, nivel: e.nivel0 ?? e.m.nivel, meta: e.exp1 ?? e.m.exp };
          this.refreshBoxes();
          await this.expBar(e.m);
        }
        break;
      }
      case 'nivel': {
        const mio = e.m === this.vis.yo;
        if (mio && this.shown.exp < 1 && this.expVis?.m === e.m) await this.expBar(e.m, 1); // por si acaso, llena antes
        if (mio) await new Promise((r) => this.time.delayedCall(260, r)); // que se vea llena un momento
        avJingle('jingle_subir_nivel') || sfx.fanfare();
        if (mio) {
          if (this.expVis?.m === e.m) this.expVis.nivel = e.nivel;
          this.shown.yo = e.ps ?? e.m.ps; this.shown.exp = 0; this.refreshBoxes();
        }
        await this.msg(tx(e.gana > 0 ? c.nivelPs : c.nivel, { x: nombreDe(e.m), n: e.nivel, p: e.gana }), 1200);
        if (mio) await this.expBar(e.m);
        break;
      }
      case 'aprende': await this.learn(e.m, e.a); break;
      case 'bola': await this.ball(e); break;
      case 'hab': await this.habPopup(e); break;
      default: break;
    }
  }

  // ---------- efectos (public/assets/efectos/) ----------

  centro(l) {
    const spr = l === 'el' ? this.foeSpr : this.meSpr;
    return [spr.x, spr.y - spr.displayHeight * 0.45];
  }

  // tira de 4 fotogramas de 64×64; los de proyectil (fuego, agua, petardo) viajan los 2 primeros del atacante al defensor
  async fxAtaque(aId, l) {
    const t = String(ataque(aId)?.tipo || 'normal').toLowerCase();
    const key = this.textures.exists(`fx_${t}`) ? `fx_${t}` : 'fx_golpe';
    const [x, y] = this.centro(l);
    const sp = this.add.sprite(x, y, key, 0).setDepth(8).setScale(this.k * 1.25);
    if (['fuego', 'agua', 'petardo'].includes(t)) {
      const [x0, y0] = this.centro(l === 'el' ? 'yo' : 'el');
      sp.setPosition(x0, y0);
      await new Promise((r) => this.tweens.add({ targets: sp, x, y, duration: 260, onUpdate: (tw) => sp.setFrame(tw.progress < 0.5 ? 0 : 1), onComplete: r }));
      for (const f of [2, 3]) { sp.setFrame(f); await this.wait(100); }
      sp.destroy();
      return;
    }
    await new Promise((r) => { sp.once('animationcomplete', r); sp.play(key); });
    sp.destroy();
  }

  // curar (PS que suben), subir_stat (flechas rojas) y bajar_stat (flechas azules): suben o bajan parpadeando
  fxStat(key, l) {
    const [x, y] = this.centro(l);
    const dy = key === 'bajar_stat' ? 14 : -14;
    avSfx(key === 'curar' ? 'curar_item' : key);
    const im = this.add.image(x, y - dy / 2, `fx_${key}`).setDepth(8).setScale(this.k);
    this.tweens.add({ targets: im, y: y + dy / 2, duration: 650, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: im, alpha: 0.25, duration: 110, yoyo: true, repeat: 2, onComplete: () => this.tweens.add({ targets: im, alpha: 0, duration: 120, onComplete: () => im.destroy() }) });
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

  // fracción de la barra para la exp que se está enseñando (expVis: nivel y exp a los que va la narración)
  expFracVis(m) {
    const v = this.expVis;
    if (!v || v.m !== m) return this.expFrac(m);
    const a = expDeNivel(v.nivel), b = expDeNivel(v.nivel + 1);
    return Phaser.Math.Clamp((v.meta - a) / (b - a), 0, 1);
  }

  expBar(m, hasta) {
    const to = hasta ?? this.expFracVis(m);
    if (to > this.shown.exp) avSfx('exp', 0.6);
    return new Promise((r) => {
      this.tweens.addCounter({
        from: this.shown.exp, to, duration: 450,
        onUpdate: (tw) => { this.shown.exp = tw.getValue(); this.refreshBoxes(); },
        onComplete: () => { this.shown.exp = to; this.refreshBoxes(); r(); },
      });
    });
  }

  // aprender un ataque con 4 ya sabidos: se puede volver atrás en cada paso (con "No" o con B)
  async learn(m, a) {
    const c = C();
    const nom = ataque(a).nombre;
    if (m.ataques.length < 4) { aprender(m, a); sfx.confirm(); await this.msg(tx(c.aprende, { x: nombreDe(m), a: nom }), 1100); return; }
    const v = { x: nombreDe(m), a: nom };
    const pregunta = (t, ops, alMover) => { const ch = [...ops]; ch.conB = true; ch.alMover = alMover; return say1(this, t, {}, ch); };
    let paso = 'quiere', antes = 'quiere', k = -1;
    for (let vueltas = 0; vueltas < 50; vueltas++) {
      if (paso === 'quiere') {
        this.fichasAtaque(m, a);
        const r = await pregunta(tx(c.aprendeLleno, v), [c.aprendeSi, c.aprendeNo]);
        antes = 'quiere'; paso = r === 0 ? 'cual' : 'seguroNo';
      } else if (paso === 'cual') {
        // arriba la ficha del nuevo y debajo la del que tengas marcado, para comparar
        this.fichasAtaque(m, a, 0);
        k = await pregunta(c.olvidaCual, [...m.ataques.map((x) => ataque(x.id).nombre), c.aprendeNinguno || c.aprendeNo], (ci) => this.fichasAtaque(m, a, ci));
        if (k === -1) paso = 'quiere';
        else if (k >= m.ataques.length) { antes = 'cual'; paso = 'seguroNo'; } else paso = 'confirma';
      } else if (paso === 'confirma') {
        const b = ataque(m.ataques[k].id).nombre;
        this.fichasAtaque(m, a, k);
        const r = await pregunta(tx(c.seguroOlvida, { ...v, b }), [c.si, c.no]);
        if (r === 0) {
          this.fichasAtaque();
          aprender(m, a, k);
          sfx.confirm();
          await this.msg(tx(c.olvida, { ...v, b }), 1400);
          return;
        }
        paso = 'cual';
      } else if (paso === 'seguroNo') {
        this.fichasAtaque(m, a);
        const r = await pregunta(tx(c.seguroNoAprende, v), [c.si, c.no]);
        if (r === 0) break;
        paso = r === -1 ? antes : 'cual'; // "No": vuelve a la pregunta de qué ataque olvidar
      }
    }
    this.fichasAtaque();
    await this.msg(tx(c.noAprende, v), 1000);
  }

  // fichas para decidir qué ataque olvidar: la del nuevo (a) arriba y, si k es uno de los que sabe, la suya debajo.
  // Sin argumentos, las quita. Van encima del combate y por encima de las opciones del diálogo.
  fichasAtaque(m, a, k) {
    (this.fichaObjs || []).forEach((o) => o.destroy());
    this.fichaObjs = [];
    if (!m) return;
    const F = C().fichaAtaque;
    const keep = (o) => { this.fichaObjs.push(o.setDepth(950)); return o; };
    const una = (y, id, pp, etiqueta, color) => {
      const at = ataque(id);
      const n = (x) => (x ? x : F.nada);
      // (QA tramo 2: «NUEVO» y «EL QUE OLVIDA» quedaban pegados al marco: todo 4 px más abajo y 4 px más adentro)
      keep(kbox(this, 6, y, W - 12, 100));
      keep(kt(this, 22, y + 22, etiqueta, color));
      const tt = keep(kt(this, W - 22, y + 22, at.tipo.toUpperCase(), KC.ink)).setOrigin(1, 0);
      keep(this.add.image(tt.x - tt.width - 4, y + 18, tipoKey(at.tipo)).setOrigin(1, 0));
      keep(kt(this, 22, y + 34, at.nombre, KC.acc));
      keep(kt(this, W - 22, y + 34, tx(F.pp, { n: pp, m: at.pp }), KC.ink)).setOrigin(1, 0);
      keep(kt(this, 22, y + 46, `${tx(F.potencia, { n: n(at.potencia) })}   ${tx(F.precision, { n: n(at.precision) })}`, KC.soft));
      keep(kt(this, 22, y + 58, at.texto || '', KC.ink).setWordWrapWidth(W - 44, true).setLineSpacing(1));
    };
    una(4, a, ataque(a).pp, F.nuevo, KC.green);
    if (k != null && k >= 0 && k < m.ataques.length) una(106, m.ataques[k].id, m.ataques[k].pp, F.marcado, KC.red);
  }


  // el prota de espaldas lanza (entrenadores/prota_*_lanza.png, 5 fotogramas; en el 4º sale la naranja).
  // Devuelve la Taronja girando (anim/taronja_vuelo) en la mano, ya en la escena.
  async lanzar(desde = true) {
    const key = `lanza_${av.prota?.sexo === 'chica' ? 'chica' : 'chico'}`;
    const px = Math.max(30, this.meX - 46);
    const tr = this.add.sprite(px, this.meY + 6, key, 0).setOrigin(0.5, 1).setScale(this.k).setDepth(7);
    if (desde) await new Promise((r) => this.tweens.add({ targets: tr, x: { from: -60, to: px }, duration: 320, ease: 'Cubic.easeOut', onComplete: r }));
    const bola = await new Promise((r) => {
      tr.on('animationupdate', (an, fr) => {
        if (fr.index !== 4) return;
        avSfx('lanzar');
        r(this.add.sprite(tr.x + 18 * this.k, tr.y - 70 * this.k, 'an_taronja_vuelo', 0).setDepth(15).play('taronja_vuelo'));
      });
      tr.play(key);
    });
    tr.once('animationcomplete', () => this.tweens.add({ targets: tr, x: -80, duration: 300, delay: 150, onComplete: () => tr.destroy() }));
    return bola;
  }

  // vuelo en parábola hasta (x, y)
  vuelo(bola, x, y, ms = 520, alto = 70) {
    const x0 = bola.x, y0 = bola.y;
    return new Promise((r) => this.tweens.addCounter({
      from: 0, to: 1, duration: ms, onComplete: r,
      onUpdate: (tw) => { const p = tw.getValue(); bola.setPosition(Phaser.Math.Linear(x0, x, p), Phaser.Math.Linear(y0, y, p) - Math.sin(p * Math.PI) * alto); },
    }));
  }

  playAnim(sp, key) { return new Promise((r) => { sp.once('animationcomplete', r); sp.play(key); }); }

  // la Taronja vuela, se abre y absorbe al bicho, cae, tiembla 1-3 veces y... ¡capturado! (o revienta y se escapa)
  async ball(e) {
    const bola = await this.lanzar();
    // QA final: la Llimona no se dibuja como una Taronja: el mismo dibujo con el tono girado (reglas > objetos > tono)
    const tono = AV.reglas.objetos[e.bola]?.tono;
    if (tono) bola.preFX?.addColorMatrix().hue(tono);
    const tx0 = this.foeX, ty0 = this.foeY - 40 * this.k;
    await this.vuelo(bola, tx0, ty0);
    bola.stop();
    beep(880, 0.06);
    // se abre con luz naranja y el bicho entra
    this.foeSpr.setTintFill(0xffcf3f);
    this.tweens.add({ targets: this.foeSpr, scale: 0.05, y: ty0 + 6, duration: 320 });
    avSfx('abrir_taronja');
    await this.playAnim(bola, 'taronja_abre');
    this.foeSpr.setVisible(false);
    bola.setTexture('an_taronja_tiembla', 1);
    await new Promise((r) => this.tweens.add({ targets: bola, y: this.foeY - 16, duration: 280, ease: 'Bounce.easeOut', onComplete: r }));
    for (let i = 0; i < e.meneos; i++) {
      await this.wait(360);
      if (!avSfx('tiembla')) beep(330, 0.05, 'triangle', 0.05);
      await this.playAnim(bola, 'taronja_tiembla');
    }
    await this.wait(360);
    const c = C();
    if (e.ok) {
      avJingle('jingle_captura') || sfx.fanfare();
      await this.playAnim(bola, 'taronja_exito');
      bola.setTexture('an_taronja_tiembla', 1).setTint(0xbbbbbb);
      await this.msg(tx(c.capturado, { x: nombreDe(e.m) }), 1500);
      this.caught = e.m;
    } else {
      this.foeSpr.clearTint().setVisible(true).setScale(this.k * 0.2).setPosition(this.foeX, this.foeY);
      this.tweens.add({ targets: this.foeSpr, scale: this.k, duration: 260, ease: 'Back.easeOut' });
      avSfx('escapa');
      await this.playAnim(bola, 'taronja_falla');
      bola.destroy();
      this.cry(e.m);
      await this.msg(c.escapa[Math.min(c.escapa.length - 1, Math.max(0, e.meneos - 1))], 1000);
    }
  }

  // ---------- final ----------

  async end() {
    const c = C();
    const fin = this.b.fin;
    const E = this.E;
    const tras = { tipo: this.opts.tipo, id: this.opts.id, resultado: fin, legendario: this.opts.legendario };
    this.busy = true;
    if (fin === 'victoria' || fin === 'captura') music(AV.audio.victoria);
    if (fin === 'derrota') { music(null); avJingle('jingle_derrota'); }
    if (fin === 'victoria' && E) {
      const tr = this.trainerImg('pierde');
      this.foeSpr.setVisible(false);
      this.tweens.add({ targets: tr, x: { from: W + 60, to: this.foeX }, duration: 400 });
      await this.msg(tx(c.victoria, { e: `${E.clase} ${E.nombre}` }), 1100);
      await this.msg(`${E.nombre.toUpperCase()}: ${U.entrenadores[this.opts.id].gana}`, 2200);
      const n = this.opts.sinPremio ? 0 : plataPremio(E, this.eqDef) * multPlata(this.b);
      av.plata += n;
      if (!av.vencidos.includes(this.opts.id)) av.vencidos.push(this.opts.id);
      sfx.fanfare();
      await this.msg(this.opts.sinPremio ? c.sinPremio : tx(c.plata, { n }), 1100);
    }
    if (fin === 'captura') await this.afterCatch(this.caught);
    if (fin === 'derrota') {
      if (E && U.entrenadores[this.opts.id].pierde) {
        const tr = this.trainerImg('gana');
        this.tweens.add({ targets: tr, x: { from: W + 60, to: this.foeX }, duration: 400 });
        this.foeSpr.setVisible(false);
        await this.msg(`${E.nombre.toUpperCase()}: ${U.entrenadores[this.opts.id].pierde}`, 2200);
      }
      if (this.opts.id === 'fredy1') {
        // la primera vez con Fredy no pasa nada si pierdes: la historia sigue
        await this.msg(c.fredyNoPierdes, 1800);
        curarTodo();
      } else {
        await this.msg(c.derrota, 1300);
        await this.msg(c.derrotaTodo, 1200);
        const antes = av.plata;
        av.plata = Math.floor(av.plata * (1 - AV.reglas.derrota.pierdes));
        await this.msg(antes > 0 ? tx(c.pierdesPlata, { n: antes - av.plata, q: av.plata }) : c.sinPlata, 2000);
        if (c.derrotaFrase) await this.msg(tx(c.derrotaFrase), 1500);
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
    if (m.brillante && !av.brillantes.includes(m.id)) av.brillantes.push(m.id);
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
    // escenas/evolucion_fondo.png: el bicho en el centro, sobre la plataforma
    const bg = this.add.rectangle(0, 0, W, H, 0x1a1040).setOrigin(0).setDepth(15);
    const fondo = cover(this, 'esc_evolucion_fondo', { y: 0, h: this.ty }).setDepth(16);
    const s = fondo.displayHeight / 213;
    const yC = Math.round(this.ty - (213 - 184) * s);
    const a = this.add.image(W / 2, yC, frenteBicho(m)).setOrigin(0.5, 1).setDepth(17);
    const nuevoId = especie(antesId).evoluciona_a;
    if (m.brillante) await cargarBrillantes(this, [nuevoId]);
    const b = this.add.image(W / 2, yC, frenteBicho({ id: nuevoId, brillante: m.brillante })).setOrigin(0.5, 1).setDepth(17).setVisible(false);
    const antesTema = musicKey();
    music(AV.audio.evolucion);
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
    bg.destroy(); fondo.destroy(); a.destroy(); b.destroy();
    music(antesTema);
  }

  // ---------- bucle ----------

  update(time, delta) {
    this.tw.update(delta);
    if (this.msgDone) {
      this.arrow.setVisible(this.tw.done).setY(this.ty + 41 + (Math.floor(time / 300) % 2) * 2);
      if (this.tw.done) this.msgT += delta;
      if (input.a || input.b) {
        const soloA = input.a && !input.b;
        input.consume();
        if (!this.tw.done) { if (!(textoCfg.mantenerA && soloA)) this.tw.skip(); return; }
      }
      else if (!(this.tw.done && this.msgT > this.msgWait)) return;
      if (!this.tw.done) return;
      if (this.msgCola?.length) { this.tw.set(this.msgCola.shift()); this.msgT = 0; return; }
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
      if (input.aCalma(this.menuT0)) { input.consume(); sfx.confirm(); this.choose(); } else if (input.a) input.consume();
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
      if (input.aCalma(this.menuT0)) { input.consume(); sfx.confirm(); this.choose(); } else if (input.a) input.consume();
      if (input.b) { input.consume(); this.root(); }
    }
  }
}
