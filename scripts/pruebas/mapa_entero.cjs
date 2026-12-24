// Mapa entero en un PNG (para revisar señales, salidas y puertas): mueve la cámara a trozos y une las capturas
// del renderizador. Uso: node scripts/pruebas/mapa_entero.cjs paterna,ruta4 [carpeta]  (con el preview en marcha)
const { partida, DIR } = require('./lib.cjs');
const { PNG } = require('pngjs');
const fs = require('fs');
const mapas = (process.argv[2] || 'paterna').split(',');
const out = process.argv[3] || DIR;
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega'], flags: { inicial: true, fredyEligio: 'anguileta', fredy1: true, bitxodex: true, tupper: true, fredy3: true, visto_burjassot: true, felixDespierto: true, repelente: 99999 }, opciones: { sinFlecha: true } }, 20);
  for (const m of mapas) {
    const ini = await T.ev((m) => { const d = window.__AV.mapas.mapas[m]; const p = (d.puertas || [])[0] || { x: 2, y: 2 }; return [p.ax ?? 2, p.ay ?? 2]; }, m);
    await T.ir(m, 2, 2, 'down'); await T.p.waitForTimeout(700);
    const b64 = await T.ev(() => new Promise((res) => {
      const g = window.__game, w = g.scene.getScene('AvWorld'), cam = w.cameras.main, MW = w.M.W * 16, MH = w.M.H * 16;
      w.player?.setAlpha(0);
      // fuera el HUD (lo que va fijo a la cámara): nombre del sitio, botones...
      w.children.list.forEach((o) => { if (o.scrollFactorX === 0) o.setVisible(false); });
      g.scene.getScenes(true).forEach((s) => { if (s !== w) s.sys.setVisible(false); });
      g.scale.resize(MW, MH); cam.stopFollow(); cam.removeBounds(); cam.setSize(MW, MH); cam.setZoom(1); cam.setScroll(0, 0);
      w.time.delayedCall(250, () => { cam.setScroll(0, 0); w.time.delayedCall(100, () => g.renderer.snapshotArea(0, 0, MW, MH, (im) => {
        const c = document.createElement('canvas'); c.width = MW; c.height = MH; c.getContext('2d').drawImage(im, 0, 0); res(c.toDataURL().split(',')[1]);
      })); });
    }));
    const img = PNG.sync.read(Buffer.from(b64, 'base64')); const MW = img.width, MH = img.height;
    fs.writeFileSync(`${out}/entero_${m}.png`, PNG.sync.write(img));
    console.log('mapa', m, MW, MH, '→', `${out}/entero_${m}.png`);
  }
  await T.b.close();
})();
