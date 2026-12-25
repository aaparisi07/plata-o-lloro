// Atlas de texturas para que la Aventura cargue rápido (docs/aventura-carga.md).
// Junta los PNG pequeños de public/assets (≤ 512 px por lado) en unas pocas hojas grandes, por grupos (lo del
// título, lo del mapa, las caras, lo del combate...), y las escribe en public/atlas/ con su nombre con huella
// (se pueden guardar para siempre en la caché). Los originales de public/assets no se tocan: el juego sigue
// pidiendo «ui/kit/caja.png» y el cargador (src/systems/atlas.js) lo saca del trozo de la hoja que toca.
// Lo lanza vite.config.js al construir y al arrancar el servidor (y si no ha cambiado nada, no rehace nada).
// Fuera: las fotos reales (solo pueden estar en public/assets/fotos/), las escenas (ya se bajan al salir) y _preview_*.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PNG } from 'pngjs';
import sharp from 'sharp';

const MAX = 512; // lo más grande que entra en una hoja
const LADO = 2048; // lado de cada hoja
const SEP = 1; // un píxel transparente entre trozos

import { GRUPOS, grupoDe, MAP_IMAGES } from '../src/systems/atlasGrupos.js';

const fuera = (rel) => /^(fotos|escenas|audio)\//.test(rel) || /(^|\/)_preview/.test(rel);

function pngs(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) pngs(p, base, out);
    else if (e.name.endsWith('.png')) out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

// estanterías: de más alto a más bajo, llenando filas de izquierda a derecha
function empaqueta(items) {
  const hojas = [];
  let h = null;
  const nueva = () => { h = { items: [], x: 0, y: 0, fila: 0, alto: 0 }; hojas.push(h); };
  nueva();
  for (const it of [...items].sort((a, b) => b.h - a.h || b.w - a.w || (a.rel < b.rel ? -1 : 1))) {
    if (h.x + it.w > LADO) { h.y += h.fila + SEP; h.x = 0; h.fila = 0; }
    if (h.y + it.h > LADO) nueva();
    it.x = h.x; it.y = h.y;
    h.items.push(it);
    h.x += it.w + SEP; h.fila = Math.max(h.fila, it.h); h.alto = Math.max(h.alto, h.y + it.h);
  }
  return hojas;
}

export async function generarAtlas(raiz = process.cwd(), { log = console.log } = {}) {
  const src = path.join(raiz, 'public/assets');
  const out = path.join(raiz, 'public/atlas');
  const todos = pngs(src).filter((r) => !fuera(r));
  // huella de la entrada (nombre, tamaño y fecha): si no ha cambiado, se reutiliza lo que hay
  const huella = crypto.createHash('sha1');
  for (const r of todos) { const s = fs.statSync(path.join(src, r)); huella.update(`${r}:${s.size}:${s.mtimeMs}\n`); }
  huella.update(`v4:${MAX}:${LADO}:${grupoDe.toString()}:${MAP_IMAGES}`);
  const h = huella.digest('hex').slice(0, 12);
  const fman = path.join(out, 'atlas.json');
  if (fs.existsSync(fman)) {
    try {
      const m = JSON.parse(fs.readFileSync(fman, 'utf8'));
      if (m.entrada === h && m.hojas.every((x) => fs.existsSync(path.join(out, x.f)))) return m;
    } catch { /* se rehace */ }
  }
  const t0 = Date.now();
  const porGrupo = {};
  for (const rel of todos) {
    const buf = fs.readFileSync(path.join(src, rel));
    if (buf.readUInt32BE(16) > MAX || buf.readUInt32BE(20) > MAX) continue; // grandes: siguen sueltos
    let img;
    try { img = PNG.sync.read(buf); } catch { continue; } // si pngjs no lo entiende, sigue suelto
    (porGrupo[grupoDe(rel)] ||= []).push({ rel, w: img.width, h: img.height, img });
  }
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const man = { entrada: h, hojas: [], trozos: {} };
  for (const g of GRUPOS) {
    const hojas = empaqueta(porGrupo[g] || []);
    for (const [i, hj] of hojas.entries()) {
      if (!hj.items.length) continue;
      const ancho = Math.max(...hj.items.map((it) => it.x + it.w));
      const png = new PNG({ width: ancho, height: hj.alto });
      png.data.fill(0);
      for (const it of hj.items) PNG.bitblt(it.img, png, 0, 0, it.w, it.h, it.x, it.y);
      // sharp comprime mucho mejor que pngjs (sin pérdida: color verdadero, sin paleta)
      const bytes = await sharp(png.data, { raw: { width: png.width, height: png.height, channels: 4 } }).png({ compressionLevel: 9, palette: false }).toBuffer();
      const f = `${g}_${i}.${crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 10)}.png`;
      fs.writeFileSync(path.join(out, f), bytes);
      const n = man.hojas.push({ f, g, b: bytes.length }) - 1;
      for (const it of hj.items) man.trozos[it.rel] = [n, it.x, it.y, it.w, it.h];
    }
  }
  fs.writeFileSync(fman, JSON.stringify(man));
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  log(`atlas: ${Object.keys(man.trozos).length} PNG en ${man.hojas.length} hojas (${man.hojas.map((x) => `${x.g} ${kb(x.b)}`).join(', ')}) en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return man;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) await generarAtlas();
