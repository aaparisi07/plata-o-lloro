// Bug 8: al subir de nivel la barra de exp se llena hasta el final, se vacía y se vuelve a llenar con lo que sobra
// (también si sube varios niveles de golpe). Mira la barra cada 16 ms durante el combate.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 30);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  for (const [nivel, rival, nr] of [[8, 'gatet', 40], [20, 'gatet', 70]]) {
    await T.ev(([nivel, rival, nr]) => {
      const crear = window.__avCrear, w = window.__game.scene.getScene('AvWorld');
      const m = crear('brasilla', nivel); m.ataques = [{ id: 'placaje', pp: 30 }]; m.ps = 9999;
      window.__av.equipo = [m];
      const r = crear(rival, nr); r.ps = 1; r.ataques = [{ id: 'gruñido', pp: 30 }];
      w.battle({ tipo: 'entrenador', rival: [r], entrenador: { id: 'prueba_exp', nombre: 'Prueba', sprite: 'runner_m' } });
    }, [nivel, rival, nr]);
    for (let i = 0; i < 60; i++) { const m = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b && b.mode === 'root' && !b.busy; }); if (m) break; await T.k('Enter', 1, 250); }
    const n0 = await T.ev(() => window.__av.equipo[0].nivel);
    await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); window.__muestras = []; window.__iv = setInterval(() => window.__muestras.push([b.shown.exp, b.meLv.text]), 16); });
    await T.k('Enter', 1, 400); await T.k('Enter', 1, 400);
    for (let i = 0; i < 80; i++) { const fin = await T.ev(() => !window.__game.scene.isActive('AvBattle')); if (fin) break; await T.k('Enter', 1, 250); }
    const M = await T.ev(() => { clearInterval(window.__iv); return window.__muestras; });
    const n1 = await T.ev(() => window.__av.equipo[0].nivel);
    let atras = 0, vaciados = 0, llenoAntes = true, niveles = [];
    for (let i = 1; i < M.length; i++) {
      const [a, la] = M[i - 1], [b, lb] = M[i];
      if (lb !== la) niveles.push(lb);
      if (b < a - 1e-6) { if (b === 0) { vaciados++; if (a < 0.999) llenoAntes = false; } else atras++; }
    }
    ok(`de nivel ${n0} a ${n1}: la barra nunca va hacia atrás`, atras === 0, `${atras} retrocesos`);
    ok(`de nivel ${n0} a ${n1}: se vacía una vez por nivel subido`, vaciados === n1 - n0, `${vaciados} vaciados`);
    ok(`de nivel ${n0} a ${n1}: se llena del todo antes de vaciarse`, llenoAntes);
    ok(`de nivel ${n0} a ${n1}: el nivel del panel sube de uno en uno`, niveles.length === n1 - n0, niveles.join(' '));
  }
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BUG8 FALLA' : 'BUG8 OK'); process.exit(0);
})();
