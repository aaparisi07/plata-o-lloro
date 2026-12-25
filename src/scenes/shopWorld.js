// El estanco en el mapa (docs/fase5.md, sección 4): el estanquero, los objetos de la mochila que se usan
// en el mapa (bonobús, tabaco para Alvarito, mechero, rasca y gana, sobres de cromos) y la quiniela.
// Son métodos de WorldScene (se mezclan con Object.assign al final de WorldScene.js).
import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { sfx } from '../systems/sfx.js';
import { state, addMinutes, pendingMissions } from '../systems/state.js';
import { guardarNoche } from '../systems/noche.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, COLORS } from '../systems/dialog.js';
import { walkableIn, zoneWidth, streetRow } from '../systems/map.js';
import { itemDef, spend, rasca, bestMove, quinielaResult } from '../systems/shop.js';
import { openPack, cromoName, hasSprite, drawCromoIcon } from '../systems/album.js';
import { standFrame } from './BootScene.js';
import { pasa } from '../systems/vida.js';

const near = (a, b, d) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= d;

export const ShopWorld = {
  shop(npc) {
    const E = data.estanco;
    const hello = E.saludo[Math.floor(Math.random() * E.saludo.length)];
    guardarNoche(); // la hora de aquí dentro es la de fuera: si se recarga en la tienda, no vuelve atrás
    this.dialog([[E.npc, hello]], () => {
      this.busy = true;
      this.stopAnims();
      this.scene.launch('Shop', { onClose: () => { this.busy = false; guardarNoche(); this.refreshHud(); this.timePassed(); } });
      this.scene.bringToTop('Shop');
    });
  },

  // desde la MOCHILA del móvil
  useBagItem(id) {
    const M = data.modos.mochila;
    const def = itemDef(data, id);
    if (id === 'bonobus') { this.bonobus(); return; }
    if (id === 'tabaco') { this.tabacoMapa(); return; }
    if (id === 'mechero') { this.mechero(); return; }
    if (id === 'rasca') { this.rascar(); return; }
    if (id === 'cromos') { this.openSobre(); return; }
    this.dialog([['', M.soloCombate]]);
    return def;
  },

  bonobus() {
    const M = data.modos.mochila, Z = data.npcs.zones;
    const zones = Z.order.filter((z) => z !== state.zone);
    this.choose(['', M.bonobusDonde], zones, (z) => Z.names[z], (z) => {
      if (!spend(state, 'bonobus')) return;
      addMinutes(data.balance.estanco.bonobusMinutes);
      sfx.page();
      this.dialog([['', M.bonobusViaje]], () => this.travelTo(z));
    }, { no: true });
  },

  // aparecer en la acera de abajo de la calle de otra zona (cruza todas), lo más al centro posible
  travelTo(z) {
    const w = zoneWidth(this, z), y = streetRow(this, z) + 6;
    let x = Math.floor(w / 2);
    for (let d = 0; d < w; d++) {
      if (walkableIn(this, z, x + d, y)) { x += d; break; }
      if (walkableIn(this, z, x - d, y)) { x -= d; break; }
    }
    this.busy = true;
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      Object.assign(state, { zone: z, x, y, dir: 'down' });
      state.trail = state.rec.map(() => ({ x, y, dir: 'down' }));
      guardarNoche();
      this.scene.restart({ after: 'zone' });
    });
  },

  tabacoMapa() {
    const M = data.modos.mochila;
    const alv = this.npcs.find((n) => n.id === 'alvarito' && n.kind === 'rival');
    if (!alv || !this.isActiveRival('alvarito') || !near(alv, state, data.balance.estanco.tabacoCerca)) {
      this.dialog([['', M.tabacoNo]]);
      return;
    }
    spend(state, 'tabaco');
    state.tabacoAlvarito = true;
    guardarNoche();
    sfx.confirm();
    this.dialog([['', M.tabacoAlvarito]]);
  },

  // hablando con alguien de la calle con un mechero encima, te pide fuego él solo
  pideFuego(npc) {
    if (state.mode !== 'noche' || !(state.bag.mechero > 0) || state.final || npc.kind === 'rival') return;
    const quien = npc.lines?.[0]?.[0] || npc.nombre;
    this.dialog([[quien, data.estanco.mechero.pide]], (ci) => { if (ci === 0) this.mechero(npc, true); }, data.modos.mochila.mecheroDar, { cancelar: 1 });
  },

  // el mechero: alguien cerca pide fuego y te da algo a cambio
  mechero(de = null, pedido = false) {
    const M = data.modos.mochila, E = data.balance.estanco;
    const npc = de || this.npcs.filter((n) => n.sprite.visible && n.kind !== 'lobo' && near(n, state, E.mecheroCerca))
      .sort((a, b) => Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y))[0];
    const askerId = npc ? npc.id : state.rec[state.rec.length - 1];
    if (!askerId) { this.dialog([['', M.mecheroNadie]]); return; }
    const asker = npc && npc.lines?.[0]?.[0] ? npc.lines[0][0] : charName(askerId).toUpperCase();
    spend(state, 'mechero');
    const premios = [...data.estanco.mechero.premios];
    let p = premios[Math.floor(Math.random() * premios.length)];
    const josejaFree = this.isActiveRival('joseja');
    if (p === 'pistaJoseja' && !josejaFree) p = 'consejo';
    const pending = pendingMissions().filter((id) => data.rivals[id]);
    if (p === 'consejo' && !pending.length) p = 'plata15';
    let text;
    if (p === 'plata15') { state.plata += E.mecheroPlata; text = M.mecheroPlata; }
    else if (p === 'pistaJoseja') {
      const j = data.npcs.npcs.find((n) => n.id === 'joseja');
      text = fmt(M.mecheroJoseja, { x: j.spotNames[state.joseja.spot] });
    } else {
      // el próximo rival: el que esté más cerca en esta zona o, si no, el primero que falte
      const here = this.npcs.filter((n) => pending.includes(n.id)).sort((a, b) => Math.abs(a.x - state.x) - Math.abs(b.x - state.x));
      const rival = here[0]?.id || pending[0];
      const best = bestMove(data, [state.me, ...state.rec], rival);
      text = fmt(M.mecheroConsejo, { rival: charName(rival), move: `"${best.name}" de ${charName(best.who)}` });
    }
    guardarNoche();
    sfx.confirm();
    this.dialog([...(pedido ? [] : [[asker, data.estanco.mechero.pide]]), [asker, text]], () => this.refreshHud());
  },

  // rasca y gana: tarjeta con 3 casillas que se van rascando
  rascar() {
    if (!spend(state, 'rasca')) return;
    const res = rasca(data);
    this.busy = true;
    this.stopAnims();
    const cw = 180, ch = 74, x = (W - cw) / 2, y = Math.round(H / 2 - ch / 2 - 20);
    const g = this.add.graphics().setScrollFactor(0).setDepth(9700);
    g.fillStyle(0x14101e).fillRect(x - 2, y - 2, cw + 4, ch + 4);
    g.fillStyle(0xffcf3f).fillRect(x, y, cw, ch);
    g.fillStyle(0xd93b3b).fillRect(x, y, cw, 14);
    const objs = [g, addText(this, W / 2, y + 3, data.estanco.items.find((i) => i.id === 'rasca').name.toUpperCase(), '#ffffff').setOrigin(0.5, 0).setScrollFactor(0).setDepth(9701)];
    const sym = res.plata ? String(res.plata) : 'X';
    const cover = [];
    [0, 1, 2].forEach((i) => {
      const bx = x + 12 + i * 56, by = y + 22;
      g.fillStyle(0xf4ead5).fillRect(bx, by, 44, 30);
      // si toca, salen 3 iguales; si no, dos y una distinta
      const s = res.plata || i < 2 ? sym : '0';
      objs.push(addText(this, bx + 22, by + 11, s, res.plata ? '#2e8b3e' : '#8a3030').setOrigin(0.5, 0).setScrollFactor(0).setDepth(9701));
      const c = this.add.rectangle(bx, by, 44, 30, 0xa8b0bc).setOrigin(0).setScrollFactor(0).setDepth(9702);
      cover.push(c);
      objs.push(c);
    });
    objs.push(addText(this, W / 2, y + ch - 14, data.modos.mochila.rascando, COLORS.dark).setOrigin(0.5, 0).setScrollFactor(0).setDepth(9701));
    cover.forEach((c, i) => {
      this.tweens.add({
        targets: c, scaleX: 0, delay: 350 + i * 550, duration: 420,
        onStart: () => sfx.type(), onUpdate: () => { if (Math.random() < 0.3) sfx.type(); },
      });
    });
    this.time.delayedCall(350 + 3 * 550 + 300, () => {
      state.plata += res.plata;
      guardarNoche();
      if (res.plata >= 25) sfx.fanfare(); else sfx.page();
      this.refreshHud();
      this.busy = false;
      this.dialog([['', res.text]], () => objs.forEach((o) => o.destroy()));
    });
  },

  // sobre de cromos: 3 cartas que se dan la vuelta; NUEVO o REPE
  openSobre() {
    if (!spend(state, 'cromos')) return;
    const A = data.modos.album;
    const { got, completed } = openPack(data.balance.estanco.cromosPorSobre);
    if (got.some((c) => !c.nuevo)) pasa('cromos_repe');
    guardarNoche();
    this.busy = true;
    this.stopAnims();
    const cw = 72, ch = 96, gap = 10, x0 = (W - (cw * 3 + gap * 2)) / 2, y = Math.round(H / 2 - ch / 2 - 24);
    const objs = [this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setScrollFactor(0).setDepth(9690)];
    objs.push(addText(this, W / 2, y - 16, A.sobre, COLORS.acc).setOrigin(0.5, 0).setScrollFactor(0).setDepth(9701));
    got.forEach((c, i) => {
      const x = x0 + i * (cw + gap);
      const card = this.add.container(x + cw / 2, y + ch / 2).setScrollFactor(0).setDepth(9700).setScale(0, 1);
      const g = this.add.graphics();
      g.fillStyle(0x14101e).fillRect(-cw / 2 - 1, -ch / 2 - 1, cw + 2, ch + 2);
      g.fillStyle(c.nuevo ? 0xffcf3f : 0xb9a9e6).fillRect(-cw / 2, -ch / 2, cw, ch);
      g.fillStyle(0x2e8b3e).fillRect(-cw / 2 + 4, -ch / 2 + 4, cw - 8, 54);
      card.add(g);
      if (hasSprite(c.id)) card.add(this.add.sprite(0, -ch / 2 + 56, `${c.id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(1.5));
      else { const ig = this.add.graphics(); drawCromoIcon(ig, c.id, 0, -ch / 2 + 32); ig.setScale(1); card.add(ig); }
      const nm = addText(this, 0, ch / 2 - 34, cromoName(c.id), COLORS.dark).setOrigin(0.5, 0);
      if (nm.width > cw - 6) nm.setScale((cw - 6) / nm.width);
      card.add(nm);
      card.add(addText(this, 0, ch / 2 - 18, c.nuevo ? A.nuevo : A.repe, c.nuevo ? '#2e8b3e' : '#6b5f8a').setOrigin(0.5, 0));
      objs.push(card);
      this.tweens.add({ targets: card, scaleX: 1, delay: 250 + i * 450, duration: 260, onStart: () => sfx.page() });
    });
    this.time.delayedCall(250 + 3 * 450 + 400, () => {
      this.busy = false;
      const pages = [];
      if (completed) { sfx.fanfare(); pages.push(['', A.completo], ['', data.minijuegos.marzSecreto.desbloqueo]); }
      const nuevos = got.filter((c) => c.nuevo).length;
      pages.unshift(['', got.map((c) => `${cromoName(c.id)}${c.nuevo ? '' : ` (${A.repe})`}`).join(', ') + (nuevos ? '.' : `. ${A.todoRepes}`)]);
      this.dialog(pages, () => { objs.forEach((o) => o.destroy()); this.openPhone('bag'); }); // de vuelta a la MOCHILA
    });
  },

  // la quiniela sale en el chat antes de Las Rondas: +30 si aciertas
  quinielaPages() {
    if (!state.quiniela || state.quinielaDone) return [];
    state.quinielaDone = true;
    const M = data.modos.mochila;
    const r = quinielaResult();
    const win = r === state.quiniela;
    if (win) state.plata += data.balance.estanco.quinielaPremio;
    const text = fmt(win ? M.quinielaGana : M.quinielaPierde, { x: r });
    state.quinielaTxt = text; // y se dice en el chat del final (endNight)
    return [['', text]];
  },
};

export const _unused = Phaser;
