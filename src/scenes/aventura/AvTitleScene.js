import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { hayPartida, cargar, borrar, resumen, av, partidaDe, aplicar } from '../../systems/aventura.js';
import { U, preloadAventura, makeAnims, tx, say1, flujoImportar, flujoExportar, tiempoTxt, cargaPorDetras } from './avui.js';
import { app, mira, actualiza, esperaInstalador, tocaAviso, avisoVisto, instala } from '../../systems/avapp.js';
import { kbox, kt, kcursor, KC, cover, kitTactil } from './kit.js';
import { music, prefetchTemas } from '../../systems/avaudio.js';

const KEY_CONSEJO = 'pol-historia-aventura-instalar'; // el aviso de instalar (src/systems/avapp.js), una vez

// Pantalla de título de la Aventura (docs/aventura-fase1.md, sección 0): "PLATA O LLORO — L'AVENTURA".
// Carga aquí todos los gráficos de la Aventura (una vez) y deja continuar la partida guardada o empezar otra.
export default class AvTitleScene extends Phaser.Scene {
  constructor() { super('AvTitle'); }

  init(data) { this.volver = !!data?.volver; this.tramo = data?.tramo || 0; }

  preload() {
    const T = U.titulo;
    this.cameras.main.setBackgroundColor('#1a1230');
    const t = addText(this, W / 2, H / 2 - 16, T.cargando, COLORS.acc).setOrigin(0.5);
    // barra de carga con porcentaje (QA tramo 2: en el móvil eran unos 12 s sin saber si cargaba)
    const bar = this.add.graphics();
    const pc = addText(this, W / 2, H / 2 + 12, '0 %', COLORS.soft).setOrigin(0.5, 0);
    const pinta = (p) => {
      bar.clear().fillStyle(0x3d2c66).fillRect(40, H / 2, W - 80, 8).fillStyle(0xffcf3f).fillRect(40, H / 2, (W - 80) * p, 8);
      pc.setText(`${Math.floor(p * 100)} %`);
    };
    pinta(0);
    this.load.on('progress', pinta);
    this.load.once('complete', () => { t.destroy(); bar.destroy(); pc.destroy(); });
    preloadAventura(this);
  }

