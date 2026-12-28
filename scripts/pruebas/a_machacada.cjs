// QA final de Muse, bloque 1.1: machacar A en combate no elige nada. Con pulsaciones discretas (como jugó Muse):
// 30 A seguidas a 60 ms tras el último mensaje no eligen LUCHAR ni un ataque ni un bicho; el menú empieza cada turno
// en LUCHAR, y la lista de ataques no recuerda uno sin PP. node scripts/pruebas/a_machacada.cjs
const { partida } = require('./lib.cjs');
const fallos = [];
const ok = (m, c, x = '') => { console.log(c ? 'OK   ' : 'FALLA', m, c ? '' : x); if (!c) fallos.push(m); };
(async () => {
  const T = await partida({ mapa: 'ruta4', x: 30, y: 12, dir: 'left' }, 30);
  const B = () => T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b?.sys.isActive() ? { mode: b.mode, sel: b.sel, msel: b.msel, busy: b.busy, msg: !!b.msgDone, turnos: window.__turnos || 0, esc: window.__game.scene.getScenes(true).map((s) => s.scene.key).join(',') } : null; });
  const machaca = (n = 30) => T.k('Enter', n, 10, false); // 50 ms abajo + 10 ms: una A cada 60 ms
  const empieza = async (rival) => {
    await T.ev((r) => { const w = window.__game.scene.getScene('AvWorld'); w.busy = false; w.battle({ tipo: 'salvaje', rival: [window.__avCrear(r, 20)] }); }, rival);
    for (let i = 0; i < 40 && !(await B()); i++) await T.p.waitForTimeout(150);
    await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); const d = b.doTurn.bind(b); window.__turnos = 0; b.doTurn = (a) => { window.__turnos++; return d(a); }; });
  };
  // espera a que salga el menú (sin pulsar nada: los textos pasan solos)
  const alMenu = async () => { for (let i = 0; i < 120; i++) { const b = await B(); if (b && b.mode === 'root' && !b.busy && !b.msg) return b; if (b?.msg) await T.k('Enter', 1, 450); else await T.p.waitForTimeout(150); } return B(); };
  await empieza('garrofo');
  // 1. desde el primer texto, machacando hasta pasado el menú
  await machaca(30);
  await T.p.waitForTimeout(100);
  let b = await B();
  ok('machacar A 30 veces (60 ms) desde los textos del principio no elige nada', b && b.turnos === 0 && ['root', 'play'].includes(b.mode) && !b.esc.includes('AvParty') && !b.esc.includes('AvBag'), JSON.stringify(b));
  b = await alMenu();
  ok('el menú empieza en LUCHAR', b.sel === 0, JSON.stringify(b));
  // 2. en el menú, 30 A machacadas: nada
  await machaca(30);
  b = await B();
  ok('en el menú, 30 A a 60 ms no eligen LUCHAR', b.mode === 'root' && b.turnos === 0, JSON.stringify(b));
  // una A tranquila (tras soltarla 400 ms) sí: abre los ataques
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 300);
  b = await B();
  ok('una A tras soltarla 400 ms abre los ataques', b.mode === 'moves', JSON.stringify(b));
  await machaca(30);
  b = await B();
  ok('en la lista de ataques, 30 A a 60 ms no eligen ataque', b.mode === 'moves' && b.turnos === 0, JSON.stringify(b));
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 300);
  b = await B();
  ok('una A tranquila elige el ataque', b.turnos === 1, JSON.stringify(b));
  // 3. tras el turno, machacar A para pasar sus textos y seguir 30 veces: un solo turno, menú en LUCHAR
  await T.ev(() => { window.__game.scene.getScene('AvBattle').sel = 3; }); // como si el cursor se hubiera quedado en HUIR
  await machaca(60);
  b = await B();
  ok('pasar los textos del turno machacando A no hace otro turno', b && b.turnos === 1, JSON.stringify(b));
  b = await alMenu();
  ok('el turno siguiente vuelve a empezar en LUCHAR', b && b.sel === 0, JSON.stringify(b));
  // 4. la lista de ataques nunca recuerda uno sin PP
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); b.msel = 0; b.b.f.yo.m.ataques[0].pp = 0; });
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 300);
  b = await B();
  ok('la lista de ataques no empieza en uno sin PP', b.mode === 'moves' && b.msel !== 0, JSON.stringify(b));
  await T.k('Escape', 1, 300);
  // 5. la lista de bichos (BICHOS): 30 A machacadas no eligen; empieza en uno que puede salir
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); b.sel = 2; b.drawRoot(); });
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 10, false); // y se sigue machacando sin parar
  await machaca(30);
  b = await B();
  const p = await T.ev(() => { const s = window.__game.scene.getScene('AvParty'); return s?.sys.isActive() ? { sel: s.sel, vivo: window.__av.equipo[s.sel].ps > 0, actual: s.d.actual } : null; });
  ok('BICHOS abre la lista, con el cursor en uno que puede salir', p && p.vivo && p.sel !== p.actual, JSON.stringify(p));
  ok('en la lista de bichos, 30 A a 60 ms no cambian de bicho', b.turnos === 1 && b.esc.includes('AvParty'), JSON.stringify(b));
  await T.k('Escape', 1, 400);
  b = await B();
  ok('B (Esc) vuelve de BICHOS al combate', b && !b.esc.includes('AvParty') && b.mode === 'root', JSON.stringify(b));
  // y de la MOCHILA
  await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); b.sel = 1; b.drawRoot(); });
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 500);
  const enBag = (await B()).esc.includes('AvBag');
  await T.k('Escape', 1, 500);
  b = await B();
  ok('B (Esc) vuelve de la MOCHILA al combate', enBag && !b.esc.includes('AvBag') && b.mode === 'root', JSON.stringify([enBag, b]));
  ok('sin errores', T.errs.length === 0, T.errs.slice(0, 3).join(' | '));
  console.log(fallos.length ? `A MACHACADA: ${fallos.length} FALLOS` : 'A MACHACADA OK');
  await T.b.close();
  process.exit(fallos.length ? 1 : 0);
})();
