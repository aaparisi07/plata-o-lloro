// Iconos de la app de la Aventura (public/icons/aventura-*.png; docs/aventura-app-instalable.md): la Taronja del logo
// del título (public/assets/titulo/logo.png) sobre el azul de la cinta «LA AVENTURA», para que no se confunda con la
// moneda de la Noche. Pixel art ampliado por un número entero, sin suavizar. Uso: npm run iconos
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const logo = PNG.sync.read(readFileSync('public/assets/titulo/logo.png'));
// la naranja del logo, sin las letras de los lados: x 120-162, y 0-63, y solo lo que toca al cuerpo, el rabito y la hoja
const X0 = 120, X1 = 163, Y0 = 0, Y1 = 64; // (la «L» empieza en x 163)
const CX = 142.5, CY = 42, R = 22.5; // el cuerpo
const dentro = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= R * R || (y < 26 && x >= 131);
const px = (x, y) => { const i = (y * logo.width + x) * 4; return logo.data.slice(i, i + 4); };
let a0 = Infinity, b0 = Infinity, a1 = -1, b1 = -1;
for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (px(x, y)[3] > 0 && dentro(x, y)) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
const NW = a1 - a0 + 1, NH = b1 - b0 + 1;
const naranja = (x, y) => (dentro(a0 + x, b0 + y) ? px(a0 + x, b0 + y) : [0, 0, 0, 0]);

const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const C = { fondo: rgb('1d3f9e'), aro: rgb('2f6fd6'), luz: rgb('4f8ff0'), chispa: rgb('ffd23a'), rosa: rgb('ff6fb0'), blanco: rgb('ffffff') };

// lado: tamaño del PNG; esc: cuánto se amplía cada píxel; cuerpo: lo que mide el disco de luz (en píxeles de dibujo)
function icono(nombre, lado, esc) {
  const png = new PNG({ width: lado, height: lado });
  const n = Math.ceil(lado / esc); // la rejilla de dibujo
  const ox = Math.floor((n - NW) / 2), oy = Math.floor((n - NH) / 2) + 1;
  const cx = ox + (CX - a0), cy = oy + (CY - b0);
  const chispas = [[0.12, 0.16, 'chispa'], [0.86, 0.14, 'rosa'], [0.1, 0.84, 'rosa'], [0.88, 0.86, 'chispa'], [0.5, 0.06, 'blanco'], [0.06, 0.5, 'chispa'], [0.94, 0.52, 'blanco']];
  const color = (gx, gy) => {
    const p = naranja(gx - ox, gy - oy);
    if (gx - ox >= 0 && gy - oy >= 0 && gx - ox < NW && gy - oy < NH && p[3] > 0) return [p[0], p[1], p[2]];
    for (const [fx, fy, c] of chispas) { const sx = Math.round(fx * n), sy = Math.round(fy * n); if ((gx === sx && Math.abs(gy - sy) <= 1) || (gy === sy && Math.abs(gx - sx) <= 1)) return C[c]; }
    const d = Math.hypot(gx + 0.5 - cx, gy + 0.5 - cy);
    return d < R + 5 ? C.luz : d < R + 8 ? C.aro : C.fondo;
  };
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const [r, g, b] = color(Math.floor(x / esc), Math.floor(y / esc)), i = (y * lado + x) * 4;
    png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = 255;
  }
  writeFileSync(`public/icons/${nombre}.png`, PNG.sync.write(png));
  console.log(nombre, `${lado}x${lado}`, `naranja ${NW}x${NH} x${esc}`);
}

mkdirSync('public/icons', { recursive: true });
icono('aventura-192', 192, 3);
icono('aventura-512', 512, 8);
icono('aventura-maskable-512', 512, 6); // la naranja entera dentro del círculo seguro (80 % central)
icono('aventura-180', 180, 3); // iPhone: sin transparencia
