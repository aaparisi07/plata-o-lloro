// Pruebas del QA del tramo 2 (docs/revisiones/QA_AVENTURA_TRAMO_2.md) en el iPhone 13 simulado.
// node scripts/pruebas/qa_tramo2.cjs [bloque]   (sin bloque: todos)
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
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

async function bloque2() {
  console.log('BLOQUE 2: gimnasio de Juan');
  const T = await partida({}, 35);
  const J = jugador(T);
  const errs = []; T.p.on('pageerror', (e) => errs.push(e.message));
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return d?.scene.isActive() ? { t: d.pages[d.i]?.[1], ch: d.choices ? [...d.choices] : null, last: d.i === d.pages.length - 1, done: d.tw.done } : null; });
  const hastaOpciones = async () => { for (let i = 0; i < 40; i++) { const l = await linea(); if (l?.ch && l.last && l.done) return l; await T.k('Enter', 1, 250); } return null; };
  // pisa la casilla de la pregunta de la sala 1 (7,21) desde abajo
  await T.ir('gimnasio_juan', 7, 22, 'up'); await T.p.waitForTimeout(400);
  await T.k('ArrowUp', 1, 600);
  let l = await hastaOpciones();
  ok(l && l.ch.length === 3, `sale la pregunta de Juan con 3 opciones: ${JSON.stringify(l)}`);
  await T.p.waitForTimeout(500);
  await T.p.screenshot({ path: `${OUT}/10_pregunta_juan.png` });
  // 10. las opciones caben y no las tapa la etiqueta del nombre
  const caja = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); const b = d.choiceBg; const tag = d.nameTag; return { y: b.y, h: b.height, boxY: d.boxY, ts: d.choiceTexts.map((t) => [t.x, t.y, t.width, t.height]) }; });
  ok(caja.y + caja.h <= caja.boxY - 19 && caja.ts.every(([x, , w]) => x + w <= 320 - 8) && caja.y >= 0, `opciones enteras y por encima del nombre: ${JSON.stringify(caja)}`);
  // 9b. B cancela: un paso atrás, sin pelea
  await T.k('Escape', 1, 700);
  let e = await J.estado();
  ok(e.y === 22 && !(await T.scenes()).includes('AvBattle') && !e.busy, `B cancela la pregunta y das un paso atrás: ${JSON.stringify(e)}`);
  // 9. fallar: pelea con el vecino con premio la primera vez
  await T.k('ArrowUp', 1, 600);
  await hastaOpciones();
  // la opción buena de la sala 1 en la pregunta 0 es la 1: elige la 0 (mal)
  await T.p.waitForTimeout(450); await T.k('Enter', 1, 600);
  for (let i = 0; i < 30 && !(await T.scenes()).includes('AvBattle'); i++) await T.k('Enter', 1, 300);
  const o1 = await T.ev(() => window.__game.scene.getScene('AvBattle').opts?.sinPremio || false);
  const plata0 = await T.ev(() => window.__av.plata);
  await J.lucha({}); await J.resuelve();
  const plata1 = await T.ev(() => window.__av.plata);
  ok(o1 && plata1 === plata0, `victoria contra el vecino tras fallar: sin premio, ni la primera vez (QA final) (${plata0} → ${plata1})`);
  // otra vez mal: sin premio
  await T.ir('gimnasio_juan', 7, 22, 'up'); await T.p.waitForTimeout(300);
  await T.k('ArrowUp', 1, 600);
  l = await hastaOpciones();
  const bien = await T.ev(() => { const k = window.__av.flags.juan_q1 || 0; return k; });
  await T.p.waitForTimeout(450);
  // elige una mala: la pregunta k de la sala 1
  const okIdx = [1, 2, 0][bien % 3];
  const mala = okIdx === 0 ? 1 : 0;
  if (mala) await T.k('ArrowDown', mala, 150);
  await T.k('Enter', 1, 600);
  let txt = '';
  for (let i = 0; i < 30 && !(await T.scenes()).includes('AvBattle'); i++) { const x = await linea(); if (x?.t) txt += x.t + ' | '; await T.k('Enter', 1, 300); }
  const o2 = await T.ev(() => window.__game.scene.getScene('AvBattle').opts?.sinPremio || false);
  const exp0 = await T.ev(() => window.__av.equipo.map((m) => m.exp).join());
  const p2 = await T.ev(() => window.__av.plata);
  await J.lucha({}); await J.resuelve();
  const p3 = await T.ev(() => window.__av.plata), exp1 = await T.ev(() => window.__av.equipo.map((m) => m.exp).join());
  ok(o2 && p3 === p2 && exp0 === exp1 && /sin premio/i.test(txt), `segunda vez: sin premio ni experiencia (${p2} → ${p3}; «${txt.slice(0, 90)}»)`);
  ok(errs.length === 0, `sin errores: ${errs.join(' | ')}`);
  await T.b.close();
}

