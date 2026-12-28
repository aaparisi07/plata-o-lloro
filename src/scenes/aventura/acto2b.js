import { AV } from '../../data/aventura.js';
import { sfx } from '../../systems/sfx.js';
import { input } from '../../systems/input.js';
import { W, H, addText } from '../../systems/dialog.js';
import { standFrame } from '../BootScene.js';
import { av, guardar, flag, setFlag, vencido, addObjeto } from '../../systems/aventura.js';
import { U, say, say1, tx, jingle } from './avui.js';
import { avSfx } from '../../systems/avaudio.js';
import { premioLider } from './acto2.js';

// Fase 4 del acto 2 (docs/aventura-fase4.md), como métodos de AvWorldScene: las flechas del suelo de la nave del
// Team Visto, Javi y el doble check, el escondite de Joseja (carritos y notas), la torre en la que no se corre,
// el kebab de Sam y el mostrador del aeropuerto de Manises.
const T = 16;
const footX = (x) => x * T + T / 2;
const footY = (y) => y * T + T - 2;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SITIOS = ['torre', 'kebab', 'parque'];

export const acto2b = {
  // ---------- flechas del suelo ----------
  // al pisar una flecha te deslizas en su dirección hasta una casilla de stop o hasta chocar; otra flecha te gira.
  // (la misma regla con la que se comprobaron los laberintos de scripts/mapas_aventura.py)
  pasoFlecha() {
    const c = this.M.cell(av.x, av.y);
    if (!this.walked || !c?.flecha) return false;
    let dir = c.flecha, x = av.x, y = av.y;
    const camino = [];
    for (let i = 0; i < 200; i++) {
      const [dx, dy] = DELTA[dir];
      if (this.solidAt(x + dx, y + dy)) break;
      x += dx; y += dy;
      camino.push([x, y, dir]);
      const n = this.M.cell(x, y);
      if (n.stop) break;
      if (n.flecha) dir = n.flecha;
    }
    if (!camino.length) return false;
    this.busy = true;
    this.player.stop().setFrame(standFrame(c.flecha));
    avSfx('bancal');
    const ms = 70;
    this.tweens.chain({
      targets: this.player,
      tweens: camino.map(([cx, cy, d]) => ({ x: footX(cx), y: footY(cy), duration: ms, onStart: () => this.player.setFrame(standFrame(d)) })),
      onComplete: () => {
        const [fx, fy, fd] = camino[camino.length - 1];
        av.x = fx; av.y = fy; av.dir = fd;
        this.sortDepths();
        this.busy = false;
        this.walked = false;
        this.after(); // los reclutas te ven al pararte
      },
    });
    return true;
  },

  // ---------- Javi aparece al fondo de la nave ----------
  async javiNave() {
    this.busy = true;
    this.player.stop().setFrame(standFrame(av.dir));
    const J = U.javi, d = this.def.javi;
    const s = this.add.sprite(footX(d.x), footY(d.y), 'av_boss_javi', standFrame('up')).setOrigin(0.5, 1).setDepth(footY(d.y)).setAlpha(0);
    await new Promise((r) => this.tweens.add({ targets: s, alpha: 1, duration: 500, onComplete: r }));
    // mira el móvil...
    const movil = this.add.graphics().setDepth(s.depth + 1);
    movil.fillStyle(0x14101e).fillRect(s.x + 3, s.y - 20, 6, 9).fillStyle(0x7fd0ff).fillRect(s.x + 4, s.y - 19, 4, 6);
    await say(this, J.mira);
    // ...te mira...
    s.setFrame(standFrame(av.x < d.x ? 'left' : 'down'));
    avSfx('exclamacion');
    await this.wait(500);
    // ...y te deja en visto: el doble check azul en grande
    await this.dobleCheck();
    movil.destroy();
    this.retrato('boss_javi');
    await say(this, J.contesta);
    this.quitarRetrato();
    // y se va
    const [sx, sy] = d.sale;
    s.setFrame(standFrame('down'));
    await new Promise((r) => this.tweens.add({ targets: s, x: footX(sx), y: footY(sy), duration: 700, onComplete: r }));
    await new Promise((r) => this.tweens.add({ targets: s, alpha: 0, x: s.x + 14, duration: 350, onComplete: r }));
    s.destroy();
    setFlag('javiNave');
    guardar();
    await say(this, J.despues);
    this.busy = false;
  },

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); },

  // pantalla con el doble check azul (como cuando te leen el mensaje y no contestan)
  async dobleCheck() {
    const g = this.add.graphics().setScrollFactor(0).setDepth(9900);
    g.fillStyle(0x0b0a12, 0.75).fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 20;
    const check = (ox, col) => {
      g.lineStyle(9, col, 1);
      g.beginPath(); g.moveTo(cx + ox - 34, cy); g.lineTo(cx + ox - 12, cy + 22); g.lineTo(cx + ox + 30, cy - 26); g.strokePath();
    };
    g.setAlpha(0);
    check(-14, 0x4fb7f5); check(14, 0x4fb7f5);
    const t = addText(this, cx, cy + 40, U.javi.visto, '#4fb7f5', 16).setOrigin(0.5).setScrollFactor(0).setDepth(9901).setAlpha(0);
    avSfx('texto');
    await new Promise((r) => this.tweens.add({ targets: [g, t], alpha: 1, duration: 250, onComplete: r }));
    await this.wait(1400);
    await new Promise((r) => this.tweens.add({ targets: [g, t], alpha: 0, duration: 300, onComplete: r }));
    g.destroy(); t.destroy();
  },

  // ---------- la torre de Joseja: dentro no se corre ----------
  correrProhibido() {
    if (!this.def.sinCorrer || !input.holdB) return false;
    this.busy = true;
    this.player.stop();
    sfx.bump();
    say(this, U.joseja.crio).then(() => {
      const [x, y, dir] = this.def.inicio;
      this.cameras.main.fadeOut(160, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        Object.assign(av, { x, y, dir });
        this.player.setPosition(footX(x), footY(y)).setFrame(standFrame(dir));
        this.sortDepths();
        this.cameras.main.fadeIn(200, 0, 0, 0);
        this.busy = false;
      });
    });
    return true;
  },

  // ---------- hablar con lo nuevo ----------
  async hablarActo2b(a) {
    const n = a.def;
    if (n.accion === 'carrito') { await this.carrito(a); return true; }
    if (n.accion === 'josejaLider') {
      if (vencido('joseja')) { this.retrato('lider_joseja'); await this.talk([['JOSEJA', U.entrenadores.joseja.despues]]); return true; }
      this.retrato('lider_joseja', true);
      await say(this, [['JOSEJA', U.entrenadores.joseja.reto]]);
      this.battle({ tipo: 'entrenador', id: 'joseja' });
      return true;
    }
    // (con say, no talk: al acabar hay que soltar al jugador, si no se quedaba quieto junto al mostrador del kebab)
    if (n.accion === 'sam') { await this.kebab(); this.busy = false; return true; }
    if (n.accion === 'aeropuerto') { await this.mostrador(); if (this.sys.isActive() && !this.cameras.main.fadeEffect.isRunning) this.busy = false; return true; }
    if (n.accion === 'escaleraJoseja') { await this.escaleraJoseja(); return true; }
    return false;
  },

  async afterActo2b(tras) {
    if (tras.id === 'joseja' && tras.resultado === 'victoria') { await premioLider(this, 'joseja', U.joseja); return true; }
    return false;
  },

  // un carrito con su nota: en el tercero que encuentras, Joseja asoma por la esquina
  async carrito(a) {
    const J = U.joseja, n = a.def;
    this.busy = true;
    await say(this, J.carrito);
    av.flags[`josejaCarrito_${n.sitio}`] = true;
    const vistos = SITIOS.filter((s) => av.flags[`josejaCarrito_${s}`]).length;
    if (vistos < 3) { await say(this, [['', tx(J.quedan, { n: 3 - vistos })]]); this.busy = false; guardar(); return; }
    // ¡Joseja!
    const [jx, jy] = n.joseja;
    const s = this.add.sprite(footX(jx), footY(jy), 'av_lider_joseja', standFrame('down')).setOrigin(0.5, 1).setDepth(footY(jy)).setAlpha(0);
    s.x += 10;
    avSfx('exclamacion');
    await new Promise((r) => this.tweens.add({ targets: s, alpha: 1, x: footX(jx), duration: 350, onComplete: r }));
    this.retrato('lider_joseja', true);
    await say(this, J.aparece);
    this.quitarRetrato();
    await new Promise((r) => this.tweens.add({ targets: [s, a.sprite], alpha: 0, duration: 400, onComplete: r }));
    s.destroy();
    a.sprite.destroy();
    this.actors = this.actors.filter((q) => q !== a);
    setFlag('josejaVisto');
    guardar();
    this.busy = false;
  },

  // la escalera de caracol de la torre: sin los 3 carritos, Joseja no está y te dice cuáles faltan (con pista);
  // con los 3, te sube a su lado. Se dispara al chocar con ella o con A (mapas_aventura.json: escalera10/11).
  async escaleraJoseja() {
    const J = U.joseja;
    this.busy = true;
    this.player.stop().setFrame(standFrame(av.dir));
    if (vencido('joseja')) { await this.talk([['', J.escaleraYa]]); return; }
    if (!av.flags.josejaVisto) {
      const faltan = SITIOS.filter((s) => !av.flags[`josejaCarrito_${s}`]).map((s) => J.pistas[s]);
      await this.talk([['', tx(J.escaleraSin, { x: faltan.join(', ') })]]);
      return;
    }
    await say(this, J.escaleraSube);
    const j = this.actors.find((a) => a.def?.accion === 'josejaLider');
    const [x, y] = j ? [j.x, j.y + 1] : this.def.inicio;
    await new Promise((r) => { this.cameras.main.fadeOut(200, 0, 0, 0); this.cameras.main.once('camerafadeoutcomplete', r); });
    Object.assign(av, { x, y, dir: 'up' });
    this.player.setPosition(footX(x), footY(y)).setFrame(standFrame('up'));
    this.sortDepths();
    this.cameras.main.fadeIn(250, 0, 0, 0);
    guardar();
    this.busy = false;
  },

  // el kebab de Sam: "Kebab mixto" (cura 80 PS) por 100 de plata
  async kebab() {
    const S = U.sam, O = AV.reglas.objetos.kebab;
    this.retrato('cameo_sam');
    const r = await say(this, S.hola, { p: O.precio }, [tx(S.si, { p: O.precio }), S.no]);
    if (r === 0) {
      if (av.plata < O.precio) await say(this, S.sinPlata);
      else { av.plata -= O.precio; addObjeto('kebab'); jingle(this, 'jingle_objeto'); await say(this, S.toma); guardar(); }
    } else await say(this, S.adios);
    this.quitarRetrato();
  },

  // el mostrador del aeropuerto: Asturias lleva al capítulo de los viajes; los demás, próximamente
  async mostrador() {
    const A = U.aero, D = A.destinos;
    const ids = Object.keys(D);
    const r = await say(this, A.hola, {}, [...ids.map((k) => D[k].nombre), A.nada]);
    const id = ids[r];
    if (!id) { await say(this, A.adios); this.quitarRetrato(); return; }
    if (D[id].barco) { await say(this, [['AZAFATA', A.enBarco]]); this.quitarRetrato(); return; }
    // los viajes de la Aventura (fase 11): Breslavia, con la 5ª medalla (viajes.js)
    if (D[id].viaje) {
      const ok = await say(this, [['AZAFATA', tx(A.confirmaViaje, { x: D[id].nombre })]], {}, [A.si, A.no]);
      this.quitarRetrato();
      if (ok === 0) await this.irDeViaje(D[id].viaje);
      return;
    }
    if (!D[id].capitulo) { await say(this, [['AZAFATA', tx(A.pronto, { x: D[id].nombre })]]); this.quitarRetrato(); return; }
    const ok = await say(this, [['AZAFATA', tx(A.confirma, { x: D[id].nombre })]], {}, [A.si, A.no]);
    this.quitarRetrato();
    if (ok !== 0) return;
    this.busy = true;
    guardar();
    this.game.registry.set('hubDesde', 'aeropuerto');
    avSfx('puerta');
    avSfx('avion'); // el despegue, mientras funde a negro
    this.cameras.main.fadeOut(1400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => { this.scene.stop(); this.scene.start('Hub', { directo: D[id].capitulo }); });
  },

  // al volver de un viaje, en el aeropuerto
  vueltaDeViaje() {
    if (!this.game.registry.get('vueltaViaje')) return;
    this.busy = true;
    // de un viaje de la Aventura, su frase (Breslavia: "Esperamos que haya disfrutado del frío.")
    const v = this.game.registry.get('vueltaViaje');
    const txt = typeof v === 'string' && U.viajes[v]?.vuelta ? U.viajes[v].vuelta : [['AZAFATA', U.aero.vuelta]];
    this.game.registry.remove('vueltaViaje');
    this.time.delayedCall(450, () => this.talk(txt));
  },
};
