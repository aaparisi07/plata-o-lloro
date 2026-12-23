// Bug 2 en el juego: el cartel del gimnasio de Alvarito se parte en páginas y A pasa de una a otra
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi'] }, 20);
  await T.ir('marxalenes', 15, 42, 'up'); await T.p.waitForTimeout(500);
  await T.k('ArrowUp', 1, 900);
  const pg = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? d.pages.map((p) => p[1]) : null; });
  console.log('páginas', JSON.stringify(pg));
  await T.p.waitForTimeout(1500); await T.p.screenshot({ path: DIR + 'texto_largo_1.png' });
  await T.k('Enter', 1, 400); await T.p.waitForTimeout(1500);
  const i2 = await T.ev(() => window.__game.scene.isActive('Dialog') && window.__game.scene.getScene('Dialog').i);
  await T.p.screenshot({ path: DIR + 'texto_largo_2.png' });
  await T.k('Enter', 1, 400); await T.p.waitForTimeout(300);
  const fin = await T.ev(() => window.__game.scene.isActive('Dialog'));
  const ok = pg && pg.length >= 2 && i2 === 1 && pg.join(' ').replace(/\n/g, ' ').includes('Alvarito.»');
  console.log('segunda página', i2, 'cerrado al final', !fin, 'ERRS', JSON.stringify(T.errs));
  console.log(ok && !fin ? 'BUG2 JUEGO OK' : 'BUG2 JUEGO FALLA'); process.exit(0);
})();
