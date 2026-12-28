import { AV } from '../../data/aventura.js';
import gimnasios from '../../data/historia/gimnasios.json';
import { input } from '../../systems/input.js';
import { addText, COLORS, W, H } from '../../systems/dialog.js';
import { sfx } from '../../systems/sfx.js';
import { standFrame, DIRS } from '../BootScene.js';
import { crearBicho } from '../../systems/bichos.js';
import { av, guardar, flag, setFlag, vencido, curarTodo } from '../../systems/aventura.js';
import { U, say, say1, tx, jingle, prota } from './avui.js';
import { avSfx, music, temaDeMapa } from '../../systems/avaudio.js';
import { premioLider } from './acto2.js';
import { escena } from './escenas.js';

// Fase 5 del acto 3 (docs/aventura-fase5.md), como métodos de AvWorldScene: la pesca (Canya de Gregor y caña vieja),
// la Barca de l'Albufera, la escena de la Senyora con el primer combate contra Javi, Fredy 5, el gimnasio de Gregor
// (puntos de pesca, caseta y palancas que giran las pasarelas), el puerto y los bichos quietos (el Tortugàs de la isla).
const T = 16;
const footX = (x) => x * T + T / 2;
const footY = (y) => y * T + T - 2;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const G = gimnasios;

export const acto3 = {
  // ---------- al crear el mapa ----------
  setupActo3() {
    const d = this.def;
    this.pesca = null;
    this.pasarelas = null;
    this.luz = null;
    // casillas sólidas por objetos (para la barca: el agua se navega, los objetos no)
    this.objSolid = new Uint8Array(this.M.W * this.M.H);
    for (const o of d.objetos || []) {
      if (!o.s) continue;
      const [x0, y0, x1, y1] = o.s;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < this.M.W && y < this.M.H) this.objSolid[y * this.M.W + x] = 1;
    }
    // si vienes en barca a un sitio sin agua debajo, te bajas
    if (flag('barcaOn') && !this.aguaNavegable(av.x, av.y)) av.flags.barcaOn = false;
    // objetos que se quitan con un flag (la cuerda de la caseta de Gregor)
    this.children.list.forEach((im) => {
      const o = (d.objetos || []).find((q) => q.cerrojo && im.texture?.key === q.img && Math.abs(im.y - (q.fila + 1) * T) < 1);
      if (o) {
        im.cerrojoFlag = o.cerrojo;
        im.onTex = o.on || null; // con 'on' cambia de dibujo (las puertas del club de Villa); si no, desaparece (la cuerda)
        if (flag(o.cerrojo)) { if (o.on) im.setTexture(o.on); else im.setVisible(false); }
      }
    });
    // las barcas de los reclutas del lago
    for (const a of this.actors) {
      if (a.def?.barca && a.sprite) {
        a.barcaIm = this.add.image(footX(a.x), footY(a.y) + 6, 'exterior/barca_remos').setOrigin(0.5, 1).setDepth(a.sprite.depth - 1);
      }
    }
    // la luz de la Senyora (después del combate contra Javi)
    if (av.mapa === 'albufera' && flag('javiAlbufera')) this.ponerLuz();
    // gimnasio de Gregor: burbujas en los puntos que quedan, pasarelas y palancas
    if (d.gregor) this.setupGregor();
  },

  // ---------- agua ----------
  celdaDelante() {
    const [dx, dy] = DELTA[av.dir];
    return [av.x + dx, av.y + dy];
  },
  aguaEn(x, y) { return !!this.M.cell(x, y)?.agua; },
  aguaNavegable(x, y) { return this.def.barca && this.aguaEn(x, y) && !this.objSolid?.[y * this.M.W + x]; },
  enBarca() { return flag('barcaOn'); },

  // ¿se puede pisar esta casilla por lo del acto 3? true = sí (aunque el tile sea sólido); false = no; null = lo de siempre
  pisableActo3(x, y) {
    if (this.palancas?.some((q) => q.x === x && q.y === y)) return false; // las palancas no se pisan
    if (this.pasarelas && this.pasarelaCubre(x, y)) return true;
    if (this.enBarca() && this.aguaNavegable(x, y)) return true;
    return null;
  },

  // ---------- la Barca ----------
  async subirBarca() {
    const [x, y] = this.celdaDelante();
    if (!this.aguaEn(x, y)) { await this.talk([['', U.barca.noAgua]]); return; }
    if (!this.aguaNavegable(x, y) || this.actorAt(x, y)) { await this.talk([['', U.barca.noAqui]]); return; }
    this.busy = true;
    const r = await say1(this, U.barca.pregunta, {}, [U.barca.si, U.barca.no]);
    if (r !== 0) { this.busy = false; return; }
    av.flags.barcaOn = true;
    avSfx('chapoteo');
    av.x = x; av.y = y;
    this.ponerBici();
    this.tweens.add({ targets: this.player, x: footX(x), y: footY(y), duration: 260, onComplete: () => { this.sortDepths(); this.busy = false; } });
  },

  // paso en barca: al tocar tierra te bajas
  pasoBarca(nx, ny) {
    if (!this.enBarca()) return false;
    if (this.aguaNavegable(nx, ny)) return false; // sigue navegando
    if (this.solidAt(nx, ny)) return false;
    av.flags.barcaOn = false;
    avSfx('chapoteo');
    this.ponerBici();
    return false; // y el paso sigue como siempre (ya a pie)
  },

  // ---------- la pesca ----------
  // con la Canya (o con la caña vieja en el gimnasio de Gregor), mirando al agua
  tieneCana() { return flag('canya') || (this.def.gregor && flag('canaVieja')); },

  async aguaDelante() {
    const [x, y] = this.celdaDelante();
    if (!this.aguaEn(x, y)) return false;
    // puntos de pesca del gimnasio de Gregor
    const gp = this.puntoGregor(x, y);
    if (gp != null) { await this.pescar({ punto: gp }); return true; }
    if (this.def.gregor) return false;
    const cana = this.tieneCana(), barca = flag('barca') && this.def.barca && !this.enBarca();
    if (!cana && !barca) return false;
    if (cana && barca && this.aguaNavegable(x, y)) {
      this.busy = true;
      const r = await say1(this, U.barca.queHaces, {}, [U.barca.pescar, U.barca.subir, U.barca.nada]);
      this.busy = false;
      if (r === 0) await this.pescar({});
      else if (r === 1) await this.subirBarca();
      return true;
    }
    if (cana) { await this.pescar({}); return true; }
    if (barca) { await this.subirBarca(); return true; }
    return false;
  },

  // desde la mochila (objetos clave con 'usa')
  async usarClaveMundo(k) {
    const [x, y] = this.celdaDelante();
    if (k === 'canya') {
      if (!this.aguaEn(x, y)) { await this.talk([['', U.pesca.noAgua]]); return; }
      await this.pescar({});
    } else if (k === 'barca') await this.subirBarca();
  },

  async pescar({ punto }) {
    const P = G.pesca;
    if (!this.tieneCana()) { await this.talk(U.gregor.sinCana); return; }
    if (punto == null && (await this.pescaLuz())) return; // post-juego: la Senyora, en la luz del lago
    const tabla = AV.encuentros[av.mapa]?.pesca;
    if (punto == null && !tabla) { await this.talk([['', U.pesca.nada]]); return; }
    this.busy = true;
    this.walk = null;
    const [cx, cy] = this.celdaDelante();
    // el prota con la caña (sprites/personajes/prota_*_pesca: un fotograma por dirección)
    const antes = this.player.texture.key;
    const enBarca = this.enBarca();
    if (!enBarca) this.player.setTexture(`av_${prota()}_pesca`, Math.max(0, DIRS.indexOf(av.dir)));
    avSfx('lanzar_cana');
    // el corcho en el agua
    const corcho = this.add.graphics().setDepth(footY(cy) + 1);
    const pinta = (dy = 0) => {
      corcho.clear();
      corcho.lineStyle(1, 0xf2ecd8, 0.8).lineBetween(this.player.x + (av.dir === 'left' ? -10 : av.dir === 'right' ? 10 : 4), this.player.y - 22, footX(cx), cy * T + 9 + dy);
      corcho.fillStyle(0xe5484d).fillCircle(footX(cx), cy * T + 9 + dy, 2.5).fillStyle(0xffffff).fillCircle(footX(cx), cy * T + 7 + dy, 1.5);
    };
    pinta();
    // el texto, fijo arriba en la pantalla (al lado del prota se salía por abajo desde la barca, en panorámico)
    const info = addText(this, W / 2, 34, U.pesca.lanzas, COLORS.ink).setOrigin(0.5, 0).setDepth(9700).setScrollFactor(0);
    info.setBackgroundColor?.('#fbeed0');
    info.setPadding?.(4, 2, 4, 2);
    const espera = P.esperaMin + Math.random() * (P.esperaMax - P.esperaMin);
    const ventana = av.facil ? P.ventanaFacil : P.ventana;
    // fases: 'espera' (si pulsas A, se escapa), 'pica' (tienes 'ventana' ms para pulsar A)
    const res = await new Promise((resolve) => { this.pesca = { fase: 'espera', t: 0, espera, ventana, resolve, pinta, info }; });
    this.pesca?.ahora?.destroy();
    this.pesca = null;
    corcho.destroy();
    info.destroy();
    if (!enBarca) this.player.setTexture(antes, standFrame(av.dir));
    if (res !== 'ok') {
      await this.talk([['', res === 'pronto' ? U.pesca.pronto : U.pesca.escapa]]);
      return;
    }
    avSfx('chapoteo');
    if (punto != null) { await this.hallazgoGregor(punto); return; }
    this.wild({ ...tabla, prob: 1 });
  },

  updatePesca(delta) {
    const p = this.pesca;
    if (!p) return;
    p.t += delta;
    if (p.fase === 'espera') {
      p.pinta(Math.sin(p.t / 260) * 0.8);
      // una A justo antes de que pique (margenPronto) no cuenta: el que se adelanta un pelín no pierde el bicho
      if (input.a) { input.consume(); if (p.espera - p.t > (G.pesca.margenPronto ?? 500)) { p.resolve('pronto'); return; } }
      if (p.t >= p.espera) {
        p.fase = 'pica'; p.t = 0;
        avSfx('picada');
        sfx.confirm?.();
        this.cameras.main.shake(120, 0.004);
        p.info.setText(U.pesca.pica).setColor(COLORS.acc);
        // «¡AHORA!» en grande en medio de la pantalla, mientras dura la ventana
        p.ahora = addText(this, W / 2, H / 2 - 30, U.pesca.ahora, '#ffd23a', 24).setOrigin(0.5).setDepth(9800).setScrollFactor(0).setStroke('#3a1a0a', 6);
        this.tweens.add({ targets: p.ahora, scale: { from: 1.4, to: 1 }, duration: 180 });
      }
    } else if (p.fase === 'pica') {
      p.pinta(3 + Math.sin(p.t / 40) * 2);
      if (input.a) { input.consume(); p.resolve('ok'); return; }
      if (p.t >= p.ventana) p.resolve('escapa');
    }
  },

  // ---------- gimnasio de Gregor ----------
  setupGregor() {
    const C = G[this.def.gregor];
    this.gregorC = C;
    // burbujas en los puntos que quedan por pescar
    this.burbujas = C.puntos.map(([x, y], i) => {
      if (flag(`gregorPunto${i}`)) return null;
      const b = this.add.image(footX(x), (y + 1) * T - 1, 'interiores/gregor_burbujas').setOrigin(0.5, 1).setDepth(-7);
      this.tweens.add({ targets: b, y: b.y - 2, alpha: 0.6, duration: 600, yoyo: true, repeat: -1, delay: i * 200 });
      return b;
    });
    // pasarelas (estado par = horizontal, impar = vertical) y sus palancas
    if (!Array.isArray(av.flags.gregorPal)) av.flags.gregorPal = [...C.inicio];
    this.pasarelas = C.pasarelas.map(([x, y], i) => ({
      x, y, im: this.add.image(footX(x), y * T + T / 2, 'interiores/gregor_pasarela_h').setDepth(-7).setAngle(av.flags.gregorPal[i] * 90),
    }));
    this.palancas = C.palancas.map(([x, y], i) => ({
      x, y, i, im: this.add.image(footX(x), (y + 1) * T, this.palancaTex(i)).setOrigin(0.5, 1).setDepth((y + 1) * T - 1),
    }));
  },
  palancaTex(i) { return av.flags.gregorPal[i] % 2 ? 'interiores/gregor_palanca_abajo' : 'interiores/gregor_palanca_arriba'; },
  pasarelaCubre(x, y) {
    return this.pasarelas.some((p, i) => {
      const v = av.flags.gregorPal[i] % 2;
      return v ? x === p.x && Math.abs(y - p.y) <= 1 : y === p.y && Math.abs(x - p.x) <= 1;
    });
  },
  puntoGregor(x, y) {
    if (!this.def.gregor) return null;
    const i = this.gregorC.puntos.findIndex(([px, py]) => px === x && py === y);
    return i >= 0 && !flag(`gregorPunto${i}`) ? i : null;
  },

  async hallazgoGregor(i) {
    const C = this.gregorC;
    // a veces pica antes un bicho de agua (el punto sigue con burbujas)
    if (Math.random() < C.probBicho) { this.wild({ ...AV.encuentros[av.mapa].pesca, prob: 1 }); return; }
    const n = C.puntos.filter((_, k) => flag(`gregorPunto${k}`)).length;
    const que = C.hallazgos[Math.min(n, C.hallazgos.length - 1)];
    setFlag(`gregorPunto${i}`);
    if (que === 'llave') setFlag('gregorLlave');
    const b = this.burbujas[i];
    if (b) { this.tweens.killTweensOf(b); b.destroy(); this.burbujas[i] = null; }
    const [x, y] = C.puntos[i];
    const im = this.add.image(footX(x), y * T + 8, `interiores/gregor_${que}`).setOrigin(0.5, 1).setDepth(9500);
    this.tweens.add({ targets: im, y: footY(av.y) - 30, x: this.player.x, duration: 420, ease: 'Quad.easeOut' });
    jingle(this, 'jingle_objeto');
    await this.talk([['', U.gregor[que]]]);
    im.destroy();
    guardar();
  },

  async palanca(p) {
    if (!flag('gregorCaseta')) { await this.talk(U.gregor.palancaCerrada); return; }
    const C = this.gregorC, S = av.flags.gregorPal;
    const pas = this.pasarelas[p.i];
    // no gira si estás encima (no pasa: las palancas están en tierra, pero por si acaso)
    const nuevo = (S[p.i] + 1) % 4;
    const cubreNuevo = nuevo % 2 ? av.x === pas.x && Math.abs(av.y - pas.y) <= 1 : av.y === pas.y && Math.abs(av.x - pas.x) <= 1;
    if (this.pasarelaCubre(av.x, av.y) && !cubreNuevo) { await this.talk(U.gregor.noGira); return; }
    this.busy = true;
    avSfx('palanca');
    S[p.i] = nuevo;
    p.im.setTexture(this.palancaTex(p.i));
    await new Promise((r) => this.time.delayedCall(160, r));
    avSfx('pasarela');
    await new Promise((r) => this.tweens.add({ targets: pas.im, angle: pas.im.angle + 90, duration: C.msGiro, ease: 'Back.easeOut', onComplete: r }));
    guardar();
    this.busy = false;
  },

  // ---------- la Albufera: la Senyora, Javi y la bota de Gregor ----------
  async escenaAlbufera() {
    this.busy = true;
    this.player.stop().setFrame(standFrame(av.dir));
    const A = U.albufera;
    const gregor = this.actors.find((a) => a.def?.id === 'gregorLago');
    const javi = this.actors.find((a) => a.def?.id === 'javiLago');
    if (javi) {
      await say(this, A.llegas);
      if (gregor) {
        this.face(gregor); this.retrato('lider_gregor'); await say(this, A.gregor);
        // QA final: Javi llega justo detrás de los reclutas de la Ruta 7; Gregor te cura antes (A.curaGregor)
        await say(this, A.curaGregor); curarTodo(); jingle(this, 'jingle_curar');
        this.quitarRetrato();
      }
      music('team_visto');
      // escenas/senyora_rodeada: el Team Visto rodea a la Senyora al atardecer
      await escena(this, 'senyora_rodeada', A.senyora);
      this.exclaim(javi.sprite);
      await new Promise((r) => this.time.delayedCall(500, r));
      javi.sprite.setFrame(standFrame('down'));
      this.retrato('boss_javi', true);
      await say(this, A.javi);
      await say(this, [['JAVI', U.entrenadores.javi_albufera.reto]]);
      this.battle({ tipo: 'entrenador', id: 'javi_albufera' });
      return;
    }
    // ya ganaste a Javi (y perdiste después, o recargaste): falta lo de Gregor
    await this.finAlbufera();
  },

  ponerLuz() {
    const [x, y] = this.def.javi?.luz || [14, 2];
    const g = this.add.graphics().setDepth(-7);
    g.fillStyle(0xfff3b0, 0.55).fillEllipse(footX(x) + 8, y * T + 10, 22, 8).fillStyle(0xffffff, 0.8).fillEllipse(footX(x) + 8, y * T + 10, 8, 3);
    this.tweens.add({ targets: g, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
    this.luz = g;
  },

  async despuesJavi() {
    const A = U.albufera;
    setFlag('javiAlbufera');
    const javi = this.actors.find((a) => a.def?.id === 'javiLago');
    const senyora = this.actors.find((a) => a.def?.id === 'senyora');
    const reclutas = this.actors.filter((a) => a.def?.id?.startsWith('reclutaLago'));
    this.retrato('boss_javi');
    await say(this, A.vete.slice(0, 1));
    this.quitarRetrato();
    // Javi salta a una barca y se va remando (con los reclutas)
    if (javi) {
      const [bx, by] = this.def.javi.barca, [sx, sy] = this.def.javi.sale;
      const barca = this.add.image(footX(bx), footY(by) + 6, 'exterior/barca_remos').setOrigin(0.5, 1).setDepth(footY(by));
      avSfx('chapoteo');
      await new Promise((r) => this.tweens.add({ targets: javi.sprite, x: footX(bx), y: footY(by), duration: 400, onComplete: r }));
      javi.sprite.setFrame(standFrame('right'));
      const sale = (t, dx) => this.tweens.add({ targets: t, x: `+=${dx}`, alpha: 0, duration: 2200, ease: 'Sine.easeIn' });
      sale([javi.sprite, barca], footX(sx) - footX(bx));
      reclutas.forEach((rc) => sale([rc.sprite, rc.barcaIm].filter(Boolean), rc.x < 14 ? -200 : 200));
      await say(this, A.vete.slice(1));
      this.actors = this.actors.filter((a) => a !== javi && !reclutas.includes(a));
    }
    music(temaDeMapa(av.mapa));
    // la Senyora se hunde y deja una luz
    if (senyora) {
      await new Promise((r) => this.tweens.add({ targets: senyora.sprite, y: senyora.sprite.y + 10, alpha: 0, duration: 1600, onComplete: r }));
      this.actors = this.actors.filter((a) => a !== senyora);
      this.ponerLuz();
      await say(this, A.sumerge);
    }
    guardar();
    await this.finAlbufera();
  },

  async finAlbufera() {
    const A = U.albufera;
    const gregor = this.actors.find((a) => a.def?.id === 'gregorLago');
    if (gregor) {
      avSfx('picada');
      this.exclaim(gregor.sprite);
      await new Promise((r) => this.time.delayedCall(450, r));
      const bota = this.add.image(gregor.sprite.x, gregor.sprite.y - 48, 'interiores/gregor_bota').setOrigin(0.5, 1).setDepth(9500).setScale(0.2);
      this.tweens.add({ targets: bota, scale: 1, duration: 300, ease: 'Back.easeOut' });
      this.retrato('lider_gregor');
      await say(this, A.bota);
      bota.destroy();
      await say(this, A.seVa);
      this.quitarRetrato();
      gregor.sprite.play('av_lider_gregor_andar_right');
      await new Promise((r) => this.tweens.add({ targets: gregor.sprite, x: footX(this.M.W), alpha: 0, duration: 1800, onComplete: r }));
      this.actors = this.actors.filter((a) => a !== gregor);
    }
    setFlag('gregorBota');
    guardar();
    this.busy = false;
  },

  // ---------- hablar ----------
  async hablarActo3(a) {
    const n = a.def;
    if (n.accion === 'canaVieja') {
      if (flag('canaVieja')) { await this.talk(U.gregor.canaYa); return true; }
      await say(this, U.gregor.cana);
      setFlag('canaVieja');
      jingle(this, 'jingle_objeto');
      await say1(this, U.gregor.canaObj);
      guardar();
      this.busy = false;
      return true;
    }
    if (n.accion === 'caseta') {
      if (!flag('gregorLlave')) { await this.talk(U.gregor.caseta); return true; }
      avSfx('puerta');
      setFlag('gregorCaseta');
      this.children.list.filter((im) => im.cerrojoFlag === 'gregorCaseta').forEach((im) => this.tweens.add({ targets: im, alpha: 0, duration: 300, onComplete: () => im.setVisible(false) }));
      this.actors = this.actors.filter((q) => q !== a);
      await this.talk(U.gregor.abres);
      guardar();
      return true;
    }
    if (n.accion === 'gregorLider') {
      if (vencido('gregor')) { await this.talk([['GREGOR', U.entrenadores.gregor.despues]]); return true; }
      await say(this, U.gregor.lider);
      this.retrato('lider_gregor', true);
      await say(this, [['GREGOR', U.entrenadores.gregor.reto]]);
      this.battle({ tipo: 'entrenador', id: 'gregor' });
      return true;
    }
    if (n.accion === 'puerto') { await this.taquilla(); return true; }
    if (n.accion === 'bichoQuieto') {
      await say(this, U.bichoQuieto[n.bicho]);
      av.flags.quietoPend = n.id;
      this.battle({ tipo: 'salvaje', rival: [crearBicho(n.bicho, n.nivel)] });
      return true;
    }
    return false;
  },

  // A delante de algo del acto 3 (palancas, agua). true = hecho
  async interactActo3() {
    const [x, y] = this.celdaDelante();
    const p = this.palancas?.find((q) => q.x === x && q.y === y);
    if (p) { await this.palanca(p); return true; }
    return this.aguaDelante();
  },

  // el mostrador del puerto: Baleares, próximamente
  async taquilla() {
    const P = U.puerto, D = P.destinos;
    const ids = Object.keys(D);
    const r = await say(this, P.hola, {}, [...ids.map((k) => D[k].nombre), P.nada]);
    const id = ids[r];
    if (!id) { await say(this, P.adios); return; }
    // Baleares (fase 11, con la 6ª medalla): el barco, la escena de llegada y Palma (viajes.js)
    if (D[id].viaje) {
      const ok = await say(this, [['TAQUILLERA', tx(P.confirma, { x: D[id].nombre })]], {}, [P.si, P.no]);
      this.quitarRetrato();
      if (ok === 0) await this.irDeViaje(D[id].viaje);
      return;
    }
    await say(this, [['TAQUILLERA', tx(P.pronto, { x: D[id].nombre })]]);
  },

  // ---------- después de un combate ----------
  async afterActo3(tras) {
    const gana = tras.resultado === 'victoria';
    if (av.flags.quietoPend && tras.tipo === 'salvaje') {
      if (['victoria', 'captura'].includes(tras.resultado)) {
        setFlag(`quieto_${av.flags.quietoPend}`);
        // y se quita ya del mapa (los actores se han montado antes de saber cómo acabó el combate)
        const q = this.actors.find((x) => x.def?.id === av.flags.quietoPend);
        if (q) { q.sprite.destroy(); this.actors = this.actors.filter((x) => x !== q); }
      }
      av.flags.quietoPend = null;
      guardar();
      return false;
    }
    if (tras.id === 'javi_albufera' && gana) { await this.despuesJavi(); return true; }
    if (tras.id === 'fredy5' && gana) {
      this.retrato('fredy');
      setFlag('fredy5');
      await say(this, U.fredy5.despues);
      guardar();
      return true;
    }
    if (tras.id === 'gregor' && gana) {
      await premioLider(this, 'gregor', U.gregor);
      setFlag('canya');
      setFlag('barca');
      guardar();
      return true;
    }
    return false;
  },

  // ---------- después de cada paso ----------
  pasoActo3() {
    // en barca: encuentros en el agua
    if (this.enBarca() && this.walked && this.aguaEn(av.x, av.y)) {
      const Z = AV.encuentros[av.mapa]?.barca;
      if (Z && !(av.flags.repelente > 0) && Math.random() < Z.prob) { this.wild(Z); return true; }
    }
    return false;
  },

  updateActo3(time, delta) {
    this.updatePesca(delta);
    // la barca se mece un poco
    if (this.enBarca() && !this.walk && this.player.anims && !this.player.anims.isPlaying) this.player.play(`av_${prota()}_barca_andar_${av.dir}`, true);
  },
};

