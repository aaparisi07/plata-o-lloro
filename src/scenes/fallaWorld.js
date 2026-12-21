// Las misiones de la falla en el mapa (docs/misiones-falla.md): lo que pasa al hablar con Erika, Sandra,
// Irene, Sonia, Claudia, Fran y Sara, Fu y el grupo; la nevera del Hookah; las cañas; y el bus fallero.
// Son métodos de WorldScene (se mezclan con Object.assign al final de WorldScene.js).
import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { sfx } from '../systems/sfx.js';
import { state, addMinutes } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { addText, COLORS } from '../systems/dialog.js';
import { TILE } from '../systems/map.js';
import { notify } from '../systems/chat.js';
import { hasAll, soniaOptions } from '../systems/falla.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const P = () => state.falla.paella;

// cosas que no son personas pero se pueden mirar (y no se pueden pisar)
const PROPS = [
  { id: 'nevera', zone: 'cedro', x: 31, y: 6, when: () => P().claudiaAsked && !P().tofu && !P().got.pollo },
];

export const FallaWorld = {
  // ---------- props ----------

  propList() {
    return PROPS.filter((p) => p.zone === state.zone && p.when());
  },

  propAt(x, y) {
    return this.propList().find((p) => p.x === x && p.y === y) || null;
  },

  buildProps() {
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
    if (npc.falla === 'saraBus') return this.saraBus(), true;
    return false;
  },

  propInteract(p) {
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
    }, [...who.map((id) => charName(id)), J.nada]);
    return true;
  },

  groupHasTalk(id) {
    if (id === 'juan' && P().stage === 'listed' && !P().got.paella) return true;
    return this.busGroupHasTalk ? this.busGroupHasTalk(id) : false;
  },

  groupTalkTo(id) {
    if (id === 'juan' && P().stage === 'listed' && !P().got.paella) { this.gotItem('paella', data.falla.paella.juan); return; }
    if (this.busGroupTalk) this.busGroupTalk(id);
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
    if (!hasAll(p)) { this.dialog(F.erikaBLV); return; }
    this.dialog(F.erikaCocinar, () => this.cook());
  },

  cook() {
    this.busy = true;
    this.stopAnims();
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.launch('Cocina', {
        onEnd: (out) => {
          const B = data.balance.falla;
          const p = P();
          p.stage = 'done';
          p.score = out.score;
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
        if (pts >= umbral) this.gotItem('bajoqueta', S.rabia);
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

  // Claudia: pollo a cambio de tofu (la nevera del Hookah)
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
    if (p.got.conejo || p.stage === 'none') { this.dialog(npc.lines); return; }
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
    this.dialog(data.falla.paella.franSara.fu, () => {
      p.canas = { foam: 0, run: 0, last: null };
      sfx.confirm();
      this.foamHud(true);
    });
  },

  // ---------- las cañas: medidor de espuma ----------

  carrying() { return !!P().canas; },

  foamHud(show) {
    if (!this.foam) {
      this.foam = {
        box: this.add.graphics().setScrollFactor(0).setDepth(9001),
        label: addText(this, 10, 50, data.falla.juego.canas, COLORS.acc).setScrollFactor(0).setDepth(9002),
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
    g.fillStyle(0x14101e).fillRect(4, 46, 124, 16);
    g.fillStyle(0x2b1f4a).fillRect(6, 48, 120, 12);
    g.fillStyle(0x14101e).fillRect(56, 51, 66, 6);
    const f = Phaser.Math.Clamp(c.foam / 100, 0, 1);
    g.fillStyle(f > 0.75 ? 0xff5a3a : f > 0.45 ? 0xffcf3f : 0xf4ead5).fillRect(57, 52, Math.round(64 * f), 4);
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

  // parado: la espuma baja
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
};

