// La vida del barrio en el mapa (src/data/vida.json): lo que dicen los que te siguen al pasar por los sitios, los
// carteles, el gato y los pequeños eventos de la noche. Nada para el juego ni corta el paso.
// Son métodos de WorldScene (se mezclan con Object.assign al final de WorldScene.js).
import Phaser from 'phaser';
import { data } from '../data/index.js';
import { state, addMinutes, parseClock } from '../systems/state.js';
import { TILE } from '../systems/map.js';
import { Bubbles } from '../systems/bubbles.js';
import { sfx } from '../systems/sfx.js';
import { fmt } from '../systems/battle.js';
import { standFrame } from './BootScene.js';
import { V, mem, pasa, frase, paginas, chat } from '../systems/vida.js';

const B = () => data.balance.vida;
const E = () => V().eventos;
const footX = (x) => x * TILE + TILE / 2, footY = (y) => y * TILE + TILE - 2;
const uno = (l) => l[Math.floor(Math.random() * l.length)];
const aHora = (e) => (!e.desde || state.time >= parseClock(e.desde)) && (!e.hasta || state.time < parseClock(e.hasta));
const lee = (t) => Math.min(4200, Math.max(1900, 1200 + t.length * 45));

export const VidaWorld = {
  creaVida(entra) {
    this.vidaCosas = []; this.gato = null; this.luzT = 0; this.relojT = 0; this.vidaVecina = null;
    // de quien no va contigo: el repartidor, la vecina...
    this.sueltos = new Bubbles(this, { depth: 9400, scroll: true, place: (it, w, h) => this.ponSuelto(it, w, h) });
    if (state.mode !== 'noche') return;
    const m = mem();
    this.vidaCosas = V().carteles.filter((c) => c.zona === state.zone).map((c) => ({ ...c, nombre: c.nombre || data.npcs.etiquetas.cartel }));
    this.vidaCosas.forEach((c) => !c.sinDibujo && this.pintaCartel(c));
    if (!m.gato) { const [z, x, y] = uno(E().gato.sitios); m.gato = { z, x, y }; }
    if (m.gato.z === state.zone) this.ponGato(m.gato);
    // lo sólido de aquí también lo es para todos
    const era = this.world.solidAt;
    this.world.solidAt = (x, y) => era(x, y) || this.vidaCosas.some((c) => c.solido && c.x === x && c.y === y);
    const f = E().farola;
    if (f.zona === state.zone) this.farola = this.add.rectangle(f.x * TILE - 14, (f.y - 2) * TILE + 6, 20, 14, 0x0c0818, 0.72).setDepth(f.y * TILE + 17).setVisible(false);
    else this.farola = null;
    if (!entra) { m.zona = state.zone; return; }
    if (m.zona && m.zona !== state.zone) pasa(`cruza:${m.zona}-${state.zone}`);
    m.zona = state.zone;
    m.enZona = 0;
    this.time.delayedCall(1500, () => this.vidaDi('cruza'));
  },

  pintaCartel(c) {
    const g = this.add.graphics(), x = c.x * TILE, y = c.y * TILE;
    const top = c.poste ? y - 8 : y - 4;
    if (c.poste) g.fillStyle(0x2a1a0c).fillRect(x + 2, y + 4, 2, 11).fillRect(x + 12, y + 4, 2, 11);
    g.fillStyle(0x2a1a0c).fillRect(x, top, 16, 14).fillStyle(0xf0d9a8).fillRect(x + 1, top + 1, 14, 12);
    g.fillStyle(0xb8302b).fillRect(x + 3, top + 3, 10, 2).fillStyle(0x4a2f16).fillRect(x + 3, top + 7, 10, 1).fillRect(x + 3, top + 9, 7, 1);
    g.setDepth(y + (c.poste ? 15 : 1));
    c.solido = true;
  },

  ponGato({ x, y }) {
    const spr = this.add.image(footX(x), footY(y), 'gato').setOrigin(0.5, 1).setScale(0.42).setDepth(footY(y));
    this.tweens.add({ targets: spr, scaleY: 0.39, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.gato = { id: 'gato', x, y, nombre: E().gato.nombre, solido: true, spr };
    this.vidaCosas.push(this.gato);
  },

  // un cartel o el gato en esa casilla
  vidaEn(x, y) { return (this.vidaCosas || []).find((c) => c.y === y && x >= c.x && x < c.x + (c.ancho || 1)) || null; },

  vidaMira(c) {
    if (c.id === 'gato') { this.acaricia(c); return; }
    const l = c.segun ? c.segun.find((s) => state.rec.length >= s.bajados[0]).lineas : c.lineas;
    this.dialog(l.map(([q, t]) => [q, fmt(t, { n: state.rec.length })]));
  },

  acaricia(c) {
    const G = E().gato;
    sfx.confirm();
    c.spr.setFlipX(state.x < c.x);
    if (mem().ha.gato) { this.dialog([['', G.otra]]); return; }
    pasa('gato');
    addMinutes(B().gatoMin);
    this.refreshHud();
    this.dialog([[G.nombre, G.miau], ['', fmt(G.caricia, { m: B().gatoMin })], ...paginas(frase('gato'))], () => this.timePassed());
  },

  // ---------- frases ----------

  // en globo, encima de quien habla: los tuyos o alguien que se vea por ahí
  vidaDi(cuando, ctx = {}) {
    if (this.busy || this.talk.busy || !this.scene.isActive()) return false;
    const f = frase(cuando, { una: true, quien: (id) => this.seLeVe(id), ...ctx });
    if (!f) return false;
    f.lineas.forEach(([id, t]) => this.talk.say({ id, follow: true }, t, { name: this.nombreDe(id), wait: lee(t) }));
    return true;
  },

  seLeVe(id) {
    const s = this.npcs.find((n) => n.id === id)?.sprite, v = this.cameras.main.worldView;
    return !!s && s.visible && v.contains(s.x, s.y);
  },

  // después de cada casilla: cada tantas, algo de lo que hay alrededor
  vidaPaso() {
    if (state.mode !== 'noche' || state.final) return;
    const m = mem();
    m.pasos++;
    m.enZona = (m.enZona || 0) + 1;
    if (m.pasos < B().pasos || this.talk.busy || this.lobo?.modo === 'persigue') return;
    if (this.vidaDi('paso')) m.pasos = 0;
  },

  // ---------- los pequeños eventos ----------

  vidaUpdate(time, delta) {
    this.sueltos.update(time);
    if (state.mode !== 'noche') return;
    if (this.farola) { // a la 01:00 empieza a parpadear
      this.luzT -= delta;
      if (this.luzT <= 0) { this.luzT = 60 + Math.random() * (Math.random() < 0.25 ? 1400 : 180); this.farola.setVisible(aHora(E().farola) && !this.farola.visible); }
    }
    this.relojT -= delta;
    if (this.relojT > 0 || this.busy || state.final) return;
    this.relojT = 500;
    chat('reloj', { siempre: true, una: true });
    const m = mem(), e = E(), toca = (k) => !m.ha[k] && aHora(e[k]) && (!e[k].zona || e[k].zona === state.zone);
    if (!this.vidaVecina && e.vecina.zona === state.zone && aHora(e.vecina)) this.ponVecina();
    if (this.vidaVecina && toca('vecina') && Math.abs(footX(state.x) - e.vecina.x) < e.vecina.cerca * TILE && state.y < 8 + e.vecina.cerca) {
      pasa('vecina');
      this.sueltoDi('vecina', this.vidaVecina);
    }
    if (this.talk.busy) return;
    if (toca('medianoche') && state.rec.length >= e.medianoche.bajados) { pasa('medianoche'); this.medianoche(); return; }
    if (toca('confeti')) { pasa('confeti'); this.confeti(); return; }
    if (toca('repartidor') && (m.enZona || 0) >= B().repartidorPasos) { pasa('repartidor'); this.repartidor(); }
  },

  sueltoDi(cuando, spr) {
    const f = frase(cuando, { dentro: false });
    if (f) this.sueltos.say({ spr, follow: true }, f.lineas[0][1], { name: this.nombreDe(f.lineas[0][0]), wait: lee(f.lineas[0][1]) });
  },

  ponSuelto(it, w, h) {
    const s = it.who.spr, v = this.cameras.main.worldView, top = s.y - (s.alto || 34);
    return { x: Phaser.Math.Clamp(s.x - w / 2, v.x + 4, v.right - 4 - w), y: Phaser.Math.Clamp(top - 6 - h, v.y + 62, v.bottom - 12 - h), tx: Phaser.Math.Clamp(s.x, v.x + 6, v.right - 6), ty: top };
  },

  // la vecina, asomada al balcón: medio cuerpo y la barandilla
  ponVecina() {
    const { x, y } = E().vecina, g = this.add.graphics();
    const s = this.add.image(0, 0, 'vecina_mapa', standFrame('down')).setOrigin(0.5, 0.62).setCrop(0, 0, 32, 20).setScale(0.8);
    g.fillStyle(0x2a1a0c).fillRect(-11, -1, 22, 8).fillStyle(0x8a94a8);
    for (let i = -10; i <= 9; i += 3) g.fillRect(i, 0, 1, 6);
    g.fillRect(-11, -1, 22, 1);
    this.vidaVecina = this.add.container(x, y, [s, g]).setDepth(8 * TILE + 1);
    this.vidaVecina.alto = 18;
  },

  // las doce y ya sois unos cuantos: todos miran el móvil a la vez
  medianoche() {
    [this.player, ...this.followers].forEach((s, i) => {
      const g = this.add.graphics().setDepth(9390).fillStyle(0x14101e).fillRect(-4, -6, 8, 12).fillStyle(0x8fd0ff).fillRect(-3, -5, 6, 9);
      const c = this.add.container(s.x, s.y - 34, [g]).setAlpha(0);
      this.tweens.add({ targets: c, alpha: 1, duration: 140, delay: i * 70 });
      this.tweens.add({ targets: c, alpha: 0, duration: 300, delay: 2400, onComplete: () => c.destroy() });
      const sigue = () => c.active && s.active && c.setPosition(s.x, s.y - 34);
      this.events.on('update', sigue);
      this.time.delayedCall(2800, () => this.events.off('update', sigue));
    });
    sfx.notif();
    this.vidaDi('medianoche');
  },

  confeti() {
    const v = this.cameras.main, col = [0xffcf3f, 0xff6b6b, 0x5ad45a, 0x7fc4ec, 0xffffff];
    for (let i = 0; i < 110; i++) {
      const r = this.add.rectangle(Math.random() * v.width, -8 - Math.random() * 40, 3, 4, uno(col)).setScrollFactor(0).setDepth(8900);
      this.tweens.add({ targets: r, y: v.height + 10, x: r.x + (Math.random() - 0.5) * 70, angle: 540, delay: Math.random() * 2200, duration: 2400 + Math.random() * 1500, onComplete: () => r.destroy() });
    }
    // lo dice el que tengas más cerca de los de la falla o, si no, uno de los tuyos
    const n = this.npcs.filter((x) => x.kind !== 'rival' && x.kind !== 'lobo' && this.seLeVe(x.id)).sort((a, b) => Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y))[0];
    const id = n?.id || uno(state.rec);
    const f = id && frase('confeti', { dentro: false });
    if (f) this.talk.say({ id, follow: true }, f.lineas[0][1], { name: this.nombreDe(id), wait: lee(f.lineas[0][1]) });
  },

  // cruza la calle entera en bici; se le atraviesa
  repartidor() {
    const g = this.add.graphics(), W2 = this.world.map.widthInPixels, y = footY(E().repartidor.fila), ms = B().repartidorMs;
    const s = this.add.sprite(0, -5, 'repartidor_mapa', standFrame('right')).setOrigin(0.5, 1).setCrop(0, 0, 32, 25);
    g.lineStyle(2, 0x14101e).strokeCircle(-8, -4, 5).strokeCircle(9, -4, 5).lineStyle(2, 0xd93b3b).lineBetween(-8, -4, -1, -10).lineBetween(-1, -10, 7, -10).lineBetween(7, -10, 9, -4).lineBetween(-8, -4, 2, -4).lineBetween(2, -4, 7, -10);
    g.fillStyle(0x14101e).fillRect(-17, -24, 11, 11).fillStyle(0xffcf3f).fillRect(-16, -23, 9, 9).fillStyle(0xb8302b).fillRect(-14, -20, 5, 3);
    const der = state.x > this.world.map.width / 2; // sale por el lado contrario al tuyo
    const c = this.add.container(der ? -30 : W2 + 30, y, [s, g]).setDepth(y).setScale(der ? 1 : -1, 1);
    c.alto = 36;
    let dicho = false;
    this.tweens.add({
      targets: c, x: der ? W2 + 30 : -30, duration: ms * this.world.map.width,
      onUpdate: () => { if (!dicho && !this.busy && Math.abs(c.x - this.player.x) < 110) { dicho = true; beepBici(); this.sueltoDi('repartidor', c); } },
      onComplete: () => c.destroy(),
    });
  },
};

const beepBici = () => { sfx.cursor(); setTimeout(() => sfx.cursor(), 140); };
