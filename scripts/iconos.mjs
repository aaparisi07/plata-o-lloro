// Dibuja los iconos de la app (public/icons/) en pixel art: una moneda de plata que llora, sobre la noche del título.
// Dibujo de 64×64 ampliado por un número entero, sin suavizar. Uso: npm run iconos
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const N = 64;
const C = { noche: '1a1230', cielo: '2b1f4a', estrella: 'ffcf3f', lila: '6c5a99', negro: '14101e', plata: 'c9d0dc', luz: 'ffffff', sombra: '8a93a6', honda: '5e667a', agua: '6be3ff', azul: '2f8fd8' };
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));

function dibujo(r) {
  const px = Array.from({ length: N }, () => Array(N).fill(C.noche));
  const pon = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) px[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pon(x + i, y + j, c); };
  const disco = (cx, cy, rad, c) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rad * rad) pon(x, y, c); };
  disco(32, 32, 31, C.cielo);
  [[6, 9], [56, 7], [10, 54], [58, 50], [30, 3], [4, 32]].forEach(([x, y], i) => rect(x, y, 2, 2, i % 2 ? C.lila : C.estrella));
  disco(32, 32, r + 2, C.negro);
  disco(32, 32, r, C.honda);
  disco(31.5, 31, r - 1, C.sombra);
  disco(31.5, 31, r - 2.5, C.plata);
  // brillo de arriba a la izquierda
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - 31.5, y + 0.5 - 31), a = Math.atan2(y - 31, x - 31.5);
    if (d > r - 5 && d < r - 3.2 && a > -2.9 && a < -1.9) pon(x, y, C.luz);
  }
  // cejas de pena, ojos y boca torcida
  rect(20, 23, 3, 2, C.negro); rect(23, 21, 4, 2, C.negro);
  rect(41, 23, 3, 2, C.negro); rect(37, 21, 4, 2, C.negro);
  for (const x of [22, 38]) { rect(x, 27, 5, 7, C.negro); rect(x + 1, 28, 2, 2, C.luz); }
  rect(27, 40, 10, 2, C.negro); rect(25, 42, 3, 2, C.negro); rect(36, 42, 3, 2, C.negro);
  // el lagrimón
  rect(41, 35, 4, 2, C.negro); rect(40, 37, 6, 9, C.negro); rect(39, 39, 8, 6, C.negro); rect(41, 46, 4, 1, C.negro);
  rect(42, 36, 2, 3, C.agua); rect(41, 38, 4, 7, C.agua); rect(40, 40, 6, 4, C.agua); rect(43, 41, 3, 3, C.azul); rect(41, 40, 1, 2, C.luz);
  return px;
}

function guarda(nombre, px, escala, corte = 0) {
  const n = N - corte * 2, png = new PNG({ width: n * escala, height: n * escala });
  for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
    const [r, g, b] = rgb(px[corte + Math.floor(y / escala)][corte + Math.floor(x / escala)]), i = (y * png.width + x) * 4;
    png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = 255;
  }
  writeFileSync(`public/icons/${nombre}.png`, PNG.sync.write(png));
  console.log(nombre, `${png.width}x${png.height}`);
}

mkdirSync('public/icons', { recursive: true });
guarda('noche-192', dibujo(26), 3);
guarda('noche-512', dibujo(26), 8);
guarda('noche-maskable-512', dibujo(21), 8); // todo dentro del círculo seguro (40 % del ancho)
guarda('noche-180', dibujo(24), 3, 2); // 60×60 a 3
