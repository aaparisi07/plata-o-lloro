import Phaser from 'phaser';
import { data, charName } from '../data/index.js';
import { input } from '../systems/input.js';
import { sfx } from '../systems/sfx.js';
import { save } from '../systems/save.js';
import { state, addMinutes, recruit } from '../systems/state.js';
import { emit } from '../systems/events.js';
import { guardarNoche } from '../systems/noche.js';
import {
  createBattle, playerTurn, foeTurn, forceSwitch, canSwitchTo, switchTargets, activeMember, movesOf, moveEff, fmt, bagBattleItems, valeTinder,
} from '../systems/battle.js';
import { W, H, addBox, addText, drawBox, TypeWriter, COLORS, blink, LinePager, pagesOf } from '../systems/dialog.js';
import { hasPhoto, photoFighter } from '../systems/photos.js';
import { hiRes } from '../systems/minigfx.js';
import { newArtFoot, EFECTOS } from './BootScene.js';
import { Pausa } from '../systems/pausa.js';
import { tinyText } from '../systems/tinyfont.js';

const hpColor = (hp, max) => (hp > max / 2 ? 0x5fd068 : hp > max / 5 ? 0xffcf3f : 0xe5484d);

// Pantalla de combate al estilo Blanco/Negro:
// rival arriba a la derecha (barra de PEREZA), tu amigo en pista abajo a la izquierda de espaldas (PACIENCIA).
// Menú: ATACAR (3 ataques del que está en pista) | EQUIPO (cambiar, gasta el turno) | RESPIRAR (2 por combate)
// | OBJETO (lo del estanco que llevas en la mochila: docs/fase5.md, sección 4).
export default class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  init({ rivalId, opts }) {
    this.rivalId = rivalId;
    this.b = createBattle(rivalId, state.team, data, opts || {});
    this.modoAntes = null;
    this.mode = 'msg'; // msg | root | moves | team | forced | items
    this.itemSel = 0;
    this.root = 0;
    this.moveSel = 0;
    this.teamSel = 0;
    this.queue = [];
    this.after = 'menu';
    this.shake = { who: null, t: 0 };
    this.shownHp = { foe: this.b.foe.hp, me: activeMember(this.b).hp };
  }

  // el que pelea: su foto si la hay (marco o recortada) y si no su sprite; (0, 0) es el pie, en el centro
  fighter(id, kind, spriteKey) {
    if (hasPhoto(this, id)) return photoFighter(this, id, this.Z);
    // los sprites nuevos (entrenadores/, espaldas/) tienen 2 px vacíos bajo los pies
    return this.add.image(0, newArtFoot(id, kind), spriteKey || `${id}_${kind}`).setOrigin(0.5, 1);
  }

  // entrada: el rival llega por la derecha y tu amigo por la izquierda
  enter(slot, from) {
    const x = slot.x;
    slot.x = from;
    this.tweens.add({ targets: slot, x, duration: 420, ease: 'Cubic.easeOut' });
  }

  create() {
    const TB = data.texts.battle;
    hiRes(this); // las fotos se ven nítidas: el lienzo va a la resolución de la pantalla
    // fondo
    this.add.graphics().fillStyle(0xffe7b8).fillRect(0, 0, W, H);
    const g = this.add.graphics();
    g.fillStyle(0xf6c98a).fillRect(0, 60, W, 60);
    g.fillStyle(0x8fc46a).fillEllipse(248, 88, 120, 26).fillEllipse(84, 130, 136, 30);
    g.fillStyle(0x6fa64e).fillEllipse(248, 90, 96, 16).fillEllipse(84, 132, 110, 18);

    // cada uno en su sitio (un contenedor, para que la foto y el sprite se muevan y parpadeen igual)
    const foeId = this.b.def.sprite || this.rivalId;
    this.foeSprite = this.add.container(248, 92, [this.fighter(foeId, 'frente')]);
    this.meSprite = this.add.container(84, 142); // 2 más abajo que antes: el marco de la foto no toca la caja del rival
    this.meId = null;
    this.foeBase = { x: this.foeSprite.x };
    this.meBase = { x: this.meSprite.x };

    // barras
    const parts = [g, this.foeSprite, this.meSprite];
    parts.push(addBox(this, 8, 8, 140, 32), addText(this, 16, 15, this.b.def.name), addText(this, 16, 27, TB.foeBar, COLORS.acc));
    parts.push(addBox(this, 172, 92, 140, 32));
    this.meName = addText(this, 180, 99, '');
    // los números de las barras, en la línea del nombre
    this.foeNum = addText(this, 140, 15, '', COLORS.soft).setOrigin(1, 0);
    this.meNum = addText(this, 304, 99, '', COLORS.soft).setOrigin(1, 0);
    this.estados = this.add.container(0, 0); // qué significan los cuadraditos y lo que llevas puesto (chicles, moral)
    parts.push(this.meName, addText(this, 180, 111, TB.meBar, COLORS.acc));
    this.teamDots = this.add.graphics();
    this.hpGfx = this.add.graphics();
    parts.push(this.teamDots, this.hpGfx, this.foeNum, this.meNum, this.estados);
    // la pista (140 de alto) va centrada en el hueco que deja la caja de abajo
    this.dosFilas = H >= 300; // en el móvil, la explicación de cada cosa ocupa dos filas y se lee entera
    this.by = H - (this.dosFilas ? 66 : 56);
    this.add.container(0, Math.max(0, Math.floor((this.by - 140) / 2)), parts);

    // caja de mensajes y menús
    const by = this.by;
    addBox(this, 4, by, W - 8, H - 4 - by);
    this.tw = new TypeWriter(this, 14, by + 9, W - 36, 3, 78);
    this.arrow = addText(this, W - 20, H - 20, '▼', COLORS.acc).setVisible(false);
    // opciones del menú en 2×2: ATACAR EQUIPO / RESPIRAR OBJETO
    this.rootItems = [0, 1, 2, 3];
    this.rootTexts = this.rootItems.map((_, i) => addText(this, 14 + (i % 2) * 140, by + 8 + Math.floor(i / 2) * 13, ''));
    // los ataques de duelo tienen nombres largos: van en lista, uno por línea
    this.moveTexts = [0, 1, 2].map((i) => addText(this, 14, by + 6 + i * 10, ''));
    this.effMarks = this.add.graphics().setDepth(this.moveTexts[0].depth + 1); // ▲ = ▼ de lo ya visto
    this.menuDesc = addText(this, 14, by + 38, '', COLORS.soft).setLineSpacing(2);
    this.menuPager = new LinePager(this.menuDesc, 36, 1900, this.dosFilas ? 2 : 1);

    // panel del equipo
    this.teamPanel = this.add.container(0, 0).setDepth(50).setVisible(false);

    // B: pausa, con el Texto rápido a mano
    const U = data.audio.ui;
    this.pausa = new Pausa(this, { opciones: [[() => fmt(TB.textoRapido, { v: save.si('rapido') ? U.si : U.no }), () => { save.cambia('rapido'); this.leido = 0; }]] });
    this.pausaTxt = addText(this, W - 5, by - 1, TB.pausa, '#f4ead5').setOrigin(1, 1).setBackgroundColor('#14101ecc').setPadding(4, 2, 4, 2);

    this.refreshMe();
    this.enter(this.foeSprite, W + 60);
    this.showMenus();
    sfx.battleStart();
    this.cameras.main.flash(250, 255, 255, 255);
    const T = data.texts.battle;
    this.say([data.rivals[this.rivalId].appear, ...(this.b.moral ? [T.moral] : [])], 'menu');
  }

  // ---------- pintar ----------

  refreshMe() {
    const m = activeMember(this.b);
    if (m.id !== this.meId) {
      // sale otro amigo (al empezar o con EQUIPO): entra desde la izquierda
      this.meId = m.id;
      this.meSprite.removeAll(true);
      this.meSprite.add(this.fighter(m.id, 'espalda'));
      this.shake = { who: null, t: 0 };
      this.meSprite.setVisible(true);
      this.tweens.killTweensOf(this.meSprite);
      this.meSprite.x = this.meBase.x;
      this.enter(this.meSprite, -60);
    }
    this.meName.setText(charName(m.id));
    this.shownHp.me = m.hp;
    // puntitos: uno por amigo del equipo (morado si se ha ido a casa, amarillo el que está en pista)
    this.teamDots.clear();
    this.b.team.forEach((t, i) => {
      const out = this.b.out.has(i) || t.hp <= 0;
      this.teamDots.fillStyle(0x14101e).fillRect(176 + i * 9, 84, 7, 6);
      this.teamDots.fillStyle(out ? 0x6c5a99 : i === this.b.active ? 0xffcf3f : 0x5fd068).fillRect(177 + i * 9, 85, 5, 4);
    });
    this.pintaEstados();
    this.drawHp();
  }

  // leyendas cortas: la de los cuadraditos del equipo y, debajo de tu barra, lo que tienes activo
  pintaEstados() {
    const E = data.texts.battle.estados, b = this.b;
    this.estados.removeAll(true);
    const pon = (x, y, t, col) => this.estados.add(this.add.image(x, y, tinyText(this, t, col)).setOrigin(0, 0));
    if (b.team.length > 1) pon(178 + b.team.length * 9, 84, E.equipo, 0xffffff);
    const l = [];
    if (b.sure > 0) l.push(b.sure === 1 ? E.sure1 : fmt(E.sure, { n: b.sure }));
    if (b.moral) l.push(E.moral);
    l.forEach((t, i) => pon(176, 126 + i * 8, t, 0xffcf3f));
  }

  drawHp() {
    const bar = (x, y, hp, max) => {
      this.hpGfx.fillStyle(0x14101e).fillRect(x, y, 48, 8);
      this.hpGfx.fillStyle(hpColor(hp, max)).fillRect(x + 1, y + 1, Math.round((46 * hp) / max), 6);
    };
    this.hpGfx.clear();
    bar(8 + 84, 8 + 19, this.shownHp.foe, this.b.foe.max);
    bar(172 + 84, 92 + 19, this.shownHp.me, data.balance.maxHp);
    this.foeNum.setText(`${this.shownHp.foe}/${this.b.foe.max}`);
    this.meNum.setText(`${this.shownHp.me}/${data.balance.maxHp}`);
  }

  showMenus() {
    if (this.mode !== this.modoAntes) { const venia = this.modoAntes; this.modoAntes = this.mode; if (venia === 'msg') input.sinRafaga(data.balance.combateAMs); else if (this.mode !== 'msg') input.quieta(); }
    const TB = data.texts.battle;
    const m = this.mode;
    this.tw.text.setVisible(m === 'msg');
    this.pausaTxt.setVisible(m === 'msg' || m === 'root');
    this.rootTexts.forEach((t, i) => {
      t.setVisible(m === 'root');
      const on = this.root === i;
      const label = i === 2 ? fmt(TB.respirar, { n: this.b.breath }) : i < 3 ? TB.menu[i] : data.modos.objeto.boton;
      t.setText((on ? '▶ ' : '  ') + label).setColor(i === 2 && !this.b.breath ? COLORS.offInk : on ? COLORS.acc : COLORS.ink);
    });
    const moves = movesOf(this.b, data);
    const bag = this.bagList();
    const first = Math.max(0, Math.min(this.itemSel - 1, bag.length - 3));
    this.moveTexts.forEach((t, i) => {
      if (m === 'items') {
        const id = bag[first + i];
        t.setVisible(!!id);
        if (!id) return;
        const on = this.itemSel === first + i;
        t.setText(`${on ? '▶ ' : '  '}${this.itemDef(id).name} x${state.bag[id]}`).setColor(on ? COLORS.acc : COLORS.ink);
        return;
      }
      t.setVisible(m === 'moves');
      const on = this.moveSel === i;
      t.setText((on ? '▶ ' : '  ') + moves[i].name).setColor(on ? COLORS.acc : COLORS.ink);
    });
    this.drawEffMarks(m === 'moves' ? moves : null);
    this.menuDesc.setVisible(m !== 'msg');
    let d = '';
    if (m === 'root') {
      d = [TB.attackDesc, TB.teamDesc, fmt(TB.breatheDesc, { n: this.b.breath }), data.modos.objeto.desc][this.root];
    }
    if (m === 'moves') d = moves[this.moveSel].desc;
    if (m === 'items' && bag[this.itemSel]) d = data.modos.objeto.descs[bag[this.itemSel] === 'tinder' && !valeTinder(this.b) ? 'tinderNo' : bag[this.itemSel]] || this.itemDef(bag[this.itemSel]).info;
    if (m === 'team' || m === 'forced') {
      const t = this.b.team[this.teamSel];
      d = m === 'forced' ? charName(t.id) : this.teamSel === this.b.active ? TB.inPlay : TB.switchDesc;
      if (t.hp <= 0 || this.b.out.has(this.teamSel)) d = fmt(TB.atHome, { name: charName(t.id) });
    }
    this.menuPager.set(d); // si no cabe en la línea, va pasando por trozos
    this.drawTeamPanel();
  }

  // a los ataques; la primera vez que sale alguna marca (▲ = ▼), se explica qué quiere decir
  aAtaques() {
    const who = activeMember(this.b).id;
    if (!save.prefs.marcas && movesOf(this.b, data).some((mv) => save.eff[this.effKey(who, mv)] != null)) {
      save.pref('marcas', true);
      this.say(data.texts.battle.marcas, 'moves');
      return;
    }
    this.mode = 'moves';
    this.showMenus();
  }

  effKey(who, mv) { return `${who}>${this.b.rivalId}>${mv.name}`; }

  // marca junto al nombre: ▲ súper eficaz, = normal, ▼ poco eficaz (dibujadas: la fuente no tiene flechas)
  drawEffMarks(moves) {
    const g = this.effMarks.clear();
    if (!moves) return;
    const who = activeMember(this.b).id;
    moves.forEach((mv, i) => {
      const e = save.eff[this.effKey(who, mv)];
      if (e == null) return;
      const t = this.moveTexts[i];
      const x = t.x + t.width + 5, y = t.y + 4;
      if (e > 1) g.fillStyle(0x5ad45a).fillTriangle(x, y + 3, x + 7, y + 3, x + 3.5, y - 3);
      else if (e < 1) g.fillStyle(0xff6b6b).fillTriangle(x, y - 3, x + 7, y - 3, x + 3.5, y + 3);
      else g.fillStyle(0xb9a9e6).fillRect(x, y - 2, 7, 1.5).fillRect(x, y + 1, 7, 1.5);
    });
  }

  bagList() { return bagBattleItems(state.bag); }

  itemDef(id) { return data.estanco.items.find((x) => x.id === id); }

  drawTeamPanel() {
    const show = this.mode === 'team' || this.mode === 'forced';
    this.teamPanel.setVisible(show);
    if (!show) return;
    this.teamPanel.removeAll(true);
    // centrada en el hueco de arriba y con el combate apagado detrás: que no se mezcle con las fotos
    const h = 30 + Math.ceil(this.b.team.length / 2) * 22, top = Math.max(4, Math.floor((this.by - 4 - h) / 2));
    this.teamRects = this.b.team.map((_, i) => ({ x: 8 + (i % 2) * 154, y: top + 20 + Math.floor(i / 2) * 22, w: 150, h: 22 }));
    this.teamPanel.add(this.add.rectangle(0, 0, W, this.by, 0x14101e, 0.8).setOrigin(0));
    this.teamPanel.add(drawBox(this.add.graphics(), 4, top, W - 8, h));
    this.teamPanel.add(addText(this, W / 2, top + 9, this.mode === 'forced' ? data.texts.battle.forcedDesc : data.texts.battle.teamTitle, COLORS.acc).setOrigin(0.5, 0));
    const max = data.balance.maxHp;
    this.b.team.forEach((t, i) => {
      const x = 12 + (i % 2) * 154, y = top + 24 + Math.floor(i / 2) * 22;
      const out = this.b.out.has(i) || t.hp <= 0;
      const on = this.teamSel === i;
      const name = addText(this, x, y, (on ? '▶' : ' ') + charName(t.id), out ? COLORS.soft : on ? COLORS.acc : COLORS.ink);
      const tag = out ? data.texts.battle.tagHome : i === this.b.active ? data.texts.battle.tagActive : '';
      const tagText = addText(this, name.x + name.width + 5, y, tag, out ? COLORS.soft : '#5ad45a'); // pegado a su nombre, no al de al lado
      const bar = this.add.graphics();
      bar.fillStyle(0x14101e).fillRect(x + 8, y + 11, 82, 5);
      bar.fillStyle(hpColor(t.hp, max)).fillRect(x + 9, y + 12, Math.round((80 * t.hp) / max), 3);
      const num = addText(this, x + 96, y + 9, String(t.hp), COLORS.soft);
      this.teamPanel.add([bar, name, tagText, num]);
    });
  }

  // ---------- flujo ----------

  say(msgs, after) {
    // las frases largas (algunas de duels.json) se parten en varias cajas de 3 líneas
    this.queue = msgs.flatMap((m) => {
      const pages = pagesOf(this.tw.text, m, 3);
      return pages[0] ? pages : [m];
    });
    this.after = after;
    this.mode = 'msg';
    this.showMenus();
    this.tw.set(this.queue[0]);
  }

  apply(result) {
    if (result.especial) this.brilla(result.especial);
    this.pintaEstados();
    if (result.hit === 'foe') { this.shake = { who: 'foe', t: 240 }; if (!this.fxSaid) { sfx.hitFoe(); this.playFx('golpe', 'foe'); } }
    if (result.hit === 'me') {
      this.shake = { who: 'me', t: 240 }; sfx.hitMe();
      if (!this.fxSaid) this.playFx(data.audio.efectosAtaque.porRival[this.rivalId] || 'golpe', 'me');
    }
    this.fxSaid = false;
    this.say(result.msg, result.next);
  }

  // el especial: destello y un salto del que lo usa
  brilla(who) {
    const s = who === 'foe' ? this.foeSprite : this.meSprite;
    this.cameras.main.flash(180, 255, 207, 63);
    this.tweens.add({ targets: s, y: s.y - 10, duration: 130, yoyo: true });
    sfx.sube();
  }

  // ---------- efectos de ataque (efectos/<tipo>.png) ----------

  // tu ataque: por su efecto (data/audio.json → efectosAtaque); los de cura o mejora salen sobre tu amigo
  myFx(mv, r, eff) {
    const E = data.audio.efectosAtaque;
    const kind = (mv && (mv.duel ? E.duelo : E.porEfecto[mv.effect])) || 'golpe';
    const self = ['curar', 'subir_stat', 'volador'].includes(kind) && !mv.dmg;
    if (r.hit === 'foe') { this.playFx(self ? 'golpe' : kind, 'foe'); sfx.hitFoe(eff > 1); this.fxSaid = true; }
    else if (r.hit === null && self) this.playFx(kind, 'me');
  }

  playFx(kind, who) {
    const slot = who === 'foe' ? this.foeSprite : this.meSprite;
    const m = slot.getWorldTransformMatrix();
    const x = m.tx, y = m.ty - 40;
    if (EFECTOS.includes(kind)) {
      const f = this.add.sprite(x, y, `fx_${kind}`, 0).setDepth(40);
      f.play(`fx_${kind}`);
      f.once('animationcomplete', () => f.destroy());
      return;
    }
    if (!this.textures.exists(`fx_${kind}`)) return;
    // sueltos (curar, subir_stat, bajar_stat): suben o bajan parpadeando
    const up = kind !== 'bajar_stat';
    if (kind === 'subir_stat') sfx.sube(); else if (kind === 'bajar_stat') sfx.baja();
    const f = this.add.image(x, y + (up ? 10 : -10), `fx_${kind}`).setDepth(40);
    this.tweens.add({ targets: f, y: y + (up ? -10 : 10), duration: 700 });
    this.tweens.add({ targets: f, alpha: 0.2, duration: 120, yoyo: true, repeat: 2, onComplete: () => f.destroy() });
  }

  next() {
    const a = this.after;
    // la marca vuelve siempre a ATACAR y al primer ataque: machacando A no se repite RESPIRAR
    if (a === 'menu') { this.refreshMe(); this.mode = 'root'; this.root = 0; this.moveSel = 0; this.showMenus(); }
    else if (a === 'moves') { this.mode = 'moves'; this.showMenus(); }
    else if (a === 'foe') { this.refreshMe(); this.apply(foeTurn(this.b, data)); }
    else if (a === 'faint') {
      this.mode = 'forced';
      this.teamSel = this.b.team.findIndex((_, i) => canSwitchTo(this.b, i));
      this.refreshMe();
      this.showMenus();
    } else if (a === 'win') this.win();
    else if (a === 'lose') this.lose();
  }

  win() {
    const id = this.rivalId;
    recruit(id);
    state.plata += data.modos.plata.combate; // +10 de plata (docs/fase5.md, sección 3)
    addMinutes(data.balance.winMinutes);
    guardarNoche(); // antes de la frase de victoria: si se recarga ahí, no se pierde nada
    this.scene.start('World', { after: 'win', id });
  }

  lose() {
    emit('lose');
    addMinutes(data.balance.loseMinutes);
    state.team.forEach((m) => { m.hp = Math.max(m.hp, data.balance.loseRestore); });
    state.x = null; // vuelves al punto de inicio
    state.y = null;
    state.dir = 'down';
    state.trail = [];
    guardarNoche();
    this.scene.start('World', { after: 'lose' });
  }

  // tocar una fila de la lista de abajo (ataques u objetos)
  tocaLista(elige, n) {
    const i = [0, 1, 2].find((k) => k < n && input.tocado(6, this.by + 4 + k * 10, W - 12, 10));
    if (i === undefined) return false;
    elige(i);
    return true;
  }

  // el siguiente que puede salir en esa dirección (en su columna o al lado; si no hay, el siguiente de la lista)
  vecino(d, n) {
    const s = this.teamSel, ok = (i) => canSwitchTo(this.b, i);
    if (d === 'left' || d === 'right') { const k = s ^ 1; if (k < n && ok(k)) return k; }
    const paso = d === 'left' ? -1 : d === 'right' ? 1 : d === 'up' ? -2 : 2;
    if (Math.abs(paso) === 2) for (let k = s + paso; k >= 0 && k < n; k += paso) if (ok(k)) return k;
    for (let j = 1; j <= n; j++) { const k = (s + Math.sign(paso) * j + n) % n; if (ok(k)) return k; }
    return s;
  }

  // ---------- bucle ----------

  update(time, delta) {
    if (this.pausa.update()) return;
    // en los ataques, los objetos y el equipo, B es volver
    if (input.b && ['msg', 'root', 'forced'].includes(this.mode)) { this.pausa.open(); return; }
    this.menuPager.update(time);
    // barras animadas
    let changed = false;
    for (const k of ['foe', 'me']) {
      const target = k === 'foe' ? this.b.foe.hp : activeMember(this.b).hp, cur = this.shownHp[k];
      if (cur !== target) {
        const step = Math.max(1, Math.round(delta / 16));
        this.shownHp[k] = cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
        changed = true;
      }
    }
    if (changed) this.drawHp();

    // parpadeo al recibir
    if (this.shake.t > 0) {
      this.shake.t -= delta;
      const s = this.shake.who === 'foe' ? this.foeSprite : this.meSprite;
      const base = this.shake.who === 'foe' ? this.foeBase : this.meBase;
      const phase = Math.floor(this.shake.t / 33) % 2;
      s.setVisible(phase === 0 || this.shake.t <= 0);
      s.x = base.x + (this.shake.t > 0 ? (phase ? -3 : 3) : 0);
    }

    const d = input.dir;
    switch (this.mode) {
      case 'msg': {
        this.tw.update(delta);
        this.arrow.setVisible(this.tw.done && blink(time));
        // cada mensaje espera a la A; con el Texto rápido encendido, pasa solo cuando da tiempo a leerlo
        this.leido = this.tw.done ? (this.leido || 0) + delta : 0;
        const TR = data.balance.textoRapido;
        const solo = save.si('rapido') && this.leido >= TR.baseMs + TR.letraMs * this.tw.full.length;
        if (!input.a && !solo) return;
        if (!this.tw.done) { this.tw.skip(); return; }
        this.leido = 0;
        sfx.page();
        this.queue.shift();
        if (this.queue.length) { this.tw.set(this.queue[0]); return; }
        this.arrow.setVisible(false);
        this.next();
        return;
      }
      case 'root': {
        let r = this.root;
        if (d === 'left' || d === 'right') r ^= 1;
        if (d === 'up' || d === 'down') r ^= 2;
        if (r !== this.root) { this.root = r; sfx.cursor(); this.showMenus(); }
        // tocar una opción es elegir esa opción (y tocar en otro sitio, nada)
        if (input.aTap) {
          const k = this.rootItems.find((i) => input.tocado(8 + (i % 2) * 140, this.by + 4 + Math.floor(i / 2) * 13, 138, 14));
          if (k === undefined) return;
          this.root = k;
        }
        if (!input.a) return;
        sfx.confirm();
        const k = this.root;
        if (k === 0) this.aAtaques();
        else if (k === 1) {
          const libres = switchTargets(this.b);
          if (this.b.team.length < 2) { this.say([data.texts.battle.teamAlone], 'menu'); return; }
          this.mode = 'team';
          this.teamSel = libres.length ? libres[0] : this.b.active;
          this.showMenus();
        }
        else if (k === 2) this.apply(playerTurn(this.b, 3, data));
        else if (!this.bagList().length) this.say([data.modos.objeto.vacio], 'menu');
        else { this.mode = 'items'; this.itemSel = 0; this.showMenus(); }
        return;
      }
      case 'items': {
        const n = this.bagList().length;
        if (d === 'up') { this.itemSel = (this.itemSel + n - 1) % n; sfx.cursor(); this.showMenus(); }
        if (d === 'down') { this.itemSel = (this.itemSel + 1) % n; sfx.cursor(); this.showMenus(); }
        if (input.b) { this.mode = 'root'; this.showMenus(); return; }
        if (input.aTap && !this.tocaLista((i) => { this.itemSel = Math.max(0, Math.min(this.itemSel - 1, n - 3)) + i; }, n)) return;
        if (input.a) { sfx.confirm(); this.apply(playerTurn(this.b, { item: this.bagList()[this.itemSel] }, data)); }
        return;
      }
      case 'moves': {
        if (d === 'up') { this.moveSel = (this.moveSel + 2) % 3; sfx.cursor(); this.showMenus(); }
        if (d === 'down') { this.moveSel = (this.moveSel + 1) % 3; sfx.cursor(); this.showMenus(); }
        if (input.b) { this.mode = 'root'; this.showMenus(); return; }
        if (input.aTap && !this.tocaLista((i) => { this.moveSel = i; }, 3)) return;
        if (input.a) {
          sfx.confirm();
          const mv = movesOf(this.b, data)[this.moveSel];
          const who = activeMember(this.b).id;
          const r = playerTurn(this.b, this.moveSel, data);
          // si ha pegado, ya sabes cómo le entra a este rival (se recuerda siempre, en save.js)
          const e = moveEff(this.b, mv);
          if (r.hit === 'foe' && e != null) save.addEff(this.effKey(who, mv), e);
          this.myFx(mv, r, e);
          this.apply(r);
        }
        return;
      }
      case 'team':
      case 'forced': {
        const n = this.b.team.length;
        // la marca solo pasa por los que pueden salir: con ella puesta, A siempre vale
        if (d) {
          const k = this.vecino(d, n);
          if (k === this.teamSel) sfx.bump(); else { this.teamSel = k; sfx.cursor(); this.showMenus(); }
        }
        if (input.aTap) {
          const k = this.teamRects.findIndex((r) => input.tocado(r.x, r.y, r.w, r.h));
          if (k < 0) return;
          if (!canSwitchTo(this.b, k)) { sfx.bump(); const t = this.b.team[k]; this.menuPager.set(k === this.b.active && t.hp > 0 ? data.texts.battle.inPlay : fmt(data.texts.battle.atHome, { name: charName(t.id) })); return; }
          this.teamSel = k;
        }
        if (input.b && this.mode === 'team') { this.mode = 'root'; this.showMenus(); return; }
        if (!input.a) return;
        if (!canSwitchTo(this.b, this.teamSel)) {
          const libres = switchTargets(this.b);
          sfx.bump();
          if (!libres.length) { this.say([data.texts.battle.teamAllHome], 'menu'); return; }
          this.teamSel = libres[0];
          this.showMenus();
          return;
        }
        sfx.confirm();
        const r = this.mode === 'forced'
          ? forceSwitch(this.b, this.teamSel, data)
          : playerTurn(this.b, { switch: this.teamSel }, data);
        this.refreshMe();
        this.apply(r);
        return;
      }
      default:
    }
  }
}
