// Parte C.4: los 4 mapas con piezas nuevas (Ciudad de las Artes, Ruta Victòria, plaza de la Catedral y el
// Ayuntamiento, huerto de palmeras). En el móvil: cargan sin errores, ningún NPC/entrenador/objeto del suelo cae en
// una casilla sólida, y desde la entrada se llega andando (BFS sobre la colisión real) a cada NPC, puerta y cartel.
const { partida, DIR } = require('./lib.cjs');
const MAPAS = [['ciudad_artes', 12, 2, 'down'], ['ruta_victoria', 9, 1, 'down'], ['plaza_catedral', 11, 20, 'up'], ['palmeral', 2, 7, 'right']];
(async () => {
  const T = await partida({ flags: { inicial: true, fredyEligio: 'anguileta', bitxodex: true, tupper: true, campeon: true, javiMicalet: true, repelente: 99999 },
    medallas: ['careta', 'coixi', 'a', 'b', 'c', 'd', 'e', 'f'], gimnasio: 9 }, 50);
  let ok = true;
  for (const [m, x, y, d] of MAPAS) {
    await T.ir(m, x, y, d); await T.p.waitForTimeout(900);
    const r = await T.ev(([x0, y0]) => {
      const w = window.__game.scene.getScene('AvWorld'), M = w.def;
      const key = (x, y) => x + ',' + y, vistos = new Set([key(x0, y0)]), q = [[x0, y0]];
      const libre = (x, y) => !w.solidAt(x, y);
      while (q.length) { const [x, y] = q.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy;
          if (vistos.has(key(nx, ny)) || !libre(nx, ny)) continue; vistos.add(key(nx, ny)); q.push([nx, ny]); } }
      const llega = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => vistos.has(key(x + dx, y + dy)));
      const mal = [];
      for (const n of [...(M.npcs || []), ...(M.entrenadores || [])]) if (!llega(n.x, n.y)) mal.push('no se llega a ' + (n.id));
      for (const s of M.suelo || []) if (!llega(s.x, s.y)) mal.push('no se llega al objeto ' + s.id);
      for (const p of M.puertas || []) if (!llega(p.x, p.y)) mal.push('puerta ' + p.a + ' ' + p.x + ',' + p.y);
      for (const c of M.carteles || []) if (!llega(c.x, c.y)) mal.push('cartel ' + c.texto);
      return { casillas: vistos.size, mal };
    }, [x, y]);
    console.log(m, JSON.stringify(r));
    if (r.mal.length) ok = false;
    await T.p.screenshot({ path: DIR + 'mapa_' + m + '.png' });
  }
  console.log('ERRS', JSON.stringify(T.errs)); console.log(ok && !T.errs.length ? 'MAPAS OK' : 'MAPAS FALLA'); process.exit(0);
})();
