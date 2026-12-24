// Lo que comparten los recorridos de la fase 11 (recorrido_*.cjs): ok/fin, fotos, el equipo, los objetos y la
// revisión de cada mapa al llegar (NPCs a menos de 2 del borde, NPCs que tapan el paso, puertas sin felpudo o flecha).
const { DIR } = require('./lib.cjs');
const CLAVES = ['guantes', 'bolsasVacio', 'pulseraOblit', 'cajaEnsaimadas', 'sudadera', 'ensaimadasMadre'];

function comun(T, J, nombre) {
  const p = T.p;
  let fallos = 0;
  const ok = (n, c, x = '') => { console.log((c ? 'OK    ' : 'FALLA ') + n + ' ' + (x || '')); if (!c) fallos++; return c; };
  const foto = (f) => p.screenshot({ path: DIR + f + '.png' });
  // el equipo: tres bichos fuertes con los ataques de más potencia delante (como los pondría quien juega)
  const equipoFuerte = (n, ids = ['brasilla', 'petardet', 'colomet']) => T.ev(([n, ids]) => {
    const crear = window.__avCrear, A = window.__AV.ataques.ataques;
    window.__av.equipo = ids.map((id, i) => {
      const m = crear(id, n - i);
      m.ataques.sort((a, b) => (A[b.id].potencia || 0) - (A[a.id].potencia || 0));
      return m;
    });
  }, [n, ids]);
  const objetos = () => T.ev((CLAVES) => ({ bolsa: { ...window.__av.bolsa }, claves: CLAVES.filter((k) => window.__av.flags[k]), equipo: window.__av.equipo.length + window.__av.trastero.length }), CLAVES);
  // al llegar a un mapa: lo que se ve en el juego (actores de verdad, puertas con flecha y felpudo)
  const revisaMapa = async (id) => {
    const r = await T.ev(() => {
      const w = window.__game.scene.getScene('AvWorld'), M = w.M, def = w.def, a = window.__av;
      const malos = [];
      const visibles = w.actors.filter((r) => r.sprite?.visible !== false && r.kind !== 'roca');
      // a menos de 2 del borde (fuera)
      if (def.exterior) for (const r of visibles) if (r.x < 2 || r.y < 2 || r.x > M.W - 3 || r.y > M.H - 3) malos.push(`${r.def?.id || r.kind} a menos de 2 casillas del borde (${r.x},${r.y})`);
      // ¿algún NPC tapa el paso? casillas a las que se llega sin NPCs y no con ellos
      const alcance = (conActores) => {
        const seen = new Set([a.x + ',' + a.y]), q = [[a.x, a.y]];
        while (q.length) {
          const [x, y] = q.shift();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
            if (seen.has(k)) continue;
            const ocupada = w.actorAt(nx, ny);
            // las rocas que se empujan no cuentan: se apartan (los puzles de la cueva y del talaiot)
            const roca = w.actors.some((r) => r.kind === 'roca' && r.x === nx && r.y === ny);
            // en un mapa con barca, el agua navegable también cuenta (las islas de la Ruta 4 y la Ruta 7)
            const agua = !ocupada && w.aguaNavegable?.(nx, ny);
            const solida = roca || agua ? false : conActores ? w.solidAt(nx, ny) : (ocupada ? false : w.solidAt(nx, ny));
            if (solida) continue;
            seen.add(k); q.push([nx, ny]);
          }
        }
        return seen;
      };
      const con = alcance(true), sin = alcance(false);
      // las casillas sueltas detrás de un mostrador (sin salida, solo se llega por donde está el NPC) no cuentan;
      // sí una puerta o un trozo de mapa de 3 casillas o más
      const puertas = new Set((def.puertas || []).map((d) => d.x + ',' + d.y));
      const sueltas = [...sin].filter((k) => !con.has(k) && !w.actorAt(...k.split(',').map(Number)));
      const tapadas = sueltas.length >= 3 ? sueltas : sueltas.filter((k) => puertas.has(k));
      if (tapadas.length) {
        const culpables = visibles.filter((r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tapadas.includes(`${r.x + dx},${r.y + dy}`))).map((r) => r.def?.id || r.kind);
        malos.push(`NPCs que tapan el paso a ${tapadas.length} casillas (${tapadas.slice(0, 4).join(' ')}…): ${[...new Set(culpables)].join(', ')}`);
      }
      // ¿se llega al lado de cada NPC y a cada puerta?
      // un entrenador ya ganado al que no se llega no molesta (los de Gregor, tras girar las pasarelas)
      const ganado = (r) => r.kind === 'trainer' && window.__av.vencidos.includes(r.id || r.def?.id);
      for (const r of visibles) if (!def.rocasReinicio && !ganado(r) && ![[1, 0], [-1, 0], [0, 1], [0, -1], [0, 2], [0, -2]].some(([dx, dy]) => con.has(`${r.x + dx},${r.y + dy}`))) malos.push(`no se llega a ${r.def?.id || r.kind} (${r.x},${r.y})`);
      const abiertas = (def.puertas || []).filter((pp) => pp.a && !pp.cerrada && !pp.proximament && !w.puertaBloqueada?.(pp) && !w.puertaFalta?.(pp));
      for (const pp of abiertas) {
        // en las salas del talaiot, a la puerta de arriba se llega resolviendo las piedras
        if (!con.has(pp.x + ',' + pp.y) && !def.rocasReinicio) malos.push(`no se llega a la puerta (${pp.x},${pp.y}) → ${pp.a}`);
        if (!w.entradas.some((e) => e.casillas.some(([x, y]) => x === pp.x && y === pp.y))) malos.push(`puerta (${pp.x},${pp.y}) sin flecha`);
        const dest = window.__AV.mapas.mapas[pp.a];
        if (def.exterior && dest && !dest.exterior && !w.children.list.some((o) => o.texture?.key === 'kit_felpudo_entrada' && o.x === pp.x * 16 && o.y === pp.y * 16)) malos.push(`puerta (${pp.x},${pp.y}) sin felpudo`);
      }
      return { malos, npcs: visibles.length, puertas: abiertas.length };
    });
    ok(`mapa ${id}: ${r.npcs} NPCs y ${r.puertas} puertas en orden`, !r.malos.length, r.malos.join(' | '));
  };
  // VOLCADO=ruta: guarda la partida (window.__av) al empezar y al acabar el tramo, para ver qué cambia al jugarlo
  // (lo usa scripts/tramos_aventura.mjs con los viajes)
  const volcado = process.env.VOLCADO;
  const vuelca = async (k) => { if (volcado) require('fs').writeFileSync(`${volcado}_${k}.json`, await T.ev(() => JSON.stringify(window.__av))); };
  const inicioVolcado = vuelca('inicio');
  const fin = async () => {
    await inicioVolcado; await vuelca('fin');
    if (J.problemas.length) { console.log('PROBLEMAS AL JUGAR:\n  ' + J.problemas.join('\n  ')); }
    T.errs = T.errs.filter((e) => !/decode audio/.test(e)); // el Chromium de las pruebas no decodifica el audio
    console.log('ERRS', JSON.stringify(T.errs));
    console.log(fallos || T.errs.length || J.problemas.length ? `${nombre} FALLA` : `${nombre} OK`);
    process.exit(0);
  };
  // el equipo que llevas, a nivel n (los mismos bichos; lo único que no se juega en los recorridos largos: entrenar)
  const subeNivel = (n) => T.ev((n) => {
    const crear = window.__avCrear;
    window.__av.equipo = window.__av.equipo.map((m) => {
      if (m.nivel >= n) return m;
      const nm = crear(m.id, n);
      return Object.assign(nm, { apodo: m.apodo, brillante: m.brillante });
    });
  }, n);
  // la partida guardada de ahora, a un fichero (para que el tramo siguiente empiece desde aquí)
  // guarda desde el móvil (como un jugador) y copia la partida a un fichero para el tramo siguiente
  const guardaAqui = async (f) => {
    await J.guarda();
    const s = await T.ev(() => localStorage.getItem('pol-historia-aventura'));
    require('fs').writeFileSync(f, s);
  };
  return { ok, foto, equipoFuerte, subeNivel, objetos, revisaMapa, fin, guardaAqui, vistos: new Set(), fallos: () => fallos };
}

