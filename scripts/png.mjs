// Lienzo RGBA mínimo para dibujar placeholders y guardarlos como PNG.
import { PNG } from 'pngjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function hexToRgba(col) {
  let h = col.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

export class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.png = new PNG({ width: w, height: h });
    this.png.data.fill(0);
  }
  // pinta con mezcla alfa simple
  px(x, y, rgba) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.png.data;
    const a = rgba[3] / 255;
    if (a >= 1) { d[i] = rgba[0]; d[i + 1] = rgba[1]; d[i + 2] = rgba[2]; d[i + 3] = 255; return; }
    d[i] = Math.round(rgba[0] * a + d[i] * (1 - a));
    d[i + 1] = Math.round(rgba[1] * a + d[i + 1] * (1 - a));
    d[i + 2] = Math.round(rgba[2] * a + d[i + 2] * (1 - a));
    d[i + 3] = Math.min(255, Math.round(255 * a + d[i + 3] * (1 - a)));
  }
  rect(x, y, w, h, col) {
    const c = hexToRgba(col);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }
  // copia otro lienzo escalado con vecino más cercano
  blit(src, dx, dy, scale = 1) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4, s = src.png.data;
      if (!s[i + 3]) continue;
      const c = [s[i], s[i + 1], s[i + 2], s[i + 3]];
      for (let yy = 0; yy < scale; yy++) for (let xx = 0; xx < scale; xx++) this.px(dx + x * scale + xx, dy + y * scale + yy, c);
    }
  }
  save(file) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, PNG.sync.write(this.png));
  }
}
