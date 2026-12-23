// Bug 6: en el gimnasio de Félix, con todo hecho (Cremaet dado y los dos estudiantes ganados), se llega andando a Félix.
// BFS sobre la colisión real del juego (solidAt), desde la entrada hasta la casilla de delante de Félix.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ flags: { inicial: true, fredyEligio: 'anguileta', fredy1: true, bitxodex: true, tupper: true, cremaetFelix: true, felixDespierto: true, repelente: 99999 },
    vencidos: ['iaia', 'marz', 'dormido_gym', 'pijama_gym'], medallas: ['careta'], gimnasio: 1 }, 20);
  await T.ir('gimnasio_felix', 7, 21, 'up'); await T.p.waitForTimeout(600);
  const r = await T.ev(() => {
    const w = window.__game.scene.getScene('AvWorld');
    const felix = w.actors.find((a) => a.def?.id === 'felixLider');
    const meta = [felix.x, felix.y + 1];
    const key = (x, y) => x + ',' + y, vistos = new Set([key(7, 21)]), q = [[7, 21]];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === meta[0] && y === meta[1]) return { ok: true, meta, n: vistos.size };
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (vistos.has(key(nx, ny)) || w.solidAt(nx, ny)) continue;
        vistos.add(key(nx, ny)); q.push([nx, ny]);
      }
    }
    return { ok: false, meta, n: vistos.size, alcanzadas: [...vistos] };
  });
  console.log(JSON.stringify(r).slice(0, 600));
  // y lo anda de verdad hasta Félix
  await T.p.screenshot({ path: DIR + 'felix_gym.png' });
  console.log('ERRS', JSON.stringify(T.errs)); console.log(r.ok && !T.errs.length ? 'BUG6 OK' : 'BUG6 FALLA'); process.exit(0);
})();
