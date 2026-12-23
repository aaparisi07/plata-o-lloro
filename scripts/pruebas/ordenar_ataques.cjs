// Bug 9: en la ficha del bicho se cambia el orden de los ataques (A en uno, A en el sitio), se guarda y sale así en combate.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 20);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  await T.ev(() => { const m = window.__av.equipo[0]; m.ataques = ['placaje', 'ascuas', 'gruñido', 'arañazo'].map((id) => ({ id, pp: 20 })); });
  // menú → Equipo → bicho → Ficha
  await T.ev(() => { window.__game.scene.getScene('AvWorld').scene.launch('AvFicha', { i: 0, onClose: () => { window.__cerrada = true; } }); });
  await p.waitForTimeout(500);
  await T.k('Enter', 1, 300);            // entra en los ataques
  await T.k('Enter', 1, 300);            // elige Empujón (1º)
  await T.k('ArrowDown', 2, 200);        // baja al 3º
  await p.screenshot({ path: DIR + 'ordenar_ataques.png' });
  await T.k('Enter', 1, 300);            // lo pone ahí
  let at = await T.ev(() => window.__av.equipo[0].ataques.map((a) => a.id));
  ok('cambia el 1º por el 3º', at.join() === 'gruñido,ascuas,placaje,arañazo', at.join());
  await T.k('Enter', 1, 300); await T.k('Escape', 1, 300); // elige y se arrepiente con B
  at = await T.ev(() => window.__av.equipo[0].ataques.map((a) => a.id));
  ok('B cancela el cambio', at.join() === 'gruñido,ascuas,placaje,arañazo');
  await T.k('Escape', 1, 300); await T.k('Escape', 1, 400);
  ok('B sale de los ataques y luego de la ficha', await T.ev(() => window.__cerrada === true));
  const guardado = await T.ev(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /aventura/i.test(k) && !/copia/i.test(k)))).equipo[0].ataques.map((a) => a.id).join());
  ok('el orden se guarda', guardado === 'gruñido,ascuas,placaje,arañazo', guardado);
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'salvaje', rival: [window.__avCrear('gatet', 3)] }); });
  for (let i = 0; i < 60; i++) { const m = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b && b.mode === 'root' && !b.busy; }); if (m) break; await T.k('Enter', 1, 250); }
  await T.k('Enter', 1, 500);
  const menu = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b.children.list.filter((o) => o.type === 'Text' && o.visible).map((o) => o.text).join('|'); });
  const i1 = menu.indexOf('Mala cara'), i2 = menu.indexOf('Empujón');
  ok('en el menú de combate sale en el orden nuevo', i1 >= 0 && i2 > i1, menu.slice(0, 120));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BUG9 FALLA' : 'BUG9 OK'); process.exit(0);
})();
