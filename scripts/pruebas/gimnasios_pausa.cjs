// Repaso general (docs/aventura-repaso-general.md): en los 8 gimnasios, mientras no le hayas ganado al líder, B abre
// la pausa de la sala (Seguir / Reiniciar la sala / Abrir el móvil), como en el talaiot; "Reiniciar la sala" pide
// confirmación y te deja en la entrada (las pasarelas de Gregor, como al principio; lo ya abierto se queda). Ganado el
// líder, B vuelve a abrir el móvil. Y lo del puzle (tramos de Marz, puertas de Juan y Villa, palancas de Gregor) se
// guarda: al recargar sigue igual. Uso: node scripts/pruebas/gimnasios_pausa.cjs
const { partida, DIR } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
let fallos = 0;
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'MAL  ') + n + (x && !c ? '  ' + x : '')); if (!c) fallos++; };
const GYMS = [
  ['gimnasio', 'marz', { vencer: ['faller'] }, (av) => av.vencidos.includes('faller') && !av.vencidos.includes('fallera')],
  ['gimnasio_felix', 'felix', {}, null],
  ['gimnasio_juan', 'juan', { flags: { juan_p1: true } }, (av) => !!av.flags.juan_p1 && !av.flags.juan_p2],
  ['gimnasio_ra', 'ra', {}, null],
  ['torre_joseja', 'joseja', {}, null],
  ['gimnasio_gregor', 'gregor', { flags: { canaVieja: true, gregorCaseta: true, gregorPal: [1, 2, 3] } }, (av) => JSON.stringify(av.flags.gregorPal)],
  ['gimnasio_villa', 'villa', { flags: { villaPuerta1: true } }, (av) => !!av.flags.villaPuerta1 && !av.flags.villaPuerta2],
  ['gimnasio_alvarito', 'alvarito', {}, null],
];
(async () => {
  const T = await partida({ medallas: [] }, 60);
  const J = jugador(T);
  const pausa = () => T.ev(() => ({ sala: !!window.__game.scene.getScene('AvWorld').pausaSala?.isOpen, movil: window.__game.scene.isActive('AvPause') }));
  for (const [mapa, lider, estado, mira] of GYMS) {
    const ini = await T.ev((m) => window.__AV.mapas.mapas[m].inicio, mapa);
    await T.ev(([lider, estado]) => {
      const av = window.__av;
      av.vencidos = av.vencidos.filter((v) => v !== lider);
      av.flags.felixDespierto = true; av.flags.gregorLlave = true;
      if (estado.gimnasio != null) av.gimnasio = estado.gimnasio;
      for (const v of estado.vencer || []) if (!av.vencidos.includes(v)) av.vencidos.push(v);
      Object.assign(av.flags, JSON.parse(JSON.stringify(estado.flags || {})));
    }, [lider, estado]);
    await T.ir(mapa, ini[0], ini[1], 'up');
    await J.resuelve();
    // un paso adentro (o lo que se pueda) y B
    await T.k('ArrowUp', 1, 400); await J.resuelve();
    const e1 = await J.estado();
    // guardar a mitad del puzle y recargar: el estado sigue
    if (mira) {
      const antes = await T.ev(`(${mira})(window.__av)`);
      await J.guardaYRecarga();
      const e2 = await J.estado();
      const desp = await T.ev(`(${mira})(window.__av)`);
      ok(`${mapa}: al recargar el puzle sigue igual`, JSON.stringify(antes) === JSON.stringify(desp) && e2.mapa === mapa && e2.x === e1.x && e2.y === e1.y, JSON.stringify([antes, desp, e1, e2]));
    }
    await T.k('Escape', 1, 500);
    let pz = await pausa();
    ok(`${mapa}: B abre la pausa de la sala (no el móvil)`, pz.sala && !pz.movil, JSON.stringify(pz));
    if (mapa === 'gimnasio_gregor') await T.p.screenshot({ path: DIR + 'gym_pausa.png' });
    // Reiniciar la sala → ¿seguro? → No: sigue todo igual
    await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400);
    await T.k('Enter', 1, 600);
    pz = await pausa();
    const e3 = await J.estado();
    ok(`${mapa}: "No" no reinicia`, !pz.sala && e3.x === e1.x && e3.y === e1.y, JSON.stringify([pz, e3]));
    // y ahora sí
    await T.k('Escape', 1, 500); await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 400);
    if (mapa === 'gimnasio_gregor') await T.p.screenshot({ path: DIR + 'gym_seguro.png' });
    await T.k('ArrowDown', 1, 200); await T.k('Enter', 1, 1200);
    await J.resuelve();
    const e4 = await J.estado();
    ok(`${mapa}: reiniciar te deja en la entrada`, e4.mapa === mapa && e4.x === ini[0] && e4.y === ini[1] && !(await pausa()).sala, JSON.stringify(e4));
    if (mapa === 'gimnasio_gregor') {
      const pal = await T.ev(() => JSON.stringify(window.__av.flags.gregorPal));
      const inicio = await T.ev(() => JSON.stringify(window.__gimnasios?.gregor?.inicio ?? null));
      ok('gregor: las pasarelas vuelven como al principio', pal !== '[1,2,3]', pal + ' ' + inicio);
    }
    if (mira && mapa !== 'gimnasio_gregor') {
      const desp = await T.ev(`(${mira})(window.__av)`);
      ok(`${mapa}: lo ya conseguido se queda al reiniciar`, desp === true || desp === 1, JSON.stringify(desp));
    }
    // desde la pausa se abre el móvil
    await T.k('Escape', 1, 500); await T.k('ArrowDown', 2, 200); await T.k('Enter', 1, 900);
    ok(`${mapa}: desde la pausa se abre el móvil`, (await pausa()).movil);
    await T.k('Escape', 1, 600);
    // ganado el líder, B es el móvil
    await T.ev((l) => { window.__av.vencidos.push(l); }, lider);
    await T.k('Escape', 1, 600);
    pz = await pausa();
    ok(`${mapa}: con el líder ganado, B abre el móvil`, pz.movil && !pz.sala, JSON.stringify(pz));
    await T.k('Escape', 1, 600);
  }
  ok('sin errores en la consola', !T.errs.length, T.errs.join(' | '));
  ok('sin problemas del jugador', !J.problemas.length, J.problemas.join(' | '));
  console.log(fallos ? `GIMNASIOS PAUSA FALLA (${fallos})` : 'GIMNASIOS PAUSA OK');
  await T.b.close();
})();
