import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx, beep } from '../../systems/sfx.js';
import { W, H, addText, COLORS } from '../../systems/dialog.js';
import { standFrame } from '../BootScene.js';
import { readMap } from '../../systems/avmapa.js';
import { crearBicho, especie, nombreDe, calcDano } from '../../systems/bichos.js';
import {
  av, guardar, flag, setFlag, vencido, tieneMedalla, addObjeto, quitaObjeto, regalarInicial, curarTodo, visto, capturado,
  fallasOn,
} from '../../systems/aventura.js';
import { U, say, say1, prota, tx, jingle, cargarBrillantes, forzarBrillante, cargarGrupos, PARA_MAPA } from './avui.js';
import { escena } from './escenas.js';
import gimnasios from '../../data/historia/gimnasios.json';
import { music, temaDeMapa, avSfx } from '../../systems/avaudio.js';
import { avisosNuevos, sinLeer } from '../../systems/grupo.js';
import { acto2 } from './acto2.js';
import { acto2b } from './acto2b.js';
import { acto3 } from './acto3.js';
import { acto3b } from './acto3b.js';
import { acto3c } from './acto3c.js';
import { final, legVisible } from './final.js';
import { viajes, textoViaje } from './viajes.js';
import { salas } from './salas.js';
import grupoEntero from './grupoEntero.js';
import { orientacion } from './orientacion.js';

// El mapa de la Aventura (docs/aventura-fase1.md, sección 2): Marxalenes, la Ruta 1 y los interiores.
// Misma cámara y zoom que LA NOCHE (zoom 1, sigue al jugador con un poco de margen abajo), casillas de 16 px,
// cruceta para andar, A para hablar o mirar, B para el menú. La hierba alta lanza encuentros
// (encuentros.json) y los entrenadores te retan si te ven. El gimnasio de Marz está a oscuras (sección 6).
const T = 16;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// fines de semana del reloj del móvil (Fran y Sara en la falla). Para probar: ?finde=1
const esFinde = () => [0, 6].includes(new Date().getDay()) || new URLSearchParams(location.search).get('finde') === '1';
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const footX = (x) => x * T + T / 2;
const footY = (y) => y * T + T - 2;

// color de la franja de la etiqueta del nombre: campo 'color' del NPC o del entrenador con ese retrato
function colorDe(retrato) {
  for (const m of Object.values(AV.mapas.mapas)) for (const n of m.npcs || []) if (n.retrato === retrato && n.color) return n.color;
  for (const e of Object.values(AV.entrenadores.entrenadores)) if (e.retrato === retrato && e.color) return e.color;
  return null;
}

export default class AvWorldScene extends Phaser.Scene {
  constructor() { super('AvWorld'); }

  // lo del mapa, si aún no ha llegado (con la barra de carga); docs/aventura-carga.md
  preload() { cargarGrupos(this, PARA_MAPA); }

  init(params) {
    this.params = params || {};
    this.registry.set('retrato', false);
    this.registry.set('colorNombre', null);
    // Phaser reutiliza la misma instancia de la escena en cada restart/start: todo lo que depende del mapa
    // se borra aquí. Si no, al salir del gimnasio (o perder contra Marz) update() seguía tocando la oscuridad
    // y las antorchas del gimnasio, ya destruidas, petaba en cada frame y la pantalla se quedaba en negro.
    Object.assign(this, {
      busy: false, enCombate: false, walk: null, walked: false, dark: null, torches: [], enciende: null, maquina: null,
      bPend: false, quieto: 0, zz: null, luces: null, bici: null, marz: null, marzOn: false, marzT: 0, marzText: null, taronjas: null, gates: null, actors: [], ret: null, entradas: [], camExtra: 0, camTween: null,
    });
  }

  create() {
    window.__av = av; // para depurar desde la consola, como __state
    window.__avCrear = crearBicho; window.__avDano = calcDano; window.__avGuardar = guardar; window.__AV = AV; window.__UAV = U; window.__esc = escena; // para las pruebas
    const onLinea = (e) => this.caraLinea(e);
    const onFin = (e) => { if (e.desde === 'AvWorld' && this.retAuto) this.quitarRetrato(); };
    this.game.events.on('dialogo-linea', onLinea);
    this.game.events.on('dialogo-fin', onFin);
    this.events.once('shutdown', () => { this.game.events.off('dialogo-linea', onLinea); this.game.events.off('dialogo-fin', onFin); });
    let def = AV.mapas.mapas[av.mapa];
    // Marxalenes en Fallas (fase 7): se añaden la falla, las luces, los falleros y cambia lo que dicen los vecinos
    if (fallasOn(def)) {
      const F = def.fallas;
      def = { ...def, objetos: [...(def.objetos || []), ...F.objetos],
        npcs: [...(def.npcs || []).map((n) => (F.habla[n.id] ? { ...n, habla: F.habla[n.id] } : n)), ...F.npcs],
        entrenadores: [...(def.entrenadores || []), ...(F.entrenadores || [])] };
    }
    this.def = def;
    // el lugar del mapa del móvil queda visitado
    const lugar = Object.entries(AV.mapaMovil.lugares).find(([, l]) => l.mapas.includes(av.mapa))?.[0];
    if (lugar && !av.lugares.includes(lugar)) av.lugares.push(lugar);
    this.M = readMap(def, AV.mapas);
    // gimnasio de Marz con una partida de antes del laberinto nuevo: si te quedas dentro de una pared, a la entrada
    if (def.marz && this.M.solid[av.y * this.M.W + av.x] && def.inicio) [av.x, av.y, av.dir] = def.inicio;
    // partida guardada encima de una casilla que ahora está tapada (tejados, muebles): a la libre más cercana
    if (av.x != null && this.M.solid[av.y * this.M.W + av.x]) {
      let mejor = null;
      for (let r = 1; r < 6 && !mejor; r++) {
        for (let dy = -r; dy <= r && !mejor; dy++) for (let dx = -r; dx <= r && !mejor; dx++) {
          const x = av.x + dx, y = av.y + dy;
          if (x >= 0 && y >= 0 && x < this.M.W && y < this.M.H && !this.M.solid[y * this.M.W + x]) mejor = [x, y];
        }
      }
      if (mejor) [av.x, av.y] = mejor;
    }
    if (av.x == null) {
      const [x, y, d] = def.inicio || [Math.floor(this.M.W / 2), this.M.H - 2, 'up'];
      Object.assign(av, { x, y, dir: d });
    }
    // mapas de fuera más bajos que la pantalla (Ruta 2): lo que sobra, verde de pinar en vez de negro
    this.cameras.main.setBackgroundColor(def.exterior && !def.oscuro ? '#3b6b2e' : '#000000');
    this.cameras.main.fadeIn(220, 0, 0, 0);
    music(temaDeMapa(av.mapa));
    this.prepararSala();
    this.drawMap();
    this.buildActors();
    this.setupActo2();
    this.player = this.add.sprite(footX(av.x), footY(av.y), `av_${this.protaKey()}`, standFrame(av.dir)).setOrigin(0.5, 1);
    this.setupActo3();
    this.setupActo3b();
    this.setupActo3c();
    this.setupFinal();
    this.setupViajes();
    this.setupGrupo();
    this.setupOrientacion();
    this.sortDepths();
    // cámara como en LA NOCHE: zoom 1, siguiendo al jugador; si el mapa es más pequeño que la pantalla, centrado
    const mw = this.M.W * T, mh = this.M.H * T;
    const cam = this.cameras.main;
    this.camBounds = [Math.min(0, Math.floor((mw - W) / 2)), Math.min(0, Math.floor((mh - H) / 2)), Math.max(mw, W), Math.max(mh, H)];
    this.camObjetivo = 0;
    cam.setBounds(...this.camBounds);
    cam.startFollow(this.player, true);
    cam.setFollowOffset(0, 8);
    if (def.oscuro) this.setupDark();
    this.banner();
    // el móvil arriba a la derecha con el globo rojo cuando hay mensajes nuevos en el Grupo
    this.movilHud = this.add.image(W - 14, 16, 'objetos/items/mobil').setScrollFactor(0).setDepth(9902).setScale(0.75);
    this.globoHud = this.add.image(W - 7, 7, 'av_globo').setScrollFactor(0).setDepth(9903);
    this.grupoT = 0;
    this.revisarGrupo(true);
    // botón de la Valenbisi (cuando la tienes y estás fuera)
    if (flag('valenbisi') && def.exterior) {
      // (se toca: la entrada de Phaser va apagada, así que se mira en update() con input.tocado)
      this.bici = this.add.image(W - 36, 16, 'objetos/items/valenbisi').setScrollFactor(0).setDepth(9902).setScale(0.6);
      this.ponerBici();
    }
    const brillan = [...av.equipo, ...av.trastero].filter((m) => m.brillante).map((m) => m.id);
    if (brillan.length) cargarBrillantes(this, brillan);
    // al volver de un combate, primero lo que pasa después; si no, lo de la casilla en la que apareces
    if (this.params.metro) { this.cameras.main.fadeIn(500, 0, 0, 0); this.busy = true; this.time.delayedCall(450, () => this.talk([['', tx(U.metro.llegas, { x: this.params.metro })]])); } else if (this.params.tras) { this.guardarAlAcabar = true; this.busy = true; this.time.delayedCall(260, () => this.afterBattle(this.params.tras)); } else if (!this.llegadaViaje()) this.after();
  }

  // ---------- el mapa ----------

