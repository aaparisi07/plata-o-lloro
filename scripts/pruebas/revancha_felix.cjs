// De campeón, Félix ofrece revancha como los otros siete líderes (antes su charla de siempre la tapaba, y sin
// rev_felix nunca se abría el reto del grupo entero). node scripts/pruebas/revancha_felix.cjs con el preview en marcha.
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'] }, 80);
  const J = jugador(T);
  await T.ev(() => { window.__av.flags.campeon = true; window.__av.flags.felixDespierto = true; });
  await T.ir('gimnasio_felix', 7, 5, 'up');
  const lineas = await J.habla('felixLider', { elige: () => 0 });
  const esc = await T.scenes();
  const ok1 = lineas.some((l) => /revancha/i.test(l)) && J.combates > 0;
  console.log(ok1 ? 'OK    Félix ofrece revancha y hay combate' : 'FALLA Félix no ofrece revancha', JSON.stringify(lineas), esc);
  // si se pierde (un solo bicho contra seis), al centro: curado, de vuelta y otra vez
  for (let i = 0; i < 4 && !(await T.ev(() => window.__av.flags.rev_felix)); i++) {
    await T.ir('gimnasio_felix', 7, 5, 'up');
    await J.habla('felixLider', { elige: () => 0 });
  }
  const f = await T.ev(() => window.__av.flags.rev_felix);
  const ok2 = f === (await T.ev(() => new Date().toDateString()));
  console.log(ok2 ? 'OK    la revancha queda apuntada hoy' : 'FALLA rev_felix no se apunta', f);
  await T.ir('gimnasio_felix', 7, 5, 'up');
  const l2 = await J.habla('felixLider');
  const ok3 = !(await T.scenes()).includes('AvBattle') && (l2 || []).some((l) => /mañana/i.test(l));
  console.log(ok3 ? 'OK    hoy ya no hay otra' : 'FALLA vuelve a pelear hoy', JSON.stringify(l2));
  console.log(ok1 && ok2 && ok3 ? 'REVANCHA FELIX OK' : 'REVANCHA FELIX FALLA');
  await T.b.close(); process.exit(ok1 && ok2 && ok3 ? 0 : 1);
})();
