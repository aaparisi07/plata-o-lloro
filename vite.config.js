import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { hazSW, huella, lista } from './scripts/haz_sw.mjs';

// Fotos de los combates (public/assets/fotos/<id>.png|jpg|jpeg): 'virtual:fotos' da { id: nombreDelFichero }
// con las que haya, para cargar solo esas (sin pedir ficheros que no existen).
function fotos() {
  const VID = 'virtual:fotos';
  const dir = path.resolve('public/assets/fotos');
  return {
    name: 'fotos',
    resolveId(id) { return id === VID ? `\0${VID}` : null; },
    load(id) {
      if (id !== `\0${VID}`) return null;
      if (fs.existsSync(dir)) this.addWatchFile(dir);
      const map = {};
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort() : [];
      files.forEach((f) => { map[f.replace(/\.[^.]+$/, '').toLowerCase()] = f; });
      return `export default ${JSON.stringify(map)};`;
    },
  };
}

// Hojas del mapa nuevas (public/assets/sprites/personajes/<id>.png): 'virtual:personajes' da la lista de ids
// que tienen hoja nueva, con su tamaño de fotograma. Los demás siguen con su placeholder <id>_mapa.png.
function personajes() {
  const VID = 'virtual:personajes';
  const dir = path.resolve('public/assets/sprites/personajes');
  return {
    name: 'personajes',
    resolveId(id) { return id === VID ? `\0${VID}` : null; },
    load(id) {
      if (id !== `\0${VID}`) return null;
      if (fs.existsSync(dir)) this.addWatchFile(dir);
      const map = {};
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort() : [];
      files.forEach((f) => {
        // ancho y alto del PNG (cabecera IHDR): hojas de 3 columnas x 4 filas
        const b = fs.readFileSync(path.join(dir, f));
        const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
        map[f.replace(/\.png$/, '')] = { fw: w / 3, fh: h / 4, w, h };
      });
      return `export default ${JSON.stringify(map)};`;
    },
  };
}

// Gráficos nuevos de la Aventura para la noche (public/assets/sprites/personajes32/noche.json): 'virtual:noche'
// da { id: { mapa, frente, espalda } } solo con los ficheros que existen de verdad.
function noche() {
  const VID = 'virtual:noche';
  const A = path.resolve('public/assets');
  const file = path.join(A, 'sprites/personajes32/noche.json');
  return {
    name: 'noche',
    resolveId(id) { return id === VID ? `\0${VID}` : null; },
    load(id) {
      if (id !== `\0${VID}`) return null;
      const out = {};
      if (fs.existsSync(file)) {
        this.addWatchFile(file);
        const P = JSON.parse(fs.readFileSync(file, 'utf8')).personajes || {};
        const has = (f) => fs.existsSync(path.join(A, f));
        for (const [k, v] of Object.entries(P)) {
          out[k] = {
            mapa: v.mapa && has(`sprites/personajes32/${v.mapa}.png`) ? v.mapa : null,
            frente: v.frente && has(`entrenadores/${v.frente}.png`) ? v.frente : null,
            espalda: has(`espaldas/${k}.png`) ? k : null,
          };
        }
      }
      return `export default ${JSON.stringify(out)};`;
    },
  };
}

// ---------- la app instalable (docs/app-instalable.md) ----------
// 'virtual:huellas' da { ruta: huella } de los ficheros sueltos de public/assets, para pedirlos con ?h=<huella>: así
// lo guardado no se mezcla nunca con lo de otra versión. Al acabar el build escribe dist/sw.js con todo lo que hay.
function app() {
  const VID = 'virtual:huellas';
  const pub = path.resolve('public');
  let compila = false, dist = null;
  return {
    name: 'app',
    configResolved(c) { compila = c.command === 'build'; dist = path.resolve(c.root, c.build.outDir); },
    resolveId(id) { return id === VID ? `\0${VID}` : null; },
    load(id) {
      if (id !== `\0${VID}`) return null;
      const fs_ = compila ? lista(path.join(pub, 'assets')) : [];
      return `export default ${JSON.stringify(Object.fromEntries(fs_.map((f) => [f, huella(path.join(pub, 'assets', f))])))};`;
    },
    closeBundle() {
      if (compila && fs.existsSync(path.join(dist, 'index.html'))) hazSW(dist, pub);
    },
  };
}

// En GitHub Pages el juego vive en https://<usuario>.github.io/plata-o-lloro/
export default defineConfig({
  base: '/plata-o-lloro/',
  plugins: [fotos(), personajes(), noche(), app()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
