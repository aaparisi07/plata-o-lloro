import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { input } from '../../systems/input.js';
import { sfx } from '../../systems/sfx.js';
import { W, H, addText, addBox, drawBox, COLORS, drawCoin } from '../../systems/dialog.js';
import { enanitos } from './viajes.js';
import { eficacia, debilidades, todosTipos, especie, ataque, maxPs, vivo, nombreDe, statsDe, expDeNivel, curar, habilidad, faltanPP, recargarPP } from '../../systems/bichos.js';
import { av, guardar, quitaObjeto, addObjeto, resumen, recibir, tieneClave, cuentaDex } from '../../systems/aventura.js';
import { codigoDe, leerCodigo } from '../../systems/intercambio.js';
import { sinLeer, objetivoActual, destinoActual } from '../../systems/grupo.js';
import { puertaHacia } from './orientacion.js';
import { U, tx, hpColor, say1, typeChip, debilChip, tiempoTxt, prota, panelCodigoBicho, panelRecibirBicho, jingle, iconoBicho, frenteBicho, cargarBrillantes, cargarGrupos, PARA_MAPA, PARA_TODO } from './avui.js';
import { KC, kbox, kpanel, kt, kcursor, kbar, tipoKey, MEDALLAS } from './kit.js';

// Menús de la Aventura que se abren encima del mapa o del combate: pausa, equipo, mochila, tienda (estanco),
// Trastero (el PC del centro) y la elección del inicial en el casal. Todos reciben onClose(resultado).

// Escena base: lista con cursor que se mueve con la cruceta. Las hijas pintan sus filas en draw().
class AvList extends Phaser.Scene {
  // lo que le falte de sus grupos (las listas con bichos grandes, también lo del combate)
  get grupos() { return PARA_TODO; }
  preload() { cargarGrupos(this, this.grupos); }
  init(data) { this.data_ = data || {}; this.sel = 0; this.closing = false; }
  close(r) {
    if (this.closing) return;
    this.closing = true;
    input.consume();
    const cb = this.data_.onClose;
    this.scene.stop();
    if (cb) cb(r);
  }
  move(n, len, wrap = true) {
    if (!len) return;
    this.sel = wrap ? (this.sel + n + len) % len : Phaser.Math.Clamp(this.sel + n, 0, len - 1);
    sfx.cursor();
    this.draw();
  }
}

// ---------- pausa ----------

