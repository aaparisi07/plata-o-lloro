// QA final de Muse, bloque 1.7: la mascletà de Alvarito cruzada con pulsaciones discretas (una flecha cada 200 ms).
// Cada franja está en rojo 1,5 s o más antes de explotar, en una franja en rojo no se entra, el ¡PUM! no es un
// diálogo (no se come pulsaciones) y la cámara apenas tiembla. node scripts/pruebas/mascleta_discreta.cjs
const { partida, DIR } = require('./lib.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
const TECLA = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
(async () => {
  const meds = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro'];
  const T = await partida({ medallas: meds, mapa: 'gimnasio_alvarito', x: 8, y: 30, dir: 'up', gimnasio: 7 }, 42);
  // el paso que daría un jugador mirando la pantalla: hacia la meta por donde se pueda; si está en rojo, fuera de ahí
  const decide = () => T.ev(() => {
    const w = window.__game.scene.getScene('AvWorld'), A = w.def.alvarito, av = window.__av;
    if (w.busy || w.walk) return { espera: true };
    const m = w.masc;
    const rojo = (x, y) => !!m && m.estados.some((e, i) => e.aviso >= 0 && w.enFranja(i, x, y));
    const D = [['up', 0, -1], ['left', -1, 0], ['right', 1, 0], ['down', 0, 1]];
    const meta = rojo(av.x, av.y) ? (x, y) => !rojo(x, y) : (x, y) => y <= A.meta;
    // hacia la meta, el camino por el mapa (sin contar petardos lejanos); para salir de lo rojo, lo de ahora mismo
    const huye = rojo(av.x, av.y);
    const libre = (x, y) => { if (huye) return !w.solidAt(x, y); const mm = w.masc; w.masc = null; const r = !w.solidAt(x, y); w.masc = mm; return r; };
    const prev = new Map([[`${av.x},${av.y}`, null]]), q = [[av.x, av.y]];
    let fin = null;
    while (q.length) {
      const [x, y] = q.shift();
      if (meta(x, y) && !(x === av.x && y === av.y)) { fin = `${x},${y}`; break; }
      for (const [d, dx, dy] of D) { const k = `${x + dx},${y + dy}`; if (!prev.has(k) && libre(x + dx, y + dy)) { prev.set(k, [`${x},${y}`, d]); q.push([x + dx, y + dy]); } }
    }
    if (!fin) return { quieto: true, y: av.y, masc: !!m };
    let k = fin, d = null;
    let paso = null;
    while (prev.get(k)) { paso = k; [k, d] = [prev.get(k)[0], prev.get(k)[1]]; }
    const [nx, ny] = paso.split(',').map(Number);
    if (w.solidAt(nx, ny)) return { espera: true, y: av.y }; // humo o rojo delante: esperar
    return { d, y: av.y, masc: !!m, enRojo: rojo(av.x, av.y) };
  });
  // vigía: cuánto está cada franja en rojo antes de explotar, si se entra en una roja y si sale un diálogo
  await T.ev(() => {
    window.__masc = { rojoMs: [], entraRojo: 0, dialogo: 0, pums: 0, shakeMax: 0 };
    const w = window.__game.scene.getScene('AvWorld');
    const sh = w.cameras.main.shake.bind(w.cameras.main);
    w.cameras.main.shake = (d, i, ...r) => { if (w.masc) window.__masc.shakeMax = Math.max(window.__masc.shakeMax, i || 0); return sh(d, i, ...r); };
    let prevY = window.__av.y, prevX = window.__av.x;
    const avisos = new Map();
    setInterval(() => {
      const m = w.masc, av = window.__av;
      if (window.__game.scene.isActive('Dialog')) window.__masc.dialogo++;
      if (!m) return;
      m.estados.forEach((e, i) => { if (e.aviso >= 0 && !avisos.has(i)) avisos.set(i, performance.now()); if (e.aviso < 0 && avisos.has(i)) { window.__masc.rojoMs.push(performance.now() - avisos.get(i)); avisos.delete(i); } });
      if ((av.x !== prevX || av.y !== prevY) && m.estados.some((e, i) => e.aviso >= 0 && m.t - e.aviso > 80 && w.enFranja(i, av.x, av.y) && !w.enFranja(i, prevX, prevY))) window.__masc.entraRojo++;
      prevX = av.x; prevY = av.y;
    }, 30);
    const pm = w.pumMascleta.bind(w);
    w.pumMascleta = (t) => { window.__masc.pums++; return pm(t); };
  });
  let llega = false, pulsaciones = 0;
  const t0 = Date.now();
  for (let i = 0; i < 1200 && !llega; i++) {
    llega = await T.ev(() => !!window.__av.flags.alvaritoMascleta);
    if (llega) break;
    if (Date.now() - t0 > 150000) break;
    const s = await decide();
    if (process.env.DBG && i % 20 === 0) console.log(i, JSON.stringify(s), JSON.stringify(await T.ev(() => [window.__av.x, window.__av.y, window.__game.scene.getScene('AvWorld').busy, !!window.__game.scene.getScene('AvWorld').walk])));
    if (s.d) { await T.k(TECLA[s.d], 1, 150); pulsaciones++; } else await T.p.waitForTimeout(200);
  }
  await T.p.screenshot({ path: DIR + 'mascleta_fin.png' });
  const M = await T.ev(() => window.__masc);
  ok(`cruza la mascletà con pulsaciones sueltas cada 200 ms (${pulsaciones} pulsaciones, ${M.pums} PUM)`, llega, JSON.stringify(M));
  ok('cada franja está en rojo 1,5 s o más antes de explotar', M.rojoMs.length > 0 && Math.min(...M.rojoMs) >= 1450, JSON.stringify(M.rojoMs.map(Math.round)));
  ok('nunca se entra en una franja que ya está en rojo', M.entraRojo === 0, JSON.stringify(M));
  ok('durante la mascletà no sale ningún diálogo', M.dialogo === 0 || !M.pums, JSON.stringify(M));
  ok('la cámara apenas tiembla con las explosiones', M.shakeMax <= 0.003, JSON.stringify(M));
  // el ¡PUM! (a propósito: quedarse en una franja roja) no es un diálogo y te deja seguir enseguida
  await T.ir('gimnasio_alvarito', 8, 30, 'up');
  await T.ev(() => { window.__av.flags.alvaritoMascleta = false; });
  await T.k('ArrowUp', 1, 150); await T.k('ArrowUp', 1, 150); await T.k('ArrowUp', 1, 150);
  let pum = false;
  for (let i = 0; i < 60 && !pum; i++) { pum = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return w.busy && !w.masc; }); if (!pum) await T.p.waitForTimeout(100); }
  const dlg = await T.ev(() => window.__game.scene.isActive('Dialog'));
  await T.p.waitForTimeout(1600);
  const e = await T.ev(() => ({ x: window.__av.x, y: window.__av.y, busy: window.__game.scene.getScene('AvWorld').busy }));
  ok('¡PUM!: sin diálogo y vuelves al inicio sin pulsar nada', pum && !dlg && !e.busy && e.y === 34, JSON.stringify([pum, dlg, e]));
  await T.k('ArrowUp', 1, 300);
  ok('y la primera flecha de después ya te mueve', (await T.ev(() => window.__av.y)) === 33);
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  console.log(fallos.length ? `MASCLETÀ: ${fallos.length} FALLOS` : 'MASCLETÀ OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
