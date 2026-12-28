// Las misiones de la falla en el mapa (docs/misiones-falla.md): lo que pasa al hablar con Erika, Sandra,
// Irene, Sonia, Claudia, Fran y Sara, Fu y el grupo; la nevera del Club de la Birra; las cañas; y el bus fallero.
// Son métodos de WorldScene (se mezclan con Object.assign al final de WorldScene.js).
import { frase, paginas } from '../systems/vida.js';
import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { sfx } from '../systems/sfx.js';
import { state, addMinutes, parseClock } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { addText, COLORS } from '../systems/dialog.js';
import { TILE } from '../systems/map.js';
import { notify } from '../systems/chat.js';
import { hasAll, soniaOptions, bizumPayers } from '../systems/falla.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const P = () => state.falla.paella;
const BU = () => state.falla.bus;
const ACTIVE = ['bizum', 'blocked', 'mezcla', 'ready']; // misión del bus en marcha (antes de subir)
const STRANDED_SPOTS = [[4, 20], [20, 20], [27, 16], [8, 21], [24, 21], [30, 20], [33, 17], [40, 19], [11, 19], [28, 21], [42, 16], [19, 16]]; // dónde esperan en la falla los que se quedaron en tierra

// cosas que no son personas pero se pueden mirar (y no se pueden pisar)
const PROPS = [
  { id: 'nevera', zone: 'cedro', x: 12, y: 8, when: () => state.mode === 'paella' && P().claudiaAsked && !P().tofu && !P().got.pollo },
  { id: 'garrafas', zone: 'bares', x: 22, y: 14, when: () => state.mode === 'bus' && ['mezcla', 'ready', 'done', 'left'].includes(BU().stage) && !BU().cogidas },
  // el bus, en la calle de la falla, hasta que sale (solo en el minijuego del bus)
  // (puerta: la casilla de delante, con el felpudo)
  { id: 'bus', zone: 'falla', x: 16, y: 10, w: 8, h: 2, puerta: { x: 23, y: 12 }, when: () => state.mode === 'bus' && !['done', 'left', 'missed'].includes(BU().stage) },
];
const inProp = (p, x, y) => x >= p.x && x < p.x + (p.w || 1) && y >= p.y && y < p.y + (p.h || 1);

