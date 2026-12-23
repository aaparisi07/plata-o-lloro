// Parte C.1: los retratos con expresión cambian línea a línea en los diálogos.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 20);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const cara = () => T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return w.ret ? w.ret.texture.key : null; });
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? d.pages[d.i][0] + ': ' + d.pages[d.i][1].slice(0, 30) : null; });
  // pasa una página: espera a que acabe de escribirse y pulsa A una vez
  const sigue = async () => { for (let i = 0; i < 30; i++) { if (await T.ev(() => window.__game.scene.getScene('Dialog').tw?.done)) break; await p.waitForTimeout(100); } await T.k('Enter', 1, 500); };
  // Fredy: chulo al retar, enfadado al perder (fredy2.despues)
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.retrato('fredy', true); window.__hecho = false; w.talk([['FREDY', 'Te reto.']]).then(() => { window.__hecho = true; }); });
  await p.waitForTimeout(700);
  ok('Fredy al retar: chulo', (await cara()) === 'cara_fredy_chulo', await cara());
  await T.k('Enter', 1, 250); await T.k('Enter', 1, 500);
  for (let i = 0; i < 10 && !(await T.ev(() => window.__hecho)); i++) await T.k('Enter', 1, 300);
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.quitarRetrato(); });
  await p.waitForTimeout(400);
  // las líneas de verdad del juego: fredy2.despues (con retrato de Fredy abierto, como en el juego)
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.retrato('fredy'); window.__hecho = false; w.talk(window.__UAV.fredy2.despues).then(() => { window.__hecho = true; }); });
  await p.waitForTimeout(1600);
  ok('Fredy al perder: enfadado', (await cara()) === 'cara_fredy_enfadado', await cara());
  await p.screenshot({ path: DIR + 'fredy_enfadado.png' });
  for (let i = 0; i < 10 && !(await T.ev(() => window.__hecho)); i++) await T.k('Enter', 1, 300);
  await T.ev(() => window.__game.scene.getScene('AvWorld').quitarRetrato());
  // Javi con las notificaciones: sin retrato abierto, la línea con cara lo abre; cambia de sorpresa a triste y se quita al acabar
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); window.__hecho = false; window.__esc(w, 'javi_notificaciones', window.__UAV.micalet.notificaciones).then(() => { window.__hecho = true; }); });
  await p.waitForTimeout(2600);
  ok('notificaciones: la narración no tiene retrato', (await cara()) === null, await cara());
  for (let i = 0; i < 4 && !/^JAVI: …Vale/.test(await linea() || ''); i++) await sigue();
  await p.waitForTimeout(400);
  ok('Javi con las notificaciones: sorpresa', (await cara()) === 'cara_boss_javi_sorpresa', await cara() + ' · ' + await linea());
  await p.screenshot({ path: DIR + 'javi_notificaciones.png' });
  for (let i = 0; i < 4 && !/^JAVI: Vale, ya/.test(await linea() || ''); i++) await sigue();
  await p.waitForTimeout(300);
  ok('Javi después: triste', (await cara()) === 'cara_boss_javi_triste', await cara() + ' · ' + await linea());
  for (let i = 0; i < 10 && !(await T.ev(() => window.__hecho)); i++) await T.k('Enter', 1, 300);
  await p.waitForTimeout(500);
  ok('al acabar, el retrato abierto por la línea se quita', (await cara()) === null, await cara());
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'CARAS FALLA' : 'CARAS OK'); process.exit(0);
})();
