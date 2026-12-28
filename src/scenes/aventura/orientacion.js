// Saber siempre a dónde ir (QA del tramo 2, docs/revisiones/QA_AVENTURA_TRAMO_2.md):
//  - la flecha de objetivo: una flecha pequeña en el borde de la pantalla con el nombre del sitio («RIBA-ROJA ▶»,
//    «GIMNASIO DE JUAN ▲») que apunta al siguiente objetivo de la historia. Sale del mismo sitio que la línea de
//    objetivo del menú de pausa (el último bloque visible de grupo_chat.json con 'destino'). Si el objetivo está en
//    otro mapa, la ruta se busca por las puertas de los mapas y apunta a la salida que lleva hacia él.
//    Se apaga en OPCIONES (av.opciones.sinFlecha).
//  - las señales de salida: en cada salida de ciudad o de ruta, un cartel con flecha y adónde lleva
//    («◀ RUTA 4 · RIBA-ROJA») y flechas pintadas en el suelo en las casillas de salida. Se leen con A.
//  - el prota no se pierde detrás de tejados, árboles o la hierba alta: una copia medio transparente por encima.
import Phaser from 'phaser';
import { AV } from '../../data/aventura.js';
import { av, flag, vencido } from '../../systems/aventura.js';
import { destinoActual } from '../../systems/grupo.js';
import { W, H, addText } from '../../systems/dialog.js';
import { U, tx } from './avui.js';

const T = 16;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const FLECHA = { up: '▲', down: '▼', left: '◀', right: '▶' };
const mapas = () => AV.mapas.mapas;
const nombre = (id) => (U.mapas[id] || id || '').toUpperCase();

// ¿se puede cruzar esta puerta ahora? (las mismas reglas que al andar: medallas, flag, entrenador vencido)
function abierta(p) {
  if (!p.a || p.cerrada || p.proximament || !mapas()[p.a]) return false;
  if (p.medallas && av.medallas.length < p.medallas) return false;
  if (p.flag && !flag(p.flag)) return false;
  if (p.vencido && !vencido(p.vencido)) return false;
  return true;
}

// la puerta de fuera que lleva a un interior (el gimnasio de Juan → la de Riba-roja)
export function puertaHacia(a) {
  for (const [id, m] of Object.entries(mapas())) {
    if (!m.exterior) continue;
    const ps = (m.puertas || []).filter((p) => p.a === a);
    if (ps.length) return { mapa: id, casillas: ps.map((p) => [p.x, p.y]) };
  }
  return null;
}

// camino de mapas (BFS por las puertas abiertas) de 'desde' a 'hasta': [desde, ..., hasta] o null
export function caminoMapas(desde, hasta) {
  if (desde === hasta) return [desde];
  const prev = new Map([[desde, null]]);
  const q = [desde];
  while (q.length) {
    const m = q.shift();
    for (const p of mapas()[m]?.puertas || []) {
      if (!abierta(p) || prev.has(p.a)) continue;
      prev.set(p.a, m);
      if (p.a === hasta) {
        const c = [hasta];
        for (let x = m; x; x = prev.get(x)) c.unshift(x);
        return c;
      }
      q.push(p.a);
    }
  }
  return null;
}

// El objetivo de ahora visto desde el mapa en el que estás: { x, y (casilla a la que apuntar), texto, final }
// o null (no hay objetivo, ya estás en él o no hay camino). 'final': la casilla es el objetivo, no una salida.
export function objetivoEnMapa(mapa = av.mapa, px = av.x, py = av.y) {
  const d = destinoActual();
  if (!d) return null;
  let dest = d.mapa, casillas = null;
  if (d.a) {
    if (mapa === d.a) return null; // ya estás dentro
    const p = puertaHacia(d.a);
    if (!p) return null;
    dest = p.mapa; casillas = p.casillas;
  }
  const texto = d.texto ? (U.guia.textos?.[d.texto] || d.texto) : d.a ? nombre(d.a) : nombre(dest);
  if (d.x != null && !d.a) casillas = [[d.x, d.y]]; // una casilla concreta de la ciudad (el carrito de Joseja)
  if (mapa === dest) {
    if (!casillas) return null; // ya has llegado a la ciudad
    const [x, y] = cerca(casillas, px, py);
    return { x, y, texto, final: true };
  }
  const c = caminoMapas(mapa, dest);
  if (!c) return null;
  const sig = c[1];
  const ps = (mapas()[mapa].puertas || []).filter((p) => p.a === sig && abierta(p)).map((p) => [p.x, p.y]);
  if (!ps.length) return null;
  const [x, y] = cerca(ps, px, py);
  return { x, y, texto: nombre(dest), final: false, siguiente: sig };
}
const cerca = (cs, x, y) => cs.reduce((b, c) => (Math.abs(c[0] - x) + Math.abs(c[1] - y) < Math.abs(b[0] - x) + Math.abs(b[1] - y) ? c : b));

