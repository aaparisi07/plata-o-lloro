// QA final de Muse, bloque 1.3: la torre de Joseja con pulsaciones discretas. Sin los carritos, chocar con la escalera
// dice cuáles faltan (con pista) y Marc no dice «Sube despacito»; el objetivo de pausa cambia tras la nave y con cada
// carrito (0/3, 1/3...); con los tres, la escalera te sube junto a Joseja. Y en el kebab de Sam, tras comprar, se
// puede salir (antes te quedabas quieto junto al mostrador). node scripts/pruebas/joseja_torre.cjs
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
(async () => {
  const meds = ['careta', 'coixi', 'manega', 'xiulet'];
  const T = await partida({ medallas: meds, mapa: 'torrent', x: 15, y: 5, dir: 'down', gimnasio: 4, plata: 2000,
    vencidos: ['iaia', 'marz', 'felix', 'fredy2', 'fredy3', 'juan', 'ra', 'padre_torre', 'madre_torre'] }, 28);
  const J = jugador(T);
  const obj = () => T.ev(() => window.__game.scene.getScene('AvWorld').objCache?.o?.texto || '');
  const objetivo = async () => { await T.k('Escape', 1, 700); const t = await T.ev(() => { const s = window.__game.scene.getScene('AvPause'); return s?.sys.isActive() ? s.children.list.filter((c) => c.type === 'Text').map((c) => c.text).join(' | ') : ''; }); await T.k('Escape', 1, 500); return t; };
  let o = await objetivo();
  ok('antes de la nave: «Ve a Torrent: Joseja y la nave»', /nave del Team Visto/.test(o), o);
  await T.ev(() => { window.__av.flags.javiNave = true; });
  o = await objetivo();
  ok('tras la nave, el objetivo pide los carritos (0/3)', /carritos de Joseja.*0\/3/.test(o.replace(/\n/g, ' ')), o);
  // la Ruta 7 está cerrada hasta la 5ª medalla, con un vecino que dice por qué
  await T.ir('torrent', 15, 35, 'down');
  const a7 = J.lineas.length;
  await J.paso('down'); await J.paso('down'); await J.paso('down');
  await J.resuelve();
  const t7 = J.lineas.slice(a7).join(' ');
  ok('Ruta 7 cerrada con 4 medallas, con el motivo', (await J.estado()).mapa === 'torrent' && /Ruta 7/.test(t7) && /5 medallas/.test(t7), JSON.stringify([await J.estado(), t7]));
  // en la torre: Marc y la escalera
  await T.ir('torre_joseja', 9, 13, 'up');
  let l = await J.habla('padre_torre');
  ok('Marc no dice «Sube despacito» mientras faltan carritos', l && !l.join(' ').includes('Sube despacito') && /carrito/.test(l.join(' ')), JSON.stringify(l));
  await J.anda(10, 17);
  const antes = J.lineas.length;
  await J.paso('up'); // una pulsación contra la escalera
  await J.resuelve();
  l = J.lineas.slice(antes).join(' ');
  ok('chocar con la escalera sin carritos: «Joseja no baja…» con las 3 pistas', /Joseja no baja hasta que le encuentres el carrito/.test(l) && /torre/.test(l) && /kebab/.test(l) && /parque/.test(l), l);
  ok('y sigues pudiendo moverte', !(await J.estado()).busy);
  // los carritos, uno a uno (el objetivo cuenta)
  await T.ir('torrent', 8, 28, 'up');
  await J.habla('carritoTorre');
  o = await objetivo();
  ok('con 1 carrito el objetivo dice 1/3', /1\/3/.test(o), o);
  ok('la flecha apunta al siguiente (el kebab)', /KEBAB/i.test(await obj()), await obj());
  await T.ir('kebab_sam', 5, 6, 'up');
  await J.habla('carritoKebab');
  o = await objetivo();
  ok('con 2 carritos el objetivo dice 2/3', /2\/3/.test(o), o);
  // el kebab de Sam: comprar y salir andando
  await J.habla('sam', { eligeCombate: () => 0 });
  const e0 = await J.estado();
  ok('tras comprar el kebab no te quedas quieto', !e0.busy && (await T.ev(() => (window.__av.bolsa.kebab || 0))) >= 1, JSON.stringify(e0));
  const salir = await J.anda(5, 7);
  ok('desde el mostrador se baja hasta la puerta', salir === true, JSON.stringify(await J.estado()));
  await T.ir('torrent', 23, 23, 'up');
  await J.habla('carritoParque');
  await J.resuelve();
  ok('con los 3, aparece Joseja (josejaVisto)', await T.ev(() => !!window.__av.flags.josejaVisto));
  o = await objetivo();
  ok('el objetivo pasa a subir a la torre', /Sube a la torre/.test(o), o);
  await T.ir('torre_joseja', 9, 13, 'up');
  l = await J.habla('padre_torre');
  ok('ahora Marc sí dice «Sube despacito»', l && l.join(' ').includes('Sube despacito'), JSON.stringify(l));
  await J.anda(10, 17);
  await J.paso('up');
  await J.resuelve();
  await T.p.waitForTimeout(600);
  const e = await J.estado();
  ok('la escalera te sube junto a Joseja', e.x === 6 && e.y === 4 && e.dir === 'up', JSON.stringify(e));
  await T.k('Enter', 1, 600);
  let pelea = false;
  for (let i = 0; i < 30 && !pelea; i++) { if ((await T.scenes()).includes('AvBattle')) pelea = true; else { await T.k('Enter', 1, 300); } }
  ok('y con A empieza el combate contra Joseja', pelea);
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  if (J.problemas.length) console.log('problemas:', J.problemas);
  console.log(fallos.length ? `JOSEJA TORRE: ${fallos.length} FALLOS` : 'JOSEJA TORRE OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
