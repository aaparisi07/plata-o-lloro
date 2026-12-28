// QA final, bloque 3 (docs/aventura-qa-final.md): barre los mapas de la Aventura buscando casillas que se pisan
// debajo de un edificio u objeto (tejados, fachadas, cajas, barriles, antorchas, espejos, bancos, sofás...).
// Sin navegador: lee mapas_aventura.json, los PNG de public/assets y la lógica de colisión (src/systems/avmapa.js).
// Una casilla cuenta como "tapada" si el dibujo del objeto cubre más del 40 % de ella. Se permite pisar:
// objetos de suelo (alfombras), 'atraves' (mostradores), 'encima' (puentes), los que se abren o cambian ('id',
// 'cerrojo', puertas), las copas de los árboles, farolas y banderines (se pasa por detrás), y las casillas de al
// lado de una puerta, NPC, cartel o evento (para no dejar a nadie sin poder hablarle). El arreglo son las listas
// 'tapados' de cada mapa (sólidas en src/systems/avmapa.js), calculadas sin cortar ningún camino.
// Uso: node scripts/pruebas/colisiones_mapas.cjs [VER=1 para listar cada casilla]
const { readFileSync, existsSync } = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const RAIZ = path.join(__dirname, '../../');
const T = 16;
const NO = /palmera|naranjo|olivo|pino|sauce|alamo|almendro|higuera|arbol|farola|bander|puente|arco|cinta|villa_notas|escalera|borde|lampara|luciernaga/;
(async () => {
  const { readMap } = await import(path.join(RAIZ, 'src/systems/avmapa.js'));
  const MAPAS = JSON.parse(readFileSync(path.join(RAIZ, 'src/data/historia/mapas_aventura.json')));
  const cache = new Map();
  const png = (img) => {
    if (cache.has(img)) return cache.get(img);
    const f = path.join(RAIZ, 'public/assets', `${img}.png`);
    const p = existsSync(f) ? PNG.sync.read(readFileSync(f)) : null;
    cache.set(img, p);
    return p;
  };
  let total = 0, mapasMal = 0, sinPng = new Set();
  const informe = [];
  for (const [id, def] of Object.entries(MAPAS.mapas)) {
    if (!def.filas) continue;
    const M = readMap(def, MAPAS);
    const puertas = new Set();
    const SALTA = new Set(['objetos', 'filas', 'rotulos', 'objetivos', 'alfombras', 'tapados', 'marzSombras', 'bordesPared', 'caminoLuz']);
    const pon = (x, y) => { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) puertas.add(`${x + dx},${y + dy}`); };
    const puntos = (o) => {
      if (Array.isArray(o)) { if (o.length === 2 && o.every(Number.isInteger)) pon(o[0], o[1]); else o.forEach(puntos); return; }
      if (o && typeof o === 'object') {
        if (Number.isInteger(o.x) && Number.isInteger(o.y)) pon(o.x, o.y);
        for (const [k, v] of Object.entries(o)) if (!SALTA.has(k)) puntos(v);
      }
    };
    puntos(def);
    for (const d of Object.values(MAPAS.mapas)) for (const p of d.puertas || []) if (p.a === id && Number.isInteger(p.ax)) pon(p.ax, p.ay);
    const pisable = new Set((def.pisable || []).map(([x, y]) => `${x},${y}`)); // 'pisable': taparlas cortaría el único paso
    const malas = [];
    for (const o of def.objetos || []) {
      if (o.suelo || o.atraves || o.encima || o.id || o.cerrojo || o.img.includes('puerta') || NO.test(o.img)) continue;
      const p = png(o.img);
      if (!p) { sinPng.add(o.img); continue; }
      const cols = Math.max(1, Math.ceil(p.width / T));
      const x0 = o.col * T + Math.floor((cols * T - p.width) / 2) + (o.dx || 0), y0 = (o.fila + 1) * T - p.height;
      const tx0 = Math.floor(x0 / T), tx1 = Math.floor((x0 + p.width - 1) / T), ty0 = Math.floor(y0 / T), ty1 = o.fila;
      for (let ty = Math.max(0, ty0); ty <= ty1 && ty < M.H; ty++) {
        for (let tx = Math.max(0, tx0); tx <= tx1 && tx < M.W; tx++) {
          if (M.solid[ty * M.W + tx] || puertas.has(`${tx},${ty}`) || pisable.has(`${tx},${ty}`)) continue;
          let n = 0;
          for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
            const ix = tx * T + px - x0, iy = ty * T + py - y0;
            if (ix < 0 || iy < 0 || ix >= p.width || iy >= p.height) continue;
            if (p.data[(iy * p.width + ix) * 4 + 3] > 128) n++;
          }
          if (n > 0.4 * T * T) malas.push([tx, ty, o.img]);
        }
      }
    }
    const uniq = [...new Map(malas.map((m) => [`${m[0]},${m[1]}`, m])).values()];
    if (uniq.length) { mapasMal++; total += uniq.length; informe.push(`${id}: ${uniq.length} (${[...new Set(uniq.map((m) => m[2].split('/').pop()))].slice(0, 6).join(', ')})`); if (process.env.VER) console.log(id, JSON.stringify(uniq)); }
  }
  informe.forEach((l) => console.log('  ' + l));
  if (sinPng.size) console.log('sin PNG (no se miran):', [...sinPng].join(', '));
  const ok = total === 0;
  console.log(`${ok ? 'OK   ' : 'FALLA'} ningún mapa deja pisar casillas tapadas por un edificio u objeto (${total} casillas en ${mapasMal} mapas de ${Object.keys(MAPAS.mapas).length})`);
  console.log(ok ? 'COLISIONES OK' : 'COLISIONES: 1 FALLOS');
  process.exit(ok ? 0 : 1);
})();
