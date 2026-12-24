// Repaso general: la tanda de penaltis de Ra y los botones táctiles de los minijuegos de la Aventura.
// - Los botones IZQ. / CENTRO / DER. de los penaltis y GIRAR / BOLSA de la mochila del avión se pueden tocar (antes no
//   hacían nada: la entrada de Phaser está apagada en todo el juego, y tocar la pantalla era solo A: en la mochila,
//   tocar GIRAR metía la pieza).
// - La Valenbisi de arriba a la derecha también se toca.
// - Penaltis: B es la pausa; "Dejarlo para luego" pide ¿seguro?, Ra te espera y la tanda vuelve a salir al hablarle.
// - La pantalla del final de la tanda ignora la A el primer segundo.
// Uso: node scripts/pruebas/penaltis_toques.cjs
const { partida, DIR } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
let fallos = 0;
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'MAL  ') + n + (x && !c ? '  ' + x : '')); if (!c) fallos++; };
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega'] }, 40);
  const J = jugador(T);
  const toca = async (gx, gy) => {
    const p = await T.p.evaluate(([gx, gy]) => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width * gx / 320, y: c.top + c.height * gy / window.__game.scale.height }; }, [gx, gy]);
    await T.p.touchscreen.tap(p.x, p.y);
    await T.p.waitForTimeout(250);
  };
  const pen = () => T.ev(() => { const s = window.__game.scene.getScene('AvPenaltis'); return { on: window.__game.scene.isActive('AvPenaltis'), tiro: s.tiro, goles: s.goles, pausa: !!s.pausa?.isOpen, fin: s.pantallaFinal || null }; });
  await T.ev(() => { const av = window.__av; av.vencidos.push('benjamin_delantero', 'benjamin_defensa', 'benjamin_portero', 'juan'); });
  await T.ir('gimnasio_ra', 10, 7, 'up');
  // hablar con Ra: sale la tanda
  const hablaRa = async () => {
    await T.k('Enter', 1, 600);
    for (let i = 0; i < 20 && !(await pen()).on; i++) await T.k('Enter', 1, 400);
  };
  await hablaRa();
  let e = await pen();
  ok('hablando con Ra empieza la tanda', e.on && e.tiro === 0, JSON.stringify(e));
  // B: la pausa; Dejarlo para luego → ¿seguro? → No
  await T.k('Escape', 1, 400);
  e = await pen();
  ok('penaltis: B abre la pausa', e.pausa, JSON.stringify(e));
  await T.p.screenshot({ path: DIR + 'penaltis_pausa.png' });
  await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400); await T.k('Enter', 1, 400);
  e = await pen();
  ok('penaltis: "No" sigue la tanda', e.on && !e.pausa && e.tiro === 0, JSON.stringify(e));
  // ahora sí: dejarlo
  await T.k('Escape', 1, 400); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 800);
  e = await pen();
  const l = await J.linea();
  ok('penaltis: dejarlo cierra la tanda y Ra te espera', !e.on && /cuando quieras/i.test(l || ''), JSON.stringify([e, l]));
  await J.resuelve();
  const st = await J.estado();
  ok('vuelves a mandar en el gimnasio, sin la tanda superada', !st.busy && !(await T.ev(() => !!window.__av.flags.raPenaltis)), JSON.stringify(st));
  // otra vez: los botones se tocan
  await hablaRa();
  e = await pen();
  ok('al volver a hablarle, la tanda otra vez', e.on && e.tiro === 0, JSON.stringify(e));
  const btn = await T.ev(() => window.__game.scene.getScene('AvPenaltis').botones.map(([, , r]) => r));
  await toca(btn[0][0] + 40, btn[0][1] + 15);
  await T.p.waitForTimeout(1600);
  e = await pen();
  ok('tocar IZQ. tira el penalti', e.tiro === 1, JSON.stringify(e));
  // el resto, al centro, hasta que se acabe la tanda (ganada o no)
  for (let i = 0; i < 3 && (await pen()).on && !(await pen()).fin; i++) { await toca(btn[1][0] + 40, btn[1][1] + 15); await T.p.waitForTimeout(1600); }
  e = await pen();
  ok('al acabar la tanda sale la pantalla del final', !!e.fin, JSON.stringify(e));
  await T.p.screenshot({ path: DIR + 'penaltis_final.png' });
  await T.k('Enter', 1, 150);
  ok('la A del primer segundo no la cierra', (await pen()).on);
  await T.p.waitForTimeout(1100);
  await T.k('Enter', 1, 600);
  e = await pen();
  ok('y luego sí', !e.fin);
  // si no ha metido dos, Ra dice "otra vez" y vuelve a salir la tanda: la dejamos para luego
  for (let i = 0; i < 10 && !(await pen()).on && (await T.scenes()).includes('Dialog'); i++) await T.k('Enter', 1, 400);
  if ((await pen()).on) { await T.k('Escape', 1, 400); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 800); }
  await T.skipDialog();
  // si la ha ganado, Ra reta: el combate se gana
  await J.resuelve();
  // la mochila del avión: tocar GIRAR gira la pieza (y no la mete)
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.scene.pause(); w.scene.launch('AvMochila', { bolsas: 2, onClose: (r) => { window.__moch = r; w.scene.resume(); } }); });
  await T.p.waitForTimeout(1200);
  const m0 = await T.ev(() => { const s = window.__game.scene.getScene('AvMochila'); return { i: s.i, cells: JSON.stringify(s.pieza.cells), girar: s.rectGirar, bolsa: s.rectBolsa, bolsas: s.bolsas }; });
  await toca(m0.girar[0] + 46, m0.girar[1] + 12);
  const m1 = await T.ev(() => { const s = window.__game.scene.getScene('AvMochila'); return { i: s.i, cells: JSON.stringify(s.pieza.cells) }; });
  ok('mochila: tocar GIRAR gira la pieza y no la mete', m1.i === m0.i && (m1.cells !== m0.cells || /^\[\[0,0\]\]$/.test(m0.cells)), JSON.stringify([m0, m1]));
  await toca(m0.bolsa[0] + 78, m0.bolsa[1] + 12);
  const m2 = await T.ev(() => { const s = window.__game.scene.getScene('AvMochila'); return { i: s.i, bolsas: s.bolsas }; });
  ok('mochila: tocar la BOLSA la usa y no mete la pieza', m2.i === m0.i && m2.bolsas === m0.bolsas - 1, JSON.stringify([m0, m2]));
  await T.p.screenshot({ path: DIR + 'mochila_toques.png' });
  // la Valenbisi de arriba a la derecha: tocarla la saca (y no habla con nadie)
  await T.ev(() => { const s = window.__game.scene.getScene('AvMochila'); s.scene.stop(); window.__game.scene.getScene('AvWorld').scene.resume(); });
  await T.ir('mislata', 23, 16, 'down');
  const b0 = await T.ev(() => !!window.__av.flags.valenbisiOn);
  await toca(284, 16);
  const b1 = await T.ev(() => ({ on: !!window.__av.flags.valenbisiOn, dialogo: window.__game.scene.isActive('Dialog') }));
  ok('tocar la Valenbisi la saca o la guarda', b1.on !== b0 && !b1.dialogo, JSON.stringify([b0, b1]));
  await toca(284, 16);
  ok('y otra vez, al revés', (await T.ev(() => !!window.__av.flags.valenbisiOn)) === b0);
  ok('sin errores en la consola', !T.errs.length, T.errs.join(' | '));
  console.log(fallos ? `PENALTIS TOQUES FALLA (${fallos})` : 'PENALTIS TOQUES OK');
  await T.b.close();
})();
