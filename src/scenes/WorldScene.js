import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { emit } from '../systems/events.js';
import { state, clock, pendingMissions, missionList, parseClock, addMinutes, addPlata } from '../systems/state.js';
import { fmt, rivalDef } from '../systems/battle.js';
import { W, H, addBox, addText, COLORS, blink, drawCoin, pagesOf, fitText } from '../systems/dialog.js';
import { save } from '../systems/save.js';
import { guardarNoche, borrarNoche } from '../systems/noche.js';
import { guardaMapa, olvidaCurso } from '../systems/encurso.js';
import { tinyText } from '../systems/tinyfont.js';
import { createZone, walkableIn, zoneWidth, frameZone, streetRow, TILE } from '../systems/map.js';
import { ponSenales } from '../systems/senales.js';
import { nuevoRajarse, nuevoTramo, pasoRajarse } from '../systems/rajarse.js';
import { standFrame, cartFrame, cartInSheet } from './BootScene.js';
import { worldMusic } from '../systems/audio.js';
import { openDialog } from './DialogScene.js';
import { toasts, clearToasts, notify } from '../systems/chat.js';
import { VidaWorld } from './vidaWorld.js';
import { conVida, frase, paginas, pasa, chat, caben, unaDe, nombre } from '../systems/vida.js';
import { Bubbles } from '../systems/bubbles.js';
import { FallaWorld } from './fallaWorld.js';
import { ShopWorld } from './shopWorld.js';
import { LoboWorld } from './loboWorld.js';

