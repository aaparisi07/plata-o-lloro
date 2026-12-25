// Ningún NPC ni cartel tapa una puerta, una salida o el único paso de ningún mapa de la Aventura (iPhone 13).
// Se carga cada mapa dos veces (al principio de la partida y con las 8 medallas, porque los NPCs que salen cambian)
// y, con los actores que se ven de verdad, se mira:
//  - que no haya nadie encima de una puerta ni en la casilla de delante (por donde se entra o se sale);
//  - que desde la entrada se llegue a todas las puertas abiertas, si sin los actores se llegaba;
//  - que los actores no dejen aisladas 3 casillas o más a las que sin ellos se llegaba (un paso tapado), salvo en el
//    puzle de las pasarelas de Gregor.
// node scripts/pruebas/npcs_tapan.cjs [mapa]
const { partida } = require('./lib.cjs');
const fs = require('fs');
const path = require('path');
const MAPAS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/historia/mapas_aventura.json'), 'utf8')).mapas;
const fallos = [];
const ok = (c, m, x = '') => { if (!c || process.env.VER) console.log(c ? 'OK   ' : 'FALLO', m, x); if (!c) fallos.push(m); };
const MED = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'micro', 'metxa', 'campana'];
const ESTADOS = [
  ['principio', {}],
  ['8 medallas', { medallas: MED, flags: { inicial: true, fredy1: true, bitxodex: true, tupper: true, valenbisi: true, fredy3: true, felixDespierto: true, repelente: 99999, fallas: true, barca: true, canya: true } }],
];
// dónde aparecer en cada mapa: donde te deja una puerta que lleva a él (o su primera puerta)
function llegada(id) {
  for (const M of Object.values(MAPAS)) for (const d of M.puertas || []) if (d.a === id && d.ax != null) return [d.ax, d.ay];
  const d = (MAPAS[id].puertas || [])[0];
  return d ? [d.x, d.y] : [5, 5];
}
(async () => {
  const ids = Object.keys(MAPAS).filter((id) => !process.argv[2] || id === process.argv[2]);
  let revisados = 0;
  for (const [nombre, extra] of ESTADOS) {
    const T = await partida(extra, 30);
    for (const id of ids) {
      const [x, y] = llegada(id);
      await T.ir(id, x, y, 'down');
      const r = await T.ev((id) => {
        const w = window.__game.scene.getScene('AvWorld'), def = w.def, a = window.__av;
        if (!w.def || a.mapa !== id) return { error: `no se ha cargado (${a.mapa})` };
        const malos = [];
        const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        const visibles = w.actors.filter((r) => r.sprite?.visible !== false && r.kind !== 'roca');
        const quien = (r) => r.def?.id || r.id || r.kind;
        const abiertas = (def.puertas || []).filter((pp) => pp.a && !pp.cerrada && !pp.proximament && !w.puertaBloqueada?.(pp) && !w.puertaFalta?.(pp));
        // 1. nadie encima de una puerta ni delante de ella
        for (const pp of abiertas) {
          const [dx, dy] = D[pp.dir] || [0, 0];
          for (const [cx, cy, que] of [[pp.x, pp.y, 'encima de'], [pp.x - dx, pp.y - dy, 'delante de']]) {
            const r = visibles.find((v) => v.x === cx && v.y === cy);
            if (r) malos.push(`${quien(r)} ${que} la puerta (${pp.x},${pp.y}) → ${pp.a}`);
          }
        }
        // 2 y 3. alcance desde donde se aparece, con y sin los actores
        const alcance = (conActores) => {
          const seen = new Set([a.x + ',' + a.y]), q = [[a.x, a.y]];
          while (q.length) {
            const [x, y] = q.shift();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
              if (seen.has(k)) continue;
              const ocupada = w.actorAt(nx, ny);
              const roca = w.actors.some((r) => r.kind === 'roca' && r.x === nx && r.y === ny);
              const agua = !ocupada && w.aguaNavegable?.(nx, ny);
              const solida = roca || agua ? false : conActores ? w.solidAt(nx, ny) : (ocupada ? false : w.solidAt(nx, ny));
              if (solida) continue;
              seen.add(k); q.push([nx, ny]);
            }
          }
          return seen;
        };
        const con = alcance(true), sin = alcance(false);
        if (!def.rocasReinicio) for (const pp of abiertas) if (sin.has(pp.x + ',' + pp.y) && !con.has(pp.x + ',' + pp.y)) malos.push(`un actor no deja llegar a la puerta (${pp.x},${pp.y}) → ${pp.a}`);
        const sueltas = [...sin].filter((k) => !con.has(k) && !w.actorAt(...k.split(',').map(Number)));
        // (el gimnasio de Gregor es un puzle: los pescadores están en las pasarelas y el paso se abre girándolas desde la caseta)
        if (sueltas.length >= 3 && !def.gregor) {
          const culpables = visibles.filter((r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => sueltas.includes(`${r.x + dx},${r.y + dy}`))).map(quien);
          malos.push(`${[...new Set(culpables)].join(', ')} tapan el paso a ${sueltas.length} casillas (${sueltas.slice(0, 4).join(' ')}…)`);
        }
        return { malos, n: visibles.length, p: abiertas.length };
      }, id);
      if (r.error) { ok(false, `${nombre} · ${id}: ${r.error}`); continue; }
      revisados++;
      ok(!r.malos.length, `${nombre} · ${id}: ${r.n} actores, ${r.p} puertas`, r.malos.join(' | '));
    }
    ok(!T.errs.filter((e) => !/decode audio/.test(e)).length, `${nombre}: sin errores`, T.errs.slice(0, 3).join(' | '));
    await T.b.close();
  }
  console.log(`${revisados} mapas revisados`);
  console.log(fallos.length ? `NPCS TAPAN: ${fallos.length} FALLOS` : 'NPCS TAPAN OK');
  process.exit(fallos.length ? 1 : 0);
})();
