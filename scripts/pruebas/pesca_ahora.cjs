// QA final de Muse, bloque 1.5: la pesca de Gregor con pulsaciones discretas. Al picar sale «¡AHORA!» en grande (y
// suena), la ventana dura 1 s o más, una A pulsada justo antes de que pique no cuenta como fallo, y el texto de la
// pesca cabe en la pantalla (también desde la barca, en panorámico). node scripts/pruebas/pesca_ahora.cjs
const { partida } = require('./lib.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
(async () => {
  const meds = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet'];
  const T = await partida({ medallas: meds, mapa: 'gimnasio_gregor', x: 2, y: 16, dir: 'up', gimnasio: 5 }, 30);
  await T.ev(() => { window.__av.flags.canya = true; });
  const lanza = () => T.ev(() => {
    const w = window.__game.scene.getScene('AvWorld');
    window.__resPesca = null;
    w.pescar({}).catch(() => {});
    return new Promise((r) => setTimeout(() => { const p = w.pesca; if (!p) return r(false); const res = p.resolve; p.resolve = (x) => { window.__resPesca = x; res(x); }; r(true); }, 50));
  });
  const estado = () => T.ev(() => { const p = window.__game.scene.getScene('AvWorld').pesca; return p ? { fase: p.fase, t: p.t, espera: p.espera, ventana: p.ventana, ahora: !!p.ahora?.visible, info: p.info.getBounds() } : { res: window.__resPesca }; });
  // aquí no hay tabla de pesca: se usa la del Saler (el agua de verdad da igual para medir los tiempos)
  await T.ir('el_saler', 10, 10, 'down');
  await T.ev(() => { window.__av.flags.canya = true; window.__game.scene.getScene('AvWorld').pescaLuz = async () => false; });
  ok('hay pesca en el mapa de prueba', await T.ev(() => !!window.__AV.encuentros[window.__av.mapa]?.pesca));
  // 1. una A justo antes de que pique (300 ms) no hace perder el bicho, y la de después de «¡AHORA!» lo coge
  await lanza();
  let s = await estado();
  ok('la ventana dura 1 s o más', s.ventana >= 1000, JSON.stringify(s));
  ok('el texto de la pesca cabe en la pantalla', s.info.x >= 0 && s.info.x + s.info.width <= 320 && s.info.y >= 0, JSON.stringify(s.info));
  while ((s = await estado()).fase === 'espera' && s.espera - s.t > 320) await T.p.waitForTimeout(20);
  await T.k('Enter', 1, 10, false);
  s = await estado();
  ok('una A justo antes de que pique no cuenta como fallo', !s.res, JSON.stringify(s));
  while ((s = await estado()).fase === 'espera') await T.p.waitForTimeout(20);
  ok('al picar sale «¡AHORA!» en grande', s.ahora, JSON.stringify(s));
  await T.p.waitForTimeout(700);
  await T.k('Enter', 1, 300, false);
  s = await estado();
  ok('una A a los 0,7 s del «¡AHORA!» pesca', (await T.ev(() => window.__resPesca)) === 'ok', JSON.stringify(s));
  for (let i = 0; i < 40 && !/AvBattle/.test(await T.scenes()); i++) await T.p.waitForTimeout(200);
  // sale del combate (huir) y lo intenta otra vez: una A muy pronto sí espanta al bicho
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); window.__game.scene.stop('AvBattle'); window.__game.scene.getScene('AvWorld').scene.restart({}); });
  await T.p.waitForTimeout(1200); await T.skipDialog();
  await T.ev(() => { window.__game.scene.getScene('AvWorld').pescaLuz = async () => false; });
  await lanza();
  await T.p.waitForTimeout(80);
  await T.k('Enter', 1, 200, false);
  ok('una A nada más lanzar sí espanta al bicho («demasiado pronto»)', (await T.ev(() => window.__resPesca)) === 'pronto');
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  console.log(fallos.length ? `PESCA: ${fallos.length} FALLOS` : 'PESCA OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
