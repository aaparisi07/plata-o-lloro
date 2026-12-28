// Piezas de interfaz compartidas: cajas, texto pixelado y texto que se escribe letra a letra.
import { sfx } from './sfx.js';

// El ancho es fijo; el alto se elige al arrancar para llenar la pantalla (docs/fase4.md, sección 1):
// en el móvil en vertical sale un formato alto (hasta unos 3:4) y en el ordenador o en horizontal, 4:3.
export const W = 320;
export const H_MIN = 240, H_MAX = 528;
export let H = 240;
export function setHeight(h) { H = Math.max(H_MIN, Math.min(H_MAX, Math.round(h / 2) * 2)); return H; }
export const FONT = '"Plata Enye", "Press Start 2P", monospace'; // la primera, solo la eñe y las vocales con tilde (style.css)
// offBg / offInk: botones que no se pueden pulsar (en gris, pero que se lean)
export const COLORS = { ink: '#f4ead5', acc: '#ffcf3f', soft: '#b9a9e6', dark: '#14101e', fill: '#2b1f4a', offInk: '#d2ccdf' };
export const OFF_BG = 0x3b3646;

// Caja al estilo del prototipo: borde oscuro, filete claro y fondo morado.
export function drawBox(g, x, y, w, h) {
  g.fillStyle(0x14101e).fillRect(x, y, w, h);
  g.fillStyle(0xf4ead5).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(0x2b1f4a).fillRect(x + 4, y + 4, w - 8, h - 8);
  return g;
}

export function addBox(scene, x, y, w, h) {
  return drawBox(scene.add.graphics(), x, y, w, h);
}

export function addText(scene, x, y, str, color = COLORS.ink, size = 8) {
  return conTilde(scene.add.text(x, y, '', { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 4, testString: '|MEqgy' }), size)
    .setText(str).setShadow(1, 1, '#000000', 0, false, true);
}

// La tilde de las mayúsculas (y la de la Ñ) va por encima de la letra (scripts/fuente_enye.py): si hay alguna en la
// primera línea, un píxel de aire arriba para que no se corte
const ALTAS = /^[^\n]*[ÁÉÍÓÚÀÈÌÒÙÑ]/;
export function conTilde(t, size = 8) {
  const pinta = t.updateText;
  t.updateText = function () {
    const aire = Math.ceil(size / 8);
    if (this.padding.top < aire && ALTAS.test(this.text)) this.padding.top = aire;
    return pinta.call(this);
  };
  return t;
}

// Encoge un texto si no cabe en w (los nombres largos en sus casillas). Se ve bien con el lienzo ampliado (hiRes).
export function fitText(t, w) {
  t.setScale(t.width > w ? w / t.width : 1);
  return t;
}

// Parte un texto en trozos de n filas como mucho, para el ancho de letra que ya tiene puesto el objeto t.
export function pagesOf(t, str, n) {
  const rows = t.getWrappedText(str);
  const out = [];
  for (let i = 0; i < rows.length; i += n) out.push(rows.slice(i, i + n).join('\n'));
  return out.length ? out : [''];
}

// Lo último de un registro: las frases más recientes que caben enteras en n filas (la última, siempre entera).
export function ultimasEnteras(t, frases, n) {
  let out = [];
  for (let i = frases.length - 1; i >= 0; i--) {
    const rows = t.getWrappedText(frases[i]);
    if (out.length && out.length + rows.length > n) break;
    out = [...rows, ...out];
  }
  return out;
}

// Pie con los controles: una banda oscura abajo del todo y el texto entero, centrado y en las líneas que haga falta.
export function pie(scene, str, depth = 50) {
  const t = addText(scene, W / 2, 0, str).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(W - 24, true).setLineSpacing(2).setDepth(depth);
  const h = t.height + 7;
  t.setY(H - h + 4);
  const g = scene.add.graphics().setDepth(depth - 1);
  g.fillStyle(0x14101e, 0.75).fillRect(0, H - h, W, h);
  t.alto = h;
  t.banda = g;
  return t;
}

// Texto de `filas` líneas que, si no cabe, va pasando por trozos cada `ms` (descripciones de los menús).
export class LinePager {
  constructor(t, chars, ms = 1900, filas = 1) { this.t = t; this.chars = chars; this.ms = ms; this.filas = filas; this.full = null; this.parts = ['']; }
  set(str) {
    if (str === this.full) return;
    this.full = str;
    const rows = [];
    let cur = '';
    String(str).split(' ').forEach((w) => {
      if (cur && cur.length + 1 + w.length > this.chars) { rows.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
    });
    rows.push(cur);
    this.parts = [];
    for (let i = 0; i < rows.length; i += this.filas) this.parts.push(rows.slice(i, i + this.filas).join('\n'));
    this.t0 = null;
    this.k = 0;
    this.t.setText(this.parts[0]);
  }
  update(time) {
    if (this.parts.length < 2) return;
    this.t0 ??= time;
    const k = Math.floor((time - this.t0) / this.ms) % this.parts.length;
    if (k !== this.k) { this.k = k; this.t.setText(this.parts[k]); }
  }
}

// Texto que aparece letra a letra dentro de un ancho dado.
export class TypeWriter {
  constructor(scene, x, y, width, maxLines = 3, speed = 72) {
    this.text = addText(scene, x, y, '');
    this.text.setWordWrapWidth(width, true);
    this.maxLines = maxLines;
    this.speed = speed; // letras por segundo
    this.full = '';
    this.shown = 0;
  }
  set(str) {
    this.full = this.text.getWrappedText(str).slice(0, this.maxLines).join('\n');
    this.shown = 0;
    this.text.setText('');
  }
  get done() { return this.shown >= this.full.length; }
  skip() { this.shown = this.full.length; this.text.setText(this.full); }
  update(delta) {
    if (this.done) return;
    const before = Math.floor(this.shown);
    this.shown = Math.min(this.full.length, this.shown + (this.speed * delta) / 1000);
    const now = Math.floor(this.shown);
    if (now !== before) {
      if (now % 3 === 0) sfx.type();
      this.text.setText(this.full.slice(0, now));
    }
  }
  setDepth(d) { this.text.setDepth(d); return this; }
  setScrollFactor(f) { this.text.setScrollFactor(f); return this; }
}

// Moneda de plata pintada en píxeles (la fuente no tiene emojis): 7×7 con la esquina en (x, y)
export function drawCoin(g, x, y) {
  g.fillStyle(0x14101e).fillRect(x + 2, y - 1, 4, 9).fillRect(x, y + 1, 8, 5).fillRect(x + 1, y, 6, 7);
  g.fillStyle(0xc9d0dc).fillRect(x + 2, y, 4, 7).fillRect(x + 1, y + 1, 6, 5);
  g.fillStyle(0x8a93a6).fillRect(x + 3, y + 2, 2, 3);
  g.fillStyle(0xffffff).fillRect(x + 2, y + 1, 1, 1);
  return g;
}

// Flecha ▼ que parpadea cuando el texto ha terminado.
export function blink(time, period = 660, on = 430) {
  return time % period < on;
}
