// Parte C.2 y C.3: el carnet en sus 4 niveles (azul, bronce con 4 medallas, plata con 8, oro de campeón)
// y el diploma de la Bichodex que da la madre, que se vuelve a ver desde el carnet.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 20);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const M = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'];
  const carnet = async () => {
    await T.ev(() => { window.__cerr = false; const w = window.__game.scene.getScene('AvWorld'); w.scene.launch('AvCarnet', { onClose: () => { window.__cerr = true; } }); w.scene.bringToTop('AvCarnet'); });
    await p.waitForTimeout(600);
    return T.ev(() => window.__game.scene.getScene('AvCarnet').children.list.filter((o) => o.type === 'Image').map((o) => o.texture.key));
  };
  const cierra = async () => { await T.k('Escape', 1, 400); };
  for (const [nivel, n, campeon] of [['azul', 2, false], ['bronce', 4, false], ['plata', 8, false], ['oro', 8, true]]) {
    await T.ev(([n, campeon, M]) => { window.__av.medallas = M.slice(0, n); window.__av.flags.campeon = campeon; }, [n, campeon, M]);
    const ims = await carnet();
    ok(`carnet ${nivel} con ${n} medallas${campeon ? ' y campeón' : ''}`, ims.includes(`kit_carnet_${nivel}`), ims.filter((k) => k.startsWith('kit_carnet')).join());
    ok(`  retrato del prota${nivel === 'oro' ? ' (feliz)' : ''}`, ims.includes(nivel === 'oro' ? 'cara_prota_chico_feliz' : 'cara_prota_chico_neutral'));
    ok(`  ${n} medallas en los círculos`, ims.filter((k) => k.startsWith('medalla_')).length === n);
    await p.screenshot({ path: DIR + `carnet_${nivel}.png` });
    await cierra();
  }
  // compartir: el PNG lleva el carnet de oro
  // diploma: Bichodex completa → la madre
  await T.ev(() => { window.__av.capturados = window.__AV.bichos.bichos.map((b) => b.id); window.__av.vistos = [...window.__av.capturados]; });
  const casa = await T.ev(() => { const m = window.__AV.mapas.mapas.casa; const n = m.npcs.find((x) => x.id === 'mare'); return [n.x, n.y]; });
  await T.ir('casa', casa[0], casa[1] + 1, 'up');
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.talkTo(w.actors.find((a) => a.def?.id === 'mare')); });
  let dip = false;
  for (let i = 0; i < 30 && !dip; i++) { await T.k('Enter', 1, 400); dip = await T.ev(() => window.__game.scene.isActive('AvDiploma')); }
  ok('la madre da el diploma al completar la Bichodex', dip);
  await p.waitForTimeout(900);
  await p.screenshot({ path: DIR + 'diploma.png' });
  const textos = await T.ev(() => window.__game.scene.getScene('AvDiploma').children.list.filter((o) => o.type === 'Text').map((o) => o.text).join(' | '));
  const n = await T.ev(() => window.__AV.bichos.bichos.length);
  ok('el diploma lleva nombre, número de bichos y fecha', /PROTA/.test(textos) && textos.includes(`con ${n} bichos`) && /\d\d\/\d\d\/\d{4}/.test(textos), textos);
  await T.k('Escape', 1, 500); await T.skipDialog();
  ok('queda apuntado', await T.ev(() => window.__av.flags.diploma === true && !!window.__av.flags.diplomaFecha));
  // desde el carnet, ABAJO abre el diploma
  const ims = await carnet();
  await T.k('ArrowDown', 1, 700);
  ok('desde el carnet se vuelve a ver (abajo)', await T.ev(() => window.__game.scene.isActive('AvDiploma')));
  await T.k('Escape', 1, 400); await cierra();
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'CARNET FALLA' : 'CARNET OK'); process.exit(0);
})();
