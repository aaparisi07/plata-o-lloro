import { defineConfig } from 'vite';

// En GitHub Pages el juego vive en https://<usuario>.github.io/plata-o-lloro/
export default defineConfig({
  base: '/plata-o-lloro/',
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
