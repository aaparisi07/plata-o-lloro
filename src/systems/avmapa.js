// Lee un mapa de la Aventura (src/data/historia/mapas_aventura.json): las filas dibujadas con la leyenda, las
// casillas que no se pisan, la hierba y la casilla de cada cosa. Sin Phaser (lo usa también la simulación).

export function readMap(def, all) {
  const L = all.leyenda;
  const rows = def.filas;
  const H = rows.length, W = rows[0].length;
  const cell = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : L[rows[y][x]] || L[',']);
  const solid = new Uint8Array(W * H);
  const grass = new Array(W * H).fill(null);
  const trees = [];
  const over = new Uint8Array(W * H); // casillas por encima de las que se habla (mostradores)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = cell(x, y);
      if (c.solido) solid[y * W + x] = 1;
      if (c.hierba) grass[y * W + x] = c.hierba;
      if (c.arbol) trees.push([x, y]);
    }
  }
  for (const o of def.objetos || []) {
    if (!o.s) continue;
    const [x0, y0, x1, y1] = o.s;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x >= 0 && y >= 0 && x < W && y < H) { solid[y * W + x] = 1; if (o.atraves) over[y * W + x] = 1; }
      }
    }
  }
  for (const [x, y] of def.antorchas || []) solid[y * W + x] = 1;
  // casillas tapadas por tejados, fachadas y muebles (QA final; scripts/pruebas/colisiones_mapas.cjs)
  for (const [x, y] of def.tapados || []) solid[y * W + x] = 1;
  const m = { def, W, H, rows, cell, solid, grass, trees, over };
  // cuántas casillas de hierba hay que pisar como mínimo para cruzar (para la simulación de equilibrio)
  if (def.cruce) m.hierbaMinima = minGrass(m, def.cruce.desde, def.cruce.hasta);
  return m;
}

// 0-1 BFS: coste 1 por casilla de hierba, 0 por las demás
function minGrass(m, [sx, sy], [tx, ty]) {
  const dist = new Array(m.W * m.H).fill(Infinity);
  const dq = [[sx, sy]];
  dist[sy * m.W + sx] = 0;
  while (dq.length) {
    const [x, y] = dq.shift();
    const d = dist[y * m.W + x];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H || m.solid[ny * m.W + nx]) continue;
      const c = m.grass[ny * m.W + nx] ? 1 : 0;
      if (d + c < dist[ny * m.W + nx]) {
        dist[ny * m.W + nx] = d + c;
        if (c) dq.push([nx, ny]); else dq.unshift([nx, ny]);
      }
    }
  }
  return dist[ty * m.W + tx];
}
