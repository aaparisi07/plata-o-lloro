import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { emit } from '../systems/events.js';
import { state, clock, pendingMissions, missionList, parseClock, addMinutes } from '../systems/state.js';
import { fmt, rivalDef } from '../systems/battle.js';
import { W, addBox, addText, COLORS, blink } from '../systems/dialog.js';
import { createMarxalenes, TILE } from '../systems/map.js';
import { standFrame } from './BootScene.js';
import { openDialog } from './DialogScene.js';
import { toasts, clearToasts } from '../systems/chat.js';

const STEP_MS = 140; // lo que tarda en andar una casilla
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const isPlayable = (id) => !!data.characters.characters[id];

// Un personaje de 32x32 se pinta con los pies en su casilla de 16x16 (como en Blanco/Negro).
const footX = (x) => x * TILE + TILE / 2;
const footY = (y) => y * TILE + TILE - 2;

export default class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }

  init(params) {
    this.params = params || {};
    this.busy = false;
    this.walk = null; // paso en curso
  }

  create() {
    this.cameras.main.fadeIn(200, 0, 0, 0);
    const world = createMarxalenes(this);
    this.world = world;
    world.labels.forEach((l) => l.setDepth(5000));

    if (state.x === null) { state.x = world.spawn.x; state.y = world.spawn.y; }

    this.npcs = [];
    this.buildNpcs();

    // jugador y grupo
    this.player = this.add.sprite(footX(state.x), footY(state.y), `${state.me}_mapa`, standFrame(state.dir)).setOrigin(0.5, 1);
    this.followers = [];
    this.buildFollowers();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, world.map.widthInPixels, world.map.heightInPixels);
    cam.startFollow(this.player, true);
    cam.setFollowOffset(0, 8);

    // noche
    this.add.rectangle(0, 0, W, 180, 0x1e1450, 0.18).setOrigin(0).setScrollFactor(0).setDepth(9000);

    // HUD
    this.hudText = data.texts.hud;
    addBox(this, 4, 4, 124, 41).setScrollFactor(0).setDepth(9001);
    this.hudClock = addText(this, 10, 10, '', COLORS.acc).setScrollFactor(0).setDepth(9002);
    this.hudGroup = addText(this, 10, 21, '').setScrollFactor(0).setDepth(9002);
    this.hudPhone = addText(this, 10, 32, '').setScrollFactor(0).setDepth(9002);
    this.refreshHud();

    // notificación de WhatsApp arriba a la derecha
    this.toast = null;

    this.handleArrival();
  }

  // ---------- gente en el mapa ----------

  isActiveRival(id) {
    return missionList().includes(id) && !state.done[id];
  }

  npcVisible(n) {
    if (isPlayable(n.id) && (n.id === state.me || state.rec.includes(n.id))) return false;
    if (n.onlyFor && n.onlyFor !== state.me) return false;
    if (n.requires && !state.done[n.requires]) return false;
    if (n.kind === 'rival' && !this.isActiveRival(n.id)) return false;
    if (n.from && state.time < parseClock(n.from)) return false;
    return true;
  }

  npcList() {
    const list = data.npcs.npcs.filter((n) => this.npcVisible(n)).map((n) => {
      if (n.spots) { const [x, y] = n.spots[state.joseja.spot]; return { ...n, x, y }; }
      return { ...n };
    });
    if (state.javi.appeared && this.isActiveRival('javi')) {
      list.push({ id: 'javi', sprite: 'javi', x: state.javi.x, y: state.javi.y, dir: 'down', kind: 'rival' });
    }
    return list;
  }

  // los que aún no han llegado (Cis, Gregor, Félix antes de las 22:00): en su sitio sale la hora
  absentList() {
    return data.npcs.npcs.filter((n) => n.from && state.time < parseClock(n.from) && this.isActiveRival(n.id));
  }

  buildNpcs() {
    this.npcs.forEach((n) => { n.sprite.destroy(); n.chair?.destroy(); n.mark?.destroy(); });
    (this.absentMarks || []).forEach((m) => m.destroy());
    this.absentMarks = this.absentList().map((n) => addText(this, footX(n.x), n.y * TILE - 2, n.from, COLORS.soft)
      .setOrigin(0.5, 0).setDepth(footY(n.y) - 1).setAlpha(0.8));
    this.visibleKey = this.npcList().map((n) => n.id).join();
    this.npcs = this.npcList().map((n) => {
      const npc = { ...n };
      if (n.sit) npc.chair = this.add.rectangle(footX(n.x), n.y * TILE + 12, 10, 4, 0x6e4521).setDepth(n.y * TILE);
      npc.sprite = this.add.sprite(footX(n.x), footY(n.y) + (n.sit ? 1 : 0), `${n.sprite}_mapa`, standFrame(n.dir))
        .setOrigin(0.5, 1).setDepth(footY(n.y));
      if (n.kind === 'rival') {
        npc.mark = addText(this, footX(n.x), n.y * TILE - 22, '!', COLORS.acc).setOrigin(0.5, 0).setDepth(5001);
      }
      return npc;
    });
  }

  buildFollowers() {
    this.followers.forEach((f) => f.destroy());
    while (state.trail.length < state.rec.length) state.trail.push({ x: state.x, y: state.y, dir: state.dir });
    this.followers = state.rec.map((id, i) => {
      const t = state.trail[i];
      return this.add.sprite(footX(t.x), footY(t.y), `${id}_mapa`, standFrame(t.dir)).setOrigin(0.5, 1);
    });
    this.sortDepths();
  }

  refreshHud() {
    this.hudClock.setText(`${state.time >= 24 * 60 ? this.hudText.day2 : this.hudText.day} ${clock()}`)
      .setColor(state.time >= parseClock(data.missions.main.lateFrom) ? '#ff5a5a' : COLORS.acc);
    this.hudGroup.setText(`${this.hudText.group} ${1 + state.rec.length}/${data.characters.order.length}`);
    this.hudPhone.setText(state.unread ? fmt(this.hudText.unread, { n: state.unread }) : this.hudText.phone)
      .setColor(state.unread ? '#25d366' : COLORS.soft);
  }

  // ---------- móvil ----------

  openPhone() {
    this.busy = true;
    this.stopAnims();
    this.dropToast();
    clearToasts();
    this.scene.launch('Phone', { onClose: () => { this.busy = false; this.refreshHud(); } });
    this.scene.bringToTop('Phone');
  }

  dropToast() {
    if (!this.toast) return;
    this.toast.timer?.remove();
    this.toast.items.forEach((o) => o.destroy());
    this.toast = null;
  }

  // Saca la siguiente notificación de la cola: nombre en verde y el mensaje recortado.
  nextToast() {
    if (this.toast || !toasts.length || this.scene.isActive('Phone')) return;
    const m = toasts.shift();
    const w = 186, x = W - w - 4, y = 4;
    const g = this.add.graphics().setScrollFactor(0).setDepth(9500);
    g.fillStyle(0x14101e).fillRoundedRect(x, y, w, 26, 4);
    g.fillStyle(0x202c33).fillRoundedRect(x + 1, y + 1, w - 2, 24, 4);
    g.fillStyle(0x00a884).fillRect(x + 1, y + 4, 3, 18);
    const name = addText(this, x + 8, y + 4, charName(m.from), '#25d366').setScrollFactor(0).setDepth(9501);
    let text = m.text;
    const maxChars = Math.floor((w - 14) / 8);
    if (text.length > maxChars) text = `${text.slice(0, maxChars - 1)}…`;
    const body = addText(this, x + 8, y + 15, text, '#e9edef').setScrollFactor(0).setDepth(9501);
    const items = [g, name, body];
    items.forEach((o) => { o.y -= 34; });
    this.tweens.add({ targets: items, y: '+=34', duration: 180, ease: 'Quad.out' });
    sfx.notif();
    this.refreshHud();
    this.toast = { items };
    this.toast.timer = this.time.delayedCall(2300, () => {
      this.tweens.add({
        targets: items, y: '-=34', duration: 160, ease: 'Quad.in',
        onComplete: () => { items.forEach((o) => o.destroy()); this.toast = null; },
      });
    });
  }

  // ---------- llegada al mapa ----------

  // Qué pasa al entrar en el mapa: intro, vuelta de un combate ganado o perdido.
  handleArrival() {
    const { after, id } = this.params;
    const M = data.missions.main;
    if (after === 'intro') {
      clearToasts();
      emit('start');
      this.dialog(M.intro.map(([n, t]) => [n, fmt(t, { me: charName(state.me) })]), () => this.checkEvents());
    } else if (after === 'win') {
      this.cameras.main.flash(330, 255, 255, 255);
      this.dialog(data.rivals[id].win, () => this.time.delayedCall(200, () => this.checkEvents()));
    } else if (after === 'lose') {
      this.dialog(M.lose, () => this.checkEvents());
    } else {
      this.checkEvents();
    }
  }

  // Lo que puede saltar solo: el final o la aparición de Javi.
  checkEvents() {
    if (this.busy) return;
    if (this.nightOver()) { this.dialog(data.missions.main.nightOver, () => this.finale()); return; }
    if (!pendingMissions().length) { this.finale(); return; }
    this.checkJavi();
  }

  dialog(pages, onEnd, choices) {
    this.busy = true;
    this.stopAnims();
    openDialog(this, pages, (ci) => { this.busy = false; if (onEnd) onEnd(ci); }, choices);
  }

  nightOver() {
    if (state.time < parseClock(data.missions.main.end)) return false;
    if (!state.fired.night_over) emit('night_over');
    return true;
  }

  finale() {
    const F = data.missions.main.finale;
    this.dialog(F.pages, (ci) => {
      state.end = ci;
      sfx.fanfare();
      this.scene.start('End');
    }, F.choices);
  }

  // ---------- Javi: aparece a tu lado a las 23:30 o con 5 reclutados ----------

  checkJavi() {
    const J = data.missions.main.javi;
    if (state.javi.appeared || !this.isActiveRival('javi')) return;
    if (state.rec.length < J.recruits && state.time < parseClock(J.at)) return;
    const spot = ['right', 'left', 'down', 'up'].map((d) => [state.x + DELTA[d][0], state.y + DELTA[d][1]])
      .find(([x, y]) => !this.world.solidAt(x, y) && !this.npcAt(x, y) && !this.followerAt(x, y))
      || [state.x + 1, state.y];
    Object.assign(state.javi, { appeared: true, x: spot[0], y: spot[1] });
    emit('javi_appears');
    this.buildNpcs();
    this.smoke(spot[0], spot[1]);
    // te giras hacia él
    const dx = spot[0] - state.x, dy = spot[1] - state.y;
    state.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    this.player.setFrame(standFrame(state.dir));
    this.encounter('javi');
  }

  // ---------- Joseja: el escondite ----------

  checkJoseja() {
    const j = this.npcs.find((n) => n.id === 'joseja');
    if (!j || this.busy) return;
    const dist = Math.max(Math.abs(j.x - state.x), Math.abs(j.y - state.y));
    if (dist > j.vanishAt) return;
    if (state.joseja.seen >= j.stayAfter) { this.encounter('joseja'); return; }
    state.joseja.seen++;
    // se va a otro sitio que no esté al lado tuyo
    const options = j.spots.map((_, i) => i).filter((i) => i !== state.joseja.spot
      && Math.max(Math.abs(j.spots[i][0] - state.x), Math.abs(j.spots[i][1] - state.y)) > j.vanishAt + 2);
    state.joseja.spot = Phaser.Utils.Array.GetRandom(options);
    this.smoke(j.x, j.y);
    sfx.bump();
    j.sprite.setVisible(false);
    j.mark?.setVisible(false);
    emit(`joseja_seen:${state.joseja.seen}`);
    this.dialog(j.vanishLines, () => this.buildNpcs());
  }

  smoke(x, y) {
    for (let i = 0; i < 7; i++) {
      const c = this.add.circle(footX(x) + Phaser.Math.Between(-8, 8), footY(y) - Phaser.Math.Between(4, 22), Phaser.Math.Between(4, 7), 0xd8d4e8, 0.9)
        .setDepth(6000);
      this.tweens.add({ targets: c, scale: 2.2, alpha: 0, y: c.y - 10, duration: 600 + i * 40, onComplete: () => c.destroy() });
    }
  }

  // ---------- hablar y combatir ----------

  encounter(id) {
    const def = rivalDef(id, data);
    this.dialog(def.intro, () => {
      if (def.special === 'truquet') this.truquet(id);
      else this.startBattle(id);
    });
  }

  truquet(id) {
    const truc = data.truc;
    this.busy = true;
    // una mano 1 contra 1 con el motor del truc; las reglas forced de tu personaje también cuentan
    const mine = (state.team.find((m) => m.hp > 0) || state.team[0])?.id || state.me;
    this.scene.launch('Truc', {
      mode: 'cis',
      seats: [mine, 'cis'],
      onEnd: ({ result: r }) => {
        const opts = {};
        if (r === 'lose') opts.patiencePenalty = truc.cisTruquet.loseCost;
        if (r === 'win') opts.foeDmgMult = 1 + truc.cisTruquet.winFoeDmgBonus;
        emit(`truquet:${r}`);
        this.startBattle(id, opts);
      },
    });
    this.scene.bringToTop('Truc');
  }

  startBattle(id, opts = {}) {
    this.busy = true;
    this.cameras.main.fadeOut(250, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Battle', { rivalId: id, opts }));
  }

  sortDepths() {
    this.player.setDepth(this.player.y + 0.5);
    this.followers.forEach((f) => f.setDepth(f.y + 0.1));
  }

  stopAnims() {
    this.player.stop().setFrame(standFrame(state.dir));
    this.followers.forEach((f, i) => f.stop().setFrame(standFrame(state.trail[i].dir)));
  }

  npcAt(x, y) {
    return this.npcs.find((n) => n.x === x && n.y === y && n.sprite.visible);
  }

  followerAt(x, y) {
    return state.trail.slice(0, state.rec.length).some((t) => t.x === x && t.y === y);
  }

  interact() {
    const [dx, dy] = DELTA[state.dir];
    const fx = state.x + dx, fy = state.y + dy;
    const npc = this.npcAt(fx, fy);
    if (npc) {
      if (!npc.sit) { npc.dir = OPPOSITE[state.dir]; npc.sprite.setFrame(standFrame(npc.dir)); }
      if (npc.kind === 'rival' && this.isActiveRival(npc.id)) this.encounter(npc.id);
      else this.dialog(npc.lines);
      return;
    }
    const absent = this.absentList().find((n) => n.x === fx && n.y === fy);
    if (absent) { this.dialog(absent.beforeLines); return; }
    const sign = this.world.signs.find((s) => fx >= s.x0 && fx <= s.x1 && fy >= s.y0 && fy <= s.y1);
    if (sign && data.npcs.signs[sign.id]) this.dialog(data.npcs.signs[sign.id]);
  }

  tryStep(dir) {
    state.dir = dir;
    const [dx, dy] = DELTA[dir];
    const nx = state.x + dx, ny = state.y + dy;
    if (this.world.solidAt(nx, ny) || this.npcAt(nx, ny)) {
      this.player.stop().setFrame(standFrame(dir));
      if (input.dir) sfx.bump();
      return;
    }
    // cada uno del grupo pasa a la casilla del de delante
    const from = [{ x: state.x, y: state.y }, ...state.trail.map((t) => ({ x: t.x, y: t.y }))];
    const newTrail = state.rec.map((_, i) => {
      const prev = from[i], cur = state.trail[i];
      let fdir = cur.dir;
      if (prev.x > cur.x) fdir = 'right'; else if (prev.x < cur.x) fdir = 'left';
      else if (prev.y > cur.y) fdir = 'down'; else if (prev.y < cur.y) fdir = 'up';
      return { x: prev.x, y: prev.y, dir: fdir };
    });
    this.walk = {
      t: 0,
      from: [{ x: state.x, y: state.y }, ...state.trail.slice(0, state.rec.length)],
      to: [{ x: nx, y: ny }, ...newTrail],
    };
    state.x = nx; state.y = ny;
    state.trail = newTrail;
    this.player.play(`${state.me}_andar_${dir}`, true);
    this.followers.forEach((f, i) => {
      const moved = this.walk.from[i + 1].x !== newTrail[i].x || this.walk.from[i + 1].y !== newTrail[i].y;
      if (moved) f.play(`${state.rec[i]}_andar_${newTrail[i].dir}`, true);
    });
  }

  // después de cada casilla andada
  afterStep() {
    // el reloj: +5 minutos cada 20 casillas
    const B = data.balance;
    state.steps++;
    if (state.steps >= B.stepsPerTick) {
      state.steps = 0;
      addMinutes(B.stepMinutes);
      this.refreshHud();
      // si a esta hora llega alguien, aparece en el mapa
      if (this.npcList().map((n) => n.id).join() !== this.visibleKey) this.buildNpcs();
    }
    this.checkJoseja();
    if (!this.busy) this.checkEvents();
  }

  update(time, delta) {
    this.npcs.forEach((n) => n.mark && n.sprite.visible && n.mark.setVisible(blink(time, 1000, 660)));
    this.nextToast();
    if (this.busy) return;

    if (this.walk) {
      const w = this.walk;
      w.t = Math.min(1, w.t + delta / STEP_MS);
      const sprites = [this.player, ...this.followers];
      sprites.forEach((s, i) => {
        const a = w.from[i], b = w.to[i];
        s.x = Math.round(Phaser.Math.Linear(footX(a.x), footX(b.x), w.t));
        s.y = Math.round(Phaser.Math.Linear(footY(a.y), footY(b.y), w.t));
      });
      this.sortDepths();
      if (w.t < 1) return;
      this.walk = null;
      this.afterStep();
      if (this.busy) { this.stopAnims(); return; }
      // si sigues con la dirección pulsada, encadena el paso sin pararte
      const dir = input.heldDir();
      if (dir) { this.tryStep(dir); if (this.walk) return; }
      this.stopAnims();
      return;
    }

    if (input.a) { this.interact(); return; }
    if (input.b) { this.openPhone(); return; }
    const dir = input.heldDir() || input.dir; // input.dir: por si la pulsación dura menos de un fotograma
    if (dir) this.tryStep(dir);
  }
}
