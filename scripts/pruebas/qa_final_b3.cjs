// QA final de Muse, bloques 2 y 3 en el navegador (docs/aventura-qa-final.md), con pulsaciones discretas:
// huir de un entrenador nombra al entrenador; «DJ Nando» sin «DJ DJ»; el nombre del rival cabe antes del «Nv»;
// tejados que ya no se pisan; la puerta de un edificio también entra desde la otra casilla del felpudo;
// el nombre del objetivo no se dibuja en interiores ni encima del sitio; la pausa: izquierda/derecha desde la
// lista vuelven a las apps; la lista del campeón (revanchas x/8, legendarios x/4, flecha); la Bichodex suma.
// node scripts/pruebas/qa_final_b3.cjs
const { partida } = require('./lib.cjs');
const DIR = (process.env.CAPTURAS || '/tmp/pruebas-aventura') + '/';
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
(async () => {
  const T = await partida({ mapa: 'ruta4', x: 30, y: 12, dir: 'left' }, 30);
  const W = (f, a) => T.ev(f, a);
  const libre = async () => { for (let i = 0; i < 40; i++) { const s = await T.scenes(); if (!s.includes('Dialog') && !s.includes('AvBattle')) return; await T.k('Enter', 1, 300); } };
  // 2. tejados: en Torrent las casillas tapadas por los edificios no se pisan
  await T.ir('torrent', 10, 10, 'up');
  const tejado = await W(() => { const w = window.__game.scene.getScene('AvWorld'); const t = w.def.tapados || []; return { n: t.length, todas: t.every(([x, y]) => w.solidAt(x, y)) }; });
  ok('Torrent: los tejados y fachadas tapados son sólidos', tejado.n > 20 && tejado.todas, JSON.stringify(tejado));
  // 3. la puerta del gimnasio de Gregor también desde la casilla de al lado del felpudo
  await T.ir('el_saler', 26, 9, 'up');
  await T.k('ArrowUp', 1, 900);
  for (let i = 0; i < 10 && (await W(() => window.__av.mapa)) !== 'gimnasio_gregor'; i++) await T.p.waitForTimeout(200);
  ok('El Saler: empujando la fachada al lado de la puerta se entra en el gimnasio', (await W(() => window.__av.mapa)) === 'gimnasio_gregor', await W(() => JSON.stringify([window.__av.mapa, window.__av.x, window.__av.y])));
  await libre();
  // 4. el nombre del objetivo: nunca en un interior
  const enInterior = await W(() => { const w = window.__game.scene.getScene('AvWorld'); return { flecha: w.objFlecha?.visible, texto: w.objTexto?.visible }; });
  ok('en un interior no se dibuja el nombre del objetivo', !enInterior.texto, JSON.stringify(enInterior));
  // 5. pausa: desde GUARDAR, izquierda vuelve a las apps
  await T.ir('marxalenes', 23, 14, 'down');
  await T.k('Escape', 1, 700);
  await W(() => { const p = window.__game.scene.getScene('AvPause'); p.sel = p.apps.length; p.draw(); });
  await T.k('ArrowLeft', 1, 300);
  let ps = await W(() => { const p = window.__game.scene.getScene('AvPause'); return { sel: p.sel, n: p.apps.length }; });
  ok('pausa: izquierda desde la lista vuelve a las apps', ps.sel === ps.n - 1, JSON.stringify(ps));
  await T.k('Escape', 1, 500);
  // 6. la lista del campeón en la pausa
  await W(() => {
    const a = window.__av;
    a.medallas = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'];
    Object.assign(a.flags, { campeon: true, liga: true, revancha_marz: true });
  });
  await T.ir('marxalenes', 23, 14, 'down');
  await T.k('Escape', 1, 800);
  const obj = await W(() => window.__game.scene.getScene('AvPause').children.list.filter((o) => o.type === 'Text').map((o) => o.text).join(' | '));
  await T.p.screenshot({ path: DIR + 'qa_final_pausa_campeon.png' });
  ok('pausa del campeón: revanchas x/8, legendarios x/4 y la flecha', /\/8/.test(obj) && /\/4/.test(obj) && obj.includes('▶'), obj.slice(0, 400));
  await T.k('Escape', 1, 500);
  // 7. Bichodex: un solo total y los números cuadran
  const dex = await W(() => { const a = window.__av; return { c: new Set(a.capturados).size, v: new Set([...a.vistos, ...a.capturados]).size }; });
  await T.k('Escape', 1, 700);
  await W(() => { const p = window.__game.scene.getScene('AvPause'); p.sel = p.apps.indexOf('bitxodex'); p.pick(); });
  await T.p.waitForTimeout(900);
  const dt = await W(() => { const s = window.__game.scene.getScenes(true).find((x) => x.scene.key === 'AvDex'); return s ? s.children.list.filter((o) => o.type === 'Text').map((o) => o.text).join(' | ') : ''; });
  ok('Bichodex: un solo total (110) y vistos ≥ capturados', /110/.test(dt) && !/\b10[0-9]\b(?!\d)/.test(dt.replace(/110/g, '')) && dex.v >= dex.c, dt.slice(0, 300));
  // (se cierra la Bichodex y la pausa antes del combate)
  await W(() => { const g = window.__game; ['AvDex', 'AvPause'].forEach((k) => g.scene.isActive(k) && g.scene.stop(k)); const w = g.scene.getScene('AvWorld'); w.busy = false; w.menuPend = false; g.scene.resume('AvWorld'); });
  await T.p.waitForTimeout(500);
  // 1. huir de un combate de entrenador
  await W(() => { const w = window.__game.scene.getScene('AvWorld'); w.busy = false; w.battle({ tipo: 'entrenador', id: 'dj_villa', rival: [window.__avCrear('ratpenat_reial', 41)] }); });
  let b = null;
  for (let i = 0; i < 60; i++) {
    b = await W(() => { const s = window.__game.scene.getScene('AvBattle'); return s?.sys.isActive() ? { mode: s.mode, busy: s.busy, msg: !!s.msgDone, quien: s.E ? s.quien() : null, fn: s.foeName?.displayWidth, lv: s.foeLv?.x - (s.foeName?.x || 0) } : null; });
    if (b && b.mode === 'root' && !b.busy && !b.msg) break;
    if (b?.msg) await T.k('Enter', 1, 450); else await T.p.waitForTimeout(150);
  }
  ok('el entrenador se presenta como «DJ Nando» (sin «DJ DJ»)', b && b.quien === 'DJ Nando', JSON.stringify(b));
  ok('«Ratpenat Reial» cabe antes del «Nv41»', b && b.fn <= 81 && b.fn < b.lv, JSON.stringify(b));
  await T.p.screenshot({ path: DIR + 'qa_final_combate_nombre.png' });
  await W(() => { const s = window.__game.scene.getScene('AvBattle'); window.__msgs = []; const m = s.msg.bind(s); s.msg = (t, ...r) => { window.__msgs.push(t); return m(t, ...r); }; s.sel = 3; s.drawRoot?.(); });
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 300);
  let txt = '';
  for (let i = 0; i < 30 && !/hu(ir|ye)/i.test(txt); i++) { txt = await W(() => (window.__msgs || []).join(' / ')); await T.p.waitForTimeout(60); }
  txt += ' ' + await W(() => { const s = window.__game.scene.getScene('AvBattle'); return JSON.stringify({ sel: s.sel, mode: s.mode, busy: s.busy, msg: !!s.msgDone }); });
  ok('huir de un entrenador: «¡No se puede huir…» con su nombre', /hu(ir|ye)/i.test(txt) && txt.includes('DJ Nando'), txt);
  ok('sin errores en la consola', !T.errs.length, T.errs.join(' / '));
  console.log(fallos.length ? `QA FINAL B3: ${fallos.length} FALLOS` : 'QA FINAL B3 OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
