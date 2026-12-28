// /historia/?tramo=N (las partidas preparadas para probar la Aventura por tramos; scripts/tramos_aventura.mjs):
// en el iPhone 13, cada tramo se carga desde la dirección (con una partida ya guardada, pide confirmación) y se
// juega un rato como un jugador: andar, un combate en la hierba, abrir el menú, guardar y recargar.
// Uso (con el preview en marcha): node scripts/pruebas/tramos.cjs [tramos, p. ej. 2,3]   MIN=5 (minutos por tramo)
const { open } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const URL0 = process.env.URL || 'http://localhost:5181/plata-o-lloro/historia/';
const MIN = Number(process.env.MIN || 5);
const TRAMOS = (process.argv[2] || '1,2,3,4,5').split(',').map(Number);
// a dónde ir a buscar hierba desde cada partida (una ruta al lado)
const HIERBA = { 1: null, 2: 'ruta4', 3: 'ruta6', 4: 'ruta7', 5: 'ruta1' };
const ESPERA = {
  2: { medallas: 2, inicial: 'brasilla', mapa: 'paterna' },
  3: { medallas: 4, inicial: 'anguileta', mapa: 'mislata' },
  4: { medallas: 6, inicial: 'brasilla', mapa: 'puerto' },
  5: { medallas: 8, inicial: 'xufeta', mapa: 'casa' },
};
let fallos = 0;
const ok = (t, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + t, x); if (!c) fallos++; };

