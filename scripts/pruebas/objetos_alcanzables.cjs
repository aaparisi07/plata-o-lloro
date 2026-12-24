// Todos los objetos del suelo de la Aventura se pueden coger: desde una puerta del mapa se llega a su casilla andando,
// o en barca en los mapas con barca (aguaNavegable). Del repaso general: la Coca de llanda de la isla de la
// Ruta 4 parecía imposible de coger porque la revisión de mapas no contaba el agua navegable (sí que hay barca).
// Partida de campeón, con todo abierto. Uso: node scripts/pruebas/objetos_alcanzables.cjs
const { partida } = require('./lib.cjs');
(async () => {
  const T = await partida({ medallas: ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'ham', 'micro', 'metxa'] }, 60);
  await T.ev(() => Object.assign(window.__av.flags, { campeon: true, barca: true, canya: true, valenbisi: true }));
  const mapas = await T.ev(() => Object.entries(window.__AV.mapas.mapas).filter(([, m]) => (m.suelo || []).length).map(([id]) => id));
  let mal = 0, total = 0;
  for (const id of mapas) {
    const ini = await T.ev((id) => { const m = window.__AV.mapas.mapas[id]; const d = (m.puertas || []).find((q) => q.a) || { x: m.inicio?.[0] ?? 2, y: m.inicio?.[1] ?? 2 }; return [d.x, d.y]; }, id);
    await T.ir(id, ini[0], ini[1]);
    const r = await T.ev(() => {
      const w = window.__game.scene.getScene('AvWorld'), a = window.__av, def = w.def;
      // los hoyos del talaiot se tapan con las rocas (el puzle): cuentan como pisables
      const libre = (x, y) => !w.solidAt(x, y) || (def.hoyos && w.hoyoAbierto(x, y)) || w.actorAt(x, y) || w.aguaNavegable?.(x, y) || w.actors.some((r) => r.kind === 'roca' && r.x === x && r.y === y);
      const seen = new Set([a.x + ',' + a.y]), q = [[a.x, a.y]];
      while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (seen.has(k) || !libre(nx, ny)) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      return (def.suelo || []).map((o) => ({ id: o.id, x: o.x, y: o.y, ok: seen.has(o.x + ',' + o.y) }));
    });
    for (const o of r) { total++; if (!o.ok) { mal++; console.log(`FALLA ${id}: no se llega a ${o.id} (${o.x},${o.y})`); } }
  }
  console.log(`${total} objetos en ${mapas.length} mapas`);
  console.log(mal ? 'OBJETOS FALLA' : 'OBJETOS OK');
  await T.b.close(); process.exit(mal ? 1 : 0);
})();