export class AvPauseScene extends AvList {
  constructor() { super('AvPause'); }
  get grupos() { return PARA_MAPA; }
  create() {
    const M = U.menu;
    // el móvil (ui/kit/movil.png, pantalla de 111×178 en 17,27): 6 apps arriba y la lista debajo
    this.apps = ['equipo', 'bitxodex', 'mochila', 'mapa', 'tipos', 'grupo', 'carnet', 'ajustes'];
    this.cols = 4;
    this.lista = ['guardar', 'salir']; // los viajes ya no van aquí: se coge el avión en Manises (aeropuerto)
    const px = W - 150, py = Math.min(4, H - 244);
    this.add.image(px, py, 'kit_movil').setOrigin(0);
    const sx = px + 17, sy = py + 27;
    this.sx = sx; this.sy = sy;
    // barra de arriba: plata y medallas
    const g = this.add.graphics();
    g.fillStyle(0xe8d6b0).fillRect(sx, sy, 111, 14);
    drawCoin(g, sx + 4, sy + 3);
    kt(this, sx + 15, sy + 3, String(av.plata), KC.ink);
    this.add.image(sx + 92, sy + 7, 'medalla_careta').setScale(0.375);
    kt(this, sx + 100, sy + 3, String(av.medallas.length), KC.ink);
    // apps (4 × 2)
    this.appIm = this.apps.map((k, i) => {
      const x = sx + 15 + (i % this.cols) * 27, y = sy + 32 + Math.floor(i / this.cols) * 32;
      const key = { carnet: 'av_app_carnet', tipos: 'av_app_tipos', grupo: 'av_app_grupo' }[k] || `kit_app_${k}`;
      return this.add.image(x, y, key).setAlpha(this.off(k) ? 0.35 : 1);
    });
    // globo rojo en el Grupo mientras haya mensajes sin leer
    const gi = this.appIm[this.apps.indexOf('grupo')];
    this.globo = this.add.image(gi.x + 10, gi.y - 10, 'av_globo').setDepth(2).setVisible(sinLeer() > 0);
    this.selG = this.add.graphics();
    this.label = kt(this, sx + 55, sy + 86, '', KC.acc).setOrigin(0.5, 0);
    g.fillStyle(0xc8b898).fillRect(sx + 6, sy + 100, 99, 1);
    this.listT = this.lista.map((k, j) => kt(this, sx + 24, sy + 110 + j * 18, M.lista[k]));
    this.cur = kcursor(this);
    // en Breslavia, el contador de enanitos (docs/aventura-viajes.md)
    if (AV.mapas.mapas[av.mapa]?.viaje === 'breslavia') kt(this, sx + 55, sy + 150, tx(U.viajes.breslavia.contador, { n: enanitos() }), KC.acc).setOrigin(0.5, 0);
    // a la izquierda del móvil, qué toca ahora (lo mismo que dice el grupo: grupo_chat.json > objetivo)
    const obj = objetivoActual();
    if (obj) {
      const ow = px - 10;
      const t = kt(this, 14, py + 22, obj, KC.ink).setWordWrapWidth(ow - 20, true).setLineSpacing(2);
      const oh = Math.ceil(t.height) + 30;
      kpanel(this, 4, py + 2, ow, oh).setDepth(-1);
      kt(this, 14, py + 9, M.objetivo, KC.acc);
    }
    addText(this, 8, H - 13, M.ayuda, COLORS.ink);
    this.draw();
  }
  off(k) { return k === 'bitxodex' && !av.flags.bitxodex; }
  get len() { return this.apps.length + this.lista.length; }
  draw() {
    const M = U.menu, n = this.apps.length;
    const g = this.selG.clear();
    this.listT.forEach((t, j) => t.setColor(this.sel === n + j ? KC.acc : KC.ink));
    if (this.sel < n) {
      const im = this.appIm[this.sel];
      g.lineStyle(2, 0xc8501a).strokeRoundedRect(im.x - 14, im.y - 14, 28, 28, 5);
      this.label.setText(M.apps[this.apps[this.sel]]);
      this.cur.setVisible(false);
    } else {
      this.label.setText('');
      this.cur.setVisible(true).setPosition(this.sx + 10, this.sy + 108 + (this.sel - n) * 18);
    }
  }
  nav(d) {
    const n = this.apps.length, c = this.cols;
    let s = this.sel;
    if (s < n) {
      const col = s % c, row = Math.floor(s / c);
      if (d === 'left') s = row * c + (col + c - 1) % c;
      if (d === 'right') s = row * c + (col + 1) % c;
      if (d === 'up') s = row ? s - c : n + this.lista.length - 1;
      if (d === 'down') s = row < n / c - 1 ? s + c : n;
    } else {
      if (d === 'up') s = s === n ? n - c : s - 1;
      if (d === 'down') s = s === this.len - 1 ? 0 : s + 1;
      // QA final: en la lista de abajo (interiores y gimnasios llevan más filas), izquierda/derecha vuelven a las apps
      if (d === 'left') s = n - 1;
      if (d === 'right') s = 0;
    }
    if (s === this.sel) return;
    this.sel = s;
    sfx.cursor();
    this.draw();
  }
  sub(key, data) {
    this.busy = true;
    this.scene.launch(key, { ...data, onClose: () => { this.busy = false; this.globo.setVisible(sinLeer() > 0); } });
    this.scene.bringToTop(key);
  }
  async pick() {
    const M = U.menu;
    const i = this.sel < this.apps.length ? this.apps[this.sel] : this.lista[this.sel - this.apps.length];
    if (i === 'equipo') this.sub('AvParty', { modo: 'ver' });
    if (i === 'mochila') this.sub('AvBag', { modo: 'menu' });
    if (i === 'bitxodex') {
      if (this.off(i)) { this.busy = true; await say1(this, M.sinBitxodex); this.busy = false; return; }
      this.sub('AvDex', {});
    }
    if (i === 'mapa') this.sub('AvMapa', {});
    if (i === 'tipos') this.sub('AvTipos', {});
    if (i === 'grupo') this.sub('AvGrupo', {});
    if (i === 'carnet') this.sub('AvCarnet', {});
    if (i === 'guardar') { this.busy = true; await say1(this, guardar() ? tx(M.guardado, { l: U.mapas[av.mapa] || av.mapa }) : M.noGuardado); this.busy = false; }
    if (i === 'ajustes') {
      // OPCIONES: modo fácil, texto, volumen y exportar / importar
      this.busy = true;
      this.scene.launch('AvOpciones', { onClose: (r) => {
        this.busy = false;
        if (r === 'importada') {
          // la partida nueva: el mapa se vuelve a montar donde estaba guardada
          this.scene.stop('AvWorld');
          this.scene.stop();
          this.scene.start('AvWorld', { cargada: true });
        }
      } });
      this.scene.bringToTop('AvOpciones');
    }
    if (i === 'salir') {
      this.busy = true;
      const r = await say1(this, M.salir, {}, Object.assign([M.salirSi, M.salirNo], { defecto: 1, conB: true }));
      this.busy = false;
      if (r === 0) { guardar(); this.scene.stop('AvWorld'); this.scene.start('AvTitle'); }
    }
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d) this.nav(d);
    if (input.b) { this.close(); return; }
    // QA final: tocar (o hacer clic en) un icono o una línea abre eso, no lo que estaba marcado
    if (input.a && input.tap) {
      const i = this.appIm.findIndex((im) => input.tocado(im.x - 14, im.y - 14, 28, 28));
      const j = this.listT.findIndex((t) => input.tocado(t.x - 16, t.y - 3, 100, 16));
      const s = i >= 0 ? i : j >= 0 ? this.apps.length + j : -1;
      if (s >= 0 && s !== this.sel) { this.sel = s; this.draw(); }
    }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- carnet de fallero (ficha de entrenador) ----------

// nivel del carnet: azul, bronce (4 medallas), plata (8) u oro (campeón de la Liga); ?carnet=oro para probar
export function nivelCarnet() {
  const R = AV.reglas.carnet, q = new URLSearchParams(location.search).get('carnet');
  if (['azul', 'bronce', 'plata', 'oro'].includes(q)) return q;
  if (av.flags?.[R.oro_flag]) return 'oro';
  const n = av.medallas.length;
  return n >= R.plata ? 'plata' : n >= R.bronce ? 'bronce' : 'azul';
}

export class AvCarnetScene extends AvList {
  constructor() { super('AvCarnet'); }
  get grupos() { return PARA_MAPA; }
  create() {
    const C = U.carnet;
    this.add.rectangle(0, 0, W, H, 0x14101e, 0.88).setOrigin(0);
    this.add.rectangle(0, H - 30, W, 30, 0x14101e).setOrigin(0); // tapa la ayuda del móvil, que se montaba con la suya
    const nivel = nivelCarnet(), key = `kit_carnet_${nivel}`;
    const ch = this.textures.get(key).getSourceImage().height || 157;
    const x0 = Math.round((W - 224) / 2), y0 = Math.max(18, Math.round(H / 2 - ch / 2 - 46));
    addText(this, W / 2, y0 - 13, tx(C.tituloNivel, { n: C.niveles[nivel] }), COLORS.acc).setOrigin(0.5, 0);
    this.add.image(x0, y0, key).setOrigin(0);
    const top = nivel === 'azul' || nivel === 'bronce' ? 27 : 30; // el hueco del retrato baja 3 px en plata y oro
    // retrato del prota (retratos/prota_*) en el hueco blanco de la izquierda; feliz con el carnet de oro
    const cara = `cara_${prota()}_${nivel === 'oro' ? 'feliz' : 'neutral'}`;
    const foto = this.add.image(x0 + 51, y0 + top + 62, this.textures.exists(cara) ? cara : `ent_${prota()}`).setOrigin(0.5, 1).setScale(0.68);
    const m = this.make.graphics({ add: false }).fillRect(x0 + 23, y0 + top + 1, 56, 60);
    foto.setMask(m.createGeometryMask());
    // datos encima de las 3 líneas
    const r = resumen(av);
    [tx(C.nombre, { p: av.prota.nombre, f: C.falla }), tx(C.dex, cuentaDex(AV.bichos.bichos)), tx(C.plata, { n: av.plata })]
      .forEach((t, j) => kt(this, x0 + 94, y0 + top + [0, 23, 45][j], t, j ? KC.ink : KC.acc));
    // medallas en los 8 círculos
    MEDALLAS.forEach((id, i) => {
      if (av.medallas.includes(id)) this.add.image(x0 + 26.8 + i * 24.33, y0 + (nivel === 'azul' ? 116.5 : 117.5), `medalla_${id}`).setScale(0.6);
    });
    const yb = y0 + ch;
    kt(this, W / 2, yb + 6, tx(C.tiempoFalla, { f: C.falla, t: tiempoTxt(r.segundos) }), '#f4ead5').setOrigin(0.5, 0);
    this.hayFama = !!av.fama?.length;
    this.hayDiploma = !!av.flags?.diploma;
    this.area = [x0 - 8, y0 - 18, 240, ch + 38];
    // botón COMPARTIR
    const bw = 120, bx = Math.round((W - bw) / 2), by = yb + 24;
    this.boton = kbox(this, bx, by, bw, 24);
    kt(this, W / 2, by + 8, C.compartir, KC.acc).setOrigin(0.5, 0);
    kcursor(this, bx + 6, by + 6);
    const A = C.ayudas, ay = [A.compartir, this.hayFama && A.fama, this.hayDiploma && A.diploma, A.volver].filter(Boolean);
    const ayuda = ay.length > 3 ? `${ay.slice(0, 2).join('   ')}\n${ay.slice(2).join('   ')}` : ay.join('   ');
    addText(this, W / 2, H - (ay.length > 3 ? 24 : 13), ayuda, COLORS.soft).setOrigin(0.5, 0).setAlign('center');
    // QA final: la primera vez que hay fama, se explica qué es «ARRIBA: fama»
    if (this.hayFama && !av.flags.famaExplicada) {
      av.flags.famaExplicada = true;
      this.busy = true;
      this.time.delayedCall(200, async () => { await say1(this, C.famaExplica); this.busy = false; this.t0 = this.time.now; });
    }
  }
  // PNG del carnet (foto, nombre, medallas, Bichodex y tiempo) a ×3: Web Share con archivo o, si no, descarga
  compartir() {
    const C = U.carnet;
    const [x, y, w, h] = this.area;
    this.busy = true;
    this.game.renderer.snapshotArea(x, y, w, h, async (img) => {
      const k = 3;
      const cv = document.createElement('canvas');
      cv.width = w * k; cv.height = h * k;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#14101e';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, w * k, h * k);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
      let msg = C.descargado;
      try {
        const file = new File([blob], C.archivo, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: C.titulo_compartir, text: C.texto_compartir });
          msg = C.compartido;
        } else throw new Error('sin share');
      } catch (e) {
        if (e?.name === 'AbortError') { this.busy = false; return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = C.archivo;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      window.__avCarnetPng = cv.toDataURL('image/png'); // para las pruebas
      await say1(this, msg);
      this.busy = false;
    });
  }
  update() {
    if (this.busy) return;
    if (input.a) { input.consume(); sfx.confirm(); this.compartir(); return; }
    if (input.dir === 'up' && this.hayFama) { input.consume(); sfx.confirm(); this.busy = true; this.scene.launch('AvFama', { onClose: () => { this.busy = false; } }); this.scene.bringToTop('AvFama'); return; }
    if (input.dir === 'down' && this.hayDiploma) { input.consume(); sfx.confirm(); this.busy = true; this.scene.launch('AvDiploma', { onClose: () => { this.busy = false; } }); this.scene.bringToTop('AvDiploma'); return; }
    if (input.b) this.close();
  }
}

// ---------- Sala de la fama (docs/aventura-fase9.md): cada vez que ganas la Liga, tu equipo con la fecha ----------

export class AvFamaScene extends AvList {
  constructor() { super('AvFama'); }
  create() {
    const F = U.fama;
    this.lista = (av.fama || []).slice().reverse(); // la última arriba
    this.add.rectangle(0, 0, W, H, 0x14101e).setOrigin(0);
    addText(this, W / 2, 6, F.titulo, COLORS.acc).setOrigin(0.5, 0);
    this.cont = this.add.container(0, 0);
    addText(this, W / 2, H - 13, F.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  draw() {
    this.cont.removeAll(true);
    const F = U.fama, e = this.lista[this.sel];
    if (!e) { this.cont.add(kt(this, W / 2, 60, F.vacia, '#f4ead5').setOrigin(0.5, 0)); return; }
    const n = this.lista.length - this.sel;
    this.cont.add(kt(this, W / 2, 24, e.grupo ? `${F.grupo} · ${e.fecha}` : tx(F.entrada, { n, f: e.fecha, t: this.lista.length }), e.grupo ? '#7ad07a' : '#f4ead5').setOrigin(0.5, 0));
    const x0 = Math.round((W - 300) / 2);
    e.equipo.forEach((m, i) => {
      const cx = x0 + 50 + (i % 3) * 100, cy = 44 + Math.floor(i / 3) * 96;
      this.cont.add(kbox(this, cx - 46, cy, 92, 88));
      const im = this.add.image(cx, cy + 52, frenteBicho({ id: m.id })).setOrigin(0.5, 1);
      im.setScale(Math.min(1, 42 / Math.max(im.width, im.height)));
      this.cont.add(im);
      const nom = kt(this, cx, cy + 54, m.mote || especie(m.id).nombre, KC.acc).setOrigin(0.5, 0);
      nom.setScale(Math.min(1, 84 / Math.max(1, nom.width)), 1); // QA final: «Panerolassa» y «Ratpenat Reial» desbordaban
      this.cont.add(nom);
      this.cont.add(kt(this, cx, cy + 64, tx(F.nivel, { n: m.nivel }), KC.ink).setOrigin(0.5, 0));
    });
  }
  update() {
    if (input.b || input.a) { input.consume(); this.close(); return; }
    const d = input.dir;
    if (d === 'left' || d === 'up') { input.consume(); this.move(-1, this.lista.length, false); }
    if (d === 'right' || d === 'down') { input.consume(); this.move(1, this.lista.length, false); }
  }
}

// ---------- mapa de la región en el móvil ----------

export class AvMapaScene extends AvList {
  constructor() { super('AvMapa'); }
  get grupos() { return PARA_MAPA; }
  create() {
    const T = U.mapa, L = AV.mapaMovil.lugares;
    this.elegir = this.data_.elegir || null; // metro: los pueblos a los que se puede ir
    this.add.rectangle(0, 0, W, H, 0x14101e).setOrigin(0);
    const y0 = Math.max(18, Math.round((H - 224) / 2) - 8);
    this.y0 = y0;
    addText(this, 8, y0 - 14, this.elegir ? U.metro.titulo : T.titulo, COLORS.acc);
    this.add.image(0, y0, 'mapa_valencia').setOrigin(0);
    // lugares visitados
    for (const id of av.lugares) {
      const l = L[id];
      if (l) this.add.image(l.x, y0 + l.y, `mapa_icono_${l.icono}`);
    }
    // tú: la cabeza del prota y el pin parpadeando encima
    const aqui = Object.entries(L).find(([, l]) => l.mapas.includes(av.mapa));
    const l = aqui?.[1];
    const pinAt = (lx, ly) => {
      const pin = this.add.image(lx, y0 + ly - 16, 'mapa_pin_1').setOrigin(0.5, 1);
      this.time.addEvent({ delay: 380, loop: true, callback: () => { pin.setTexture(pin.texture.key === 'mapa_pin_1' ? 'mapa_pin_2' : 'mapa_pin_1'); } });
      this.tweens.add({ targets: pin, y: pin.y - 3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return pin;
    };
    if (l) {
      this.add.image(l.x, y0 + l.y - 2, `mapa_cabeza_${av.prota.sexo === 'chica' ? 'chica' : 'chico'}`).setOrigin(0.5, 1);
      if (!this.elegir) pinAt(l.x, l.y);
    }
    // el objetivo de la historia: una estrella dorada (otro icono que el del pin) en su pueblo
    const d = destinoActual();
    const mObj = d ? (d.a ? puertaHacia(d.a)?.mapa : d.mapa) : null;
    const obj = mObj && Object.entries(L).find(([, x]) => x.mapas.includes(mObj));
    const ocupado = []; // cajas que las etiquetas no pueden pisar: iconos, el pin, la cabeza y la estrella
    for (const id of av.lugares) if (L[id] && !id.startsWith('ruta')) ocupado.push([L[id].x - 6, y0 + L[id].y - 6, 12, 11]);
    if (l) ocupado.push([l.x - 8, y0 + l.y - 34, 16, 34]);
    if (obj && !this.elegir) {
      const [ox, oy] = [obj[1].x + 7, y0 + obj[1].y - 7];
      const g = this.add.graphics({ x: ox, y: oy });
      const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.5 : 6, a = -Math.PI / 2 + i * Math.PI / 5; pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); }
      g.fillStyle(0x14101e).fillPoints(pts.map((p) => ({ x: p.x * 1.35, y: p.y * 1.35 })), true).fillStyle(0xffcf3f).fillPoints(pts, true);
      this.tweens.add({ targets: g, scale: 1.25, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      ocupado.push([ox - 8, oy - 8, 16, 16]);
    }
    // los nombres (antes iban pintados en la imagen y se montaban): cada uno donde no choque con nada
    const choca = (r) => ocupado.some((o) => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1]);
    const E = T.etiquetas || {};
    const orden = Object.keys(E).filter((id) => av.lugares.includes(id) || id === obj?.[0]).sort((a, b) => (a === aqui?.[0] ? -1 : b === aqui?.[0] ? 1 : 0));
    for (const id of orden) {
      const p = L[id];
      if (!p) continue;
      const t = addText(this, 0, 0, E[id], '#fff4d0', 8);
      const w = t.width + 2, h = t.height;
      const cands = [[p.x - w / 2, y0 + p.y - 8 - h], [p.x - w / 2, y0 + p.y + 7], [p.x + 8, y0 + p.y - h / 2], [p.x - 8 - w, y0 + p.y - h / 2],
        [p.x - w / 2, y0 + p.y - 16 - h], [p.x - w / 2, y0 + p.y + 15], [p.x + 8, y0 + p.y - h - 4], [p.x - 8 - w, y0 + p.y + 4]];
      let r = cands.map(([x, y]) => [Math.round(Phaser.Math.Clamp(x, 2, W - w - 2)), Math.round(y), w, h]).find((c) => !choca(c)) || [Math.round(p.x - w / 2), y0 + p.y + 7, w, h];
      ocupado.push(r);
      const bg = this.add.graphics().fillStyle(0x14101e, 0.8).fillRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 1);
      t.setPosition(r[0] + 1, r[1]).setDepth(2); bg.setDepth(1);
    }
    this.objLinea = obj && !this.elegir ? obj[1].nombre : null;
    if (this.elegir) {
      // anillo sobre el destino elegido
      this.sel = Math.max(0, this.elegir.indexOf(aqui?.[0]) + 1) % this.elegir.length;
      this.ring = this.add.graphics();
      this.destT = addText(this, 8, y0 + 230, '', COLORS.ink);
      addText(this, W / 2, H - 13, U.metro.ayuda, COLORS.soft).setOrigin(0.5, 0);
      this.draw();
      return;
    }
    addText(this, 8, y0 + 230, tx(T.aqui, { x: l ? l.nombre : T.fuera }), COLORS.ink);
    if (this.objLinea && y0 + 244 < H - 16) addText(this, 8, y0 + 244, tx(T.objetivo, { x: this.objLinea }), '#ffcf3f');
    addText(this, W / 2, H - 13, T.ayuda, COLORS.soft).setOrigin(0.5, 0);
  }
  draw() {
    if (!this.elegir) return;
    const L = AV.mapaMovil.lugares, l = L[this.elegir[this.sel]];
    this.ring.clear().lineStyle(2, 0xffcf3f).strokeCircle(l.x, this.y0 + l.y, 11).lineStyle(1, 0x14101e).strokeCircle(l.x, this.y0 + l.y, 13);
    this.destT.setText(tx(U.metro.destino, { x: l.nombre }));
  }
  update() {
    if (!this.elegir) { if (input.a || input.b) this.close(); return; }
    const d = input.dir;
    if (d) this.move(d === 'left' || d === 'up' ? -1 : 1, this.elegir.length);
    if (input.b) { this.close(null); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.close(this.elegir[this.sel]); }
  }
}

// ---------- equipo ----------
// modo: 'ver' (desde el menú: ficha y cambiar el orden), 'cambio' (en combate: quién sale), 'usar' (mochila: en quién)

export class AvPartyScene extends AvList {
  constructor() { super('AvParty'); }
  get grupos() { return PARA_MAPA; }
  create() {
    this.d = this.data_;
    this.cameras.main.setBackgroundColor('rgba(20,16,30,0.96)');
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, 8, 6, U.equipo.titulo, COLORS.acc);
    this.rowH = Math.min(44, Math.floor((H - 66) / 6));
    this.g = this.add.graphics();
    this.rows = [];
    this.moving = null;
    this.helpT = addText(this, W / 2, H - 12, U.equipo.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.title2 = addText(this, W - 8, 6, '', COLORS.soft).setOrigin(1, 0);
    if (this.d.modo === 'cambio') {
      this.title2.setText(U.equipo.cambiaA);
      // el cursor empieza en el primero que puede salir (ni debilitado ni el que ya está fuera)
      const i = av.equipo.findIndex((m, j) => vivo(m) && j !== this.d.actual);
      if (i >= 0) this.sel = i;
      this.t0A = performance.now(); // la A machacada del combate no elige bicho (input.aCalma)
    }
    if (this.d.modo === 'usar') this.title2.setText(U.mochila.usarEn);
    this.draw();
  }
  draw() {
    this.rows.forEach((o) => o.destroy());
    this.rows = [];
    const g = this.g.clear();
    const keep = (o) => { this.rows.push(o); return o; };
    av.equipo.forEach((m, i) => {
      const y = 20 + i * this.rowH, on = i === this.sel, mv = this.moving === i;
      keep(kbox(this, 4, y, W - 8, this.rowH - 2).setTint(mv ? 0xffd0b0 : 0xffffff));
      if (on) keep(kcursor(this, 12, y + 12));
      keep(this.add.image(36, y + this.rowH / 2 - 1, iconoBicho(m)).setAlpha(vivo(m) ? 1 : 0.4));
      const nt = keep(kt(this, 56, y + 12, nombreDe(m), on ? KC.acc : KC.ink));
      if (m.brillante) keep(this.add.image(58 + nt.width, y + 12, 'av_estrella').setOrigin(0));
      keep(kt(this, 150, y + 12, tx(U.equipo.nivel, { n: m.nivel }), KC.soft));
      keep(kt(this, W - 18, y + 12, `${m.ps}/${maxPs(m)}`, KC.ink).setOrigin(1, 0));
      const f = m.ps / maxPs(m);
      kbar(g, 56, y + 24, W - 78, 4, f, hpColor(f));
      if (m.estado && this.textures.exists(`est_${m.estado}`)) keep(this.add.image(196, y + 8, `est_${m.estado}`).setOrigin(0));
    });
    g.setDepth(1);
    const y = 20 + av.equipo.length * this.rowH;
    if (this.d.modo !== 'cambio' || !this.d.forzado) {
      const on = this.sel === av.equipo.length;
      keep(kbox(this, 4, y, 120, 30));
      if (on) keep(kcursor(this, 12, y + 9));
      keep(kt(this, 28, y + 11, U.equipo.opciones[2], on ? KC.acc : KC.ink));
    }
  }
  get len() { return av.equipo.length + (this.d.modo === 'cambio' && this.d.forzado ? 0 : 1); }
  async pick() {
    if (this.sel >= av.equipo.length) { this.close(null); return; }
    const m = av.equipo[this.sel];
    if (this.d.modo === 'cambio') {
      if (!vivo(m)) { this.busy = true; await say1(this, tx(U.equipo.debil, { x: nombreDe(m) })); this.busy = false; return; }
      if (this.sel === this.d.actual) { this.busy = true; await say1(this, tx(U.equipo.yaFuera, { x: nombreDe(m) })); this.busy = false; return; }
      this.close(this.sel);
      return;
    }
    if (this.d.modo === 'usar') { this.close(this.sel); return; }
    if (this.moving != null) {
      const a = this.moving;
      [av.equipo[a], av.equipo[this.sel]] = [av.equipo[this.sel], av.equipo[a]];
      this.moving = null;
      sfx.confirm();
      this.draw();
      return;
    }
    this.busy = true;
    const r = await say1(this, nombreDe(m), {}, U.equipo.opciones);
    this.busy = false;
    if (r === 0) { this.busy = true; this.scene.launch('AvFicha', { i: this.sel, onClose: () => { this.busy = false; } }); this.scene.bringToTop('AvFicha'); }
    if (r === 1) { this.moving = this.sel; this.draw(); }
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.len);
    if (input.b && !(this.d.modo === 'cambio' && this.d.forzado)) { if (this.moving != null) { this.moving = null; this.draw(); input.consume(); return; } this.close(null); return; }
    if (this.d.modo === 'cambio' && !input.aCalma(this.t0A)) { if (input.a) input.consume(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ficha de un bicho: sprite, tipos, estadísticas y ataques
export class AvFichaScene extends AvList {
  constructor() { super('AvFicha'); }
  create() {
    this.i = this.data_.i;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    this.objs = [];
    this.g = this.add.graphics();
    this.draw();
  }
  draw() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const m = av.equipo[this.i], e = especie(m.id), g = this.g.clear();
    const keep = (o) => { this.objs.push(o); return o; };
    const T = (x, y, s, c = KC.ink) => keep(kt(this, x, y, s, c));
    // 1: el bicho, tipos, PS y experiencia
    keep(kbox(this, 4, 4, W - 8, 118));
    keep(this.add.image(60, 114, frenteBicho(m)).setOrigin(0.5, 1));
    const nt = T(118, 17, nombreDe(m), KC.acc);
    if (m.brillante) keep(this.add.image(120 + nt.width, 17, 'av_estrella').setOrigin(0));
    if (m.ot) T(W - 16, 30, tx(U.intercambio.ot, { x: m.ot }), KC.blue).setOrigin(1, 0);
    T(118, 29, `${e.nombre} · ${tx(U.equipo.nivel, { n: m.nivel })}`, KC.soft);
    let x = 118;
    e.tipos.forEach((t) => { x += typeChip(this, x, 43, t, keep); });
    debilChip(this, 118, 58, e.tipos, U.equipo.debilA, keep, KC.soft);
    T(118, 72, tx(U.equipo.ps, { n: m.ps, m: maxPs(m) }));
    const f = m.ps / maxPs(m);
    kbar(g, 118, 83, 180, 4, f, hpColor(f));
    const b = expDeNivel(m.nivel + 1);
    T(118, 92, tx(U.equipo.exp, { n: m.exp, m: b - m.exp }), KC.soft);
    if (m.mote) T(118, 106, tx(U.equipo.mote, { x: m.mote }), KC.soft);
    if (m.estado && this.textures.exists(`est_${m.estado}`)) keep(this.add.image(W - 44, 14, `est_${m.estado}`).setOrigin(0));
    // 2: estadísticas y habilidad
    keep(kbox(this, 4, 124, W - 8, 88));
    const st = statsDe(m.id, m.nivel);
    ['ataque', 'defensa', 'especial', 'velocidad'].forEach((k, j) => {
      T(18 + (j % 2) * 146, 137 + Math.floor(j / 2) * 14, `${U.equipo.stats[j]} ${st[k]}`);
    });
    const hab = AV.habilidades.habilidades[habilidad(m)];
    T(18, 164, tx(U.equipo.habilidad, { x: hab.nombre }), KC.blue);
    T(18, 176, hab.texto, KC.soft).setWordWrapWidth(W - 36, true).setLineSpacing(2); // hasta 3 líneas dentro de la caja
    // 3: ataques, con el icono de su tipo
    keep(kbox(this, 4, 214, W - 8, Math.min(H - 232, 94)));
    T(18, 222, U.equipo.ataques, KC.acc);
    // ordenar ataques (como el orden del equipo): A en uno, A en su sitio nuevo; el orden es el del menú de combate
    m.ataques.forEach((x2, j) => {
      const at = ataque(x2.id), y = 237 + j * 14, on = this.atSel === j, mv = this.atMueve === j;
      if (mv) keep(this.add.rectangle(10, y - 4, W - 20, 14, 0xffd0b0).setOrigin(0));
      if (on) keep(kcursor(this, 8, y - 2));
      keep(this.add.image(16 + (on ? 6 : 0), y - 4, tipoKey(at.tipo)).setOrigin(0));
      T(36 + (on ? 6 : 0), y, at.nombre, on ? KC.acc : KC.ink);
      T(W - 18, y, tx(U.combate.pp, { n: x2.pp, m: at.pp }), KC.soft).setOrigin(1, 0);
    });
    keep(addText(this, W / 2, H - 13, this.atSel == null ? U.equipo.fichaAyuda : U.equipo.fichaAyudaAt, COLORS.soft).setOrigin(0.5, 0));
  }
  update() {
    const d = input.dir, m = av.equipo[this.i];
    if (this.atSel != null) {
      if (d === 'up' || d === 'down') { this.atSel = (this.atSel + (d === 'up' ? -1 : 1) + m.ataques.length) % m.ataques.length; sfx.cursor(); this.draw(); return; }
      if (input.a) {
        input.consume(); sfx.confirm();
        if (this.atMueve == null) this.atMueve = this.atSel;
        else { const a = this.atMueve, b = this.atSel; [m.ataques[a], m.ataques[b]] = [m.ataques[b], m.ataques[a]]; this.atMueve = null; guardar(); }
        this.draw(); return;
      }
      if (input.b) { input.consume(); sfx.cursor(); if (this.atMueve != null) this.atMueve = null; else this.atSel = null; this.draw(); }
      return;
    }
    if (d === 'up' || d === 'down') { this.i = (this.i + (d === 'up' ? -1 : 1) + av.equipo.length) % av.equipo.length; sfx.cursor(); this.draw(); }
    if (input.a && m.ataques.length > 1) { input.consume(); sfx.confirm(); this.atSel = 0; this.atMueve = null; this.draw(); return; }
    if (input.a || input.b) this.close();
  }
}

// ---------- mochila ----------
// modo 'menu' (curar fuera del combate) o 'combate' (devuelve { id, en })

export class AvBagScene extends AvList {
  constructor() { super('AvBag'); }
  get grupos() { return PARA_MAPA; }
  create() {
    this.d = this.data_;
    const M = U.mochila;
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    // el dibujo de la mochila: cerrada y se abre al entrar
    const moch = this.add.image(54, 112, 'moch_mochila_cerrada').setOrigin(0.5, 1);
    this.time.delayedCall(160, () => { moch.setTexture('moch_mochila_abierta'); this.tweens.add({ targets: moch, scaleY: { from: 0.92, to: 1 }, duration: 220, ease: 'Back.easeOut' }); sfx.page(); });
    // 4 pestañas (2×2) con su bolsillo
    this.tabs = ['curacion', 'bolas', 'clave', 'medallas'];
    this.tab = this.d.modo === 'combate' && this.d.salvaje ? 1 : 0;
    this.tabIm = this.tabs.map((k, i) => {
      const x = 112 + (i % 2) * 102, y = 10 + Math.floor(i / 2) * 44;
      const bg = this.add.image(x, y, 'moch_pestana_normal').setOrigin(0);
      this.add.image(x + 4, y - 1, `moch_bolsillo_${k}`).setOrigin(0);
      const t = kt(this, x + 36, y + 13, M.pestanas[k]).setLetterSpacing(-1);
      return { bg, t };
    });
    addText(this, 112, 98, '◀ ▶', COLORS.soft);
    this.g = this.add.graphics();
    this.objs = [];
    addText(this, W / 2, H - 12, M.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  get items() {
    const k = this.tabs[this.tab];
    const O = AV.reglas.objetos;
    // CLAVE: los objetos clave que tienes (reglas.clave) y los billetes de metro
    if (k === 'clave') return [...Object.keys(AV.reglas.clave).filter((id) => id !== '_info' && tieneClave(AV.reglas.clave[id])),
      ...Object.keys(O).filter((id) => O[id].tipo === 'metro' && av.bolsa[id] > 0)];
    if (k === 'medallas') return [];
    return Object.keys(O).filter((id) => av.bolsa[id] > 0 && O[id].tipo !== 'metro' && (k === 'bolas' ? O[id].tipo === 'bola' : O[id].tipo !== 'bola'));
  }
  draw() {
    const M = U.mochila;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const keep = (o) => { this.objs.push(o); return o; };
    this.tabIm.forEach((t, i) => { const on = i === this.tab; t.bg.setTexture(on ? 'moch_pestana_activa' : 'moch_pestana_normal'); t.t.setColor(on ? KC.white : KC.ink); });
    const k = this.tabs[this.tab], y0 = 118;
    if (k === 'medallas') {
      // el estuche con las medallas en sus huecos (2 filas de 4)
      const ex = Math.round((W - 192) / 2);
      keep(this.add.image(ex, y0 + 8, 'kit_estuche_medallas').setOrigin(0));
      MEDALLAS.forEach((id, i) => {
        if (!av.medallas.includes(id)) return;
        keep(this.add.image(ex + [41, 77.5, 114, 152][i % 4], y0 + 8 + (i < 4 ? 44 : 59), `medalla_${id}`).setScale(0.5)); // QA final: a 0,75 la 2ª fila tapaba la 1ª (8/8 parecían 4)
      });
      keep(addText(this, W / 2, y0 + 104, tx(M.medallasTxt, { n: av.medallas.length }), COLORS.ink).setOrigin(0.5, 0));
      return;
    }
    const list = this.items;
    // la caja de la descripción crece con el texto (los objetos clave explican más), para que no se salga
    const selId = list[Math.min(this.sel, list.length - 1)];
    const descTxt = selId ? (M.clave[selId]?.[1] || U.objetos[selId]?.texto || '') : '';
    const descL = descTxt ? kt(this, 0, 0, descTxt).setWordWrapWidth(W - 44, true) : null;
    const nL = descL ? descL.getWrappedText(descTxt).length : 2;
    descL?.destroy();
    const descH = Math.max(52, 28 + nL * 12);
    const descY = H - 14 - descH, rows = Math.max(1, Math.floor((descY - y0 - 10) / 24));
    if (!list.length) {
      keep(kbox(this, 4, y0, W - 8, 40));
      keep(kt(this, 18, y0 + 16, k === 'clave' ? '' : M.vacia, KC.soft));
      if (k === 'clave') keep(kt(this, 18, y0 + 12, M.sinClave, KC.soft).setWordWrapWidth(W - 36, true));
      return;
    }
    this.sel = Math.min(this.sel, list.length - 1);
    const top = Math.max(0, Math.min(this.sel - rows + 1, list.length - rows));
    keep(kbox(this, 4, y0, W - 8, Math.min(rows, list.length) * 24 + 22)); // (+6: la última fila se cortaba)
    list.slice(top, top + rows).forEach((id, j) => {
      const i = top + j, y = y0 + 8 + j * 24, on = i === this.sel;
      if (on) keep(kcursor(this, 14, y + 6));
      if (k === 'clave' && AV.reglas.clave[id]) {
        const C = AV.reglas.clave[id];
        keep(this.add.image(38, y + 12, C.icono).setScale(0.6));
        keep(kt(this, 56, y + 8, M.clave[id][0], on ? KC.acc : KC.ink));
        if (C.activable) {
          const enc = !!av.flags[`${id}On`];
          keep(kt(this, W - 18, y + 8, enc ? M.activado : M.desactivado, enc ? KC.green : KC.off).setOrigin(1, 0));
        }
        return;
      }
      keep(this.add.image(38, y + 12, AV.reglas.objetos[id].icono).setScale(0.6));
      keep(kt(this, 56, y + 8, U.objetos[id].nombre, on ? KC.acc : KC.ink));
      keep(kt(this, W - 18, y + 8, `×${av.bolsa[id]}`).setOrigin(1, 0));
    });
    const id = list[this.sel];
    keep(kbox(this, 8, descY, W - 16, descH));
    const txt = M.clave[id]?.[1] || U.objetos[id].texto;
    keep(kt(this, 22, descY + 15, txt, KC.ink).setWordWrapWidth(W - 44, true));
  }
  async pick() {
    const k = this.items[this.sel];
    if (!k) return;
    if (this.tabs[this.tab] === 'clave') { await this.usarClave(k); return; }
    const O = AV.reglas.objetos[k];
    if (O.tipo === 'bola') {
      if (this.d.modo !== 'combate' || !this.d.salvaje) { this.busy = true; await say1(this, this.d.modo === 'combate' ? U.combate.noBola : U.mochila.soloCombate); this.busy = false; return; }
      this.close({ id: k });
      return;
    }
    // Antimosquits: sin bichos salvajes durante unos pasos (fuera del combate)
    if (O.tipo === 'repelente') {
      this.busy = true;
      if (this.d.modo === 'combate') { await say1(this, U.mochila.soloFuera); this.busy = false; return; }
      quitaObjeto(k);
      av.flags.repelente = O.pasos;
      this.draw();
      await say1(this, tx(U.mochila.repelente, { o: U.objetos[k].nombre, n: O.pasos }));
      this.busy = false;
      this.draw();
      return;
    }
    // la Orxata solo fuera del combate (entre combate y combate: así se equilibra la Liga, fase 11)
    if (O.tipo === 'pp' && this.d.modo === 'combate') { this.busy = true; await say1(this, U.mochila.soloFuera); this.busy = false; return; }
    // curas: en quién
    this.busy = true;
    const en = await new Promise((res) => { this.scene.launch('AvParty', { modo: 'usar', onClose: res }); this.scene.bringToTop('AvParty'); });
    this.busy = false;
    if (en == null) return;
    const m = av.equipo[en];
    const sirve = O.tipo === 'revive' ? !vivo(m) : O.tipo === 'cura' ? vivo(m) && m.ps < maxPs(m) : O.tipo === 'pp' ? faltanPP(m) : !!m.estado;
    if (!sirve) {
      // por qué no hace nada (antes solo decía «No hace nada»)
      const M = U.mochila, x = nombreDe(m);
      const por = O.tipo === 'revive' ? M.noHaceVivo : O.tipo === 'cura' ? (vivo(m) ? M.noHaceLleno : M.noHaceKo) : O.tipo === 'pp' ? M.noHacePP : M.noHaceEstado;
      this.busy = true; await say1(this, tx(por || M.noHace, { x })); this.busy = false; return;
    }
    if (this.d.modo === 'combate') { this.close({ id: k, en }); return; }
    quitaObjeto(k);
    this.busy = true;
    this.sel = Math.min(this.sel, Math.max(0, this.items.length - 1));
    this.draw(); // QA final: la cantidad baja ya, antes del mensaje
    if (O.tipo === 'revive') { m.ps = Math.max(1, Math.ceil(maxPs(m) * O.ps)); m.estado = null; await say1(this, tx(U.mochila.revive, { x: nombreDe(m) })); } else if (O.tipo === 'cura') { const n = Math.min(O.ps, maxPs(m) - m.ps); m.ps += n; await say1(this, tx(U.mochila.curado, { x: nombreDe(m), n })); } else if (O.tipo === 'pp') { recargarPP(m); await say1(this, tx(U.combate.ppLlenos, { x: nombreDe(m) })); } else { m.estado = null; m.sueno = 0; await say1(this, tx(U.mochila.limpio, { x: nombreDe(m) })); }
    this.busy = false;
    this.sel = Math.min(this.sel, Math.max(0, this.items.length - 1));
    this.draw();
  }
  // objetos clave: el Tupper se enciende y se apaga; el Bitllet de metro abre el viaje
  async usarClave(k) {
    const M = U.mochila;
    const C = AV.reglas.clave[k];
    if (C?.activable) {
      if (k === 'valenbisi' && !AV.mapas.mapas[av.mapa]?.exterior) { this.busy = true; await say1(this, U.mochila.soloFueraBici); this.busy = false; return; }
      const on = !av.flags[`${k}On`];
      av.flags[`${k}On`] = on;
      sfx.confirm();
      this.draw();
      this.busy = true;
      await say1(this, on ? M[`${k}On`] : M[`${k}Off`]);
      this.busy = false;
      return;
    }
    if (C?.usa === 'fama') {
      this.busy = true;
      this.scene.launch('AvFama', { onClose: () => { this.busy = false; } });
      this.scene.bringToTop('AvFama');
      return;
    }
    // la Canya y la Barca: se usan en el mapa (mirando al agua)
    if (C?.usa) {
      if (this.d.modo === 'combate') { this.busy = true; await say1(this, U.mochila.soloFuera); this.busy = false; return; }
      const w = this.scene.get('AvWorld');
      this.close(null);
      this.scene.stop('AvPause');
      w.busy = true;
      w.time.delayedCall(120, async () => { w.busy = false; await w.usarClaveMundo(k); });
      return;
    }
    if (AV.reglas.objetos[k]?.tipo === 'metro') {
      if (this.d.modo === 'combate') { this.busy = true; await say1(this, U.mochila.soloFuera || U.mochila.noHace); this.busy = false; return; }
      const w = this.scene.get('AvWorld');
      const r = w.metroPuede();
      if (r !== true) { this.busy = true; await say1(this, r); this.busy = false; return; }
      // cierra la mochila y el móvil y viaja desde el mapa
      this.close(null);
      this.scene.stop('AvPause');
      w.busy = true;
      w.metro();
    }
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.items.length);
    if (d === 'left' || d === 'right') { this.tab = (this.tab + (d === 'left' ? 3 : 1)) % 4; this.sel = 0; sfx.cursor(); this.draw(); }
    if (input.b) { this.close(null); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- tienda (estanco) ----------

// precio en el estanco (en modo fácil, a mitad)
const precio = (k) => Math.max(1, Math.ceil(AV.reglas.objetos[k].precio * (av.facil ? AV.reglas.facil.precio : 1)));

export class AvShopScene extends AvList {
  constructor() { super('AvShop'); }
  get grupos() { return [...PARA_MAPA, 'tienda']; }
  create() {
    const S = U.tienda;
    // lo que vende depende de las medallas ('desde' en reglas_aventura.json > objetos)
    // las tiendas de los viajes (el mercadillo de Breslavia, la de Palma) llevan su lista: reglas > tienda > <lista>
    const L = AV.reglas.tienda[this.data_.lista] || AV.reglas.tienda.estanco;
    this.list = L.filter((k) => (AV.reglas.objetos[k].desde || 0) <= av.medallas.length);
    this.qty = 1;
    this.t0 = this.time.now;
    this.add.rectangle(0, 0, W, H, 0xfbeed0).setOrigin(0);
    // escenas/tienda_fondo.png: la lista va en la franja crema de la izquierda (105 px del dibujo)
    const s = Math.max(1, Math.min(2, (H - 64) / 213));
    this.add.image(0, 0, 'esc_tienda_fondo').setOrigin(0).setScale(s);
    this.stripW = Math.round(105 * s);
    kt(this, 10, 8, S.titulos?.[this.data_.lista] || S.titulo, KC.acc);
    const pb = kbox(this, W - 116, 4, 112, 26);
    void pb;
    this.plataT = kt(this, W - 16, 13, '', KC.ink).setOrigin(1, 0);
    this.coin = drawCoin(this.add.graphics(), W - 106, 13);
    this.g = this.add.graphics();
    this.objs = [];
    this.draw();
  }
  draw() {
    const S = U.tienda;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const keep = (o) => { this.objs.push(o); return o; };
    this.plataT.setText(String(av.plata));
    const sw = Math.max(120, this.stripW);
    const yd = H - 64;
    // la lista se desliza si no cabe entera encima del cuadro de abajo (pantallas bajas)
    const items = [...this.list, 'salir'];
    const alto = items.map((k) => (k === 'salir' ? 18 : (() => { const t = kt(this, 0, -99, U.objetos[k].nombre).setWordWrapWidth(sw - 42, false); const h = t.height; t.destroy(); return h; })() + 22));
    this.desde ??= 0;
    if (this.sel < this.desde) this.desde = this.sel;
    while (alto.slice(this.desde, this.sel + 1).reduce((a, b) => a + b, 0) > yd - 30 && this.desde < this.sel) this.desde++;
    let y = 26;
    if (this.desde > 0) keep(kt(this, sw / 2, 18, '▲', KC.soft).setOrigin(0.5, 0));
    for (let i = this.desde; i < items.length; i++) {
      const k = items[i];
      if (y + alto[i] > yd - 2) { keep(kt(this, sw / 2, yd - 10, '▼', KC.soft).setOrigin(0.5, 0)); break; }
      const on = i === this.sel;
      if (on) keep(kcursor(this, 3, y + 3));
      if (k === 'salir') { keep(kt(this, 38, y + 5, S.salir, on ? KC.acc : KC.soft)); y += alto[i]; continue; }
      const O = AV.reglas.objetos[k];
      keep(this.add.image(24, y + 9, O.icono).setScale(0.6));
      const n = keep(kt(this, 38, y + 4, U.objetos[k].nombre, on ? KC.acc : KC.ink).setWordWrapWidth(sw - 42, false));
      keep(kt(this, 38, y + n.height + 6, tx(S.precio, { n: precio(k) }), KC.soft));
      y += alto[i];
    }
    const k = this.list[this.sel];
    keep(kbox(this, 4, yd, W - 8, 60, 'menu'));
    if (k) {
      const O = AV.reglas.objetos[k];
      keep(kt(this, 18, yd + 14, U.objetos[k].texto, KC.ink).setWordWrapWidth(W - 36, true));
      keep(kt(this, 18, yd + 38, tx(S.tienes, { n: av.bolsa[k] || 0 }), KC.acc));
    } else keep(kt(this, 18, yd + 14, S.ayuda, KC.soft).setWordWrapWidth(W - 36, true));
  }
  // comprar: siempre "¿Cuántas?" (◀ ▶ de 1 en 1, ▲ ▼ de 10 en 10) y después "¿Seguro?"; B vuelve atrás
  async pick() {
    const S = U.tienda;
    const k = this.list[this.sel];
    if (!k) { this.close(); return; }
    this.busy = true;
    const n = await this.cuantas(k);
    if (n) {
      const t = n * precio(k);
      if (t > av.plata) await say1(this, S.sinPlata);
      else {
        const si = (await say1(this, tx(S.seguro, { n, o: U.objetos[k].nombre, t }), {}, Object.assign([S.si, S.no], { defecto: 1, conB: true }))) === 0; // "No" marcado: machacando A no se compra
        if (si) {
          av.plata -= t; addObjeto(k, n); sfx.fanfare();
          this.draw(); // QA final: la plata y lo que llevas cambian ya, no al salir
          await say1(this, tx(S.comprado, { n, o: U.objetos[k].nombre }) + ' ' + tx(U.eventos.llevas, { n: av.bolsa[k] }));
          // el primer Bitllet de metro: cómo se usa
          if (AV.reglas.objetos[k]?.tipo === 'metro' && !av.flags.metroExplicado) { av.flags.metroExplicado = true; for (const l of U.metro.explica) await say1(this, l); }
        }
      }
    }
    this.t0 = this.time.now; // otra vez en la lista: la A de cerrar el mensaje no vuelve a comprar
    this.busy = false;
    this.draw();
  }
  // el panel de "¿Cuántas?": devuelve la cantidad, o 0 si se cancela con B
  cuantas(k) {
    const S = U.tienda;
    const objs = [];
    const max = Math.max(1, Math.min(99, Math.floor(av.plata / precio(k))));
    let n = 1;
    const y = H / 2 - 40;
    objs.push(kpanel(this, 30, y, W - 60, 80).setDepth(50));
    objs.push(kt(this, W / 2, y + 12, tx(S.cuantas, { o: U.objetos[k].nombre }), KC.ink).setOrigin(0.5, 0).setDepth(51));
    const num = kt(this, W / 2, y + 34, '', KC.acc).setOrigin(0.5, 0).setDepth(51);
    const tot = kt(this, W / 2, y + 52, '', KC.soft).setOrigin(0.5, 0).setDepth(51);
    objs.push(num, tot);
    const pinta = () => { num.setText(`◀  ${n}  ▶`); tot.setText(tx(S.total, { t: n * precio(k), p: av.plata })); };
    pinta();
    const t0 = this.time.now;
    return new Promise((res) => {
      const fin = (v) => { this.events.off('update', tick); objs.forEach((o) => o.destroy()); res(v); };
      const tick = () => {
        const d = input.dir;
        const antes = n;
        if (d === 'left') n = Math.max(1, n - 1);
        if (d === 'right') n = Math.min(max, n + 1);
        if (d === 'down') n = Math.max(1, n - 10);
        if (d === 'up') n = Math.min(max, n + 10);
        if (n !== antes) { sfx.cursor(); pinta(); }
        if (input.b) { input.consume(); sfx.page(); fin(0); return; }
        if (input.a) { input.consume(); if (this.time.now - t0 < 400) return; sfx.confirm(); fin(n); }
      };
      this.events.on('update', tick);
    });
  }
  update() {
    if (this.busy) return;
    // al abrir la tienda (y al volver a la lista), la A de antes no compra
    if (input.a && this.time.now - (this.t0 ?? 0) < 400) { input.consume(); return; }
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.list.length + 1);
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- Trastero (PC del centro) ----------

export class AvTrasteroScene extends AvList {
  constructor() { super('AvTrastero'); }
  create() {
    this.add.rectangle(0, 0, W, H, 0x1a1230).setOrigin(0);
    addText(this, 8, 6, U.trastero.titulo, COLORS.acc);
    this.lado = 'equipo'; // equipo | trastero | recibir
    this.lados = ['equipo', 'trastero', 'recibir'];
    this.g = this.add.graphics();
    this.objs = [];
    addText(this, W / 2, H - 12, U.trastero.ayuda, COLORS.soft).setOrigin(0.5, 0);
    this.draw();
  }
  get list() { return this.lado === 'equipo' ? av.equipo : this.lado === 'trastero' ? av.trastero : ['recibir']; }
  draw() {
    const R = U.trastero;
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    // pestañas (las de la mochila)
    [['equipo', R.dejar], ['trastero', R.sacar], ['recibir', R.recibir]].forEach(([k, s], i) => {
      const on = this.lado === k;
      this.objs.push(this.add.image(4 + i * 98, 18, on ? 'moch_pestana_activa' : 'moch_pestana_normal').setOrigin(0).setScale(0.96, 1));
      this.objs.push(kt(this, 50 + i * 98, 31, s, on ? KC.white : KC.ink).setOrigin(0.5, 0));
    });
    const list = this.list;
    if (this.lado === 'recibir') {
      this.objs.push(kbox(this, 4, 52, W - 8, 40));
      this.objs.push(kcursor(this, 12, 66));
      this.objs.push(kt(this, 32, 68, R.recibirFila, KC.acc));
      return;
    }
    if (!list.length) this.objs.push(addText(this, 16, 62, R.vacio, COLORS.soft));
    const per = Math.floor((H - 96) / 22);
    const start = Math.max(0, Math.min(this.sel - per + 1, list.length - per));
    if (list.length) this.objs.push(kbox(this, 4, 52, W - 8, Math.min(per, list.length) * 22 + 18));
    list.slice(start, start + per).forEach((m, j) => {
      const i = start + j, y = 61 + j * 22, on = i === this.sel;
      if (on) this.objs.push(kcursor(this, 12, y + 4));
      this.objs.push(this.add.image(36, y + 10, iconoBicho(m)).setScale(0.6));
      const n = kt(this, 52, y + 6, nombreDe(m), on ? KC.acc : KC.ink);
      this.objs.push(n);
      if (m.brillante) this.objs.push(this.add.image(54 + n.width, y + 6, 'av_estrella').setOrigin(0));
      this.objs.push(kt(this, W - 18, y + 6, tx(U.equipo.nivel, { n: m.nivel }), KC.soft).setOrigin(1, 0));
    });
  }
  async pick() {
    const R = U.trastero;
    if (this.lado === 'recibir') { this.busy = true; await this.recibir(); this.busy = false; this.draw(); return; }
    const m = this.list[this.sel];
    if (!m) return;
    this.busy = true;
    const op = await say1(this, nombreDe(m), {}, R.opciones);
    if (op === 1) await this.intercambiar(m);
    else if (op === 0) {
      if (this.lado === 'equipo') {
        if (av.equipo.length <= 1) await say1(this, R.minimo);
        else { av.equipo.splice(this.sel, 1); curar(m); av.trastero.push(m); await say1(this, tx(R.dejado, { x: nombreDe(m) })); }
      } else if (av.equipo.length >= AV.reglas.inicio.equipoMax) await say1(this, R.lleno);
      else { av.trastero.splice(this.sel, 1); av.equipo.push(m); await say1(this, tx(R.sacado, { x: nombreDe(m) })); }
    }
    this.busy = false;
    this.sel = Math.min(this.sel, Math.max(0, this.list.length - 1));
    this.draw();
  }
  // el bicho sale de la partida y se enseña su código
  async intercambiar(m) {
    const I = U.intercambio;
    if (this.lado === 'equipo' && av.equipo.length <= 1) { await say1(this, I.minimo); return; }
    const r = await say1(this, tx(I.aviso, { x: nombreDe(m) }), {}, [I.si, I.no]);
    if (r !== 0) return;
    const codigo = await codigoDe(m);
    const lista = this.lado === 'equipo' ? av.equipo : av.trastero;
    lista.splice(lista.indexOf(m), 1);
    guardar();
    await panelCodigoBicho(this, tx(I.codigo, { x: nombreDe(m) }), codigo);
    await say1(this, tx(I.adios, { x: nombreDe(m) }));
  }
  async recibir() {
    const I = U.intercambio;
    const txt = await panelRecibirBicho(this);
    if (!txt) return;
    const r = await leerCodigo(txt);
    if (r.error) { await say1(this, I.errores[r.error] || I.errores.formato); return; }
    av.recibidos ||= [];
    av.recibidos.push(r.id);
    if (r.m.brillante) await cargarBrillantes(this, [r.m.id]);
    const donde = recibir(r.m, AV.reglas.inicio.equipoMax);
    if (r.m.brillante && !av.brillantes.includes(r.m.id)) av.brillantes.push(r.m.id);
    guardar();
    jingle(this, 'jingle_objeto');
    await say1(this, tx(I.llega, { x: nombreDe(r.m), n: r.m.nivel, o: r.m.ot }));
    if (donde === 'trastero') await say1(this, tx(U.combate.alTrastero, { x: nombreDe(r.m) }));
  }
  update() {
    if (this.busy) return;
    const d = input.dir;
    if (d === 'up' || d === 'down') this.move(d === 'up' ? -1 : 1, this.list.length, false);
    if (d === 'left' || d === 'right') { const i = this.lados.indexOf(this.lado); this.lado = this.lados[(i + (d === 'left' ? 2 : 1)) % 3]; this.sel = 0; sfx.cursor(); this.draw(); }
    if (input.b) { this.close(); return; }
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- elegir inicial (el casal, con Fredy) ----------

export class AvInicialScene extends AvList {
  constructor() { super('AvInicial'); }
  create() {
    const A = U.apunta;
    this.ids = AV.reglas.inicio.iniciales;
    this.t0 = this.time.now;
    this.add.rectangle(0, 0, W, H, 0x14101e, 0.85).setOrigin(0);
    addText(this, W / 2, 8, A.elige, COLORS.acc).setOrigin(0.5, 0);
    // las tres cartas arriba (dibujo, nombre y tipo) y la ficha del marcado debajo, sin que se corte nada
    // en pantallas bajas (el ordenador en panorámico) las cartas encogen y la ficha no repite el tipo
    this.compacta = H < 330;
    const top = 26, ch = Phaser.Math.Clamp(H - 42 - (this.compacta ? 124 : 142), 64, 104);
    const esc = Math.min(0.75, ((ch - 36) / 68) * 0.75);
    this.cards = this.ids.map((id, i) => {
      const x = W / 2 + (i - 1) * 104;
      const box = kbox(this, x - 50, top, 100, ch);
      const im = this.add.image(x, top + ch - 32, `b_frente_${id}`).setOrigin(0.5, 1).setScale(esc);
      const n = kt(this, x, top + ch - 30, especie(id).nombre, KC.ink).setOrigin(0.5, 0);
      this.add.image(x, top + ch - 16, tipoKey(especie(id).tipos[0])).setOrigin(0.5, 0);
      return { x, im, n, box };
    });
    this.cur = this.add.image(0, top + ch + 2, 'kit_siguiente').setOrigin(0.5, 0).setFlipY(true);
    this.tweens.add({ targets: this.cur, y: top + ch + 5, duration: 320, yoyo: true, repeat: -1 });
    this.fy = top + ch + 16;
    this.ficha = [];
    this.draw();
  }
  // la ficha: tipo, fuerte contra, débil contra, los dos primeros ataques y la descripción
  pintaFicha(id) {
    const A = U.apunta;
    this.ficha.forEach((o) => o.destroy());
    const keep = (o) => { this.ficha.push(o); return o.setDepth(2); };
    const e = especie(id), tipo = e.tipos[0];
    const fuerte = todosTipos().filter((t) => eficacia(tipo, [t]) >= 2);
    const debil = debilidades(e.tipos);
    const x0 = 20, y0 = this.fy, w = W - 16;
    let y = y0 + 12;
    const fila = (label, tipos) => {
      const t = keep(kt(this, x0, y, label, KC.soft));
      let cx = x0 + t.width + 6;
      tipos.forEach((tp) => { keep(this.add.image(cx, y - 1, tipoKey(tp)).setOrigin(0)); cx += 18; });
      // QA final: además de los iconos, el nombre de los tipos en texto
      keep(kt(this, cx + 2, y, tipos.join(', '), KC.ink).setWordWrapWidth(Math.max(60, x0 + w - 24 - cx), true));
      y += 18;
    };
    if (!this.compacta) fila(A.fichaTipo, e.tipos);
    fila(A.fichaFuerte, fuerte);
    fila(A.fichaDebil, debil);
    keep(kt(this, x0, y, A.fichaAtaques, KC.soft));
    y += 13;
    e.aprende.filter(([n]) => n <= AV.reglas.inicio.nivelInicial).slice(0, 2).forEach(([, a]) => {
      const at = ataque(a);
      keep(this.add.image(x0, y - 1, tipoKey(at.tipo)).setOrigin(0).setScale(0.75));
      const t = keep(kt(this, x0 + 16, y, at.nombre, KC.ink));
      if (at.texto) keep(kt(this, x0 + 22 + t.width, y, at.texto, KC.soft).setWordWrapWidth(w - 44 - t.width, true));
      y += Math.max(13, this.ficha[this.ficha.length - 1].height + 3);
    });
    const d = keep(kt(this, x0, y + 3, e.texto, KC.ink).setWordWrapWidth(w - 20, true).setLineSpacing(2));
    y += d.height + 12;
    keep(kpanel(this, 8, y0, w, y - y0)).setDepth(1);
  }
  draw() {
    this.cards.forEach((c, i) => {
      const on = i === this.sel;
      c.box.setTint(on ? 0xffffff : 0xb8b0c8);
      c.im.setAlpha(on ? 1 : 0.55);
      c.n.setColor(on ? KC.acc : KC.ink);
      if (on) this.cur.setX(c.x);
    });
    if (this.ficha) this.pintaFicha(this.ids[this.sel]);
  }
  async pick() {
    const id = this.ids[this.sel];
    this.busy = true;
    // QA final: mientras preguntas, fuera la ficha: la caja del Sí/No no tapa la carta
    this.ficha.forEach((o) => o.setVisible(false));
    const r = await say1(this, U.apunta.confirma, { x: especie(id).nombre, t: especie(id).tipos.join('/') }, [U.apunta.si, U.apunta.no]);
    this.busy = false;
    this.t0 = this.time.now;
    if (r === 0) this.close(id); else this.ficha.forEach((o) => o.setVisible(true));
  }
  update() {
    if (this.busy) return;
    if (input.a && this.time.now - this.t0 < 400) { input.consume(); return; }
    const d = input.dir;
    if (d === 'left' || d === 'right') this.move(d === 'left' ? -1 : 1, this.ids.length);
    if (input.a) { input.consume(); sfx.confirm(); this.pick(); }
  }
}

// ---------- diploma de la Bichodex (ui/kit/diploma.png), a pantalla completa ----------
// lo da la madre al completar la Bichodex; se vuelve a ver desde el carnet (abajo)
export class AvDiplomaScene extends AvList {
  constructor() { super('AvDiploma'); }
  create() {
    const D = U.diploma;
    this.add.rectangle(0, 0, W, H, 0x14101e).setOrigin(0);
    const y0 = Math.round((H - 214) / 2) - 8;
    const im = this.add.image(W / 2, y0 + 107, 'kit_diploma');
    this.tweens.add({ targets: im, scale: { from: 0.85, to: 1 }, alpha: { from: 0, to: 1 }, duration: 350, ease: 'Back.easeOut' });
    const f = av.flags.diplomaFecha || new Date().toISOString().slice(0, 10);
    const [a, m, d] = f.split('-');
    const T = (y, t, c = '#3a2414', size = 8) => kt(this, W / 2, y0 + y, t, c, size).setOrigin(0.5, 0);
    const objs = [
      T(44, D.titulo, '#b3401a'),
      T(60, D.otorga),
      T(72, av.prota.nombre.toUpperCase(), '#1f3f8a', 16),
      T(93, D.por),
      T(105, tx(D.bichos, { n: cuentaDex(AV.bichos.bichos).c })),
      T(121, tx(D.fecha, { d: `${d}/${m}/${a}` }), '#6a4a2a'),
      T(133, D.firma, '#6a4a2a'),
    ];
    objs.forEach((o) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, delay: 300, duration: 300 }); });
    addText(this, W / 2, H - 13, D.ayuda, COLORS.soft).setOrigin(0.5, 0);
  }
  update() { if (input.b || input.a) this.close(); }
}
