// Fase 11: el viaje a Breslavia entero en el iPhone 13. Mostrador de Manises → escena → el Rynek nevando → hablar con
// todo el mundo → 12 enanitos (Nanet a los 6) → la guía (combate) → el Nan de Bronze → la mochila del avión → Manises.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet'], mapa: 'aeropuerto', x: 7, y: 5, dir: 'up' }, 40);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const W = () => T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return { mapa: window.__av.mapa, x: window.__av.x, y: window.__av.y, busy: w.busy, esc: window.__game.scene.getScenes(true).map((s) => s.scene.key).join(',') }; });
  const negro = async () => T.ev(() => new Promise((r) => window.__game.renderer.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 400) if (d[i] + d[i + 1] + d[i + 2] > 40) n++; r(n < 20); })));
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).slice(0, 60) : ''; });
  const hasta = async (fn, max = 40, wait = 300) => { for (let i = 0; i < max; i++) { if (await fn()) return true; await p.waitForTimeout(wait); } return false; };
  // 1. el mostrador: Breslavia es el segundo destino
  await T.k('Enter'); await p.waitForTimeout(900);
  for (let i = 0; i < 6 && !(await T.ev(() => window.__game.scene.getScene('Dialog')?.choices?.length)); i++) await T.k('Enter', 1, 400);
  await T.k('ArrowDown'); await T.k('Enter', 1, 600);
  for (let i = 0; i < 6 && !(await T.ev(() => window.__game.scene.getScene('Dialog')?.choices?.length)); i++) await T.k('Enter', 1, 400);
  for (let i = 0; i < 20 && !/Bienvenidos a Breslavia/.test(await linea()); i++) { if (await T.ev(() => window.__game.scene.getScene('Dialog')?.choices?.length)) await T.k('Enter', 1, 300); await p.waitForTimeout(400); }
  await p.waitForTimeout(800);
  await p.screenshot({ path: DIR + 'f11_llegada_breslavia.png' });
  ok('escena de llegada', /AZAFATA: Bienvenidos a Breslavia/.test(await linea()), await linea());
  await T.skipDialog(); await hasta(async () => (await W()).mapa === 'breslavia'); await p.waitForTimeout(1200); await T.skipDialog();
  let w = await W();
  ok('llega a Breslavia', w.mapa === 'breslavia' && w.x === 19 && w.y === 29, JSON.stringify(w));
  ok('el centro de los viajes es el de Breslavia', await T.ev(() => window.__av.centro.mapa === 'centro_breslavia'));
  ok('nieva', await T.ev(() => (window.__game.scene.getScene('AvWorld').copos || []).length > 20));
  // 2. el Rynek con el grupo
  await T.ir('breslavia', 14, 18, 'up'); await p.waitForTimeout(600);
  ok('no está en negro', !(await negro()));
  await p.screenshot({ path: DIR + 'f11_rynek.png' });
  // hablar con todos: al lado (en la casilla libre) mirando hacia el NPC
  const npcs = await T.ev(() => window.__AV.mapas.mapas.breslavia.npcs.filter((n) => !n.bicho && n.accion !== 'tienda').map((n) => [n.id, n.x, n.y]));
  const hablar = async (x, y) => T.ev(([x, y]) => {
    const w = window.__game.scene.getScene('AvWorld');
    for (const [dx, dy, d] of [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']]) {
      if (!w.solidAt(x + dx, y + dy)) { Object.assign(window.__av, { x: x + dx, y: y + dy, dir: d }); w.player.setPosition((x + dx) * 16 + 8, (y + dy + 1) * 16); return d; }
    }
    return null;
  }, [x, y]);
  const textos = [];
  for (const [id, x, y] of npcs) {
    if (id.startsWith('enano_') || id === 'guiaBres') continue;
    const d = await hablar(x, y);
    if (!d) { ok('se puede hablar con ' + id, false); continue; }
    await T.k('Enter', 1, 600); textos.push(id + ' → ' + await linea());
    if (id === 'alexBres') await p.screenshot({ path: DIR + 'f11_alex.png' });
    await T.skipDialog(); await p.waitForTimeout(200);
  }
  console.log(textos.join('\n'));
  ok('Alvarito da las bolsas de vacío', await T.ev(() => !!window.__av.flags.bolsasVacio));
  ok('el abuelo da los guantes', await T.ev(() => !!window.__av.flags.guantes));
  // la segunda vez, Alex cambia de frase
  { const [, x, y] = npcs.find((n) => n[0] === 'alexBres'); await hablar(x, y); await T.k('Enter', 1, 600); ok('Alex, segunda frase', /Bizum/.test(await linea()), await linea()); await T.skipDialog(); }
  // la tienda del mercadillo
  { const v = await T.ev(() => window.__AV.mapas.mapas.breslavia.npcs.find((n) => n.id === 'vendedoraBres')); await hablar(v.x, v.y); await T.k('Enter', 1, 500); await T.skipDialog(); await hasta(async () => (await T.scenes()).includes('AvShop'), 10);
    const lista = await T.ev(() => window.__game.scene.getScene('AvShop').list);
    ok('el mercadillo vende chocolate, pierogi y pączki', ['chocolate_caliente', 'pierogi_plato', 'paczki'].every((k) => lista.includes(k)), lista.join(','));
    await p.screenshot({ path: DIR + 'f11_mercadillo.png' });
    await T.k('Escape', 1, 400); await T.skipDialog(); }
  // 3. los enanitos, uno a uno; a los 6, la guía regala un Nanet
  const enanos = npcs.filter((n) => n[0].startsWith('enano_'));
  ok('hay 12 enanitos', enanos.length === 12);
  const guia = npcs.find((n) => n[0] === 'guiaBres');
  for (let i = 0; i < enanos.length; i++) {
    const [, x, y] = enanos[i];
    await hablar(x, y); await T.k('Enter', 1, 600);
    const l = await linea();
    if (i === 0) await p.screenshot({ path: DIR + 'f11_enanito.png' });
    ok(`enanito ${i + 1}`, l.includes(`(${i + 1}/12)`), l);
    await T.skipDialog();
    if (i === 5) {
      await hablar(guia[1], guia[2]); await T.k('Enter', 1, 600); await T.skipDialog(); await p.waitForTimeout(400); await T.skipDialog();
      ok('a los 6, Nanet de regalo', await T.ev(() => [...window.__av.equipo, ...window.__av.trastero].some((m) => m.id === 'nanet')));
    }
  }
  // el contador en el móvil
  await T.k('Escape', 1, 700); await p.screenshot({ path: DIR + 'f11_movil_enanitos.png' }); await T.k('Escape', 1, 500);
  // 4. la guía: combate (se le gana a la fuerza para seguir) y el secreto
  await hablar(guia[1], guia[2]); await T.k('Enter', 1, 600);
  await hasta(async () => (await T.scenes()).includes('AvBattle') || !(await T.scenes()).includes('Dialog'), 30, 300);
  for (let i = 0; i < 20 && !(await T.scenes()).includes('AvBattle'); i++) await T.k('Enter', 1, 350);
  ok('la guía reta', (await T.scenes()).includes('AvBattle'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: DIR + 'f11_guia_combate.png' });
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); window.__av.vencidos.push('guia_breslavia'); b.scene.start('AvWorld', { tras: { resultado: 'victoria', tipo: 'entrenador', id: 'guia_breslavia' }, sinBanner: true }); });
  await p.waitForTimeout(1200); await T.skipDialog(); await p.waitForTimeout(1200); await T.skipDialog();
  ok('dos Paellas y el secreto', await T.ev(() => window.__av.bolsa.paella >= 2 && !!window.__av.flags.guiaSecreto));
  ok('el Nan de Bronze sale en el parque', await T.ev(() => window.__game.scene.getScene('AvWorld').actors.some((a) => a.def?.id === 'nanBronze')));
  // 5. el parque: un combate salvaje en la hierba nevada
  await T.ev(() => { window.__av.flags.repelente = 0; });
  await T.ir('breslavia', 31, 4, 'down');
  let salvaje = false;
  for (let i = 0; i < 40 && !salvaje; i++) { await T.k(i % 2 ? 'ArrowUp' : 'ArrowDown', 1, 330); salvaje = (await T.scenes()).includes('AvBattle'); }
  ok('hierba del parque: salen bichos', salvaje);
  if (salvaje) { await p.waitForTimeout(2200); const r = await T.ev(() => window.__game.scene.getScene('AvBattle').b?.f?.el?.m); ok('bicho de Breslavia 32-38', r && r.nivel >= 32 && r.nivel <= 38, r && r.id + ' ' + r.nivel); await p.screenshot({ path: DIR + 'f11_parque_combate.png' });
    await T.ev(() => window.__game.scene.getScene('AvBattle').scene.start('AvWorld', { tras: { resultado: 'huida', tipo: 'salvaje' }, sinBanner: true })); await p.waitForTimeout(1200); await T.skipDialog(); }
  await T.ev(() => { window.__av.flags.repelente = 99999; });
  // 6. el centro de Breslavia: la enfermera
  await T.ir('breslavia', 6, 30, 'up'); await T.k('ArrowUp', 1, 500); await T.k('ArrowUp', 1, 1500);
  w = await W(); ok('entra en el centro', w.mapa === 'centro_breslavia', JSON.stringify(w));
  await T.ir('centro_breslavia', 5, 4, 'up'); await T.k('Enter', 1, 600); ok('la enfermera', /ENFERMERA/.test(await linea()), await linea());
  await p.screenshot({ path: DIR + 'f11_centro_breslavia.png' }); await T.skipDialog(); await p.waitForTimeout(2500); await T.skipDialog();
  // 7. la vuelta: la mochila
  await T.ir('breslavia', 19, 30, 'down'); await T.k('ArrowDown', 1, 500); await T.k('ArrowDown', 1, 900);
  ok('pregunta si vuelves', /Vuelves a Valencia/.test(await linea()), await linea());
  await T.k('Enter', 1, 600); // sí
  for (let i = 0; i < 10 && !(await T.scenes()).includes('AvMochila'); i++) await T.k('Enter', 1, 400);
  ok('sale la mochila', (await T.scenes()).includes('AvMochila'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: DIR + 'f11_mochila.png' });
  // se resuelve con la cruceta: abrigo (0,0), botas (2,0), bufanda girada en (4,0), cargador (2,2), pierogi (0,3), enanito (2,3)
  // girar: abajo hasta el botón GIRAR, A, y arriba otra vez a la mochila
  const pon = async (x, y, giros = 0) => {
    if (giros) { await T.k('ArrowDown', 6, 80); await T.k('Enter', giros, 150); await T.k('ArrowUp', 1, 80); }
    await T.k('ArrowUp', 6, 60); await T.k('ArrowLeft', 6, 60);
    await T.k('ArrowRight', x, 90); await T.k('ArrowDown', y, 90); await T.k('Enter', 1, 200);
  };
  await pon(0, 0); await pon(2, 0); await pon(4, 0, 1); await pon(2, 2); await p.screenshot({ path: DIR + 'f11_mochila_medio.png' }); await pon(0, 3); await pon(2, 3);
  await p.waitForTimeout(400);
  await p.screenshot({ path: DIR + 'f11_mochila_llena.png' });
  ok('pantalla del final de la mochila', await T.ev(() => window.__game.scene.getScene('AvMochila').fin));
  await p.waitForTimeout(1100); await T.k('Enter', 1, 400);
  await hasta(async () => !(await T.scenes()).includes('AvMochila'), 20);
  ok('medidas reglamentarias', /Medidas reglamentarias/.test(await linea()), await linea());
  await T.skipDialog(); await hasta(async () => (await W()).mapa === 'aeropuerto', 20); await p.waitForTimeout(1200);
  ok('la azafata al volver', /disfrutado/.test(await linea()), await linea());
  await p.screenshot({ path: DIR + 'f11_vuelta_manises.png' });
  await T.skipDialog();
  ok('vuelve a Manises con el centro de Valencia', await T.ev(() => window.__av.mapa === 'aeropuerto' && window.__av.centro.mapa !== 'centro_breslavia'));
  ok('no está en negro al volver', !(await negro()));
  T.errs = T.errs.filter((e) => !/decode audio/.test(e)); // el Chromium de las pruebas no decodifica el audio
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BRESLAVIA FALLA' : 'BRESLAVIA OK'); process.exit(0);
})();
