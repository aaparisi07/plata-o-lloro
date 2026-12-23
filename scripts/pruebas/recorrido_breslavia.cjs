// Repaso de la fase 11: Breslavia jugada de verdad (sin teletransportar), desde una partida de 5 medallas en Manises.
// Cada paso es una tecla. Mira NPCs que tapen el paso, cosas a menos de 2 del borde, puertas sin felpudo o flecha,
// diálogos que se repiten, objetos clave dados dos veces, guardar y recargar en el Rynek, y que al volver todo siga igual.
const { partida, DIR } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet'], mapa: 'aeropuerto', x: 7, y: 5, dir: 'up', plata: 2500 }, 50);
  const p = T.p, J = jugador(T);
  const { ok, fin, revisaMapa, foto, equipoFuerte, objetos } = comun(T, J, 'BRESLAVIA');
  await equipoFuerte(50);
  const antes = await objetos();
  // 1. el avión: la azafata de Manises
  await J.habla('azafata', { elige: (t, ch) => { const i = ch.findIndex((c) => /Breslavia/.test(c)); return i >= 0 ? i : 0; } });
  await J.resuelve();
  let e = await J.estado();
  ok('llega al Rynek', e.mapa === 'breslavia' && e.x === 19 && e.y === 29, JSON.stringify(e));
  ok('escena de llegada', J.lineas.some((l) => /Bienvenidos a Breslavia/.test(l)));
  await revisaMapa('breslavia');
  await foto('r_rynek');
  // 2. hablar con todo el grupo y la gente, dos veces
  const gente = ['alexBres', 'ireneBres', 'raBres', 'martaBres', 'erikaBres', 'alvaritoBres', 'juanBres', 'isaBres', 'villaBres', 'gregorBres', 'abueloBres', 'vecinaBres', 'periodicoBres', 'vinoBres', 'vinoBres2'];
  for (const id of gente) {
    const o0 = await objetos();
    const l1 = await J.habla(id); const o1 = await objetos();
    const l2 = await J.habla(id); const o2 = await objetos();
    ok(`${id} habla`, l1 && l1.length > 0, (l1 || []).join(' / ').slice(0, 90));
    ok(`${id}: la segunda vez no da nada otra vez`, JSON.stringify(o1) === JSON.stringify(o2), JSON.stringify([o0, o1, o2]).slice(0, 200));
    if (JSON.stringify(o0) !== JSON.stringify(o1)) console.log(`      ${id} da algo: ${JSON.stringify(o0)} → ${JSON.stringify(o1)}`);
  }
  ok('Alvarito ha dado las bolsas de vacío', await T.ev(() => !!window.__av.flags.bolsasVacio));
  ok('el abuelo ha dado los guantes', await T.ev(() => !!window.__av.flags.guantes));
  // 3. el mercadillo: comprar un chocolate con la cruceta
  const plata0 = await T.ev(() => window.__av.plata);
  const r = await J.habla('vendedoraBres', { overlay: async (s) => 'salir' });
  if ((await T.scenes()).includes('AvShop')) {
    await foto('r_mercadillo');
    const choc0 = await T.ev(() => window.__av.bolsa.chocolate_caliente || 0);
    await T.k('Enter', 1, 500); await J.resuelve({ overlay: async () => 'salir' });
    if ((await T.scenes()).includes('Dialog') || (await T.scenes()).includes('AvShop')) { await T.k('Enter', 1, 500); }
    await J.resuelve({ overlay: async () => 'salir' });
    const choc1 = await T.ev(() => window.__av.bolsa.chocolate_caliente || 0);
    ok('se compra en el mercadillo', choc1 > choc0 && (await T.ev(() => window.__av.plata)) < plata0, `${choc0}→${choc1}`);
    for (let i = 0; i < 5 && (await T.scenes()).includes('AvShop'); i++) await T.k('Escape', 1, 400);
    await J.resuelve();
  } else ok('se abre el mercadillo', false, r);
  // 4. el parque del río: la hierba nevada sin repelente
  await T.ev(() => { window.__av.flags.repelente = 0; });
  const c0 = J.combates;
  // arriba y abajo por la hierba hasta que salga algo (los encuentros son al azar)
  for (let i = 0; i < 6 && J.combates === c0; i++) { await J.anda(31 + (i % 2), 4); await J.anda(31 + (i % 2), 16); }
  ok('en el parque salen bichos y se pelea', J.combates > c0, `${J.combates - c0} combates`);
  await T.ev(() => { window.__av.flags.repelente = 99999; });
  // 5. los enanitos; a los 6, el Nanet de la guía; guardar y recargar a mitad
  const contar = () => T.ev(() => Object.keys(window.__av.flags).filter((k) => /^enano_\d+$/.test(k) && window.__av.flags[k]).length);
  for (let i = 1; i <= 12; i++) {
    const l = await J.habla('enano_' + i);
    ok(`enanito ${i}`, (l || []).some((x) => x.includes(`(${i}/12)`)), (l || []).join(' / ').slice(0, 80));
    if (i === 1) { const l2 = await J.habla('enano_1'); ok('el mismo enanito no cuenta dos veces', !(l2 || []).some((x) => /\(2\/12\)/.test(x)), (l2 || []).join(' / ')); }
    if (i === 6) {
      await J.habla('guiaBres');
      const nanets = () => T.ev(() => [...window.__av.equipo, ...window.__av.trastero].filter((m) => m.id === 'nanet').length);
      ok('a los 6, Nanet de regalo', (await nanets()) === 1);
      await J.habla('guiaBres');
      ok('el Nanet no se da dos veces', (await nanets()) === 1);
      // guardar y recargar en el Rynek
      const pos = await J.estado(), f0 = await T.ev(() => JSON.stringify(window.__av.flags)), o0 = await objetos();
      const g = await J.guardaYRecarga();
      const pos2 = await J.estado();
      ok('guardar en el Rynek', /guardad/i.test(g || ''), g);
      ok('al recargar sigue en el Rynek, en su sitio', pos2.mapa === 'breslavia' && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
      ok('al recargar no se pierde nada', f0 === (await T.ev(() => JSON.stringify(window.__av.flags))) && JSON.stringify(o0) === JSON.stringify(await objetos()));
      ok('al recargar el centro sigue siendo el de Breslavia', await T.ev(() => window.__av.centro.mapa === 'centro_breslavia'));
      ok('al recargar sigue nevando', await T.ev(() => (window.__game.scene.getScene('AvWorld').copos || []).length > 20));
    }
  }
  ok('12 enanitos contados', (await contar()) === 12, String(await contar()));
  // 6. la guía: combate de verdad, premio y secreto
  const pa0 = await T.ev(() => window.__av.bolsa.paella || 0), cb = J.combates;
  await J.habla('guiaBres');
  ok('la guía reta y se le gana', J.combates > cb && (await T.ev(() => window.__av.vencidos.includes('guia_breslavia'))));
  ok('dos Paellas y el secreto', (await T.ev(() => window.__av.bolsa.paella || 0)) === pa0 + 2 && (await T.ev(() => !!window.__av.flags.guiaSecreto)));
  const lg = await J.habla('guiaBres');
  ok('la guía no da otra vez las Paellas', (await T.ev(() => window.__av.bolsa.paella || 0)) === pa0 + 2, (lg || []).join(' / ').slice(0, 80));
  // 7. el Nan de Bronze (una vez)
  ok('el Nan de Bronze sale en el parque', !!(await J.pos('nanBronze')));
  const cn = J.combates;
  await J.habla('nanBronze');
  ok('el Nan de Bronze pelea', J.combates > cn);
  ok('y ya no está', !(await J.pos('nanBronze')));
  // 8. el centro de Breslavia: curarse
  ok('entra en el centro', await J.puerta(6, 29, 'up') === true);
  await revisaMapa('centro_breslavia');
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = 1; }); });
  await J.habla('enfermeraBres'); await J.resuelve();
  ok('la enfermera cura', await T.ev(() => window.__av.equipo.every((m) => m.ps > 1)));
  await J.puerta(5, 8, 'down') || await J.puerta(6, 8, 'down');
  e = await J.estado(); ok('sale del centro al Rynek', e.mapa === 'breslavia', JSON.stringify(e));
  // 9. la vuelta: la mochila con la cruceta
  const r9 = await J.puerta(19, 31, 'down');
  await J.resuelve({ overlay: async (s) => 'salir' });
  ok('sale la mochila', (await T.scenes()).includes('AvMochila'), await T.scenes());
  await comun.mochila(T, J, ok, foto);
  await J.resuelve();
  e = await J.estado();
  ok('vuelve a Manises', e.mapa === 'aeropuerto', JSON.stringify(e));
  ok('el centro vuelve a ser el de Valencia', await T.ev(() => window.__av.centro.mapa !== 'centro_breslavia'));
  const desp = await objetos();
  console.log('      objetos antes', JSON.stringify(antes), '\n      después', JSON.stringify(desp));
  ok('no ha perdido objetos de antes', Object.entries(antes.bolsa).every(([k, n]) => (desp.bolsa[k] || 0) >= n - (k === 'taronja' ? 99 : 0)));
  // otra vez a Breslavia: no repite el regalo de la guía ni el contador
  await fin();
})();
