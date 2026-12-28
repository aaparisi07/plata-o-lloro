// Fase 11: la Orxata. La recepcionista de la Liga regala 2 la primera vez (y luego no), en combate no se puede usar
// y desde la mochila llena los PP de un bicho. Se vende en la tienda desde la 7ª medalla.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'traca'], mapa: 'liga_recepcion', x: 8, y: 4, dir: 'up' }, 50);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).replace(/\n/g, ' ').slice(0, 80) : ''; });
  const orx = () => T.ev(() => window.__av.bolsa.orxata || 0);
  // 1. la recepcionista
  await T.k('Enter', 1, 700);
  let vista = false;
  for (let i = 0; i < 12 && !(await T.scenes()).includes('AvShop'); i++) { if (/dos (Orxatas|Granissats)/.test(await linea())) { vista = true; await p.screenshot({ path: DIR + 'f11_orxata_regalo.png' }); } await T.k('Enter', 1, 450); }
  ok('la recepcionista regala 2 Orxatas', vista && (await orx()) === 2, `orxatas ${await orx()}`);
  ok('y se venden en su tienda', await T.ev(() => window.__game.scene.getScene('AvShop').list.includes('orxata')));
  await p.screenshot({ path: DIR + 'f11_orxata_tienda.png' });
  await T.k('x', 1, 600); await T.k('x', 1, 600); await T.skipDialog();
  await T.k('Enter', 1, 700);
  for (let i = 0; i < 12 && !(await T.scenes()).includes('AvShop'); i++) await T.k('Enter', 1, 450);
  ok('la segunda vez no regala', (await orx()) === 2, `orxatas ${await orx()}`);
  await T.k('x', 1, 600); await T.k('x', 1, 600); await T.skipDialog();
  // 2. con 6 medallas no se vende
  await T.ev(() => { window.__av.medallas = window.__av.medallas.slice(0, 6); });
  await T.ev(() => window.__game.scene.getScene('AvWorld').scene.launch('AvShop', { onClose: () => {} })); await p.waitForTimeout(600);
  ok('con 6 medallas no está a la venta', await T.ev(() => !window.__game.scene.getScene('AvShop').list.includes('orxata')));
  await T.ev(() => window.__game.scene.stop('AvShop')); await p.waitForTimeout(300);
  // 3. desde la mochila: llena los PP
  await T.ev(() => { for (const k of ['AvPause', 'AvParty', 'AvFicha', 'AvShop', 'AvBag']) window.__game.scene.stop(k); const w = window.__game.scene.getScene('AvWorld'); w.busy = false; });
  await p.waitForTimeout(400);
  await T.ev(() => { window.__av.equipo[0].ataques.forEach((a) => { a.pp = 0; }); });
  const usar = await T.ev(async () => {
    const w = window.__game.scene.getScene('AvWorld');
    return new Promise((r) => { w.scene.launch('AvBag', { onClose: r }); w.scene.bringToTop('AvBag'); setTimeout(() => r('abierta'), 900); });
  });
  ok('la mochila se abre', !!usar);
  const bag = await T.ev(() => { const b = window.__game.scene.getScene('AvBag'); return { tab: b.tab, items: b.items }; });
  // el bolsillo de las curas: buscar la Orxata y usarla en el primero
  for (let t = 0; t < 4 && !(await T.ev(() => window.__game.scene.getScene('AvBag').items?.includes('orxata'))); t++) await T.k('ArrowRight', 1, 300);
  const i = await T.ev(() => window.__game.scene.getScene('AvBag').items.indexOf('orxata'));
  await T.k('ArrowDown', i, 150); await T.k('Enter', 1, 800);
  for (let i = 0; i < 10 && !(await T.ev(() => window.__game.scene.isActive('AvParty'))); i++) await p.waitForTimeout(300);
  await p.waitForTimeout(500); await T.k('Enter', 1, 1200); // en el primero del equipo
  if (await T.ev(() => window.__game.scene.isActive('AvParty'))) { console.log('  (el Enter no llega a la lista; se elige el primero a mano)'); await T.ev(() => window.__game.scene.getScene('AvParty').close(0)); await p.waitForTimeout(900); }
  await p.waitForTimeout(600); await p.screenshot({ path: DIR + 'f11_orxata_usa.png' });
  ok('llena los PP', await T.ev(() => window.__av.equipo[0].ataques.every((a) => a.pp > 0)), await linea());
  ok('gasta una', (await orx()) === 1, `orxatas ${await orx()}`);
  await T.skipDialog(); await T.k('x', 1, 500); await T.k('x', 1, 500);
  // 4. en combate: no
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.scene.stop('AvBag'); });
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'salvaje', rival: [window.__avCrear('gatet', 10)] }); });
  for (let i = 0; i < 30 && !(await T.scenes()).includes('AvBattle'); i++) await p.waitForTimeout(300);
  await p.waitForTimeout(3000);
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); b.scene.launch('AvBag', { modo: 'combate', salvaje: true, onClose: () => {} }); b.scene.bringToTop('AvBag'); });
  await p.waitForTimeout(800);
  for (let t = 0; t < 4 && !(await T.ev(() => window.__game.scene.getScene('AvBag').items?.includes('orxata'))); t++) await T.k('ArrowRight', 1, 300);
  const j = await T.ev(() => window.__game.scene.getScene('AvBag').items.indexOf('orxata'));
  await T.k('ArrowDown', j, 150); await T.k('Enter', 1, 800);
  await p.screenshot({ path: DIR + 'f11_orxata_combate.png' });
  ok('en combate no se puede', /fuera del combate/i.test(await linea()) && (await orx()) === 1, await linea());
  T.errs = T.errs.filter((e) => !/decode audio/.test(e));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'ORXATA FALLA' : 'ORXATA OK'); process.exit(0);
})();
