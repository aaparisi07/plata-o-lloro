// Repaso general, tramo 1b: la cueva de la Ruta 3 (la roca y el agujero), Paterna, el camarero del bar (el Cremaet) y
// el gimnasio de Félix (el sofá, las alfombras que duermen, guardar y recargar a mitad), jugado desde la partida que
// deja recorrido_acto1.cjs (partidas/acto1a.json). Guarda en partidas/acto1.json, de donde sale recorrido_acto2.cjs.
// Uso: node scripts/pruebas/recorrido_acto1b.cjs
const path = require('path');
const { jugador } = require('./jugar.cjs');
const comun = require('./recorrido_comun.cjs');
(async () => {
  const T = await comun.desde('acto1a');
  const J = jugador(T);
  const { ok, fin, revisaMapa, foto, subeNivel, objetos, vistos, guardaAqui } = comun(T, J, 'ACTO 1b');
  const luego = new Set(['gimnasio_felix']);
  const llega = async (m) => { if (!vistos.has(m) && !luego.has(m)) { vistos.add(m); await revisaMapa(m); } };
  const revisaLuego = async (m) => { luego.delete(m); vistos.add(m); await revisaMapa(m); };
  const viaja = (m, o = {}) => J.viaja(m, { alLlegar: llega, ...o });
  const vencidos = () => T.ev(() => [...window.__av.vencidos]);
  const e = await J.estado();
  ok('se empieza donde acabó el tramo 1', ['ruta3', 'burjassot'].includes(e.mapa) && (await vencidos()).includes('fredy3'), JSON.stringify(e));
  // 9. la cueva (opcional): la roca, el agujero y el estudiante dormido
  await viaja('cueva1');
  // la roca: desde abajo, tres empujones hacia arriba, y por el hueco al agujero
  await J.anda(2, 6);
  const rocaY = () => T.ev(() => window.__game.scene.getScene('AvWorld').actors.find((a) => a.kind === 'roca')?.y);
  for (let i = 0; i < 10 && (await rocaY()) > 2; i++) await J.paso('up');
  ok('cueva: la roca se empuja', await T.ev(() => { const r = window.__game.scene.getScene('AvWorld').actors.find((a) => a.kind === 'roca'); return !!r && r.y === 2; }), String(await rocaY()));
  await J.anda(3, 3); await J.paso('right'); await J.resuelve(); // y al agujero
  if ((await J.estado()).mapa === 'cueva2') await llega('cueva2');
  ok('por el agujero de la cueva se baja a la cueva de abajo', (await J.estado()).mapa === 'cueva2');
  await viaja('cueva1'); await viaja('ruta3');
  ok('y se vuelve a la Ruta 3', (await J.estado()).mapa === 'ruta3');
  // 10. Paterna: el camarero del bar (el Cremaet) y Félix
  await viaja('bar_paterna');
  await J.habla('camarero');
  ok('el camarero da el Cremaet al ganarle', await T.ev(() => !!window.__av.flags.cremaetFelix), JSON.stringify(await vencidos()));
  const cb1 = J.combates; await J.habla('camarero');
  ok('el camarero no vuelve a pelear ni a dar el Cremaet', J.combates === cb1);
  await J.cura('centro_paterna', { alLlegar: llega });
  await viaja('gimnasio_felix');
  await J.habla('felixSofa');
  ok('el Cremaet despierta a Félix', await T.ev(() => !!window.__av.flags.felixDespierto));
  await revisaLuego('gimnasio_felix');
  ok('Félix se va del sofá al fondo', !(await J.pos('felixSofa')) && !!(await J.pos('felixLider')));
  // el gimnasio: andar sin pararse en las alfombras (y si te duermes o te sienta un sofá, otra vez desde la entrada)
  let dormidas = 0;
  for (let i = 0; i < 6 && !(await vencidos()).includes('felix'); i++) {
    const e0 = J.lineas.length;
    await J.habla('felixLider');
    if (J.lineas.slice(e0).some((l) => /frito|dormid/i.test(l))) dormidas++;
    if (i === 0 && !(await vencidos()).includes('felix')) {
      const pos = await J.estado(); await J.guardaYRecarga(); const pos2 = await J.estado();
      ok('gimnasio de Félix: guardar y recargar a mitad', pos2.mapa === 'gimnasio_felix' && pos2.x === pos.x && pos2.y === pos.y, JSON.stringify([pos, pos2]));
    }
  }
  console.log(`      (te has dormido ${dormidas} veces)`);
  ok('se le gana a Félix: Medalla Coixí y la Valenbisi', await T.ev(() => window.__av.medallas.includes('coixi') && !!window.__av.flags.valenbisi), JSON.stringify(await vencidos()));
  const lfx = await J.habla('felixLider');
  ok('Félix ya ganado no repite el premio', (lfx || []).length > 0 && (await T.ev(() => window.__av.medallas.filter((m) => m === 'coixi').length)) === 1);
  await viaja('paterna');
  await guardaAqui(path.join(__dirname, 'partidas/acto1.json'));
  await foto('a1_fin');
  if (J.log.length) console.log('      ' + J.log.filter((l) => /derrota/.test(l)).join('\n      '));
  await fin();
})();