export const FallaWorld = {
  // ---------- props ----------

  // en el bus fallero, la flecha del borde lleva a lo que toca: primero las garrafas y luego el bus
  busTargets() {
    const T = data.modos.minis, st = BU().stage;
    const at = (id, name) => { const p = PROPS.find((x) => x.id === id); return [{ id, name, zone: p.zone, x: p.puerta?.x ?? p.x, y: p.puerta?.y ?? p.y }]; };
    return st === 'mezcla' ? at('garrafas', T.garrafas) : st === 'ready' ? at('bus', T.bus) : [];
  },

  // en las paellas, a quién hay que ir a ver por cada cosa que falta (y a Erika cuando ya está todo)
  paellaTargets() {
    const T = data.modos.minis, p = P(), out = [];
    if (p.stage !== 'listed') return out;
    const quien = (id, falta) => {
      const n = data.npcs.npcs.find((x) => x.id === id && (!x.modes || x.modes.includes('paella')));
      const name = n && (n.name || charName(id));
      if (n) out.push({ id, name, zone: n.zone, x: n.x, y: n.y, falta, quien: fmt(id === 'erika' ? T.paellaCon : T.paellaQuien, { quien: name }) });
    };
    const falta = (k) => fmt(T.paellaFalta, { item: data.falla.juego.ingredientes[k].toLowerCase() });
    if (!p.got.garrofo) quien('sandra', falta('garrofo'));
    if (!p.got.azafran) quien('irene', falta('azafran'));
    if (!p.got.bajoqueta) quien('sonia', falta('bajoqueta'));
    if (!p.got.pollo) {
      if (p.claudiaAsked && !p.tofu) { const v = PROPS.find((x) => x.id === 'nevera'); out.push({ id: 'nevera', name: T.paellaNevera, zone: v.zone, x: v.x, y: v.y, falta: T.paellaTofu, quien: T.paellaEnNevera }); } else quien('claudia', falta('pollo'));
    }
    if (!p.got.conejo) { if (p.franAsked && !p.canas) quien('fu', T.paellaCanas); else quien('fran', falta('conejo')); }
    if (!out.length) quien('erika', T.paellaTodo);
    return out;
  },

  // de lo que falta, lo que toca ahora: lo más cercano, y no cambia hasta que lo tienes. El HUD y la flecha van a uno
  paellaMeta() {
    const l = this.paellaTargets(), p = P();
    const t = l.find((x) => x.id === p.meta) || this.nearest(l);
    p.meta = t?.id || null;
    return t ? this.nearest([t]) : null; // con lo que hay hasta él
  },

  // cartelito con flecha encima de lo que hay que coger
  markProp() {
    this.propTag?.destroy();
    this.propTag = null;
    const p = this.propList().find((x) => (x.id === 'garrafas' && BU().stage === 'mezcla') || (x.id === 'bus' && BU().stage === 'ready') || x.id === 'nevera');
    if (!p) return;
    const name = p.id === 'nevera' ? '' : data.modos.minis[p.id];
    const t = addText(this, 0, 0, `${name ? `${name}\n` : ''}▼`, COLORS.acc).setOrigin(0.5, 1).setAlign('center').setDepth(8600).setLineSpacing(2);
    if (name) t.setBackgroundColor('#14101ecc').setPadding(3, 2, 3, 1);
    t.setPosition((p.puerta ? p.puerta.x + 0.5 : p.x + (p.w || 1) / 2) * TILE, p.y * TILE - (p.id === 'garrafas' ? 1 : p.id === 'bus' ? 22 : 10));
    t.y0 = t.y;
    this.propTag = t;
  },

  // ¿estás en el felpudo del bus y ya se puede subir?
  enFelpudo() {
    const d = BU().stage === 'ready' && this.propList().find((p) => p.puerta)?.puerta;
    return !!d && state.x === d.x && state.y === d.y;
  },

  // «A: SUBIR» encima de ti
  updateSubir() {
    const on = this.enFelpudo() && !this.busy;
    if (on && !this.subirTag) this.subirTag = addText(this, 0, 0, data.modos.minis.busSubir, COLORS.acc).setOrigin(0.5, 1).setDepth(9300).setBackgroundColor('#14101e').setPadding(5, 4, 5, 3);
    this.subirTag?.setVisible(on).setPosition(this.player.x, this.player.y - 34);
  },

  // casillas donde uno del grupo taparía lo que hay que coger o la puerta del bus
  // (también las de al lado: con nueve detrás, se apartan a otro sitio)
  tapaProp(x, y) {
    return this.propList().some((p) => { const c = p.puerta || p; return Math.abs(x - c.x) <= 1 && y >= c.y - 1 && y <= c.y + 2; });
  },

  propList() {
    return PROPS.filter((p) => p.zone === state.zone && p.when());
  },

  propAt(x, y) {
    return this.propList().find((p) => inProp(p, x, y)) || null;
  },

  buildProps() {
    this.markProp();
    // el felpudo de la puerta del bus
    const pb = this.propList().find((p) => p.puerta)?.puerta;
    this.busMat?.destroy();
    this.busMat = pb ? this.add.image((pb.x + 0.5) * TILE, (pb.y + 1) * TILE, 'objetos/felpudo').setOrigin(0.5, 1).setDepth(-3) : null;
    (this.propGfx || []).forEach((o) => o.destroy());
    this.propGfx = this.propList().map((p) => {
      const g = this.add.graphics().setDepth(p.y * TILE + TILE);
      const x = p.x * TILE, y = p.y * TILE;
      if (p.id === 'nevera') {
        g.fillStyle(0x14101e).fillRect(x + 1, y - 8, 14, 23);
        g.fillStyle(0xdfe8ee).fillRect(x + 2, y - 7, 12, 21);
        g.fillStyle(0xb8c6d0).fillRect(x + 2, y + 1, 12, 1);
        g.fillStyle(0x6c7a86).fillRect(x + 11, y - 4, 1, 3).fillRect(x + 11, y + 4, 1, 4);
      }
      if (p.id === 'garrafas') {
        [0, 5, 10].forEach((dx, i) => {
          g.fillStyle(0x14101e).fillRect(x + dx, y + 3, 6, 11);
          g.fillStyle(BU().stage === 'mezcla' ? 0xdfe8ee : [0xffa21a, 0xf0b040, 0xffc060][i]).fillRect(x + dx + 1, y + 4, 4, 9);
          g.fillStyle(0x3d6fd6).fillRect(x + dx + 2, y + 2, 2, 2);
        });
      }
      if (p.id === 'bus') {
        const w = p.w * TILE, h = p.h * TILE;
        g.setDepth(y + h);
        g.fillStyle(0x14101e).fillRoundedRect(x - 1, y - 10, w + 2, h + 10, 4);
        g.fillStyle(0xe8e0c8).fillRoundedRect(x, y - 9, w, h + 8, 3);
        for (let i = 0; i < 7; i++) g.fillStyle(0x3a4a6a).fillRect(x + 6 + i * 17, y - 5, 12, 9);
        g.fillStyle(0xd93b3b).fillRect(x, y + 8, w, 3);
        g.fillStyle(0xffcf3f).fillRect(x + w - 16, y - 7, 14, h + 6).fillStyle(0x2a1a10).fillRect(x + w - 14, y - 5, 10, h + 4).fillStyle(0xf4ead5, 0.25).fillRect(x + w - 14, y - 5, 10, 12);
        g.fillStyle(0x14101e).fillCircle(x + 18, y + h, 4).fillCircle(x + w - 26, y + h, 4);
      }
      return g;
    });
  },

  // ---------- hablar ----------

  // devuelve true si se ha encargado de la conversación
  fallaInteract(npc) {
    if (npc.falla === 'sandra') return this.sandra(), true;
    if (npc.falla === 'irene') return this.irene(), true;
    if (npc.falla === 'sonia') return this.sonia(npc), true;
    if (npc.falla === 'claudia') return this.claudia(npc), true;
    if (npc.falla === 'franSara') return this.franSara(npc), true;
    if (npc.id === 'fu' && P().franAsked && !P().got.conejo) return this.fu(), true;
    if (npc.falla === 'saraBus') return this.saraBus(npc), true;
    if (npc.falla === 'stranded') return this.rejoin(npc), true;
    if (npc.id === 'santi' && state.me === 'gregor' && BU().stage === 'none' && this.busOpen()) return this.busStart(), true;
    return false;
  },

  propInteract(p) {
    if (p.id === 'garrafas') { this.garrafas(); return; }
    if (p.id === 'bus') { if (BU().stage === 'ready') this.saraBus(); else this.dialog(data.falla.juego.bus.busCartel); return; }
    if (p.id === 'nevera') {
      const N = data.falla.paella.claudia;
      this.dialog([...N.nevera, ['', fmt(data.falla.juego.tienes, { item: 'tofu' })]], () => {
        P().tofu = true;
        sfx.confirm();
        this.buildProps();
      });
    }
  },

  // ya tienes algo: lo dice y se apunta
  gotItem(k, pages) {
    P().got[k] = true;
    sfx.confirm();
    this.dialog([...pages, ['', fmt(data.falla.juego.tienes, { item: data.falla.juego.ingredientes[k] })]], () => this.refreshHud());
  },

  // A sin nadie delante: hablar con alguien del grupo si tiene algo de las misiones
  groupTalk() {
    const who = state.rec.filter((id) => this.groupHasTalk(id));
    if (!who.length) return false;
    const J = data.falla.juego;
    this.dialog([['', J.grupo]], (ci) => {
      const id = who[ci];
      if (id) this.groupTalkTo(id);
    }, [...who.map((id) => charName(id)), J.nada], { cancelar: who.length });
    return true;
  },

  groupHasTalk(id) {
    if (id === 'juan' && P().stage === 'listed' && !P().got.paella) return true;
    return this.busGroupHasTalk(id);
  },

  groupTalkTo(id) {
    if (id === 'juan' && P().stage === 'listed' && !P().got.paella) { this.gotItem('paella', data.falla.paella.juan); return; }
    this.busGroupTalk(id);
  },

  // ---------- concurso de paellas ----------

  // Erika: menú Truc / Paella
  erika(npc, truc) {
    const J = data.falla.juego;
    this.dialog([...npc.lines], (ci) => {
      if (ci === 0) truc();
      if (ci === 1) this.erikaPaella();
    }, J.erikaMenu);
  },

  erikaPaella() {
    const F = data.falla.paella, J = data.falla.juego;
    const p = P();
    if (p.stage === 'done') { this.dialog(J.erikaHecha); return; }
    if (p.stage === 'none') {
      // lo explica una sola vez; si eres Juan, la paella ya la tienes tú
      p.stage = 'listed';
      if (state.me === 'juan') p.got.paella = true;
      this.dialog([...F.erikaIntro, ...J.erikaMovil], () => this.refreshHud());
      return;
    }
    if (!hasAll(p)) { this.dialog([...F.erikaBLV, ...paginas(frase('paella:erika'))]); return; }
    this.dialog(F.erikaCocinar, () => this.cook());
  },

  cook() {
    this.busy = true;
    this.stopAnims();
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.launch('Cocina', {
        onExit: () => { this.cameras.main.fadeIn(220, 0, 0, 0); this.busy = false; },
        onEnd: (out) => {
          const B = data.balance.falla;
          const p = P();
          p.stage = 'done';
          p.score = out.score;
          // minijuego: al resultado con los puntos de la paella
          if (state.mode === 'paella') {
            this.miniEnd({ win: out.tier === 'concurso', kind: 'max', value: out.score, lines: [fmt(data.modos.minis.paellaPuntos, { n: out.score })] });
            return;
          }
          state.items.paella += B.raciones[out.tier];
          addMinutes(B.cocinaMinutes);
          if (out.tier === 'concurso') notify('erika', data.falla.paella.cocina.chatPremio);
          this.cameras.main.fadeIn(220, 0, 0, 0);
          this.busy = false;
          this.refreshHud();
          this.checkEvents();
        },
      });
      this.scene.bringToTop('Cocina');
    });
  },

  // Sandra: 5 turnos, una frase buena entre 3; si fallas, desde el principio
  sandra() {
    const S = data.falla.paella.sandra;
    if (P().got.garrofo || P().stage === 'none') { this.dialog(S.intro); return; }
    const turn = (n) => {
      if (n === S.turnos.length) { this.gotItem('garrofo', S.exito); return; }
      const t = S.turnos[n];
      const opts = shuffle([t.buena, ...t.malas]);
      this.dialog([...(n ? [] : S.intro), ['SANDRA', fmt(data.falla.juego.sandraTurno, { n: n + 1 })]], (ci) => {
        if (opts[ci] !== t.buena) { sfx.bump(); this.dialog([[charName(state.me).toUpperCase(), opts[ci]], ...S.fallo]); return; }
        sfx.cursor();
        turn(n + 1);
      }, opts);
    };
    turn(0);
  },

  // Irene: 3 preguntas de la boda, hay que acertarlas todas (con las opciones en otro orden cada vez)
  irene() {
    const I = data.falla.paella.irene;
    const intro = state.me === 'alex' ? I.introAlex : I.intro;
    if (P().got.azafran || P().stage === 'none') { this.dialog(intro); return; }
    const ask = (n) => {
      if (n === I.preguntas.length) { this.gotItem('azafran', I.exito); return; }
      const q = I.preguntas[n];
      const opts = shuffle([q.ok, ...q.ko]);
      this.dialog([...(n ? [] : intro), ['IRENE', `${fmt(data.falla.juego.ireneTurno, { n: n + 1 })} ${q.q}`]], (ci) => {
        if (opts[ci] !== q.ok) { sfx.bump(); this.dialog(I.fallo); return; }
        sfx.cursor();
        ask(n + 1);
      }, opts);
    };
    ask(0);
  },

  // Sonia: 3 comentarios de los que haya escritos, sin repetir; los puntos no se ven
  sonia(npc) {
    const S = data.falla.paella.sonia;
    if (P().got.bajoqueta || P().stage === 'none') { this.dialog(P().stage === 'none' ? npc.lines : S.intro); return; }
    const { list, umbral } = soniaOptions(S);
    const pick = (n, left, pts) => {
      if (n === 3 || !left.length) {
        if (pts >= umbral) this.gotItem('bajoqueta', [...S.rabia, ...paginas(frase('paella:sonia'))]);
        else this.dialog(S.charla);
        return;
      }
      const page = n ? ['SONIA', fmt(data.falla.juego.soniaElige, { n: n + 1 })] : S.intro[S.intro.length - 1];
      this.choose(page, left, (c) => c.text, (c) => {
        this.dialog([[charName(state.me).toUpperCase(), c.text]], () => pick(n + 1, left.filter((x) => x !== c), pts + c.pts));
      });
    };
    pick(0, list, 0);
  },

  // Claudia: pollo a cambio de tofu (la nevera del Club de la Birra)
  claudia(npc) {
    const C = data.falla.paella.claudia;
    const p = P();
    if (p.got.pollo || p.stage === 'none') { this.dialog(npc.lines); return; }
    if (p.tofu) { this.gotItem('pollo', C.exito); return; }
    p.claudiaAsked = true;
    this.dialog(C.pide);
  },

  // Fran y Sara: una ronda del Rioja
  franSara(npc) {
    const F = data.falla.paella.franSara;
    const p = P();
    if (p.got.conejo || p.stage === 'none') { this.dialog([...npc.lines, ...(p.got.conejo && p.stage !== 'done' ? paginas(frase('paella:fran')) : [])]); return; }
    if (p.canas) {
      p.canas = null;
      this.foamHud(false);
      this.gotItem('conejo', F.exito);
      return;
    }
    p.franAsked = true;
    this.dialog(F.pide);
  },

  fu() {
    const p = P();
    if (p.canas) { this.dialog(data.falla.juego.fuYa); return; }
    // si se te han caído, no lo cuenta todo otra vez
    const pages = p.fuDicho ? data.falla.juego.fuOtra : data.falla.paella.franSara.fu;
    p.fuDicho = true;
    this.dialog(pages, () => {
      p.canas = { foam: 0, run: 0, last: null };
      sfx.confirm();
      this.foamHud(true);
    });
  },

  // ---------- las cañas: la barra empieza llena al cerrar el diálogo de Fu y baja con lo que se derrama ----------

  canasQueda() { return 1 - Phaser.Math.Clamp((P().canas?.foam ?? 100) / 100, 0, 1); },

  carrying() { return !!P().canas; },

  foamHud(show) {
    if (!this.foam) {
      this.foam = {
        box: this.add.graphics().setScrollFactor(0).setDepth(9001),
        label: addText(this, 10, 72, data.falla.juego.canas, COLORS.acc).setScrollFactor(0).setDepth(9002),
      };
    }
    this.foam.box.setVisible(show);
    this.foam.label.setVisible(show);
    if (show) this.drawFoam();
  },

  drawFoam() {
    const c = P().canas;
    if (!c || !this.foam) return;
    const g = this.foam.box.clear();
    g.fillStyle(0x14101e).fillRect(4, 68, 124, 16);
    g.fillStyle(0x2b1f4a).fillRect(6, 70, 120, 12);
    g.fillStyle(0x14101e).fillRect(56, 73, 66, 6);
    const f = this.canasQueda();
    g.fillStyle(f < 0.25 ? 0xff5a3a : f < 0.55 ? 0xffcf3f : 0x5ad45a).fillRect(57, 74, Math.round(64 * f), 4);
  },

  // al dar un paso (o chocar) con las cañas
  foamStep(dir, bumped) {
    const c = P().canas;
    if (!c) return;
    const E = data.balance.falla.espuma;
    const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
    if (bumped) c.foam += E.choque;
    else {
      if (c.last && dir === OPP[c.last]) c.foam += E.giro;
      else if (c.last && dir !== c.last) c.foam += E.giro / 2;
      c.run = dir === c.last ? c.run + 1 : 0;
      if (c.run >= E.correrDesde) c.foam += E.correr;
      else c.foam = Math.max(0, c.foam - E.calma);
    }
    c.last = bumped ? c.last : dir;
    this.drawFoam();
    if (c.foam >= 100) this.spill();
  },

  // parado: la espuma se asienta
  foamRest(delta) {
    const c = P().canas;
    if (!c || this.walk) return;
    c.run = 0;
    if (c.foam <= 0) return;
    c.foam = Math.max(0, c.foam - (data.balance.falla.espuma.quieto * delta) / 1000);
    this.drawFoam();
  },

  spill() {
    P().canas = null;
    this.foamHud(false);
    sfx.bump();
    this.cameras.main.shake(160, 0.006);
    this.dialog(data.falla.paella.franSara.derrame);
  },

  stepMs(base) {
    return this.carrying() ? data.balance.falla.canasStepMs : base;
  },

  // ---------- bus fallero ----------

  busOpen() {
    const B = data.balance.falla;
    return state.time >= parseClock(B.busFrom) && state.time < parseClock(B.busSale);
  },

  // Gregor lo cuenta al bajar (después de ganarle) o, si eres tú, a las 22:00
  checkBus() {
    const bu = BU();
    const B = data.balance.falla;
    // minijuego del bus: la cuenta atrás de 3 minutos reales
    if (state.mode === 'bus') {
      if (!ACTIVE.includes(bu.stage) || !state.busEndsAt || Date.now() < state.busEndsAt) return false;
      bu.stage = 'missed';
      this.buildProps();
      const T = data.modos.minis;
      this.dialog([['', data.falla.bus.seFue]], () => this.miniEnd({ win: false, kind: 'max', value: 0, lines: [T.busPerdido] }));
      return true;
    }
    if (ACTIVE.includes(bu.stage) && state.time >= parseClock(B.busSale)) {
      bu.stage = 'missed';
      this.buildNpcs();
      this.buildProps();
      this.dialog([['', data.falla.bus.seFue]], () => this.checkEvents());
      return true;
    }
    if (bu.stage === 'none' && state.time >= parseClock(B.busSale)) bu.stage = 'missed';
    if (bu.stage === 'none' && this.busOpen() && (state.me === 'gregor' || state.rec.includes('gregor'))) {
      this.busStart();
      return true;
    }
    return false;
  },

  busStart() {
    const F = data.falla.bus, J = data.falla.juego.bus;
    const bu = BU();
    bu.stage = 'bizum';
    const E = F.encuesta;
    this.dialog(F.gregor.map(([n, t]) => [state.me === 'gregor' ? upMe() : n, t]), () => {
      notify('gregor', fmt(J.encuestaChat, { q: E.pregunta, si: E.si, no: E.no }));
      notify('villa', E.villa);
      this.busAfterPay();
    });
  },

  payers() {
    const bu = BU();
    return bizumPayers(state.me, state.rec).filter((id) => !(id === 'felix' && bu.felixOut));
  },

  busGroupHasTalk(id) {
    const bu = BU();
    if (bu.stage === 'blocked') return id === 'gregor';
    return bu.stage === 'bizum' && this.payers().includes(id) && !bu.paid[id];
  },

  busGroupTalk(id) {
    const bu = BU();
    const F = data.falla.bus, J = data.falla.juego.bus;
    const who = charName(id).toUpperCase();
    if (bu.stage === 'blocked' && id === 'gregor') {
      bu.stage = 'bizum';
      this.dialog(J.gregorSigue);
      return;
    }
    if (bu.paid[id]) { this.dialog([['', J.yaPagado]]); return; }
    if (id === 'felix') {
      bu.felixOut = true;
      this.dialog([[who, F.bizum.felix]], () => this.busAfterPay());
      return;
    }
    if (id === 'juan' && bu.juanAsks < F.bizum.juan.length - 1) {
      this.dialog([[who, F.bizum.juan[bu.juanAsks]]]);
      bu.juanAsks++;
      return;
    }
    const line = id === 'juan' ? F.bizum.juan[F.bizum.juan.length - 1] : id === 'villa' ? F.bizum.villa : F.bizum.default;
    bu.paid[id] = true;
    sfx.confirm();
    this.dialog([[who, line], ['', fmt(J.pagado, { name: charName(id) })]], () => this.busAfterPay());
  },

  // tras cada pago: a la mitad se bloquea el banco de Gregor; con todo pagado, a por las garrafas
  busAfterPay() {
    const bu = BU();
    const F = data.falla.bus, J = data.falla.juego.bus;
    const payers = this.payers();
    const paid = payers.filter((id) => bu.paid[id]).length;
    if (paid >= payers.length) {
      bu.stage = 'mezcla';
      this.buildProps();
      F.erikaJuan.forEach(([n, t]) => notify(n === 'JUAN' ? 'juan' : 'erika', t));
      this.dialog(J.gregorTodo.map(([n, t]) => [state.me === 'gregor' ? upMe() : n, t]), () => this.refreshHud());
      return;
    }
    if (!bu.blockedOnce && state.me !== 'gregor' && payers.length >= 2 && paid >= Math.ceil(payers.length / 2)) {
      bu.blockedOnce = true;
      bu.stage = 'blocked';
      this.dialog(F.gregorBloqueo);
    }
  },

  garrafas() {
    const bu = BU();
    const J = data.falla.juego.bus;
    if (bu.stage !== 'mezcla') { // ya están hechas: os las lleváis
      bu.cogidas = true;
      sfx.confirm();
      this.buildProps();
      this.dialog(J.garrafasYa, () => this.refreshHud());
      return;
    }
    this.dialog([...J.garrafas, ...paginas(frase('bus:garrafas'))], () => {
      this.busy = true;
      this.stopAnims();
      this.scene.launch('Mezcla', {
        onExit: () => { this.busy = false; },
        onEnd: (out) => {
          bu.vasos = out.vasos;
          bu.garrafas = out.results;
          bu.stage = 'ready';
          addMinutes(data.balance.falla.mezclaMinutes);
          this.busy = false;
          this.buildProps();
          this.refreshHud();
          const pages = [];
          if (state.rec.includes('juan') || state.me === 'juan') pages.push(['JUAN', data.falla.bus.mezcla.juan]);
          pages.push(...(state.mode === 'bus' ? data.modos.minis.busYa : J.gregorYa).map(([n, t]) => [state.me === 'gregor' ? upMe() : n, t]));
          if (out.vasos) pages.push(...paginas(frase('bus:llenas')));
          this.dialog(pages, () => this.checkEvents());
        },
      });
      this.scene.bringToTop('Mezcla');
    });
  },

  saraBus(npc) {
    const bu = BU();
    const F = data.falla.bus, J = data.falla.juego.bus;
    if (bu.stage === 'ready') {
      this.dialog([['SARA', J.subir]], (ci) => {
        if (ci !== 0) return;
        const pages = [...F.lista];
        if (state.me === 'juan' || state.rec.includes('juan')) pages.push(...F.listaJuan);
        if (state.rec.includes('felix') && state.mode !== 'bus') pages.push(['', J.felix]);
        this.dialog(pages, () => this.boardBus());
      }, J.subirOpc);
      return;
    }
    if (ACTIVE.includes(bu.stage)) { this.dialog(state.mode === 'bus' ? data.modos.minis.busSinGarrafas : J.sinPagar); return; }
    this.dialog(npc.lines);
  },

  boardBus() {
    const B = data.balance.falla;
    const bu = BU();
    bu.cogidas = true; // si no las habíais recogido, alguien las trae
    this.busy = true;
    this.stopAnims();
    if (state.time < parseClock(B.busSale)) addMinutes(parseClock(B.busSale) - state.time); // el bus sale a las 23:00
    // en el minijuego van todos, Félix también (docs/fase5.md, sección 5.1)
    const aboard = [state.me, ...state.rec.filter((id) => id !== 'felix' || state.mode === 'bus')];
    sfx.page();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.launch('Bus', { aboard, onEnd: (res) => this.busEnd(res, bu), onExit: () => this.scene.start('Minis') });
      this.scene.bringToTop('Bus');
    });
  },

  // vuelta a la falla con el premio
  busEnd(res) {
    const B = data.balance.falla;
    const bu = BU();
    const J = data.falla.juego.bus;
    if (state.mode === 'bus') { this.busScore(res); return; }
    bu.promesasRotas = res.promesasRotas;
    bu.kicked = res.kicked;
    // los que se quedaron en tierra salen del equipo y esperan en la falla
    res.stranded.forEach((id) => {
      const k = state.rec.indexOf(id);
      if (k < 0) return;
      const m = state.team.find((t) => t.id === id);
      state.rec.splice(k, 1);
      state.team = state.team.filter((t) => t.id !== id);
      // el primer sitio libre de la explanada (si no queda ninguno, se repiten)
      const free = STRANDED_SPOTS.find(([sx, sy]) => !bu.stranded.some((o) => o.x === sx && o.y === sy));
      const [x, y] = free || STRANDED_SPOTS[bu.stranded.length % STRANDED_SPOTS.length];
      bu.stranded.push({ id, hp: m ? m.hp : data.balance.maxHp, x, y });
    });
    const vasos = Math.max(0, bu.vasos - res.promesasRotas);
    state.items.vaso += vasos;
    const pages = [];
    if (res.completed) {
      bu.stage = 'done';
      addMinutes(Math.max(0, parseClock(B.busFin) - state.time));
      if (!res.kicked) { state.moralFights = B.moralFights; pages.push(['', J.premioMoral]); } else pages.push(['', J.sinMoral]);
      notify('sara', data.falla.bus.chatPremio);
    } else {
      bu.stage = 'left';
      bu.leftAt = data.falla.bus.paradas[res.leftIdx];
      addMinutes(Math.max(0, parseClock(B.busParadas[res.leftIdx]) + B.dejadoMinutes - state.time));
    }
    if (vasos) pages.push(['', fmt(J.tienesVasos, { n: vasos })]);
    // todos en la falla, junto a donde estaba el bus
    Object.assign(state, { zone: 'falla', x: 12, y: 14, dir: 'down' });
    state.trail = state.rec.map(() => ({ x: 11, y: 11, dir: 'down' }));
    this.scene.restart({ after: 'bus', pages });
  },

  // récord del minijuego: vasos que quedan + impactos − veces que te pillan + amigos subidos en las paradas
  // (puntosAmigo cada uno) + bonusTodos por cada parada en la que los subes a todos
  busScore(res) {
    const bu = BU();
    const B = data.balance.falla;
    const T = data.modos.minis;
    const vasos = Math.max(0, bu.vasos - res.promesasRotas);
    const a = res.recogidos * B.puntosAmigo, b = res.todos * B.bonusTodos;
    const value = vasos + res.hits - res.caught + a + b;
    this.miniEnd({
      win: res.completed, kind: 'max', value,
      lines: [fmt(T.busPuntos, { v: vasos, i: res.hits, c: res.caught, a, b, n: value })],
    });
  },

  rejoin(npc) {
    const bu = BU();
    const s = bu.stranded.find((x) => x.id === npc.id);
    if (!s) return;
    const J = data.falla.juego.bus;
    this.dialog(J.tierraVuelve.map(([n, t]) => [fmt(n, { name: charName(s.id).toUpperCase() }), t]), () => {
      bu.stranded = bu.stranded.filter((x) => x !== s);
      state.rec.push(s.id);
      state.team.push({ id: s.id, hp: s.hp });
      state.trail.push({ x: state.x, y: state.y, dir: state.dir });
      this.buildNpcs();
      this.buildFollowers();
      this.refreshHud();
    });
  },

  // amigos en tierra que se ven en la falla
  strandedNpcs() {
    if (state.zone !== 'falla') return [];
    return BU().stranded.map((s) => ({ id: s.id, sprite: s.id, x: s.x, y: s.y, dir: 'down', kind: 'talk', falla: 'stranded', lines: [] }));
  },
};

function upMe() { return charName(state.me).toUpperCase(); }
