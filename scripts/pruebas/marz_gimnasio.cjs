// El gimnasio de Marz a oscuras (docs/aventura-gimnasios.md §1), jugado en el iPhone 13: entras sin ver más que tu
// casilla, la sombra de Marz aparece y desaparece con sus frases, las puertas de tramo no dejan pasar, y cada uno de los
// 3 entrenadores escondidos (que te retan al verte) agranda tu luz y enciende antorchas. A mitad: guardar y recargar
// (todo sigue) y "Reiniciar la sala" (a la entrada, con lo ganado). Con los 3, Marz espera arriba: se le gana y se
// enciende todo. Uso: node scripts/pruebas/marz_gimnasio.cjs
const { partida, DIR } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
let fallos = 0;
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'MAL  ') + n + (x ? '  ' + x : '')); if (!c) fallos++; };
(async () => {
  const T = await partida({ medallas: [], mapa: 'marxalenes', x: 24, y: 29, dir: 'up', vencidos: ['iaia'], gimnasio: 0 }, 14);
  const J = jugador(T);
  const p = T.p;
  const g = () => T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return { n: w.marzTramo(), dark: !!w.dark?.visible, sombra: !!w.sombraOn, frase: w.marzText?.visible ? w.marzText.text : '', marzOn: !!w.marzOn, antorchas: w.torches.filter((t) => t.img.texture.key.endsWith('_on')).length }; });
  await J.viaja('gimnasio');
  await J.resuelve();
  let s = await g();
  ok('a oscuras, sin entrenadores ganados, sin antorchas', s.dark && s.n === 0 && s.antorchas === 0, JSON.stringify(s));
  await p.screenshot({ path: DIR + 'marz_oscuro.png' });
  // la sombra de Marz aparece en unos segundos, con una frase; Marz no se deja hablar
  let vista = null;
  for (let i = 0; i < 80 && !vista; i++) { await p.waitForTimeout(100); const x = await g(); if (x.sombra && x.frase) vista = x; }
  ok('la sombra de Marz aparece con una frase', !!vista, vista?.frase);
  ok('Marz no está (no se le puede hablar todavía)', !(await g()).marzOn);
  await p.screenshot({ path: DIR + 'marz_sombra.png' });
  // la puerta del primer tramo no deja pasar
  const cerrada = await T.ev(() => window.__game.scene.getScene('AvWorld').solidAt(8, 16));
  ok('la puerta del tramo 1 está cerrada', cerrada);
  // hacia la puerta: el Fallero despistado te ve y te reta
  await J.anda(8, 17);
  await J.resuelve();
  s = await g();
  ok('1º entrenador ganado: más luz, antorchas y puerta abierta', s.n === 1 && s.antorchas > 0 && !(await T.ev(() => window.__game.scene.getScene('AvWorld').solidAt(8, 16))), JSON.stringify(s));
  await p.screenshot({ path: DIR + 'marz_medio.png' });
  // guardar y recargar a mitad
  await J.anda(8, 15);
  const pos = await J.estado();
  await J.guardaYRecarga();
  const pos2 = await J.estado();
  s = await g();
  ok('al recargar a mitad sigue igual (sitio y luz)', pos2.mapa === 'gimnasio' && pos2.x === pos.x && pos2.y === pos.y && s.n === 1, JSON.stringify([pos, pos2, s]));
  // Reiniciar la sala: a la entrada, con el entrenador ganado
  await T.k('Escape', 1, 600);
  ok('B abre la pausa de la sala', await T.ev(() => !!window.__game.scene.getScene('AvWorld').pausaSala?.isOpen));
  await T.k('ArrowDown', 1, 250); await T.k('Enter', 1, 500); await T.k('ArrowDown', 1, 250); await T.k('Enter', 1, 1200); await J.resuelve();
  for (let i = 0; i < 20 && !(await T.scenes()).startsWith('AvWorld'); i++) await p.waitForTimeout(200);
  await p.waitForTimeout(800);
  const e = await J.estado();
  ok('Reiniciar la sala: a la entrada, con lo ganado', e.x === 5 && e.y === 25 && (await g()).n === 1, JSON.stringify([e, await g()]));
  // los otros dos: la Fallera de cartón y el Ninot sin cabeza
  await J.anda(5, 11); await J.resuelve();
  ok('2º entrenador (Fallera de cartón)', (await g()).n === 2, JSON.stringify(await g()));
  await J.anda(6, 5); await J.resuelve();
  s = await g();
  ok('3º entrenador (Ninot sin cabeza): Marz se ve arriba', s.n === 3 && s.marzOn && !s.sombra, JSON.stringify(s));
  await p.screenshot({ path: DIR + 'marz_camino.png' });
  // Marz te espera: se le habla y se le gana
  await J.anda(6, 2); await J.mira(6, 1);
  await T.k('Enter', 1, 400);
  await J.resuelve();
  s = await g();
  const av = await T.ev(() => ({ m: window.__av.medallas, v: window.__av.vencidos }));
  ok('Marz ganado: Medalla Careta y el gimnasio encendido', av.m.includes('careta') && !s.dark, JSON.stringify([av, s]));
  await p.screenshot({ path: DIR + 'marz_encendido.png' });
  T.errs = T.errs.filter((x) => !/decode audio/.test(x));
  ok('sin errores', !T.errs.length, JSON.stringify(T.errs.slice(0, 3)));
  ok('sin problemas al jugar', !J.problemas.length, JSON.stringify(J.problemas));
  console.log(fallos ? `MARZ GIMNASIO FALLA (${fallos})` : 'MARZ GIMNASIO OK');
  process.exit(fallos ? 1 : 0);
})();
