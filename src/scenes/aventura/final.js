import { av, guardar, flag, setFlag, vencido, addObjeto, nombreBicho } from '../../systems/aventura.js';
import { crearBicho, especie } from '../../systems/bichos.js';
import { music, temaDeMapa } from '../../systems/avaudio.js';
import { U, say, say1, tx } from './avui.js';
import { avSfx } from '../../systems/avaudio.js';
import { escena, cargarEscena } from './escenas.js';
import { cover, kt } from './kit.js';
import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { W, H } from '../../systems/dialog.js';
import { jingle } from './avui.js';

// El final de la Aventura, como métodos de AvWorldScene. Fase 8 (docs/aventura-fase8.md): la plaza de la Catedral
// con Fredy, la escalera del Micalet, la pizarra de la Operación Silencio y el combate final contra Javi.
// Fase 9 (docs/aventura-fase9.md): la Ruta Victòria de noche, Fredy 6 en la puerta de la Liga, la recepción, las cinco
// salas del Alto Mando, Alex y la Sala de la fama.
const M = () => U.micalet;
const L = () => U.liga;
// post-juego (fase 10): los legendarios. Se capturan una vez; si lo debilitas, vuelve a salir al ganar otra vez la Liga
const LEG = {
  micalet: { nivel: 55, fondo: 'micalet' },
  senyora_albufera: { nivel: 55, fondo: 'albufera', escena: 'luz_senyora', texto: 'senyoraEscena' },
  tirant: { nivel: 55, fondo: 'huerta', escena: 'tirant_castillo', texto: 'tirantEscena' },
  dama_elx: { nivel: 55, fondo: 'huerta', escena: 'dama_palmeral', texto: 'damaEscena' },
};
export function legVisible(id) {
  const s = av.flags[`leg_${id}`];
  if (s === 'capturado') return false;
  if (typeof s === 'number') return (av.ligas || 0) > s;
  return true;
}
// los líderes y su revancha (en su gimnasio, una vez por día de calendario)
const REV = { felixLider: 'felix', juanLider: 'juan', raLider: 'ra', josejaLider: 'joseja', gregorLider: 'gregor', villaLider: 'villa', alvaritoLider: 'alvarito' };
const hoy = () => new Date().toDateString();
export const LIGA = ['alto_erika', 'alto_sonia', 'alto_claudia', 'alto_sandra', 'alto_irene', 'campeon_alex'];
const espera = (s, ms) => new Promise((r) => s.time.delayedCall(ms, r));
const nombreDe = (id) => (AV.entrenadores.entrenadores[id]?.nombre || '').toUpperCase();
const jingleObjeto = (s) => jingle(s, 'jingle_objeto');

