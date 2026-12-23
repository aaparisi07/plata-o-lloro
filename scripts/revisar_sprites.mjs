// Busca fallos de recorte en los sprites de personajes (npm run revisar:sprites):
//  - píxeles semitransparentes (en el mapa se ven borrosos o "lavados"): todo tiene que ser opaco o vacío
//  - dibujos "comidos": demasiados huecos vacíos rodeados de dibujo (le pasó al vestido blanco de Irene)
import { readdirSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const BASE = new URL('../public/assets/', import.meta.url).pathname;
const DIRS = ['sprites', 'sprites/personajes', 'sprites/personajes32', 'entrenadores', 'espaldas'];
const MAX_HUECO = 0.12; // parte del dibujo que puede ser hueco (entre un brazo y el cuerpo, por ejemplo)

// los retratos y muñecos que no salen en LA NOCHE son de la Aventura: se avisa, pero no cuentan como fallo aquí
const usados = new Set(Object.values(JSON.parse(readFileSync(`${BASE}sprites/personajes32/noche.json`))).flatMap((v) => [v?.mapa, v?.frente]));
const ajeno = (d, f) => ['sprites/personajes32', 'entrenadores'].includes(d) && !usados.has(f.replace(/(_reto)?\.png$/, ''));
const nota = (d, f) => { if (ajeno(d, f)) return ' (de la Aventura)'; mal++; return ''; };

let mal = 0, n = 0;
for (const d of DIRS) {
  for (const f of readdirSync(BASE + d).filter((x) => x.endsWith('.png') && !x.startsWith('_'))) {
    const { width: w, height: h, data } = PNG.sync.read(readFileSync(`${BASE}${d}/${f}`));
    const a = (i) => data[i * 4 + 3];
    let semi = 0, solid = 0;
    for (let i = 0; i < w * h; i++) { if (a(i) === 255) solid++; else if (a(i)) semi++; }
    // el vacío de fuera, desde el borde; lo vacío que queda son huecos
    const out = new Uint8Array(w * h), q = [];
    const add = (x, y) => { const i = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && !out[i] && !a(i)) { out[i] = 1; q.push([x, y]); } };
    for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
    for (let y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
    while (q.length) { const [x, y] = q.pop(); add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }
    let holes = 0;
    for (let i = 0; i < w * h; i++) if (!a(i) && !out[i]) holes++;
    n++;
    if (semi) console.log(`${d}/${f}${nota(d, f)}: ${semi} píxeles semitransparentes`);
    if (holes > solid * MAX_HUECO) { console.log(`${d}/${f}${nota(d, f)}: ${holes} píxeles de hueco dentro del dibujo (${Math.round((100 * holes) / solid)} %): ¿recorte comido?`); }
  }
}
console.log(mal ? `${mal} avisos en ${n} sprites.` : `Sprites: bien (${n}).`);
process.exit(mal ? 1 : 0);
