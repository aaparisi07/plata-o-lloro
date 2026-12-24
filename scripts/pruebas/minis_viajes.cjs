// Repaso general: los minijuegos del viaje a Asturias (al que se va desde el aeropuerto de la Aventura). En cada uno:
// B (o el botón de pausa, en el karting y el truc, donde B ya hace algo) para el juego y abre la pausa; "Seguir"
// vuelve; "Salir del minijuego" pide ¿seguro? y devuelve "no conseguido" sin romper nada; y en los que tienen
// pantalla de resultado, la A del primer segundo no la cierra. Lanza los minijuegos como lo hace el capítulo
// (ChapterScene.play). Uso: node scripts/pruebas/minis_viajes.cjs
const { partida, DIR } = require('./lib.cjs');
let fallos = 0;
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'MAL  ') + n + (x && !c ? '  ' + x : '')); if (!c) fallos++; };
// [escena, parámetros (sacados de asturias.json), usa B]
const MINIS = [
  ['Caravana', 'caravana', false], ['Sella', 'sella', false], ['Sidra', 'sidra', false], ['Alpacas', 'alpacas', false],
  ['Museo', 'museo', false], ['Cocina', 'barbacoa', false], ['Kart', 'karting', true], ['Truc', 'truc', true],
];
(async () => {
  const T = await partida({}, 20);
  const lanza = (key, mini) => T.ev(([key, mini]) => {
    const M = window.__hdata.asturias.minis;
    const params = {
      Caravana: { cfg: M.caravana.cfg[Object.keys(M.caravana.cfg)[0]], textos: M.caravana, miCoche: null },
      Sella: { T: M.sella, compa: 'juan', compaName: 'Juan' }, Sidra: { T: M.sidra }, Alpacas: { T: M.alpacas }, Museo: { T: M.museo },
      Cocina: { cfg: { ...M.barbacoa, style: 'parrilla' } }, Kart: { me: 'alex', rivals: ['juan', 'ra', 'villa'], sinFlotador: true },
      Truc: { mode: 'game', seats: ['alex', 'juan', 'ra', 'villa'] },
    }[key];
    const w = window.__game.scene.getScene('AvWorld');
    w.scene.pause();
    window.__res = undefined;
    window.__game.scene.getScene('Chapter').play.call(w, key, params).then((r) => { window.__res = r; });
  }, [key, mini]);
  const est = (key) => T.ev((key) => {
    const g = window.__game.scene, p = g.getScene('HPausaMini');
    return { activo: g.isActive(key), pausado: g.isPaused(key), pausa: !!p?.box, overlay: g.isActive('HPausaMini'), res: window.__res };
  }, key);
  for (const [key, mini, usaB] of MINIS) {
    await lanza(key, mini);
    await T.p.waitForTimeout(1500);
    let e = await est(key);
    ok(`${key}: arranca con la pausa encima`, e.activo && e.overlay, JSON.stringify(e));
    // abrir la pausa: B, o el botón de arriba a la derecha
    if (usaB) {
      await T.k('Escape', 1, 400);
      e = await est(key);
      ok(`${key}: B no abre la pausa (aquí B es del juego)`, !e.pausa, JSON.stringify(e));
      const box = await T.p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width * (304 / 320), y: c.top + c.height * (15 / window.__game.scale.height) }; });
      await T.p.touchscreen.tap(box.x, box.y);
      await T.p.waitForTimeout(400);
    } else await T.k('Escape', 1, 400);
    e = await est(key);
    ok(`${key}: se abre la pausa y el juego se para`, e.pausa && e.pausado, JSON.stringify(e));
    if (key === 'Sella') await T.p.screenshot({ path: DIR + 'mini_pausa.png' });
    // Seguir
    await T.k('Enter', 1, 400);
    e = await est(key);
    ok(`${key}: Seguir vuelve al juego`, !e.pausa && !e.pausado && e.activo, JSON.stringify(e));
    // Salir → ¿seguro? → No
    if (usaB) { const box = await T.p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width * (304 / 320), y: c.top + c.height * (15 / window.__game.scale.height) }; }); await T.p.touchscreen.tap(box.x, box.y); } else await T.k('Escape', 1, 400);
    await T.p.waitForTimeout(400);
    await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400);
    if (key === 'Sella') await T.p.screenshot({ path: DIR + 'mini_seguro.png' });
    await T.k('Enter', 1, 400);
    e = await est(key);
    ok(`${key}: "No" sigue jugando`, !e.pausa && !e.pausado && e.activo && e.res === undefined, JSON.stringify(e));
    // Salir → Sí
    if (usaB) { const box = await T.p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width * (304 / 320), y: c.top + c.height * (15 / window.__game.scale.height) }; }); await T.p.touchscreen.tap(box.x, box.y); } else await T.k('Escape', 1, 400);
    await T.p.waitForTimeout(400);
    await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 600);
    e = await est(key);
    ok(`${key}: salir lo cierra y cuenta como no conseguido`, !e.activo && !e.overlay && e.res && e.res.salir && e.res.ok === false, JSON.stringify(e));
    await T.ev(() => window.__game.scene.getScene('AvWorld').scene.resume());
  }
  // la pantalla del resultado ignora la A el primer segundo (el museo: aguantar despierto; lo acabamos a mano)
  await lanza('Museo', 'museo');
  await T.p.waitForTimeout(800);
  await T.ev(() => { const s = window.__game.scene.getScene('Museo'); s.finish(true); });
  await T.p.waitForTimeout(100);
  await T.k('Enter', 1, 100);
  let e = await est('Museo');
  ok('Museo: la A del primer segundo no cierra el resultado', e.activo && e.res === undefined, JSON.stringify(e));
  await T.p.screenshot({ path: DIR + 'mini_final.png' });
  await T.p.waitForTimeout(1100);
  await T.k('Enter', 1, 600);
  e = await est('Museo');
  ok('Museo: y pasado el segundo, sí', !e.activo && !e.overlay && e.res && e.res.ok === true, JSON.stringify(e));
  ok('sin errores en la consola', !T.errs.length, T.errs.join(' | '));
  console.log(fallos ? `MINIS VIAJES FALLA (${fallos})` : 'MINIS VIAJES OK');
  await T.b.close();
})();
