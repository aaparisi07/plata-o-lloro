// Perder contra un legendario no lo gasta: sigue en su sitio, y el siguiente combate salvaje que ganes (o captures)
// ya no cuenta como si fuera el legendario ("se ha ido" / "capturado" sin tenerlo).
// node scripts/pruebas/legendario_derrota.cjs con el preview en marcha.
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'] }, 5);
  const J = jugador(T);
  let bien = true;
  const ok = (t, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + t, x); bien = bien && c; };
  await T.ev(() => Object.assign(window.__av.flags, { campeon: true, javiMicalet: true, micaletLibre: true }));
  // 1. contra el Micalet (nv 55) con un bicho de nivel 5: se pierde
  await T.ir('micalet3', 7, 7, 'up');
  await J.habla('leg_micalet');
  ok('se pierde contra el Micalet (al centro)', (await J.estado()).mapa !== 'micalet3', JSON.stringify(await J.estado()));
  ok('el Micalet no queda gastado', (await T.ev(() => window.__av.flags.leg_micalet)) == null, String(await T.ev(() => window.__av.flags.leg_micalet)));
  ok('no queda un combate de legendario pendiente', !(await T.ev(() => window.__av.flags.legPend)));
  // 2. un salvaje cualquiera que ganas
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.nivel = 60; }); });
  await T.ev(() => { window.__game.scene.getScene('AvWorld').battle({ tipo: 'salvaje', rival: [window.__avCrear('granoteta', 3)] }); });
  for (let i = 0; i < 20 && !(await T.scenes()).includes('AvBattle'); i++) await T.p.waitForTimeout(200);
  await J.resuelve();
  ok('tras ganar a otro salvaje, el Micalet sigue sin gastar', (await T.ev(() => window.__av.flags.leg_micalet)) == null, String(await T.ev(() => window.__av.flags.leg_micalet)));
  // 3. y sigue en el campanario
  await T.ir('micalet3', 7, 7, 'up');
  const esta = await T.ev(() => window.__game.scene.getScene('AvWorld').actors.some((a) => a.def?.id === 'leg_micalet' && a.sprite?.visible !== false));
  ok('el Micalet sigue en el campanario', esta);
  console.log(bien ? 'LEGENDARIO DERROTA OK' : 'LEGENDARIO DERROTA FALLA');
  await T.b.close(); process.exit(bien ? 0 : 1);
})();
