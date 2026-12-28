// QA final de Muse, bloque 1.6: las 4 puertas de ritmo de Villa con pulsaciones discretas y SIN sonido (mirando solo
// el aro que se cierra en cada golpe). El margen es el mismo en las 4 aunque suba el tempo, el portero lo explica, y
// las puertas abiertas siguen abiertas al volver (y al recargar). node scripts/pruebas/villa_ritmo.cjs
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
(async () => {
  const meds = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham'];
  const T = await partida({ medallas: meds, mapa: 'gimnasio_villa', x: 7, y: 24, dir: 'up', gimnasio: 6 }, 36);
  const J = jugador(T);
  // sin sonido: el juego no sabe la posición del tema y va con su reloj propio
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.relojSin = null; w.posTema = function () { if (this.relojSin == null) this.relojSin = performance.now(); const r = window.__rate || 1; return { ms: (performance.now() - this.relojSin) * r, rate: r, real: false }; }; });
  const l = await J.habla('porteroVilla');
  ok('el portero explica que cada puerta va más rápida', /más rápida/.test((l || []).join(' ')), JSON.stringify(l));
  const margenes = [];
  for (let i = 0; i < 4; i++) {
    const y = [21, 16, 11, 5][i];
    await J.anda(7, y + 1);
    await J.mira(7, y);
    await T.ev((i) => { window.__rate = [1, 1.06, 1.12, 1.22][i]; }, i);
    await T.k('Enter', 1, 60, false);
    const r0 = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return w.ritmo ? { m: w.ritmo.margen, aro: !!w.ritmo.aro } : null; });
    ok(`puerta ${i + 1}: empieza el ritmo con el aro a la vista`, r0 && r0.aro, JSON.stringify(r0));
    margenes.push(r0?.m);
    // 4 pulsaciones sueltas, cada una cuando el aro está a punto de cerrarse (mirando solo lo que se ve)
    for (let g = 0; g < 4; g++) {
      for (let t = 0; t < 200; t++) {
        const s = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); if (!w.ritmo) return null; const g = w.golpeAhora(), largo = 60000 / 100 / (window.__rate || 1); return { faltan: (Math.ceil(g.b) - g.b) * largo, ult: w.ritmo.ultimo, sig: Math.ceil(g.b) }; });
        if (!s) break;
        if (s.faltan < 45 && (s.ult == null || s.sig === s.ult + 1)) break;
        await T.p.waitForTimeout(8);
      }
      await T.k('Enter', 1, 60, false);
    }
    await J.resuelve();
    ok(`puerta ${i + 1} abierta`, await T.ev((k) => !!window.__av.flags[k], `villaPuerta${i + 1}`), JSON.stringify(J.lineas.slice(-2)));
  }
  ok('el margen es el mismo en las 4 puertas', margenes.every((m) => m === margenes[0] && m >= 150), JSON.stringify(margenes));
  // de vuelta abajo por las puertas abiertas, y al recargar siguen abiertas
  const baja = await J.anda(7, 23);
  ok('se vuelve a la entrada pasando por las puertas abiertas', baja === true, JSON.stringify(await J.estado()));
  await J.guardaYRecarga();
  const sol = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return [21, 16, 11, 5].map((y) => w.solidAt(7, y)); });
  ok('al recargar, las 4 puertas siguen abiertas', sol.every((s) => !s), JSON.stringify(sol));
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  console.log(fallos.length ? `VILLA RITMO: ${fallos.length} FALLOS` : 'VILLA RITMO OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
