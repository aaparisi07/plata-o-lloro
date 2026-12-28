import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { generarAtlas } from './scripts/atlas.mjs';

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

// Atlas de texturas (scripts/atlas.mjs, docs/aventura-carga.md): se generan en public/atlas/ al arrancar o construir
// (si no ha cambiado nada, no se rehacen) y 'virtual:atlas' da qué trozo de qué hoja es cada PNG. Al construir,
// además, el service worker de la app (scripts/sw.js) con la lista de todo lo que sale del build.
function atlas() {
  const VID = 'virtual:atlas';
  let man = null, salida = null;
  return {
    name: 'atlas',
    configResolved(c) { if (c.command === 'build') salida = path.resolve(c.root, c.build.outDir); },
    async buildStart() { man = await generarAtlas(process.cwd()); },
    resolveId(id) { return id === VID ? `\0${VID}` : null; },
    load(id) {
      if (id !== `\0${VID}`) return null;
      return `export default ${JSON.stringify({ hojas: man.hojas, trozos: man.trozos })};`;
    },
    // al acabar el build (ya con public/ copiado): el service worker con la lista de todo (scripts/haz_sw.mjs)
    async closeBundle() {
      if (!salida) return;
      const { hazSW } = await import('./scripts/haz_sw.mjs');
      const r = hazSW(salida);
      console.log(`sw.js: versión ${r.version}, ${r.ficheros} ficheros, ${(r.bytes / 1e6).toFixed(1)} MB`);
    },
  };
}

// En GitHub Pages el juego vive en https://<usuario>.github.io/plata-o-lloro/ y esta rama (modo-historia)
// en /plata-o-lloro/historia/ (docs/historia.md, punto 0). El workflow lo pasa con POL_BASE.
export default defineConfig({
  base: process.env.POL_BASE || '/plata-o-lloro/historia/',
  plugins: [fotos(), personajes(), atlas()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