(async () => {
  for (const t of TRAMOS) {
    console.log(`\n== TRAMO ${t}`);
    const T = await open();
    const p = T.p, J = jugador(T);
    const t0 = Date.now();
    // una partida cualquiera ya guardada (la del tramo 2 en el 3, 4 y 5): tiene que preguntar antes de cambiarla
    const otra = t >= 3 ? await (await fetch(`${URL0}aventura/tramos/tramo2.json`)).text() : null;
    await T.ev((s) => { localStorage.setItem('pol-historia-aventura-instalar', '1'); if (s) localStorage.setItem('pol-historia-aventura', s); else localStorage.removeItem('pol-historia-aventura'); }, otra);
    await p.goto(`${URL0}?tramo=${t}`); await p.waitForTimeout(2500);
    for (let i = 0; i < 40 && !/AvTitle|AvIntro/.test(await T.scenes()); i++) await p.waitForTimeout(300);
    // (el 1 sin partida guardada empieza la intro sin preguntar)
    ok('?tramo va directo a la Aventura', /AvTitle|AvIntro/.test(await T.scenes()), await T.scenes());
    ok('la dirección pierde el ?tramo (recargar no lo vuelve a cargar)', !p.url().includes('tramo='), p.url());
    if (otra) {
      for (let i = 0; i < 20 && !(await T.scenes()).includes('Dialog'); i++) await p.waitForTimeout(250);
      const pregunta = await J.linea();
      ok('con partida guardada, pide confirmación', /^: Tramo \d de la prueba/.test(pregunta), pregunta);
      await p.screenshot({ path: `/tmp/pruebas-aventura/tramo${t}_confirmar.png` });
    }
    if (t === 1) {
      // partida nueva: la intro y el nombre, como siempre
      for (let i = 0; i < 200; i++) {
        const sc = await T.scenes();
        if (sc.startsWith('AvWorld') && !(await J.estado()).busy && !sc.includes('Dialog')) break;
        if (sc.includes('AvIntro') && !sc.includes('Dialog')) { const caja = await p.$('input'); if (caja) { await caja.press('Enter'); await p.waitForTimeout(400); continue; } }
        if (sc.includes('Dialog')) { await J.resuelve({ elige: (tx, ch) => (/fácil/i.test(tx) ? ch.length - 1 : 0) }); continue; }
        await T.k('Enter', 1, 300);
      }
      const e = await J.estado();
      ok('tramo 1: partida nueva en casa, sin medallas', e.mapa === 'casa' && (await T.ev(() => window.__av.medallas.length)) === 0, JSON.stringify(e));
    } else {
      // "Sí, cambiar" (o, sin partida, directo) y el aviso de que está cargada
      for (let i = 0; i < 30 && !(await T.scenes()).startsWith('AvWorld'); i++) { await T.k('Enter', 1, 400); }
      await J.resuelve();
      const s = await T.ev(() => ({ m: window.__av.medallas.length, eq: window.__av.equipo.map((m) => [m.id, m.nivel, m.ataques.length]), mapa: window.__av.mapa, ini: window.__av.flags.miInicial, campeon: !!window.__av.flags.campeon, tramo: window.__av.tramo }));
      const E = ESPERA[t];
      ok(`cargada: ${E.medallas} medallas en ${E.mapa}`, s.m === E.medallas && s.mapa === E.mapa, JSON.stringify(s));
      ok(`equipo de 6 con ataques, inicial ${E.inicial}`, s.eq.length === 6 && s.eq.every((m) => m[2] > 0) && s.ini === E.inicial, JSON.stringify(s.eq));
      if (t === 5) ok('tramo 5: campeón', s.campeon);
      ok('queda guardada como una partida normal', await T.ev(() => { try { return JSON.parse(localStorage.getItem('pol-historia-aventura')).tramo; } catch { return null; } }) === t);
      console.log('      equipo:', s.eq.map((m) => `${m[0]} ${m[1]}`).join(', '));
    }
    await p.screenshot({ path: `/tmp/pruebas-aventura/tramo${t}_inicio.png` });
    // abrir el menú (B), entrar en el equipo y en la mochila, y salir
    await T.k('Escape', 1, 700);
    ok('B abre el móvil', (await T.scenes()).includes('AvPause'));
    await T.k('Enter', 1, 900); ok('el equipo se abre', (await T.scenes()).includes('AvParty')); await T.k('Escape', 1, 600);
    await T.k('ArrowRight', 2, 250); await T.k('Enter', 1, 900); ok('la mochila se abre', (await T.scenes()).includes('AvBag')); await T.k('Escape', 1, 600);
    await T.k('Escape', 1, 600);
    ok('se vuelve al mapa', (await T.scenes()) === 'AvWorld', await T.scenes());
    // un combate en la hierba de una ruta de al lado (andando hasta ella por las puertas)
    if (HIERBA[t]) {
      const llega = await J.viaja(HIERBA[t]);
      ok(`se llega andando a ${HIERBA[t]}`, llega && (await J.estado()).mapa === HIERBA[t], JSON.stringify(await J.estado()));
      const hierba = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'), M = w.M, out = []; for (let y = 2; y < M.H - 2; y++) for (let x = 2; x < M.W - 2; x++) if (M.grass[y * M.W + x]) out.push([x, y]); return out; });
      let combate = false;
      for (let i = 0; i < 6 && !combate && hierba.length; i++) {
        const [x, y] = hierba[Math.floor(hierba.length / 2 + i * 3) % hierba.length];
        if (!(await J.anda(x, y))) continue;
        for (let n = 0; n < 60 && !combate; n++) {
          await J.paso(n % 2 ? 'up' : 'down');
          if ((await T.scenes()).includes('AvBattle')) { combate = true; await J.lucha({}); await J.resuelve(); }
          else if ((await T.scenes()).includes('Dialog')) await J.resuelve();
        }
      }
      ok('un combate salvaje en la hierba, jugado hasta el final', combate && (await T.scenes()).startsWith('AvWorld'), await T.scenes());
    }
    // guardar y recargar: todo sigue igual
    const antes = await T.ev(() => JSON.stringify({ m: window.__av.mapa, x: window.__av.x, y: window.__av.y, eq: window.__av.equipo.map((m) => [m.id, m.nivel]), md: window.__av.medallas, v: window.__av.vencidos.length }));
    await J.guardaYRecarga();
    const despues = await T.ev(() => JSON.stringify({ m: window.__av.mapa, x: window.__av.x, y: window.__av.y, eq: window.__av.equipo.map((m) => [m.id, m.nivel]), md: window.__av.medallas, v: window.__av.vencidos.length }));
    ok('guardar y recargar: todo sigue igual', antes === despues, `${antes} → ${despues}`);
    // y andar el resto del rato (hasta MIN minutos), resolviendo lo que salga
    const dirs = ['up', 'right', 'down', 'left'];
    let pasos = 0;
    while (Date.now() - t0 < MIN * 60000 || pasos < 60) {
      const d = dirs[Math.floor(Math.random() * 4)];
      for (let i = 0; i < 3; i++) { await J.paso(d); pasos++; }
      const sc = await T.scenes();
      if (sc.includes('AvBattle')) { await J.lucha({}); await J.resuelve(); } else if (sc.includes('Dialog') || sc !== 'AvWorld') await J.resuelve();
    }
    const fin = await J.estado();
    ok(`${MIN} min jugando: ${pasos} pasos, sigue en el mapa`, fin.esc.startsWith('AvWorld'), JSON.stringify(fin));
    T.errs = T.errs.filter((e) => !/decode audio/.test(e));
    ok('sin errores en la consola', !T.errs.length, JSON.stringify(T.errs.slice(0, 3)));
    ok('sin problemas del jugador', !J.problemas.length, JSON.stringify(J.problemas.slice(0, 5)));
    if (J.problemas.length || J.log.length) console.log('      registro del jugador:', JSON.stringify(J.log.slice(-8)));
    await T.b.close();
  }
  console.log(fallos ? `\nTRAMOS FALLA (${fallos})` : '\nTRAMOS OK');
  process.exit(fallos ? 1 : 0);
})();
