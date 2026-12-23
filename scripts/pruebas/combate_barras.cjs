// Bugs 4 y 5 en la pantalla de combate: la barra de PS baja con la quemadura/veneno (después del golpe)
// y el icono de dormido no sale antes de que tu bicho ataque si te duermen después en el mismo turno.
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 30);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const combate = async (yo, rival, prep) => {
    await T.ev(([yo, rival, prep]) => {
      const crear = window.__avCrear, w = window.__game.scene.getScene('AvWorld');
      const m = crear(yo[0], yo[1]); m.ataques = yo[2].map((id) => ({ id, pp: 30 })); if (prep.estado) m.estado = prep.estado;
      window.__av.equipo = [m];
      const r = crear(rival[0], rival[1]); r.ataques = rival[2].map((id) => ({ id, pp: 30 }));
      window.__log = [];
      w.battle({ tipo: 'salvaje', rival: [r] });
    }, [yo, rival, prep]);
    for (let i = 0; i < 60; i++) { const m = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b && b.mode === 'root' && !b.busy; }); if (m) break; await T.k('Enter', 1, 250); }
    await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); const ev0 = b.event.bind(b); b.event = async (e) => { await ev0(e); window.__log.push({ t: e.t, k: e.k, lado: e.lado, yo: Math.round(b.shown.yo), st: b.stDe('yo') }); }; });
  };
  const atacar = async () => { await T.k('Enter', 1, 400); await T.k('Enter', 1, 400); for (let i = 0; i < 40; i++) { const r = await T.ev(() => window.__game.scene.getScene('AvBattle')?.mode === 'root' && !window.__game.scene.getScene('AvBattle').busy); if (r) break; await T.k('Enter', 1, 300); } };
  const fuera = async () => { await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); b.b.fin = 'huida'; b.mode = 'fin'; b.end(); }); await p.waitForTimeout(1500); await T.skipDialog(); };
  // 5. quemado y veneno: golpe del rival y luego el daño del estado
  for (const st of ['quemado', 'envenenado']) {
    await combate(['petardet', 20, ['gruñido']], ['gatet', 30, ['placaje']], { estado: st });
    await atacar();
    const L = await T.ev(() => window.__log);
    const golpe = L.find((e) => e.t === 'dano' && e.lado === 'yo' && !e.k), q = L.find((e) => e.t === 'dano' && e.lado === 'yo' && e.k);
    const real = await T.ev(() => window.__av.equipo[0].ps);
    ok(`5 ${st}: la barra baja con el golpe y otra vez con el ${st}`, golpe && q && golpe.yo > q.yo && q.yo === real, golpe && q ? `${golpe.yo} → ${q.yo} (PS ${real})` : JSON.stringify(L));
    if (st === 'quemado') await p.screenshot({ path: DIR + 'quemadura.png' });
    await fuera();
  }
  // 4. te duermen después de atacar (tú eres más rápido): al atacar aún no sale el icono de dormido
  let probado = false;
  for (let i = 0; i < 6 && !probado; i++) {
    await combate(['petardet', 40, ['gruñido']], ['granoteta', 12, ['somnifero']], {});
    await atacar();
    const L = await T.ev(() => window.__log);
    const usa = L.find((e) => e.t === 'usa' && e.lado === 'yo'), duerme = L.findIndex((e) => e.t === 'estado' && e.k === 'dormido');
    if (duerme >= 0 && usa && L.indexOf(usa) < duerme) { probado = true; ok('4 icono de dormido: no sale antes de que ataques', usa.st == null, 'icono al atacar: ' + usa.st); ok('4 icono de dormido: sale cuando te duermen', L[duerme].st === 'dormido'); }
    await fuera();
  }
  ok('4 se ha podido probar (el Somnífero ha acertado)', probado);
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BUG4-5 FALLA' : 'BUG4-5 OK'); process.exit(0);
})();
