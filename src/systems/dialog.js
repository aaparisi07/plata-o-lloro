// Piezas de interfaz compartidas: cajas, texto pixelado y texto que se escribe letra a letra.
import { sfx } from './sfx.js';

// El ancho es fijo; el alto se elige al arrancar para llenar la pantalla (docs/fase4.md, sección 1):
// en el móvil en vertical sale un formato alto (hasta unos 3:4) y en el ordenador o en horizontal, 4:3.
export const W = 320;
export const H_MIN = 240, H_MAX = 432;
export let H = 240;
export function setHeight(h) { H = Math.max(H_MIN, Math.min(H_MAX, Math.round(h / 2) * 2)); return H; }
export const FONT = '"Press Start 2P", monospace';
export const COLORS = { ink: '#f4ead5', acc: '#ffcf3f', soft: '#b9a9e6', dark: '#14101e', fill: '#2b1f4a' };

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
  return scene.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 4 })
    .setShadow(1, 1, '#000000', 0, false, true);
}

// Texto que aparece letra a letra dentro de un ancho dado.
// Velocidad del texto: la Aventura pone aquí sus opciones (systems/avaudio.js, mientras se juega la Aventura).
// velocidad(): letras por segundo; acelera: true si se está manteniendo A (el texto va 'boost' veces más rápido).
// mantenerA: si es true, pulsar A con el texto a medias no lo completa de golpe (lo acelera); B sí lo completa.
export const textoCfg = { velocidad: null, acelera: () => false, boost: 1, mantenerA: false };

export class TypeWriter {
  constructor(scene, x, y, width, maxLines = 3, speed = 72) {
    this.text = addText(scene, x, y, '');
    this.text.setWordWrapWidth(width, true);
    this.maxLines = maxLines;
    this.speed = speed; // letras por segundo
    this.full = '';
    this.shown = 0;
  }
  // parte un texto en páginas que caben en la caja (maxLines líneas, partiendo por palabras)
  trozos(str) {
    const lines = this.text.getWrappedText(String(str ?? '')).map((l) => l.replace(/\s+$/, ''));
    const out = [];
    // páginas parejas: con 4 líneas, 2 + 2 (no 3 + una página con una sola palabra)
    const n = Math.ceil(lines.length / this.maxLines), por = Math.ceil(lines.length / Math.max(1, n));
    for (let i = 0; i < lines.length; i += por) out.push(lines.slice(i, i + por).join('\n'));
    return out.length ? out : [''];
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
    const sp = (textoCfg.velocidad ? textoCfg.velocidad() : this.speed) * (textoCfg.acelera() ? textoCfg.boost : 1);
    this.shown = Math.min(this.full.length, this.shown + (sp * delta) / 1000);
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