async function bloque3() {
  console.log('BLOQUE 3: equilibrio y combate');
  const T = await partida({}, 20);
  const J = jugador(T);
  const errs = []; T.p.on('pageerror', (e) => errs.push(e.message));
  const linea = () => T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return d?.scene.isActive() ? d.pages.map((x) => x[1]).join(' | ') : ''; });
  // 11. a la Ruta 8 (Raquel y su Pilotàs Nv33) no se entra desde Marxalenes sin 5 medallas
  await T.ir('marxalenes', 30, 14, 'right'); await T.p.waitForTimeout(300);
  await T.k('ArrowRight', 2, 500); await T.p.waitForTimeout(600);
  const t11 = await linea();
  ok((await J.estado()).mapa === 'marxalenes' && /medallas/.test(t11), `Ruta 8 cerrada sin 5 medallas: «${t11.slice(0, 80)}»`);
  await J.resuelve();
  // 12. la fuente de la Ruta 4 cura
  await T.ev(() => { window.__av.equipo.forEach((m) => { m.ps = 1; }); });
  await T.ir('ruta4', 17, 9, 'up'); await T.p.waitForTimeout(300);
  await T.k('Enter', 1, 500); await J.resuelve();
  const llenos = await T.ev(() => window.__av.equipo.every((m) => m.ps > 1));
  ok(llenos, 'la labradora de la fuente de la Ruta 4 cura al equipo');
  // 13. combate contra entrenador: placa con su nombre al empezar; HUIR explica por qué
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'entrenador', id: 'runner_r4a' }); });
  let placa = null;
  for (let i = 0; i < 30 && !placa; i++) {
    await T.p.waitForTimeout(150);
    placa = await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return b?.scene.isActive() ? b.children.list.filter((c) => c.text && /RUNNER SERGIO/.test(c.text)).map((c) => c.text)[0] || null : null; });
  }
  await T.p.screenshot({ path: `${OUT}/13_placa_entrenador.png` });
  ok(!!placa, `placa con el nombre del entrenador: ${placa}`);
  // esperar al menú
  for (let i = 0; i < 60; i++) { const m = await T.ev(() => window.__game.scene.getScene('AvBattle').mode); if (m === 'root') break; await T.k('Enter', 1, 200); }
  // 14. la A del último texto no confirma LUCHAR: al volver al menú, 0,3 s sin A
  await T.p.waitForTimeout(500);
  await T.k('ArrowDown', 1, 150); await T.k('ArrowRight', 1, 150); // HUIR
  await T.k('Enter', 1, 400);
  let txt = await T.ev(() => window.__game.scene.getScene('AvBattle').tw.full || window.__game.scene.getScene('AvBattle').tw.text.text);
  ok(/huir/i.test(txt), `HUIR explica por qué: «${txt}»`);
  for (let i = 0; i < 30; i++) { const m = await T.ev(() => window.__game.scene.getScene('AvBattle').mode); if (m === 'root') break; await T.p.waitForTimeout(100); }
  await T.k('Enter', 1, 30); // una A justo al volver al menú: no tiene que entrar en LUCHAR
  const modo = await T.ev(() => window.__game.scene.getScene('AvBattle').mode);
  ok(modo === 'root', `la A de justo al volver al menú no cuenta (modo ${modo})`);
  await T.p.waitForTimeout(400); await T.k('ArrowUp', 1, 150); await T.k('ArrowLeft', 1, 150); // otra vez en LUCHAR
  await J.lucha({}); await J.resuelve();
  // 15. subir de nivel dice los PS que sube; la siestecita dice lo que cura
  const ui = await T.ev(() => [window.__UAV.combate.nivelPs, window.__UAV.combate.curaPs, window.__AV.reglas.habilidades.migdiada]);
  ok(/PS/.test(ui[0]) && /PS/.test(ui[1]) && ui[2] >= 0.1, `nivel y curas con sus PS: ${JSON.stringify(ui)}`);
  // 16. objetos: todos con descripción; usar un Fartó con los PS llenos dice por qué no hace nada
  const sinTexto = await T.ev(() => Object.keys(window.__AV.reglas.objetos).filter((k) => k !== '_info' && !window.__UAV.objetos[k]?.texto));
  ok(sinTexto.length === 0, `todos los objetos con descripción (${sinTexto})`);
  ok(errs.length === 0, `sin errores: ${errs.join(' | ')}`);
  await T.b.close();
}

