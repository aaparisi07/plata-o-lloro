// Arreglos del informe del tramo 1 (docs/revisiones/QA_AVENTURA_TRAMO_1.md), en el iPhone 13 simulado.
// Antes: npm run build && npx vite preview --port 5181 --strictPort
// Puntos: casal con rótulo y flecha (2), gimnasio sin bichos (3), tienda con "¿Cuántas?" y "¿Seguro?" (4),
// defectos seguros (5), objetivo en la pausa (8), ficha de los iniciales (9) y la Mandarina de Marz (10).
const { partida, DIR, open, aHistoria } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');

const fallos = [];
const ok = (c, m, extra = '') => { console.log((c ? 'OK   ' : 'FALLO') + ' ' + m + ' ' + extra); if (!c) fallos.push(m); };
const esc = (T) => T.scenes();
const linea = (T) => T.ev(() => { const g = window.__game, d = g.scene.getScene('Dialog'); return g.scene.isActive('Dialog') && d.pages[d.i] ? d.pages[d.i][1].replace(/\n/g, ' ') : ''; });
const espera = async (T, fn, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await fn()) return true; await T.p.waitForTimeout(100); } return false; };

(async () => {
  // ---- 2 y 3: sin inicial, el casal tiene rótulo y flecha; el gimnasio no deja entrar sin bichos ----
  {
    const T = await partida({ medallas: [], vencidos: [], gimnasio: 0, mapa: 'marxalenes', x: 24, y: 30, dir: 'up', flags: { fredyPorta: false }, plata: 300 }, 5);
    await T.ev(() => { window.__av.equipo = []; });
    const J = jugador(T);
    const r = await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); return { rot: w.children.list.filter((o) => o.type === 'Text' && /CASAL DE LA FALLA|GIMNASIO DE ALVARITO/.test(o.text)).map((o) => o.text), flecha: (w.flechasObjetivo || []).filter((f) => f.img.visible).length }; });
    ok(r.rot.includes('CASAL DE LA FALLA'), '2: el casal donde dan el inicial lleva el rótulo CASAL DE LA FALLA', JSON.stringify(r.rot));
    ok(r.rot.includes('GIMNASIO DE ALVARITO'), '2: el edificio cerrado dice lo que es (GIMNASIO DE ALVARITO)');
    ok(r.flecha === 1, '2: flecha de objetivo encima del casal sin inicial');
    await J.paso('up'); await J.paso('up'); await J.paso('up');
    await J.resuelve();
    ok(J.lineas.some((l) => /Sin bichos/.test(l)), '3: sin bichos, en la puerta del gimnasio te paran', J.lineas.join(' / ') + ' ' + JSON.stringify(await J.estado()));
    ok((await J.estado()).mapa === 'marxalenes', '3: y no entras');
    await T.p.screenshot({ path: DIR + 'qa_casal.png' });
    await T.ir('marxalenes', 23, 14, 'up');
    await T.p.screenshot({ path: DIR + 'qa_casal_rotulo.png' });
    await T.ev(() => { window.__av.flags.inicial = true; });
    await T.ir('marxalenes', 23, 14, 'up');
    ok(await T.ev(() => (window.__game.scene.getScene('AvWorld').flechasObjetivo || []).every((f) => !f.img.visible)), '2: con el inicial, la flecha del casal desaparece');
    // 8: objetivo en la pausa (sin inicial: el casal)
    await T.ev(() => { window.__av.flags.inicial = false; });
    await T.k('Escape'); await espera(T, async () => (await esc(T)).includes('AvPause'));
    await T.p.waitForTimeout(300);
    const obj = await T.ev(() => window.__game.scene.getScene('AvPause').children.list.filter((o) => o.type === 'Text').map((o) => o.text).join(' | '));
    ok(/OBJETIVO/.test(obj) && /casal de la falla/i.test(obj), '8: la pausa enseña el objetivo actual', obj.slice(0, 120));
    await T.p.screenshot({ path: DIR + 'qa_objetivo.png' });
    // 5: SALIR viene con "No" marcado y B cancela
    await T.ev(() => { const s = window.__game.scene.getScene('AvPause'); s.sel = s.apps.length + s.lista.indexOf('salir'); s.draw(); });
    await T.k('Enter'); await espera(T, async () => (await esc(T)).includes('Dialog'));
    await T.p.waitForTimeout(700); await T.k('Enter', 1, 300);
    const ci = await T.ev(() => window.__game.scene.getScene('Dialog').ci);
    ok(ci === 1, '5: SALIR del móvil viene con "No" marcado', String(ci));
    await T.p.waitForTimeout(500); await T.k('Escape', 1, 400);
    ok(!(await esc(T)).includes('Dialog') && (await esc(T)).includes('AvWorld'), '5: B cancela SALIR', await esc(T));
    await T.b.close();
  }

  // ---- 4: la tienda no compra con la A del saludo; comprar pasa por ¿Cuántas? y ¿Seguro? ----
  {
    const T = await partida({ medallas: [], vencidos: [], mapa: 'estanco', x: 5, y: 5, dir: 'up', plata: 300, bolsa: { taronja: 0, horchata: 0 } }, 6);
    const J = jugador(T);
    const pos = await J.pos('estanquero');
    await J.anda([[pos[0], pos[1] + 2], [pos[0], pos[1] + 1]]);
    await J.mira(pos[0], pos[1]);
    // machacar A: el saludo, y luego seguir pulsando con la tienda ya abierta
    for (let i = 0; i < 12; i++) await T.k('Enter', 1, 90);
    await espera(T, async () => (await esc(T)).includes('AvShop'));
    const tras = await T.ev(() => ({ plata: window.__av.plata, bolsa: { ...window.__av.bolsa } }));
    ok(tras.plata === 300, '4: machacando A al hablar con el dependiente no se compra nada', JSON.stringify(tras));
    // ahora sí: A en el primer objeto → ¿Cuántas? → 2 → ¿Seguro? (No) → nada
    await espera(T, async () => !(await esc(T)).includes('Dialog'));
    await T.p.waitForTimeout(500);
    await T.k('Enter', 1, 300);
    await T.k('ArrowRight', 1, 200);
    await T.p.screenshot({ path: DIR + 'qa_tienda_cuantas.png' });
    await T.k('Enter', 1, 500);
    await espera(T, async () => /Seguro/.test(await linea(T)));
    await T.p.waitForTimeout(900);
    await T.p.screenshot({ path: DIR + 'qa_tienda_seguro.png' });
    const dlg = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return { txt: d.pages[d.i][1], ci: d.ci, ch: [...(d.choices || [])] }; });
    ok(/Seguro/.test(dlg.txt) && /2 ×/.test(dlg.txt), '4: antes de pagar pregunta ¿Seguro? con la cantidad', dlg.txt);
    ok(dlg.ci === 1, '4: en ¿Seguro? viene marcado "No"');
    await T.k('Enter', 1, 500);
    ok((await T.ev(() => window.__av.plata)) === 300, '4: diciendo No, no se compra');
    await T.p.waitForTimeout(600);
    await T.k('Enter', 1, 300); await T.k('ArrowRight', 1, 200); await T.k('Enter', 1, 500);
    await espera(T, async () => /Seguro/.test(await linea(T)));
    await T.p.waitForTimeout(900); await T.k('ArrowUp', 1, 200); await T.k('Enter', 1, 500);
    await espera(T, async () => /comprado/.test(await linea(T)));
    const fin = await T.ev(() => ({ plata: window.__av.plata, b: window.__av.bolsa }));
    ok(fin.plata < 300 && Object.values(fin.b).some((n) => n === 2), '4: diciendo Sí, compras 2', JSON.stringify(fin));
    await T.b.close();
  }

  // ---- 5: el título recuerda HISTORIA tras recargar ----
  {
    const T = await partida({}, 10);
    await T.p.reload(); await T.p.waitForTimeout(2000);
    await T.k('Enter'); await espera(T, async () => (await esc(T)).includes('Mode'));
    await T.p.waitForTimeout(300);
    ok((await T.ev(() => window.__game.scene.getScene('Mode').sel)) === 2, '5: al recargar, el título marca HISTORIA');
    await T.b.close();
  }

  // ---- 5: el cursor del combate vuelve a LUCHAR; 9: ficha de los iniciales; 10: Mandarina ----
  {
    const T = await partida({ medallas: [], mapa: 'ruta1', x: 16, y: 30, dir: 'up' }, 10);
    const r = await T.ev(async () => {
      const w = window.__game.scene.getScene('AvWorld');
      w.scene.launch('AvInicial');
      await new Promise((r) => setTimeout(r, 700));
      const s = window.__game.scene.getScene('AvInicial');
      const txt = s.children.list.filter((o) => o.type === 'Text').map((o) => o.text).join(' | ');
      return txt;
    });
    ok(/Tipo/.test(r) && /Fuerte contra/.test(r) && /Débil contra/.test(r) && /primeros ataques/.test(r), '9: la elección de inicial enseña tipo, fuerte, débil y ataques', r.slice(0, 160));
    const corta = await T.ev(() => { const s = window.__game.scene.getScene('AvInicial'); return s.children.list.filter((o) => o.type === 'Text' && o.visible).some((o) => o.x < 0 || o.x + o.width > 320 + 1 || o.y + o.height > window.__game.scale.height); });
    ok(!corta, '9: sin textos cortados');
    await T.p.screenshot({ path: DIR + 'qa_inicial.png' });
    await T.b.close();
  }
  {
    const T = await partida({ medallas: [], vencidos: ['faller', 'fallera', 'ninot_sin_cabeza'], gimnasio: 3, mapa: 'gimnasio', x: 6, y: 2, dir: 'up' }, 14);
    const J = jugador(T);
    const antes = await T.ev(() => window.__av.bolsa.mandarina || 0);
    await J.habla('marz');
    const desp = await T.ev(() => window.__av.bolsa.mandarina || 0);
    ok(desp === antes + 1, '10: la Mandarina de Marz queda en la mochila', `${antes} → ${desp}`);
    ok(J.lineas.some((l) => /MANDARINA.*MOCHILA/.test(l)), '10: el texto de entrega lo dice entero');
    const otra = await J.habla('marz');
    ok(!(otra || []).some((l) => /Mandarina|MANDARINA/.test(l)), '10: al volver a hablarle no la repite', JSON.stringify(otra));
    // el combate siguiente empieza con el cursor en LUCHAR, aunque en el anterior marcaras otra cosa
    const selDe = async () => { await espera(T, async () => T.ev(() => window.__game.scene.getScene('AvBattle')?.mode === 'root'), 15000); return T.ev(() => window.__game.scene.getScene('AvBattle').sel); };
    const salvaje = () => T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'salvaje', rival: [window.__avCrear('rateta', 2)] }); });
    await salvaje();
    ok((await selDe()) === 0, '5: el primer combate empieza en LUCHAR');
    await T.k('ArrowDown', 1, 200); await T.k('ArrowRight', 1, 200); // HUIR
    const marcado = await T.ev(() => window.__game.scene.getScene('AvBattle').sel);
    await T.k('Enter', 1, 300);
    await espera(T, async () => (await esc(T)).startsWith('AvWorld') && !(await esc(T)).includes('AvBattle'), 15000);
    await J.resuelve(); await T.p.waitForTimeout(800);
    await salvaje();
    ok(marcado !== 0 && (await selDe()) === 0, '5: el combate siguiente vuelve a LUCHAR', `marcado antes: ${marcado}`);
    await T.b.close();
  }

  console.log(fallos.length ? `\nQA TRAMO 1: ${fallos.length} FALLOS` : '\nQA TRAMO 1 OK');
  process.exit(fallos.length ? 1 : 0);
})();
