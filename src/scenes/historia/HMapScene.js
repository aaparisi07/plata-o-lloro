import Phaser from 'phaser';
import { data, charName } from '../../data/index.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { fmt } from '../../systems/battle.js';
import { W, H, addText, addBox, COLORS, blink } from '../../systems/dialog.js';
import { openDialog } from '../DialogScene.js';
import { standFrame } from '../BootScene.js';

// Mapas de los capítulos del modo HISTORIA (docs/historia.md, sección 4.5: tiles provisionales).
// El mapa es un dibujo ASCII del JSON del capítulo y los "spots" del paso dicen qué hay en cada sitio:
//   npc (con lines, y join / leave / tarea), item (se coge), foto (escondida), mini (lanza un minijuego),
//   fin (se habla con él para acabar), meta (se pisa para acabar), label (cartel) y necesita/falta.
// El paso puede llevar reloj ({desde, hasta, segPorMin} o {segundos}), rivales (carrera) y "solos"
// (el grupo no te sigue: se va uniendo). init({ cfg, mapDef, run, dia, chapter, onEnd }) → onEnd({ ok, ... })

const T = 16;
const STEP_MS = 93;
// leyenda: color, ¿se pisa?
const TILES = {
  '#': [0x4a3c58, false], H: [0x8a7a6a, false], R: [0x7a3b2a, false], '.': [0xb9a98f, true], '=': [0x3a3a46, true], '-': [0x3a3a46, true],
  G: [0x4f8a3a, true], T: [0x4f8a3a, false], '~': [0x2a6fb0, false], s: [0xe8d29a, true], w: [0xa8784a, true], k: [0x6a6a72, false],
  m: [0x8a5a2a, false], p: [0x2f7a3a, false], q: [0x2a4fa8, false], f: [0x2f8a3a, false], S: [0xc8b48a, false], F: [0xdfe8ee, false],
  c: [0x6a6a72, false], b: [0x7a5a3a, false], A: [0xc8b090, false], K: [0xd9643a, false], E: [0x6b5a3a, false], D: [0x4a2a1a, true],
  O: [0x3a3a44, false], M: [0xc0c8d0, false], B: [0x8a6a3a, true], x: [0x6a6a72, false],
};
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const clock = (s) => { const [h, m] = s.split(':').map(Number); return (h < 12 && h > 2 ? h : h < 3 ? h + 24 : h) * 60 + m; };
const hhmm = (m) => { m = Math.floor(m); const h = Math.floor(m / 60) % 24; return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export default class HMapScene extends Phaser.Scene {
  constructor() { super('HMap'); }

  init({ cfg, mapDef, run, dia, chapter, onEnd }) {
    Object.assign(this, { cfg, mapDef, run, dia, chapter, onEnd });
    this.rows = mapDef.rows;
    this.cols = this.rows[0].length;
    this.ended = false;
    this.busy = false;
    this.done = new Set(); // tareas hechas en este mapa
  }

  create() {
    const cfg = this.cfg, run = this.run;
    const mw = this.cols * T, mh = this.rows.length * T;
    this.drawTiles();
    // cámara: si el mapa es más pequeño que la pantalla, centrado
    const ox = Math.min(0, (mw - W) / 2), oy = Math.min(0, (mh - (H - 22)) / 2) - 22;
    this.cameras.main.setBounds(ox, oy, Math.max(mw, W), Math.max(mh + 22, H));
    // spots
    this.spots = (cfg.spots || []).map((s) => ({ ...s, w: s.w || 1 }));
    this.npcs = [];
    this.spots.forEach((s) => {
      if (s.npc && s.npc === run.me) { s.gone = true; if (s.tarea) this.doTask(s.tarea, true); return; }
      if (s.npc) {
        s.sprite = this.add.sprite(s.x * T + T / 2, s.y * T + T - 2, `${s.npc}_mapa`, standFrame(s.dir || 'down')).setOrigin(0.5, 1).setDepth(s.y * T);
        this.npcs.push(s);
      }
      if (s.label) s.labelText = addText(this, s.x * T + T / 2, s.y * T - 10, s.label, COLORS.acc).setOrigin(0.5, 0).setDepth(4000).setScale(0.75);
      if (s.item) s.marker = this.add.rectangle(s.x * T + T / 2, s.y * T + T / 2, 4, 4, 0xffcf3f).setDepth(3999);
      if (s.meta && !s.carrera) s.marker = this.add.rectangle(s.x * T + (s.w * T) / 2, s.y * T + T / 2, s.w * T - 4, T - 4).setStrokeStyle(1, 0xffcf3f).setDepth(1);
      if (s.carrera) s.marker = this.add.rectangle(s.x * T + T / 2, s.y * T + T / 2, T - 2, T - 2).setStrokeStyle(2, 0xffcf3f).setDepth(1);
    });
    // los del grupo que te siguen (los que no salen como NPC en este mapa)
    const asNpc = new Set(this.spots.filter((s) => s.npc).map((s) => s.npc));
    this.followIds = cfg.solos ? [] : [...run.team, ...run.acomp].filter((id) => id !== run.me && !asNpc.has(id));
    const [sx, sy, sd] = cfg.start;
    this.p = { x: sx, y: sy, dir: sd || 'down' };
    this.player = this.add.sprite(0, 0, `${run.me}_mapa`, standFrame(this.p.dir)).setOrigin(0.5, 1);
    this.trail = [];
    this.followers = [];
    this.followIds.forEach((id) => this.addFollower(id, sx, sy));
    this.place(this.player, sx, sy);
    this.cameras.main.startFollow(this.player, true, 0.2, 0.2);
    if (this.mapDef.noche) this.add.rectangle(0, 0, mw, mh, 0x0a1030, 0.42).setOrigin(0).setDepth(4500);
    // rivales de la carrera
    this.rivals = (cfg.rivales || []).map((r) => {
      const [x, y] = r.path[0];
      const sp = this.add.sprite(x * T + T / 2, y * T + T - 2, `${r.sprite}_mapa`, standFrame('left')).setOrigin(0.5, 1);
      const pack = [1, 2].map((k) => this.add.sprite(sp.x + k * 10, sp.y, `${r.sprite}_mapa`, standFrame('left')).setOrigin(0.5, 1).setTint(0xb0b0c0));
      return { ...r, sp, pack, seg: 0, fx: x, fy: y };
    });
    // HUD
    const hud = this.add.graphics().setScrollFactor(0).setDepth(5000);
    hud.fillStyle(0x14101e, 0.85).fillRect(0, 0, W, 22);
    this.hudName = addText(this, 4, 2, this.cfg.nombre || this.mapDef.nombre, COLORS.acc).setScrollFactor(0).setDepth(5001);
    this.hudClock = addText(this, W - 4, 2, '', COLORS.ink).setOrigin(1, 0).setScrollFactor(0).setDepth(5001);
    this.hudPlan = addText(this, 4, 12, '', COLORS.soft).setScrollFactor(0).setDepth(5001);
    this.toastText = addText(this, W / 2, 26, '', COLORS.ink).setOrigin(0.5, 0).setScrollFactor(0).setDepth(5002);
    this.toastBg = this.add.graphics().setScrollFactor(0).setDepth(5001.5);
    addText(this, W - 4, H - 11, data.historia.ui.mapa.ayuda, COLORS.soft).setOrigin(1, 0).setScrollFactor(0).setDepth(5001);
    this.t = 0;
    this.walk = null;
    this.refreshPlan();
  }

  drawTiles() {
    const g = this.add.graphics().setDepth(-10);
    this.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const [col] = TILES[ch] || TILES['.'];
      const px = x * T, py = y * T;
      g.fillStyle(col).fillRect(px, py, T, T);
      switch (ch) {
        case '#': g.fillStyle(0x6a5a7a).fillRect(px + 3, py + 4, 4, 5).fillRect(px + 9, py + 4, 4, 5); if (this.mapDef.noche && (x + y) % 3 === 0) g.fillStyle(0xf4d06a).fillRect(px + 3, py + 4, 4, 5); break;
        case 'H': g.fillStyle(0x7a6a5a).fillRect(px, py + 7, T, 1).fillRect(px + 7, py, 1, 7).fillRect(px + 3, py + 8, 1, 8); break;
        case '-': g.fillStyle(0xd8d2a8).fillRect(px + 2, py + 7, 12, 2); break;
        case '=': if ((x + y) % 7 === 0) g.fillStyle(0x34343f).fillRect(px + 4, py + 5, 2, 2); break;
        case 'G': if ((x * 3 + y * 5) % 4 === 0) g.fillStyle(0x5f9a4a).fillRect(px + 4, py + 6, 2, 3).fillRect(px + 10, py + 11, 2, 2); break;
        case 'T': g.fillStyle(0x5a3b22).fillRect(px + 6, py + 9, 4, 7); g.fillStyle(0x2f6b2c).fillCircle(px + 8, py + 7, 7); g.fillStyle(0x3f8a3a).fillCircle(px + 6, py + 5, 3); break;
        case '~': g.fillStyle(0x4a8fd0).fillRect(px + ((y * 5) % 8), py + 5, 6, 1).fillRect(px + ((y * 3 + 6) % 10), py + 11, 5, 1); break;
        case 's': if ((x + y * 2) % 3 === 0) g.fillStyle(0xd8c28a).fillRect(px + 5, py + 7, 2, 1); break;
        case 'w': g.fillStyle(0x98683a).fillRect(px, py + 5, T, 1).fillRect(px, py + 11, T, 1); break;
        case 'k': g.fillStyle(0x8a8a92).fillRect(px, py, T, 4); break;
        case 'm': g.fillStyle(0x6e4521).fillRect(px + 1, py + 13, 3, 3).fillRect(px + 12, py + 13, 3, 3); break;
        case 'p': g.fillStyle(0x6e4521).fillRect(px, py, T, 2).fillRect(px, py + 14, T, 2); g.fillStyle(0xf4f4f8).fillCircle(px + 8, py + 8, 1.5); break;
        case 'q': g.fillStyle(0xf4f4f8).fillRect(px + 7, py, 2, T); break;
        case 'f': g.fillStyle(0x6a6a72).fillRect(px, py + 5, T, 1).fillRect(px, py + 10, T, 1); break;
        case 'S': [0xd93b3b, 0x3d6fd6, 0xf4d03a, 0x5ad45a].forEach((c, i) => g.fillStyle(c).fillRect(px + 1 + i * 4, py + 3 + ((x + i) % 2) * 6, 3, 4)); break;
        case 'F': g.fillStyle(0xa8c8e8).fillRect(px + 1, py + 2, 14, 6); break;
        case 'c': g.fillStyle(0x2a2a2a).fillRect(px + 3, py + 3, 10, 4); break;
        case 'b': g.fillStyle(0x5a3b22).fillRect(px, py + 6, T, 4); break;
        case 'A': g.fillStyle(0xa89070).fillRect(px, py + 13, T, 3).fillRect(px + 7, py, 2, 13); break;
        case 'K': g.fillStyle(0xf4d03a).fillRect(px + 2, py + 3, 12, 3); break;
        case 'E': g.fillStyle(0xd8b46a).fillRect(px + 3, py + 4, 10, 4); break;
        case 'D': g.fillStyle(0x6e4521).fillRect(px + 2, py + 1, 12, 15); g.fillStyle(0xf4d03a).fillRect(px + 11, py + 8, 2, 2); break;
        case 'O': g.fillStyle(0xff7a1a).fillRect(px + 3, py + 4, 10, 3); g.fillStyle(0x8a8a92).fillRect(px + 2, py + 2, 12, 1); break;
        case 'M': g.fillStyle(0xa8b0b8).fillRect(px, py + 7, T, 2); break;
        case 'B': g.fillStyle(0x6e4e2a).fillRect(px, py + 4, T, 1).fillRect(px, py + 10, T, 1); break;
        case 'x': g.fillStyle(0x2a6fb0).fillRect(px, py, T, 3); g.fillStyle(0x8a8a92).fillCircle(px + 8, py + 9, 5); break;
        default:
      }
    }));
    (this.mapDef.labels || []).forEach(([x, y, txt]) => addText(this, x * T, y * T, txt, COLORS.ink).setOrigin(0.5, 0).setDepth(3).setShadow(1, 1, '#000', 0));
  }

  // ---------- grupo ----------

  addFollower(id, x, y) {
    const s = this.add.sprite(x * T + T / 2, y * T + T - 2, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
    this.followers.push({ id, s, x, y });
  }

  place(sprite, x, y) { sprite.setPosition(x * T + T / 2, y * T + T - 2).setDepth(y * T + 1); }

  walkable(x, y) {
    if (y < 0 || y >= this.rows.length || x < 0 || x >= this.cols) return false;
    const t = TILES[this.rows[y][x]];
    if (t && !t[1]) return false;
    if (this.npcs.some((n) => !n.gone && n.x === x && n.y === y)) return false;
    return true;
  }

  // ---------- planning y avisos ----------

  refreshPlan() {
    const U = data.historia.ui.movil;
    if (!this.hudPlan) return;
    const list = this.dia.planning;
    const hechas = this.run.hechas;
    const n = list.filter(([id]) => hechas[id]).length;
    const next = list.find(([id]) => !hechas[id]);
    let txt = `${n}/${list.length} ${next ? next[1] : '✓'}`;
    if (txt.length > 38) txt = `${txt.slice(0, 37)}…`;
    this.hudPlan.setText(txt);
    void U;
  }

  toast(text) {
    this.toastText.setText(text);
    const w = Math.min(W - 8, this.toastText.width + 10);
    this.toastBg.clear().fillStyle(0x14101e, 0.9).fillRect(W / 2 - w / 2, 23, w, 13);
    this.toastText.setAlpha(1); this.toastBg.setAlpha(1);
    this.tweens.killTweensOf([this.toastText, this.toastBg]);
    this.tweens.add({ targets: [this.toastText, this.toastBg], alpha: 0, delay: 1600, duration: 400 });
  }

  doTask(id, quiet) {
    if (!id || this.done.has(id)) return;
    this.done.add(id);
    this.run.hechas[id] = true;
    const item = this.dia.planning.find(([k]) => k === id);
    if (item && !quiet) { this.toast(fmt(data.historia.ui.mapa.tarea, { x: item[1] })); sfx.confirm(); }
    this.refreshPlan();
    // "todas": se acaba solo cuando están todas
    if (this.cfg.todas && this.cfg.todas.every((k) => this.done.has(k))) this.time.delayedCall(300, () => this.finish({ ok: true }));
  }

  missing(s) { return (s.necesita || []).filter((k) => !this.done.has(k) && !this.run.hechas[k]); }

  missingText(s) {
    const names = this.missing(s).map((k) => this.dia.planning.find(([id]) => id === k)?.[1] || this.cfg.tareas?.[k]
      || this.spots.find((x) => x.tarea === k)?.item || charName(k));
    return fmt(s.falta || data.historia.ui.mapa.faltan, { x: names.join(', ') });
  }

  say(pages, cb, choices) {
    if (!pages || !pages.length) { if (cb) cb(); return; } // sin texto: sigue directamente
    this.busy = true;
    openDialog(this, this.chapter.fill(pages), (ci) => { this.busy = false; input.consume(); if (cb) cb(ci); }, choices);
  }

  // ---------- acabar ----------

  finish(res) {
    if (this.ended) return;
    this.ended = true;
    const cb = this.onEnd;
    this.scene.stop();
    cb({ ...res, done: [...this.done] });
  }

  // ---------- interactuar ----------

  facing() { const [dx, dy] = DIRV[this.p.dir]; return [this.p.x + dx, this.p.y + dy]; }

  spotAt(x, y, pred = () => true) { return this.spots.find((s) => !s.gone && pred(s) && y === s.y && x >= s.x && x < s.x + s.w); }

  interact() {
    const [fx, fy] = this.facing();
    // lo que tienes delante, o lo que estás pisando (fotos y carteles de suelo)
    const s = this.spotAt(fx, fy, (q) => !q.meta) || this.spotAt(this.p.x, this.p.y, (q) => !q.meta && !q.npc);
    if (!s) return;
    const U = data.historia.ui.mapa;
    if (s.npc) {
      s.sprite.setFrame(standFrame({ up: 'down', down: 'up', left: 'right', right: 'left' }[this.p.dir]));
      this.say(s.lines || [], () => {
        if (s.tarea) this.doTask(s.tarea);
        if (s.join) { s.gone = true; s.sprite.destroy(); this.addFollower(s.npc, s.x, s.y); }
        if (s.leave) {
          s.gone = true;
          this.tweens.add({ targets: s.sprite, alpha: 0, y: s.sprite.y - 6, duration: 400, onComplete: () => s.sprite.destroy() });
        }
      });
      return;
    }
    if (s.foto && !s.mini) {
      s.gone = true;
      this.say(s.lines || [], () => { this.busy = true; this.chapter.foto(s.foto).then(() => { this.busy = false; input.consume(); }); });
      return;
    }
    if (s.item) {
      if (this.missing(s).length) { this.say([['', this.missingText(s)]]); return; }
      s.gone = true;
      s.marker?.destroy();
      sfx.confirm();
      this.toast(`¡${this.chapter.fill([['', s.item]])[0][1]}!`);
      this.doTask(s.tarea, true);
      this.refreshPlan();
      return;
    }
    if (this.missing(s).length) { sfx.bump(); this.say([['', this.missingText(s)]]); return; }
    if (s.mini) {
      const go = () => {
        if (s.una) s.done = true;
        this.busy = true;
        this.scene.pause();
        this.chapter.spotMini(s).then(() => {
          this.scene.resume();
          this.busy = false;
          input.consume();
          if (s.tarea) this.doTask(s.tarea);
          if (s.una) s.gone = true;
        });
      };
      if (s.lines) this.say(s.lines, go); else go();
      return;
    }
    if (s.fin) {
      if (s.pregunta) this.say([['', s.pregunta]], (ci) => { if (ci === 0) this.finish({ ok: true }); }, [U.si, U.no]);
      else this.say(s.lines || [], () => this.finish({ ok: true }));
      return;
    }
    // un cartel o algo con texto: si tiene tarea, se hace
    this.say(s.lines || [['', s.label || '']], () => { if (s.tarea) this.doTask(s.tarea); });
  }

  // al pisar
  stepOn() {
    const s = this.spotAt(this.p.x, this.p.y, (q) => q.meta);
    if (!s) { this.lastMeta = null; return; }
    if (this.lastMeta === s) return;
    this.lastMeta = s;
    if (this.missing(s).length) { sfx.bump(); this.say([['', this.missingText(s)]]); return; }
    if (s.tarea) this.doTask(s.tarea);
    this.finish({ ok: !this.timeout });
  }

  pause() {
    const U = data.historia.ui.mapa;
    this.say([['', U.pausa]], (ci) => {
      if (ci === 0) {
        this.busy = true;
        this.scene.pause();
        this.scene.launch('HPhone', { run: this.run, dia: this.dia, onEnd: () => { this.scene.resume(); this.busy = false; input.consume(); } });
        this.scene.bringToTop('HPhone');
      } else if (ci === 1) this.finish({ ok: false, salir: true });
    }, U.pausaOpc);
  }

  // ---------- bucle ----------

  update(time, delta) {
    if (this.ended) return;
    const cfg = this.cfg;
    // reloj
    if (cfg.reloj && !this.busy) {
      this.t += delta / 1000;
      const R = cfg.reloj;
      if (R.segundos) {
        const left = Math.max(0, R.segundos - this.t);
        this.hudClock.setText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`).setColor(left < 15 ? '#ff6b6b' : COLORS.ink);
        if (left <= 0) this.timeUp();
      } else {
        const now = clock(R.desde) + this.t / R.segPorMin;
        this.hudClock.setText(hhmm(now)).setColor(clock(R.hasta) - now < 8 ? '#ff6b6b' : COLORS.ink);
        if (now >= clock(R.hasta)) this.timeUp();
      }
    }
    if (this.ended) return;
    // rivales
    if (!this.busy) this.rivals.forEach((r) => this.moveRival(r, delta));
    if (this.ended) return;
    this.updateWalk(delta);
    if (this.busy || this.walk) return;
    if (input.b) { input.consume(); this.pause(); return; }
    if (input.a) { input.consume(); this.interact(); return; }
    const d = input.heldDir();
    if (d) this.tryStep(d);
  }

  timeUp() {
    if (this.timeout) return;
    this.timeout = true;
    const U = data.historia.ui.mapa;
    this.say([['', U.tarde]], () => this.finish({ ok: false, timeout: true }));
  }

  moveRival(r, delta) {
    if (r.seg >= r.path.length - 1) return;
    const [tx, ty] = r.path[r.seg + 1];
    const step = (r.vel * delta) / 1000;
    const dx = tx - r.fx, dy = ty - r.fy, dist = Math.hypot(dx, dy);
    if (dist <= step) { r.fx = tx; r.fy = ty; r.seg++; } else { r.fx += (dx / dist) * step; r.fy += (dy / dist) * step; }
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    const key = `${r.sprite}_andar_${dir}`;
    r.sp.setPosition(r.fx * T + T / 2, r.fy * T + T - 2).setDepth(r.fy * T);
    if (r.sp.anims.currentAnim?.key !== key) r.sp.play(key);
    r.pack.forEach((p, k) => { p.setPosition(r.sp.x - Math.sign(dx || 1) * (k + 1) * 9, r.sp.y).setDepth(r.sp.depth - 1); if (p.anims.currentAnim?.key !== key) p.play(key); });
    if (r.seg >= r.path.length - 1) {
      r.sp.stop(); r.pack.forEach((p) => p.stop());
      if (!this.ended && !this.busy) { this.busy = true; this.time.delayedCall(200, () => this.finish({ ok: false, lost: true })); }
    }
  }

  tryStep(d) {
    this.p.dir = d;
    const [dx, dy] = DIRV[d];
    const nx = this.p.x + dx, ny = this.p.y + dy;
    if (!this.walkable(nx, ny)) { this.player.setFrame(standFrame(d)); return; }
    this.trail.unshift({ x: this.p.x, y: this.p.y });
    this.trail.length = Math.min(this.trail.length, 20);
    this.walk = { fx: this.p.x, fy: this.p.y, tx: nx, ty: ny, t: 0, fol: this.followers.map((f, i) => ({ f, fx: f.x, fy: f.y, tx: this.trail[i]?.x ?? f.x, ty: this.trail[i]?.y ?? f.y })) };
    this.p.x = nx; this.p.y = ny;
    this.player.play(`${this.run.me}_andar_${d}`, true);
  }

  updateWalk(delta) {
    const w = this.walk;
    if (!w) return;
    w.t = Math.min(1, w.t + delta / STEP_MS);
    const lerp = (a, b) => a + (b - a) * w.t;
    this.player.setPosition(lerp(w.fx, w.tx) * T + T / 2, lerp(w.fy, w.ty) * T + T - 2).setDepth(this.player.y + 1);
    w.fol.forEach((o) => {
      const dir = o.tx > o.fx ? 'right' : o.tx < o.fx ? 'left' : o.ty < o.fy ? 'up' : 'down';
      o.f.s.setPosition(lerp(o.fx, o.tx) * T + T / 2, lerp(o.fy, o.ty) * T + T - 2).setDepth(o.f.s.y);
      if (o.tx !== o.fx || o.ty !== o.fy) o.f.s.play(`${o.f.id}_andar_${dir}`, true);
    });
    if (w.t >= 1) {
      w.fol.forEach((o) => { o.f.x = o.tx; o.f.y = o.ty; });
      this.walk = null;
      const d = input.heldDir();
      if (!d) { this.player.stop(); this.player.setFrame(standFrame(this.p.dir)); this.followers.forEach((f) => { f.s.stop(); }); }
      this.stepOn();
    }
  }
}