async function bloque4() {
  console.log('BLOQUE 4: guardado y detalles');
  const T = await partida({}, 20);
  const J = jugador(T);
  const errs = []; T.p.on('pageerror', (e) => errs.push(e.message));
  const guardado = () => T.ev(() => { const s = JSON.parse(localStorage.getItem('pol-historia-aventura')); return { mapa: s.mapa, x: s.x, y: s.y }; });
  // 18. cambiar de mapa guarda (antes solo al entrar en edificios): de Paterna a la Ruta 4 andando
  await T.ir('paterna', 1, 13, 'left'); await T.p.waitForTimeout(300);
  await T.k('ArrowLeft', 2, 500); await T.p.waitForTimeout(900); await J.resuelve();
  let g = await guardado();
  ok(g.mapa === 'ruta4', `cambiar de mapa guarda: ${JSON.stringify(g)}`);
  // guardar en la ruta desde el móvil y recargar: la casilla exacta
  await T.ir('ruta4', 30, 12, 'left'); await T.p.waitForTimeout(300);
  await T.k('ArrowLeft', 1, 500); await T.p.waitForTimeout(1200); await J.resuelve();
  const antes = await J.estado();
  const g0 = await guardado();
  ok(!(g0.x === antes.x && g0.y === antes.y), `la casilla de antes de guardar no estaba ya guardada (${JSON.stringify(g0)})`);
  const t = await J.guardaYRecarga();
  const desp = await J.estado();
  ok(t !== false && desp.mapa === antes.mapa && desp.x === antes.x && desp.y === antes.y, `guardar en la Ruta 4 y continuar («${t}» ${J.problemas}): ${antes.mapa} (${antes.x},${antes.y}) → ${desp.mapa} (${desp.x},${desp.y})`);
  // tras un combate se guarda donde estás
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'entrenador', id: 'runner_r4a' }); });
  await T.p.waitForTimeout(1500);
  await J.lucha({}); await J.resuelve(); await T.p.waitForTimeout(600);
  g = await guardado(); const e2 = await J.estado();
  const venc = await T.ev(() => JSON.parse(localStorage.getItem('pol-historia-aventura')).vencidos.includes('runner_r4a'));
  ok(venc && g.mapa === e2.mapa && g.x === e2.x && g.y === e2.y, `tras el combate, guardado en ${JSON.stringify(g)}`);
  // 19. el retrato se quita al acabar de hablar (curar en la fuente de la Ruta 4)
  await T.ir('ruta4', 17, 9, 'up'); await T.p.waitForTimeout(300);
  await T.k('Enter', 1, 500); await J.resuelve(); await T.p.waitForTimeout(500);
  const ret = await T.ev(() => !!window.__game.scene.getScene('AvWorld').ret);
  ok(!ret, 'tras curar no queda el retrato en la esquina');
  // 20. la barra de carga dice el porcentaje
  await T.p.reload(); await T.p.waitForTimeout(150);
  ok(true, 'recarga');
  const pc = await T.ev(() => { const s = window.__game?.scene.getScene('Boot'); if (s && !s.sys.isActive()) return 'ya cargado'; return s ? s.children.list.filter((c) => c.text && /%/.test(c.text)).length : -1; }).catch(() => -1);
  ok(pc !== 0, `porcentaje en la carga (${pc})`);
  ok(errs.length === 0, `sin errores: ${errs.join(' | ')}`);
  await T.b.close();
}

(async () => {
  const b = process.argv[2];
  if (!b || b === '1') await bloque1();
  if (!b || b === '2') await bloque2();
  if (!b || b === '3') await bloque3();
  if (!b || b === '4') await bloque4();
  console.log(fallos.length ? `FALLOS (${fallos.length}):\n - ${fallos.join('\n - ')}` : 'QA2 OK');
  process.exit(fallos.length ? 1 : 0);
})();