const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const CERCA = [];
for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x || y) CERCA.push([x, y]);
CERCA.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || Math.abs(a[1]) - Math.abs(b[1]));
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
    this.pointer = null; this.propTag = null; this.tagA = null; this.objetivoA = null; this.border = null; this.borderT = null; this.dots = null; this.silueta = null; this.soyYo = null; this.metaG = null; this.siluetaEn = null; this.tapado = false; this.avisoAbajo = null; this.turning = null; this.idleAt = 0;
    this.busAntes = 0;
    this.sitio = null; this.grito = null; // el césped de Juan
    this.myCart = null; // carritos de Joseja (la escena se reutiliza: se crean de nuevo en create)
    this.groupCart = null;
  }

  create() {
    this.cameras.main.fadeIn(200, 0, 0, 0);
    // sin casilla (al empezar o al volver a casa) se sale del punto de inicio, en la zona de bares
    if (state.x === null) state.zone = data.npcs.zones.start;
    const world = createZone(this, state.zone);
    this.world = world;

    if (state.x === null) { state.x = world.spawn.x; state.y = world.spawn.y; state.trail = []; }

    this.senales = ponSenales(this, state.zone, world);
    this.npcs = [];
    this.creaLobo();
    this.buildNpcs();
    this.buildProps();
    this.creaVida(this.params.after === 'zone');

    // una sombra a los pies de cada uno, para que se despeguen del suelo
    this.shadows = this.add.graphics().setDepth(-2.5);
    this.savedAt = 0;

    // jugador y grupo
    this.player = this.add.sprite(footX(state.x), footY(state.y), `${state.me}_mapa`, standFrame(state.dir)).setOrigin(0.5, 1);
    this.followers = [];
    // conversaciones al andar (docs/fase4.md, sección 6): globo sobre la cabeza, sin parar el juego
    this.talk = new Bubbles(this, { depth: 9500, scroll: true, place: (it, w, h) => this.placeTalk(it, w, h) });
    this.buildFollowers();
    if (!world.esCesped(state.x, state.y)) this.apuntaSitio();

    const cam = this.cameras.main;
    frameZone(this, world.map, W, H);
    cam.startFollow(this.player, true);
    cam.setFollowOffset(0, 8);

    // noche
    this.add.rectangle(0, 0, W, H, 0x1e1450, 0.18).setOrigin(0).setScrollFactor(0).setDepth(9000);

    // HUD
    this.hudText = data.texts.hud;
    const extra = state.mode === 'paella' ? 11 : 0; // en las paellas, una línea más: quién tiene lo que falta
    this.hudBox = addBox(this, 4, 4, this.hudWidth(), 52 + extra).setScrollFactor(0).setDepth(9001);
    // la zona en la que estás
    this.hudZona = addText(this, 10, 43 + extra, data.npcs.zones.senales[state.zone].replace('\n', ' '), '#8fd0ff').setScrollFactor(0).setDepth(9002);
    this.hudClock = addText(this, 10, 10, '', COLORS.acc).setScrollFactor(0).setDepth(9002);
    // la plata, junto a la hora (docs/fase5.md, sección 3)
    this.hudCoin = this.add.graphics().setScrollFactor(0).setDepth(9002);
    this.hudPlata = addText(this, 0, 0, '', COLORS.ink).setScrollFactor(0).setDepth(9002);
    this.hudGroup = addText(this, 10, 21, '').setLineSpacing(3).setScrollFactor(0).setDepth(9002);
    this.hudPhone = addText(this, 10, 32 + extra, '').setScrollFactor(0).setDepth(9002);
    this.hudMail = this.add.graphics().setScrollFactor(0).setDepth(9003);
    this.refreshHud();
    this.foam = null;
    if (this.carrying()) this.foamHud(true);

    // notificación de WhatsApp arriba a la derecha
    this.toast = null;

    this.doorMark = null;
    this.doorMat = null;
    this.markDoor();

    if (this.params.after === 'zone') this.zoneBanner();
    this.nuevoTramo();
    // los rótulos del suelo (el parque, la falla) salen un momento al entrar y se quitan, para no tapar a nadie
    if (world.labels.length) this.tweens.add({ targets: world.labels, alpha: 0, delay: 2600, duration: 500, onComplete: () => world.labels.forEach((l) => l.setVisible(false)) });
    this.handleArrival();
  }

  // ---------- gente en el mapa ----------

  isActiveRival(id) {
    return missionList().includes(id) && !state.done[id];
  }

  // la zona donde está ahora alguien (Joseja cambia de zona al esconderse)
  npcZone(n) {
    return n.spots ? n.spots[state.joseja.spot].zone : n.zone;
  }

  npcVisible(n) {
    if (this.npcZone(n) !== state.zone) return false;
    if (isPlayable(n.id) && (n.id === state.me || state.rec.includes(n.id))) return false;
    if (n.onlyFor && n.onlyFor !== state.me) return false;
    if (n.requires && !state.done[n.requires]) return false;
    if (n.kind === 'rival' && !this.isActiveRival(n.id)) return false;
    if (n.from && state.time < parseClock(n.from)) return false;
    if (n.until && state.time >= parseClock(n.until)) return false;
    if (n.modes && !n.modes.includes(state.mode)) return false; // sara_bus solo en el bus fallero
    // en los minijuegos del mapa (paella y bus) no hay rivales ni combates
    if (state.mode !== 'noche' && n.kind === 'rival') return false;
    return true;
  }

  npcList() {
    const list = data.npcs.npcs.filter((n) => this.npcVisible(n)).map((n) => {
      if (n.spots) { const { x, y, dir } = n.spots[state.joseja.spot]; return { ...n, x, y, dir: dir || n.dir }; }
      return { ...n };
    });
    list.push(...this.strandedNpcs()); // los que se quedaron en tierra en la ruta del bus
    if (state.mode === 'noche' && state.javi.appeared && state.javi.zone === state.zone && this.isActiveRival('javi')) {
      list.push({ id: 'javi', sprite: 'javi', x: state.javi.x, y: state.javi.y, dir: 'down', kind: 'rival' });
    }
    const lobo = this.loboNpc();
    if (lobo) list.push(lobo);
    return list;
  }

  // los que aún no han llegado (Cis, Gregor, Félix antes de las 22:00): en su sitio hay un cartel de "vuelvo a las 22:00"
  absentList() {
    if (state.mode !== 'noche') return [];
    return data.npcs.npcs.filter((n) => n.zone === state.zone && n.from && state.time < parseClock(n.from) && this.isActiveRival(n.id));
  }

  buildNpcs() {
    this.npcs.forEach((n) => { n.sprite.destroy(); n.chair?.destroy(); n.mark?.destroy(); n.cart?.destroy(); n.tag?.destroy(); });
    (this.absentMarks || []).forEach((m) => m.destroy());
    this.absentMarks = this.absentList().map((n) => this.standSign(n));
    this.visibleKey = this.npcList().map((n) => n.id).join();
    this.npcs = this.npcList().map((n) => {
      const npc = { ...n };
      if (n.sit) npc.chair = this.add.rectangle(footX(n.x), n.y * TILE + 12, 10, 4, 0x6e4521).setDepth(n.y * TILE);
      npc.sprite = this.add.sprite(footX(n.x), footY(n.y) + (n.sit ? 1 : 0), `${n.sprite}_mapa`, standFrame(n.dir))
        .setOrigin(0.5, 1).setDepth(footY(n.y)); // Borja tiene su hoja más grande; todos apoyan los pies
      if (n.id === 'joseja') npc.cart = this.makeCart();
      npc.nombre = (n.tagName || charName(n.sprite || n.id)).toUpperCase();
      npc.tag = this.makeTag(n);
      if (n.kind === 'rival') {
        npc.mark = addText(this, footX(n.x), n.y * TILE - 22, '!', COLORS.acc).setOrigin(0.5, 0).setDepth(5001);
      }
      return npc;
    });
    this.hazSitio();
  }

  // si alguien vuelve justo a la casilla donde estás, te apartas a la de al lado (nadie encima de nadie)
  hazSitio() {
    if (!this.player || this.walk || !this.npcAt(state.x, state.y)) return;
    const l = Object.values(DELTA).map(([dx, dy]) => [state.x + dx, state.y + dy]).find(([x, y]) => !this.world.solidAt(x, y) && !this.npcAt(x, y) && !this.propAt(x, y));
    if (!l) return;
    [state.x, state.y] = l;
    this.player.setPosition(footX(state.x), footY(state.y));
  }

  // cartelito de pie con el nombre y "vuelvo a las 22:00"
  standSign(n) {
    const lines = [charName(n.id), ...fmt(data.npcs.cartel, { h: n.from }).split(/ (?=\d)/)];
    const keys = lines.map((l, i) => tinyText(this, l, i ? 0x4a2f16 : 0xffffff, i ? 0xf0d9a8 : 0x4a2f16));
    const w = Math.max(...keys.map((k) => this.textures.get(k).getSourceImage().width)) + 6, h = 27;
    const x = Math.round(-w / 2), top = -h - 6;
    const g = this.add.graphics();
    g.fillStyle(0x2a1a0c).fillRect(-6, -8, 3, 9).fillRect(3, -8, 3, 9);
    g.fillStyle(0x2a1a0c).fillRect(x, top, w, h);
    g.fillStyle(0xf0d9a8).fillRect(x + 1, top + 1, w - 2, h - 2);
    g.fillStyle(0x8a5a2c).fillRect(x + 1, top + 1, w - 2, 9);
    const c = this.add.container(footX(n.x), footY(n.y), [g]);
    keys.forEach((k, i) => c.add(this.add.image(0, top + 2 + i * 8, k).setOrigin(0.5, 0)));
    return c.setDepth(footY(n.y));
  }

  // ---------- nombres encima de la cabeza ----------

  // A 3 casillas o menos sale el nombre; nunca sobre ti ni sobre los del grupo (no están en this.npcs).
  makeTag(n) {
    const name = n.tagName || charName(n.sprite || n.id);
    return this.add.image(0, 0, tinyText(this, name)).setOrigin(0.5, 1).setDepth(8500).setAlpha(0);
  }

  // «A: ERIKA» encima de quien (o de lo que) va a responder a la A
  updateTagA() {
    const o = this.busy || this.walk || this.talk.busy || this.enFelpudo() ? null : this.objetivo();
    this.tagA ||= addText(this, 0, 0, '', COLORS.acc).setOrigin(0.5, 1).setDepth(8600).setBackgroundColor(COLORS.dark).setPadding(3, 2, 2, 1);
    this.tagA.setVisible(!!o);
    this.objetivoA = o;
    if (!o) return;
    this.tagA.setText(`A: ${o.nombre}`);
    const s = o.npc?.sprite, v = this.cameras.main.worldView, w = this.tagA.width / 2 + 2;
    const x = s ? s.x : footX(o.x), y = s ? s.y - s.displayHeight + 5 : o.y * TILE + (o.y < state.y ? 0 : -14);
    this.tagA.setPosition(Math.round(Phaser.Math.Clamp(x, v.x + w, v.right - w)), Math.round(Math.max(y, v.y + 71)));
  }

  updateTags() {
    this.updateTagA();
    // con un diálogo o una conversación en marcha se ocultan, para no tapar los bocadillos
    const hide = this.busy || this.talk.busy;
    const A = this.objetivoA;
    const placed = A ? [{ x: this.tagA.x, y: this.tagA.y, w: this.tagA.width }] : [];
    // primero el más cercano: si el nombre de otro no cabe sin pisarlo, no sale hasta que te acerques a él
    const dist = (n) => Math.max(Math.abs(n.x - state.x), Math.abs(n.y - state.y));
    const near2 = (n) => dist(n) * 100 + Math.hypot(n.x - state.x - DELTA[state.dir][0], n.y - state.y - DELTA[state.dir][1]);
    [...this.npcs].sort((a, b) => near2(a) - near2(b)).forEach((n) => {
      const t = n.tag;
      if (!t) return;
      const s = n.sprite;
      const y = Math.round(s.y - s.displayHeight + 5), x = Math.round(s.x);
      t.setPosition(x, y);
      const free = !placed.some((p) => Math.abs(p.x - x) * 2 < p.w + t.width + 4 && Math.abs(p.y - y) < 9);
      const conA = A?.npc === n; // ese ya lleva la etiqueta de la A
      const want = !hide && !conA && s.visible && free && dist(n) <= 3 ? 1 : 0;
      if (want) placed.push({ x, y, w: t.width });
      if (n.mark) n.mark.y = conA ? y - 21 : want ? y - 16 : n.y * TILE - 22; // el "!" va encima del nombre, no debajo
      if (t.want === want) return;
      t.want = want;
      this.tweens.killTweensOf(t);
      // al ocultarse por un diálogo, de golpe; al alejarte, se desvanece
      if (!want && (hide || conA)) t.setAlpha(0);
      else this.tweens.add({ targets: t, alpha: want, duration: 150 });
    });
  }

  // ---------- el carrito de Joseja: siempre una casilla por delante, hacia donde mira ----------

  makeCart() { return this.add.sprite(0, 0, 'carrito', 0).setOrigin(0.5, 1); }

  // dónde va el carrito de cada Joseja que se ve: el del escondite, el del grupo o tú si eres Joseja
  updateCarts() {
    const put = (cart, spr, dir) => {
      const [dx, dy] = DELTA[dir] || DELTA.down;
      cart.setPosition(spr.x + dx * TILE, spr.y + dy * TILE).setFrame(cartFrame(dir)).setVisible(spr.visible && !cartInSheet());
      cart.setDepth(cart.y + (dy < 0 ? -0.2 : 0.2));
    };
    this.npcs.forEach((n) => n.cart && put(n.cart, n.sprite, n.dir));
    if (this.myCart) put(this.myCart, this.player, state.dir);
    if (this.groupCart) {
      const i = state.rec.indexOf('joseja');
      if (i >= 0 && this.followers[i]) put(this.groupCart, this.followers[i], state.trail[i].dir);
    }
  }

  buildFollowers() {
    this.followers.forEach((f) => f.destroy());
    this.groupCart?.destroy();
    this.groupCart = state.rec.includes('joseja') ? this.makeCart() : null;
    if (!this.myCart && state.me === 'joseja') this.myCart = this.makeCart();
    while (state.trail.length < state.rec.length) state.trail.push({ x: state.x, y: state.y, dir: state.dir });
    this.followers = state.rec.map((id, i) => {
      const t = state.trail[i];
      return this.add.sprite(footX(t.x), footY(t.y), `${id}_mapa`, standFrame(t.dir)).setOrigin(0.5, 1);
    });
    this.sortDepths();
  }

  hudWidth() { return state.final ? 152 : state.mode === 'noche' || state.mode === 'paella' ? 140 : 124; }

  refreshHud() {
    const noche = state.mode === 'noche';
    if (!noche) { this.miniHud(); return; }
    this.hudCoin.clear();
    // debajo de la hora, al lado del grupo (con la votación hecha, al lado del móvil)
    const py = state.final ? 32 : 21, px = state.final ? 112 : 102;
    if (noche) drawCoin(this.hudCoin, px, py);
    this.hudPlata.setText(noche ? String(state.plata) : '').setPosition(px + 10, py);
    this.hudClock.setText(`${state.time >= 24 * 60 ? this.hudText.day2 : this.hudText.day} ${clock()}`)
      .setColor(state.time >= parseClock(data.missions.main.lateFrom) ? '#ff5a5a' : COLORS.acc);
    this.hudGroup.setText(`${this.hudText.group} ${state.rec.length}/${missionList().length}`);
    if (state.final) {
      // camino del bar elegido: con flecha si está en otra zona
      const Z = data.npcs.zones.order;
      const d = Z.indexOf(state.final.zone) - Z.indexOf(state.zone);
      this.hudGroup.setText(`${fmt(data.missions.main.final.hint, { bar: state.final.name.toUpperCase() })}${d > 0 ? ' >' : d < 0 ? ' <' : ''}`)
        .setColor(COLORS.acc);
    }
    this.phoneHud();
  }

  // el móvil: con mensajes sin leer, un sobre y cuántos hay
  phoneHud() {
    const n = state.unread, g = this.hudMail.clear();
    if (!n) { this.hudPhone.setText(this.hudText.phone).setColor(COLORS.soft); return; }
    const [b, ...rest] = fmt(n === 1 ? this.hudText.unread1 : this.hudText.unread, { n }).split(' ');
    this.hudPhone.setText(`${b}   ${rest.join(' ')}`).setColor('#25d366');
    const x = this.hudPhone.x + 12, y = this.hudPhone.y;
    g.fillStyle(0x14101e).fillRect(x - 1, y - 1, 15, 10);
    g.fillStyle(0xe9edef).fillRect(x, y, 13, 8);
    g.fillStyle(0x00a884);
    [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 5], [7, 5], [8, 4], [9, 3], [10, 2], [11, 1], [12, 0]].forEach(([dx, dy]) => g.fillRect(x + dx, y + dy, 1, 1));
  }

  // HUD de los minijuegos del mapa: el nombre y lo que llevas (paella) o la cuenta atrás (bus)
  miniHud() {
    const T = data.modos.minis;
    this.hudCoin.clear();
    this.hudPlata.setText('');
    if (state.mode === 'paella') {
      const got = Object.values(state.falla.paella.got).filter(Boolean).length;
      // lo que falta y quién lo tiene (y la flecha lleva solo a ese)
      const t = this.paellaMeta();
      this.hudClock.setText(fmt(T.paellaHud, { n: got })).setColor(COLORS.acc);
      this.hudGroup.setText(t ? `${t.falta}\n${t.quien}` : '').setColor(COLORS.ink);
    } else {
      const left = state.busEndsAt ? Math.max(0, Math.ceil((state.busEndsAt - Date.now()) / 1000)) : 180;
      const t = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      this.hudClock.setText(fmt(T.busHud, { t })).setColor(left <= 30 ? '#ff5a5a' : COLORS.acc);
      this.hudGroup.setText(fmt(T.busGrupo, { n: state.falla.bus.vasos || 0 })).setColor(COLORS.ink);
    }
    this.phoneHud();
  }

  // B en los minijuegos del mapa: móvil, salir al menú o seguir
  miniPause() {
    const T = data.modos.minis;
    this.dialog([['', T.pausa]], (ci) => {
      if (ci === 0) this.openPhone();
      if (ci === 1) { olvidaCurso(); this.scene.start('Minis'); }
    }, [T.movil, T.salir, T.seguir], { cancelar: 2 });
  }

  // final de los minijuegos del mapa: al resultado del MiniHost
  miniEnd(result) {
    this.busy = true;
    olvidaCurso();
    this.scene.stop('Dialog');
    this.scene.start('MiniHost', { game: state.mode, result });
  }

  // ---------- móvil ----------

  openPhone(tab) {
    this.busy = true;
    this.stopAnims();
    this.dropToast();
    clearToasts();
    this.scene.launch('Phone', {
      tab,
      onClose: () => { this.busy = false; guardarNoche(); this.refreshHud(); if (state.mode === 'noche') this.timePassed(); },
      // MOCHILA: los objetos de mapa se usan desde el móvil
      onUse: (id) => { this.busy = false; this.refreshHud(); this.useBagItem(id); },
    });
    this.scene.bringToTop('Phone');
  }

  dropToast() {
    if (!this.toast) return;
    this.toast.timer?.remove();
    this.toast.items.forEach((o) => o.destroy());
    this.toast = null;
  }

  // Saca la siguiente notificación de la cola: nombre en verde y el mensaje entero (si es muy largo, en dos veces).
  nextToast() {
    if (this.toast || !toasts.length || this.scene.isActive('Phone')) return;
    const m = toasts.shift();
    const w = W - 8 - this.hudWidth(), x = W - w - 4, y = 4;
    const body = addText(this, x + 8, y + 15, '', '#e9edef').setScrollFactor(0).setDepth(9501).setWordWrapWidth(w - 14, true).setLineSpacing(2);
    const partes = pagesOf(body, m.text, data.texts.mapa.avisoFilas);
    const pon = (k) => body.setText(partes[k] + (k < partes.length - 1 ? ' ▼' : ''));
    const filas = Math.max(...partes.map((_, k) => pon(k).height));
    pon(0);
    const h = filas + 19, off = h + 8;
    const g = this.add.graphics().setScrollFactor(0).setDepth(9500);
    g.fillStyle(0x14101e).fillRoundedRect(x, y, w, h, 4);
    g.fillStyle(0x202c33).fillRoundedRect(x + 1, y + 1, w - 2, h - 2, 4);
    g.fillStyle(0x00a884).fillRect(x + 1, y + 4, 3, h - 8);
    const name = addText(this, x + 8, y + 4, charName(m.from), '#25d366').setScrollFactor(0).setDepth(9501);
    const items = [g, name, body];
    items.forEach((o) => { o.y -= off; });
    this.tweens.add({ targets: items, y: `+=${off}`, duration: 180, ease: 'Quad.out' });
    sfx.notif();
    this.refreshHud();
    this.toast = { items, partes };
    // cada parte se queda lo que se tarda en leerla
    const dura = (k) => Math.max(2300, 900 + partes[k].length * 45);
    const sigue = (k) => {
      if (k < partes.length) { pon(k); this.toast.timer = this.time.delayedCall(dura(k), () => sigue(k + 1)); return; }
      this.tweens.add({
        targets: items, y: `-=${off}`, duration: 160, ease: 'Quad.in',
        onComplete: () => { items.forEach((o) => o.destroy()); this.toast = null; },
      });
    };
    sigue(0);
  }

  // ha pasado un rato (esperando en el móvil): la gente que llega o se va, y lo que toque a esa hora
  timePassed() {
    if (this.npcList().map((n) => n.id).join() !== this.visibleKey) this.buildNpcs();
    this.buildProps();
    this.checkEvents();
  }

  drawShadows() {
    const g = this.shadows.clear().fillStyle(0x0c0818, 0.38);
    const at = (s) => s.visible && g.fillEllipse(s.x, s.y - 1, 17, 6);
    [this.player, ...this.followers].forEach(at);
    this.npcs.forEach((n) => !n.sit && at(n.sprite));
  }

  // ---------- llegada al mapa ----------

  // Qué pasa al entrar en el mapa: intro, vuelta de un combate ganado o perdido.
  handleArrival() {
    const { after, id } = this.params;
    const M = data.missions.main;
    if (after === 'intro') {
      clearToasts();
      emit('start');
      // la primera vez, entera; en las siguientes noches, solo las dos últimas líneas
      const intro = save.prefs.introVista ? M.introCorta : M.intro;
      save.pref('introVista', true);
      this.dialog(intro.map(([n, t]) => [n, fmt(t, { me: charName(state.me) })]), () => this.checkEvents());
    } else if (after === 'win') {
      this.cameras.main.flash(330, 255, 255, 255);
      const pages = [...data.rivals[id].win];
      if (state.mode === 'noche') pages.push(['', fmt(data.modos.plata.gana, { n: data.modos.plata.combate })]);
      this.dialog(pages, () => { worldMusic(state); this.time.delayedCall(200, () => this.checkEvents()); });
    } else if (after === 'bus') {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      const pages = this.params.pages || [];
      if (pages.length) this.dialog(pages, () => this.checkEvents()); else this.checkEvents();
    } else if (after === 'mini') {
      clearToasts();
      const T = data.modos.minis;
      // la explicación, solo la primera vez que juegas a cada uno
      const vista = save.prefs[`${state.mode}Vista`];
      save.pref(`${state.mode}Vista`, true);
      if (state.mode === 'paella') {
        // se empieza ya con la lista y con la paella de Juan: hablar con cualquiera lanza su reto desde el principio
        const p = state.falla.paella;
        if (p.stage === 'none') { p.stage = 'listed'; p.got.paella = true; }
        this.refreshHud();
        if (!vista) this.dialog(T.paellaIntro);
      } else {
        // Gregor solo da la orden de las garrafas y empieza la cuenta atrás de 3 minutos
        const bu = state.falla.bus;
        bu.stage = 'mezcla';
        this.buildProps();
        const sale = () => { state.busEndsAt = Date.now() + data.balance.falla.busMinijuegoSegundos * 1000; };
        if (vista) sale();
        else this.dialog(T.busIntro.map(([n, t]) => [state.me === 'gregor' ? charName(state.me).toUpperCase() : n, t]), sale);
      }
    } else if (this.params.perdida) { // se ha recargado a mitad de un minijuego
      this.dialog([['', fmt(data.texts.perdida, { x: this.params.perdida })]], () => this.checkEvents());
    } else if (state.final && state.mode === 'noche') { // en la puerta (o de camino, si se ha recargado): para dentro
      if (after === 'bar') { this.cameras.main.fadeIn(500, 0, 0, 0); this.busy = true; this.makeWay(); this.time.delayedCall(900, () => this.enterBar()); } else this.alBar();
    } else if (after === 'lose') {
      this.dialog(M.lose, () => this.checkEvents());
    } else {
      this.checkEvents();
    }
  }

  // Lo que puede saltar solo: la votación del final o la aparición de Javi.
  checkEvents() {
    if (this.busy || state.final) return;
    if (state.mode !== 'noche') { if (state.mode === 'bus') this.checkBus(); return; }
    const over = this.nightOver();
    if (over || !pendingMissions().length) { this.startFinal(over); return; }
    this.checkJavi();
  }

  dialog(pages, onEnd, choices, opciones) {
    this.busy = true;
    if (!opciones?.tramo) this.nuevoTramo();
    this.stopAnims();
    openDialog(this, pages, (ci) => { this.busy = false; if (onEnd) onEnd(ci); }, choices, opciones);
  }

  nightOver() {
    if (state.time < parseClock(data.missions.main.end)) return false;
    if (!state.fired.night_over) emit('night_over');
    return true;
  }

  // ---------- el final (docs/fase3.md, sección 3) ----------

  // ya no queda nadie o son las 02:00: votación en el móvil (o a casa solo si no has bajado a nadie)
  startFinal(over) {
    const M = data.missions.main, F = M.final;
    const pages = over ? M.nightOver : F.ready;
    if (!state.rec.length) { this.dialog([...pages, ...F.solo, ...paginas(frase('final:solo')), ...this.quinielaPages()], () => this.endNight('solo')); return; }
    this.dialog(pages, () => {
      this.busy = true;
      this.stopAnims();
      this.dropToast();
      clearToasts();
      this.scene.launch('Phone', {
        vote: {
          onPick: (bar) => {
            state.final = { bar: bar.id, name: bar.name, zone: bar.zone };
            guardarNoche();
            this.busy = false;
            this.hudBox.destroy();
            this.hudBox = addBox(this, 4, 4, this.hudWidth(), 52).setScrollFactor(0).setDepth(9001);
            this.refreshHud();
            this.markDoor();
            worldMusic(state);
            this.dialog(F.go.map(([n, t]) => [n, fmt(t, { bar: bar.name })]), () => this.alBar());
          },
        },
      });
      this.scene.bringToTop('Phone');
    });
  }

  // ---------- flecha hacia el amigo más cercano que falta por bajar (se quita en SONIDO/ajustes del móvil) ----------

  // todos los que ya se pueden ir a buscar, estén en la zona que estén: { id, zone, x, y }
  wanted() {
    return data.npcs.npcs.filter((n) => n.kind === 'rival' && n.id !== state.me && this.isActiveRival(n.id)
      && !(n.requires && !state.done[n.requires]) && !(n.from && state.time < parseClock(n.from)))
      .map((n) => ({ id: n.id, ...(n.spots ? n.spots[state.joseja.spot] : { zone: n.zone, x: n.x, y: n.y }) }))
      .concat(state.javi.appeared && this.isActiveRival('javi') ? [{ id: 'javi', zone: state.javi.zone, x: state.javi.x, y: state.javi.y }] : []);
  }

  // Joseja recién escapado va primero en la flecha, hasta que te pongas con otro
  buscados() {
    const w = this.wanted(), j = state.joseja.sigue && w.find((x) => x.id === 'joseja');
    return j ? [j] : w;
  }

  nearest(wanted) {
    // las zonas van una detrás de otra, de oeste a este
    const at = {};
    data.npcs.zones.order.reduce((x, z) => { at[z] = x; return x + zoneWidth(this, z); }, 0);
    const me = at[state.zone] + state.x;
    const list = wanted.map((w) => ({ ...w, dx: at[w.zone] + w.x - me, dy: w.zone === state.zone ? w.y - state.y : 0 }));
    return list.sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))[0] || null;
  }

  // La flecha no baila: sigue con el que llevaba hasta que lo bajas o hasta que otro está bastante más cerca
  elQueToca() {
    const l = this.buscados(), cerca = this.nearest(l), va = l.find((x) => x.id === this.flechaA);
    if (!cerca) return null;
    const t = va && this.nearest([va]), lejos = (o) => Math.hypot(o.dx, o.dy);
    const r = t && lejos(t) <= lejos(cerca) + data.balance.flecha.cambiar ? t : cerca;
    this.flechaA = r.id;
    return r;
  }

  // Si está en otra zona, la flecha va a la salida que toca (una casilla del borde por la que se pasa), y a nada más
  salidaDe(t) {
    if (!t || t.zone === state.zone) return;
    const Z = data.npcs.zones.order, lado = Math.sign(Z.indexOf(t.zone) - Z.indexOf(state.zone)), next = Z[Z.indexOf(state.zone) + lado];
    const x = lado > 0 ? this.world.map.width - 1 : 0, nx = lado > 0 ? 0 : zoneWidth(this, next) - 1;
    const dif = streetRow(this, next) - this.world.calle;
    const y = Array.from({ length: this.world.map.height }, (_, k) => k)
      .filter((k) => !this.world.solidAt(x, k) && !this.npcAt(x, k) && walkableIn(this, next, nx, k + dif))
      .sort((a, b) => Math.abs(a - state.y) - Math.abs(b - state.y))[0] ?? this.world.calle;
    Object.assign(t, { salida: next, dx: x + lado - state.x, dy: y - state.y });
  }

  // el que tiene lo que falta ya se ve: un triángulo que bota encima de él
  marcaMeta(t, time) {
    this.metaG ||= this.add.graphics().setDepth(8590);
    this.metaG.setVisible(!!t);
    if (!t || (this.objetivoA?.npc?.id === t.id)) { this.metaG.clear(); return; }
    this.metaG.clear().fillStyle(0x14101e).fillTriangle(-8, -11, 8, -11, 0, 1).fillStyle(0xffcf3f).fillTriangle(-6, -10, 6, -10, 0, -1);
    this.metaG.setPosition(footX(state.x + t.dx), footY(state.y + t.dy) - 42 + Math.round(Math.sin(time / 140) * 2));
  }

  // tapado por un árbol, una casa o un cartel se te ve la silueta; con los tuyos encima, un triángulo te señala
  updateSilueta() {
    const p = this.player;
    this.silueta ||= this.add.sprite(0, 0, p.texture.key).setOrigin(0.5, 1).setDepth(8400).setAlpha(0.6);
    this.soyYo ||= this.add.graphics().setDepth(8550).fillStyle(0x14101e).fillTriangle(-6, -8, 6, -8, 0, 1).fillStyle(0x6be3ff).fillTriangle(-4, -7, 4, -7, 0, -1);
    const k = `${p.x},${p.y}`;
    if (k !== this.siluetaEn) {
      this.siluetaEn = k;
      const pts = [[-4, -24], [4, -24], [0, -18], [-4, -12], [4, -12], [0, -5]];
      const tapa = (im, x, y) => {
        const [l, t] = [im.x, im.y - im.height];
        return x >= l && y >= t && x < l + im.width && y < im.y && this.textures.getPixelAlpha(Math.floor(x - l), Math.floor(y - t), im.texture.key) > 128;
      };
      // una farola o una moto no tapan a nadie entero
      const imgs = this.world.images.filter((im) => im.width > 20 && im.depth > p.depth && im.x < p.x + 8 && im.x + im.width > p.x - 8 && im.y > p.y - 26 && im.y - im.height < p.y);
      this.tapado = imgs.length > 0 && pts.filter(([dx, dy]) => imgs.some((im) => tapa(im, p.x + dx, p.y + dy))).length >= 3;
    }
    this.silueta.setVisible(this.tapado).setPosition(p.x, p.y).setFrame(p.frame.name).setTintFill(0xffcf3f);
    const encima = this.followers.some((f) => f.visible && Math.abs(f.x - p.x) < 11 && Math.abs(f.y - p.y) < 14);
    this.soyYo.setVisible(encima && !this.busy).setPosition(p.x, p.y - 33);
  }

  updatePointer(time) {
    const v = this.cameras.main.worldView;
    const t = this.busy || this.talk.busy ? null
      : state.mode === 'bus' ? this.nearest(this.busTargets())
        : state.mode === 'paella' ? this.paellaMeta()
        : state.mode === 'noche' && !state.final && save.si('flecha') ? this.elQueToca() : null;
    this.salidaDe(t);
    // si ya se le ve en pantalla, sobra
    const tx = t && footX(state.x + t.dx), ty = t && footY(state.y + t.dy) - 12;
    const seen = t && t.zone === state.zone && tx > v.x + 6 && tx < v.right - 6 && ty > v.y + 6 && ty < v.bottom - 6;
    this.marcaMeta(seen && state.mode === 'paella' ? t : null, time);
    const on = !!t && !seen;
    this.pointer ||= { g: this.add.graphics().setScrollFactor(0).setDepth(9100), name: addText(this, 0, 0, '', COLORS.acc).setScrollFactor(0).setDepth(9101) };
    const { g, name } = this.pointer;
    g.clear();
    name.setVisible(on);
    if (!on) return;
    const quien = t.name || charName(t.id);
    name.setText((t.salida ? fmt(data.texts.mapa.salida, { zona: data.npcs.zones.senales[t.salida].replace('\n', ' '), quien }) : quien).toUpperCase());
    fitText(name, W - 60);
    const px = this.player.x - v.x, py = this.player.y - 14 - v.y;
    const w = Math.ceil(name.displayWidth) + 10, h = 14;
    // del jugador hacia él, hasta el borde (dejando libre el marcador de arriba)
    const L0 = 14, R0 = W - 14, T0 = 74, B0 = H - (this.avisoAbajo?.active ? 46 : 16);
    const dx = t.dx, dy = t.dy;
    const k = Math.min(dx > 0 ? (R0 - px) / dx : dx < 0 ? (L0 - px) / dx : 1e9, dy > 0 ? (B0 - py) / dy : dy < 0 ? (T0 - py) / dy : 1e9);
    const bob = Math.round(Math.sin(time / 160) * 1.5);
    const a = Math.atan2(dy, dx), ca = Math.cos(a), sa = Math.sin(a);
    const x = Phaser.Math.Clamp(px + dx * k, L0, R0) + ca * bob, y = Phaser.Math.Clamp(py + dy * k, T0, B0) + sa * bob;
    const tri = (r, c) => g.fillStyle(c).fillTriangle(x + ca * r, y + sa * r, x - ca * r * 0.7 - sa * r, y - sa * r * 0.7 + ca * r, x - ca * r * 0.7 + sa * r, y - sa * r * 0.7 - ca * r);
    // el nombre, por dentro de la flecha
    const bx = Phaser.Math.Clamp(Math.round(Math.abs(ca) > 0.7 ? x - Math.sign(ca) * (w / 2 + 12) - w / 2 : x - w / 2), 4, W - w - 4);
    const by = Math.round(Math.abs(ca) > 0.7 ? y - h / 2 : y - Math.sign(sa) * 17 - h / 2);
    g.fillStyle(0x14101e, 0.85).fillRect(bx, by, w, h);
    tri(11, 0x14101e); tri(8, 0xffcf3f);
    name.setPosition(bx + 5, by + 3);
  }

  finalDoor() {
    if (!state.final || state.final.zone !== state.zone) return null;
    return this.world.doors.find((d) => d.id === state.final.bar) || null;
  }

  // votado el bar, la noche os lleva sola: fundido y aparecéis todos en la puerta
  alBar() {
    this.busy = true;
    this.stopAnims();
    sfx.page();
    const D = this.cache.tilemap.get(`mapa_${state.final.zone}`).data.layers.find((l) => l.name === 'puertas').objects.find((o) => o.name === state.final.bar);
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      Object.assign(state, { zone: state.final.zone, x: Math.floor(D.x / TILE), y: Math.floor(D.y / TILE), dir: 'up' });
      state.trail = state.rec.map(() => ({ x: state.x, y: state.y, dir: 'up' }));
      guardarNoche();
      this.scene.restart({ after: 'bar' });
    });
  }

  // flecha encima de la puerta del bar elegido
  markDoor() {
    this.doorMark?.destroy();
    this.doorMark = null;
    this.doorMat?.destroy();
    this.doorMat = null;
    const d = this.finalDoor();
    if (!d) return;
    // felpudo en el suelo y, encima, el letrero de ENTRAR con una flecha bien grande que bota
    this.doorMat = this.add.image(footX(d.x), d.y * TILE + 15, 'objetos/felpudo').setOrigin(0.5, 1).setDepth(-3);
    const t = addText(this, 0, 0, data.missions.main.final.entrar, COLORS.dark).setShadow(0, 0, '#000', 0).setOrigin(0.5, 0);
    const w = Math.ceil(t.width) + 10, g = this.add.graphics();
    g.fillStyle(0x14101e).fillRect(-w / 2 - 1, -4, w + 2, 16).fillTriangle(-12, 11, 12, 11, 0, 25);
    g.fillStyle(0xffcf3f).fillRect(-w / 2, -3, w, 14).fillTriangle(-9, 10, 9, 10, 0, 22);
    this.doorMark = this.add.container(footX(d.x), (d.y - 1) * TILE - 16, [g, t]).setDepth(8700);
    this.tweens.add({ targets: this.doorMark, y: '-=5', duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // en la puerta: entráis todos y a Las Rondas
  enterBar() {
    const F = data.missions.main.final;
    const bar = state.final.name;
    this.dialog([...F.enter.map(([n, t]) => [n, fmt(t, { bar })]), ...this.quinielaPages()], () => {
      this.busy = true;
      sfx.puerta();
      const d = this.finalDoor();
      if (d) this.tileAnim('puerta', d.x, d.y - 1, 9300);
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.launch('Rondas', {
          noche: true,
          chars: [state.me, ...state.rec],
          onEnd: ({ win, winner, dejado }) => { this.apuntaMini('rondas', { win, dejado }); this.endNight(win ? 'plata' : 'lloro', winner); },
        });
        this.scene.bringToTop('Rondas');
      });
    });
  }

  endNight(ending, winner = null) {
    this.quinielaPages(); // por si no se ha llegado a decir
    state.ending = ending;
    borrarNoche();
    state.winner = winner;
    state.endChatFrom = state.chat.length;
    clearToasts();
    if (ending !== 'solo') emit(`final_${ending}`, { ids: { winner }, bar: state.final?.name });
    if (state.quinielaTxt) notify(state.me === 'alex' ? 'juan' : 'alex', state.quinielaTxt); // en el chat del final
    if (ending === 'plata') sfx.fanfare();
    this.scene.start('End');
  }

  // ---------- Javi: aparece en la falla a las 23:30 o con 5 reclutados ----------

  checkJavi() {
    const J = data.missions.main.javi;
    if (state.javi.appeared || !this.isActiveRival('javi')) return;
    if (state.rec.length < J.recruits && state.time < parseClock(J.at)) return;
    Object.assign(state.javi, { appeared: true, zone: J.zone, x: J.x, y: J.y });
    emit('javi_appears');
    if (state.zone !== J.zone) return; // ya lo verás al llegar; el chat avisa
    this.buildNpcs();
    this.smoke(J.x, J.y);
    sfx.bump();
    const jv = this.npcs.find((n) => n.id === 'javi');
    if (jv) this.emote(jv.sprite);
    worldMusic(state);
  }

  // ---------- Joseja: el escondite ----------

  checkJoseja() {
    const j = this.npcs.find((n) => n.id === 'joseja');
    if (!j || this.busy || state.final || this.carrying()) return;
    const dist = Math.max(Math.abs(j.x - state.x), Math.abs(j.y - state.y));
    if (dist > j.vanishAt) return;
    if (state.joseja.seen >= j.stayAfter) { this.encounter('joseja'); return; }
    state.joseja.seen++;
    state.joseja.sigue = true;
    this.emote(j.sprite);
    // se va a otro sitio que no esté al lado tuyo
    const options = j.spots.map((_, i) => i).filter((i) => i !== state.joseja.spot
      && (j.spots[i].zone !== state.zone || Math.max(Math.abs(j.spots[i].x - state.x), Math.abs(j.spots[i].y - state.y)) > j.vanishAt + 2));
    state.joseja.spot = Phaser.Utils.Array.GetRandom(options);
    this.smoke(j.x, j.y);
    sfx.bump();
    j.sprite.setVisible(false);
    j.mark?.setVisible(false);
    emit(`joseja_seen:${state.joseja.seen}`);
    this.dialog(j.vanishLines, () => { this.buildNpcs(); this.vidaDi('joseja_puf'); });
  }

  // el "!" de la Aventura encima de la cabeza (ui/emotes/emote_exclamacion) cuando alguien te ve o te para
  emote(spr, then) {
    sfx.exclamacion();
    const top = spr.y - (spr.displayHeight || 32) + 2;
    const e = this.add.image(spr.x, top, 'emote_exclamacion').setOrigin(0.5, 1).setDepth(9400).setScale(0.2);
    this.tweens.add({ targets: e, scale: 1, y: top - 2, duration: 140, ease: 'Back.easeOut' });
    this.time.delayedCall(700, () => { e.destroy(); if (then) then(); });
  }

  // animación de 16x16 de anim/ en una casilla (puerta, hierba)
  tileAnim(k, x, y, depth) {
    const a = this.add.sprite(x * TILE + TILE / 2, y * TILE + TILE / 2, `anim_${k}`, 0).setDepth(depth ?? y * TILE + TILE - 1);
    a.play(`anim_${k}`);
    a.once('animationcomplete', () => a.destroy());
    return a;
  }

  // ¿es césped? (chalet_tiles: cesped, cesped_2, cesped_3)
  isGrass(x, y) {
    const ts = this.world.map.getTileset('chalet');
    const i = this.world.layer.getTileAt(x, y)?.index;
    return !!ts && i >= ts.firstgid && i <= ts.firstgid + 2;
  }

  smoke(x, y) {
    for (let i = 0; i < 7; i++) {
      const c = this.add.circle(footX(x) + Phaser.Math.Between(-8, 8), footY(y) - Phaser.Math.Between(4, 22), Phaser.Math.Between(4, 7), 0xd8d4e8, 0.9)
        .setDepth(6000);
      this.tweens.add({ targets: c, scale: 2.2, alpha: 0, y: c.y - 10, duration: 600 + i * 40, onComplete: () => c.destroy() });
    }
  }

  // ---------- el césped de Juan ----------

  // si lo pisas, Juan viene corriendo y hay combate; si ya lo has bajado (o ya no hay combates), solo te echa la bronca
  pisaCesped() {
    if (!this.world.esCesped(state.x, state.y)) { this.apuntaSitio(); return false; }
    if (state.mode !== 'noche' || state.me === 'juan') return false;
    const juan = this.npcs.find((n) => n.id === 'juan');
    if (juan && this.isActiveRival('juan') && !state.final) this.juanCorre(juan);
    else {
      const B = [...data.npcs.cesped.bronca, ...caben('cesped', { dentro: false }).map((f) => [['JUAN', f.texto]])];
      this.broncas = (this.broncas ?? -1) + 1;
      pasa('cesped');
      sfx.exclamacion();
      this.dialog(B[this.broncas % B.length], () => this.saleDelCesped());
    }
    return true;
  }

  // la última casilla (y el grupo) fuera del césped
  apuntaSitio() { this.sitio = { x: state.x, y: state.y, trail: state.trail.map((t) => ({ ...t })) }; }

  // si no la hay (has aparecido ya en el césped), la más cercana que no lo sea
  sitioFuera() {
    if (this.sitio) return this.sitio;
    const W2 = this.world, fin = this.busca([state.x, state.y], (x, y) => !W2.esCesped(x, y));
    const [x, y] = fin?.length ? fin[fin.length - 1] : [state.x, state.y];
    return { x, y, trail: state.trail.map((t) => ({ ...t, x, y })) };
  }

  saleDelCesped() {
    Object.assign(state, JSON.parse(JSON.stringify(this.sitioFuera())));
    this.player.setPosition(footX(state.x), footY(state.y));
    this.followers.forEach((f, i) => f.setPosition(footX(state.trail[i].x), footY(state.trail[i].y)));
    this.sortDepths();
    guardarNoche();
  }

  // camino más corto desde [x, y] hasta la primera casilla que cumpla meta, sin pisar nada sólido ni a nadie
  busca(de, meta) {
    const k = ([x, y]) => `${x},${y}`, viene = new Map([[k(de), null]]), cola = [de];
    while (cola.length) {
      const c = cola.shift();
      if (meta(...c)) { const r = []; for (let q = c; q; q = viene.get(k(q))) r.unshift(q); return r.slice(1); }
      Object.values(DELTA).forEach(([dx, dy]) => {
        const n = [c[0] + dx, c[1] + dy];
        if (viene.has(k(n)) || this.world.solidAt(...n) || this.npcAt(...n) || (n[0] === state.x && n[1] === state.y)) return;
        viene.set(k(n), c);
        cola.push(n);
      });
    }
    return null;
  }

  juanCorre(juan) {
    pasa('cesped');
    chat('cesped');
    const C = data.npcs.cesped, ms = data.balance.cesped.correrMs, spr = juan.sprite;
    this.busy = true;
    this.stopAnims();
    juan.mark?.destroy(); juan.mark = null;
    const camino = this.busca([juan.x, juan.y], (x, y) => Math.abs(x - state.x) + Math.abs(y - state.y) === 1) || [];
    const mira = (de, a) => (a[0] > de[0] ? 'right' : a[0] < de[0] ? 'left' : a[1] < de[1] ? 'up' : 'down');
    this.emote(spr, () => {
      const g = this.add.graphics(), t = addText(this, 0, 0, C.grito, '#c01818').setShadow(0, 0, '#000', 0).setOrigin(0.5).setAlign('center').setWordWrapWidth(150, true);
      const w = Math.ceil(t.width) + 14, h = Math.ceil(t.height) + 10;
      g.fillStyle(0x14101e).fillRoundedRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2, 4).fillTriangle(-5, h / 2, 5, h / 2, 0, h / 2 + 7);
      g.fillStyle(0xffffff).fillRoundedRect(-w / 2, -h / 2, w, h, 3).fillTriangle(-4, h / 2 - 1, 4, h / 2 - 1, 0, h / 2 + 5);
      const globo = this.grito = this.add.container(0, 0, [g, t]).setDepth(9450);
      const sigue = () => {
        const v = this.cameras.main.worldView;
        spr.setDepth(spr.y);
        globo.setPosition(Math.round(Phaser.Math.Clamp(spr.x, v.x + w / 2 + 3, v.right - w / 2 - 3)), Math.round(Math.max(v.y + 60 + h / 2, spr.y - 42 - h / 2)));
      };
      sigue();
      const paso = (i) => {
        const de = [juan.x, juan.y];
        if (i >= camino.length) {
          spr.stop().setFrame(standFrame(mira(de, [state.x, state.y])));
          state.dir = mira([state.x, state.y], de);
          this.stopAnims();
          this.time.delayedCall(camino.length ? 250 : 900, () => {
            globo.destroy();
            const n = data.balance.cesped.paciencia;
            this.dialog(C.llega.map(([q, l]) => [q, fmt(l, { n })]), () => {
              Object.assign(state, JSON.parse(JSON.stringify(this.sitioFuera()))); // al volver del combate, ya fuera del césped
              this.startBattle('juan', { patiencePenalty: n });
            });
          });
          return;
        }
        [juan.x, juan.y] = camino[i];
        spr.play({ key: `juan_andar_${mira(de, camino[i])}`, timeScale: 1.6 }, true);
        this.tweens.add({ targets: spr, x: footX(juan.x), y: footY(juan.y), duration: ms, onUpdate: sigue, onComplete: () => { paso(i + 1); } });
      };
      paso(0);
    });
  }

  // ---------- hablar y combatir ----------

  encounter(id) {
    const def = rivalDef(id, data);
    state.joseja.sigue = false;
    // con las cañas no hay combates: te dejan pasar
    if (this.carrying()) { this.dialog([[def.name.toUpperCase(), data.falla.paella.franSara.rivalesPaso]]); return; }
    const npc = this.npcs.find((n) => n.id === id);
    const go = () => this.dialog([...paginas(frase(`habla:${id}`, { dentro: false })), ...def.intro], () => {
      if (def.special === 'truquet') this.truquet(id);
      else this.startBattle(id);
    });
    if (!npc) { go(); return; }
    this.busy = true;
    this.stopAnims();
    this.emote(npc.sprite, () => { this.busy = false; go(); });
  }

  truquet(id) {
    const truc = data.truc;
    this.busy = true;
    // una mano 1 contra 1 con el motor del truc; las reglas forced de tu personaje también cuentan
    const mine = (state.team.find((m) => m.hp > 0) || state.team[0])?.id || state.me;
    this.scene.launch('Truc', {
      noche: true,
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

  // ---------- truc y futbolín (Rioja, Tkedas y carpa) ----------

  // elegir de una lista larga con el diálogo: de 3 en 3 con "Más…"; con `no`, se puede decir "Ahora no" (o B);
  // con `gasta`, la marca empieza en "Ahora no"
  choose(page, items, labels, cb, { from = 0, no = false, gasta = false } = {}) {
    const T = data.texts.minis;
    const slice = items.slice(from, from + 3);
    const more = from + 3 < items.length;
    const opts = slice.map((x) => labels(x));
    if (more) opts.push(T.choices.more);
    if (no) opts.push(T.choices.no);
    this.dialog([page], (ci) => {
      if (no && ci === opts.length - 1) return;
      if (more && ci === slice.length) this.choose(page, items, labels, cb, { from: from + 3, no, gasta });
      else cb(slice[ci]);
    }, opts, no ? { cancelar: opts.length - 1, empieza: gasta ? opts.length - 1 : 0 } : undefined);
  }

  minis(npc, fromMenu) {
    // Erika en LA NOCHE solo ofrece truc (docs/fase5.md, sección 2); en el concurso de paellas, la paella
    if (state.mode === 'paella' && npc.id === 'erika') { this.erikaPaella(); return; }
    if (state.mode !== 'noche') { this.dialog(npc.lines); return; }
    const T = data.texts.minis;
    const who = npc.lines[0][0], suyo = conVida(`habla:${npc.id}`, npc.lines);
    const games = npc.minis.filter((g) => !state.minis[g === 'futbolin' ? 'futbolin' : `truc:${npc.venue}`]);
    if (!state.rec.length) { this.dialog([...suyo, [who, T.noFriends]]); return; }
    if (!games.length) { this.dialog([...suyo, [who, T.played]]); return; }
    const offer = games.length > 1 ? T.offer.both : T.offer[games[0]];
    const opts = [...games.map((g) => T.choices[g]), T.choices.no];
    this.dialog([...suyo, [who, offer]], (ci) => {
      const game = games[ci];
      if (!game) { const p = paginas(frase(`cancela:${npc.id}`, { una: true })); if (p.length) this.dialog(p); return; }
      this.choose(['', T.pickPartner], state.rec, (id) => charName(id), (partner) => {
        if (game === 'truc') this.playTruc(npc, partner);
        else this.dialog([['', T.pickRole]], (r) => { if (r < 2) this.playFutbolin(partner, r === 1 ? 'gk' : 'fwd'); }, [...T.roles, T.choices.no], { cancelar: 2 });
      }, { no: true, gasta: true });
    }, opts, { cancelar: opts.length - 1, empieza: opts.length - 1 }); // gasta reloj: machacando A no se acepta
  }

  // ¿ha llegado ya a la noche? Gregor, Cis y Félix, desde su hora; Javi, cuando se ha dejado ver
  yaEsta(id) {
    if (id === 'javi') return state.javi.appeared;
    const n = data.npcs.npcs.find((x) => x.id === id && x.from);
    return !n || state.time >= parseClock(n.from);
  }

  // los de la noche también cuentan para el récord de MINIJUEGOS (dejarlo a medias, no)
  apuntaMini(id, { win, dejado }) { if (!dejado) { save.jugada(id); save.record(id, win, 'count'); } }

  // lo que gasta un minijuego; dejarlo a medias, como mucho lo que perder un combate
  gastaMini(out, minutos) { addMinutes(out.dejado ? Math.min(minutos, data.balance.minis.dejarMinutes) : minutos); }

  // pareja rival: dos que aún no has reclutado, mejor de los que saben jugar al truc
  miniRivals(partner, preferKnow) {
    const noSaben = data.truc.noSaben;
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const free = shuffle(data.characters.order.filter((id) => id !== state.me && !state.rec.includes(id)
      && this.yaEsta(id)));
    let pool = preferKnow ? [...free.filter((id) => !noSaben.includes(id)), ...free.filter((id) => noSaben.includes(id))] : free;
    // si ya los has reclutado a casi todos, juegan amigos del grupo
    if (pool.length < 2) pool = [...pool, ...shuffle(state.rec.filter((id) => id !== partner))];
    return pool.slice(0, 2);
  }

  // premios (docs/minijuegos.md, sección 3)
  miniPrize(game, out, ids) {
    const T = data.texts.minis, B = data.balance, PL = data.modos.plata;
    const max = B.maxHp;
    const vars = { ids, a: out.score[0], b: out.score[1] };
    // trampa de las 3 piedras sin que te pillen: +5 cada vez, ganes o no
    const extra = out.cheatsOk ? [addPlata(PL.trampa * out.cheatsOk)] : [];
    if (out.win) {
      const heal = out.jocFora ? max : Math.round(max * B.minis.winHeal);
      state.team.forEach((m) => { m.hp = Math.min(max, m.hp + heal); });
      state.moral = true;
      emit(out.jocFora ? 'truc_jocfora' : `${game}_win`, vars);
      const plata = game === 'futbolin' ? PL.futbolin : out.jocFora ? PL.jocFora : PL.truc;
      return [['', out.jocFora ? T.jocFora : T.win], addPlata(plata), ...extra];
    }
    emit(`${game}_lose`, vars);
    return [['', T.lose], ...extra];
  }

  afterMini(pages) {
    guardarNoche();
    this.refreshHud();
    this.dialog(pages, () => this.checkEvents());
  }

  playTruc(npc, partner) {
    const [r1, r2] = this.miniRivals(partner, true);
    state.minis[`truc:${npc.venue}`] = true;
    this.dialog([['', fmt(data.texts.minis.rivals, { a: charName(r1), b: charName(r2) })]], () => {
      this.busy = true;
      this.scene.launch('Truc', {
        noche: true,
        mode: 'game',
        seats: [state.me, r1, partner, r2],
        onEnd: (out) => {
          pasa('truc');
          this.apuntaMini('truc', out);
          this.gastaMini(out, data.balance.minis.trucMinutes);
          this.afterMini(this.miniPrize('truc', out, { partner, rival: r1, rival2: r2 }));
        },
      });
      this.scene.bringToTop('Truc');
    });
  }

  playFutbolin(partner, role) {
    const [r1, r2] = this.miniRivals(partner, false);
    state.minis.futbolin = true;
    const mine = role === 'fwd' ? { fwd: state.me, gk: partner } : { fwd: partner, gk: state.me };
    this.dialog([['', fmt(data.texts.minis.rivals, { a: charName(r1), b: charName(r2) })], ...paginas(frase('reta:borja'))], () => {
      this.busy = true;
      this.scene.launch('Futbolin', {
        noche: true,
        teams: [mine, { fwd: r1, gk: r2 }],
        role,
        onEnd: (out) => {
          pasa('futbolin');
          this.apuntaMini('futbolin', out);
          this.gastaMini(out, data.balance.minis.futbolinMinutes);
          this.afterMini(this.miniPrize('futbolin', out, { partner, rival: r1, rival2: r2 }));
        },
      });
      this.scene.bringToTop('Futbolin');
    });
  }

  startBattle(id, opts = {}) {
    this.busy = true;
    this.nuevoTramo();
    if (state.moral) { opts.moral = true; state.moral = false; }
    // premio del bus fallero: moral alta en los 3 combates siguientes
    else if (state.moralFights > 0) { opts.moral = true; state.moralFights--; }
    opts.bag = state.bag; // la mochila del estanco (OBJETO)
    opts.primero = !state.rec.length && !state.ganado; // el primero de la noche, más fácil
    // tabaco a Alvarito antes de su combate: empieza con un 25% menos de Pereza
    if (id === 'alvarito' && state.tabacoAlvarito) { opts.foeStartFrac = 1 - data.balance.estanco.tabacoPereza; state.tabacoAlvarito = false; }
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

  // ---------- zonas: se pasa de una a otra por los bordes ----------

  changeZone(dx) {
    const Z = data.npcs.zones.order;
    const next = Z[Z.indexOf(state.zone) + dx];
    if (!next) return false;
    const x = dx > 0 ? 0 : zoneWidth(this, next) - 1;
    // la fila se cuenta desde la calle, que puede estar más arriba o más abajo en cada zona
    const y = state.y - this.world.calle + streetRow(this, next);
    if (!walkableIn(this, next, x, y)) return false;
    this.busy = true;
    this.stopAnims();
    sfx.page();
    const cam = this.cameras.main;
    cam.fadeOut(160, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      state.zone = next;
      state.x = x;
      state.y = y;
      // el grupo entra detrás de ti
      state.trail = state.rec.map(() => ({ x: state.x, y: state.y, dir: state.dir }));
      guardarNoche();
      this.scene.restart({ after: 'zone' });
    });
    return true;
  }

  // el nombre de la zona arriba, un momento
  zoneBanner() {
    const name = data.npcs.zones.names[state.zone];
    const t = this.avisoAbajo = addText(this, W / 2, H - 18, name, COLORS.acc).setOrigin(0.5).setScrollFactor(0).setDepth(9600)
      .setBackgroundColor('#14101e').setPadding(6, 4, 6, 4);
    this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 400, onComplete: () => t.destroy() });
  }

  // en el borde hay que insistir: un aviso con el nombre de la zona de al lado y, si sigues, se pasa
  atBorder(dx) {
    const Z = data.npcs.zones.order;
    const next = Z[Z.indexOf(state.zone) + dx];
    if (!next) return true;
    const now = this.time.now, B = this.border;
    if (B && B.dx === dx && now - B.last < 1500) {
      // se vuelve a pulsar o se mantiene un poco más
      if (input.dir || now - B.t0 >= data.balance.andar.fronteraMs) { this.border = null; return true; }
      B.last = now;
      return false;
    }
    this.border = { dx, t0: now, last: now };
    this.borderT?.destroy();
    const text = fmt(data.texts.mapa.frontera, { zona: data.npcs.zones.names[next] });
    const t = this.borderT = addText(this, W / 2, H - 14, '', COLORS.acc).setOrigin(0.5).setScrollFactor(0).setDepth(9600)
      .setBackgroundColor('#14101e').setPadding(6, 4, 6, 4).setAlign('center').setWordWrapWidth(W - 24, true).setText(text);
    t.setOrigin(0.5, 1).setY(H - 6);
    this.avisoAbajo = t;
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 250, onComplete: () => t.destroy() });
    return false;
  }

  // los del grupo no se quedan parados delante de lo que tienes enfrente, de una puerta ni de otra persona:
  // se apartan a una casilla libre de al lado (y si no hay, se quedan medio transparentes)
  makeWay() {
    const [fx, fy] = [state.x + DELTA[state.dir][0], state.y + DELTA[state.dir][1]];
    const trail = state.trail.slice(0, state.rec.length);
    const bad = (x, y) => (x === fx && y === fy) || this.world.esCesped(x, y) || this.tapaProp(x, y) || this.world.doors.some((d) => d.x === x && d.y === y)
      || this.npcs.some((n) => n.sprite.visible && n.x === x && (n.y === y || n.y === y - 1));
    const taken = (x, y, i) => (x === state.x && y === state.y) || trail.some((t, j) => j !== i && t.x === x && t.y === y);
    trail.forEach((t, i) => {
      const f = this.followers[i];
      if (!f) return;
      if (!bad(t.x, t.y)) { f.setAlpha(1); return; }
      // lo más cerca que haya, hasta 4 casillas
      const spot = CERCA.map(([dx, dy]) => [t.x + dx, t.y + dy])
        .find(([x, y]) => !this.world.solidAt(x, y) && !this.npcAt(x, y) && !this.propAt(x, y) && !bad(x, y) && !taken(x, y, i));
      if (!spot) { f.setAlpha(0.45); return; }
      f.setAlpha(1);
      [t.x, t.y] = spot;
      this.tweens.add({ targets: f, x: footX(t.x), y: footY(t.y), duration: 160, onUpdate: () => this.sortDepths() });
    });
  }

  npcAt(x, y) {
    return this.npcs.find((n) => n.sprite.visible && ((n.x === x && n.y === y)
      || (n.cart && n.x + DELTA[n.dir][0] === x && n.y + DELTA[n.dir][1] === y))); // el carrito de Joseja también ocupa
  }

  followerAt(x, y) {
    return state.trail.slice(0, state.rec.length).some((t) => t.x === x && t.y === y);
  }

  // quién (o qué) responde a la A desde donde estás: { npc | prop | absent | sign, nombre, x, y }, o null
  objetivo() {
    const [dx, dy] = DELTA[state.dir];
    const fx = state.x + dx, fy = state.y + dy;
    const N = data.npcs;
    // Con varias cosas cerca: 1.º uno del grupo por bajar, 2.º lo que hay que coger (garrafas, nevera), 3.º el resto de
    // la gente y 4.º las cosas y el decorado. En cada escalón, lo que tienes justo delante gana a lo de al lado.
    const front = this.npcAt(fx, fy), near = this.someoneNear(fx, fy, dx, dy);
    const esRival = (n) => n?.kind === 'rival' && this.isActiveRival(n.id);
    const gente = (npc) => ({ npc, nombre: npc.nombre, x: npc.x, y: npc.y });
    if (esRival(front)) return gente(front);
    if (esRival(near)) return gente(near);
    const prop = this.propAt(fx, fy) || this.propList().find((p) => !p.puerta && Math.abs(p.x - state.x) <= 1 && Math.abs(p.y - state.y) <= 1);
    if (prop) return { prop, nombre: N.etiquetas[prop.id] || N.etiquetas.mirar, x: fx, y: fy };
    if (front) return gente(front);
    const cosa = this.vidaEn(fx, fy); // un cartel o el gato, justo delante, y los carteles de «vuelvo a las 22:00»
    if (near && !cosa && !this.absentList().some((n) => n.x === fx && n.y === fy)) return gente(near);
    if (cosa) return { cosa, nombre: cosa.nombre, x: fx, y: fy };
    const absent = this.absentList().find((n) => n.x === fx && n.y === fy);
    if (absent) return { absent, nombre: N.etiquetas.cartel, x: fx, y: fy };
    const sign = this.world.signs.find((s) => N.signs[s.id] && fx >= s.x0 && fx <= s.x1 && fy >= s.y0 && fy <= s.y1);
    return sign ? { sign, nombre: N.etiquetas[sign.id] || N.etiquetas.mirar, x: fx, y: fy } : null;
  }

  // lo que dice la gente del barrio: de noche, según quién va contigo (npcs.json > segun)
  loQueDice(npc) {
    if (state.mode !== 'noche') return npc.lines;
    return conVida(`habla:${npc.id}`, this.loSuyo(npc));
  }

  loSuyo(npc) {
    const va = (id) => id === state.me || state.rec.includes(id);
    const s = (npc.segun || []).find((x) => (!x.con || va(x.con)) && (!x.sin || !va(x.sin)));
    if (!s) return npc.noche || npc.lines;
    // responde: alguien de los tuyos le contesta con una suya, al azar
    return s.responde ? [...s.lines, [charName(s.con).toUpperCase(), Phaser.Utils.Array.GetRandom(s.responde)]] : s.lines;
  }

  interact() {
    if (this.enFelpudo()) { this.saraBus(); return; } // delante de la puerta del bus
    const { npc, cosa, prop, absent, sign } = this.objetivo() || {};
    if (npc?.kind === 'lobo') { this.loboHabla(); return; }
    if (npc) {
      // se gira hacia ti (Joseja no: el carrito se te echaría encima)
      this.hablado(npc);
      if (!npc.sit && !npc.cart) { npc.dir = OPPOSITE[state.dir]; npc.sprite.setFrame(standFrame(npc.dir)); }
      if (state.final && (npc.minis || (npc.kind === 'rival' && this.isActiveRival(npc.id)))) {
        this.dialog([[npc.kind === 'rival' ? charName(npc.id) : npc.lines[0][0], data.missions.main.final.tooLate]]);
      } else if (npc.kind === 'rival' && this.isActiveRival(npc.id)) this.encounter(npc.id);
      else if (state.mode !== 'noche' && this.fallaInteract(npc)) return;
      else if (npc.shop) this.shop(npc);
      else if (npc.minis) this.minis(npc);
      else this.dialog(this.loQueDice(npc), () => this.pideFuego(npc));
      return;
    }
    if (cosa) { this.vidaMira(cosa); return; }
    if (prop) { this.propInteract(prop); return; }
    if (absent) { this.dialog(absent.beforeLines); return; }
    // la carpa: el cartel de la falla (disfraces de Mario Kart muy pronto) y el futbolín
    if (sign && sign.id === 'carpa') { this.dialog([...data.falla.cartelCarpa, ...data.npcs.signs.carpa.slice(1)]); return; }
    if (sign) {
      const de = sign.id.split('_')[0], que = de === 'banco' ? de : sign.id; // todos los bancos, igual
      this.dialog(state.mode === 'noche' ? conVida(`mira:${que}`, data.npcs.signs[sign.id]) : [...data.npcs.signs[sign.id], ...paginas(state.mode === 'bus' ? frase(`bus:${que}`) : null)]);
      return;
    }
    // nadie delante: hablar con alguien del grupo (misiones de la falla, solo en los minijuegos)
    if (state.mode !== 'noche') this.groupTalk();
    else this.nothing();
  }

  // la primera charla de la noche con cada uno del grupo gasta unos minutos; el resto del barrio (Fu, Sandra, la
  // camarera, el lobo...) no gasta (si es a las 22:00 cuando llega alguien, aparece)
  hablado(npc) {
    if (state.mode !== 'noche' || state.final || !data.characters.order.includes(npc.id) || (state.hablados ||= []).includes(npc.id)) return;
    state.hablados.push(npc.id);
    addMinutes(data.balance.hablarMinutos);
    this.refreshHud();
    this.porLlegar = true; // al cerrar el diálogo
  }

  // Sin nadie justo delante: el que está detrás de una mesa, un cartel o uno que te sigue; si no, en diagonal por
  // delante; si no, al lado. Entre dos parecidos gana el que aún tienes que bajar. Las personas siempre van antes
  // que las mesas, los bancos y los coches.
  someoneNear(fx, fy, dx, dy) {
    const over = this.followerAt(fx, fy) || this.world.signs.some((s) => data.npcs.signs[s.id] && fx >= s.x0 && fx <= s.x1 && fy >= s.y0 && fy <= s.y1);
    const spots = [
      ...(over ? [[fx + dx, fy + dy, 1]] : []),
      [fx + dy, fy + dx, 2], [fx - dy, fy - dx, 2],
      [state.x + dy, state.y + dx, 3], [state.x - dy, state.y - dx, 3],
    ];
    return spots.map(([x, y, r]) => ({ n: this.npcAt(x, y), r })).filter(({ n }) => n && (!n.cart || state.joseja.seen >= n.stayAfter)) // Joseja, cuando ya no se escapa
      .map(({ n, r }) => ({ n, r: r - (n.kind === 'rival' && this.isActiveRival(n.id) ? 1.5 : 0) }))
      .sort((a, b) => a.r - b.r)[0]?.n || null;
  }

  // A sin nada delante: unos puntos suspensivos, para que se vea que el botón va
  nothing() {
    sfx.nada();
    this.dots?.destroy();
    const g = this.add.graphics();
    g.fillStyle(0x14101e).fillRect(-10, -12, 20, 11).fillRect(-2, -2, 5, 3);
    g.fillStyle(0xffffff).fillRect(-9, -11, 18, 9).fillRect(-1, -2, 3, 2);
    g.fillStyle(0x14101e).fillRect(-6, -7, 2, 2).fillRect(-1, -7, 2, 2).fillRect(4, -7, 2, 2);
    this.dots = this.add.container(this.player.x, this.player.y - 30, [g]).setDepth(9400);
    this.tweens.add({ targets: this.dots, alpha: 0, delay: 450, duration: 150, onComplete: () => this.dots?.setVisible(false) });
  }

  // la entrada del chalet: si vas a dar con el muro y el hueco está al lado, te lleva él solo
  gateSide(dir) {
    if (dir !== 'up' && dir !== 'down') return null;
    const ts = this.world.map.getTileset('chalet');
    const ny = state.y + DELTA[dir][1];
    if (!ts || this.world.layer.getTileAt(state.x, ny)?.index !== ts.firstgid + 5) return null; // 5 = muro
    return ['left', 'right'].find((s) => [1, 2, 3].some((k) => {
      const x = state.x + DELTA[s][0] * k;
      return !this.world.solidAt(x, ny) && [...Array(k)].every((_, i) => !this.world.solidAt(state.x + DELTA[s][0] * (i + 1), state.y));
    })) || null;
  }

  // al chocar con un coche, un banco, un árbol… se mueve un poco: se ve qué es lo que no deja pasar
  tiembla(x, y) {
    const im = this.world.images.find(({ solido: s }) => s && x >= s[0] && y >= s[1] && x <= s[2] && y <= s[3]);
    if (!im || im.tiembla) return;
    im.tiembla = this.tweens.add({ targets: im, x: im.x + (x > state.x ? 1.5 : x < state.x ? -1.5 : 1), duration: 45, yoyo: true, repeat: 1, onComplete: () => { im.tiembla = null; } });
  }

  tryStep(dir, first = false) {
    dir = this.gateSide(dir) || dir;
    state.dir = dir;
    const [dx, dy] = DELTA[dir];
    const nx = state.x + dx, ny = state.y + dy;
    if ((nx < 0 || nx >= this.world.map.width) && walkableIn(this, state.zone, state.x, state.y)) {
      if (!this.atBorder(dx)) { this.player.stop().setFrame(standFrame(dir)); return; }
      if (this.changeZone(dx)) return;
    }
    if (this.world.solidAt(nx, ny) || this.npcAt(nx, ny) || this.propAt(nx, ny) || this.absentList().some((n) => n.x === nx && n.y === ny)) {
      this.player.stop().setFrame(standFrame(dir));
      if (this.npcAt(nx, ny)?.kind === 'lobo') this.loboAparta();
      if (input.dir) { sfx.bump(); this.tiembla(nx, ny); this.foamStep(dir, true); }
      return;
    }
    this.foamStep(dir, false);
    if (!this.carrying() && this.busy) return; // se han derramado las cañas
    // cada uno del grupo pasa a la casilla del de delante
    const from = [{ x: state.x, y: state.y }, ...state.trail.map((t) => ({ x: t.x, y: t.y }))];
    const newTrail = state.rec.map((_, i) => {
      const prev = from[i], cur = state.trail[i];
      let fdir = cur.dir;
      if (prev.x > cur.x) fdir = 'right'; else if (prev.x < cur.x) fdir = 'left';
      else if (prev.y > cur.y) fdir = 'down'; else if (prev.y < cur.y) fdir = 'up';
      return { x: prev.x, y: prev.y, dir: fdir };
    });
    this.idleAt = 0;
    this.followers.forEach((f) => { this.tweens.killTweensOf(f); f.setAlpha(1); });
    this.walk = {
      t: 0,
      first,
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

  // ---------- conversaciones al andar ----------

  spriteOf(id) {
    if (id === state.me) return this.player;
    return this.followers[state.rec.indexOf(id)] || this.npcs.find((n) => n.id === id)?.sprite || null;
  }

  // el nombre que sale en su globo
  nombreDe(id) { return id === state.me || state.rec.includes(id) ? charName(id) : nombre(id); }

  placeTalk(it, w, h) {
    const s = this.spriteOf(it.who.id) || this.player;
    const wv = this.cameras.main.worldView;
    const head = s.y - 30;
    const x = Math.max(wv.x + 2, Math.min(wv.right - 2 - w, s.x - w / 2));
    const y = Math.max(wv.y + 16, head - 6 - h);
    return { x, y, tx: s.x, ty: head };
  }

  // cada ~40 casillas con al menos 2 amigos: una conversación de dos que vayan en el equipo y no se haya dicho
  checkBanter() {
    const Bn = data.banter;
    const st = state.banter;
    st.steps++;
    if (st.steps < (Bn.walkEvery || 40) || state.rec.length < 2 || this.talk.busy) return;
    st.steps = 0;
    const team = [state.me, ...state.rec];
    const free = (Bn.walk || []).map((c, i) => ({ c, i }))
      .filter(({ c, i }) => !st.used.includes(i) && c.who.every((id) => team.includes(id)));
    if (!free.length) return;
    const { c, i } = free[Math.floor(Math.random() * free.length)];
    st.used.push(i);
    c.lines.forEach(([id, text]) => {
      this.talk.say({ id, follow: true }, text, { name: charName(id), wait: Math.min(4000, Math.max(1800, 1200 + text.length * 45)) });
    });
  }

  // después de cada casilla andada
  afterStep() {
    if (this.isGrass(state.x, state.y)) this.tileAnim('hierba_pisada', state.x, state.y, footY(state.y) - 1);
    if (this.pisaCesped()) return;
    if (this.loboAlcanza()) return;
    this.checkBanter();
    this.vidaPaso();
    // andar no gasta reloj: la hora pasa al hablar, en los combates, en los minijuegos, con el bonobús y esperando
    if (state.mode === 'paella') this.miniHud(); // lo que falta, según lo que tengas más cerca
    const door = this.finalDoor();
    if (door && door.x === state.x && door.y === state.y) { this.enterBar(); return; }
    this.checkJoseja();
    if (!this.busy) this.checkEvents();
    if (!this.busy) this.checkRajarse();
  }

  // ---------- me piro: alguien que te sigue se raja a mitad de camino (docs/rajarse.md) ----------

  // otro trayecto: has hablado, has peleado, has cambiado de zona...
  nuevoTramo() { nuevoTramo(state.rajarse ||= nuevoRajarse()); }

  // el sitio de alguien en el mapa
  suSitio(id) {
    const n = data.npcs.npcs.find((x) => x.id === id && x.kind === 'rival');
    return n?.spots ? n.spots[state.joseja.spot] : n;
  }

  checkRajarse() {
    if (state.mode !== 'noche' || state.final || this.carrying()) return;
    const R = data.rajarse.reglas, st = (state.rajarse ||= nuevoRajarse());
    const lejos = (o, d) => Math.max(Math.abs(o.x - state.x), Math.abs(o.y - state.y)) >= d;
    // aquí no: con alguien al lado, pegado al borde de la zona o encima del sitio de uno de los que te siguen
    const libre = state.x >= R.borde && state.x < this.world.map.width - R.borde && this.npcs.every((n) => lejos(n, R.lejos))
      && state.rec.every((id) => { const s = this.suSitio(id); return !s || (s.zone || state.zone) !== state.zone || lejos(s, R.lejos); });
    const id = pasoRajarse(st, state.rec, data.rajarse, libre);
    if (id) this.seRaja(id);
  }

  seRaja(id) {
    const F = data.rajarse.frases[id], quien = charName(id);
    this.busy = true;
    this.stopAnims();
    this.emote(this.spriteOf(id) || this.player, () => {
      this.dialog([[quien, unaDe(`rajarse:${id}:aviso`, F.aviso)]], () => {
        if (!data.rajarse.juegos[id]) { guardarNoche(); return; } // Javi solo lo dice
        this.busy = true;
        const key = `Reto_${id}`;
        this.scene.launch(key, { noche: true, me: state.me, onEnd: ({ win }) => {
          this.busy = false;
          const sitio = data.rajarse.sitios[id] || fmt(data.rajarse.sitios.zona, { zona: data.npcs.zones.names[this.suSitio(id)?.zone || state.zone] });
          if (!win) this.seBaja(id);
          chat(win ? 'rajarse_gana' : 'rajarse_pierde', { siempre: true, el: id });
          guardarNoche();
          this.refreshHud();
          // qué ha pasado, en claro: a dónde ha ido, cuántos llevas, que lo puedes volver a bajar y que la plata es tuya
          if (win) return;
          const v = { name: quien, sitio, n: state.rec.length, t: missionList().length, plata: data.modos.plata.combate };
          this.dialog(data.rajarse.textos.seHaIdo.map((l) => ['', fmt(l, v)]));
        } });
        this.scene.bringToTop(key);
      }, null, { tramo: true });
    });
  }

  // se baja: vuelve a su sitio y se le puede volver a convencer
  seBaja(id) {
    const k = state.rec.indexOf(id);
    if (k < 0) return;
    state.rec.splice(k, 1);
    state.trail.splice(k, 1);
    state.team = state.team.filter((t) => t.id !== id);
    state.done[id] = false;
    const f = this.followers[k];
    if (f) this.smoke(Math.round((f.x - footX(0)) / TILE), Math.round((f.y - footY(0)) / TILE));
    this.buildFollowers();
    this.buildNpcs();
  }

  update(time, delta) {
    if (this.porLlegar && !this.busy) { this.porLlegar = false; this.timePassed(); }
    this.updateCarts();
    this.updateTags();
    this.updateSubir();
    this.updateSilueta();
    this.drawShadows();
    this.senales.tapa([this.player, ...this.followers, ...this.npcs.map((n) => n.sprite)]);
    // la partida se guarda sola, también andando (state lleva ya la casilla a la que vas); y además, en el momento,
    // tras cada combate, compra, minijuego, objeto y cambio de zona (guardarNoche)
    if (!this.busy && time - this.savedAt > 1000) { this.savedAt = time; guardarNoche(); guardaMapa(); }
    this.npcs.forEach((n) => n.mark && n.sprite.visible && n.mark.setVisible(blink(time, 1000, 660)));
    this.doorMark?.setVisible(!this.busy);
    this.nextToast();
    this.updatePointer(time);
    this.propTag?.setVisible(!this.busy).setY(this.propTag.y0 + (blink(time, 700, 350) ? 0 : -2));
    // cuenta atrás del bus fallero (minijuego)
    if (state.mode === 'bus' && state.busEndsAt) {
      // con un diálogo (o el móvil) abierto, el reloj no corre
      const ya = Date.now();
      if (this.busAntes && (this.scene.isActive('Dialog') || this.scene.isActive('Phone'))) state.busEndsAt += ya - this.busAntes;
      this.busAntes = ya;
      const sec = Math.ceil((state.busEndsAt - Date.now()) / 1000);
      if (sec !== this.lastSec) { this.lastSec = sec; this.refreshHud(); if (sec <= 0 && !this.busy) this.checkBus(); }
    }
    // si se abre un diálogo o un combate, la conversación se corta
    if (this.busy && this.talk.busy) this.talk.clear();
    this.talk.update(time);
    this.updateLobo(time, delta);
    this.vidaUpdate(time, delta);
    if (this.busy) return;
    this.foamRest(delta);

    if (this.walk) {
      const w = this.walk;
      w.t = Math.min(1, w.t + delta / (this.stepMs(data.balance.andar.casillaMs) * (w.first ? data.balance.andar.primerPaso : 1))); // con las cañas, más despacio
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
    if (input.b) { if (state.mode === 'noche') this.openPhone(); else this.miniPause(); return; }
    const dir = input.heldDir() || input.dir; // input.dir: por si la pulsación dura menos de un fotograma
    // primero se gira y, si sigues pulsando, echa a andar (así se puede mirar a alguien sin dar un paso)
    if (dir && dir !== state.dir && !this.turning) {
      state.dir = dir;
      this.player.stop().setFrame(standFrame(dir));
      this.turning = time;
      return;
    }
    if (dir && this.turning && time - this.turning < data.balance.andar.girarMs) return;
    this.turning = null;
    if (dir) { this.tryStep(dir, true); return; }
    // parado un momento: el grupo deja paso
    if (!this.idleAt) this.idleAt = time;
    else if (this.idleAt > 0 && time - this.idleAt > 200) { this.idleAt = -1; this.makeWay(); }
  }
}

Object.assign(WorldScene.prototype, FallaWorld, ShopWorld, LoboWorld, VidaWorld);
