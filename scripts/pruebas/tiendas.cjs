// Comprar en todas las tiendas de la Aventura como un jugador (iPhone 13): hablar con el dependiente, «¿Cuántas?»,
// «¿Seguro?». En cada una: 3 del primer objeto (cobra 3 veces el precio), 1 diciendo No (no compra nada) y 12 de
// otro (▲ de 10 en 10). También la recepción de la Liga. node scripts/pruebas/tiendas.cjs [mapa]
const { partida } = require('./lib.cjs');
const { jugador } = require('./jugar.cjs');
const fs = require('fs');
const path = require('path');
const MAPAS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/historia/mapas_aventura.json'), 'utf8')).mapas;
const R = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/historia/reglas_aventura.json'), 'utf8'));
const fallos = [];
const ok = (c, m, x = '') => { console.log(c ? 'OK   ' : 'FALLO', m, x); if (!c) fallos.push(m); };
(async () => {
  const tiendas = [];
  for (const [id, M] of Object.entries(MAPAS)) for (const n of M.npcs || []) if (n.accion === 'tienda' || n.accion === 'recepcionLiga') tiendas.push({ mapa: id, npc: n.id, lista: n.lista || 'estanco', x: n.x, y: n.y });
  ok(tiendas.length >= 10, `${tiendas.length} tiendas`);
  const MED = ['careta', 'coixi', 'manega', 'xiulet', 'cotxet', 'micro', 'metxa', 'campana'];
  for (const t of tiendas.filter((t) => !process.argv[2] || t.mapa === process.argv[2])) {
    const T = await partida({ medallas: MED, mapa: t.mapa, x: t.x, y: t.y + 3, dir: 'up', plata: 9000 }, 40);
    const J = jugador(T);
    const lista = R.tienda[t.lista].filter((k) => !R.objetos[k].clave);
    const [a, b] = [lista[0], lista[2] || lista[1]];
    const precio = (k) => R.objetos[k].precio;
    let p0 = await T.ev(() => window.__av.plata);
    let cuantas = 0;
    await J.habla(t.npc, { overlay: async (s) => {
      if (s !== 'AvShop') return 'salir';
      cuantas = await J.compra(a, 3);
      const p1 = await T.ev(() => window.__av.plata);
      ok(cuantas === 3 && p0 - p1 === 3 * precio(a), `${t.mapa}: 3 × ${a} por ${3 * precio(a)}`, `${cuantas} por ${p0 - p1}`);
      const no = await J.compra(b, 1, { no: true });
      ok(no === 0 && (await T.ev(() => window.__av.plata)) === p1, `${t.mapa}: diciendo No no compra`);
      const doce = await J.compra(b, 12);
      const p2 = await T.ev(() => window.__av.plata);
      ok(doce === 12 && p1 - p2 === 12 * precio(b), `${t.mapa}: 12 × ${b} por ${12 * precio(b)}`, `${doce} por ${p1 - p2}`);
      await T.k('Escape', 1, 600);
      return 'salir';
    } });
    await J.resuelve();
    const e = await J.estado();
    ok(e.esc === 'AvWorld' && !e.busy, `${t.mapa}: al salir de la tienda se vuelve al mapa`, JSON.stringify(e));
    ok(!J.problemas.length && !T.errs.filter((x) => !/decode audio/.test(x)).length, `${t.mapa}: sin problemas`, JSON.stringify([J.problemas, T.errs]).slice(0, 200));
    await T.b.close();
  }
  console.log(fallos.length ? `TIENDAS: ${fallos.length} FALLOS` : 'TIENDAS OK');
  process.exit(fallos.length ? 1 : 0);
})();