// empezar un tramo desde la partida que dejó el anterior (partidas/<f>.json): se mete en el navegador y CONTINUAR
comun.desde = async (f) => {
  const { open } = require('./lib.cjs');
  const T = await open();
  const s = require('fs').readFileSync(require('path').join(__dirname, 'partidas', f + '.json'), 'utf8');
  await T.ev((x) => { localStorage.setItem('pol-historia-aventura', x); localStorage.setItem('pol-historia-aventura-consejo', '1'); }, s);
  await T.p.reload(); await T.p.waitForTimeout(1500);
  await T.k('Enter'); await T.p.waitForTimeout(700); await T.k('ArrowDown', 2); await T.k('Enter');
  for (let i = 0; i < 40; i++) { const sc = await T.scenes(); if (sc.startsWith('AvWorld')) break; if (i % 5 === 4) await T.k('Enter', 1, 300); await T.p.waitForTimeout(300); }
  await T.skipDialog(); await T.p.waitForTimeout(800); await T.skipDialog();
  return T;
};

// el minijuego de la mochila con la cruceta (abrigo, botas, bufanda girada, cargador, pierogi y enano)
comun.mochila = async (T, J, ok, foto) => {
  const p = T.p;
  const M = () => T.ev(() => { const m = window.__game.scene.getScene('AvMochila'); return { i: m.i, barra: m.barra, px: m.px, py: m.py, fin: m.fin, pausa: m.pausa.isOpen, tiempo: m.tiempo }; });
  await p.waitForTimeout(500);
  await foto('r_mochila');
  // B: la pausa (el tiempo se para), y Seguir
  await T.k('Escape', 1, 300);
  const t0 = (await M()).tiempo; await p.waitForTimeout(1600); const m1 = await M();
  ok('mochila: B abre la pausa y para el tiempo', m1.pausa && m1.tiempo === t0, JSON.stringify(m1));
  await foto('r_mochila_pausa');
  await T.k('Enter', 1, 300);
  ok('mochila: Seguir cierra la pausa', !(await M()).pausa);
  // cada pieza: girar con el botón GIRAR (abajo hasta los botones, A, arriba) y luego a su sitio
  const pon = async (x, y, giros = 0) => {
    if (giros) {
      await T.k('ArrowDown', 6, 80);
      const b = (await M()).barra; if (b !== 'girar') ok('mochila: abajo desde la última fila llega a GIRAR', false, b);
      await T.k('Enter', giros, 150); await T.k('ArrowUp', 1, 80);
    }
    await T.k('ArrowUp', 6, 60); await T.k('ArrowLeft', 6, 60);
    await T.k('ArrowRight', x, 90); await T.k('ArrowDown', y, 90); await T.k('Enter', 1, 200);
  };
  await pon(0, 0); await pon(2, 0); await pon(4, 0, 1); await pon(2, 2); await pon(0, 3); await pon(2, 3);
  await p.waitForTimeout(150);
  const mf = await M();
  ok('mochila: todo cabe y sale la pantalla del final', mf.fin && mf.i >= 6, JSON.stringify(mf));
  await foto('r_mochila_final');
  // la A del final no vale durante 1 s
  await T.k('Enter', 1, 100);
  ok('mochila: la A del primer segundo no cierra el final', (await T.scenes()).includes('AvMochila'));
  await p.waitForTimeout(1100);
  await T.k('Enter', 1, 400);
  for (let i = 0; i < 10 && (await T.scenes()).includes('AvMochila'); i++) await p.waitForTimeout(200);
  ok('la mochila se cierra bien', !(await T.scenes()).includes('AvMochila'));
};
module.exports = comun;