// lado del mapa por el que sale una puerta del borde ('left'...), o null si no está en el borde
function ladoBorde(def, M, p) {
  if (p.dir === 'left' && p.x === 0) return 'left';
  if (p.dir === 'right' && p.x === M.W - 1) return 'right';
  if (p.dir === 'up' && p.y === 0) return 'up';
  if (p.dir === 'down' && p.y === M.H - 1) return 'down';
  return null;
}

// texto de la señal de una salida: «◀ RUTA 4 · RIBA-ROJA» (si lleva a una ruta, también el pueblo del otro lado)
export function textoSalida(desde, a, dir) {
  let t = nombre(a);
  if (/^ruta/.test(a)) {
    const otro = (mapas()[a].puertas || []).map((p) => p.a).find((x) => x && x !== desde && mapas()[x]?.exterior && !/^ruta/.test(x));
    if (otro) t += ` · ${nombre(otro)}`;
  }
  return dir === 'right' || dir === 'down' ? `${t} ${FLECHA[dir]}` : `${FLECHA[dir]} ${t}`;
}

export const orientacion = {
  // al crear el mapa: señales y flechas de las salidas, la flecha de objetivo y la copia del prota
  setupOrientacion() {
    const def = this.def, M = this.M;
    this.salidas = [];
    if (def.exterior) {
      const grupos = [];
      for (const p of def.puertas || []) {
        if (!abierta(p) || !mapas()[p.a].exterior) continue;
        const lado = ladoBorde(def, M, p);
        if (!lado) continue;
        const g = grupos.find((q) => q.a === p.a && q.lado === lado);
        if (g) g.casillas.push([p.x, p.y]); else grupos.push({ a: p.a, lado, casillas: [[p.x, p.y]] });
      }
      const g0 = this.add.graphics().setDepth(-7);
      const puestas = []; // cajas de las señales ya puestas (BENIMACLET y ALBORAYA no se pisan)
      for (const g of grupos) {
        const texto = textoSalida(av.mapa, g.a, g.lado);
        // flechas pintadas en el suelo, en cada casilla de salida
        for (const [x, y] of g.casillas) {
          const cx = x * T + 8, cy = y * T + 8, [dx, dy] = DELTA[g.lado], ox = -dy, oy = dx;
          g0.fillStyle(0xffffff, 0.55).fillTriangle(cx + dx * 6, cy + dy * 6, cx - dx * 3 + ox * 5, cy - dy * 3 + oy * 5, cx - dx * 3 - ox * 5, cy - dy * 3 - oy * 5);
          g0.lineStyle(1, 0x3a2414, 0.5).strokeTriangle(cx + dx * 6, cy + dy * 6, cx - dx * 3 + ox * 5, cy - dy * 3 + oy * 5, cx - dx * 3 - ox * 5, cy - dy * 3 - oy * 5);
        }
        // la señal: un cartel de madera a 2 casillas del borde, al lado del camino
        const xs = g.casillas.map((c) => c[0]), ys = g.casillas.map((c) => c[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const t = addText(this, 0, 0, texto, '#fff4d0', 8).setOrigin(0.5);
        const bw = t.width + 10, bh = t.height + 5;
        // dónde: al lado del camino (encima o debajo; a izquierda o derecha), donde no tape un edificio
        const libre = (cx, cy) => {
          const ax0 = Math.floor((cx - bw / 2) / T), ax1 = Math.floor((cx + bw / 2) / T), ay0 = Math.floor((cy - bh / 2) / T), ay1 = Math.floor((cy + bh / 2 + 6) / T);
          let n = 0;
          for (let yy = ay0; yy <= ay1; yy++) for (let xx = ax0; xx <= ax1; xx++) {
            if (xx < 0 || yy < 0 || xx >= M.W || yy >= M.H) { n += 3; continue; }
            if (M.solid[yy * M.W + xx] && !'TX'.includes(def.filas[yy][xx])) n++;
            if ((def.puertas || []).some((q) => q.x === xx && q.y === yy && !q.cerrada)) n += 5;
          }
          for (const [qx, qy, qw, qh] of puestas) if (Math.abs(cx - qx) < (bw + qw) / 2 + 2 && Math.abs(cy - qy) < (bh + qh) / 2 + 2) n += 20;
          return n;
        };
        let cands;
        if (g.lado === 'left' || g.lado === 'right') {
          const sx0 = g.lado === 'left' ? 2 * T + bw / 2 : M.W * T - 2 * T - bw / 2;
          cands = [[sx0, y0 * T - bh / 2 - 2], [sx0, (y1 + 1) * T + bh / 2 + 2], [sx0, y0 * T - bh / 2 - T - 2], [sx0, (y1 + 2) * T + bh / 2 + 2]];
        } else {
          const sy0 = g.lado === 'up' ? 2 * T + bh / 2 : M.H * T - 2 * T - bh / 2;
          cands = [[(x1 + 1) * T + bw / 2 + 4, sy0], [x0 * T - bw / 2 - 4, sy0], [(x1 + 1) * T + bw / 2 + 4, sy0 + (g.lado === 'up' ? T : -T)], [x0 * T - bw / 2 - 4, sy0 + (g.lado === 'up' ? T : -T)]];
        }
        if (g.lado === 'left' || g.lado === 'right') cands.push([cands[0][0], y0 * T - bh / 2 - 2 * T - 2], [cands[0][0], (y1 + 3) * T + bh / 2 + 2]);
        else cands.push([(x1 + 3) * T + bw / 2 + 4, cands[0][1]], [x0 * T - bw / 2 - 2 * T - 4, cands[0][1]]);
        let [sx, sy] = cands.reduce((b, c) => (libre(...c) < libre(...b) ? c : b));
        sx = Phaser.Math.Clamp(sx, bw / 2 + 2, M.W * T - bw / 2 - 2);
        sy = Phaser.Math.Clamp(sy, bh / 2 + 2, M.H * T - bh / 2 - 2);
        puestas.push([sx, sy, bw, bh]);
        const bg = this.add.graphics();
        bg.fillStyle(0x3a2414).fillRect(sx - 1, sy + bh / 2, 2, 6); // el poste
        bg.fillStyle(0x5a3a1e).fillRoundedRect(sx - bw / 2, sy - bh / 2, bw, bh, 2).lineStyle(1, 0xf2c14e).strokeRoundedRect(sx - bw / 2, sy - bh / 2, bw, bh, 2);
        const prof = 9000 + sy / 100; // por encima del mapa: las señales se leen siempre
        bg.setDepth(prof); t.setPosition(sx, sy).setDepth(prof + 0.1);
        this.salidas.push({ ...g, texto, img: [bg, t] });
      }
    }
    // la copia del prota: medio transparente y por encima de todo (tejados, árboles, la hierba alta)
    this.fantasma = this.add.sprite(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name).setOrigin(0.5, 1).setAlpha(0.42).setDepth(9300);
    // la flecha de objetivo (fija a la pantalla)
    this.objFlecha = this.add.sprite(0, 0, 'kit_flecha_entrada', 0).setScrollFactor(0).setDepth(9890).setVisible(false);
    this.objFlecha.play('flecha_entrada');
    this.objTexto = addText(this, 0, 0, '', '#fff4d0', 8).setScrollFactor(0).setDepth(9891).setVisible(false);
    this.objFondo = this.add.graphics().setScrollFactor(0).setDepth(9889).setVisible(false);
    this.objCache = null;
  },

  // lo que dice un vecino que orienta (n.guia en el mapa): hacia dónde está lo siguiente
  textoGuia() {
    const G = U.guia, o = objetivoEnMapa();
    if (!o) return G.nada;
    if (o.final) return tx(G.aqui, { o: o.texto });
    const p = (mapas()[av.mapa].puertas || []).find((q) => q.x === o.x && q.y === o.y);
    return tx(G.busca, { o: o.texto, lado: G.lados[p?.dir] || '', via: nombre(o.siguiente) });
  },

  // el nombre del pueblo en grande al llegar desde otro mapa de fuera (con lo propio que tiene debajo)
  rotuloPueblo() {
    const prev = orientacion._ultimo;
    orientacion._ultimo = av.mapa;
    if (!this.def.exterior || /^ruta/.test(av.mapa) || !U.lemas[av.mapa] || prev === av.mapa || !prev || !mapas()[prev]?.exterior) return false;
    const t = addText(this, W / 2, 70, nombre(av.mapa), '#ffcf3f', 16).setOrigin(0.5).setScrollFactor(0).setDepth(9902);
    const l = addText(this, W / 2, 92, U.lemas[av.mapa], '#fff4d0', 8).setOrigin(0.5).setScrollFactor(0).setDepth(9902);
    const w = Math.max(t.width, l.width) + 24;
    const g = this.add.graphics().setScrollFactor(0).setDepth(9901);
    g.fillStyle(0x14101e, 0.85).fillRoundedRect(W / 2 - w / 2, 56, w, 50, 4).lineStyle(1, 0xf2c14e).strokeRoundedRect(W / 2 - w / 2, 56, w, 50, 4);
    this.tweens.add({ targets: [t, l, g], alpha: 0, delay: 2000, duration: 500, onComplete: () => { t.destroy(); l.destroy(); g.destroy(); } });
    return true;
  },

  // la salida del borde en la que estás o que miras (para leer su señal con A)
  salidaAqui(x, y, dir) {
    return (this.salidas || []).find((s) => s.lado === dir && s.casillas.some(([cx, cy]) => cx === x && cy === y)) || null;
  },

  updateOrientacion(time) {
    // la copia del prota sigue al de verdad
    if (this.fantasma) {
      const p = this.player;
      this.fantasma.setTexture(p.texture.key, p.frame.name).setPosition(p.x, p.y).setVisible(p.visible && p.alpha > 0.5).setFlipX(p.flipX);
    }
    if (!this.objFlecha) return;
    const apagada = av.opciones?.sinFlecha || this.busy || this.scene.isActive('Dialog') || this.def.oscuro || this.params.sinFlecha;
    // la ruta se recalcula al cambiar de casilla (o cada segundo, por si cambia el objetivo)
    const k = `${av.mapa},${av.x},${av.y}`;
    if (!this.objCache || this.objCache.k !== k || time - this.objCache.t > 1000) this.objCache = { k, t: time, o: objetivoEnMapa() };
    const o = this.objCache.o;
    const ver = !apagada && !!o;
    this.objFlecha.setVisible(ver);
    [this.objTexto, this.objFondo].forEach((x) => x.setVisible(false));
    if (!ver) return;
    const cam = this.cameras.main;
    const tx0 = o.x * T + 8 - cam.scrollX, ty0 = o.y * T + 8 - cam.scrollY;
    const px = this.player.x - cam.scrollX, py = this.player.y - 12 - cam.scrollY;
    const M0 = 14, top = 26, bot = H - 14; // márgenes: arriba van el nombre del sitio y el móvil
    let ax, ay, rot, dir;
    if (tx0 > M0 && tx0 < W - M0 && ty0 > top && ty0 < bot) {
      // se ve en la pantalla: la flecha rebota encima, apuntando hacia abajo
      ax = tx0; ay = ty0 - 14 + Math.sin(time / 180) * 2; rot = Math.PI; dir = 'down';
    } else {
      // fuera: en el borde, en la línea del prota al objetivo
      const dx = tx0 - px, dy = ty0 - py;
      const sx = dx > 0 ? (W - M0 - px) / dx : dx < 0 ? (M0 - px) / dx : Infinity;
      const sy = dy > 0 ? (bot - py) / dy : dy < 0 ? (top - py) / dy : Infinity;
      const s = Math.min(sx, sy);
      ax = Phaser.Math.Clamp(px + dx * s, M0, W - M0); ay = Phaser.Math.Clamp(py + dy * s, top, bot);
      rot = Math.atan2(dy, dx) + Math.PI / 2;
      dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }
    this.objFlecha.setPosition(ax, ay).setRotation(rot);
    // QA final: el nombre solo cuando la flecha está en el borde (si se ve el sitio, ya lleva su rótulo; así no se
    // duplica «CASAL DE LA FALLA» ni tapa la puerta o al prota) y nunca dentro de un interior
    if (dir === 'down' && rot === Math.PI || !this.def.exterior) return;
    [this.objTexto, this.objFondo].forEach((x) => x.setVisible(true));
    const texto = dir === 'left' ? `${FLECHA.left} ${o.texto}` : `${o.texto} ${FLECHA[dir]}`;
    if (this.objTexto.text !== texto) this.objTexto.setText(texto);
    const tw = this.objTexto.width, th = this.objTexto.height;
    // el nombre, al lado de la flecha y siempre dentro de la pantalla
    let lx = ax - tw / 2, ly = dir === 'up' ? ay + 10 : ay - 10 - th;
    if (dir === 'down' && ly < top) ly = ay + 10;
    if (ax > W - M0 - 2) { lx = ax - 10 - tw; ly = ay - th / 2; }
    if (ax < M0 + 2) { lx = ax + 10; ly = ay - th / 2; }
    lx = Phaser.Math.Clamp(lx, 3, W - tw - 3); ly = Phaser.Math.Clamp(ly, top - 4, H - th - 3);
    this.objTexto.setPosition(Math.round(lx), Math.round(ly));
    this.objFondo.clear().fillStyle(0x14101e, 0.82).fillRoundedRect(Math.round(lx) - 3, Math.round(ly) - 2, tw + 6, th + 4, 3).lineStyle(1, 0xf2c14e, 0.9).strokeRoundedRect(Math.round(lx) - 3, Math.round(ly) - 2, tw + 6, th + 4, 3);
  },
};