  create() {
    // si recargas la página, el título marca HISTORIA (la última modalidad jugada)
    try { localStorage.setItem('pol-modo', '2'); } catch { /* nada */ }
    this.registry.set('modeSel', 2);
    makeAnims(this);
    cargaPorDetras(this); // lo del mapa y lo demás, bajando por detrás mientras miras el título
    kitTactil(true);
    music(AV.audio.titulo);
    prefetchTemas(); // el resto de temas, por detrás
    // de vuelta de los Viajes (beta): directo a la partida
    if (this.volver && cargar()) { this.scene.start('AvWorld', { cargada: true }); return; }
    this.busy = false;
    const T = U.titulo;
    this.T = T;
    this.cameras.main.setBackgroundColor('#1a1230');
    // fondo (titulo/fondo.png): modo cover, anclado abajo
    const fondo = cover(this, 'tit_fondo');
    const s = fondo.displayHeight / 213;
    // opciones abajo, en una caja semitransparente
    this.hay = hayPartida() && !!cargar();
    this.opts = [...(this.hay ? ['continuar'] : []), 'nueva', ...(this.hay ? ['exportar'] : []), 'importar', 'volver'];
    const bh = 28 + this.opts.length * 16;
    const oy = H - bh - 6;
    this.boxY = oy;
    this.caja = kbox(this, 56, oy, W - 112, bh).setAlpha(0.93);
    this.items = this.opts.map((k, i) => kt(this, 88, oy + 15 + i * 16, T[k]));
    this.cur = kcursor(this, 72, 0).setDepth(5);
    // el logo cae desde arriba con un rebote; la naranja brilla de vez en cuando
    const logo = this.add.image(W / 2, 6, 'tit_logo').setOrigin(0.5, 0);
    this.tweens.add({ targets: logo, y: { from: -110, to: 6 }, duration: 900, ease: 'Bounce.easeOut' });
    const brillo = this.add.image(W / 2 - 144 + 141, 36, 'av_brillo').setScale(0).setDepth(2);
    this.time.addEvent({ delay: 3200, startAt: 1200, loop: true, callback: () => {
      brillo.setPosition(logo.x - 144 + 141, logo.y + 30);
      this.tweens.add({ targets: brillo, scale: { from: 0, to: 1 }, angle: { from: 0, to: 90 }, duration: 260, yoyo: true, ease: 'Sine.easeOut' });
    } });
    // los tres iniciales en la plaza, saltando por turnos
    const logoBottom = 6 + 97;
    const pies = Math.min(oy - 8, H - Math.round(40 * s));
    const esc = pies - 64 < logoBottom + 30 ? 0.5 : 2 / 3;
    this.inis = ['brasilla', 'anguileta', 'xufeta'].map((id, i) => this.add.image(W / 2 + (i - 1) * 92, pies, `b_frente_${id}`).setOrigin(0.5, 1).setScale(esc));
    let turno = 0;
    this.time.addEvent({ delay: 520, loop: true, callback: () => {
      const im = this.inis[turno++ % 3];
      this.tweens.add({ targets: im, y: pies - 14, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    } });
    // fuegos artificiales en el cielo
    this.time.addEvent({ delay: 1100, loop: true, callback: () => this.fuego(Phaser.Math.Between(30, W - 30), Phaser.Math.Between(20, Math.max(60, pies - 120))) });
    this.resumen = addText(this, W / 2, logoBottom + 4, '', COLORS.ink).setOrigin(0.5, 0).setAlign('center').setDepth(3).setWordWrapWidth(W - 24, true); // QA final: «8 h 2 min» se cortaba
    if (this.hay) {
      const r = resumen(av);
      this.resumen.setText(tx(T.resumen, { p: r.nombre, n: r.medallas, b: r.bichos, t: tiempoTxt(r.segundos), l: U.mapas[av.mapa] || '' }));
    }
    // la app (docs/aventura-app-instalable.md): cuánto lleva guardado para jugar sin conexión, encima del menú
    // (en dos líneas si hace falta: a 320 px de juego no cabe en una)
    this.appTxt = addText(this, W / 2, oy - 4, '', COLORS.soft).setOrigin(0.5, 1).setDepth(4).setStroke('#14101e', 4).setAlign('center').setWordWrapWidth(W - 24, true);
    this.appListaHasta = 0;
    mira(); // ¿hay versión nueva? (solo baja; se pregunta aquí, nunca a mitad de partida)
    this.sel = 0;
    this.refresh();
    if (this.tramo) this.cargarTramo(this.tramo);
    else this.consejo();
  }

  // ?tramo=N: la partida preparada de ese tramo (public/aventura/tramos/tramoN.json; scripts/tramos_aventura.mjs).
  // Pide confirmación si ya hay una partida, la deja guardada como una normal y quita ?tramo de la dirección.
  async cargarTramo(t) {
    const T = this.T;
    this.busy = true;
    const url = new URL(location.href);
    url.searchParams.delete('tramo');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    try { localStorage.setItem(KEY_CONSEJO, '1'); } catch { /* nada */ }
    const d = T.tramos[t] || '';
    // QA final: mientras se pregunta, el menú y el resumen no se ven (se solapaban con el cuadro)
    const menu = (v) => [this.caja, ...this.items, this.cur, this.resumen].forEach((o) => o?.setVisible(v));
    menu(false);
    if (this.hay) {
      const r = resumen(av);
      const q = await say1(this, t === 1 ? T.tramoNueva : T.tramo, { t, d, p: r.nombre, n: r.medallas }, [T.tramoSi, T.tramoNo]);
      if (q !== 0) { menu(true); this.busy = false; return; }
    }
    if (t === 1) { if (this.hay) borrar(); this.scene.start('AvIntro'); return; }
    let s = null;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}aventura/tramos/tramo${t}.json`, { cache: 'no-store' });
      s = partidaDe(await res.json());
    } catch { s = null; }
    if (!s || !aplicar(s) || !cargar()) { await say1(this, T.tramoError, { t }); menu(true); this.busy = false; return; }
    await say1(this, T.tramoCargada, { t, d });
    this.scene.start('AvWorld', { cargada: true });
  }

  // una vez: el aviso de instalar la app (Android: botón Instalar; iPhone con Safari: cómo se hace). No sale si ya
  // está instalada ni donde no se puede instalar
  async consejo() {
    await esperaInstalador(); // (sin parar el menú mientras)
    if (!tocaAviso() || !this.scene.isActive() || this.busy) return;
    this.busy = true;
    avisoVisto();
    const A = U.app;
    if ((await esperaInstalador(0)) === 'boton') {
      const k = await say1(this, A.avisoAndroid, {}, [A.instalar, A.luego]);
      if (k === 0) await instala();
    } else {
      await say1(this, A.avisoIphone);
      if (this.hay) await say1(this, A.avisoIphonePartida);
    }
    this.busy = false;
  }

  // la línea de «sin conexión» y, si hay versión nueva bajada, la pregunta (solo aquí, en el título)
  async appEstado() {
    const A = U.app;
    let t = '';
    if (!app.lista && app.progreso > 0) { t = tx(A.bajando, { p: Math.floor(app.progreso * 100) }); this.appVisto = true; }
    else if (app.lista && this.appVisto && !this.appListaHasta) this.appListaHasta = this.time.now + 3000;
    if (this.appListaHasta && this.time.now < this.appListaHasta) t = A.lista;
    if (this.appTxt.text !== t) this.appTxt.setText(t);
    if (app.nueva && !this.preguntado && !this.busy) {
      this.preguntado = true;
      this.busy = true;
      const k = await say1(this, A.nueva, {}, [A.nuevaSi, A.nuevaNo]);
      if (k === 0) { this.appTxt.setText(A.actualizando); actualiza(); return; }
      this.busy = false;
    }
  }

  refresh() {
    this.items.forEach((t, i) => t.setColor(i === this.sel ? KC.acc : KC.ink));
    this.cur.setY(this.boxY + 13 + this.sel * 16);
  }

  // una palmera de chispas naranjas, azules y doradas
  fuego(x, y) {
    const cols = [[0xff8a2a, 0xffcf3f], [0x4aa8ff, 0xbfe4ff], [0xffd84a, 0xfff2b0]][Phaser.Math.Between(0, 2)];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, r = Phaser.Math.Between(16, 26);
      const p = this.add.rectangle(x, y, 2, 2, cols[i % 2]).setDepth(1);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 8, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
  }

  async choose() {
    const k = this.opts[this.sel];
    if (k === 'volver') { kitTactil(false); this.scene.start('Mode'); return; }
    if (k === 'continuar') { cargar(); this.scene.start('AvWorld', { cargada: true }); return; }
    if (k === 'exportar') { this.busy = true; await flujoExportar(this); this.busy = false; return; }
    if (k === 'importar') {
      this.busy = true;
      const ok = await flujoImportar(this, this.hay);
      this.busy = false;
      if (ok) this.scene.start('AvWorld', { cargada: true });
      return;
    }
    if (this.hay) {
      // partida nueva: confirmación dos veces
      this.busy = true;
      const r = await say1(this, this.T.sobreescribir, {}, [this.T.si, this.T.no]);
      const r2 = r === 0 ? await say1(this, this.T.sobreescribir2, { p: resumen(av).nombre }, [this.T.si, this.T.no]) : 1;
      this.busy = false;
      if (r2 !== 0) return;
      borrar();
    }
    this.scene.start('AvIntro');
  }

  update() {
    if (this.appTxt) this.appEstado();
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') { this.sel = (this.sel + (d === 'up' ? this.opts.length - 1 : 1)) % this.opts.length; sfx.cursor(); this.refresh(); }
    if (input.b) { sfx.page(); kitTactil(false); this.scene.start('Mode'); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.choose(); }
  }
}
