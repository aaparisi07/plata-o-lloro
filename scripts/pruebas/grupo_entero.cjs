// Fase 11: el grupo entero en el iPhone 13. Con el título y las 8 revanchas: el chat de Alex, la puerta del bar
// de Fu en Marxalenes, la terraza de noche, Fu, los 10 combates seguidos sin curar (se dan por ganados, menos el
// primero, que se juega de verdad unos turnos), Javi a las 23:30, la cremà, la Sudadera Rinoseronte (la ropa verde
// en el mapa) y la entrada "Del grupo" en la Sala de la fama. Y si pierdes, a empezar otra vez.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const rev = ['marz', 'felix', 'juan', 'ra', 'joseja', 'gregor', 'villa', 'alvarito'];
  const flags = { campeon: true, ...Object.fromEntries(rev.map((k) => [`rev_${k}`, 'Mon Jan 01 2026'])) };
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'traca'], mapa: 'marxalenes', x: 10, y: 13, dir: 'up' }, 65);
  const p = T.p;
  await T.ev((f) => Object.assign(window.__av.flags, f), flags); await T.ir('marxalenes', 10, 13, 'up'); await T.skipDialog();
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const W = () => T.ev(() => ({ mapa: window.__av.mapa, x: window.__av.x, y: window.__av.y }));
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).replace(/\n/g, ' ').slice(0, 80) : ''; });
  const opciones = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.choices || []) : []; });
  const hasta = async (fn, max = 40, wait = 300) => { for (let i = 0; i < max; i++) { if (await fn()) return true; await p.waitForTimeout(wait); } return false; };
  // entre combate y combate vuelves a mandar tú: hablar con Fu y "Venga" para el siguiente
  const sigueFu = async () => {
    await T.skipDialog(); await p.waitForTimeout(300);
    await T.ir('terraza_fu', 14, 7, 'up'); await T.k('Enter', 1, 600);
    for (let i = 0; i < 6 && !(await opciones()).length; i++) await T.k('Enter', 1, 400);
    await T.k('Enter', 1, 600); await T.skipDialog();
  };
  const enCombate = () => hasta(async () => (await T.scenes()).includes('AvBattle'), 30, 300);
  const fin = async (id, resultado = 'victoria') => {
    await p.waitForTimeout(1500);
    await T.ev(([id, r]) => { if (r === 'victoria') window.__av.vencidos.push(id); window.__game.scene.getScene('AvBattle').scene.start('AvWorld', { tras: { resultado: r, tipo: 'entrenador', id }, sinBanner: true }); }, [id, resultado]);
    await p.waitForTimeout(900);
  };
  // 1. el chat y la puerta
  ok('se abre el reto', await T.ev(() => !!window.__av.flags.grupoReto));
  ok('el chat de Alex', await T.ev(() => window.__AV.grupo.bloques.some((b) => b.id === 'grupoEntero')));
  await T.k('ArrowUp', 1, 700); await T.k('ArrowUp', 1, 1500); await T.skipDialog();
  ok('entra en la terraza de Fu', (await W()).mapa === 'terraza_fu', JSON.stringify(await W()));
  await T.ir('terraza_fu', 14, 12, 'up'); await p.waitForTimeout(500);
  await p.screenshot({ path: DIR + 'f11_terraza_fu.png' });
  // un amigo antes de empezar: su frase y "habla con Fu"
  await T.ir('terraza_fu', 5, 9, 'left'); await T.ir('terraza_fu', 4, 8, 'right'); await T.k('Enter', 1, 600);
  ok('Félix: su frase', /yo paso/.test(await linea()), await linea()); await T.skipDialog();
  // 2. Fu: ¿lo de siempre?
  await T.ir('terraza_fu', 14, 7, 'up'); await T.k('Enter', 1, 600);
  ok('Fu: ¿Lo de siempre?', /Lo de siempre/.test(await linea()), await linea());
  for (let i = 0; i < 6 && !(await opciones()).length; i++) await T.k('Enter', 1, 400);
  await p.screenshot({ path: DIR + 'f11_fu.png' });
  await T.k('Enter', 1, 600); await T.skipDialog();
  ok('combate 1: Félix', await enCombate());
  await p.waitForTimeout(2500); await p.screenshot({ path: DIR + 'f11_grupo_felix.png' });
  const ps0 = await T.ev(() => window.__av.equipo.map((m) => m.ps));
  await T.ev(() => { window.__av.equipo[0].ps = Math.max(1, window.__av.equipo[0].ps - 40); });
  const psMenos = await T.ev(() => window.__av.equipo[0].ps);
  await fin('grupo_felix'); await T.skipDialog(); await p.waitForTimeout(400); await T.skipDialog();
  ok('entre combates: vuelves a mandar y no se cura', await T.ev(() => window.__av.flags.grupoTurno === 1) && (await T.ev(() => window.__av.equipo[0].ps)) === psMenos);
  await sigueFu();
  ok('combate 2: Joseja, sin curar', await enCombate() && (await T.ev(() => window.__av.equipo[0].ps)) === psMenos, `${ps0[0]} → ${psMenos}`);
  for (const k of ['joseja', 'juan', 'gregor', 'villa', 'ra', 'alvarito', 'cis']) { await fin('grupo_' + k); await sigueFu(); await enCombate(); }
  ok('combate 9: Alex', await T.ev(() => window.__game.scene.getScene('AvBattle').opts?.id === 'grupo_alex'));
  await fin('grupo_alex');
  await T.skipDialog(); await T.ir('terraza_fu', 14, 7, 'up'); await T.k('Enter', 1, 600);
  for (let i = 0; i < 6 && !(await opciones()).length; i++) await T.k('Enter', 1, 400);
  ok('Fu no dice quién falta', !/Javi/i.test(await linea()), await linea());
  await T.k('Enter', 1, 600);
  // Javi, a las 23:30
  await hasta(async () => /23:30/.test(await linea()) || (await T.k('Enter', 1, 300), false), 20, 200);
  await p.waitForTimeout(400); await p.screenshot({ path: DIR + 'f11_javi_2330.png' });
  ok('las 23:30', /23:30/.test(await linea()), await linea());
  await T.skipDialog();
  ok('combate 10: Javi', await enCombate() && await T.ev(() => window.__game.scene.getScene('AvBattle').opts?.id === 'grupo_javi'));
  await fin('grupo_javi');
  await hasta(async () => /brindan/.test(await linea()) || (await T.k('Enter', 1, 300), false), 25, 250);
  await p.waitForTimeout(800); await p.screenshot({ path: DIR + 'f11_grupo_crema.png' });
  ok('la cremà con otro texto', /brindan/.test(await linea()), await linea());
  await hasta(async () => /eres del grupo/.test(await linea()) || (await T.k('Enter', 1, 300), false), 25, 250);
  ok('Alex: ahora sí que eres del grupo', /eres del grupo/.test(await linea()), await linea());
  await T.skipDialog(); await p.waitForTimeout(1200); await T.skipDialog();
  ok('la sudadera', await T.ev(() => !!window.__av.flags.sudadera));
  ok('Sala de la fama: Del grupo', await T.ev(() => window.__av.fama.some((e) => e.grupo)));
  ok('hoy ya está', await T.ev(() => !!window.__av.flags.grupoHoy));
  // 3. la sudadera puesta: la ropa verde en el mapa
  await T.ev(() => { window.__av.flags.sudaderaOn = true; window.__game.scene.getScene('AvWorld').ponerBici(); });
  await T.ir('terraza_fu', 10, 14, 'down'); await T.k('ArrowDown', 1, 1600); await T.skipDialog();
  ok('la sudadera en el mapa', await T.ev(() => window.__game.scene.getScene('AvWorld').player.texture.key.endsWith('_sudadera')));
  await T.ir('marxalenes', 11, 15, 'down'); await p.waitForTimeout(400);
  await p.screenshot({ path: DIR + 'f11_sudadera.png' });
  await T.ev(() => window.__game.scene.getScene('AvWorld').scene.launch('AvFama', { onClose: () => {} }));
  await p.waitForTimeout(700); await p.screenshot({ path: DIR + 'f11_fama_grupo.png' });
  ok('la Sala de la fama abre en la del grupo', /Del grupo/.test(await T.ev(() => window.__game.scene.getScene('AvFama').cont?.list.map((o) => o.text || '').join('|'))));
  await T.k('x', 1, 600);
  // 4. si pierdes: a empezar otra vez
  await T.ev(() => { delete window.__av.flags.grupoEntero; });
  await T.ir('terraza_fu', 14, 7, 'up'); await T.k('Enter', 1, 600);
  for (let i = 0; i < 6 && !(await opciones()).length; i++) await T.k('Enter', 1, 400);
  await T.k('Enter', 1, 600); await T.skipDialog(); await enCombate();
  await p.waitForTimeout(1500);
  await T.ev(() => { const B = window.__game.scene.getScene('AvBattle'); const av = window.__av; av.mapa = 'centro'; Object.assign(av, { x: 5, y: 5, dir: 'up' }); B.scene.start('AvWorld', { tras: { resultado: 'derrota', tipo: 'entrenador', id: 'grupo_felix', blanco: true }, sinBanner: true }); });
  await p.waitForTimeout(1200); await T.skipDialog();
  ok('al perder se corta la tanda', await T.ev(() => window.__av.flags.grupoTurno == null));
  T.errs = T.errs.filter((e) => !/decode audio/.test(e));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'GRUPO FALLA' : 'GRUPO OK'); process.exit(0);
})();