  drawMap() {
    const key = `avmap_${av.mapa}`;
    const M = this.M;
    if (!this.textures.exists(key)) {
      const tex = this.textures.createCanvas(key, M.W * T, M.H * T);
      const ctx = tex.getContext();
      const src = (t) => this.textures.get(`avt_${t}`).getSourceImage();
      for (let y = 0; y < M.H; y++) {
        for (let x = 0; x < M.W; x++) {
          const c = M.cell(x, y);
          let f = c.f;
          if (c.var != null && (x * 73 + y * 151 + x * y * 7) % 5 === 0) f = c.var;
          if (c.pared && M.cell(x, y + 1)?.pared && c.t === 'interior') {
            // pared alta: la parte de arriba del tile y el cuerpo, sin el zócalo (que queda en la fila de abajo)
            ctx.drawImage(src(c.t), f * T, 0, T, 8, x * T, y * T, T, 8);
            ctx.drawImage(src(c.t), f * T, 3, T, 8, x * T, y * T + 8, T, 8);
          } else ctx.drawImage(src(c.t), f * T, 0, T, T, x * T, y * T, T, T);
          // alfombras del gimnasio de Félix y lo que vaya pintado encima del suelo
          if (c.sobre && this.textures.exists(c.sobre)) {
            const im = this.textures.get(c.sobre).getSourceImage();
            ctx.drawImage(im, x * T + Math.floor((T - im.width) / 2), y * T + Math.floor((T - im.height) / 2));
          }
          // bancal: borde de tierra con sombra abajo (se salta hacia abajo)
          if (c.bancal) { ctx.fillStyle = 'rgba(70,40,20,0.85)'; ctx.fillRect(x * T, y * T + T - 5, T, 5); ctx.fillStyle = 'rgba(20,16,30,0.35)'; ctx.fillRect(x * T, y * T + T - 2, T, 2); }
          if (c.pared && c.t !== 'interior' && y < M.H - 1 && !M.cell(x, y + 1).pared) { ctx.fillStyle = 'rgba(20,16,30,0.45)'; ctx.fillRect(x * T, y * T + T - 4, T, 4); }
        }
      }
      tex.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(-10);
    // edificios y objetos, ordenados por la base
    for (const o of this.def.objetos || []) {
      const fr = this.textures.get(o.img).getSourceImage();
      const cols = Math.max(1, Math.ceil(fr.width / T));
      const x = o.col * T + Math.floor((cols * T - fr.width) / 2) + (o.dx || 0);
      const img = this.add.image(x, (o.fila + 1) * T, o.img).setOrigin(0, 1).setDepth(o.encima ? 8500 : o.suelo ? -8 : (o.fila + 1) * T - 1);
      if (o.encima) (this.encima ||= []).push(img); // puentes: se pasa por debajo
      if (o.id === 'mesaIniciales') this.mesaIniciales(img);
      if (o.on) (this.enciende ||= []).push([img, o.on]); // candelabros: se encienden con las luces del gimnasio
      if (o.parpadea) this.tweens.add({ targets: img, alpha: 0.25, duration: 700 + (o.col * 97) % 500, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: (o.fila * 131) % 600 }); // luciérnagas
    }
    // rótulos encima de los edificios (ui_aventura.json > rotulos): x, y en casillas (el centro del rótulo)
    for (const r of this.def.rotulos || []) {
      const t = addText(this, r.x * T, r.y * T, U.rotulos[r.texto], '#fff4d0', r.grande ? 10 : 8).setOrigin(0.5);
      // QA final: dentro del mapa (en Torrent se cortaba «RRE DE JOSEJA» contra el borde)
      t.x = Phaser.Math.Clamp(t.x, t.width / 2 + 6, this.M.W * T - t.width / 2 - 6);
      const bg = this.add.rectangle(t.x, r.y * T, t.width + (r.grande ? 12 : 8), t.height + (r.grande ? 6 : 4), Phaser.Display.Color.HexStringToColor(r.color || '#7a2a1a').color)
        .setStrokeStyle(1, 0xf2c14e);
      const d = ((r.fila ?? Math.ceil(r.y)) + 1) * T + 1; // por encima de su edificio
      bg.setDepth(d); t.setDepth(d + 0.5);
    }
    // alfombras rojas delante de las puertas de los gimnasios (se ven desde lejos)
    if (this.def.alfombras) {
      const g = this.add.graphics().setDepth(-7.5);
      for (const a of this.def.alfombras) {
        g.fillStyle(0x9a1e1e).fillRect(a.x * T + 1, a.y * T, a.w * T - 2, a.h * T);
        g.fillStyle(0xf2c14e).fillRect(a.x * T + 1, a.y * T, 1, a.h * T).fillRect((a.x + a.w) * T - 2, a.y * T, 1, a.h * T);
      }
    }
    // flecha del objetivo: rebota encima de un sitio mientras sea adonde tienes que ir (p. ej. el casal sin inicial)
    this.flechasObjetivo = (this.def.objetivos || []).filter((o) => !(o.si_no && flag(o.si_no))).map((o) => {
      const img = this.add.sprite(o.x * T, o.y * T, 'kit_flecha_entrada', 0).setRotation(Math.PI).setDepth(9500).setScale(1.3);
      img.play('flecha_entrada');
      this.tweens.add({ targets: img, y: o.y * T + 5, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return { o, img };
    });
    // animaciones del mapa (anim/): flores en bucle y la máquina de curar del mostrador de Cis
    for (const a of this.def.animados || []) {
      if (a.anim === 'centro_curar') {
        this.maquina = this.add.sprite(a.px, a.py, 'an_centro_curar', 0).setOrigin(0.5, 1).setDepth(a.py + 10);
        continue;
      }
      const sp = this.add.sprite(a.x * T, (a.y + 1) * T, `an_${a.anim}`, 0).setOrigin(0, 1).setDepth(-8);
      sp.play({ key: a.anim, startFrame: (a.x * 7 + a.y * 3) % 4 });
    }
    for (const [x, y] of M.trees) this.add.image(x * T + T / 2, (y + 1) * T + 2, 'objetos/arbol').setOrigin(0.5, 1).setDepth((y + 1) * T);
    // puertas del gimnasio (oscuras hasta que se abren)
    this.gates = this.add.graphics().setDepth(-9);
    this.drawGates();
    this.marcarEntradas();
  }

  // Entradas, a partir de 'puertas': las que tienen 'a' se pueden cruzar. Felpudo (ui/kit/felpudo_entrada) en la
  // casilla de la puerta si llevan de fuera a un interior, y flecha (ui/kit/flecha_entrada) encima cuando estás a
  // 2 casillas o menos, también en las salidas a otra ruta. Cerradas y 'proximament': nada.
  marcarEntradas() {
    const M = this.M;
    const grupos = [];
    for (const p of this.def.puertas || []) {
      if (!p.a || p.cerrada || p.proximament || this.puertaBloqueada(p) || this.puertaFalta(p)) continue;
      const dest = AV.mapas.mapas[p.a];
      if (this.def.exterior && dest && !dest.exterior) this.add.image(p.x * T, p.y * T, 'kit_felpudo_entrada').setOrigin(0).setDepth(-8);
      // las puertas de 2 casillas (mismo destino y dirección, una al lado de la otra) llevan una sola flecha
      const g = grupos.find((q) => q.a === p.a && q.dir === p.dir && q.casillas.some(([x, y]) => Math.abs(x - p.x) + Math.abs(y - p.y) === 1));
      if (g) g.casillas.push([p.x, p.y]); else grupos.push({ a: p.a, dir: p.dir, necesita: p.necesita, casillas: [[p.x, p.y]] });
    }
    const ROT = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
    this.entradas = grupos.map((g) => {
      const cx = g.casillas.reduce((s, [x]) => s + x, 0) / g.casillas.length * T + T / 2;
      const cy = g.casillas.reduce((s, [, y]) => s + y, 0) / g.casillas.length * T + T / 2;
      const [dx, dy] = DELTA[g.dir];
      // encima de la puerta (hacia donde se entra), sin salirse del mapa
      const x = Phaser.Math.Clamp(cx + dx * 14, 7, M.W * T - 7);
      const y = Phaser.Math.Clamp(cy + dy * 14, 7, M.H * T - 7);
      const img = this.add.sprite(x, y, 'kit_flecha_entrada', 0).setRotation(ROT[g.dir] || 0).setDepth(9500).setVisible(false);
      img.play('flecha_entrada');
      return { ...g, img };
    });
  }

  updateEntradas() {
    for (const f of this.flechasObjetivo || []) f.img.setVisible(!(f.o.si_no && flag(f.o.si_no)));
    for (const e of this.entradas) {
      const cerca = e.casillas.some(([x, y]) => Math.max(Math.abs(x - av.x), Math.abs(y - av.y)) <= 2);
      e.img.setVisible(cerca && !(e.necesita === 'inicial' && !flag('inicial')));
    }
  }

  // Si se abre un diálogo y la caja de texto taparía al jugador (filas de abajo del mapa), la cámara baja el
  // límite de abajo para que el jugador quede por encima de la caja; al cerrarse, vuelve.
  updateCamaraDialogo() {
    const cam = this.cameras.main;
    let falta = 0;
    if (this.scene.isActive('Dialog')) {
      const pantallaY = this.player.y - (cam.scrollY - this.camExtra);
      falta = Math.max(0, Math.ceil(pantallaY - (H - 67 - 6)));
    }
    if (falta === this.camObjetivo) return;
    this.camObjetivo = falta;
    this.camTween?.stop();
    this.camTween = this.tweens.add({ targets: this, camExtra: falta, duration: 200, ease: 'Sine.easeOut' });
  }

  aplicarCamExtra() {
    const b = this.camBounds;
    if (b) this.cameras.main.setBounds(b[0], b[1], b[2], b[3] + Math.round(this.camExtra));
  }

  // las 3 Taronjas de los iniciales encima de la mesa del casal; la tuya y la de Fredy desaparecen al elegir
  mesaIniciales(img) {
    const ids = AV.reglas.inicio.iniciales;
    this.taronjas = ids.map((id, i) => this.add.image(img.x + 10 + i * 14, img.y - img.height + 12, 'objetos/bolas/taronja')
      .setScale(14 / 32).setDepth(img.depth + 1));
    this.updateTaronjas();
  }

  updateTaronjas() {
    if (!this.taronjas) return;
    const ids = AV.reglas.inicio.iniciales;
    const suyo = av.flags.fredyEligio;
    const mio = av.flags.miInicial || ids.find((id) => AV.entrenadores.ventaja[id] === suyo);
    ids.forEach((id, i) => this.taronjas[i].setVisible(!(flag('inicial') && (id === mio || id === suyo))));
  }

  drawGates() {
    const g = this.gates.clear();
    const M = this.M;
    for (let y = 0; y < M.H; y++) {
      for (let x = 0; x < M.W; x++) {
        const c = M.cell(x, y);
        if (c.puerta_tramo && this.marzTramo() < c.puerta_tramo) g.fillStyle(0x0a0614).fillRect(x * T, y * T, T, T);
      }
    }
  }

  // ---------- personajes del mapa ----------

  buildActors() {
    this.actors = [];
    // detrás de un mostrador (la casilla de delante se habla por encima), el muñeco sube un poco: que se le vea el busto
    const trasMostrador = (x, y) => { const c = this.M.cell(x, y + 1); return !!(c?.atraves || this.M.over[(y + 1) * this.M.W + x]); };
    const add = (a) => {
      a.sprite = this.add.sprite(footX(a.x), footY(a.y) - (a.kind !== 'marz' && trasMostrador(a.x, a.y) ? AV.reglas.mostradorAlza ?? 9 : 0), `av_${a.spriteId}`, standFrame(a.dir)).setOrigin(0.5, 1);
      this.actors.push(a);
      return a;
    };
    const finde = esFinde();
    for (const n of this.def.npcs || []) {
      if (n.finde && !finde) continue;
      if (n.sin_finde && finde) continue;
      if (n.si && !flag(n.si)) continue;
      if (n.si_no && flag(n.si_no)) continue;
      if (n.medallas && av.medallas.length < n.medallas) continue;
      if (n.legendario && !legVisible(n.legendario)) continue; // post-juego: capturado, o debilitado hasta la próxima Liga
      let { x, y } = n;
      if (n.aparta && tieneMedalla(n.aparta.medalla)) ({ x, y } = n.aparta);
      if (n.invisible) { this.actors.push({ kind: 'npc', def: n, x, y, dir: n.dir, invisible: true }); continue; }
      // cosas con las que se habla pero que no son personas (el carrito de Joseja): una imagen quieta
      if (n.img) { this.actors.push({ kind: 'npc', def: n, x, y, dir: n.dir, estatico: true, sprite: this.add.image(footX(x), footY(y) + 2, n.img).setOrigin(0.5, 1) }); continue; }
      // un bicho quieto en el mapa (el Tortugàs de la isla): se lucha una vez
      if (n.bicho) { if (!flag(`quieto_${n.id}`)) this.actors.push({ kind: 'npc', def: n, x, y, dir: n.dir, estatico: true, sprite: this.add.image(footX(x), footY(y) + 4, `b_frente_${n.bicho}`).setOrigin(0.5, 1).setScale(0.42) }); continue; }
      // hojas de 32×32 de 2 columnas (la Senyora de l'Albufera), flotando
      if (n.hoja) { this.actors.push({ kind: 'npc', def: n, x, y, dir: n.dir, estatico: true, sprite: this.add.sprite(footX(x), footY(y) + 2, `av2_${n.sprite}`, 0).setOrigin(0.5, 1).play(`av2_${n.sprite}_flota`) }); continue; }
      const a = add({ kind: 'npc', def: n, x, y, dir: n.dir, spriteId: n.sprite });
      if (n.escala) a.sprite.setScale(n.escala); // Borja, 1,5 veces más grande
    }
    for (const e of this.def.entrenadores || []) {
      const E = AV.entrenadores.entrenadores[e.id];
      // 'aparta': cuando ya le has ganado se quita del paso (la iaia de la Ruta 1)
      const [x, y] = e.aparta && vencido(e.id) ? [e.aparta.x, e.aparta.y] : [e.x, e.y];
      add({ kind: 'trainer', id: e.id, E, x, y, dir: e.dir, spriteId: E.sprite });
    }
    // objetos brillando en el suelo (se cogen con A, una vez)
    for (const o of this.def.suelo || []) {
      if (av.flags[`cogido_${o.id}`]) continue;
      const sprite = this.add.sprite(o.x * T + T / 2, (o.y + 1) * T, 'an_objeto_suelo', 0).setOrigin(0.5, 1).play('objeto_suelo');
      this.actors.push({ kind: 'item', def: o, x: o.x, y: o.y, sprite });
    }
    // rocas que se empujan (cuevas de Paterna): se quedan donde las dejas
    for (const r of this.def.rocas || []) {
      const [x, y] = av.flags[`roca_${r.id}`] || [r.x, r.y];
      if (x < 0) continue; // la del talaiot que ya tapa un hoyo
      const sprite = this.add.image(footX(x), (y + 1) * T, 'exterior/roca_empujable').setOrigin(0.5, 1);
      this.actors.push({ kind: 'roca', def: r, x, y, sprite });
    }
    // Marz en su gimnasio: espera arriba (se le ve al ganar a los 3 entrenadores) y, mientras, una sombra suya
    // aparece y desaparece de fondo con sus frases (no se le habla)
    if (this.def.marz) {
      const s = this.def.marz[0];
      this.marz = add({ kind: 'marz', id: 'marz', x: s.x, y: s.y, dir: s.dir, spriteId: 'marz' });
      this.marzT = 0;
      this.marzOn = this.marzTramo() >= 3;
      this.marz.sprite.setVisible(this.marzOn);
      this.sombra = this.add.sprite(0, 0, 'av_marz', standFrame('down')).setOrigin(0.5, 1).setAlpha(0.75).setVisible(false);
      this.sombraOn = false;
      this.marzText = addText(this, 0, 0, U.gimnasio.aparece, COLORS.acc).setOrigin(0.5, 1).setDepth(9600).setScrollFactor(0).setVisible(false);
      this.marzText.setWordWrapWidth(W - 24, true).setAlign('center');
    }
  }

  // el gimnasio de Marz: cuántos de sus 3 entrenadores has ganado (abre las puertas de tramo y da luz). 3 si ya
  // tienes la medalla.
  marzTramo() {
    if (!this.def.marz) return av.gimnasio;
    if (tieneMedalla('careta') || vencido('marz')) return 3;
    return (this.def.entrenadores || []).filter((e) => vencido(e.id)).length;
  }

  actorAt(x, y) { return this.actors.find((a) => a.x === x && a.y === y && !(a.kind === 'marz' && !this.marzOn)); }

  solidAt(x, y) {
    const M = this.M;
    if (x < 0 || y < 0 || x >= M.W || y >= M.H) return true;
    if (this.humoEn(x, y)) return true; // humo de la mascletà
    if (this.def.hoyos && this.hoyoAbierto(x, y)) return true; // hoyos del talaiot
    const p3 = this.pisableActo3(x, y);
    if (p3) return !!this.actorAt(x, y);
    if (p3 === false) return true;
    if (M.solid[y * M.W + x]) return true;
    const c = M.cell(x, y);
    if (c.puerta_tramo && this.marzTramo() < c.puerta_tramo) return true;
    if (this.cerrojoEn(x, y)) return true;
    return !!this.actorAt(x, y);
  }

  sortDepths() {
    this.player.setDepth(this.player.y);
    this.actors.forEach((a) => a.sprite?.setDepth(a.sprite.y));
    if (this.zz) this.zz.setPosition(this.player.x + 8, this.player.y - 30);
  }

  banner() {
    const name = U.mapas[av.mapa];
    if (!name || this.params.sinBanner) return;
    if (this.rotuloPueblo()) return;
    const t = addText(this, 8, 8, name, COLORS.ink).setScrollFactor(0).setDepth(9901);
    const g = this.add.graphics().setScrollFactor(0).setDepth(9900);
    g.fillStyle(0x14101e).fillRect(4, 4, t.width + 10, 16).fillStyle(0x2b1f4a).fillRect(5, 5, t.width + 8, 14);
    this.tweens.add({ targets: [t, g], alpha: 0, delay: 1600, duration: 400, onComplete: () => { t.destroy(); g.destroy(); } });
  }

  // ¿hay bloques nuevos en el chat del grupo? suena el aviso y el móvil se mueve
  revisarGrupo(primera = false) {
    const nuevos = avisosNuevos();
    const n = sinLeer();
    this.movilHud.setVisible(n > 0);
    this.globoHud.setVisible(n > 0);
    if (nuevos.length && !primera) {
      avSfx('texto');
      this.tweens.add({ targets: this.movilHud, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => this.movilHud.setAngle(0) });
    } else if (nuevos.length) this.time.delayedCall(600, () => avSfx('texto'));
  }

  // ---------- metro (Bitllet de metro) ----------

  // pueblos con centro a los que se puede ir: los visitados
  metroDestinos() {
    const L = AV.mapaMovil.lugares;
    return Object.keys(L).filter((id) => L[id].metro && av.lugares.includes(id));
  }

  // ¿se puede coger el metro aquí? true o el texto de por qué no
  metroPuede() {
    const L = AV.mapaMovil.lugares, M = U.metro;
    const centros = Object.values(L).map((l) => l.metro?.centro).filter(Boolean);
    const enCentro = centros.includes(av.mapa) || (this.def.exterior && (this.def.puertas || [])
      .some((p) => centros.includes(p.a) && Math.abs(p.x - av.x) <= 2 && Math.abs(p.y - av.y) <= 2)); // QA final: cualquier casilla junto a la puerta
    if (!enCentro) return M.soloCentro;
    const d = this.metroDestinos();
    if (d.length <= 1) return tx(M.nadaDonde, { x: d.map((id) => L[id].nombre).join(', ') || U.mapas[av.mapa] || '' });
    return true;
  }

  // abre el mapa para elegir pueblo y te lleva delante de su centro con un fundido
  async metro() {
    this.busy = true;
    const L = AV.mapaMovil.lugares;
    const id = await new Promise((res) => { this.scene.launch('AvMapa', { elegir: this.metroDestinos(), onClose: res }); this.scene.bringToTop('AvMapa'); });
    if (!id) { this.busy = false; return; }
    const aqui = Object.keys(L).find((k) => L[k].mapas.includes(av.mapa) && L[k].metro);
    if (id === aqui && L[id].metro.mapa === av.mapa) { await this.talk([['', tx(U.metro.yaAqui, { x: L[id].nombre })]]); return; }
    quitaObjeto('bitllet_metro');
    avSfx('puerta');
    const m = L[id].metro;
    Object.assign(av, { mapa: m.mapa, x: m.x, y: m.y, dir: m.dir || 'down' });
    guardar();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ metro: L[id].nombre }));
  }

