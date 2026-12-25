// El lobo del carro (docs/pendientes-noche.md): a las 23:00 sale del lado del Chino Carpa y ronda por la noche; antes no está.
// Si te ve, va a por ti; con tabaco se queda contento y sin tabaco pierdes un rato. No es un combate.
// Son métodos de WorldScene (se mezclan con Object.assign al final de WorldScene.js).
// Frases en npcs.json > lobo; números en balance.json > lobo.
// Lo que se guarda va en state.lobo: { zone, x, y, dir, t, paz, piti }
//   t: hora del último rato que se le vio andar; paz: hasta qué hora te deja; piti: esa paz es por un piti
// Lo demás (this.lobo) es de esta entrada en el mapa: modo 'sitio' | 'ronda' | 'alerta' | 'persigue'.
import Phaser from 'phaser';
import { data } from '../data/index.js';
import { sfx, carro } from '../systems/sfx.js';
import { emit } from '../systems/events.js';
import { state, parseClock, addMinutes } from '../systems/state.js';
import { guardarNoche } from '../systems/noche.js';
import { fmt } from '../systems/battle.js';
import { pasa, chat, unaDe } from '../systems/vida.js';
import { spend } from '../systems/shop.js';
import { W } from '../systems/dialog.js';
import { Bubbles } from '../systems/bubbles.js';
import { walkableIn, zoneWidth, streetRow, TILE } from '../systems/map.js';
import { standFrame } from './BootScene.js';

const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const VECINAS = Object.values(DELTA);
const px = (x) => x * TILE + TILE / 2;
const py = (y) => y * TILE + TILE - 2;
const uno = (l) => Phaser.Utils.Array.GetRandom(l);
const B = () => data.balance.lobo;
const L = () => data.npcs.lobo;
const lejos = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const alLado = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const mira = (de, a) => (a.x > de.x ? 'right' : a.x < de.x ? 'left' : a.y < de.y ? 'up' : 'down');

