// Bug 7: aprender un ataque con 4 ya sabidos, con "¿Seguro...?" y B para volver un paso atrás.
// Y (bugs pendientes 23/12) las fichas de los ataques: la del nuevo arriba y la del marcado debajo, para comparar.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 30);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  await T.ev(() => {
    const crear = window.__avCrear, w = window.__game.scene.getScene('AvWorld');
    const m = crear('brasilla', 30); m.ataques = ['placaje', 'ascuas', 'gruñido', 'arañazo'].map((id) => ({ id, pp: 20 }));
    window.__av.equipo = [m];
    w.battle({ tipo: 'salvaje', rival: [crear('gatet', 5)] });
  });
  for (let i = 0; i < 60; i++) { const m = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b && b.mode === 'root' && !b.busy; }); if (m) break; await T.k('Enter', 1, 250); }
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); window.__fin = null; b.learn(window.__av.equipo[0], 'lanzallamas').then(() => { window.__fin = true; }); });
  const texto = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? d.pages[d.pages.length - 1][1].replace(/\n/g, ' ') : (window.__game.scene.getScene('AvBattle').tw.full || '').replace(/\n/g, ' '); });
  const espera = async () => { for (let i = 0; i < 20; i++) { const ch = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') && d.last && d.tw.done && !!d.choices; }); if (ch) return true; await p.waitForTimeout(150); } return false; };
  const elige = async (n) => { await espera(); await T.k('ArrowDown', n, 150); await T.k('Enter', 1, 450); };
  const fichas = () => T.ev(() => (window.__game.scene.getScene('AvBattle').fichaObjs || []).filter((o) => o.type === 'Text' && o.active).map((o) => o.text.replace(/\n/g, ' ')).join(' | '));
  const B = async () => { await espera(); await T.k('Escape', 1, 450); };
  await espera(); ok('pregunta si quiere aprender', /quiere aprender/.test(await texto()));
  await elige(1); await espera(); ok('No → ¿seguro que no?', /Seguro que no quieres/.test(await texto()), await texto());
  await elige(1); await espera(); ok('No → vuelve a ¿cuál olvida?', /Cuál olvida/.test(await texto()), await texto());
  await p.screenshot({ path: DIR + 'olvidar_ataque.png' });
  await B(); await espera(); ok('B → vuelve a la primera pregunta', /quiere aprender/.test(await texto()), await texto());
  await elige(0); await espera(); ok('Sí → ¿cuál olvida?', /Cuál olvida/.test(await texto()));
  await p.waitForTimeout(300);
  let f = await fichas();
  ok('ficha del nuevo arriba (tipo, potencia, precisión, PP y qué hace)', /NUEVO \| FUEGO \| Cremà \| PP 15\/15 \| Potencia 90 +Precisión 100 \| Le prende fuego/.test(f), f);
  ok('y la del marcado debajo (Empujón)', /EL QUE OLVIDA \| NORMAL \| Empujón \| PP 20\/35 \| Potencia 40 +Precisión 100 \| Un empujón/.test(f), f);
  await T.k('ArrowDown', 1, 400); f = await fichas();
  ok('al bajar el cursor cambia a la de Chispa', /EL QUE OLVIDA \| FUEGO \| Chispa .*Puede quemar/.test(f) && !/Empujón/.test(f), f);
  await T.k('ArrowDown', 1, 400); f = await fichas();
  ok('Mala cara (sin potencia): Potencia -', /Mala cara \| PP 20\/40 \| Potencia - /.test(f), f);
  await p.screenshot({ path: DIR + 'olvidar_comparar.png' });
  await T.k('ArrowDown', 2, 400); f = await fichas();
  ok('en "No" solo queda la del nuevo', /NUEVO/.test(f) && !/EL QUE OLVIDA/.test(f), f);
  await T.k('ArrowDown', 1, 400); // vuelve a la primera opción
  await elige(0); await espera(); ok('elige Empujón (Placaje) → ¿seguro que olvida Empujón?', /Seguro que quieres que .* olvide Empujón/.test(await texto()), await texto());
  await p.screenshot({ path: DIR + 'olvidar_seguro.png' });
  await B(); await espera(); ok('B → vuelve a ¿cuál olvida?', /Cuál olvida/.test(await texto()), await texto());
  await elige(1); await espera(); ok('elige Chispa → ¿seguro?', /olvide/.test(await texto()), await texto());
  await elige(1); await espera(); ok('No → vuelve a ¿cuál olvida?', /Cuál olvida/.test(await texto()));
  await elige(1); await elige(0);
  for (let i = 0; i < 20 && !(await T.ev(() => window.__fin)); i++) await T.k('Enter', 1, 300);
  const at = await T.ev(() => window.__av.equipo[0].ataques.map((a) => a.id));
  ok('aprende Cremà en el sitio de Chispa', at[1] === 'lanzallamas' && at[0] === 'placaje', JSON.stringify(at));
  ok('al acabar se quitan las fichas', (await fichas()) === '');
  // otra vez, ahora diciendo que no del todo
  await T.ev(() => { window.__fin = null; window.__game.scene.getScene('AvBattle').learn(window.__av.equipo[0], 'rueda_fuego').then(() => { window.__fin = true; }); });
  await elige(1); await elige(0);
  for (let i = 0; i < 20 && !(await T.ev(() => window.__fin)); i++) await T.k('Enter', 1, 300);
  const at2 = await T.ev(() => window.__av.equipo[0].ataques.map((a) => a.id));
  ok('No y Sí (seguro que no) → no aprende', !at2.includes('rueda_fuego'), JSON.stringify(at2));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BUG7 FALLA' : 'BUG7 OK'); process.exit(0);
})();
