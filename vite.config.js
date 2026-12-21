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

// En GitHub Pages el juego vive en https://<usuario>.github.io/plata-o-lloro/
export default defineConfig({
  base: '/plata-o-lloro/',
  plugins: [fotos()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
