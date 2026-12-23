// Fase 11: el viaje a Baleares entero en el iPhone 13. Taquilla del puerto → escena → Palma → el piso de Fran y Sara
// (sofá) → el llaüt a Menorca → el talaiot (las dos salas, con el camino del resolvedor) → Sargantanot → el llaüt a
// Ibiza → la noche entera en 4 tramos (cala, Pingüino Beach, L'Oblit, amanecer) → Palma → València → la madre.
const { execSync } = require('child_process');
const { partida, DIR } = require('./lib.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro'], vencidos: ['iaia', 'marz', 'felix', 'fredy2', 'fredy3', 'villa'], mapa: 'puerto', x: 7, y: 5, dir: 'up' }, 42);
  const p = T.p;
  let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + x); if (!c) fallos++; };
  const W = () => T.ev(() => ({ mapa: window.__av.mapa, x: window.__av.x, y: window.__av.y }));
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).replace(/\n/g, ' ').slice(0, 70) : ''; });
  const opciones = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return window.__game.scene.isActive('Dialog') ? (d.choices || []) : []; });
  const hasta = async (fn, max = 40, wait = 300) => { for (let i = 0; i < max; i++) { if (await fn()) return true; await p.waitForTimeout(wait); } return false; };
  const negro = async () => T.ev(() => new Promise((r) => window.__game.renderer.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 400) if (d[i] + d[i + 1] + d[i + 2] > 40) n++; r(n < 20); })));
  // elige la opción que contenga 'txt' cuando salgan las opciones
  const elige = async (txt) => {
    await hasta(async () => (await opciones()).length > 0 || false, 20, 250) || null;
    for (let i = 0; i < 8 && !(await opciones()).length; i++) await T.k('Enter', 1, 350);
    const o = await opciones(); const i = o.findIndex((c) => c.includes(txt));
    if (i < 0) { ok('opción ' + txt, false, o.join('|')); return; }
    await p.waitForTimeout(400); await T.k('ArrowDown', i, 150); await T.k('Enter', 1, 500);
  };
  const hablar = async (x, y) => T.ev(([x, y]) => {
    const w = window.__game.scene.getScene('AvWorld');
    for (const [dx, dy, d] of [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right'], [0, 2, 'up']]) {
      if (!w.solidAt(x + dx, y + dy)) { Object.assign(window.__av, { x: x + dx, y: y + dy, dir: d }); w.player.setPosition((x + dx) * 16 + 8, (y + dy + 1) * 16); return d; }
    }
    return null;
  }, [x, y]);
  const npc = (mapa, id) => T.ev(([m, id]) => window.__AV.mapas.mapas[m].npcs.find((n) => n.id === id), [mapa, id]);
  const gana = async (id) => { // el combate se da por ganado (lo que importa aquí es lo de antes y lo de después)
    await hasta(async () => (await T.scenes()).includes('AvBattle'), 30, 300);
    await p.waitForTimeout(1800);
    await T.ev((id) => { window.__av.vencidos.push(id); window.__game.scene.getScene('AvBattle').scene.start('AvWorld', { tras: { resultado: 'victoria', tipo: 'entrenador', id }, sinBanner: true }); }, id);
    await p.waitForTimeout(1000);
  };
  // 1. la taquilla del puerto
  await T.k('Enter', 1, 700); await elige('Baleares'); await elige('Sí');
  for (let i = 0; i < 30 && !/Palma\. El mar/.test(await linea()); i++) { if ((await opciones()).length) await T.k('Enter', 1, 300); await p.waitForTimeout(400); }
  await p.waitForTimeout(700);
  await p.screenshot({ path: DIR + 'f11_llegada_baleares.png' });
  ok('escena de llegada', /Palma\. El mar/.test(await linea()), await linea());
  await T.skipDialog(); await hasta(async () => (await W()).mapa === 'palma'); await p.waitForTimeout(1200); await T.skipDialog();
  ok('llega a Palma', (await W()).mapa === 'palma');
  ok('Palma no está en negro', !(await negro()));
  await T.ir('palma', 15, 12, 'down'); await p.screenshot({ path: DIR + 'f11_palma.png' });
  // 2. el piso de Fran y Sara
  await T.ir('palma', 13, 8, 'up'); await T.k('ArrowUp', 1, 1400);
  ok('entra en el piso', (await W()).mapa === 'piso_fran_sara', JSON.stringify(await W()));
  await p.waitForTimeout(400); await T.skipDialog();
  await p.screenshot({ path: DIR + 'f11_piso.png' });
  for (const id of ['saraPiso', 'franPiso', 'erikaPiso', 'villaPiso', 'alvaritoPiso']) {
    const n = await npc('piso_fran_sara', id); await hablar(n.x, n.y); await T.k('Enter', 1, 600); console.log('  ' + id + ' → ' + await linea());
    if (id === 'saraPiso') await p.screenshot({ path: DIR + 'f11_piso_sara.png' });
    await T.skipDialog();
  }
  ok('Sara da la caja de ensaimadas', await T.ev(() => !!window.__av.flags.cajaEnsaimadas));
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = 1; }); });
  await hablar(2, 4); await T.k('Enter', 1, 600); await elige('Sí'); await p.waitForTimeout(2500); await T.skipDialog();
  ok('el sofá cura y guarda', await T.ev(() => window.__av.equipo.every((m) => m.ps > 1) && window.__av.centro.mapa === 'piso_fran_sara'));
  // 3. el llaüt a Menorca
  { const n = await npc('palma', 'pescadorLlaut'); await T.ir('palma', n.x, n.y - 1, 'down'); await T.k('Enter', 1, 600); await elige('Menorca'); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'menorca', 20); await p.waitForTimeout(900); }
  ok('el llaüt lleva a Menorca', (await W()).mapa === 'menorca');
  await T.ir('menorca', 14, 12, 'up'); await p.screenshot({ path: DIR + 'f11_menorca.png' });
  // 4. el talaiot, con el camino del resolvedor
  const camino = JSON.parse(execSync('python3 scripts/pruebas/talaiot.py --camino').toString());
  await T.ir('menorca', 14, 10, 'up'); await T.k('ArrowUp', 1, 1400);
  ok('entra en el talaiot', (await W()).mapa === 'talaiot1', JSON.stringify(await W()));
  await p.waitForTimeout(500);
  await p.screenshot({ path: DIR + 'f11_talaiot1.png' });
  const KEY = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
  // la pantalla de SALA RESUELTA (sale a mitad del camino): la A del primer segundo no vale; luego, A
  let finales = 0;
  const final = async () => { if (await T.ev(() => !!window.__game.scene.getScene('AvWorld').pantallaFinal)) { finales++; await p.waitForTimeout(1100); await T.k('Enter', 1, 500); } };
  const anda = async (c) => { for (const m of c) { await final(); await hasta(async () => !(await T.ev(() => window.__game.scene.getScene('AvWorld').busy)) && !(await T.scenes()).includes('Dialog') || (await T.skipDialog(), await final(), false), 20, 100); const d = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[m];
    const roca = await T.ev(([dx, dy]) => { const w = window.__game.scene.getScene('AvWorld'); return w.actors.some((a) => a.kind === 'roca' && a.x === window.__av.x + dx && a.y === window.__av.y + dy); }, d);
    await T.k(KEY[m], 1, 480); if (roca) { await hasta(async () => !(await T.ev(() => window.__game.scene.getScene('AvWorld').busy)) || (await T.skipDialog(), await final(), false), 20, 150); await T.k(KEY[m], 1, 480); } } await p.waitForTimeout(300); await final(); };
  await anda(camino.talaiot1); await T.skipDialog();
  ok('sala 1: pantalla de SALA RESUELTA', finales >= 1);
  await p.screenshot({ path: DIR + 'f11_talaiot1_hecho.png' });
  await T.k('ArrowUp', 1, 1500);
  ok('sala 1 resuelta: sube a la sala 2', (await W()).mapa === 'talaiot2', JSON.stringify(await W()));
  await p.waitForTimeout(500);
  await anda(camino.talaiot2.slice(0, 14)); await T.skipDialog();
  await p.screenshot({ path: DIR + 'f11_talaiot.png' });
  await anda(camino.talaiot2.slice(14)); await T.skipDialog();
  ok('sala 2: pantalla de SALA RESUELTA', finales >= 2);
  ok('sala 2 resuelta', await T.ev(() => !!window.__av.flags.resuelto_talaiot2));
  await p.screenshot({ path: DIR + 'f11_talaiot2_hecho.png' });
  await hablar(5, 2); await T.k('Enter', 1, 600); ok('el Sargantanot', /Sargantana enorme/.test(await linea()), await linea()); await T.skipDialog();
  ok('combate contra el Sargantanot', await hasta(async () => (await T.scenes()).includes('AvBattle'), 20));
  await p.waitForTimeout(2000);
  await T.ev(() => window.__game.scene.getScene('AvBattle').scene.start('AvWorld', { tras: { resultado: 'captura', tipo: 'salvaje' }, sinBanner: true })); await p.waitForTimeout(1200); await T.skipDialog();
  await p.waitForTimeout(800); ok('el Sargantanot ya no está', await T.ev(() => !!window.__av.flags.quieto_sargantanot && !window.__game.scene.getScene('AvWorld').actors.some((a) => a.def?.id === 'sargantanot')));
  // al salir y volver a entrar, las salas resueltas se quedan como están
  await T.ir('talaiot1', 5, 10, 'up'); ok('sala 1 sigue resuelta', await T.ev(() => !window.__game.scene.getScene('AvWorld').hoyoAbierto(4, 4)));
  // 5. el llaüt a Ibiza y la noche entera
  { const n = await npc('menorca', 'pescadorLlaut'); await T.ir('menorca', n.x, n.y - 1, 'down'); await T.k('Enter', 1, 600); await elige('Ibiza'); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'ibiza', 20); await p.waitForTimeout(900); }
  ok('el llaüt lleva a Ibiza', (await W()).mapa === 'ibiza');
  ok('reloj de la mañana', /MAÑANA/.test(await T.ev(() => window.__game.scene.getScene('AvWorld').reloj?.text || '')));
  await T.ir('ibiza', 11, 13, 'up'); await p.screenshot({ path: DIR + 'f11_ibiza_manana.png' });
  { const n = await npc('ibiza', 'alexNoche'); await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('Alex en la cala', /Plan: comer/.test(await linea()), await linea()); await T.skipDialog(); await p.waitForTimeout(1200); await T.skipDialog(); }
  ok('tramo 2: la tarde', await T.ev(() => !!window.__av.flags.nocheTarde));
  await T.ir('ibiza', 5, 8, 'up'); await T.k('ArrowUp', 1, 1400);
  ok('entra en el Pingüino', (await W()).mapa === 'pinguino', JSON.stringify(await W())); await T.skipDialog();
  ok('si pierdes, vuelves al Pingüino', await T.ev(() => window.__av.centro.mapa === 'pinguino'));
  await p.screenshot({ path: DIR + 'f11_pinguino.png' });
  { const n = await npc('pinguino', 'raPinguino'); await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('Ra', /Esta ronda la pago yo/.test(await linea()), await linea()); await T.skipDialog(); }
  await gana('ra_pinguino'); await T.skipDialog();
  ok('sin curar, Cis', (await T.scenes()).includes('AvBattle') || await hasta(async () => (await T.scenes()).includes('AvBattle'), 15));
  await gana('cis_pinguino'); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'ibiza', 20); await p.waitForTimeout(900); await T.skipDialog();
  ok('tramo 3: la noche', await T.ev(() => !!window.__av.flags.nocheNoche && window.__av.centro.mapa === 'centro_palma'));
  { const n = await npc('ibiza', 'ibicenca'); await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('la ibicenca', /atardecer es sagrado/.test(await linea()), await linea()); await T.skipDialog(); }
  await T.ir('ibiza', 25, 8, 'up'); await T.k('ArrowUp', 1, 1400);
  ok("entra en L'Oblit", (await W()).mapa === 'oblit', JSON.stringify(await W()));
  await p.waitForTimeout(600); await T.skipDialog();
  ok("L'Oblit no está en negro", !(await negro()));
  await T.ir('oblit', 7, 6, 'up'); await p.waitForTimeout(500);
  await p.screenshot({ path: DIR + 'f11_oblit.png' });
  { const n = await npc('oblit', 'djOblit'); await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('el DJ', /no se para de bailar/.test(await linea()), await linea()); await T.skipDialog(); }
  await gana('dj_oblit'); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'ibiza', 25); await p.waitForTimeout(2500);
  ok('amanecer en la playa', await T.ev(() => !!window.__av.flags.nocheAmanecer));
  await p.screenshot({ path: DIR + 'f11_amanecer.png' });
  await T.skipDialog();
  { const n = await npc('ibiza', 'alexAmanecer'); await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('Alex al amanecer', /vuelo a las nueve/.test(await linea()), await linea()); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'palma', 20); await p.waitForTimeout(900); }
  ok('pulsera y de vuelta en Palma', await T.ev(() => !!window.__av.flags.pulseraOblit && window.__av.mapa === 'palma'));
  // 6. de vuelta a València
  { const n = await npc('palma', 'pescadorLlaut'); await T.ir('palma', n.x, n.y - 1, 'down'); await T.k('Enter', 1, 600); await elige('Val'); await T.skipDialog(); await hasta(async () => (await W()).mapa === 'puerto', 20); await p.waitForTimeout(1200); }
  ok('la taquillera al volver', /qué tal las islas/i.test(await linea()), await linea()); await T.skipDialog();
  ok('vuelve con el centro de Valencia', await T.ev(() => window.__av.mapa === 'puerto' && !['centro_palma', 'piso_fran_sara', 'pinguino', 'oblit'].includes(window.__av.centro.mapa)));
  // 7. la madre y las ensaimadas
  { await T.ir('casa', 4, 5, 'down'); const n = await npc('casa', 'mare'); if (n) { await hablar(n.x, n.y); await T.k('Enter', 1, 600); ok('la madre: aplastada', /aplastada/.test(await linea()), await linea()); await T.skipDialog(); } else ok('la madre está en casa', false); }
  T.errs = T.errs.filter((e) => !/decode audio/.test(e));
  console.log('ERRS', JSON.stringify(T.errs)); console.log(fallos || T.errs.length ? 'BALEARES FALLA' : 'BALEARES OK'); process.exit(0);
})();
