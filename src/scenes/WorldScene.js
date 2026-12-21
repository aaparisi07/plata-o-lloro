import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, clock, pendingRivals } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { W, addBox, addText, COLORS, blink } from '../systems/dialog.js';
import { createMarxalenes, TILE } from '../systems/map.js';
import { standFrame } from './BootScene.js';
import { openDialog } from './DialogScene.js';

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

    // NPCs
    this.npcs = [];
    for (const n of data.npcs.npcs) {
      if (isPlayable(n.id) && (n.id === state.me || state.rec.includes(n.id))) continue;
      const npc = { ...n };
      if (n.sit) npc.chair = this.add.rectangle(footX(n.x), n.y * TILE + 12, 10, 4, 0x6e4521).setDepth(n.y * TILE);
      npc.sprite = this.add.sprite(footX(n.x), footY(n.y) + (n.sit ? 1 : 0), `${n.sprite}_mapa`, standFrame(n.dir))
        .setOrigin(0.5, 1).setDepth(footY(n.y));
      if (this.isActiveRival(n.id)) {
        npc.mark = addText(this, footX(n.x), n.y * TILE - 22, '!', COLORS.acc).setOrigin(0.5, 0).setDepth(5001);
      }
      this.npcs.push(npc);
    }

    // jugador y grupo
    this.player = this.add.sprite(footX(state.x), footY(state.y), `${state.me}_mapa`, standFrame(state.dir)).setOrigin(0.5, 1);
    while (state.trail.length < state.rec.length) state.trail.push({ x: state.x, y: state.y, dir: state.dir });
    this.followers = state.rec.map((id, i) => {
      const t = state.trail[i];
      return this.add.sprite(footX(t.x), footY(t.y), `${id}_mapa`, standFrame(t.dir)).setOrigin(0.5, 1);
    });
    this.sortDepths();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, world.map.widthInPixels, world.map.heightInPixels);
    cam.startFollow(this.player, true);
    cam.setFollowOffset(0, 8);

    // noche
    this.add.rectangle(0, 0, W, 180, 0x1e1450, 0.18).setOrigin(0).setScrollFactor(0).setDepth(9000);

    // HUD
    const H = data.texts.hud;
    addBox(this, 4, 4, 124, 30).setScrollFactor(0).setDepth(9001);
    this.hudClock = addText(this, 10, 10, '', COLORS.acc).setScrollFactor(0).setDepth(9002);
    this.hudGroup = addText(this, 10, 21, '').setScrollFactor(0).setDepth(9002);
    this.hudText = H;
    this.refreshHud();

    this.handleArrival();
  }

  isActiveRival(id) {
    return data.missions.main.rivals.includes(id) && id !== state.me && !state.done[id];
  }

  refreshHud() {
    this.hudClock.setText(`${this.hudText.day} ${clock()}`);
    this.hudGroup.setText(`${this.hudText.group} ${1 + state.rec.length}/${data.characters.order.length}`);
  }

  // Qué pasa al entrar en el mapa: intro, vuelta de un combate ganado o perdido.
  handleArrival() {
    const { after, id } = this.params;
    const M = data.missions.main;
    if (after === 'intro') {
      const rivals = pendingRivals().map(charName).join(' y ');
      this.dialog(M.intro.map(([n, t]) => [n, fmt(t, { me: charName(state.me), rivals })]));
    } else if (after === 'win') {
      this.cameras.main.flash(330, 255, 255, 255);
      this.dialog(data.rivals[id].win, () => {
        if (!pendingRivals().length) this.time.delayedCall(300, () => this.finale());
      });
    } else if (after === 'lose') {
      this.dialog(M.lose);
    }
  }

  dialog(pages, onEnd, choices) {
    this.busy = true;
    this.stopAnims();
    openDialog(this, pages, (ci) => { this.busy = false; if (onEnd) onEnd(ci); }, choices);
  }

  finale() {
    const F = data.missions.main.finale;
    state.hour = F.time.hour;
    state.min = F.time.min;
    this.refreshHud();
    this.dialog(F.pages, (ci) => {
      state.end = ci;
      sfx.fanfare();
      this.scene.start('End');
    }, F.choices);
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
    return this.npcs.find((n) => n.x === x && n.y === y);
  }

  interact() {
    const [dx, dy] = DELTA[state.dir];
    const fx = state.x + dx, fy = state.y + dy;
    const npc = this.npcAt(fx, fy);
    if (npc) {
      if (!npc.sit) { npc.dir = OPPOSITE[state.dir]; npc.sprite.setFrame(standFrame(npc.dir)); }
      if (npc.kind === 'rival' && this.isActiveRival(npc.id)) {
        this.dialog(data.rivals[npc.id].intro, () => this.startBattle(npc.id));
      } else {
        this.dialog(npc.soon ? [...npc.lines, data.npcs.soonLine] : npc.lines);
      }
      return;
    }
    const sign = this.world.signs.find((s) => fx >= s.x0 && fx <= s.x1 && fy >= s.y0 && fy <= s.y1);
    if (sign && data.npcs.signs[sign.id]) this.dialog(data.npcs.signs[sign.id]);
  }

  startBattle(id) {
    this.busy = true;
    this.cameras.main.fadeOut(250, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Battle', { rivalId: id }));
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

  update(time, delta) {
    this.npcs.forEach((n) => n.mark && n.mark.setVisible(blink(time, 1000, 660)));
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
      // si sigues con la dirección pulsada, encadena el paso sin pararte
      const dir = input.heldDir();
      if (dir) { this.tryStep(dir); if (this.walk) return; }
      this.stopAnims();
      return;
    }

    if (input.a) { this.interact(); return; }
    const dir = input.heldDir() || input.dir; // input.dir: por si la pulsación dura menos de un fotograma
    if (dir) this.tryStep(dir);
  }
}
