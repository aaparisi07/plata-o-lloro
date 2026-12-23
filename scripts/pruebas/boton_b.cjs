// Bug 1: el botón B abre el menú (táctil emulado con CDP, como un dedo en el iPhone)
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 20);
  await T.ev(() => { window.__av.vencidos = Object.keys(window.__AV?.entrenadores?.entrenadores || {}); });
  console.log('vencidos', await T.ev(() => window.__av.vencidos.length));
  const p = T.p; const c = await p.context().newCDPSession(p);
  const abierto = () => T.ev(() => window.__game.scene.isActive('AvPause'));
  const cerrar = async () => { for (let i = 0; i < 5 && (await abierto()); i++) await T.k('Escape', 1, 400); };
  const centro = async (sel, dx = 0, dy = 0) => { const b = await p.locator(sel).boundingBox(); return { x: b.x + b.width / 2 + dx * b.width / 3, y: b.y + b.height / 2 + dy * b.height / 3 }; };
  const toque = (pts) => c.send('Input.dispatchTouchEvent', { type: pts.length ? 'touchStart' : 'touchEnd', touchPoints: pts });
  const mover = (pts) => c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts });
  const pos = () => T.ev(() => [window.__av.x, window.__av.y]);
  let ok = true; const check = (n, v) => { console.log(n, v ? 'OK' : 'FALLA'); ok = ok && v; };
  for (const [m, x, y] of [['marxalenes', 10, 10], ['ruta1', 10, 20], ['ruta2', 8, 10]]) {
    await T.ir(m, x, y, 'down'); await p.waitForTimeout(500);
    const sitio = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); const M = w.def; for (let y = 3; y < (M.alto || M.h || 40) - 3; y++) for (let x = 6; x < (M.ancho || M.w || 30) - 6; x++) { let ok = true; for (let d = -5; d <= 4; d++) if (w.solidAt(x + d, y) || (w.M.cell(x + d, y)?.hierba)) ok = false; if (ok) return [x, y]; } return null; });
    if (sitio) await T.ir(m, sitio[0], sitio[1], 'down'); console.log('  sitio', m, sitio);
    // 1) toque corto de B, quieto
    const B = await centro('.ab [data-k=b]');
    await toque([{ ...B, id: 1 }]); await p.waitForTimeout(90); await toque([]); await p.waitForTimeout(500);
    check(m + ' toque B quieto', await abierto()); await cerrar();
    // 2) andar con la cruceta, soltar y tocar B enseguida (aún acabando el paso)
    const D = await centro('.dpad', 1, 0);
    await toque([{ ...D, id: 2 }]); await p.waitForTimeout(260); await toque([]);
    await toque([{ ...B, id: 3 }]); await p.waitForTimeout(60); await toque([]); await p.waitForTimeout(700);
    check(m + ' toque B al acabar un paso', await abierto()); console.log('   ', await pos(), await T.scenes()); await cerrar();
    if (m === 'ruta2') await T.p.screenshot({ path: DIR + 'menu_b_ruta2_pre.png' });
    // 3) B con el dedo que se mueve un poco (sale del botón) y se suelta fuera
    await toque([{ ...B, id: 4 }]); await mover([{ x: B.x + 30, y: B.y - 25, id: 4 }]); await p.waitForTimeout(60); await toque([]); await p.waitForTimeout(500);
    check(m + ' toque B moviendo el dedo', await abierto()); await cerrar();
    check(m + ' B suelta', !(await T.ev(() => window.__inputHoldB?.() ?? false)));
    // 4) B mantenida + cruceta = corre y no abre el menú
    const a0 = await pos();
    await toque([{ ...B, id: 5 }]); await p.waitForTimeout(80);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...B, id: 5 }, { ...(await centro('.dpad', -1, 0)), id: 6 }] });
    const corre = await (async () => { await p.waitForTimeout(150); return T.ev(() => window.__game.scene.getScene('AvWorld').corriendo()); })();
    await p.waitForTimeout(450); await toque([]); await p.waitForTimeout(500);
    const a1 = await pos();
    check(m + ' B + cruceta corre', corre && (a1[0] !== a0[0] || a1[1] !== a0[1])); if (!corre || !(a1[0] < a0[0])) console.log('   ', corre, a0, a1, await T.scenes());
    check(m + ' B + cruceta no abre el menú', !(await abierto())); await cerrar();
  }
  // captura del menú abierto con B en la Ruta 2
  await T.ir('ruta2', 8, 10, 'down'); await p.waitForTimeout(500);
  const B = await centro('.ab [data-k=b]'); await toque([{ ...B, id: 9 }]); await p.waitForTimeout(80); await toque([]); await p.waitForTimeout(800);
  await T.p.screenshot({ path: DIR + 'menu_b_ruta2.png' });
  console.log('ERRS', JSON.stringify(T.errs)); console.log(ok && !T.errs.length ? 'BUG1 OK' : 'BUG1 FALLA');
  process.exit(0);
})();
