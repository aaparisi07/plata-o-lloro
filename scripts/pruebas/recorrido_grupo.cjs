// Repaso de la fase 11: el grupo entero jugado de verdad, desde el chat hasta la sudadera. Con el título y las 8
// revanchas en Marxalenes: el aviso del chat, la puerta del bar de Fu, hablar con todos, Fu, los 10 combates de
// verdad (pulsando A), guardar y recargar entre dos combates, salir de la terraza a mitad (se corta), Javi, la
// sudadera (una sola vez) y que al volver a Marxalenes todo siga igual.
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const rev = ['marz', 'felix', 'juan', 'ra', 'joseja', 'gregor', 'villa', 'alvarito'];
  const flags = { repelente: 99999, campeon: true, ...Object.fromEntries(rev.map((k) => [`rev_${k}`, 'Mon Jan 01 2026'])) };
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'traca'], mapa: 'marxalenes', x: 10, y: 15, dir: 'up' }, 70);
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, equipoFuerte, objetos } = comun(T, J, 'GRUPO');
  // seis bichos de etapa final y nivel alto: los diez combates van sin curar (y la prueba no usa objetos)
  await equipoFuerte(98, ['cremadrac', 'cremadrac', 'cremadrac', 'cremadrac', 'cremadrac', 'cremadrac']);
  await T.ev((f) => Object.assign(window.__av.flags, f), flags);
  // vuelve a entrar en el mapa para que salte el aviso (setupGrupo)
  await T.ir('marxalenes', 10, 15, 'up'); await J.resuelve();
  const antes = await objetos();
  const turno = () => T.ev(() => window.__av.flags.grupoTurno);
  // 1. el chat
  ok('se abre el reto', await T.ev(() => !!window.__av.flags.grupoReto));
  ok('el chat de Alex avisa', await T.ev(() => window.__AV.grupo.bloques.some((b) => b.id === 'grupoEntero')));
  // 2. la puerta del bar de Fu
  const pu = await T.ev(() => window.__AV.mapas.mapas.marxalenes.puertas.find((q) => q.a === 'terraza_fu'));
  ok('entra en la terraza de Fu', await J.puerta(pu.x, pu.y, pu.dir) === true && (await J.estado()).mapa === 'terraza_fu');
  await revisaMapa('terraza_fu');
  const amigos = ['grupo_felix', 'grupo_joseja', 'grupo_juan', 'grupo_gregor', 'grupo_villa', 'grupo_ra', 'grupo_alvarito', 'grupo_cis', 'grupo_alex'];
  for (const id of amigos) {
    const l = await J.habla(id);
    ok(`${id}: su frase y "habla con Fu"`, l && l.some((x) => /Habla con Fu/.test(x)), (l || []).join(' / ').slice(0, 90));
  }
  ok('Javi aún no está', !(await J.pos('grupo_javi')));
  // 3. Fu: empieza; un combate y salir de la terraza a mitad: se corta
  const venga = (t, ch) => 0;
  await J.habla('fu', { elige: venga }); await J.resuelve();
  ok('combate 1 jugado', J.combates === 1 && (await turno()) === 1, `${J.combates} ${await turno()}`);
  ok('entre combates vuelves a mandar', !(await J.estado()).busy && J.lineas.some((l) => /habla con Fu/i.test(l)));
  const sal = await T.ev(() => window.__AV.mapas.mapas.terraza_fu.puertas.find((q) => q.a));
  ok('sale de la terraza a mitad', await J.puerta(sal.x, sal.y, sal.dir) === true);
  ok('al salir se corta la tanda', (await turno()) == null);
  ok('y vuelve a entrar', await J.puerta(pu.x, pu.y, pu.dir) === true);
  // 4. otra vez desde el principio; guardar y recargar entre el 3 y el 4
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = window.__avMaxPs ? window.__avMaxPs(m) : m.ps; }); });
  await J.habla('fu', { elige: venga }); await J.resuelve();
  for (let n = 2; n <= 3; n++) { await J.habla('fu', { elige: venga }); await J.resuelve(); }
  ok('tres combates ganados', (await turno()) === 3, String(await turno()));
  const ps = await T.ev(() => window.__av.equipo.map((m) => m.ps).join(','));
  const e0 = await J.estado();
  ok('guardar entre dos combates', /guardad/i.test(await J.guardaYRecarga() || ''));
  const e1 = await J.estado();
  ok('al recargar sigue la tanda donde estaba', (await turno()) === 3, String(await turno()));
  ok('al recargar sigue en la terraza, en su sitio', e1.mapa === 'terraza_fu' && e1.x === e0.x && e1.y === e0.y, JSON.stringify([e0, e1]));
  ok('al recargar no se ha curado nadie', (await T.ev(() => window.__av.equipo.map((m) => m.ps).join(','))) === ps);
  // Fu pregunta si seguimos (y "Un momento" no hace nada)
  const lf = await J.habla('fu', { elige: (t, ch) => ch.length - 1 });
  ok('Fu: ¿seguimos? con el siguiente', (lf || []).some((l) => /Seguimos/.test(l) && /Gregor/.test(l)), (lf || []).join(' / '));
  ok('"Un momento" no empieza el combate', (await turno()) === 3 && !(await T.scenes()).includes('AvBattle'));
  await foto('r_grupo_seguimos');
  for (let n = 4; n <= 9; n++) { await J.habla('fu', { elige: venga }); await J.resuelve(); }
  ok('nueve ganados', (await turno()) === 9, String(await turno()) + ' ' + JSON.stringify(await J.estado()) + ' ' + J.lineas.slice(-6).join(' / '));
  ok('Fu no dice quién falta', !J.lineas.slice(-4).some((l) => /Javi/i.test(l)));
  // 5. Javi a las 23:30 y la sudadera
  await J.habla('fu', { elige: venga }); await J.resuelve();
  ok('las 23:30: llega Javi', J.lineas.some((l) => /23:30/.test(l)));
  ok('la cremà con otro texto', J.lineas.some((l) => /brindan/.test(l)));
  ok('la sudadera', await T.ev(() => !!window.__av.flags.sudadera));
  ok('Sala de la fama: Del grupo', await T.ev(() => (window.__av.fama || []).filter((e) => e.grupo).length === 1));
  ok('ya no hay tanda a medias', (await turno()) == null);
  // otra vez hoy: Fu dice que mañana; la sudadera no se da otra vez
  const n1 = (await objetos()).claves.filter((k) => k === 'sudadera').length;
  const lh = await J.habla('fu');
  ok('hoy ya está: Fu lo dice', (lh || []).some((l) => /Mañana más/.test(l)), (lh || []).join(' / '));
  ok('la sudadera no se da dos veces', n1 === 1 && (await T.ev(() => (window.__av.fama || []).filter((e) => e.grupo).length === 1)));
  ok('el grupo se ha ido a casa', !(await J.pos('grupo_felix')));
  // 6. de vuelta en Marxalenes, todo como estaba
  ok('sale a Marxalenes', await J.puerta(sal.x, sal.y, sal.dir) === true && (await J.estado()).mapa === 'marxalenes');
  const despues = await objetos();
  ok('no ha perdido objetos', Object.entries(antes.bolsa).every(([k, n]) => (despues.bolsa[k] || 0) >= n) && despues.equipo === antes.equipo, JSON.stringify([antes, despues]));
  ok('las revanchas siguen hechas', await T.ev((rev) => rev.every((k) => window.__av.flags['rev_' + k]), rev));
  await fin();
})();
