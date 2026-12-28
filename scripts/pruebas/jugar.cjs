const { aHistoria } = require('./lib.cjs');
// Jugar "de verdad" en las pruebas: andar con la cruceta (buscando el camino casilla a casilla con el solidAt del
// juego), hablar con A, pelear pulsando A, cruzar puertas empujando y guardar / recargar desde el menú del móvil.
// Nada de teletransportar: cada paso es una pulsación de tecla. Uso: const J = jugador(T) (T de lib.cjs).
const DELTAS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

function jugador(T) {
  const p = T.p;
  const J = { lineas: [], log: [], problemas: [] };
  const escenas = () => T.scenes();
  J.estado = () => T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); const a = window.__av; return { mapa: a.mapa, x: a.x, y: a.y, dir: a.dir, busy: !!w?.busy, walk: !!w?.walk, esc: window.__game.scene.getScenes(true).map((s) => s.scene.key).join(',') }; });
  J.linea = () => T.ev(() => { const g = window.__game, d = g.scene.getScene('Dialog'); return g.scene.isActive('Dialog') && d.pages[d.i] ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).replace(/\n/g, ' ') : ''; });
  // siguiente paso hacia una de las casillas objetivo (BFS por las casillas que se pisan; sin salir por puertas
  // ni saltar bancales por el camino). Devuelve la dirección, 'ya' (estás en una) o null (no hay camino).
  const siguiente = (objetivos) => T.ev(([obj, DELTAS]) => {
    const w = window.__game.scene.getScene('AvWorld'), a = window.__av, M = w.M;
    const meta = new Set(obj.map(([x, y]) => x + ',' + y));
    if (meta.has(a.x + ',' + a.y)) return 'ya';
    const puertas = w.def.puertas || [];
    const prev = new Map([[a.x + ',' + a.y, null]]);
    const q = [[a.x, a.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [d, [dx, dy]] of Object.entries(DELTAS)) {
        if (puertas.some((pp) => pp.x === x && pp.y === y && pp.dir === d)) continue;
        let nx = x + dx, ny = y + dy;
        if (w.solidAt(nx, ny)) continue;
        // la puerta de un edificio se cruza ya al pisarla hacia dentro: solo si es adonde vas
        const entra = !!w.puertaDeEdificio?.(nx, ny, d);
        if (entra && !meta.has(nx + ',' + ny)) continue;
        if (d === 'down' && M.cell(nx, ny)?.bancal) continue;
        if (w.actors.some((r) => r.kind === 'roca' && r.x === nx && r.y === ny)) continue;
        // los agujeros de la cueva se ven en el suelo: no se pisan salvo que sean adonde vas
        if (!meta.has(nx + ',' + ny) && (w.def.eventos || []).some((e) => e.accion === 'agujero' && e.x === nx && e.y === ny)) continue;
        // las flechas del suelo (la nave del Team Visto): te llevan hasta donde paran, como en pasoFlecha
        if (M.cell(nx, ny)?.flecha) {
          let fd = M.cell(nx, ny).flecha;
          for (let i = 0; i < 200; i++) {
            const [fx, fy] = DELTAS[fd];
            if (w.solidAt(nx + fx, ny + fy)) break;
            nx += fx; ny += fy;
            const c = M.cell(nx, ny);
            if (c.stop) break;
            if (c.flecha) fd = c.flecha;
          }
        }
        const k = nx + ',' + ny;
        if (prev.has(k)) continue;
        prev.set(k, [x, y, d]);
        if (meta.has(k)) { let c = k, dir = d; while (prev.get(c) && prev.get(c)[0] + ',' + prev.get(c)[1] !== a.x + ',' + a.y) { const [px, py] = prev.get(c); c = px + ',' + py; } dir = prev.get(c)[2]; return c === k && entra ? dir + '!' : dir; }
        q.push([nx, ny]);
      }
    }
    return null;
  }, [objetivos, DELTAS]);
  const quieto = async () => { for (let i = 0; i < 60; i++) { const e = await J.estado(); if (!e.walk) return e; await p.waitForTimeout(40); } return J.estado(); };
  // pulsar una dirección una vez (un paso o girarse)
  J.paso = async (dir) => {
    if (J.entro) { const en = J.entro; J.entro = null; const e = await J.estado(); if (en.dir === dir && e.mapa === en.mapa) return e; }
    await p.keyboard.down(KEY[dir]); await p.waitForTimeout(45); await p.keyboard.up(KEY[dir]); await p.waitForTimeout(60); return quieto(); };
  // andar hasta (x, y) o hasta cualquiera de una lista de casillas; resuelve por el camino los diálogos y combates
  J.anda = async (x, y, opts = {}) => {
    const obj = Array.isArray(x) ? x : [[x, y]];
    const mapa0 = (await J.estado()).mapa;
    for (let n = 0; n < 600; n++) {
      const e = await J.estado();
      if (e.mapa !== mapa0) {
        // la puerta a la que vas se cruza ya al pisarla (la de cristal de la Liga, tras el "¿Seguro?")
        if (opts.aceptaCambio) return 'cambio';
        if (e.mapa.startsWith('centro') || e.mapa === 'casa') { J.derrotas = (J.derrotas || 0) + 1; J.log.push(`derrota: de ${mapa0} al ${e.mapa}`); } else J.problemas.push(`al andar por ${mapa0} hacia ${JSON.stringify(obj[0])} has acabado en ${e.mapa}`);
        return false;
      }
      if (e.esc !== 'AvWorld' || e.busy) { await J.resuelve(opts); continue; }
      const d = await siguiente(obj);
      if (d === 'ya') return true;
      if (!d) { J.problemas.push(`${e.mapa}: no hay camino de (${e.x},${e.y}) a ${JSON.stringify(obj)}`); return false; }
      if (d.endsWith('!')) {
        // pisar la puerta (hacia dentro) ya te mete: quien llama empujará después hacia dentro, y ese paso se salta
        const dd = d.slice(0, -1);
        await J.paso(dd);
        // la puerta abre algo sin cambiar de mapa (la mochila de la vuelta de un viaje, una pregunta): ya has llegado,
        // y lo que salga lo resuelve quien llama
        const e1 = await J.estado();
        if (e1.mapa === mapa0 && (e1.busy || e1.esc !== 'AvWorld')) { J.entro = { mapa: mapa0, dir: dd }; return true; }
        await J.resuelve(opts);
        const e2 = await J.estado();
        if (e2.mapa !== mapa0) { J.entro = { mapa: e2.mapa, dir: dd }; return true; }
        continue;
      }
      await J.paso(d);
    }
    J.problemas.push(`${mapa0}: demasiados pasos hacia ${JSON.stringify(obj)}`); return false;
  };
  // mirar hacia (x, y) desde una casilla de al lado
  J.mira = async (x, y) => {
    const e = await J.estado();
    const d = x > e.x ? 'right' : x < e.x ? 'left' : y > e.y ? 'down' : 'up';
    if (e.dir !== d) {
      // girarse sin andar: con algo sólido delante, la tecla solo gira
      await J.paso(d);
      const e2 = await J.estado();
      if (e2.x !== e.x || e2.y !== e.y) { J.problemas.push(`al girarse hacia (${x},${y}) se ha movido`); }
    }
  };
  J.pos = (id) => T.ev((id) => { const a = window.__game.scene.getScene('AvWorld').actors.find((r) => (r.def?.id || r.id) === id && r.sprite?.visible !== false); return a ? [a.x, a.y] : null; }, id);
  // hablar con un NPC (por su id del mapa): ir a su lado, mirarlo y pulsar A. Devuelve las líneas que dice.
  J.habla = async (id, opts = {}) => {
    const pos = await J.pos(id);
    if (!pos) { J.problemas.push(`no está ${id} en ${(await J.estado()).mapa}`); return null; }
    const [x, y] = pos;
    // al lado, o al otro lado de un mostrador (la casilla de en medio es de las que se habla por encima)
    const mostrador = await T.ev(([x, y]) => { const w = window.__game.scene.getScene('AvWorld'), M = w.M; const ov = (cx, cy) => !!(M.cell(cx, cy)?.atraves || M.over[cy * M.W + cx]); return [ov(x, y + 1), ov(x, y - 1)]; }, [x, y]);
    const lados = [[x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y]];
    if (mostrador[0]) lados.push([x, y + 2]);
    if (mostrador[1]) lados.push([x, y - 2]);
    if (!(await J.anda(lados, opts))) { J.problemas.push(`no se llega a hablar con ${id}`); return null; }
    await J.mira(x, y);
    const antes = J.lineas.length;
    await T.k('Enter', 1, 350);
    await J.resuelve(opts);
    return J.lineas.slice(antes);
  };
  // comprar en la tienda abierta (AvShop) como un jugador: ir al objeto, A, «¿Cuántas?» (▲ de 10 en 10, ▶ de 1 en 1), A, «¿Seguro?»
  // (viene marcado No: se va a Sí salvo opts.no), A y cerrar el mensaje. Devuelve cuántas se han comprado.
  J.compra = async (k, n = 1, opts = {}) => {
    const tienda = () => T.ev(() => { const s = window.__game.scene.getScene('AvShop'); return s.sys.isActive() ? { it: s.list[s.sel], busy: s.busy } : null; });
    for (let i = 0; i < 40 && !(await tienda()); i++) await p.waitForTimeout(100);
    const b0 = await T.ev((k) => window.__av.bolsa[k] || 0, k);
    for (let i = 0; i < 20; i++) { const t = await tienda(); if (!t || t.it === k) break; await T.k('ArrowDown', 1, 150); }
    if ((await tienda())?.it !== k) { J.problemas.push(`la tienda no vende ${k}`); return 0; }
    await p.waitForTimeout(450); // al abrir la tienda la A de antes no compra (0,4 s)
    await T.k('Enter', 1, 500); // «¿Cuántas?»
    if (n > 10) await T.k('ArrowUp', Math.floor((n - 1) / 10), 90); // ▲ de 10 en 10
    if ((n - 1) % 10) await T.k('ArrowRight', (n - 1) % 10, 90);
    await p.waitForTimeout(200);
    await T.k('Enter', 1, 400);
    for (let i = 0; i < 30 && !(await escenas()).includes('Dialog'); i++) await p.waitForTimeout(100);
    const d = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return { ci: d.ci, ch: d.choices ? [...d.choices] : null, txt: d.pages[d.i]?.[1] }; });
    J.log.push(`tienda: ${(d.txt || '').replace(/\n/g, ' ')}`);
    if (d.ch) {
      const quiero = opts.no ? d.ch.length - 1 : 0;
      const mov = (quiero - d.ci + d.ch.length) % d.ch.length;
      if (mov) await T.k('ArrowDown', mov, 150);
      await p.waitForTimeout(450); // las preguntas ignoran la A los primeros 0,4 s
      await T.k('Enter', 1, 500);
    }
    for (let i = 0; i < 10 && (await escenas()).includes('Dialog'); i++) await T.k('Enter', 1, 400);
    for (let i = 0; i < 20 && (await tienda())?.busy; i++) await p.waitForTimeout(100);
    return (await T.ev((k) => window.__av.bolsa[k] || 0, k)) - b0;
  };
  // pasar diálogos (A), elegir opciones (opts.elige(texto, opciones) → índice; por defecto la primera) y pelear
  J.resuelve = async (opts = {}) => {
    for (let n = 0; n < 400; n++) {
      const sc = (await escenas()).split(',');
      if (n % 60 === 59) console.log('      (resuelve largo)', sc.join(','), await J.linea());
      // opts.alCombate: quien llama se encarga del combate (capturar un legendario, por ejemplo)
      if (sc.includes('AvBattle')) { if (opts.alCombate) await opts.alCombate(); else await J.lucha(opts); continue; }
      if (sc.includes('Dialog')) {
        const d = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return { i: d.i, n: d.pages.length, txt: d.pages[d.i] ? (d.pages[d.i][0] + ': ' + d.pages[d.i][1]).replace(/\n/g, ' ') : '', choices: d.choices ? [...d.choices] : null, ci: d.ci, done: d.tw.done, last: d.i === d.pages.length - 1 }; });
        if (!J.lineas.length || J.lineas[J.lineas.length - 1] !== d.txt) J.lineas.push(d.txt);
        if (!d.done) { await p.waitForTimeout(120); if (n % 4 === 3) await T.k('Enter', 1, 100); continue; }
        if (d.choices && d.last) {
          const i = opts.elige ? opts.elige(d.txt, d.choices) : 0;
          J.log.push(`elige "${d.choices[i]}" en "${d.txt.slice(0, 50)}"`);
          const mov = (i - d.ci + d.choices.length) % d.choices.length;
          if (mov > 0) await T.k('ArrowDown', mov, 120);
          await p.waitForTimeout(250); // las preguntas ignoran la A los primeros 0,4 s
          await T.k('Enter', 1, 400);
          continue;
        }
        await T.k('Enter', 1, 260);
        continue;
      }
      const otra = sc.find((s) => !['AvWorld', 'AvHud'].includes(s));
      if (otra) { if (opts.overlay) { const r = await opts.overlay(otra); if (r === 'salir') return otra; continue; } return otra; }
      // la pantalla del final de un minijuego (finalAv): la A del primer segundo no vale; luego, A
      const fin = await T.ev(() => window.__game.scene.getScene('AvWorld')?.pantallaFinal || null);
      if (fin) {
        await J.alFinal?.(fin);
        await T.k('Enter', 1, 120);
        const sigue = await T.ev(() => !!window.__game.scene.getScene('AvWorld').pantallaFinal);
        await p.waitForTimeout(1100); await T.k('Enter', 1, 400);
        const cerrada = !(await T.ev(() => !!window.__game.scene.getScene('AvWorld').pantallaFinal));
        (J.finales ||= []).push({ titulo: fin, aIgnorada: sigue, cerrada });
        continue;
      }
      const e = await J.estado();
      if (e.busy) { await p.waitForTimeout(150); continue; }
      return null;
    }
    J.problemas.push('resuelve: no se acaba nunca'); return 'atascado';
  };
  // un combate: A en LUCHAR y en el primer ataque hasta que acaba. Si cae uno, sale el siguiente que esté en pie.
  J.combates = 0;
  J.lucha = async (opts = {}) => {
    J.combates++;
    for (let n = 0; n < 900; n++) {
      const sc = (await escenas()).split(',');
      if (!sc.includes('AvBattle')) return;
      if (n % 40 === 39) console.log('      (combate largo)', sc.join(','), await J.linea(), JSON.stringify(await T.ev(() => { const b = window.__game.scene.getScene('AvBattle'); return { mode: b.mode, busy: b.busy, sel: b.sel, msg: b.tw?.full?.slice(0, 60) }; })));
      if (sc.includes('AvParty')) {
        const k = await T.ev(() => { const s = window.__game.scene.getScene('AvParty'); const eq = window.__av.equipo; const i = eq.findIndex((m, j) => m.ps > 0 && j !== 0); return { sel: s.sel ?? 0, i: i < 0 ? 0 : i }; });
        const mv = k.i - k.sel;
        if (mv) await T.k(mv > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(mv), 120);
        await T.k('Enter', 1, 500); continue;
      }
      if (sc.includes('Dialog')) {
        const t = await J.linea();
        const ch = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return d.choices && d.i === d.pages.length - 1 && d.tw.done ? [...d.choices] : null; });
        if (ch) {
          let i = 0;
          if (/quiere aprender/.test(t)) i = ch.length - 1; // No
          else if (/Seguro que no quieres/.test(t)) i = 0; // Sí, que no lo aprenda
          else if (opts.eligeCombate) i = opts.eligeCombate(t, ch);
          if (i) await T.k('ArrowDown', i, 120);
          await T.k('Enter', 1, 400); continue;
        }
        await T.k('Enter', 1, 250); continue;
      }
      // en la lista de ataques (2 × 2), como un jugador que mira los tipos: el que más daño hace al de enfrente (con el
      // cálculo del juego: potencia, eficacia, STAB, habilidades); si ninguno hace daño, el de más potencia con PP
      const mv = await T.ev(() => {
        const b = window.__game.scene.getScene('AvBattle');
        if (b.mode !== 'moves' || b.busy) return null;
        const A = window.__AV.ataques.ataques, ats = b.b.f.yo.m.ataques;
        const dano = (a) => { try { return (A[a.id].potencia || 0) > 0 ? window.__avDano(b.b.f.yo, b.b.f.el, a.id).dano : 0; } catch { return 0; } };
        let best = -1, bd = 0;
        ats.forEach((a, i) => { const d = a.pp > 0 ? dano(a) : 0; if (d > bd) { bd = d; best = i; } });
        if (best < 0) ats.forEach((a, i) => { if (a.pp > 0 && (best < 0 || (A[a.id].potencia || 0) > (A[ats[best].id].potencia || 0))) best = i; });
        return { msel: b.msel, best };
      });
      if (mv && mv.best >= 0 && mv.best !== mv.msel) {
        if ((mv.best ^ mv.msel) & 1) await T.k('ArrowRight', 1, 120);
        if ((mv.best ^ mv.msel) & 2) await T.k('ArrowDown', 1, 120);
      }
      await T.k('Enter', 1, 220);
    }
    J.problemas.push('un combate no se acaba');
  };
  // cruzar una puerta: ir a su casilla y empujar hacia su dirección
  J.puerta = async (x, y, dir, opts = {}) => {
    const e0 = await J.estado();
    const r = await J.anda(x, y, { ...opts, aceptaCambio: true });
    if (r === 'cambio') return true;
    if (!r) return false;
    await J.paso(dir);
    for (let i = 0; i < 40; i++) { const e = await J.estado(); if (e.mapa !== e0.mapa && !e.busy) return true; if (e.esc.includes('Dialog') || e.esc.includes('AvMochila')) return 'dialogo'; await p.waitForTimeout(150); }
    return (await J.estado()).mapa !== e0.mapa;
  };
  // ir a otro mapa cruzando puertas (el camino más corto por el grafo de puertas de mapas_aventura.json; cada puerta,
  // andando hasta ella y empujando). opts.evita: mapas por los que no pasar. Devuelve true si llega.
  J.viaja = async (destino, opts = {}) => {
    for (let salto = 0; salto < 40; salto++) {
      const e = await J.estado();
      if (e.mapa === destino) return true;
      const pp = await T.ev(([dest, evita]) => {
        const M = window.__AV.mapas.mapas, w = window.__game.scene.getScene('AvWorld');
        const prev = new Map([[window.__av.mapa, null]]), q = [window.__av.mapa];
        while (q.length) {
          const m = q.shift();
          for (const d of M[m].puertas || []) {
            if (!d.a || prev.has(d.a) || evita.includes(d.a) || !M[d.a] || d.cerrada || d.proximament) continue;
            if (m === window.__av.mapa && (w.puertaBloqueada?.(d) || w.puertaFalta?.(d))) continue;
            prev.set(d.a, [m, d]); q.push(d.a);
          }
        }
        if (!prev.has(dest)) return null;
        let c = dest; while (prev.get(c)[0] !== window.__av.mapa) c = prev.get(c)[0];
        const d = prev.get(c)[1];
        // de las puertas de este mapa a ese destino, la más cerca a la que se llegue
        const todas = (M[window.__av.mapa].puertas || []).filter((x) => x.a === d.a);
        return todas.map((x) => [x.x, x.y, x.dir]);
      }, [destino, opts.evita || []]);
      if (!pp) { J.problemas.push(`${e.mapa}: no hay camino por puertas hasta ${destino}`); return false; }
      // la primera de esas puertas a la que se llega
      let hecho = false;
      for (const [x, y, dir] of pp) {
        if ((await J.estado()).mapa !== e.mapa) { hecho = true; break; } // (un combate perdido te ha llevado al centro: se vuelve a calcular)
        const r = await J.puerta(x, y, dir, opts);
        if (r === true) { hecho = true; break; }
        if (r === 'dialogo') { await J.resuelve(opts); if ((await J.estado()).mapa !== e.mapa) { hecho = true; break; } }
      }
      if (!hecho) { J.problemas.push(`${e.mapa}: no se cruza ninguna puerta hacia ${destino} (${JSON.stringify(pp)})`); return false; }
      await J.resuelve(opts);
      if (opts.alLlegar) await opts.alLlegar((await J.estado()).mapa);
    }
    return (await J.estado()).mapa === destino;
  };
  // curarse: al centro más cercano (o el que se diga) y hablar con la enfermera
  J.cura = async (centro, opts = {}) => {
    const c = centro || (await T.ev(() => window.__av.centro?.mapa)) || 'centro';
    const antes = (await J.estado()).mapa;
    if (!(await J.viaja(c, opts))) return false;
    const id = await T.ev(() => { const a = window.__game.scene.getScene('AvWorld').actors.find((r) => r.def?.accion === 'curar'); return a?.def.id; });
    const l = await J.habla(id);
    // y de vuelta adonde estabas
    if (antes !== c) await J.viaja(antes, opts);
    return (l || []).length > 0;
  };
  // partida nueva de verdad: borrar lo guardado, Aventura → PARTIDA NUEVA, la intro (chico, nombre por defecto, modo
  // normal) y hasta que se manda en el mapa
  J.nuevaPartida = async () => {
    await T.ev(() => { localStorage.removeItem('pol-historia-aventura'); localStorage.setItem('pol-historia-aventura-instalar', '1'); });
    await p.reload(); await p.waitForTimeout(1800);
    await aHistoria(T);
    for (let i = 0; i < 60 && !(await escenas()).includes('AvTitle'); i++) await p.waitForTimeout(300);
    await p.waitForTimeout(800);
    await T.k('Enter', 1, 800); // PARTIDA NUEVA (sin partida guardada es la primera)
    for (let i = 0; i < 200; i++) {
      const sc = await escenas();
      if (sc.startsWith('AvWorld') && !(await J.estado()).busy && !sc.includes('Dialog')) break;
      if (sc.includes('AvIntro') && !sc.includes('Dialog')) {
        // el nombre: la caja de texto del HTML (vacía → el nombre por defecto)
        const caja = await p.$('input');
        if (caja) { await caja.press('Enter'); await p.waitForTimeout(400); continue; }
      }
      if (sc.includes('Dialog')) { await J.resuelve({ elige: (t, ch) => (/fácil/i.test(t) ? ch.length - 1 : 0) }); continue; }
      await T.k('Enter', 1, 300);
    }
    await J.resuelve();
    return J.estado();
  };
  // guardar desde el móvil (B, arriba dos veces hasta GUARDAR, A) y recargar la página con CONTINUAR
  // capturar en el combate salvaje que esté abierto: opts.pegar = bajarle la vida antes con el ataque más flojo, sin
  // tumbarlo (se mide lo que quita el primer golpe). Tira la mejor bola que haya. Devuelve cómo acaba.
  J.captura = async (opts = {}) => {
    let psMax = 1;
    const escs = () => escenas();
    for (let n = 0; n < 2500 && (await escs()).includes('AvBattle'); n++) {
      const sc = await escs();
      if (opts.log && n % 3 === 0) console.log('   msg', await T.ev(() => window.__game.scene.getScene('AvBattle')?.tw?.full || ''), sc);
      if (sc.includes('AvBag')) {
        const k = await T.ev(() => {
          const s = window.__game.scene.getScene('AvBag'), b = window.__av.bolsa;
          const bola = b.taronja_dor > 0 ? 'taronja_dor' : b.llimona > 0 ? 'llimona' : b.mandarina > 0 ? 'mandarina' : 'taronja';
          const l = s.items || [];
          return { i: l.indexOf(bola), sel: s.sel };
        });
        if (k.i < 0) { await T.k('Escape', 1, 300); continue; }
        if (k.i !== k.sel) { await T.k(k.i > k.sel ? 'ArrowDown' : 'ArrowUp', 1, 150); continue; } // de una en una, mirando dónde está
        await T.k('Enter', 1, 500);
        continue;
      }
      if (sc.includes('Dialog') || sc.includes('AvParty')) {
        // "¿Ponerle mote?" y demás: no; lo demás, como en un combate normal
        const t = await J.linea();
        const ch = await T.ev(() => { const d = window.__game.scene.getScene('Dialog'); return d && d.choices && d.i === d.pages.length - 1 && d.tw.done ? [...d.choices] : null; });
        if (ch && /mote/i.test(t)) { await T.k('ArrowDown', ch.length - 1, 120); await T.k('Enter', 1, 400); continue; }
        if (sc.includes('AvParty')) {
          // se ha debilitado el tuyo: sacar el siguiente que aguante (sin pasarle el combate a J.lucha, que lo tumbaría)
          const k = await T.ev(() => { const s = window.__game.scene.getScene('AvParty'); const i = window.__av.equipo.findIndex((m, j) => m.ps > 0 && j !== 0); return { sel: s.sel ?? 0, i: i < 0 ? 0 : i }; });
          const mv = k.i - k.sel;
          if (mv) await T.k(mv > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(mv), 120);
          await T.k('Enter', 1, 500);
          continue;
        }
        await T.k('Enter', 1, 250);
        continue;
      }
      const st = await T.ev(() => {
        const b = window.__game.scene.getScene('AvBattle');
        if (!b || b.busy || !b.b) return null;
        const el = b.b.f.el, yo = b.b.f.yo, r = el.m, A = window.__AV.ataques.ataques, bolsa = window.__av.bolsa;
        // el ataque más fuerte que, con el golpe más alto (crítico incluido), no lo deja a 0
        let pegar = -1, mejor = -1, dormir = -1;
        yo.m.ataques.forEach((a, i) => {
          const at = A[a.id];
          if (a.pp <= 0) return;
          if (at.efecto?.dormir && (at.precision || 100) >= 50) { if (!r.estado) dormir = i; return; }
          if (!(at.potencia > 0)) return;
          const max = window.__avDano(yo, el, a.id, () => 1, true);
          const d = typeof max === 'object' ? max.d ?? max.dano : max;
          if (d < r.ps - 1 && d > mejor) { mejor = d; pegar = i; }
        });
        const hay = ['taronja_dor', 'llimona', 'mandarina', 'taronja'].some((k) => bolsa[k] > 0);
        return { mode: b.mode, sel: b.sel, msel: b.msel, ps: r.ps, estado: r.estado, hay, pegar, dormir, dor: bolsa.taronja_dor > 0 };
      });
      if (!st) { await p.waitForTimeout(150); continue; }
      if (opts.log) console.log('   captura', JSON.stringify(st), await T.ev(() => window.__game.scene.getScene('AvBattle')?.msgT?.text || ''));
      psMax = Math.max(psMax, st.ps);
      const frac = st.ps / psMax;
      // la Taronja d'Or no falla: directa. Si no: bajarle la vida sin tumbarlo, dormirlo y bolas
      let mov = -1;
      if (opts.pegar && !st.dor) {
        if (frac > 0.3 && st.pegar >= 0) mov = st.pegar;
        else if (st.dormir >= 0) mov = st.dormir;
      }
      if (st.mode === 'root') {
        const quiero = mov >= 0 ? 0 : st.hay ? 1 : 3; // sin bolas: huir
        if ((st.sel ^ quiero) & 1) await T.k('ArrowRight', 1, 120);
        if ((st.sel ^ quiero) & 2) await T.k('ArrowDown', 1, 120);
        await T.k('Enter', 1, 400);
        continue;
      }
      if (st.mode === 'moves') {
        if (mov < 0) { await T.k('Escape', 1, 300); continue; }
        if ((mov ^ st.msel) & 1) await T.k('ArrowRight', 1, 120);
        if ((mov ^ st.msel) & 2) await T.k('ArrowDown', 1, 120);
        await T.k('Enter', 1, 400);
        continue;
      }
      await T.k('Enter', 1, 250);
    }
    await J.resuelve();
  };
  // guardar desde el móvil, como un jugador (B → GUARDAR)
  J.guarda = async () => {
    await T.k('Escape', 1, 700);
    // en una sala del talaiot, B abre su pausa: el móvil es su última opción
    if (await T.ev(() => !!window.__game.scene.getScene('AvWorld').pausaSala?.isOpen)) { await T.k('ArrowDown', 2, 200); await T.k('Enter', 1, 900); }
    if (!(await escenas()).includes('AvPause')) { J.problemas.push('no se abre el móvil para guardar'); return false; }
    await T.k('ArrowUp', 2, 200);
    const sel = await T.ev(() => { const s = window.__game.scene.getScene('AvPause'); return s.lista[s.sel - s.apps.length]; });
    if (sel !== 'guardar') { J.problemas.push('el cursor no está en GUARDAR: ' + sel); return false; }
    await T.k('Enter', 1, 600);
    const t = await J.linea();
    await T.skipDialog(); await T.k('Escape', 1, 500);
    return t;
  };
  // cargar la última partida guardada (el título → CONTINUAR), como quien apaga y vuelve a encender
  J.recargaGuardada = async () => {
    await p.reload(); await p.waitForTimeout(1800);
    await aHistoria(T);
    for (let i = 0; i < 40; i++) { const sc = await escenas(); if (sc.startsWith('AvWorld')) break; if (i % 5 === 4) await T.k('Enter', 1, 300); await p.waitForTimeout(300); }
    await p.waitForTimeout(900);
    await J.resuelve();
  };
  J.guardaYRecarga = async () => {
    const t = await J.guarda();
    if (t === false) return false;
    await p.reload(); await p.waitForTimeout(1800);
    await aHistoria(T);
    for (let i = 0; i < 40; i++) { const sc = await escenas(); if (sc.startsWith('AvWorld')) break; if (i % 5 === 4) await T.k('Enter', 1, 300); await p.waitForTimeout(300); }
    await p.waitForTimeout(900);
    await J.resuelve();
    return t;
  };
  return J;
}
module.exports = { jugador, DELTAS };
