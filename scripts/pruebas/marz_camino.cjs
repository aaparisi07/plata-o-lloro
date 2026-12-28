// QA final de Muse, bloque 1.2: en el gimnasio de Marz, con los 3 entrenadores ganados, se llega a Marz desde la entrada
// con pulsaciones discretas (una flecha cada vez, como jugó Muse). Los vencidos (Pep también) se van arriba, junto a la
// pared y fuera de todo camino; las sombras de Marz no salen en el camino; hay borde claro en las paredes y alfombra
// encendida hasta Marz; las frases de Marz caben en la pantalla. node scripts/pruebas/marz_camino.cjs
const { partida, DIR } = require('./lib.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
const TECLA = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
(async () => {
  const T = await partida({ medallas: [], mapa: 'gimnasio', x: 5, y: 25, dir: 'up', vencidos: ['iaia', 'faller', 'fallera', 'ninot_sin_cabeza'], gimnasio: 0, flags: { inicial: true, fredy1: true, bitxodex: true, gimnasioVisto: true, repelente: 99999 } }, 14);
  await T.p.waitForTimeout(800);
  const info = await T.ev(() => {
    const w = window.__game.scene.getScene('AvWorld');
    // camino más corto de la entrada a la casilla de delante de Marz, con lo que el juego tiene por sólido
    const ini = [5, 25], fin = [w.marz.x, w.marz.y + 1];
    const prev = new Map([[ini.join(), null]]), q = [ini];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === fin[0] && y === fin[1]) break;
      for (const [dx, dy, d] of [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']]) {
        const k = `${x + dx},${y + dy}`;
        if (!prev.has(k) && !w.solidAt(x + dx, y + dy)) { prev.set(k, [`${x},${y}`, d]); q.push([x + dx, y + dy]); }
      }
    }
    const pasos = []; let k = fin.join();
    if (!prev.has(k)) return { pasos: null };
    while (prev.get(k)) { const [a, d] = prev.get(k); pasos.unshift({ d, c: k }); k = a; }
    const tiles = new Set([ini.join(), ...pasos.map((p) => p.c)]);
    const vencidos = w.actors.filter((a) => a.kind === 'trainer').map((a) => ({ id: a.id, x: a.x, y: a.y, enCamino: tiles.has(`${a.x},${a.y}`), arriba: a.y <= 3 }));
    const sombras = (w.def.marzSombras || []).flat().filter(([x, y]) => tiles.has(`${x},${y}`));
    return { pasos, vencidos, sombras, bordes: !!w.def.bordesPared, alfombra: !!w.alfombraLuz, n: w.marzTramo(), marzOn: w.marzOn };
  });
  ok('hay camino de la entrada a Marz', !!info.pasos, JSON.stringify(info));
  ok('Marz se ve (3 entrenadores ganados)', info.n === 3 && info.marzOn, JSON.stringify(info));
  ok('ningún vencido en el camino; todos arriba junto a la pared', info.vencidos.length === 3 && info.vencidos.every((v) => !v.enCamino && v.arriba), JSON.stringify(info.vencidos));
  ok('ninguna sombra de Marz sale en el camino', info.sombras.length === 0, JSON.stringify(info.sombras));
  ok('paredes con borde y alfombra hasta Marz', info.bordes && info.alfombra);
  ok('la alfombra se ve encendida', await T.ev(() => window.__game.scene.getScene('AvWorld').alfombraLuz.visible));
  // a pulsaciones discretas: una flecha (50 ms) y soltar, 300 ms entre una y otra
  let atasco = 0;
  for (const p of info.pasos) {
    const [x, y] = p.c.split(',').map(Number);
    let llegado = false;
    for (let i = 0; i < 3 && !llegado; i++) {
      await T.k(TECLA[p.d], 1, 300);
      const e = await T.ev(() => ({ x: window.__av.x, y: window.__av.y }));
      llegado = e.x === x && e.y === y;
      if (!llegado) atasco++;
    }
    if (!llegado) break;
  }
  const e = await T.ev(() => ({ x: window.__av.x, y: window.__av.y }));
  ok(`llega a la casilla de delante de Marz con ${info.pasos.length} pulsaciones`, e.x === 6 && e.y === 2 && atasco === 0, JSON.stringify([e, atasco]));
  await T.p.screenshot({ path: DIR + 'marz_alfombra.png' });
  await T.k('ArrowUp', 1, 300); await T.k('Enter', 1, 600);
  let habla = false;
  for (let i = 0; i < 20 && !habla; i++) { habla = /Dialog|AvBattle/.test(await T.scenes()); if (!habla) await T.p.waitForTimeout(200); }
  ok('hablarle a Marz empieza su combate', habla, await T.scenes());
  // las frases de Marz caben en la pantalla aunque la sombra salga en un borde y la cámara se mueva
  const cabe = await T.ev(() => {
    const w = window.__game.scene.getScene('AvWorld'), t = w.marzText;
    const r = [];
    for (const f of window.__UAV.gimnasio.marzFrases) {
      t.setText(f); t.setPosition(Math.max(t.width / 2 + 4, Math.min(320 - t.width / 2 - 4, 316)), 60);
      const b = t.getBounds(); r.push(b.left >= 0 && b.right <= 320);
    }
    return r.every(Boolean);
  });
  ok('las frases de Marz caben en la pantalla', cabe);
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  console.log(fallos.length ? `MARZ CAMINO: ${fallos.length} FALLOS` : 'MARZ CAMINO OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
