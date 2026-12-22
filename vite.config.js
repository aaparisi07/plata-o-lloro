import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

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

// En GitHub Pages el juego vive en https://<usuario>.github.io/plata-o-lloro/ y esta rama (modo-historia)
// en /plata-o-lloro/historia/ (docs/historia.md, punto 0). El workflow lo pasa con POL_BASE.
export default defineConfig({
  base: process.env.POL_BASE || '/plata-o-lloro/historia/',
  plugins: [fotos(), personajes()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