export const LoboWorld = {
  loboSuelto() { return state.mode === 'noche' && !state.final && state.time >= parseClock(B().sale); },
  loboEnPaz() { return state.time < (state.lobo?.paz || 0); },

  // lo que ve npcList: está en el mapa si ya ha salido y anda por esta zona
  loboNpc() {
    if (state.mode !== 'noche' || state.time < parseClock(B().sale)) return null;
    const s = state.lobo;
    if (!s) return null;
    return s.zone === state.zone ? { id: 'lobo', sprite: 'lobo', kind: 'lobo', tagName: L().nombre, x: s.x, y: s.y, dir: s.dir } : null;
  },

  // al entrar en el mapa, antes de poner a la gente
  creaLobo() {
    this.lobo = null;
    this.events.once('shutdown', () => { carro.stop(); });
    if (state.mode !== 'noche') return;
    state.lobo ||= { ...L().sitio, t: state.time, paz: 0, piti: false };
    this.lobo = { modo: 'sitio', camino: [], paso: null, pausa: 0, ciego: 0, perdido: 0, caza: 0, grito: B().gritoCadaMs * (0.4 + Math.random()), fuera: 0 };
    this.loboHueco = null;
    this.gritos = new Bubbles(this, { depth: 9400, scroll: true, place: (it, w, h) => this.ponGrito(w, h) });
    // si ha pasado un rato (un combate, un minijuego), ya no está donde lo dejaste
    if (this.loboSuelto() && state.time - state.lobo.t >= B().ratoMin) {
      state.lobo.t = state.time;
      if (Math.random() < (state.lobo.zone === L().sitio.zone ? B().cambiaZona : B().vuelve)) state.lobo.zone = this.loboOtraZona();
      if (state.lobo.zone === state.zone) this.loboLejos();
    }
    // y al cambiar de zona no te lo encuentras pegado al borde
    if (this.loboSuelto() && this.params.after === 'zone' && state.lobo.zone === state.zone && lejos(state.lobo, state) < B().apareceLejos) this.loboLejos();
    this.loboSinPisar();
  },

  // casillas anchas (sin estrechuras a los lados): solo ahí se para, para no taponar ningún paso
  loboSitios() {
    if (this.loboHueco) return this.loboHueco;
    const { map, solidAt, esCesped } = this.world, out = [];
    const libre = (x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height && !solidAt(x, y);
    for (let y = 1; y < map.height - 1; y++) {
      for (let x = 2; x < map.width - 2; x++) {
        if (esCesped(x, y) || Math.abs(y - this.world.calle) > B().filas) continue;
        if ([-1, 0, 1].every((a) => [-1, 0, 1].every((b) => libre(x + a, y + b)))) out.push({ x, y });
      }
    }
    return (this.loboHueco = out);
  },

  // lo pone en un sitio lejos de ti
  loboLejos() {
    const l = this.loboSitios().filter((c) => lejos(c, state) >= B().apareceLejos);
    if (l.length) Object.assign(state.lobo, uno(l));
  },

  // nunca encima de ti, de los tuyos ni de otra persona
  loboSinPisar() {
    const s = state.lobo;
    if (s.zone !== state.zone) return;
    const ocupado = (x, y) => this.world.solidAt(x, y) || (x === state.x && y === state.y) || this.followerAt(x, y)
      || data.npcs.npcs.some((n) => (n.spots || [n]).some((p) => p.zone === state.zone && p.x === x && p.y === y));
    if (!ocupado(s.x, s.y)) return;
    const l = this.loboSitios().filter((c) => !ocupado(c.x, c.y) && lejos(c, state) > 1).sort((a, b) => lejos(a, s) - lejos(b, s))[0];
    if (l) Object.assign(s, l);
  },

  // desde otra zona vuelve hacia Los bares; desde Los bares, a una de al lado
  loboOtraZona() {
    const Z = data.npcs.zones.order, casa = Z.indexOf(L().sitio.zone), i = Z.indexOf(state.lobo.zone);
    if (i !== casa && Math.random() < B().vuelve) return Z[i + Math.sign(casa - i)];
    return uno([Z[i - 1], Z[i + 1]].filter(Boolean));
  },

  // ¿se puede poner ahí? Los que te siguen le estorban y al césped de Juan no entra ni él
  loboPasa(x, y) {
    return x >= 0 && y >= 0 && x < this.world.map.width && y < this.world.map.height && !this.world.solidAt(x, y) && !this.world.esCesped(x, y)
      && !(x === state.x && y === state.y) && !this.followerAt(x, y) && !this.propAt(x, y) && !this.npcs.some((n) => n.id !== 'lobo' && n.sprite.visible && n.x === x && n.y === y)
      && !this.absentList().some((n) => n.x === x && n.y === y);
  },

  loboCamino(meta) {
    const s = state.lobo, k = (x, y) => y * 1000 + x, viene = new Map([[k(s.x, s.y), null]]), cola = [{ x: s.x, y: s.y }];
    for (let i = 0; i < cola.length; i++) {
      const c = cola[i];
      if (meta(c.x, c.y)) { const r = []; for (let q = c; q; q = viene.get(k(q.x, q.y))) r.unshift(q); return r.slice(1); }
      VECINAS.forEach(([dx, dy]) => {
        const n = { x: c.x + dx, y: c.y + dy };
        if (viene.has(k(n.x, n.y)) || !this.loboPasa(n.x, n.y)) return;
        viene.set(k(n.x, n.y), c);
        cola.push(n);
      });
    }
    return null;
  },

  // te ve si estás en línea hacia donde mira, a pocas casillas y sin nada en medio
  loboTeVe() {
    const s = state.lobo, [dx, dy] = DELTA[s.dir], ax = state.x - s.x, ay = state.y - s.y;
    const delante = ax * dx + ay * dy, lado = Math.abs(ax * dy) + Math.abs(ay * dx);
    if (delante < 1 || delante > B().ve || lado > B().veLado) return false;
    for (let i = 1; i < delante; i++) {
      const x = s.x + dx * i, y = s.y + dy * i;
      if (this.world.solidAt(x, y) || this.npcs.some((n) => n.id !== 'lobo' && n.sprite.visible && n.x === x && n.y === y)) return false;
    }
    return true;
  },

  // mientras te persigue: ¿te sigue viendo? (cerca y sin una pared en medio)
  loboSigueViendo() {
    const s = state.lobo, n = lejos(s, state);
    if (n > B().pierde) return false;
    for (let i = 1; i < n; i++) if (this.world.solidAt(Math.round(s.x + ((state.x - s.x) * i) / n), Math.round(s.y + ((state.y - s.y) * i) / n))) return false;
    return true;
  },

  // ---------- lo que hace a cada momento ----------

  updateLobo(time, delta) {
    const o = this.lobo;
    if (!o) return;
    const spr = this.npcs.find((n) => n.id === 'lobo');
    this.loboSuena(spr, delta);
    if (this.busy) {
      if (this.gritos.busy) this.gritos.clear();
      spr?.sprite.anims.pause();
      return;
    }
    this.gritos.update(time);
    if (!this.loboSuelto()) { o.modo = 'sitio'; if (!o.paso) { spr?.sprite.stop().setFrame(standFrame(state.lobo.dir)); return; } }
    else if (!state.fired.lobo_sale) { emit('lobo_sale'); this.buildNpcs(); return; }
    if (!spr) { this.loboFuera(delta); return; }
    if (o.modo === 'sitio' && this.loboSuelto()) o.modo = 'ronda';
    state.lobo.t = state.time;
    o.ciego = Math.max(0, o.ciego - delta);
    this.loboGrita(spr, delta);
    if (o.modo === 'persigue') { o.caza += delta; o.perdido = this.loboSigueViendo() ? 0 : o.perdido + delta; }

    if (o.paso) {
      const p = o.paso;
      p.t += delta / p.ms;
      const t = Math.min(1, p.t), s = spr.sprite;
      s.anims.resume();
      s.setPosition(Math.round(Phaser.Math.Linear(px(p.de.x), px(state.lobo.x), t)), Math.round(Phaser.Math.Linear(py(p.de.y), py(state.lobo.y), t)));
      s.setDepth(s.y);
      if (t < 1) return;
      o.paso = null;
    }
    if (o.modo === 'sitio') return;
    if (o.modo === 'alerta') {
      o.pausa -= delta;
      if (o.pausa <= 0) { o.modo = 'persigue'; o.perdido = 0; o.caza = 0; this.vidaDi('lobo_ve'); pasa('lobo_ve'); }
      return;
    }
    if (o.modo === 'ronda' && !o.ciego && !this.loboEnPaz() && this.loboTeVe()) { this.loboAlerta(spr); return; }
    if (o.modo === 'persigue') this.loboPersigue(spr); else this.loboRonda(spr, delta);
  },

  loboAlerta(spr) {
    const o = this.lobo;
    Object.assign(o, { modo: 'alerta', pausa: B().alertaMs, camino: [] });
    spr.sprite.stop().setFrame(standFrame(state.lobo.dir));
    this.emote(spr.sprite);
    this.gritos.clear();
    this.gritos.say({ follow: true }, uno(L().teVe), { wait: 1700 });
  },

  loboPersigue(spr) {
    const o = this.lobo;
    if (this.loboAlcanza()) return;
    if (o.perdido >= B().rindeMs || o.caza >= B().cazaMaxMs) { this.loboSeRinde(spr); return; }
    const c = this.loboCamino((x, y) => alLado({ x, y }, state));
    if (c?.length) this.loboPaso(spr, c[0], B().persigueMs);
    else this.loboQuieto(spr); // los que te siguen le cierran el paso: espera a que se muevan
  },

  loboSeRinde(spr) {
    Object.assign(this.lobo, { modo: 'ronda', camino: [], pausa: 900, ciego: B().ciegoMs });
    this.loboQuieto(spr);
    this.gritos.clear();
    this.gritos.say({ follow: true }, uno(L().escapas), { wait: 1900 });
    pasa('lobo_escapa');
    chat('lobo_escapa');
  },

  loboRonda(spr, delta) {
    const o = this.lobo, s = state.lobo;
    if (o.pausa > 0) { o.pausa -= delta; this.loboQuieto(spr); return; }
    if (!o.camino.length) {
      if (o.sale) { this.loboCambia(); return; }
      this.loboMeta();
      if (!o.camino.length) { o.pausa = 400; return; }
    }
    const n = o.camino[0];
    // si se le ha puesto alguien en medio, busca otro camino
    if (!this.loboPasa(n.x, n.y) || !alLado(n, s)) { o.camino = []; o.sale = null; o.pausa = 200; return; }
    o.camino.shift();
    this.loboPaso(spr, n, B().rondaMs);
    if (!o.camino.length && !o.sale) o.pausa = B().paraMs * (0.4 + Math.random());
  },

  // la siguiente vuelta: otro punto de la zona o, a veces, la salida a la de al lado; huye: lejos de ti
  loboMeta(huye = false) {
    const o = this.lobo, s = state.lobo;
    o.sale = null;
    if (!huye && Math.random() < B().cambiaZona) {
      const Z = data.npcs.zones.order, z = this.loboOtraZona(), der = Z.indexOf(z) > Z.indexOf(s.zone);
      const x = der ? this.world.map.width - 1 : 0;
      const c = this.loboCamino((a, b) => a === x && walkableIn(this, z, der ? 0 : zoneWidth(this, z) - 1, b - this.world.calle + streetRow(this, z)));
      if (c?.length) { o.camino = c; o.sale = z; return; }
    }
    const l = this.loboSitios().filter((c) => (huye ? lejos(c, state) >= B().apareceLejos : lejos(c, s) >= 4 && lejos(c, s) <= B().vuelta) && this.loboPasa(c.x, c.y));
    // a veces tira hacia donde estás tú (huele el tabaco)
    const cerca = !huye && !this.loboEnPaz() && Math.random() < B().teBusca ? l.filter((c) => lejos(c, state) <= 4) : [];
    for (let i = 0; i < 4 && l.length; i++) {
      const m = uno(cerca.length ? cerca : l), c = this.loboCamino((x, y) => x === m.x && y === m.y);
      if (c?.length) { o.camino = c; return; }
    }
    // encerrado (tú estás en la salida): al menos, lo más lejos que pueda
    if (huye) {
      const fin = { d: -1 };
      this.loboCamino((x, y) => { const d = lejos({ x, y }, state); if (d > fin.d) Object.assign(fin, { x, y, d }); return false; });
      o.camino = this.loboCamino((x, y) => x === fin.x && y === fin.y) || [];
    }
  },

  loboPaso(spr, n, ms) {
    const s = state.lobo, de = { x: s.x, y: s.y };
    s.dir = spr.dir = mira(de, n);
    s.x = spr.x = n.x; s.y = spr.y = n.y;
    this.lobo.paso = { de, t: 0, ms };
    spr.sprite.play({ key: `lobo_andar_${s.dir}`, timeScale: ms === B().persigueMs ? 1.5 : 1 }, true);
  },

  loboQuieto(spr) { spr.sprite.stop().setFrame(standFrame(state.lobo.dir)); },

  // se va a la zona de al lado
  loboCambia() {
    const o = this.lobo, s = state.lobo, z = o.sale, der = data.npcs.zones.order.indexOf(z) > data.npcs.zones.order.indexOf(s.zone);
    Object.assign(s, { zone: z, x: der ? 0 : zoneWidth(this, z) - 1, y: s.y - this.world.calle + streetRow(this, z), dir: der ? 'right' : 'left' });
    Object.assign(o, { sale: null, camino: [], paso: null, fuera: 0 });
    this.gritos.clear();
    this.buildNpcs();
  },

  // anda por otra zona: de vez en cuando se pasa a la de al lado, y así vuelve a aparecer por la tuya
  loboFuera(delta) {
    const o = this.lobo, s = state.lobo;
    if (!this.loboSuelto()) return;
    s.t = state.time;
    o.fuera += delta;
    if (o.fuera < B().fueraMs) return;
    o.fuera = 0;
    const de = data.npcs.zones.order.indexOf(s.zone), z = this.loboOtraZona();
    if (z !== state.zone) { s.zone = z; Object.assign(s, { x: 0, y: streetRow(this, z) }); return; } // el sitio se pone al entrar
    const x = de < data.npcs.zones.order.indexOf(z) ? 0 : this.world.map.width - 1;
    const ys = [2, 3, 4, 6].map((d) => this.world.calle + d).filter((y) => this.loboPasa(x, y) && lejos({ x, y }, state) >= B().apareceLejos);
    if (!ys.length || this.walk) return; // estás justo en ese borde: ya vendrá
    Object.assign(s, { zone: z, x, y: ys[0], dir: x ? 'left' : 'right' });
    Object.assign(o, { modo: 'ronda', camino: [], sale: null, paso: null, pausa: 0 });
    this.buildNpcs();
  },

  // ---------- te alcanza, o le hablas tú ----------

  loboAlcanza() {
    const o = this.lobo;
    if (!o || o.modo !== 'persigue' || o.paso || this.walk || this.busy || !alLado(state.lobo, state)) return false;
    this.loboHabla(true);
    return true;
  },

  // te choca: se aparta (y si te tenía encerrado, se va lejos)
  loboAparta() {
    const o = this.lobo;
    if (!o || o.modo === 'persigue' || o.modo === 'alerta' || !this.loboSuelto() || (o.camino.length && !o.pausa)) return;
    o.pausa = 0;
    this.loboMeta(true);
  },

  // alcanzado: te ha pillado él (sin tabaco pierdes tiempo); si no, le has hablado tú
  loboHabla(alcanzado = false) {
    const F = L(), s = state.lobo, o = this.lobo, n = this.npcs.find((x) => x.id === 'lobo'), quien = F.nombre;
    this.gritos.clear();
    s.dir = n.dir = mira(s, state);
    this.loboQuieto(n);
    if (alcanzado) state.dir = mira(state, s);
    const seVa = () => {
      Object.assign(o, { modo: this.loboSuelto() ? 'ronda' : 'sitio', pausa: 0, ciego: B().ciegoMs });
      if (this.loboSuelto()) this.loboMeta(true);
      guardarNoche();
      this.refreshHud();
    };
    // ya se ha llevado su piti: no te gasta otro
    if (s.piti && this.loboEnPaz()) { this.dialog([[quien, uno(F.piti)]], seVa); return; }
    if (state.bag.tabaco > 0) {
      const fuego = state.bag.mechero > 0;
      spend(state, 'tabaco');
      Object.assign(s, { piti: true, paz: fuego ? parseClock(data.missions.main.end) + 24 * 60 : state.time + B().pazMin });
      sfx.objeto();
      pasa('lobo_tabaco');
      this.dialog([['', fmt(fuego ? F.dasFuego : F.das, { m: B().pazMin })], [quien, unaDe('lobo:piti', F.piti)]], seVa);
      return;
    }
    // sin piti: con mechero, a veces tira por ahí
    const nada = state.bag.mechero > 0 && Math.random() < 0.5 ? unaDe('lobo:mechero', []) : unaDe('lobo:sinPiti', F.sinPiti);
    if (!alcanzado) { this.dialog([[quien, nada || uno(F.sinPiti)]], seVa); return; }
    pasa('lobo_pilla');
    Object.assign(s, { piti: false, paz: state.time + B().castigoMin + B().pazBroncaMin });
    this.dialog([[quien, nada || uno(F.sinPiti)], ['', fmt(F.pierdes, { m: B().castigoMin })]], () => {
      addMinutes(B().castigoMin);
      seVa();
      this.timePassed();
    });
  },

  // ---------- se le oye ----------

  loboGrita(spr, delta) {
    const o = this.lobo;
    if (o.modo !== 'ronda' || this.gritos.busy || this.talk.busy) return;
    o.grito -= delta;
    if (o.grito > 0) return;
    o.grito = B().gritoCadaMs * (0.7 + Math.random() * 0.6);
    if (lejos(state.lobo, state) <= B().oye) this.gritos.say({ follow: true }, uno(L().gritos), { wait: 1800 });
  },

  // el globo, encima de él; si aún no se le ve, pegado al borde de la pantalla por donde viene
  ponGrito(w, h) {
    const s = this.npcs.find((n) => n.id === 'lobo')?.sprite || this.player, v = this.cameras.main.worldView, top = v.y + 62;
    const x = Phaser.Math.Clamp(s.x - w / 2, v.x + 8, v.right - 8 - w), y = Phaser.Math.Clamp(s.y - 46 - h, top, v.bottom - 12 - h);
    const tx = Phaser.Math.Clamp(s.x, v.x + 2, v.right - 2);
    // si queda a un lado del globo, la punta sale hacia ese lado
    const ty = tx < x || tx > x + w ? Phaser.Math.Clamp(s.y - 30, y + 6, y + h - 6) : Phaser.Math.Clamp(s.y - 40, y + h + 5, v.bottom - 2);
    return { x, y, tx, ty };
  },

  // ruedas y chatarra: más fuerte cuanto más cerca, y solo si el carro se mueve
  loboSuena(spr, delta) {
    const o = this.lobo, d = spr ? Math.hypot(spr.sprite.x - this.player.x, spr.sprite.y - this.player.y) / TILE : 99;
    const v = this.busy || !o.paso ? 0 : Math.max(0, 1 - d / B().oye) ** 1.5;
    // entre paso y paso no se corta: baja poco a poco
    o.suena = v || Math.max(0, (o.suena || 0) - delta / 250);
    carro.set(o.suena * B().volumen, spr ? Phaser.Math.Clamp((spr.sprite.x - this.player.x) / (W / 2), -1, 1) : 0, o.modo === 'persigue' ? 1.35 : 1);
  },
};
