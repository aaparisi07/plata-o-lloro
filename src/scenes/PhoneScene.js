import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { state, clock, missionList, parseClock, addMinutes } from '../systems/state.js';
import { fmt } from '../systems/battle.js';
import { W, H, addText, drawCoin, fitText } from '../systems/dialog.js';
import { post } from '../systems/chat.js';
import { phoneRows } from '../systems/falla.js';
import { itemDef, usableOnMap } from '../systems/shop.js';
import { cromos, cromoName, owned, ownedCount, repes, hasSprite, drawCromoIcon } from '../systems/album.js';
import { save } from '../systems/save.js';
import { standFrame } from './BootScene.js';
import { vol, setVolume } from '../systems/audio.js';
import { modoCombates, setModoCombates } from '../systems/photos.js';

// El móvil: el grupo de WhatsApp como menú. Se abre con B en el mapa.
// Pestañas: CHAT (historial del grupo), EQUIPO (quién ha bajado y su Paciencia; A abre su chat privado), HORA
// y FALLA (las misiones de la falla: docs/misiones-falla.md).
// Con vote: la encuesta del final "¿A dónde vamos?" (docs/fase3.md, sección 3): eliges bar y cada amigo contesta.

const SI_NO = ['flecha', 'rapido']; // opciones de sí o no (save.prefs), encendidas si no se dice nada
const PW = 236, PX = (W - PW) / 2; // ancho y x del móvil
const TOP = 42; // zona de contenido: de TOP a BOTTOM (el alto de la pantalla se sabe al arrancar)
let BOTTOM = 167;
const WA = {
  bg: 0x0b141a, bar: 0x202c33, mine: 0x005c4b, theirs: 0x202c33, line: 0x2a3942,
  green: 0x00a884, ink: '#e9edef', grey: '#8696a0', greenTxt: '#25d366', red: '#ff6b6b',
};

// color del nombre de cada uno: el de su camiseta, aclarado para que se lea sobre fondo oscuro
function nameColor(id) {
  const look = data.characters.characters[id]?.look;
  if (!look) return WA.grey;
  const c = Phaser.Display.Color.HexStringToColor(look.shirt);
  const mix = (v) => Math.round(v + (255 - v) * 0.45);
  return Phaser.Display.Color.RGBToString(mix(c.red), mix(c.green), mix(c.blue));
}

export default class PhoneScene extends Phaser.Scene {
  constructor() { super('Phone'); }

  init({ onClose, onUse, vote, tab }) {
    this.onClose = onClose;
    this.onUse = onUse;
    this.bagSel = 0;
    this.albumSel = 0;
    this.bagMsg = null;
    this.seguro = false; // esperar, ya tarde y con gente por bajar, se pregunta dos veces
    this.pideTab = tab;
    this.vote = vote ? { phase: 'poll', sel: 0, onPick: vote.onPick, queue: [] } : null;
    this.tab = 0;
    this.scroll = 0;
    this.stickBottom = undefined;
    this.row = 0;
    this.privateId = null;
    this.nuevos = state.unread; // los que no habías leído al abrir el móvil: el chat se abre por el primero
    this.rapido = 0; // cuánto llevas manteniendo ▲ o ▼
  }

