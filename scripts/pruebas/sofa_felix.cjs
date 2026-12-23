// Sofá-trampa del gimnasio de Félix: te sientas, pierdes 2 s y al levantarte tienes margen para seguir andando (antes te mandaba a la entrada siempre).
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ flags: { inicial: true, fredyEligio: 'anguileta', fredy1: true, bitxodex: true, tupper: true, cremaetFelix: true, felixDespierto: true, repelente: 99999 },
    vencidos: ['iaia', 'marz', 'dormido_gym', 'pijama_gym'], medallas: ['careta'], gimnasio: 1 }, 20);
  await T.ir('gimnasio_felix', 3, 12, 'right'); await T.p.waitForTimeout(400);
  const pos = () => T.ev(() => [window.__av.x, window.__av.y]);
  await T.k('ArrowRight'); await T.p.waitForTimeout(500);              // pisa el sofá-trampa (4,12)
  const sentado = (await T.scenes()).includes('Dialog');
  await T.p.screenshot({ path: DIR + 'sofa_felix.png' });
  await T.skipDialog(); await T.p.waitForTimeout(2300);                 // los 2 s sentado
  const trasSentarse = await pos();
  await T.p.waitForTimeout(600);                                         // un respiro para reaccionar
  for (let i = 0; i < 7; i++) { await T.k('ArrowRight', 1, 60); }        // sigue (pisa el 2º sofá y cruza)
  await T.skipDialog(); await T.p.waitForTimeout(2300);
  for (let i = 0; i < 4; i++) { await T.k('ArrowRight', 1, 60); }
  await T.p.waitForTimeout(300);
  const fin = await pos();
  const ok = sentado && trasSentarse[1] === 12 && fin[1] === 12 && fin[0] >= 9;
  console.log(JSON.stringify({ sentado, trasSentarse, fin }));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(ok && !T.errs.length ? 'SOFA OK' : 'SOFA FALLA'); process.exit(0);
})();
