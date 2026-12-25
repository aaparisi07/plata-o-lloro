// Prueba de los atlas (docs/aventura-carga.md), en el iPhone 13 simulado:
//  1. ningún gráfico sale con el cuadro verde de "falta textura": se recorren el título, el mapa, el móvil y sus
//     pantallas, un combate y la Bitxodex, y en cada una se miran todos los objetos que se ven;
//  2. ningún gráfico sale en blanco ni cambiado: con todo cargado, cada textura que ha salido de un atlas se compara
//     píxel a píxel con su PNG original de public/assets;
//  3. sin avisos de Phaser de texturas que no existen;
//  4. lo mismo con la red lenta y la caché vacía, y sin las hojas de los atlas (texturas_lentas.cjs: continuar,
//     todos los menús, la mochila con todos los objetos y el equipo). RAPIDO=1 se lo salta.
// node scripts/pruebas/texturas_atlas.cjs
const { partida } = require('./lib.cjs');
const fallos = [];
const ok = (c, m) => { console.log(c ? '  ok ' : '  MAL', m); if (!c) fallos.push(m); };
(async () => {
  const T = await partida({}, 20);
  const avisos = [];
  T.p.on('console', (m) => { if (/missing|not found|Texture key|frame/i.test(m.text())) avisos.push(m.text()); });
  const verdes = async (donde) => {
    const r = await T.ev(() => {
      const malos = [];
      const mira = (o, sc) => {
        if (!o) return;
        if (o.list) o.list.forEach((x) => mira(x, sc));
        if (o.texture && (o.texture.key === '__MISSING' || o.texture.key === '__DEFAULT') && o.visible !== false && o.type !== 'Graphics') malos.push(`${sc}:${o.type}`);
      };
      for (const s of window.__game.scene.getScenes(true)) s.children.list.forEach((o) => mira(o, s.scene.key));
      return malos;
    });
    ok(r.length === 0, `${donde}: sin cuadros de "falta textura" ${r.slice(0, 5).join(' ')}`);
  };
  await verdes('mapa (Paterna)');
  await T.ir('marxalenes', 23, 12, 'down'); await verdes('mapa (Marxalenes)');
  await T.ir('centro', 7, 9, 'up'); await verdes('centro');
  // el móvil y sus pantallas
  const abre = async (k, d = {}) => {
    await T.ev(([k, d]) => { const w = window.__game.scene.getScene('AvWorld'); w.busy = false; w.overlay(k, d); }, [k, d]);
    await T.p.waitForTimeout(1200);
    await verdes(k);
    await T.ev((k) => { const s = window.__game.scene.getScene(k); s.scene.stop(); window.__game.scene.getScene('AvWorld').busy = false; }, k);
    await T.p.waitForTimeout(200);
  };
  for (const k of ['AvPause', 'AvParty', 'AvBag', 'AvDex', 'AvCarnet', 'AvMapa', 'AvGrupo', 'AvTipos', 'AvTrastero']) await abre(k, { modo: 'mapa' });
  // un combate
  await T.ir('ruta4', 30, 12, 'left');
  await T.ev(() => { const w = window.__game.scene.getScene('AvWorld'); w.battle({ tipo: 'entrenador', id: 'runner_r4a' }); });
  for (let i = 0; i < 40; i++) { const m = await T.ev(() => window.__game.scene.getScene('AvBattle')?.mode); if (m === 'root') break; await T.k('Enter', 1, 250); }
  await verdes('combate');
  await T.p.screenshot({ path: '/tmp/pruebas-aventura/atlas_combate.png' });
  // 2. píxel a píxel: todas las texturas que vienen de un atlas, contra su PNG suelto
  const r = await T.ev(async () => {
    const tm = window.__game.textures;
    const base = `${location.pathname.replace(/[^/]*$/, '')}assets/`;
    let comparadas = 0;
    const distintas = [];
    const ctxDe = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
    for (const key of tm.getTextureKeys()) {
      const t = tm.get(key);
      const src = t.getSourceImage();
      if (!(src instanceof HTMLCanvasElement) || !src.__rel) continue;
      const im = new Image();
      im.src = base + src.__rel;
      try { await im.decode(); } catch { distintas.push(`${key} (no se abre el original)`); continue; }
      if (im.width !== src.width || im.height !== src.height) { distintas.push(`${key} tamaño`); continue; }
      const a = ctxDe(im.width, im.height); a.drawImage(im, 0, 0);
      const da = a.getImageData(0, 0, im.width, im.height).data;
      const db = src.getContext('2d').getImageData(0, 0, im.width, im.height).data;
      let dif = 0, vis = 0;
      for (let i = 0; i < da.length; i += 4) {
        if (da[i + 3] > 0) vis++;
        if (da[i + 3] === 0 && db[i + 3] === 0) continue;
        if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2] || da[i + 3] !== db[i + 3]) dif++;
      }
      let visB = 0; for (let i = 3; i < db.length; i += 4) if (db[i] > 0) visB++;
      if (dif || (vis > 0 && visB === 0)) distintas.push(`${key} (${dif} píxeles)`);
      comparadas++;
    }
    return { comparadas, distintas };
  });
  ok(r.comparadas > 400 && r.distintas.length === 0, `${r.comparadas} texturas de atlas iguales a su PNG original ${r.distintas.slice(0, 8).join(', ')}`);
  ok(avisos.length === 0, `sin avisos de texturas: ${avisos.slice(0, 3).join(' | ')}`);
  ok(T.errs.length === 0, `sin errores: ${T.errs.slice(0, 3).join(' | ')}`);
  await T.b.close();
  if (!process.env.RAPIDO) {
    const r4 = require('child_process').spawnSync('node', [require('path').join(__dirname, 'texturas_lentas.cjs')], { encoding: 'utf8', timeout: 2400000 });
    process.stdout.write((r4.stdout || '').split('\n').filter((l) => /MAL|ok /.test(l)).map((l) => `  (lenta)${l}`).join('\n') + '\n');
    ok(r4.status === 0, 'con la red lenta, la caché vacía y sin hojas de atlas: sin cuadros negros (texturas_lentas.cjs)');
  }
  console.log(fallos.length ? `FALLOS (${fallos.length})` : 'TEXTURAS OK');
  process.exit(fallos.length ? 1 : 0);
})();