  create() {
    BOTTOM = H - 13;
    const ui = data.chat.ui;
    this.ui = ui;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0);
    const g = this.add.graphics();
    g.fillStyle(0x14101e).fillRoundedRect(PX - 4, 0, PW + 8, H, 8);
    g.fillStyle(WA.bg).fillRect(PX, 2, PW, H - 2);
    g.fillStyle(WA.bar).fillRect(PX, 2, PW, 38);
    // barra de estado y cabecera
    this.clockText = addText(this, PX + 6, 5, clock(), WA.ink);
    // la plata en la barra de estado (LA NOCHE)
    if (state.mode === 'noche') {
      drawCoin(this.add.graphics(), PX + 56, 5);
      this.plataText = addText(this, PX + 66, 5, String(state.plata), WA.ink);
    }
    addText(this, PX + PW - 6, 5, '▮▮▮', WA.ink).setOrigin(1, 0);
    this.titleText = addText(this, PX + 6, 15, '', WA.ink);
    this.subText = addText(this, PX + PW - 6, 15, '', WA.grey).setOrigin(1, 0);
    // pestañas
    // LA NOCHE: CHAT EQUIPO HORA MOCHILA ÁLBUM; en los minijuegos del mapa, la pestaña de la falla
    const M = data.modos;
    const label = { chat: ui.tabs[0], team: ui.tabs[1], hour: ui.tabs[2], bag: M.mochila.tab, album: M.album.tab, falla: data.falla.juego.movil.tab, sound: '', como: '' };
    this.tabIds = state.mode === 'noche' ? ['chat', 'team', 'hour', 'bag', 'album', 'sound', 'como'] : ['chat', 'team', 'falla', 'sound', 'como'];
    this.soundRow = 0;
    this.soundEdit = false;
    this.tab = Math.max(0, this.tabIds.indexOf(this.pideTab));
    this.tabs = this.tabIds.map((id) => label[id]);
    this.tabTexts = this.tabs.map((t) => addText(this, 0, 27, t, WA.grey).setOrigin(0.5, 0).setVisible(false));
    // cada pestaña ocupa lo que su texto más un hueco igual para todas
    // (SONIDO es el altavoz de la barra de estado y CÓMO SE JUEGA el "?": no ocupan sitio en la fila)
    const nTxt = this.tabIds.filter((id) => !['sound', 'como'].includes(id)).length;
    const gap = (PW - this.tabTexts.reduce((a, t) => a + t.width, 0)) / nTxt;
    let tx = PX;
    this.speakerAt = PX + PW - 60;
    this.comoT = addText(this, PX + PW - 38, 5, '?', WA.ink).setOrigin(0.5, 0);
    this.tabSlots = this.tabTexts.map((t, i) => {
      if (this.tabIds[i] === 'sound') return { x: this.speakerAt - 7, w: 14, y: 14 };
      if (this.tabIds[i] === 'como') return { x: PX + PW - 45, w: 14, y: 14 };
      const sl = { x: tx, w: t.width + gap }; t.x = Math.round(tx + sl.w / 2); tx += sl.w; return sl;
    });
    this.speaker = this.add.graphics();
    this.tabLine = this.add.graphics();
    // contenido con máscara para poder hacer scroll
    this.content = this.add.container(0, 0);
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff).fillRect(PX, TOP, PW, BOTTOM - TOP);
    this.content.setMask(maskShape.createGeometryMask());
    this.help = addText(this, W / 2, H - 11, '', WA.grey).setOrigin(0.5, 0);
    // botón de ir al final del chat (se toca, o A)
    this.alFinal = { x: PX + PW - 28, y: BOTTOM - 28, w: 24, h: 24, g: this.add.graphics() };
    this.render();
    sfx.confirm();
  }

  // ---------- pintar ----------

  render() {
    this.content.removeAll(true);
    this.alFinal.g.clear();
    const ui = this.ui;
    const priv = this.privateId;
    this.titleText.setText(priv ? charName(priv) : data.chat.group);
    this.subText.setText(priv ? '' : fmt(ui.members, { n: state.rec.length, total: missionList().length }));
    this.tabTexts.forEach((t, i) => t.setVisible(!priv).setColor(i === this.tab ? WA.greenTxt : WA.grey));
    this.drawSpeaker(!priv && !this.vote);
    this.comoT.setVisible(!priv && !this.vote).setColor(this.tabIds[this.tab] === 'como' ? WA.greenTxt : WA.ink);
    this.tabLine.clear();
    if (!priv) {
      const sl = this.tabSlots[this.tab];
      this.tabLine.fillStyle(WA.green).fillRect(sl.x + 3, sl.y ?? 37, sl.w - 6, 2);
    } else {
      this.subText.setText('');
    }
    if (this.vote) { this.renderVote(); return; }
    if (priv === state.me) { this.renderFicha(); this.help.setText(ui.helpFicha); return; }
    if (priv) { this.renderBubbles(this.privateMessages(priv)); this.help.setText(ui.helpPrivate); return; }
    const id = this.tabIds[this.tab];
    if (id === 'chat') { state.unread = 0; this.renderBubbles(state.chat, this.nuevos); this.help.setText(ui.helpChat); }
    if (id === 'team') { this.renderTeam(); this.help.setText(ui.helpTeam); }
    if (id === 'hour') { this.renderHour(); this.help.setText(this.canWait() ? ui.helpHour : ui.help); }
    if (id === 'falla') { this.renderFalla(); this.help.setText(ui.help); }
    if (id === 'bag') this.renderBag();
    if (id === 'album') this.renderAlbum();
    if (id === 'sound') this.renderSound();
    if (id === 'como') this.renderComo();
  }

  // tu ficha: el especial, los piques y la manía (lo mismo que al elegirte)
  renderFicha() {
    const T = data.texts.select, id = state.me;
    this.inicios = null;
    this.maxScroll = 0;
    this.content.y = 0;
    const s = this.add.sprite(W / 2, TOP + 56, `${id}_mapa`, standFrame('down')).setOrigin(0.5, 1).setScale(1.5);
    this.content.add(s);
    let y = TOP + 66;
    [data.characters.characters[id].specialDesc, T.piques, T.mania + (data.especiales.personajes[id]?.mania || '')].forEach((txt) => {
      const t = addText(this, PX + 10, y, txt, WA.ink).setWordWrapWidth(PW - 20, true).setLineSpacing(2);
      this.content.add(t);
      y += t.height + 8;
    });
  }

  // CÓMO SE JUEGA: A vuelve a abrir las páginas
  renderComo() {
    const C = data.ayuda.movil;
    this.content.y = 0;
    this.contentH = 0;
    this.content.add(addText(this, W / 2, TOP + 24, C.titulo, WA.greenTxt).setOrigin(0.5, 0));
    this.content.add(addText(this, W / 2, TOP + 44, C.texto, WA.ink).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(PW - 24, true));
    const g = this.add.graphics().fillStyle(WA.green).fillRoundedRect(PX + 30, TOP + 86, PW - 60, 20, 4);
    this.content.add([g, addText(this, W / 2, TOP + 92, C.boton, WA.ink).setOrigin(0.5, 0)]);
    this.help.setText(C.ayuda);
  }

  drawSpeaker(show) {
    const g = this.speaker.clear();
    if (!show || !this.tabIds.includes('sound')) return;
    const on = this.tabIds[this.tab] === 'sound';
    const c = on ? 0x25d366 : 0xe9edef, x = Math.round(this.speakerAt) - 5, y = 5;
    g.fillStyle(c).fillRect(x, y + 2, 3, 4).fillTriangle(x + 2, y + 4, x + 6, y, x + 6, y + 8);
    g.fillRect(x + 8, y + 2, 1, 4).fillRect(x + 10, y + 1, 1, 6);
  }

  // ---------- SONIDO: volumen de música y de efectos (systems/audio.js, guardado) ----------

  renderSound() {
    const U = data.audio.ui;
    const rows = [['musica', U.musica], ['efectos', U.efectos]];
    const g = this.add.graphics();
    this.content.add(g);
    this.content.add(addText(this, PX + 12, TOP + 5, U.tab, WA.grey));
    rows.forEach(([k, name], i) => {
      const y = TOP + 22 + i * 30;
      const on = this.soundRow === i;
      g.fillStyle(on ? WA.line : WA.theirs).fillRoundedRect(PX + 6, y - 4, PW - 12, 26, 3);
      this.content.add(addText(this, PX + 12, y, (on ? '▶ ' : '  ') + name, on ? WA.greenTxt : WA.ink));
      this.content.add(addText(this, PX + PW - 12, y, `${Math.round(vol[k] * 100)}%`, WA.ink).setOrigin(1, 0));
      // la barra: 10 rayas
      const bx = PX + 20, by = y + 12, n = Math.round(vol[k] * 10);
      for (let s = 0; s < 10; s++) {
        g.fillStyle(s < n ? (on && this.soundEdit ? 0x25d366 : WA.green) : 0x3b4a54).fillRect(bx + s * 18, by, 15, 5);
      }
      if (on && this.soundEdit) {
        this.content.add(addText(this, bx - 10, by - 2, '◀', WA.greenTxt));
        this.content.add(addText(this, bx + 182, by - 2, '▶', WA.greenTxt));
      }
    });
    // Combates: Fotos / Dibujos
    const y = TOP + 22 + 2 * 30;
    const on = this.soundRow === 2;
    g.fillStyle(on ? WA.line : WA.theirs).fillRoundedRect(PX + 6, y - 4, PW - 12, 26, 3);
    this.content.add(addText(this, PX + 12, y, (on ? '▶ ' : '  ') + U.combates, on ? WA.greenTxt : WA.ink));
    const fotos = modoCombates() === 'fotos';
    [[U.fotos, fotos], [U.dibujos, !fotos]].forEach(([t, sel], j) => {
      const x = PX + 20 + j * 92;
      g.fillStyle(sel ? WA.green : 0x3b4a54).fillRoundedRect(x, y + 11, 84, 10, 3);
      this.content.add(addText(this, x + 42, y + 10, t, sel ? WA.ink : WA.grey).setOrigin(0.5, 0));
    });
    // Sí / No: flecha del mapa hacia los amigos y texto rápido en los combates
    SI_NO.forEach((pref, i) => {
      const y3 = y + 30 * (i + 1), on3 = this.soundRow === 3 + i, si = save.prefs[pref] !== false;
      g.fillStyle(on3 ? WA.line : WA.theirs).fillRoundedRect(PX + 6, y3 - 4, PW - 12, 26, 3);
      this.content.add(addText(this, PX + 12, y3, (on3 ? '▶ ' : '  ') + U[pref], on3 ? WA.greenTxt : WA.ink));
      [[U.si, si], [U.no, !si]].forEach(([t, sel], j) => {
        const x = PX + 20 + j * 92;
        g.fillStyle(sel ? WA.green : 0x3b4a54).fillRoundedRect(x, y3 + 11, 84, 10, 3);
        this.content.add(addText(this, x + 42, y3 + 10, t, sel ? WA.ink : WA.grey).setOrigin(0.5, 0));
      });
    });
    this.help.setText(this.soundEdit ? U.ayudaEdit : this.soundRow >= 2 ? U.ayudaCombates : U.ayuda);
  }

  // true si se ha quedado con la tecla
  soundKeys() {
    if (this.soundEdit) {
      const k = this.soundRow === 1 ? 'efectos' : 'musica';
      if (input.dir === 'left' || input.dir === 'right') {
        setVolume(k, vol[k] + (input.dir === 'right' ? 0.1 : -0.1));
        sfx.cursor();
        this.render();
      } else if (input.a || input.b) {
        this.soundEdit = false;
        sfx.confirm();
        input.consume();
        this.render();
      }
      return true;
    }
    const N = 3 + SI_NO.length;
    if (input.dir === 'up' || input.dir === 'down') { this.soundRow = (this.soundRow + (input.dir === 'down' ? 1 : N - 1)) % N; sfx.cursor(); this.render(); return true; }
    if (input.a && this.soundRow >= 3) { const k = SI_NO[this.soundRow - 3]; save.pref(k, save.prefs[k] === false); sfx.confirm(); input.consume(); this.render(); return true; }
    if (input.a && this.soundRow === 2) { setModoCombates(modoCombates() === 'fotos' ? 'dibujos' : 'fotos'); sfx.confirm(); input.consume(); this.render(); return true; }
    if (input.a) { this.soundEdit = true; sfx.confirm(); input.consume(); this.render(); return true; }
    return false;
  }

  // ---------- la encuesta del final ----------

  renderVote() {
    const F = data.missions.main.final;
    const v = this.vote;
    this.tabTexts.forEach((t) => t.setVisible(false));
    this.tabLine.clear();
    if (v.phase !== 'poll') {
      this.renderBubbles(state.chat);
      this.help.setText(v.queue.length ? '' : F.voteNext);
      return;
    }
    this.subText.setText('');
    const g = this.add.graphics();
    g.fillStyle(WA.theirs).fillRoundedRect(PX + 6, TOP + 2, PW - 12, BOTTOM - TOP - 2, 3);
    this.content.add(g);
    this.content.add(addText(this, PX + 12, TOP + 6, F.voteTitle, WA.ink));
    F.bars.forEach((b, i) => {
      const y = TOP + 20 + i * 13;
      const on = i === v.sel;
      const r = this.add.graphics();
      if (on) r.fillStyle(WA.line).fillRect(PX + 8, y - 2, PW - 16, 12);
      r.lineStyle(1, on ? WA.green : 0x8696a0).strokeCircle(PX + 17, y + 3, 4);
      if (on) r.fillStyle(WA.green).fillCircle(PX + 17, y + 3, 2);
      this.content.add(r);
      this.content.add(addText(this, PX + 26, y - 1, b.name, on ? WA.greenTxt : WA.ink));
    });
    this.content.y = 0;
    this.help.setText(F.voteHelp);
  }

  pickBar() {
    const F = data.missions.main.final;
    const v = this.vote;
    const bar = F.bars[v.sel];
    v.bar = bar;
    v.phase = 'lines';
    post(state.me, fmt(F.voted, { me: charName(state.me), bar: bar.name }));
    // cada amigo reclutado suelta su frase sobre el bar
    v.queue = state.rec.map((id) => [id, F.lines[bar.id]?.[id]]).filter(([, t]) => t);
    sfx.confirm();
    this.stickBottom = undefined;
    this.render();
    this.time.addEvent({
      delay: 650,
      repeat: Math.max(0, v.queue.length - 1),
      callback: () => {
        const [id, text] = v.queue.shift() || [];
        if (id) { post(id, text); sfx.notif(); }
        this.render();
      },
    });
  }

  updateVote() {
    const v = this.vote;
    const n = data.missions.main.final.bars.length;
    if (v.phase === 'poll') {
      if (input.dir === 'up' || input.dir === 'down') {
        v.sel = (v.sel + (input.dir === 'down' ? 1 : n - 1)) % n;
        sfx.cursor();
        this.render();
      }
      if (input.a) this.pickBar();
      return;
    }
    if (v.queue.length) return;
    this.scrollChat();
    if (input.a) {
      input.consume();
      sfx.confirm();
      const { onPick, bar } = v;
      this.scene.stop();
      onPick(bar);
    }
  }

  privateMessages(id) {
    const lines = data.chat.privates[id] || [];
    return lines.map(([from, text]) => ({ from: from === 'me' ? state.me : from, text, system: from === '' }));
  }

  // burbujas de chat: las tuyas a la derecha en verde, las de los demás a la izquierda con su nombre
  // nuevos: cuántos había sin leer (se empieza por el primero, con un letrero encima)
  renderBubbles(msgs, nuevos = 0) {
    const maxW = PW - 56;
    let y = TOP + 4;
    this.inicios = []; // dónde empieza cada mensaje, para no dejar ninguno cortado arriba
    let primero = -1;
    for (let i = msgs.length - 1, n = nuevos; i >= 0 && n > 0; i--) if (msgs[i].from !== state.me) { primero = i; n--; }
    this.aNuevos = null;
    if (!msgs.length) {
      this.content.add(addText(this, W / 2, y + 30, this.ui.empty, WA.grey).setOrigin(0.5, 0).setWordWrapWidth(PW - 20));
    }
    msgs.forEach((m, i) => {
      this.inicios.push(y - TOP - 4);
      if (i === primero) {
        this.aNuevos = y - TOP - 4;
        const t = addText(this, W / 2, y + 3, fmt(this.ui.nuevos, { n: nuevos }), WA.greenTxt).setOrigin(0.5, 0);
        this.content.add([this.add.graphics().fillStyle(WA.theirs).fillRoundedRect(PX + 6, y, PW - 12, 13, 3), t]);
        y += 17;
      }
      if (m.system) {
        // el doble check azul se dibuja: la fuente pixelada no lo tiene
        const seen = m.text.startsWith('✓✓');
        const t = addText(this, W / 2 + (seen ? 8 : 0), y + 3, seen ? m.text.slice(2).trim() : m.text, WA.grey).setOrigin(0.5, 0);
        this.content.add(t);
        if (seen) {
          const k = this.add.graphics().lineStyle(1.5, 0x53bdeb);
          const x0 = t.x - t.width / 2 - 16, y0 = y + 7;
          [0, 5].forEach((dx) => k.lineBetween(x0 + dx, y0 + 2, x0 + dx + 2, y0 + 4).lineBetween(x0 + dx + 2, y0 + 4, x0 + dx + 6, y0 - 1));
          this.content.add(k);
        }
        y += 16;
        return;
      }
      const mine = m.from === state.me;
      const body = addText(this, 0, 0, m.text, WA.ink).setWordWrapWidth(maxW, true);
      const name = mine ? null : addText(this, 0, 0, charName(m.from), nameColor(m.from));
      const time = m.t ? addText(this, 0, 0, m.t, WA.grey) : null;
      const innerW = Math.max(body.width, name ? name.width + (time ? time.displayWidth + 6 : 0) : 0, time && mine ? time.displayWidth : 0);
      const bh = (name ? 11 : 0) + body.height + (mine && time ? 9 : 0) + 6;
      const bw = innerW + 10;
      const bx = mine ? PX + PW - 6 - bw : PX + 6;
      const g = this.add.graphics();
      g.fillStyle(mine ? WA.mine : WA.theirs).fillRoundedRect(bx, y, bw, bh, 3);
      this.content.add(g);
      let ty = y + 4;
      if (name) {
        name.setPosition(bx + 5, ty); this.content.add(name);
        if (time) { time.setPosition(bx + bw - 5, ty + 1).setOrigin(1, 0); this.content.add(time); }
        ty += 11;
      }
      body.setPosition(bx + 5, ty); this.content.add(body);
      if (mine && time) { time.setPosition(bx + bw - 5, ty + body.height + 1).setOrigin(1, 0); this.content.add(time); }
      y += bh + 4;
    });
    this.contentH = y - TOP;
    this.clampScroll(true);
    if (this.aNuevos != null && this.stickBottom !== false) { this.scroll = Math.min(this.maxScroll, this.aNuevos); this.content.y = -this.scroll; }
    this.pintaFinal();
  }

  // el botón de ir al final, solo si queda algo por debajo
  pintaFinal() {
    const b = this.alFinal, g = b.g.clear();
    b.on = !this.vote && !!this.inicios && this.scroll < (this.maxScroll || 0);
    if (!b.on) return;
    g.fillStyle(0x14101e).fillCircle(b.x + 12, b.y + 12, 12).fillStyle(WA.green).fillCircle(b.x + 12, b.y + 12, 11);
    g.fillStyle(0xe9edef).fillTriangle(b.x + 6, b.y + 8, b.x + 18, b.y + 8, b.x + 12, b.y + 14).fillRect(b.x + 6, b.y + 16, 12, 2);
  }

  teamRows() {
    const rows = [{ head: this.ui.inGroup }];
    state.team.forEach((m) => rows.push({ id: m.id, hp: m.hp, me: m.id === state.me }));
    const pend = missionList().filter((id) => !state.done[id]);
    if (pend.length) {
      rows.push({ head: this.ui.pending });
      pend.forEach((id) => rows.push({ id, pending: true }));
    }
    return rows;
  }

  renderTeam() {
    const rows = this.teamRows();
    this.selectable = rows.map((r, i) => (r.id ? i : -1)).filter((i) => i >= 0);
    this.row = Phaser.Math.Clamp(this.row, 0, this.selectable.length - 1);
    const selRow = this.selectable[this.row];
    const max = data.balance.maxHp;
    let y = TOP + 4;
    let selY = y;
    rows.forEach((r, i) => {
      if (r.head) {
        this.content.add(addText(this, PX + 8, y + 2, r.head, WA.greenTxt));
        y += 13;
        return;
      }
      const on = i === selRow;
      if (on) selY = y;
      const g = this.add.graphics();
      if (on) g.fillStyle(WA.line).fillRect(PX + 2, y - 1, PW - 4, 13);
      // avatar: círculo con el color de su camiseta
      const look = data.characters.characters[r.id]?.look || data.npcs.looks[r.id];
      const col = look ? Phaser.Display.Color.HexStringToColor(look.shirt).color : 0x888888;
      g.fillStyle(col).fillCircle(PX + 13, y + 5, 5);
      this.content.add(g);
      const label = charName(r.id) + (r.me ? ` (${this.ui.you})` : '');
      this.content.add(addText(this, PX + 22, y + 1, label, on ? WA.greenTxt : WA.ink));
      if (!r.pending) {
        const bx = PX + PW - 82, frac = r.hp / max;
        const bar = this.add.graphics();
        bar.fillStyle(0x111b21).fillRect(bx, y + 3, 46, 5);
        bar.fillStyle(frac > 0.5 ? 0x25d366 : frac > 0.2 ? 0xffc83d : 0xff5a5a).fillRect(bx, y + 3, Math.round(46 * frac), 5);
        this.content.add(bar);
        this.content.add(addText(this, PX + PW - 8, y + 1, String(r.hp), WA.grey).setOrigin(1, 0));
      }
      y += 13;
    });
    this.contentH = y - TOP;
    // que la fila elegida quede a la vista
    const viewH = BOTTOM - TOP;
    if (selY - this.scroll - TOP > viewH - 16) this.scroll = selY - TOP - viewH + 16;
    if (selY - this.scroll < TOP + 4) this.scroll = selY - TOP - 4;
    this.clampScroll(false);
  }

  // esperar un rato sin dar vueltas (el reloj, si no, solo corre al andar, en los combates y en los minijuegos)
  canWait() { return !state.final && state.time < parseClock(data.missions.main.end); }

  faltan() { return missionList().filter((id) => !state.done[id]).length; }

  wait() {
    if (!this.canWait()) { sfx.bump(); return; }
    // a última hora y con gente por bajar, se pregunta antes
    if (!this.seguro && state.time >= parseClock(data.balance.esperarConfirma) && this.faltan()) { this.seguro = true; sfx.page(); this.render(); return; }
    this.seguro = false;
    addMinutes(Math.min(data.balance.esperarMinutos, parseClock(data.missions.main.end) - state.time));
    sfx.page();
    this.waited = true;
    this.render();
  }

  renderHour() {
    const ui = this.ui;
    const end = parseClock(data.missions.main.end);
    const start = parseClock(data.missions.main.start);
    const left = Math.max(0, end - state.time);
    const late = left <= 30;
    const cx = W / 2;
    this.content.add(addText(this, cx, TOP + 10, clock(), late ? WA.red : WA.ink, 16).setOrigin(0.5, 0));
    const msg = left === 0 ? ui.over : left < 60 ? fmt(ui.leftShort, { m: left }) : fmt(ui.left, { h: Math.floor(left / 60), m: left % 60 });
    this.content.add(addText(this, cx, TOP + 34, msg, late ? WA.red : WA.grey).setOrigin(0.5, 0).setWordWrapWidth(PW - 20).setAlign('center'));
    // barra de la noche: de las 21:00 a las 02:00
    const g = this.add.graphics();
    const bx = PX + 16, bw = PW - 32, frac = Phaser.Math.Clamp((state.time - start) / (end - start), 0, 1);
    g.fillStyle(0x111b21).fillRect(bx, TOP + 60, bw, 6);
    g.fillStyle(late ? 0xff5a5a : WA.green).fillRect(bx, TOP + 60, Math.round(bw * frac), 6);
    this.content.add(g);
    this.content.add(addText(this, bx, TOP + 69, data.missions.main.start, WA.grey));
    this.content.add(addText(this, bx + bw, TOP + 69, data.missions.main.end, WA.grey).setOrigin(1, 0));
    // pistas de quién falta por salir
    const hints = [];
    const waiting = data.npcs.npcs.filter((n) => n.from && state.time < parseClock(n.from) && missionList().includes(n.id) && !state.done[n.id]);
    if (waiting.length) hints.push(fmt(ui.nextLate, { who: waiting.map((n) => charName(n.id)).join(', '), at: waiting[0].from }));
    if (!state.javi.appeared && missionList().includes('javi') && !state.done.javi) hints.push(ui.nextJavi);
    let y = TOP + 84;
    hints.forEach((h) => {
      const t = addText(this, cx, y, h, WA.grey).setOrigin(0.5, 0).setWordWrapWidth(PW - 20).setAlign('center');
      this.content.add(t);
      y += t.height + 6;
    });
    if (this.canWait()) {
      y += 4;
      if (this.seguro) {
        const t = addText(this, cx, y, fmt(ui.waitSure, { n: this.faltan() }), WA.red).setOrigin(0.5, 0).setWordWrapWidth(PW - 20, true).setAlign('center');
        this.content.add(t);
        y += t.height + 6;
      }
      const b = this.add.graphics().fillStyle(this.seguro ? 0xb23a3a : WA.green).fillRoundedRect(PX + 30, y, PW - 60, 20, 4);
      this.content.add([b, addText(this, cx, y + 6, fmt(this.seguro ? ui.waitYes : ui.wait, { m: data.balance.esperarMinutos }), WA.ink).setOrigin(0.5, 0)]);
    }
    this.contentH = 0;
    this.scroll = 0;
    this.content.y = 0;
  }

  // Misiones falla: estado de cada misión y la lista de cosas (con la pista de Erika debajo de lo que falta)
  renderFalla() {
    let y = TOP + 4;
    phoneRows(state, data, charName).forEach((r) => {
      if (r.head !== undefined) {
        if (r.head) this.content.add(addText(this, PX + 8, y + 2, r.head, WA.greenTxt));
        y += r.head ? 14 : 6;
        return;
      }
      if (r.check !== undefined) {
        const g = this.add.graphics();
        g.lineStyle(1, r.done ? WA.green : 0x8696a0).strokeRect(PX + 9, y + 1, 7, 7);
        if (r.done) g.lineStyle(1.5, WA.green).lineBetween(PX + 10, y + 4, PX + 12, y + 7).lineBetween(PX + 12, y + 7, PX + 16, y);
        this.content.add(g);
        this.content.add(addText(this, PX + 21, y, r.check, r.done ? WA.grey : WA.ink));
        y += 11;
        return;
      }
      const t = addText(this, PX + (r.hint ? 21 : 9), y, r.text, WA.grey).setWordWrapWidth(PW - (r.hint ? 28 : 16), true);
      if (!r.hint) t.setColor(WA.ink);
      this.content.add(t);
      y += t.height + (r.hint ? 4 : 6);
    });
    this.contentH = y - TOP;
    this.clampScroll(false);
  }

  // MOCHILA: lo que has comprado en el estanco; abajo, qué hace. A usa los de mapa.
  // la quiniela sale también, pendiente hasta el final de la noche
  bagIds() { return data.estanco.items.map((i) => i.id).filter((id) => state.bag[id] > 0 || (id === 'quiniela' && state.quiniela && !state.quinielaDone)); }

  renderBag() {
    const M = data.modos.mochila;
    const ids = this.bagIds();
    this.content.y = 0;
    this.contentH = 0;
    this.help.setText(M.ayuda);
    if (!ids.length) {
      this.content.add(addText(this, W / 2, TOP + 30, M.vacia, WA.grey).setOrigin(0.5, 0).setWordWrapWidth(PW - 24).setAlign('center'));
      return;
    }
    this.bagSel = Phaser.Math.Clamp(this.bagSel, 0, ids.length - 1);
    // el hueco de abajo, para la descripción más larga de lo que llevas (o el aviso)
    const probe = addText(this, 0, 0, '').setWordWrapWidth(PW - 16, true);
    const need = Math.max(...ids.map((id) => probe.getWrappedText(itemDef(data, id).info).length), probe.getWrappedText(M.soloCombate).length, probe.getWrappedText(M.quinielaEspera).length);
    probe.destroy();
    const rowH = 12, infoH = need * 10 + 6;
    const vis = Math.max(3, Math.floor((BOTTOM - TOP - infoH - 6) / rowH));
    const first = Phaser.Math.Clamp(this.bagSel - Math.floor(vis / 2), 0, Math.max(0, ids.length - vis));
    ids.slice(first, first + vis).forEach((id, k) => {
      const i = first + k, y = TOP + 4 + k * rowH, on = i === this.bagSel;
      const def = itemDef(data, id);
      if (on) { const g = this.add.graphics().fillStyle(WA.line).fillRect(PX + 2, y - 1, PW - 4, rowH); this.content.add(g); }
      this.content.add(fitText(addText(this, PX + 4, y + 1, id === 'quiniela' ? fmt(M.quinielaFila, { x: state.quiniela }) : def.name, on ? WA.greenTxt : usableOnMap(def) ? WA.ink : WA.grey), PW - (id === 'quiniela' ? 78 : 28)));
      this.content.add(addText(this, PX + PW - 4, y + 1, id === 'quiniela' ? M.pendiente : `x${state.bag[id]}`, WA.grey).setOrigin(1, 0));
    });
    const def = itemDef(data, ids[this.bagSel]);
    const iy = BOTTOM - infoH;
    this.content.add(this.add.graphics().fillStyle(WA.line).fillRect(PX + 6, iy - 3, PW - 12, 1));
    const t = addText(this, PX + 8, iy, this.bagMsg || def.info, this.bagMsg ? WA.red : WA.grey).setWordWrapWidth(PW - 16, true).setLineSpacing(2);
    this.content.add(t);
  }

  // ÁLBUM: 20 huecos en 5×4, grises los que faltan; abajo, el nombre y la posición del marcado
  renderAlbum() {
    const A = data.modos.album;
    const list = cromos();
    this.content.y = 0;
    this.contentH = 0;
    this.help.setText(A.ayuda);
    const viewH = BOTTOM - TOP;
    const sw = 44, sh = Math.min(48, Math.floor((viewH - 34) / 4)), x0 = PX + (PW - sw * 5) / 2, y0 = TOP + 3;
    list.forEach((c, i) => {
      const x = x0 + (i % 5) * sw, y = y0 + Math.floor(i / 5) * sh;
      const have = owned(c.id), on = i === this.albumSel;
      const g = this.add.graphics();
      g.fillStyle(on ? WA.green : 0x2a3942).fillRect(x + 1, y + 1, sw - 2, sh - 2);
      g.fillStyle(have ? 0x2e5a3a : 0x161e24).fillRect(x + 2, y + 2, sw - 4, sh - 4);
      this.content.add(g);
      if (hasSprite(c.id)) {
        const sp = this.add.sprite(x + sw / 2, y + sh - 3, `${c.id}_mapa`, standFrame('down')).setOrigin(0.5, 1);
        if (!have) sp.setTintFill(0x3a3550);
        this.content.add(sp);
      } else {
        const ig = this.add.graphics();
        drawCromoIcon(ig, c.id, x + sw / 2, y + sh / 2, !have);
        this.content.add(ig);
      }
      const n = save.album[c.id] || 0;
      if (n > 1) this.content.add(addText(this, x + sw - 3, y + 3, `x${n}`, WA.ink).setOrigin(1, 0));
    });
    const c = list[this.albumSel];
    const iy = y0 + sh * 4 + 3;
    this.content.add(addText(this, PX + 8, iy, owned(c.id) ? cromoName(c.id) : '???', owned(c.id) ? WA.greenTxt : WA.grey));
    this.content.add(addText(this, PX + PW - 8, iy, fmt(A.cuenta, { n: ownedCount(), t: list.length }), WA.ink).setOrigin(1, 0));
    const pos = owned(c.id) ? c.pos : A.falta;
    const t = addText(this, PX + 8, iy + 11, pos, WA.grey).setWordWrapWidth(PW - 16, true);
    this.content.add(t);
    if (repes()) this.content.add(addText(this, PX + PW - 8, iy + 11, fmt(A.repes, { n: repes() }), WA.grey).setOrigin(1, 0).setVisible(t.height < 12));
  }

  // en el álbum, ◀ ▶ mueven por la rejilla y solo cambian de pestaña desde los bordes
  albumKeys() {
    const n = cromos().length, s0 = this.albumSel, d = input.dir;
    if (!d) return false;
    const col = s0 % 5;
    if ((d === 'left' && col === 0) || (d === 'right' && col === 4)) return false;
    if (d === 'left') this.albumSel--;
    if (d === 'right') this.albumSel++;
    if (d === 'up') this.albumSel = (s0 + n - 5) % n;
    if (d === 'down') this.albumSel = (s0 + 5) % n;
    sfx.cursor();
    this.render();
    return true;
  }

  updateExtra(tab) {
    if (tab !== 'bag') return;
    const ids = this.bagIds();
    if (!ids.length) return;
    if (input.dir === 'up' || input.dir === 'down') {
      this.bagSel = (this.bagSel + (input.dir === 'down' ? 1 : ids.length - 1)) % ids.length;
      this.bagMsg = null;
      sfx.cursor();
      this.render();
    }
    if (!input.a) return;
    const id = ids[this.bagSel];
    if (!usableOnMap(itemDef(data, id)) || !this.onUse) {
      sfx.bump();
      this.bagMsg = id === 'quiniela' ? data.modos.mochila.quinielaEspera : data.modos.mochila.soloCombate;
      this.render();
      return;
    }
    sfx.confirm();
    input.consume();
    const cb = this.onUse;
    this.scene.stop();
    cb(id);
  }

  clampScroll(toBottom) {
    const viewH = BOTTOM - TOP;
    let maxScroll = Math.max(0, this.contentH - viewH + 4);
    // en los chats, el final empieza en un mensaje entero (queda un hueco abajo, no uno cortado arriba)
    if (toBottom === true) maxScroll = maxScroll && (this.inicios.find((s) => s >= maxScroll) ?? maxScroll);
    if (toBottom === true && this.stickBottom !== false) this.scroll = maxScroll;
    this.scroll = Phaser.Math.Clamp(this.scroll, 0, maxScroll);
    this.maxScroll = maxScroll;
    this.content.y = -Math.round(this.scroll);
  }

  // ---------- controles ----------

  close() {
    sfx.cursor();
    input.consume();
    const cb = this.onClose;
    this.scene.stop();
    if (cb) cb();
  }

  update(_, delta) {
    this.dt = delta;
    if (this.scene.isActive('Como')) return;
    this.clockText.setText(clock());
    this.plataText?.setText(String(state.plata));
    if (this.vote) { this.updateVote(); return; }
    if (this.privateId) {
      if (input.b) { this.privateId = null; this.stickBottom = undefined; sfx.cursor(); input.consume(); this.render(); return; }
      this.teclasChat();
      return;
    }
    if (this.tabIds[this.tab] === 'sound' && this.soundKeys()) return;
    if (input.b) { this.close(); return; }
    if (this.tabIds[this.tab] === 'album' && this.albumKeys()) return;
    if (input.dir === 'left' || input.dir === 'right') {
      const n = this.tabs.length;
      this.tab = (this.tab + (input.dir === 'right' ? 1 : n - 1)) % n;
      this.scroll = 0;
      this.stickBottom = undefined;
      this.seguro = false;
      if (this.tabIds[this.tab] !== 'chat') this.nuevos = 0; // ya los has visto
      sfx.cursor();
      this.render();
      return;
    }
    const tabId = this.tabIds[this.tab];
    if (tabId === 'como' && input.a) { sfx.confirm(); input.consume(); this.scene.launch('Como', {}); this.scene.bringToTop('Como'); return; }
    if (tabId === 'hour' && input.a) { input.consume(); this.wait(); return; }
    if (tabId === 'bag' || tabId === 'album') { this.updateExtra(tabId); return; }
    if (tabId === 'team') {
      if (input.dir === 'up' || input.dir === 'down') {
        const n = this.selectable.length;
        this.row = (this.row + (input.dir === 'down' ? 1 : n - 1)) % n;
        sfx.cursor();
        this.render();
      }
      if (input.a) {
        const r = this.teamRows()[this.selectable[this.row]];
        if (r && (data.chat.privates[r.id] || r.id === state.me)) {
          this.privateId = r.id;
          this.scroll = 0;
          sfx.confirm();
          input.consume();
          this.render();
        }
      }
      return;
    }
    if (tabId === 'chat') this.teclasChat();
    if (tabId === 'falla') this.scrollKeys();
  }

  // A (o el botón redondo): al final del todo
  teclasChat() {
    const b = this.alFinal;
    if (input.a && (!input.aTap || (b.on && input.tocado(b.x - 4, b.y - 4, b.w + 8, b.h + 8)))) {
      input.consume();
      if (!b.on) return;
      sfx.cursor();
      this.stickBottom = false;
      this.irA(this.maxScroll);
      return;
    }
    this.scrollChat();
  }

  irA(s) {
    this.scroll = Phaser.Math.Clamp(s, 0, this.maxScroll || 0);
    this.content.y = -Math.round(this.scroll);
    this.pintaFinal();
  }

  // ▲ ▼: de mensaje en mensaje; manteniendo, cada vez más rápido. Al soltar, el de arriba se queda entero.
  scrollChat() {
    const held = input.held.up ? -1 : input.held.down ? 1 : 0;
    const at = this.inicios || [];
    if (input.dir === 'up' || input.dir === 'down') {
      const s = Math.round(this.scroll);
      const k = input.dir === 'down' ? at.find((x) => x > s) : [...at].reverse().find((x) => x < s);
      this.stickBottom = false;
      this.rapido = 0;
      if (k !== undefined) this.irA(k);
      return;
    }
    if (held) {
      this.rapido += this.dt; // en milisegundos
      if (this.rapido < 230) return; // un toque corto es solo un mensaje
      this.stickBottom = false;
      this.irA(this.scroll + held * Math.min(0.85, 0.18 + (this.rapido - 230) / 1600) * this.dt);
      return;
    }
    if (this.rapido >= 230 && !at.includes(this.scroll)) this.irA(at.reduce((a, x) => (Math.abs(x - this.scroll) < Math.abs(a - this.scroll) ? x : a), at[0] ?? 0));
    this.rapido = 0;
  }

  scrollKeys() {
    const d = input.dir === 'up' ? -1 : input.dir === 'down' ? 1 : 0;
    const held = input.held.up ? -1 : input.held.down ? 1 : 0;
    const step = d * 12 || held * 2;
    if (!step) return;
    this.stickBottom = false;
    this.scroll = Phaser.Math.Clamp(this.scroll + step, 0, this.maxScroll || 0);
    this.content.y = -this.scroll;
  }
}
