// Pruebas del QA del tramo 2 (docs/revisiones/QA_AVENTURA_TRAMO_2.md) en el iPhone 13 simulado.
// node scripts/pruebas/qa_tramo2.cjs [bloque]   (sin bloque: todos)
const { partida } = require('./lib.cjs');
const fs = require('fs');
const OUT = '/tmp/pruebas-aventura/qa2';
fs.mkdirSync(OUT, { recursive: true });
const MED = ['careta', 'coixi', 'manega', 'xiulet', 'mascara', 'rem', 'ritme', 'traca'];
const fallos = [];
const ok = (c, m) => { console.log(c ? '  ok ' : '  MAL', m); if (!c) fallos.push(m); };
const world = (T, f) => T.ev(f);

async function bloque1() {
  console.log('BLOQUE 1: saber a dónde ir');
  const T = await partida({ medallas: MED.slice(0, 2) }, 20);
  const errs = []; T.p.on('pageerror', (e) => errs.push(e.message));
  // 1. flecha de objetivo: en Paterna con 2 medallas apunta a la salida oeste (hacia Riba-roja)
  await T.ir('paterna', 20, 14, 'down'); await T.p.waitForTimeout(900);
  let o = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); return { o: w.objCache?.o, v: w.objFlecha.visible, t: w.objTexto.text }; });
  ok(o.o && o.o.x === 0 && o.o.siguiente === 'ruta4' && o.v && /RIBA-ROJA/.test(o.t), `flecha en Paterna → ${JSON.stringify(o)}`);
  await T.p.screenshot({ path: `${OUT}/1_flecha_paterna.png` });
  // en Riba-roja apunta a la puerta del gimnasio de Juan
  await T.ir('ribaroja', 3, 17, 'right'); await T.p.waitForTimeout(900);
  o = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); return { o: w.objCache?.o, t: w.objTexto.text }; });
  ok(o.o && o.o.final && o.o.x === 25 && o.o.y === 16 && /GIMNASIO DE JUAN/.test(o.t), `flecha en Riba-roja → ${JSON.stringify(o)}`);
  // se apaga en opciones
  await world(T, () => { window.__av.opciones = { ...(window.__av.opciones || {}), sinFlecha: true }; });
  await T.p.waitForTimeout(200);
  ok(!(await world(T, () => window.__game.scene.getScene('AvWorld').objFlecha.visible)), 'la flecha se apaga con la opción');
  await world(T, () => { window.__av.opciones.sinFlecha = false; });
  // 3. salidas anchas y señales: la salida oeste de Paterna va por las 4 filas (aceras incluidas)
  for (const y of [12, 13, 14, 15]) {
    await T.ir('paterna', 1, y, 'left'); await T.p.waitForTimeout(300);
    await T.k('ArrowLeft', 2, 400); await T.p.waitForTimeout(1200);
    const m = await world(T, () => window.__av.mapa);
    ok(m === 'ruta4', `Paterna fila ${y} → ${m}`);
  }
  await T.ir('paterna', 4, 13, 'left'); await T.p.waitForTimeout(700);
  const sal = await world(T, () => window.__game.scene.getScene('AvWorld').salidas.map((s) => s.texto));
  ok(sal.some((s) => s.includes('RUTA 4 · RIBA-ROJA')), `señales en Paterna: ${sal}`);
  await T.p.screenshot({ path: `${OUT}/3_senal_paterna.png` });
  // 4. bajada a Mislata desde Riba-roja: señal y flecha con 3 medallas
  await world(T, () => { const a = window.__av; a.medallas = ['careta', 'coixi', 'manega']; });
  await T.ir('ribaroja', 15, 27, 'down'); await T.p.waitForTimeout(900);
  o = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); return { o: w.objCache?.o, sal: w.salidas.map((s) => s.texto) }; });
  ok(o.o && o.o.siguiente === 'ruta5' && o.sal.some((s) => /RUTA 5 · MISLATA/.test(s)), `bajada a Mislata: ${JSON.stringify(o)}`);
  await T.p.screenshot({ path: `${OUT}/4_bajada_mislata.png` });
  // 5. puerta del gimnasio de Riba-roja: rótulo, alfombra y acera libre
  await world(T, () => { window.__av.medallas = ['careta', 'coixi']; });
  await T.ir('ribaroja', 25, 19, 'up'); await T.p.waitForTimeout(900);
  const gim = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); return { rot: (w.def.rotulos || []).map((r) => r.texto), alf: w.def.alfombras, libre: [24, 25, 26].every((x) => !w.blocked?.(x, 17)) }; });
  ok(gim.rot.includes('gimJuan') && gim.alf?.length, `gimnasio de Juan: ${JSON.stringify(gim)}`);
  await T.p.screenshot({ path: `${OUT}/5_gimnasio_ribaroja.png` });
  // 6. nombre del pueblo al entrar (desde otro mapa de fuera)
  await T.ir('ruta4', 1, 9, 'left'); await T.p.waitForTimeout(400);
  await T.k('ArrowLeft', 2, 400); await T.p.waitForTimeout(900);
  const n = await world(T, () => window.__game.scene.getScene('AvWorld').children.list.some((c) => c.text === 'RIBA-ROJA' && c.scrollFactorX === 0));
  ok(n, 'rótulo grande de RIBA-ROJA al entrar');
  // 7. vecino que orienta en Paterna
  await T.ir('paterna', 4, 16, 'left'); await T.p.waitForTimeout(800);
  const g = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); const a = w.actors.find((x) => x.def?.guia || x.guia || x.n?.guia); return { hay: !!a, txt: w.textoGuia() }; });
  ok(/oeste/.test(g.txt) && /RUTA 4/.test(g.txt), `vecino guía en Paterna: ${JSON.stringify(g)}`);
  // 8. la copia del prota está por encima de todo
  const f = await world(T, () => { const w = window.__game.scene.getScene('AvWorld'); return { d: w.fantasma.depth, a: w.fantasma.alpha, x: w.fantasma.x === w.player.x }; });
  ok(f.d >= 9000 && f.a > 0.2 && f.a < 0.6 && f.x, `prota visible detrás de tejados: ${JSON.stringify(f)}`);
  ok(errs.length === 0, `sin errores: ${errs.join(' | ')}`);
  await T.b.close();
}

(async () => {
  const b = process.argv[2];
  if (!b || b === '1') await bloque1();
  console.log(fallos.length ? `FALLOS (${fallos.length}):\n - ${fallos.join('\n - ')}` : 'QA2 OK');
  process.exit(fallos.length ? 1 : 0);
})();