export const final = {
  setupFinal() {
    // en la recepción de la Liga se empieza de cero: las cinco y Alex vuelven a estar (si perdiste o para repetirla)
    if (av.mapa === 'liga_recepcion') av.vencidos = av.vencidos.filter((id) => !LIGA.includes(id));
    // después de los créditos: en casa, mamá te espera y se abre el post-juego
    if (av.mapa === 'casa' && av.flags.casaFinal) {
      this.busy = true;
      this.time.delayedCall(700, async () => {
        av.flags.casaFinal = false;
        this.retrato('madre');
        await say(this, U.final.casa);
        this.quitarRetrato();
        jingle(this, 'jingle_medalla');
        await this.talk([['', U.final.postjuego]]);
        guardar();
      });
    }
  },

  updateFinal() {
    // los puentes de la Ruta Victòria se vuelven transparentes cuando pasas por debajo
    if (!this.def.puente || !this.encima) return;
    const dentro = this.def.puente.some(([x0, y0, x1, y1]) => av.x >= x0 && av.x <= x1 && av.y >= y0 && av.y <= y1);
    const a = dentro ? 0.45 : 1;
    if (this.puenteAlfa !== a) { this.puenteAlfa = a; for (const im of this.encima) im.setAlpha(a); }
  },

  // eventos de casilla de esta fase (true si ha pasado algo)
  pasoFinal() {
    for (const e of this.def.eventos || []) {
      if (e.x !== av.x || e.y !== av.y) continue;
      if (e.si_no && (flag(e.si_no) || vencido(e.si_no))) continue;
      if (e.si && !flag(e.si)) continue;
      if (e.accion === 'fredyCatedral') { this.fredyCatedral(); return true; }
      if (e.accion === 'silencio') { this.pizarraSilencio(); return true; }
      if (e.accion === 'javiMicalet') { this.javiMicalet(); return true; }
      if (e.accion === 'fredyLiga') { this.fredyLiga(); return true; }
      if (e.accion === 'altoMando') { this.altoMando(e.quien); return true; }
    }
    return false;
  },

  async hablarFinal(a) {
    const n = a.def || {};
    if (n.accion === 'fredyCatedral') {
      if (flag('fredyCatedral')) { await this.talk(M().fredyOtra); return true; }
      await this.fredyCatedral(true);
      return true;
    }
    if (n.accion === 'javiMicalet') { await this.javiMicalet(); return true; }
    if (n.accion === 'fredyLiga') {
      if (flag('fredy6Ok')) { this.retrato('fredy'); await this.talk(L().fredyOtra); this.quitarRetrato(); return true; }
      await this.fredyLiga(true);
      return true;
    }
    if (n.accion === 'legendario') { await this.legendario(a); return true; }
    if (flag('campeon') && REV[n.id] && (await this.revancha(REV[n.id]))) return true;
    if (n.accion === 'recepcionLiga') {
      await say(this, L().recepcion);
      // la primera vez, dos Orxatas de regalo (recargan los PP de un bicho; fase 11)
      if (!flag('orxataLiga')) { setFlag('orxataLiga'); addObjeto('orxata', 2); jingleObjeto(this); await say(this, L().orxata); guardar(); }
      this.quitarRetrato();
      await new Promise((res) => this.overlay('AvShop', {}, res));
      this.busy = false;
      return true;
    }
    if (n.accion === 'altoMando') {
      if (vencido(n.quien)) { this.retrato(n.retrato || n.quien); await this.talk([[nombreDe(n.quien), U.entrenadores[n.quien].despues]]); this.quitarRetrato(); return true; }
      await this.altoMando(n.quien, true);
      return true;
    }
    return false;
  },

  // la puerta del fondo de la recepción: se pregunta antes de entrar (dentro no hay vuelta atrás)
  async puertaLiga(p) {
    if (!p.liga || av.mapa !== 'liga_recepcion') return true;
    const r = await say1(this, L().entrar[0][1], {}, [U.centro.si, U.centro.no]);
    return r === 0;
  },

  async afterFinal(tras) {
    if (tras.id === 'javi_micalet' && tras.resultado === 'victoria') { await this.javiPierde(); return true; }
    if (tras.id === 'fredy6' && tras.resultado === 'victoria') { await this.fredyVence(); return true; }
    // solo el combate del legendario (antes, si perdías contra él, el siguiente salvaje que ganaras o capturaras
    // contaba como si fuera el legendario: "se ha ido" o "capturado" sin tenerlo)
    if (tras.legendario && tras.legendario === av.flags.legPend) { await this.trasLegendario(tras); return true; }
    if (tras.id?.startsWith('rev_')) {
      av.vencidos = av.vencidos.filter((v) => v !== tras.id); // se puede repetir otro día
      if (tras.resultado === 'victoria') { setFlag(tras.id, hoy()); av.flags[`${tras.id}_veces`] = (av.flags[`${tras.id}_veces`] || 0) + 1; guardar(); }
      return false;
    }
    if (tras.id === 'campeon_alex' && tras.resultado === 'victoria') { await this.campeon(); return true; }
    if (LIGA.includes(tras.id) && tras.resultado === 'victoria') {
      // la puerta de la sala se abre
      this.retrato(tras.id);
      await this.talk([[nombreDe(tras.id), U.entrenadores[tras.id].despues]]);
      this.quitarRetrato();
      avSfx('puerta');
      this.cameras.main.flash(200, 255, 255, 255);
      guardar();
      this.scene.restart({});
      return true;
    }
    return false;
  },

  // ---------- fase 8 ----------

  async fredyCatedral(hablando = false) {
    this.busy = true;
    const f = this.actors.find((b) => b.def?.id === 'fredyCatedral');
    if (f && !hablando) { this.exclaim(f.sprite); await espera(this, 500); }
    this.retrato('fredy');
    await say(this, M().fredy, { p: av.prota.nombre });
    this.quitarRetrato();
    setFlag('fredyCatedral');
    guardar();
    this.busy = false;
  },

  async pizarraSilencio() {
    this.busy = true;
    setFlag('silencioVisto');
    await escena(this, 'operacion_silencio', M().silencio);
    this.busy = false;
  },

  async javiMicalet() {
    this.busy = true;
    const j = this.actors.find((b) => b.def?.id === 'javiMicalet');
    if (j) { this.exclaim(j.sprite); await espera(this, 500); }
    this.retrato('boss_javi');
    await say(this, M().javiLlega);
    this.retrato('boss_javi', true);
    await say(this, [['JAVI', U.entrenadores.javi_micalet.reto]]);
    this.battle({ tipo: 'entrenador', id: 'javi_micalet' });
  },

  // al perder Javi: 200 notificaciones, los reclutas se van, la campana suena y el Micalet sale volando
  async javiPierde() {
    this.busy = true;
    avSfx('notificaciones');
    await escena(this, 'javi_notificaciones', M().notificaciones, {
      antes: async (im) => {
        // la pantalla se llena de globos de mensaje
        for (let i = 0; i < 3; i++) { this.cameras.main.shake(140, 0.006); await espera(this, 260); }
        im.setTint(0xffffff);
      },
    });
    this.retrato('clase_recluta_visto');
    await say(this, M().reclutasSeVan);
    await say(this, M().campana);
    this.quitarRetrato();
    avSfx('campana');
    await escena(this, 'micalet_vuela', M().vuela, { antes: async () => { await espera(this, 900); } });
    setFlag('javiMicalet');
    setFlag('javi_vencido');
    setFlag('micaletLibre'); // el Micalet vuelve al campanario después de la Liga (post-juego)
    guardar();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },
  // ---------- fase 9 ----------

  // Fredy 6 en la puerta de la Liga: escena liga_fredy y el sexto combate (con la última evolución del inicial con ventaja)
  async fredyLiga(hablando = false) {
    this.busy = true;
    const f = this.actors.find((b) => b.def?.id === 'fredyLiga');
    if (f && !hablando) { this.exclaim(f.sprite); await espera(this, 500); }
    await escena(this, 'liga_fredy', L().fredy, { vars: { p: av.prota.nombre } });
    this.retrato('fredy', true);
    await say(this, [['FREDY', U.entrenadores.fredy6.reto]]);
    this.battle({ tipo: 'entrenador', id: 'fredy6' });
  },

  async fredyVence() {
    this.busy = true;
    this.retrato('fredy');
    await say(this, L().fredyVence);
    this.quitarRetrato();
    setFlag('fredy6Ok');
    guardar();
    this.scene.restart({});
  },

  async altoMando(quien, hablando = false) {
    this.busy = true;
    const a = this.actors.find((b) => b.def?.quien === quien);
    if (a && !hablando) { this.exclaim(a.sprite); await espera(this, 500); }
    if (quien === 'campeon_alex') {
      // Alex enseña el planning antes del combate
      this.retrato('campeon_alex');
      await this.planning(L().alexPlanning);
    }
    this.retrato(quien, true);
    await say(this, [[nombreDe(quien), U.entrenadores[quien].reto]]);
    this.battle({ tipo: 'entrenador', id: quien });
  },

  // el planning de Alex (objetos/items/planning_alex.png) en grande encima de la caja de diálogo
  async planning(lineas) {
    const k = 'objetos/items/planning_alex';
    if (!this.textures.exists(k)) {
      this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
      this.load.image(k, `${k}.png`);
      await new Promise((r) => { this.load.once('complete', r); this.load.start(); });
    }
    const im = this.add.image(W / 2, (H - 72) / 2, k).setScrollFactor(0).setDepth(9852).setScale(3).setAlpha(0);
    this.tweens.add({ targets: im, alpha: 1, y: im.y - 4, duration: 300 });
    await say(this, lineas);
    im.destroy();
  },

  // al ganar a Alex: Sala de la fama, la Taronja d'Or (solo la primera vez), el trofeo y tu equipo apuntado con fecha
  async campeon() {
    this.busy = true;
    const primera = !flag('campeon');
    if (!primera) { this.retrato('campeon_alex'); await this.talk(L().otraVez); this.quitarRetrato(); }
    await escena(this, 'sala_fama', L().fama);
    if (primera) {
      addObjeto('taronja_dor', 1);
      jingleObjeto(this);
      await this.talk([['', L().taronja], ['', L().trofeo]]);
    }
    (av.fama ||= []).push({
      fecha: new Date().toLocaleDateString('es-ES'),
      equipo: av.equipo.map((m) => ({ id: m.id, nivel: m.nivel, mote: m.mote || null })), // en la Sala de la fama sale la forma normal
    });
    setFlag('campeon');
    av.ligas = (av.ligas || 0) + 1;
    guardar();
    if (this.finalJuego) { await this.finalJuego(primera); return; }
    this.scene.restart({});
  },

  // ---------- fase 10: post-juego ----------

  async legendario(a) {
    const id = a.def.legendario, L = LEG[id], T = U.legendarios;
    this.busy = true;
    if (L.escena) await escena(this, L.escena, T[L.texto]);
    await say(this, T[id].slice(0, 1));
    this.exclaim(a.sprite);
    this.cameras.main.shake(400, 0.008);
    if (id === 'micalet') avSfx('campana');
    await espera(this, 600);
    await say(this, T[id].slice(1));
    av.flags.legPend = id;
    this.battle({ tipo: 'salvaje', rival: [crearBicho(id, L.nivel)], fondo: L.fondo, musica: 'combate_lider', legendario: id });
  },

  // A con la Canya mirando a la luz del lago (post-juego): sale la Senyora
  async pescaLuz() {
    const L = this.def.luzSenyora;
    if (!L || !flag('campeon') || !flag('javiAlbufera') || !legVisible('senyora_albufera')) return false;
    const [x, y] = this.celdaDelante();
    if (Math.abs(x - L[0]) + Math.abs(y - L[1]) > 1) return false;
    await this.legendario({ def: { legendario: 'senyora_albufera' }, sprite: this.player });
    return true;
  },

  async trasLegendario(tras) {
    const id = av.flags.legPend;
    av.flags.legPend = null;
    const b = especie(id).nombre;
    if (tras.resultado === 'captura') { setFlag(`leg_${id}`, 'capturado'); await this.talk([['', U.legendarios.capturado.replace('{b}', b)]]); }
    else if (tras.resultado === 'victoria') { setFlag(`leg_${id}`, av.ligas || 0); await this.talk([['', U.legendarios.escapa.replace('{b}', b)]]); }
    guardar();
    this.scene.restart({});
  },

  // revancha de un líder (true si se ha encargado de la conversación)
  async revancha(lider) {
    if (!flag('campeon')) return false;
    const R = U.revancha, id = `rev_${lider}`, E = AV.entrenadores.entrenadores[id];
    if (!E) return false;
    this.busy = true;
    this.retrato(E.retrato);
    const nom = E.nombre.toUpperCase();
    if (av.flags[id] === hoy()) { await this.talk([[nom, R.hoy]]); this.quitarRetrato(); return true; }
    // QA final: la primera revancha va al nivel de la Liga repetida y sube con cada victoria (reglas > revancha)
    const vez = av.flags[`${id}_veces`] || 0, M = AV.reglas.revancha.menosPorVez;
    const menos = M[Math.min(vez, M.length - 1)];
    const nvs = E.equipo.map((x) => x[1] - menos);
    await say(this, R.aviso.map(([q, t]) => [q.replace('{n}', nom), t]));
    const r = await say1(this, tx(R.pregunta.replace('{n}: ', ''), { a: Math.min(...nvs), b: Math.max(...nvs) }), {}, Object.assign([R.si, R.no], { defecto: 1 }), nom);
    if (r !== 0) { await this.talk([[nom, R.nada]]); this.quitarRetrato(); return true; }
    this.retrato(E.retrato, true);
    await say(this, [[nom, U.entrenadores[id].reto]]);
    this.battle({ tipo: 'entrenador', id, menos });
    return true;
  },

  // ---------- fase 10: el final ----------

  // tras ganar a Alex la primera vez: la falla en la plaza, la cremà, los créditos y a casa
  async finalJuego(primera) {
    if (!primera) { this.scene.restart({}); return; }
    this.busy = true;
    const F = U.final, vars = { p: av.prota.nombre, b: av.equipo[0] ? nombreBicho(av.equipo[0]) : '' };
    await escena(this, 'plaza_falla', F.plaza, { vars });
    // la cremà: la escena se queda y van pasando todos, cada uno con su frase
    music('crema');
    const c = await escena(this, 'crema', F.noche, { queda: true, antes: async () => { await espera(this, 700); } });
    const chispas = this.chispas();
    for (const [nom, txt, ret, o] of F.crema) { // o: {cara} (retratos con expresión)
      this.retrato(ret);
      if (this.ret) this.ret.setDepth(9860);
      await say(this, [o ? [nom, txt, o] : [nom, txt]], vars);
    }
    this.quitarRetrato();
    this.retrato('boss_javi'); if (this.ret) this.ret.setDepth(9860);
    await say(this, F.javi.slice(0, 2));
    this.retrato('fredy'); if (this.ret) this.ret.setDepth(9860);
    await say(this, F.javi.slice(2));
    await say(this, F.fuego.slice(0, 1));
    this.quitarRetrato();
    this.cameras.main.flash(500, 255, 170, 60);
    await say(this, F.fuego.slice(1));
    await c.fuera();
    chispas.destroy();
    await this.creditos();
    // vuelta a casa con la partida guardada y el post-juego abierto
    setFlag('finalVisto');
    const casa = AV.mapas.mapas.casa;
    Object.assign(av, { mapa: 'casa', x: casa.inicio[0], y: casa.inicio[1], dir: casa.inicio[2] });
    av.flags.casaFinal = true;
    guardar();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({}));
  },

  // chispas que suben por encima de la escena de la cremà
  chispas() {
    const cont = this.add.container(0, 0).setScrollFactor(0).setDepth(9855);
    const cols = [0xffb347, 0xffe08a, 0xff6a2a, 0xfff6e0];
    const una = () => {
      if (!cont.active) return;
      const x = Phaser.Math.Between(20, W - 20), y0 = H - 80;
      const d = this.add.rectangle(x, y0, 2, 2, Phaser.Utils.Array.GetRandom(cols));
      cont.add(d);
      this.tweens.add({ targets: d, y: y0 - Phaser.Math.Between(80, 200), x: x + Phaser.Math.Between(-30, 30), alpha: 0, duration: Phaser.Math.Between(1200, 2400), onComplete: () => d.destroy() });
    };
    const ev = this.time.addEvent({ delay: 60, loop: true, callback: una });
    cont.once('destroy', () => ev.remove());
    return cont;
  },

  // los créditos suben sobre creditos.png, con las fotos del grupo (public/assets/fotos/), y "Gracias por jugar"
  async creditos() {
    const C = U.final.creditos;
    await cargarEscena(this, 'creditos');
    const fotos = Object.keys(C.nombres);
    const faltan = fotos.filter((k) => !this.textures.exists(`foto_cred_${k}`));
    if (faltan.length) {
      this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
      faltan.forEach((k) => this.load.image(`foto_cred_${k}`, `fotos/${k}.jpeg`));
      await new Promise((r) => { this.load.once('complete', r); this.load.start(); });
    }
    const neg = this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(9870);
    const fondo = cover(this, 'esc_creditos', { y: 0, h: H }, 'cover').setScrollFactor(0).setDepth(9871).setAlpha(0);
    const velo = this.add.rectangle(0, 0, W, H, 0x000000, 0.45).setOrigin(0).setScrollFactor(0).setDepth(9872).setAlpha(0);
    this.tweens.add({ targets: [fondo, velo], alpha: 1, duration: 800 });
    const cont = this.add.container(0, H + 10).setScrollFactor(0).setDepth(9873);
    let y = 0;
    const linea = (t, col = '#fff6e0', size = 8) => { if (t) cont.add(kt(this, W / 2, y, t, col, size).setOrigin(0.5, 0)); y += 14; };
    linea(C.titulo, '#ffb347'); y += 10;
    for (const t of C.lineas) linea(t, t && C.lineas.indexOf(t) % 3 === 2 ? '#ffe08a' : '#fff6e0');
    y += 12; linea(C.fotos, '#ffb347'); y += 4;
    // las fotos, de dos en dos
    fotos.forEach((k, i) => {
      const fx = W / 2 + (i % 2 ? 46 : -46), fy = y + Math.floor(i / 2) * 92;
      const im = this.add.image(fx, fy, `foto_cred_${k}`).setOrigin(0.5, 0);
      im.setScale(64 / Math.max(im.width, im.height));
      cont.add(this.add.rectangle(fx, fy - 2, im.displayWidth + 4, im.displayHeight + 4, 0xfff6e0).setOrigin(0.5, 0));
      cont.add(im);
      cont.add(kt(this, fx, fy + im.displayHeight + 4, C.nombres[k], '#fff6e0').setOrigin(0.5, 0));
    });
    y += Math.ceil(fotos.length / 2) * 92 + 30;
    const gracias = kt(this, W / 2, H / 2 - 6, C.gracias, '#ffb347', 8).setOrigin(0.5).setScrollFactor(0).setDepth(9874).setAlpha(0);
    const dur = (y + H) * 28;
    await new Promise((r) => this.tweens.add({ targets: cont, y: -y, duration: dur, ease: 'Linear', onComplete: r }));
    await new Promise((r) => this.tweens.add({ targets: gracias, alpha: 1, duration: 800, onComplete: r }));
    await espera(this, 2600);
    await new Promise((r) => this.tweens.add({ targets: [fondo, velo, gracias, neg], alpha: 0, duration: 800, onComplete: r }));
    [cont, fondo, velo, gracias, neg].forEach((o) => o.destroy());
  },
};
