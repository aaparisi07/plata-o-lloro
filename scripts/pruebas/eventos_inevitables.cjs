// Los eventos que cortan el paso (Fredy en cada salida, la iaia, "sin bicho no sales") no se pueden rodear:
// desde cualquier otra puerta del mapa no se llega a la puerta que guardan sin pisar una de sus casillas.
// Lo encontró el repaso general: en Burjassot se llegaba a la Ruta 3 por (13,1)→(14,1) sin pasar por Fredy 3.
// Uso: node scripts/pruebas/eventos_inevitables.cjs
const { partida } = require('./lib.cjs');
(async () => {
  const T = await partida({}, 30);
  const mapas = await T.ev(() => Object.entries(window.__AV.mapas.mapas).filter(([, m]) => (m.eventos || []).some((e) => ['fredy', 'fredy2', 'sinBicho'].includes(e.accion))).map(([id]) => id));
  let mal = 0;
  for (const id of mapas) {
    const e0 = await T.ev((id) => { const e = window.__AV.mapas.mapas[id].eventos[0]; return [e.x, e.y]; }, id);
    await T.ir(id, 2, 2);
    const r = await T.ev(() => {
      const w = window.__game.scene.getScene('AvWorld'), m = w.def;
      const ev = m.eventos.filter((e) => ['fredy', 'fredy2', 'sinBicho'].includes(e.accion));
      const puertas = (m.puertas || []).filter((d) => d.a);
      const e0 = ev[0], cx = (e0.x + (e0.hasta_x ?? e0.x)) / 2, cy = (e0.y + (e0.hasta_y ?? e0.y)) / 2, dist = (d) => Math.abs(d.x - cx) + Math.abs(d.y - cy);
      const guarda = puertas.slice().sort((a, b) => dist(a) - dist(b))[0];
      const meta = puertas.filter((d) => d.a === guarda.a), otras = puertas.filter((d) => d.a !== guarda.a);
      const evk = new Set(); for (const e of ev) for (let x = e.x; x <= (e.hasta_x ?? e.x); x++) for (let y = e.y; y <= (e.hasta_y ?? e.y); y++) evk.add(x + ',' + y);
      const seen = new Set(otras.map((d) => d.x + ',' + d.y)), q = otras.map((d) => [d.x, d.y]);
      while (q.length) {
        const [x, y] = q.shift();
        if (meta.some((d) => d.x === x && d.y === y)) return { accion: e0.accion, guarda: guarda.a, fuga: [x, y] };
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (seen.has(k) || evk.has(k)) continue;
          const esPuerta = puertas.some((d) => d.x === nx && d.y === ny);
          if (!esPuerta && (w.solidAt(nx, ny) && !w.actorAt(nx, ny))) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      return { accion: e0.accion, guarda: guarda.a, fuga: null };
    });
    const bien = !r.fuga;
    if (!bien) mal++;
    console.log(`${bien ? 'OK   ' : 'FALLA'} ${id}: ${r.accion} guarda la salida a ${r.guarda}${r.fuga ? ` y se rodea hasta (${r.fuga})` : ''}`);
  }
  console.log(mal ? 'EVENTOS FALLA' : 'EVENTOS OK');
  await T.b.close(); process.exit(mal ? 1 : 0);
})();