  // ---------- el gimnasio a oscuras ----------

  setupDark() {
    this.dark = this.add.renderTexture(0, 0, W, H).setOrigin(0).setScrollFactor(0).setDepth(9000);
    if (this.def.oscuro === 'cueva' || this.def.oscuro === 'noche') {
      // cuevas: medio a oscuras, con tu luz y la de los faroles. 'noche': el cauce de noche, azulado, con farolas
      this.luces = this.def.luces || [];
      if (this.def.oscuro === 'noche') return;
      if (!flag('cuevaVista')) { setFlag('cuevaVista'); this.time.delayedCall(300, () => this.talk(U.cueva.entrar)); }
      return;
    }
    // antorchas: apagadas o encendidas según el tramo
    this.torches = (this.def.antorchas || []).map(([x, y, k]) => ({ x, y, k,
      img: this.add.image(x * T + 8, (y + 1) * T, 'interiores/marz_antorcha').setOrigin(0.5, 1).setDepth((y + 1) * T - 1) }));
    if (!flag('gimnasioVisto')) { setFlag('gimnasioVisto'); this.time.delayedCall(300, () => this.talk(U.gimnasio.entrar)); }
    // QA final: las paredes apenas se distinguían del suelo. Borde claro en cada lado de pared que da al suelo (se ve
    // donde llega la luz) y, con los 3 entrenadores ganados, alfombra encendida hasta Marz (caminoLuz)
    if (this.def.bordesPared) {
      const g = this.add.graphics().setDepth(-7), M = this.M;
      const pared = (x, y) => x < 0 || y < 0 || x >= M.W || y >= M.H || (M.solid[y * M.W + x] && !M.cell(x, y)?.puerta_tramo);
      g.lineStyle(2, 0xd8c8a0, 0.9);
      for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
        if (!pared(x, y)) continue;
        if (!pared(x, y - 1)) g.lineBetween(x * T, y * T + 1, (x + 1) * T, y * T + 1);
        if (!pared(x, y + 1)) g.lineBetween(x * T, (y + 1) * T - 1, (x + 1) * T, (y + 1) * T - 1);
        if (!pared(x - 1, y)) g.lineBetween(x * T + 1, y * T, x * T + 1, (y + 1) * T);
        if (!pared(x + 1, y)) g.lineBetween((x + 1) * T - 1, y * T, (x + 1) * T - 1, (y + 1) * T);
      }
    }
    if (this.def.caminoLuz) {
      this.alfombraLuz = this.add.graphics().setDepth(-7).setVisible(false);
      for (const [x, y] of this.def.caminoLuz) {
        this.alfombraLuz.fillStyle(0x8a1a1a, 1).fillRect(x * T + 2, y * T + 1, T - 4, T - 2);
        this.alfombraLuz.fillStyle(0xe0b040, 1).fillRect(x * T + 3, y * T + 1, 1, T - 2).fillRect(x * T + T - 4, y * T + 1, 1, T - 2);
      }
    }
  }

  updateDark(time) {
    if (!this.dark) return;
    if (this.luces) {
      const cam = this.cameras.main;
      const sx = (wx) => wx - cam.worldView.x, sy = (wy) => wy - cam.worldView.y;
      if (this.def.oscuro === 'noche') this.dark.clear().fill(0x0b1238, 0.6); else this.dark.clear().fill(0x05030a, 0.82);
      this.dark.erase('av_luz44', sx(this.player.x) - 44, sy(this.player.y - 10) - 44);
      for (const [x, y] of this.luces) this.dark.erase('av_luz44', sx(x * T + 8) - 44, sy(y * T - 4) - 44);
      return;
    }
    // gimnasio de Marz: todo encendido con la medalla. Si no, tu luz crece con cada entrenador ganado (1, 2, 3
    // casillas) y se encienden las antorchas del tramo en el que estás y el siguiente
    const n = this.marzTramo();
    const lights = tieneMedalla('careta') || vencido('marz');
    for (const t of this.torches) {
      const on = lights || (n > 0 && t.k <= n);
      t.img.setTexture(on ? 'interiores/marz_antorcha_on' : 'interiores/marz_antorcha');
      t.img.setScale(1, on ? 1 + Math.sin(time / 90 + t.x) * 0.03 : 1);
    }
    if (lights) {
      if (this.dark.visible) this.enciende?.forEach(([img, on]) => img.setTexture(on));
      this.dark.setVisible(false);
      return;
    }
    const cam = this.cameras.main;
    const sx = (wx) => wx - cam.worldView.x, sy = (wy) => wy - cam.worldView.y;
    this.dark.clear().fill(0x000000, 0.97);
    const r = [24, 40, 56, 72][Math.min(n, 3)];
    this.dark.erase(`av_luz${r}`, sx(this.player.x) - r, sy(this.player.y - 8) - r);
    for (const t of this.torches) if (n > 0 && t.k <= n) this.dark.erase('av_luz36', sx(t.x * T + 8) - 36, sy(t.y * T - 2) - 36);
    // con los 3 ganados, la alfombra hasta Marz se ve encendida entera
    if (this.alfombraLuz) {
      this.alfombraLuz.setVisible(n >= 3);
      if (n >= 3) for (const [x, y] of this.def.caminoLuz) this.dark.erase('av_luz24', sx(x * T + 8) - 24, sy(y * T + 8) - 24);
    }
    if (this.marz && this.marzOn) this.dark.erase('av_luz36', sx(this.marz.sprite.x) - 36, sy(this.marz.sprite.y - 12) - 36);
    if (this.sombraOn) this.dark.erase('av_luz24', sx(this.sombra.x) - 24, sy(this.sombra.y - 12) - 24);
  }

  // la sombra de Marz: cada 6 s aparece 1,8 s en un sitio de tu tramo (no a tu lado) con una de sus frases.
  // Con los 3 entrenadores ganados ya no se esconde: te espera arriba.
  updateMarz(delta) {
    if (!this.marz) return;
    const n = this.marzTramo();
    if (n >= 3) {
      if (!this.marzOn) { this.marzOn = true; this.marz.sprite.setVisible(true); }
      if (this.sombraOn) { this.sombraOn = false; this.sombra.setVisible(false); this.marzText.setVisible(false); }
      return;
    }
    if (this.busy && !this.sombraOn) return;
    this.marzT += delta;
    const cycle = 6000, on = 1800, t = this.marzT % cycle;
    if (t < on && !this.sombraOn && !this.busy) {
      const tramo = (this.def.tramos || []).findIndex((y0) => av.y >= y0);
      const sitios = (this.def.marzSombras?.[tramo] || []).filter(([x, y]) => Math.abs(x - av.x) + Math.abs(y - av.y) > 2);
      if (!sitios.length) return;
      const [x, y] = sitios[Math.floor(Math.random() * sitios.length)];
      const fr = U.gimnasio.marzFrases;
      this.sombra.setPosition(footX(x), footY(y)).setFrame(standFrame(['down', 'left', 'right'][Math.floor(Math.random() * 3)])).setDepth(footY(y)).setVisible(true);
      this.marzText.setText(fr[Math.floor(Math.random() * fr.length)]).setVisible(true);
      // la frase, entera dentro de la pantalla
      // (fija en la pantalla, no en el mapa: si no, al andar la cámara la sacaba por un lado)
      const v = this.cameras.main.worldView, hw = Math.min(this.marzText.width, W - 16) / 2 + 4;
      this.marzText.setPosition(Phaser.Math.Clamp(footX(x) - v.x, hw, W - hw), Math.max(footY(y) - 34 - v.y, 30));
      this.sombraOn = true;
      sfx.cursor();
    } else if (t >= on && this.sombraOn) {
      this.sombraOn = false;
      this.sombra.setVisible(false);
      this.marzText.setVisible(false);
    }
  }

  // ---------- andar ----------

  tryStep(dir) {
    av.dir = dir;
    this.player.setFrame(standFrame(dir));
    // ¿puerta o salida?
    const door = (this.def.puertas || []).find((p) => p.x === av.x && p.y === av.y && p.dir === dir);
    if (door) { this.useDoor(door); return; }
    // en la torre de Joseja no se corre (si lo intentas, te echan a la entrada)
    if (this.correrProhibido()) return;
    const [dx, dy] = DELTA[dir];
    const nx = av.x + dx, ny = av.y + dy;
    this.quieto = 0;
    // bancal: se salta hacia abajo, dos casillas
    if (dir === 'down' && this.M.cell(nx, ny)?.bancal && !this.solidAt(nx, ny + 1)) { this.saltar(nx, ny + 1); return; }
    // roca: se empuja si detrás hay sitio
    const roca = this.actors.find((a) => a.kind === 'roca' && a.x === nx && a.y === ny);
    if (roca) { this.empujar(roca, dx, dy); return; }
    this.pasoBarca(nx, ny);
    // un objeto del suelo: chocar con él también lo coge
    const item = this.actors.find((r) => r.kind === 'item' && r.x === nx && r.y === ny);
    if (item && !this.busy) { this.coger(item); return; }
    // lo que se activa al chocar (la escalera de la torre de Joseja): con una pulsación nueva, no manteniendo
    const choca = this.actorAt(nx, ny);
    if (choca?.def?.alChocar && input.dir === dir && !this.busy) { this.hablarCon(choca); return; }
    if (this.solidAt(nx, ny)) {
      // QA final: empujando la fachada justo al lado de la puerta (la otra casilla del felpudo) también se entra
      // (las puertas se cruzan desde su casilla mirando hacia dentro: aquí, la casilla de al lado de la tuya)
      const lado = (dir === 'up' || dir === 'down') ? [[av.x - 1, av.y], [av.x + 1, av.y]] : [[av.x, av.y - 1], [av.x, av.y + 1]];
      const pl = this.def.exterior && !this.busy && lado.map(([x, y]) => (this.def.puertas || []).find((p) => p.x === x && p.y === y && p.dir === dir && AV.mapas.mapas[p.a] && !AV.mapas.mapas[p.a].exterior)).find(Boolean);
      if (pl && !this.actorAt(pl.x, pl.y)) { this.useDoor(pl); return; }
      sfx.bump(); return;
    }
    // la puerta de un edificio también vale desde la casilla de delante: al pisarla hacia dentro, entras
    const puerta = this.puertaDeEdificio(nx, ny, dir);
    this.walk = { fx: av.x, fy: av.y, tx: nx, ty: ny, t: 0, puerta };
    av.x = nx; av.y = ny;
    this.player.play(`av_${this.protaKey()}_andar_${dir}`, true);
    this.player.anims.timeScale = AV.reglas.pasos.msPorCasilla / this.msPaso();
  }

  // ¿en (x, y) hay una puerta de la calle a un interior que se cruza hacia dir? (las de las rutas, no)
  puertaDeEdificio(x, y, dir) {
    if (!this.def.exterior) return null;
    return (this.def.puertas || []).find((p) => p.x === x && p.y === y && p.dir === dir && AV.mapas.mapas[p.a] && !AV.mapas.mapas[p.a].exterior) || null;
  }

  // hoja del prota: andando o en la Valenbisi (solo fuera)
  protaKey() {
    if (flag('barcaOn')) return `${prota()}_barca`;
    if (flag('valenbisiOn') && this.def.exterior) return `${prota()}_bici`;
    return flag('sudaderaOn') ? `${prota()}_sudadera` : prota(); // la Sudadera Rinoseronte (el grupo entero)
  }

  ponerBici() {
    const k = `av_${this.protaKey()}`;
    if (this.player.texture.key !== k) this.player.setTexture(k, standFrame(av.dir));
    this.bici?.setAlpha(flag('valenbisiOn') ? 1 : 0.55);
  }

  saltar(x, y) {
    this.busy = true;
    avSfx('bancal');
    const fy = this.player.y;
    av.x = x; av.y = y;
    this.player.setFrame(standFrame('down'));
    this.tweens.add({ targets: this.player, x: footX(x), duration: 360 });
    this.tweens.add({ targets: this.player, y: { from: fy, to: fy - 12 }, duration: 140, ease: 'Sine.easeOut', yoyo: false,
      onComplete: () => this.tweens.add({ targets: this.player, y: footY(y), duration: 220, ease: 'Sine.easeIn', onComplete: () => { this.busy = false; this.sortDepths(); this.walked = true; this.after(); this.walked = false; } }) });
  }

  empujar(r, dx, dy) {
    const tx = r.x + dx, ty = r.y + dy;
    if (this.def.hoyos && this.hoyoAbierto(tx, ty) && !this.actorAt(tx, ty)) { this.taparHoyo(r, tx, ty); return; }
    if (this.solidAt(tx, ty) || (this.def.puertas || []).some((q) => q.x === tx && q.y === ty)) { sfx.bump(); return; }
    r.x = tx; r.y = ty;
    av.flags[`roca_${r.def.id}`] = [tx, ty];
    avSfx('choque');
    this.busy = true;
    this.tweens.add({ targets: r.sprite, x: footX(tx), y: (ty + 1) * T, duration: 260, onComplete: () => { this.busy = false; this.sortDepths(); } });
  }

  async useDoor(p) {
    if (p.viaje) { this.salirViaje(p); return; } // la salida de un viaje (Breslavia: al aeropuerto, con la mochila)
    if (p.cerrada) { this.talk([['', U.carteles[p.cerrada] || U.eventos.cerrado]]); return; }
    // primero las medallas (la Catedral y la Ciudad de las Artes piden 8) y después, si aún no está hecho, 'próximamente'
    if (this.puertaBloqueada(p)) {
      const c = U.carteles[p.cerrada_hasta];
      if (Array.isArray(c)) { this.retrato(c[0][0] === 'BORJA' ? 'cameo_borja' : null); await this.talk(c); this.quitarRetrato(); return; }
      this.talk([['', c || U.eventos.medallasCerrado]]);
      return;
    }
    if (p.proximament) { this.talk(U.eventos.proximament); return; }
    if (this.puertaFalta(p)) {
      const c = U.carteles[p.cartel_flag] || [['', U.eventos.cerrado]];
      this.retrato({ BORJA: 'cameo_borja', FREDY: 'fredy' }[c[0][0]] || null); await this.talk(c); this.quitarRetrato(); return;
    }
    // en ningún gimnasio se entra sin bichos (alguien en la puerta te manda al casal)
    if (gimnasios.salas[p.a] && !av.equipo.length) { this.retrato('vigilant'); await this.talk(U.gimnasio.sinBichos); this.quitarRetrato(); return; }
    if (p.necesita === 'inicial' && !flag('inicial')) { this.talk(U.eventos.sinBicho); return; }
    if (p.liga) { this.busy = true; const si = await this.puertaLiga(p); this.busy = false; if (!si) return; }
    this.busy = true;
    const dest = AV.mapas.mapas[p.a];
    if (!avSfx('puerta')) sfx.page();
    // la puerta se abre al entrar en un edificio
    if (this.def.exterior && !dest.exterior && p.dir === 'up') {
      const d = this.add.sprite(av.x * T, av.y * T, 'an_puerta', 0).setOrigin(0, 1).setDepth(this.player.depth + 1);
      await new Promise((r) => { d.once('animationcomplete', r); d.play('puerta'); });
    }
    Object.assign(av, { mapa: p.a, x: p.ax, y: p.ay, dir: p.dirLlegada || av.dir });
    // al entrar en un edificio te bajas de la bici
    if (!dest.exterior) av.flags.valenbisiOn = false;
    // se guarda en cada cambio de mapa (antes solo al entrar en un edificio: al continuar aparecías en la última
    // puerta, p. ej. la del gimnasio, aunque hubieras seguido por la ruta)
    guardar();
    this.cameras.main.fadeOut(180, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ porPuerta: true }));
  }

  // después de cada paso (y al llegar al mapa)
  after() {
    if (this.busy) return;
    // eventos de casilla
    for (const e of this.def.eventos || []) {
      // hasta_x / hasta_y: el evento ocupa una tira de casillas (una fila o columna entera que no se pueda rodear)
      if (av.x < e.x || av.x > (e.hasta_x ?? e.x) || av.y < e.y || av.y > (e.hasta_y ?? e.y)) continue;
      if (e.si_no && (flag(e.si_no) || vencido(e.si_no))) continue;
      if (e.si && !flag(e.si)) continue;
      if (e.medalla && !tieneMedalla(e.medalla)) continue;
      if (e.accion === 'sinBicho') { this.pushBack(U.eventos.sinBicho); return; }
      if (e.accion === 'fredy2') { this.fredy2(); return; }
      if (e.accion === 'fredy') { this.fredyEvento(e.id); return; }
      if (e.accion === 'teamVisto') { this.teamVisto(); return; }
      if (e.accion === 'agujero') { this.caer(e); return; }
      if (e.accion === 'javi') { this.javiNave(); return; }
      if (e.accion === 'albufera') { this.escenaAlbufera(); return; }
    }
    // Fredy te espera en la puerta del casal
    if (av.mapa === 'marxalenes' && flag('fredyPorta')) {
      const f = this.actors.find((a) => a.def?.id === 'fredyPorta');
      if (f && Math.abs(f.x - av.x) + Math.abs(f.y - av.y) === 1) { this.fredy1(f); return; }
    }
    if (this.pasoFinal()) return;
    if (this.pasoActo2()) return;
    if (this.pasoActo3()) return;
    if (this.checkTrainers()) return;
    // sofás-trampa del gimnasio de Félix: te sientas solo y pierdes 2 s (cuentan como quieto)
    if ((this.def.trampas || []).some(([x, y]) => x === av.x && y === av.y) && this.walked) { this.sentarse(); return; }
    // hierba alta (se mueve al pisarla)
    const g = this.M.grass[av.y * this.M.W + av.x];
    if (g && this.walked) {
      if (!this.M.cell(av.x, av.y).oculta) {
        const h = this.add.sprite(av.x * T, (av.y + 1) * T, 'an_hierba_pisada', 0).setOrigin(0, 1).setDepth(this.player.depth + 1);
        h.play('hierba_pisada').once('animationcomplete', () => h.destroy());
      }
      const Z = AV.encuentros[av.mapa]?.[g];
      if (Z && !(av.flags.repelente > 0) && Math.random() < Z.prob) this.wild(Z);
    }
  }

  pushBack(list) {
    this.busy = true;
    say(this, list).then(() => {
      const [dx, dy] = DELTA[OPP[av.dir]];
      if (!this.solidAt(av.x + dx, av.y + dy)) { av.x += dx; av.y += dy; this.player.setPosition(footX(av.x), footY(av.y)); }
      av.dir = OPP[av.dir];
      this.player.setFrame(standFrame(av.dir));
      this.busy = false;
    });
  }

  // ---------- hablar ----------

  talk(list, v) { this.busy = true; return say(this, list, v).then((r) => { this.busy = false; return r; }); }

  async interact() {
    const [dx, dy] = DELTA[av.dir];
    let x = av.x + dx, y = av.y + dy;
    // por encima de los mostradores
    if ((this.M.cell(x, y)?.atraves || this.M.over[y * this.M.W + x]) && !this.actorAt(x, y)) { x += dx; y += dy; }
    const a = this.actorAt(x, y);
    if (a) {
      await this.talkTo(a);
      // al acabar de hablar, el retrato fuera siempre (QA tramo 2: tras curar se quedaba en la esquina sin caja)
      if (this.ret && this.sys.isActive() && !this.scene.isActive('Dialog') && !this.busy) this.quitarRetrato();
      return;
    }
    const c = (this.def.carteles || []).find((s) => s.x === av.x + dx && s.y === av.y + dy && (!s.si || flag(s.si)) && !(s.si_no && flag(s.si_no)));
    if (c) { this.talk([['', U.carteles[c.texto]]]); return; }
    if (await this.interactActo3b()) return;
    if (await this.interactActo3()) return;
    const cell = this.M.cell(av.x + dx, av.y + dy);
    if (cell?.puerta_tramo && this.marzTramo() < cell.puerta_tramo) { this.talk([['', U.gimnasio.bloqueado]]); return; }
    // la placa de la flecha de una puerta (en su casilla o mirándola desde la de delante) se lee: dice adónde lleva
    const p = this.puertaDeEdificio(av.x, av.y, av.dir) || this.puertaDeEdificio(av.x + dx, av.y + dy, av.dir);
    if (p) { this.talk([['', tx(U.eventos.placaPuerta, { l: U.mapas[p.a] || '' })]]); return; }
    // la señal de una salida (en su casilla, mirando hacia fuera): adónde lleva
    const sal = this.salidaAqui(av.x, av.y, av.dir);
    if (sal) this.talk([['', tx(U.eventos.placaSalida, { l: sal.texto })]]);
  }

  face(a) {
    if (!a.sprite || a.estatico) return;
    a.dir = OPP[av.dir];
    a.sprite.setFrame(standFrame(a.dir));
  }

  // retrato grande del que habla (entrenadores/<retrato>.png), encima de la caja de diálogo, a la derecha.
  // reto = la pose de reto (<retrato>_reto.png) si existe.
  // id de los retratos con expresión de un retrato de entrenadores/ (o null si no tiene)
  caraId(key) {
    const C = AV.reglas.caras, id = C.alias[key] || key;
    return C.ids.includes(id) ? id : null;
  }

  retrato(key, reto = false, cara = null) {
    if (!key) return;
    this.registry.set('colorNombre', colorDe(key));
    const id = this.caraId(key);
    let k = reto && this.textures.exists(`ent_${key}_reto`) ? `ent_${key}_reto` : `ent_${key}`;
    if (id) k = `cara_${id}_${cara || (reto ? 'chulo' : 'neutral')}`; // con caras: chulo al retar
    if (!this.textures.exists(k)) return;
    this.retInfo = { key, reto, id };
    this.retAuto = false;
    this.registry.set('retrato', true);
    // QA final: los retratos grandes se escalan para que no tapen media pantalla
    const cabe = (im) => im.setScale(Math.min(1, Math.max(60, H - 120) / im.height, 120 / im.width));
    if (this.ret) { cabe(this.ret.setTexture(k)); return; }
    const x = W - 6;
    this.ret = cabe(this.add.image(x + 28, H - 66, k).setOrigin(1, 1).setScrollFactor(0).setDepth(9800).setAlpha(0));
    this.tweens.add({ targets: this.ret, x, alpha: 1, duration: 180, ease: 'Cubic.easeOut' });
  }

  // cada línea de diálogo: si habla alguien con caras, su retrato con la cara de la línea
  // (si no lleva cara: neutral, o chulo si es el que nos ha retado). Sin retrato abierto, solo si la línea marca cara.
  caraLinea({ desde, name, cara }) {
    if (desde !== 'AvWorld' || !this.scene.isActive()) return;
    const id = AV.reglas.caras.quien[name];
    if (!id) return;
    if (!this.ret && !cara) return;
    const reto = this.retInfo?.id === id && this.retInfo.reto;
    const k = `cara_${id}_${cara || (reto ? 'chulo' : 'neutral')}`;
    if (!this.textures.exists(k)) return;
    if (this.ret) { this.ret.setTexture(k); this.caraActual = k; return; }
    this.retrato(id, false, cara);
    if (this.ret) this.ret.setDepth(9860); // por encima de las escenas ilustradas, como en la cremà
    this.retAuto = true; // lo ha abierto la línea: se quita al acabar el diálogo
    this.caraActual = k;
  }

  quitarRetrato() {
    this.retInfo = null; this.retAuto = false; this.caraActual = null;
    this.registry.set('retrato', false);
    this.registry.set('colorNombre', null);
    const r = this.ret;
    if (!r) return;
    this.ret = null;
    this.tweens.add({ targets: r, x: r.x + 28, alpha: 0, duration: 150, onComplete: () => r.destroy() });
  }

  retratoDe(a) {
    if (a.kind === 'marz') return AV.entrenadores.entrenadores.marz.retrato;
    if (a.kind === 'trainer') return a.E.retrato;
    return a.def?.retrato;
  }

  async talkTo(a) {
    this.retrato(this.retratoDe(a));
    await this.hablarCon(a);
    if (!this.enCombate) this.quitarRetrato();
  }

  async hablarCon(a) {
    this.busy = true;
    if (a.kind === 'marz') { if (await this.revancha('marz')) return; await this.talkMarz(); return; }
    if (a.kind === 'item') { await this.coger(a); return; }
    this.face(a);
    if (a.kind === 'trainer') {
      const L = U.entrenadores[a.id];
      // 'despuesAntes': lo que dice mientras no se cumpla 'despuesSi' (Marc, en la torre, hasta que aparece Joseja)
      const desp = L.despuesSi && !flag(L.despuesSi) ? L.despuesAntes : L.despues;
      if (vencido(a.id)) { await this.talk([[a.E.nombre.toUpperCase(), desp || L.gana]]); return; }
      this.trainerBattle(a);
      return;
    }
    if (a.kind === 'roca') { await this.talk([['', U.cueva.roca]]); return; }
    const n = a.def;
    if (n.accion === 'curar') { await this.cis(); return; }
    if (n.accion === 'nerea') { await this.nerea(); return; }
    if (n.accion === 'intercambioFalla') { await this.intercambioFalla(); return; }
    if (n.accion === 'felixSofa') { await this.felixSofa(a); return; }
    // de campeón, Félix ofrece la revancha antes que su charla de siempre (si no, nunca llegaba a hablarFinal)
    if (n.accion === 'felixLider' && flag('campeon') && (await this.revancha('felix'))) return;
    if (n.accion === 'felixLider') { await this.felixLider(a); return; }
    if (n.accion === 'trastero') { this.overlay('AvTrastero', {}); return; }
    if (n.accion === 'tienda') {
      // las tiendas de los viajes llevan su lista y sus textos (mapas_aventura.json: lista, hola, adios)
      await say(this, n.hola ? textoViaje(n.hola) : U.tienda.hola);
      this.quitarRetrato();
      await new Promise((res) => this.overlay('AvShop', { lista: n.lista }, res));
      this.busy = true;
      this.retrato(this.retratoDe(a));
      await this.talk(n.adios ? textoViaje(n.adios) : U.tienda.adios);
      return;
    }
    if (n.accion === 'apunta') { await this.apunta(a); return; }
    if (await this.hablarGrupo(a)) return;
    if (await this.hablarViajes(a)) return;
    if (await this.hablarFinal(a)) return;
    if (await this.hablarActo3c(a)) return;
    if (await this.hablarActo3b(a)) return;
    if (await this.hablarActo3(a)) return;
    if (await this.hablarActo2(a)) return;
    // la Bichodex completa: la madre te da el diploma (se vuelve a ver desde el carnet)
    if (n.id === 'mare' && flag('inicial') && AV.bichos.bichos.every((b) => av.capturados.includes(b.id))) {
      if (!flag('diploma')) {
        await say(this, U.diploma.madre);
        setFlag('diploma'); av.flags.diplomaFecha = new Date().toISOString().slice(0, 10);
        jingle(this, 'jingle_medalla');
        await say1(this, U.diploma.recibe);
        guardar();
        await new Promise((r) => { this.scene.launch('AvDiploma', { onClose: r }); this.scene.bringToTop('AvDiploma'); });
        this.busy = false;
        return;
      }
      await say(this, U.diploma.despues);
    }
    // de Baleares: la caja de ensaimadas de Sara (aplastada)
    if (n.id === 'mare' && flag('cajaEnsaimadas') && !flag('ensaimadasMadre')) { setFlag('ensaimadasMadre'); guardar(); await this.talk(U.npcs.mareEnsaimadas); return; }
    if (n.id === 'mare' && flag('inicial')) {
      await say(this, U.npcs.mareDespues);
      curarTodo();
      guardar();
      jingle(this, 'jingle_curar');
      await this.talk(U.npcs.mareCura);
      return;
    }
    if (n.id === 'guardia' && tieneMedalla('careta')) { await this.talk(U.npcs.guardiaOk); return; }
    if (n.guia) { await this.talk([[U.guia.nombre, this.textoGuia()]]); return; }
    // los que curan por el camino (la fuente de la Ruta 4)
    if (n.cura) { await this.talk(U.npcs[n.habla]); curarTodo(); guardar(); jingle(this, 'jingle_curar'); return; }
    await this.talk(U.npcs[n.habla] || [['', '...']]);
  }

  overlay(key, data, onClose) {
    this.busy = true;
    this.scene.launch(key, { ...data, onClose: (r) => { this.busy = false; if (onClose) onClose(r); } });
    this.scene.bringToTop(key);
  }

  async coger(a) {
    const o = a.def;
    addObjeto(o.objeto, o.n || 1);
    setFlag(`cogido_${o.id}`);
    a.sprite.destroy();
    this.actors = this.actors.filter((x) => x !== a);
    jingle(this, 'jingle_objeto');
    await this.talk([['', tx(U.eventos.encontrado, { o: U.objetos[o.objeto].nombre, n: o.n || 1 }) + ' ' + tx(U.eventos.llevas, { n: av.bolsa[o.objeto] })]]);
  }

  // la máquina de horchata se llena con tantas Taronjas como bichos llevas, brilla y se vacía
  async maquinaCurar() {
    const m = this.maquina;
    jingle(this, 'jingle_curar');
    if (!m) { this.cameras.main.flash(500, 255, 255, 255); await new Promise((r) => this.time.delayedCall(1200, r)); return; }
    const n = Math.min(6, av.equipo.length);
    for (let i = 1; i <= n; i++) { m.setFrame(i); beep(520 + i * 60, 0.06, 'square', 0.04); await new Promise((r) => this.time.delayedCall(260, r)); }
    for (let i = 0; i < 4; i++) { m.setTint(i % 2 ? 0xffffff : 0xa8ffb8); await new Promise((r) => this.time.delayedCall(150, r)); }
    m.clearTint();
    this.cameras.main.flash(300, 255, 255, 255);
    await new Promise((r) => this.time.delayedCall(300, r));
    m.setFrame(0);
  }

  async cis() {
    const C = this.textosCentro();
    await say(this, C.hola);
    const r = await say1(this, C.pregunta, {}, [C.si || U.centro.si, C.no || U.centro.no], C.nombre || 'CIS');
    if (r === 0) {
      curarTodo();
      av.centro = { mapa: AV.mapas.mapas[av.mapa]?.respawn ? av.mapa : 'centro' };
      guardar(); // autoguardado al curar
      await this.maquinaCurar();
      await new Promise((res) => this.time.delayedCall(400, res));
      await this.talk(C.fin);
    } else await this.talk(C.adios);
  }

  // ---------- historia ----------

  async apunta(a) {
    const A = U.apunta;
    await say(this, A.hola);
    const id = await new Promise((res) => { this.scene.launch('AvInicial', { onClose: res }); this.scene.bringToTop('AvInicial'); });
    if (!id) { this.busy = false; return; }
    const suyo = AV.entrenadores.ventaja[id];
    regalarInicial(id, AV.reglas.inicio.nivelInicial);
    setFlag('inicial');
    setFlag('fredyPorta');
    setFlag('fredyEligio', suyo);
    setFlag('miInicial', id);
    guardar();
    this.updateTaronjas();
    // con el inicial, unas Horchatas para el primer combate con Fredy (reglas > inicio > conInicial)
    const CI = AV.reglas.inicio.conInicial || {};
    Object.entries(CI).forEach(([k, n]) => { av.bolsa[k] = (av.bolsa[k] || 0) + n; });
    guardar();
    await say(this, A.elegido.slice(0, 2), { x: especie(id).nombre, y: especie(suyo).nombre });
    if (CI.horchata) await say1(this, tx(A.conInicialObj, { h: CI.horchata, hh: av.bolsa.horchata }));
    await say(this, A.elegido.slice(2));
    // Fredy se va a esperarte a la puerta
    a.sprite.play('av_fredy_andar_down');
    this.tweens.add({ targets: a.sprite, alpha: 0, y: a.sprite.y + 24, duration: 500, onComplete: () => { a.sprite.destroy(); this.actors = this.actors.filter((b) => b !== a); this.busy = false; } });
  }

  async fredy1(f) {
    this.busy = true;
    this.face(f);
    this.exclaim(f.sprite);
    await new Promise((r) => this.time.delayedCall(500, r));
    this.retrato('fredy', true);
    await say(this, U.apunta.reto);
    this.battle({ tipo: 'entrenador', id: 'fredy1' });
  }

  async fredy2() {
    this.busy = true;
    const F = this.def.fredy;
    const s = this.add.sprite(footX(F.x), footY(F.y), 'av_fredy', standFrame('down')).setOrigin(0.5, 1).setDepth(footY(F.y));
    this.exclaim(s);
    await new Promise((r) => this.time.delayedCall(500, r));
    // baja hasta ponerse delante de ti
    const ty = av.y - 1;
    s.play('av_fredy_andar_down');
    await new Promise((r) => this.tweens.add({ targets: s, x: footX(av.x), y: footY(ty), duration: 120 * Math.max(1, ty - F.y), onComplete: r }));
    s.stop().setFrame(standFrame('down'));
    av.dir = 'up';
    this.player.setFrame(standFrame('up'));
    this.retrato('fredy', true);
    await say(this, U.fredy2.llega);
    this.battle({ tipo: 'entrenador', id: 'fredy2' });
  }

  // Fredy baja desde def.fredy hasta ponerse delante de ti (Ruta 1: fredy2, Burjassot: fredy3)
  async fredyEvento(id) {
    this.busy = true;
    const F = this.def.fredy;
    const s = this.add.sprite(footX(F.x), footY(F.y), 'av_fredy', standFrame('down')).setOrigin(0.5, 1).setDepth(footY(F.y));
    this.exclaim(s);
    await new Promise((r) => this.time.delayedCall(500, r));
    const ty = av.y - 1;
    s.play('av_fredy_andar_down');
    await new Promise((r) => this.tweens.add({ targets: s, x: footX(av.x), y: footY(ty), duration: 120 * Math.max(1, ty - F.y), onComplete: r }));
    s.stop().setFrame(standFrame('down'));
    av.dir = 'up';
    this.player.setFrame(standFrame('up'));
    this.retrato('fredy', true);
    await say(this, U[id].llega);
    this.battle({ tipo: 'entrenador', id });
  }

  // Burjassot: el chaval llora, el recluta del Team Visto baja del campus y te reta (docs/aventura-historia.md, acto 1)
  async teamVisto() {
    this.busy = true;
    music('team_visto');
    const chaval = this.actors.find((a) => a.def?.id === 'xiquetPetardet');
    const rec = this.actors.find((a) => a.def?.id === 'reclutaBurj');
    if (chaval) { this.face(chaval); this.retrato('clase_chaval'); await say(this, U.visto.llora); this.quitarRetrato(); }
    if (rec) {
      this.exclaim(rec.sprite);
      await new Promise((r) => this.time.delayedCall(500, r));
      const ty = av.y - 1;
      rec.sprite.play('av_clase_recluta_visto_andar_down');
      await new Promise((r) => this.tweens.add({ targets: rec.sprite, x: footX(av.x), y: footY(ty), duration: 130 * Math.max(1, ty - rec.y), onComplete: r }));
      rec.sprite.stop().setFrame(standFrame('down'));
      Object.assign(rec, { x: av.x, y: ty });
    }
    av.dir = 'up';
    this.player.setFrame(standFrame('up'));
    this.retrato('clase_recluta_visto', true);
    await say(this, U.visto.baja);
    await say(this, [['RECLUTA', U.entrenadores.recluta_burjassot.reto]]);
    this.battle({ tipo: 'entrenador', id: 'recluta_burjassot' });
  }

  // agujero de la cueva: te caes a la sala de abajo
  caer(e) {
    this.busy = true;
    avSfx('bancal');
    this.tweens.add({ targets: this.player, scale: 0.2, alpha: 0, duration: 380, onComplete: () => {
      Object.assign(av, { mapa: e.a, x: e.ax, y: e.ay, dir: 'down' });
      this.cameras.main.fadeOut(160, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ cayendo: true }));
    } });
  }

  // gimnasio de Félix: sofá-trampa
  async sentarse() {
    this.busy = true;
    this.player.stop().setFrame(standFrame('down'));
    this.zzMostrar(true);
    await this.talk([['', U.felix.sentado]]);
    this.busy = true;
    // los 2 s sentado son la penalización; mientras tanto no cuenta el sueño
    this.sentado = true;
    await new Promise((r) => this.time.delayedCall((this.def.dormir?.trampa || 2) * 1000, r));
    this.sentado = false;
    // al levantarte te quedan 2 s para moverte antes de quedarte frito
    this.quieto = Math.max(0, ((this.def.dormir?.segundos || 3) - (this.def.dormir?.margenTrampa || 2)) * 1000);
    this.zzMostrar(false);
    this.busy = false;
  }

  zzMostrar(on) {
    if (on && !this.zz) {
      this.zz = this.add.image(this.player.x + 8, this.player.y - 30, 'interiores/felix_burbuja').setOrigin(0, 1).setDepth(9600);
      this.tweens.add({ targets: this.zz, y: '-=3', duration: 500, yoyo: true, repeat: -1 });
    }
    if (!on && this.zz) { this.zz.destroy(); this.zz = null; }
  }

  // 'Si te paras, te duermes': quieto en alfombra → a la entrada
  updateDormir(delta) {
    const D = this.def.dormir;
    if (!D) return;
    const enAlfombra = this.M.cell(av.x, av.y)?.alfombra;
    if (this.walk || !enAlfombra || this.scene.isActive('Dialog') || this.enCombate) {
      if (this.walk || !enAlfombra) this.quieto = 0;
      if (!this.busy) this.zzMostrar(false);
      return;
    }
    if (this.sentado || (this.busy && !this.zz)) return;
    this.quieto += delta;
    if (this.quieto > D.segundos * 500) this.zzMostrar(true);
    if (this.quieto >= D.segundos * 1000) {
      this.quieto = 0;
      this.busy = true;
      this.zzMostrar(false);
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        const [x, y, d] = D.entrada;
        Object.assign(av, { x, y, dir: d });
        this.player.setPosition(footX(x), footY(y)).setFrame(standFrame(d));
        this.sortDepths();
        this.cameras.main.fadeIn(400, 0, 0, 0);
        this.talk([['', U.felix.frito]]);
      });
    }
  }

  async felixSofa(a) {
    if (!flag('cremaetFelix')) { await this.talk(U.felix.sofa); return; }
    await say(this, U.felix.cremaet);
    setFlag('felixDespierto');
    guardar();
    // se levanta y se va al fondo del gimnasio
    a.sprite.play('av_lider_felix_andar_up');
    this.tweens.add({ targets: a.sprite, y: a.sprite.y - 60, alpha: 0, duration: 800, onComplete: () => {
      a.sprite.destroy();
      this.actors = this.actors.filter((b) => b !== a);
      const n = this.def.npcs.find((x) => x.id === 'felixLider');
      const b = { kind: 'npc', def: n, x: n.x, y: n.y, dir: n.dir, spriteId: n.sprite };
      b.sprite = this.add.sprite(footX(n.x), footY(n.y), `av_${n.sprite}`, standFrame(n.dir)).setOrigin(0.5, 1);
      this.actors.push(b);
      this.sortDepths();
      this.busy = false;
    } });
  }

  async felixLider() {
    if (tieneMedalla('coixi')) { await this.talk(U.felix.despues); return; }
    this.retrato('lider_felix', true);
    await say(this, [['FÉLIX', U.entrenadores.felix.reto]]);
    this.battle({ tipo: 'entrenador', id: 'felix' });
  }

  // Nerea, psicóloga de bichos: lo a gusto que está el primero del equipo (amistad)
  async nerea() {
    const N = U.nerea;
    await say(this, N.hola);
    const m = av.equipo[0];
    const a = m?.amistad ?? 70;
    const i = a < 90 ? 0 : a < 140 ? 1 : a < 200 ? 2 : 3;
    await say(this, [['NEREA', tx(N.niveles[i], { x: m ? nombreDe(m) : '' })]]);
    await this.talk(N.adios);
  }

  // Fran y Sara (la falla de la Ruta 2): te cambian un bicho suyo por uno tuyo concreto
  async intercambioFalla() {
    const F = U.falla;
    await say(this, [['', F.hola]]);
    const pend = F.trato.filter((t) => !flag(`falla_${t.dan}`));
    if (!pend.length) { await this.talk([['', F.nada]]); return; }
    for (const t of pend) {
      const dan = especie(t.dan).nombre, piden = especie(t.piden).nombre;
      const i = av.equipo.findIndex((m) => m.id === t.piden);
      if (i < 0) { await say(this, [[t.de.toUpperCase(), tx(F.noTienes, { x: dan, y: piden })]]); continue; }
      const r = await say1(this, tx(F.oferta, { x: dan, y: piden }), {}, [F.si, F.no], t.de.toUpperCase());
      if (r !== 0) continue;
      const viejo = av.equipo[i];
      const nuevo = crearBicho(t.dan, viejo.nivel);
      Object.assign(nuevo, { mote: t.mote, ot: t.de, expX: 1.5 });
      av.equipo[i] = nuevo;
      visto(t.dan); capturado(t.dan);
      setFlag(`falla_${t.dan}`);
      guardar();
      jingle(this, 'jingle_captura');
      await say(this, [['', tx(F.hecho, { x: nombreDe(viejo), y: nombreDe(nuevo) })]]);
    }
    this.busy = false;
  }

  async talkMarz() {
    if (vencido('marz') || tieneMedalla('careta')) { this.face(this.marz); await this.talk([['MARZ', U.entrenadores.marz.despues]]); return; }
    this.marz.dir = OPP[av.dir];
    this.marz.sprite.setFrame(standFrame(this.marz.dir));
    this.retrato(AV.entrenadores.entrenadores.marz.retrato, true);
    await say(this, [['MARZ', U.entrenadores.marz.reto]]);
    this.battle({ tipo: 'entrenador', id: 'marz' });
  }

  exclaim(sprite) {
    sfx.notif();
    // ui/emotes/emote_exclamacion: sale de golpe encima de la cabeza
    const t = this.add.image(sprite.x, sprite.y - 32, 'emote_exclamacion').setOrigin(0.5, 1).setDepth(9700).setScale(0.2);
    this.tweens.add({ targets: t, scale: 1, y: t.y - 3, duration: 160, ease: 'Back.easeOut', onComplete: () => this.time.delayedCall(520, () => t.destroy()) });
  }

  // ¿te ve algún entrenador? (en línea recta, hasta su 'vista', sin nada en medio)
  checkTrainers() {
    for (const a of this.actors) {
      if (a.kind !== 'trainer' || vencido(a.id) || !a.E.vista) continue;
      const [dx, dy] = DELTA[a.dir];
      for (let i = 1; i <= a.E.vista; i++) {
        const x = a.x + dx * i, y = a.y + dy * i;
        if (x === av.x && y === av.y) { this.seen(a); return true; }
        if (this.M.solid[y * this.M.W + x] || this.actorAt(x, y)) break;
      }
    }
    return false;
  }

  async seen(a) {
    this.busy = true;
    this.player.stop().setFrame(standFrame(av.dir));
    this.exclaim(a.sprite);
    await new Promise((r) => this.time.delayedCall(600, r));
    av.dir = OPP[a.dir];
    this.player.setFrame(standFrame(av.dir));
    this.trainerBattle(a);
  }

  async trainerBattle(a) {
    this.retrato(a.E.retrato, true);
    await say(this, [[a.E.nombre.toUpperCase(), U.entrenadores[a.id].reto]]);
    this.battle({ tipo: 'entrenador', id: a.id });
  }

  wild(Z) {
    this.busy = true;
    const tot = Z.bichos.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * tot, id = Z.bichos[0][0];
    for (const [b, w] of Z.bichos) { if ((r -= w) < 0) { id = b; break; } }
    const [lo, hi] = Z.niveles;
    const m = crearBicho(id, lo + Math.floor(Math.random() * (hi - lo + 1)));
    // 1 de cada 200, brillante
    if (forzarBrillante() || Math.random() < AV.reglas.brillante.prob) m.brillante = true;
    this.battle({ tipo: 'salvaje', rival: [m] });
  }

  battle(opts) {
    // QA final: dos combates a la vez (hierba + entrenador que te ve) arrancaban la escena dos veces y se mezclaban
    if (this.enCombate) return;
    this.busy = true;
    this.enCombate = true;
    this.time.delayedCall(250, () => this.quitarRetrato());
    this.player.stop();
    sfx.battleStart();
    const cam = this.cameras.main;
    cam.flash(150, 255, 255, 255);
    this.time.delayedCall(180, () => cam.flash(150, 255, 255, 255));
    // los brillantes (el rival y los tuyos) se bajan antes de empezar
    const brillan = [...(opts.rival || []), ...av.equipo].filter((m) => m.brillante).map((m) => m.id);
    const listos = cargarBrillantes(this, brillan);
    this.time.delayedCall(380, async () => {
      await listos;
      cam.fadeOut(220, 0, 0, 0);
      cam.once('camerafadeoutcomplete', () => this.scene.start('AvBattle', { ...opts, fondo: opts.fondo || this.def.fondo || 'ciudad' }));
    });
  }

  // ---------- después de un combate ----------

  async afterBattle(tras) {
    this.busy = true;
    if (tras.resultado === 'captura') guardar(); // autoguardado al capturar
    if (tras.blanco) {
      // perder contra un legendario: sigue en su sitio, y el combate pendiente se olvida
      if (av.flags.legPend) av.flags.legPend = null;
      if (tras.id?.startsWith('grupo_')) this.finGrupo(); // el grupo entero vuelve a empezar
      // como al perder en los juegos de DS: apareces delante de Cis, te dice lo suyo y la máquina te cura
      guardar();
      // en los viajes, la enfermera de allí (Cis no viaja)
      const enf = (this.def.npcs || []).find((n) => n.accion === 'curar');
      this.retrato(enf?.retrato || (this.def.centroTextos ? null : 'enfermero_cis'));
      const [primera, ...resto] = this.textosCentro().derrota;
      await say(this, [primera]);
      await this.maquinaCurar();
      if (resto.length) await say(this, resto);
      if (tras.id?.startsWith('grupo_')) await say(this, U.grupoEntero.pierdes);
    } else if (await this.afterGrupo(tras)) {
      // el grupo entero, en la terraza de Fu (grupoEntero.js)
    } else if (await this.afterViajes(tras)) {
      // los viajes: la guía de Breslavia, el DJ de L'Oblit... (viajes.js)
    } else if (await this.afterFinal(tras)) {
      // el final: Javi en el Micalet, la Liga... (final.js)
    } else if (await this.afterActo3c(tras)) {
      // acto 3, fase 7: Alvarito y la campana del Micalet (acto3c.js)
    } else if (await this.afterActo3b(tras)) {
      // acto 3, fase 6: Villa (acto3b.js)
    } else if (await this.afterActo3(tras)) {
      // acto 3: Javi en la Albufera, Fredy 5, Gregor... (acto3.js)
    } else if (await this.afterActo2(tras)) {
      // acto 2: Juan, Ra, Fredy 4... (acto2.js)
    } else if (tras.id === 'fredy1') {
      this.retrato('fredy');
      setFlag('fredyPorta', false);
      setFlag('fredy1');
      curarTodo();
      const f = this.actors.find((a) => a.def?.id === 'fredyPorta');
      await say(this, U.apunta.regalo);
      Object.entries(AV.reglas.inicio.regalo).forEach(([k, n]) => addObjeto(k, n));
      setFlag('bitxodex');
      sfx.fanfare();
      { const R = AV.reglas.inicio.regalo; await say1(this, tx(U.apunta.regaloObj, { t: R.taronja, h: R.horchata, tt: av.bolsa.taronja, hh: av.bolsa.horchata })); }
      if (f) {
        f.sprite.play('av_fredy_andar_up');
        await new Promise((r) => this.tweens.add({ targets: f.sprite, y: f.sprite.y - 80, alpha: 0, duration: 900, onComplete: r }));
        this.actors = this.actors.filter((b) => b !== f);
      }
      guardar();
    } else if (this.def.marz && tras.resultado === 'victoria' && (this.def.entrenadores || []).some((e) => e.id === tras.id)) {
      // gimnasio de Marz: cada entrenador ganado da luz y abre el tramo siguiente
      const n = this.marzTramo();
      av.gimnasio = n;
      this.drawGates();
      sfx.fanfare();
      await say(this, U.gimnasio.luz[Math.min(n, 3) - 1]);
      guardar();
    } else if (tras.id === 'marz' && tras.resultado === 'victoria') {
      this.retrato(AV.entrenadores.entrenadores.marz.retrato);
      av.gimnasio = 3;
      if (!tieneMedalla('careta')) {
        av.medallas.push('careta');
        jingle(this, 'jingle_medalla');
        await say1(this, U.gimnasio.medalla);
        await say(this, U.gimnasio.medallaTexto);
        Object.entries(AV.entrenadores.entrenadores.marz.premio.objetos).forEach(([k, n]) => addObjeto(k, n));
        await say1(this, U.gimnasio.mandarina);
      }
      guardar();
    } else if (tras.id === 'iaia' && tras.resultado === 'victoria' && !flag('tupper')) {
      // la iaia Amparo te da el Tupper (experiencia compartida), ya activado
      this.retrato(AV.entrenadores.entrenadores.iaia.retrato);
      await say(this, U.npcs.iaiaTupper);
      setFlag('tupper');
      setFlag('tupperOn');
      jingle(this, 'jingle_objeto');
      await say1(this, U.npcs.iaiaTupperObj);
      guardar();
    } else if (tras.resultado === 'victoria' && ['javi', 'boss_javi'].includes(tras.id)) {
      setFlag('javi_vencido'); // (fase futura) el jefe del Team Visto, en el Micalet
      guardar();
    } else if (tras.resultado === 'victoria' && ['alex', 'campeon_alex', 'campeon'].includes(tras.id)) {
      setFlag('campeon'); // (fase futura) el combate final contra Alex
      guardar();
    } else if (['fredy2', 'fredy3'].includes(tras.id) && tras.resultado === 'victoria') {
      this.retrato('fredy');
      if (tras.id === 'fredy3') setFlag('fredy3');
      await say(this, U[tras.id].despues);
      guardar();
    } else if (tras.id === 'recluta_burjassot' && tras.resultado === 'victoria') {
      music('team_visto');
      this.retrato('clase_recluta_visto');
      await say(this, U.visto.pierde);
      const rec = this.actors.find((a) => a.def?.id === 'reclutaBurj');
      if (rec) await new Promise((r) => this.tweens.add({ targets: rec.sprite, y: rec.sprite.y - 120, alpha: 0, duration: 700, onComplete: r }));
      this.quitarRetrato();
      setFlag('visto_burjassot');
      this.retrato('clase_chaval');
      await say(this, U.visto.gracias);
      // el chaval ya no llora: pasa a ser el contento sin salir del mapa (si no, seguía diciendo que le han robado)
      const chaval = this.actors.find((a) => a.def?.id === 'xiquetPetardet');
      const contento = (this.def.npcs || []).find((n) => n.id === 'xiquetContento');
      if (chaval && contento) { chaval.def = contento; chaval.dir = contento.dir; chaval.sprite.setFrame(standFrame(contento.dir)); }
      addObjeto('taronja', 2);
      jingle(this, 'jingle_objeto');
      await say1(this, U.visto.regalo + ' ' + tx(U.eventos.llevas, { n: av.bolsa.taronja }));
      guardar();
      music(temaDeMapa(av.mapa));
    } else if (tras.id === 'camarero' && tras.resultado === 'victoria' && !flag('cremaetFelix')) {
      setFlag('cremaetFelix');
      jingle(this, 'jingle_objeto');
      await say1(this, tx(U.eventos.encontrado, { o: U.mochila.clave.cremaet_felix[0], n: 1 }));
      guardar();
    } else if (tras.id === 'felix' && tras.resultado === 'victoria' && !tieneMedalla('coixi')) {
      this.retrato('lider_felix');
      av.medallas.push('coixi');
      jingle(this, 'jingle_medalla');
      await say1(this, U.felix.medalla);
      setFlag('valenbisi');
      await say1(this, U.felix.valenbisi);
      this.ponerBici();
      guardar();
    }
    // los del equipo se van encariñando (Nerea lo nota)
    if (tras.resultado === 'victoria' || tras.resultado === 'captura') av.equipo.forEach((m) => { m.amistad = Math.min(255, (m.amistad ?? 70) + (tras.tipo === 'entrenador' ? 4 : 1)); });
    // si ya viene otro combate seguido (Ra y luego Cis...) o te vas a otro mapa, te quedas quieto hasta entonces
    if (this.enCombate || this.cameras.main.fadeEffect.isRunning) return;
    this.quitarRetrato();
    this.busy = false;
  }

  // ---------- bucle ----------

  update(time, delta) {
    // QA final: un retrato sin nadie hablando (la enfermera tras curar) se quita solo
    if (this.ret && !this.scene.isActive('Dialog') && !this.busy && !this.enCombate) {
      this.retSolo = (this.retSolo || 0) + delta;
      if (this.retSolo > 600) this.quitarRetrato();
    } else this.retSolo = 0;
    this.updateMarz(delta);
    this.updateDormir(delta);
    this.updateActo2(time, delta);
    this.updateActo3(time, delta);
    this.updateActo3b(time, delta);
    this.updateActo3c(time, delta);
    this.updateFinal(time, delta);
    this.updateViajes(time, delta);
    if (!this.walk) this.ponerBici();
    this.updateDark(time);
    this.updateEntradas();
    this.updateOrientacion(time);
    this.updateCamaraDialogo();
    this.aplicarCamExtra();
    this.grupoT += delta;
    if (this.grupoT > 400) { this.grupoT = 0; this.revisarGrupo(); }
    // B: tocarlo (soltar sin haber dado un paso con él pulsado) abre el móvil; mantenerlo mientras andas es correr.
    // Se apunta aunque estés acabando un paso, para que no se pierda el toque (antes solo duraba un fotograma).
    if (this.pausaSala?.update()) return; // la pausa de las salas con puzle (salas.js)
    if (this.busy) { this.bDown = null; this.menuPend = false; return; }
    // tras un combate (y sus evoluciones), en cuanto acaba lo que pasa después, se guarda donde estás
    if (this.guardarAlAcabar && !this.walk) { this.guardarAlAcabar = false; guardar(); }
    if (input.b && !this.bDown) this.bDown = { t: time, movio: false };
    if (this.bDown && !input.holdB) { if (!this.bDown.movio) this.menuPend = true; this.bDown = null; }
    if (this.walk) {
      const w = this.walk;
      // un toque corto a mitad de paso no se pierde: se da en cuanto acaba este
      if (input.dir) this.dirPend = input.dir;
      w.t = Math.min(1, w.t + delta / this.msPaso());
      this.player.x = Math.round(Phaser.Math.Linear(footX(w.fx), footX(w.tx), w.t));
      this.player.y = Math.round(Phaser.Math.Linear(footY(w.fy), footY(w.ty), w.t));
      this.sortDepths();
      if (w.t < 1) return;
      this.walk = null;
      this.walked = true;
      this.after();
      this.walked = false;
      if (w.puerta && !this.busy && !this.menuPend && av.x === w.puerta.x && av.y === w.puerta.y) { this.player.stop().setFrame(standFrame(av.dir)); this.dirPend = null; this.tryStep(w.puerta.dir); return; }
      if (this.busy) { this.player.stop().setFrame(standFrame(av.dir)); return; }
      if (this.menuPend) { this.player.stop().setFrame(standFrame(av.dir)); this.abrirMenuB(); return; }
      const dir = input.heldDir() || this.dirPend;
      this.dirPend = null;
      if (dir) { this.tryStep(dir); if (this.walk) { if (this.bDown) this.bDown.movio = true; return; } }
      this.player.stop().setFrame(standFrame(av.dir));
      return;
    }
    if (this.menuPend) { this.abrirMenuB(); return; }
    // tocar la Valenbisi la saca o la guarda (y no cuenta como A)
    if (this.bici && input.tocado(W - 52, 0, 32, 32)) { input.consume(); av.flags.valenbisiOn = !flag('valenbisiOn'); sfx.confirm(); this.ponerBici(); return; }
    if (input.a) { input.consume(); this.interact(); return; }
    if (input.b) input.consume();
    const dir = input.heldDir() || input.dir;
    if (dir) { this.tryStep(dir); if (this.bDown) this.bDown.movio = true; } // con B y una dirección (aunque sea contra la pared) no abre el móvil
  }

  abrirMenuB() { this.menuPend = false; this.bDown = null; input.consume(); if (this.pausaPuzle()) return; this.overlay('AvPause', {}); }

  // ¿corre? (B mantenido; en los sitios con 'sinCorrer', como el gimnasio de Joseja, no se puede)
  corriendo() { return input.holdB && !this.def.sinCorrer && !!this.bDown?.movio; }

  // ms por casilla: andando, corriendo (×2) o en Valenbisi (más rápido que corriendo)
  msPaso() {
    const P = AV.reglas.pasos;
    if (this.protaKey().endsWith('_bici')) return P.msPorCasilla / (P.bici || 3);
    if (this.protaKey().endsWith('_barca')) return P.msPorCasilla;
    return this.corriendo() ? P.msPorCasilla / (P.correr || 2) : P.msPorCasilla;
  }
}

Object.assign(AvWorldScene.prototype, acto2, acto2b, acto3, acto3b, acto3c, final, viajes, salas, grupoEntero, orientacion);
