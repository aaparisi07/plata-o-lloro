// Pruebas de los bloqueos de la noche en un iPhone 13 simulado: npm run prueba:bloqueos
//   solo=5        solo las pruebas cuyo nombre empieza por "5"
//   url=http://…  contra una versión ya servida (si no, compila la de ahora)
import assert from 'node:assert/strict';
import { abrir, cerrar, args } from './navegador.mjs';

const { page, fin } = await abrir();
const espera = (ms) => page.waitForTimeout(ms);
const A = async (n = 1, ms = 480) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Enter'); await espera(ms); } };
const B = async (ms = 480) => { await page.keyboard.press('Escape'); await espera(ms); };
const tecla = async (k, ms = 80) => { await page.keyboard.press(k, { delay: 40 }); await espera(ms); };
// ejecuta algo con la escena: esc('Battle', 's => s.mode')
const esc = (k, f, arg) => page.evaluate(`(${f})(__game.scene.getScene('${k}'), ${JSON.stringify(arg ?? null)})`);
const activa = (k) => page.evaluate((x) => __game.scene.isActive(x), k);
const hasta = (f, ms = 8000, arg) => page.waitForFunction(f, arg, { timeout: ms });
const estado = () => page.evaluate(() => JSON.parse(JSON.stringify(__state)));
const guardada = () => page.evaluate(() => JSON.parse(localStorage.getItem('plata-o-lloro:noche'))?.state || null);
// tocar la pantalla en un punto del juego (320 de ancho)
async function toca(x, y) {
  const r = await page.evaluate(() => { const b = document.querySelector('#game canvas').getBoundingClientRect(); return { x: b.left, y: b.top, k: b.width / 320 }; });
  await page.touchscreen.tap(r.x + x * r.k, r.y + y * r.k);
  await espera(120);
}
// una escena suelta; lo que devuelve al acabar queda en __out, y si se sale a mitad, __salio
async function escena(k, params) {
  await page.evaluate(([key, p]) => {
    const g = __game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    window.__out = null; window.__salio = false;
    g.scene.start(key, { ...p, onEnd: (o) => { window.__out = o || true; }, onExit: () => { window.__salio = true; } });
  }, [k, params]);
  await hasta((x) => __game.scene.isActive(x), 15000, k);
  await espera(600);
}
// una noche en el mapa, con lo que haga falta cambiado en el estado
async function noche(me, cambios = {}, rec = []) {
  await page.evaluate(([id, c, r]) => {
    localStorage.removeItem('plata-o-lloro:noche');
    const g = __game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.sys.settings.key));
    __reset('noche'); __startAs(id);
    r.forEach((x) => { __state.rec.push(x); __state.team.push({ id: x, hp: 100 }); __state.done[x] = true; });
    Object.assign(__state, c);
    __state.trail = r.map(() => ({ x: __state.x, y: __state.y, dir: 'down' }));
    g.scene.start('World', {});
  }, [me, cambios, rec]);
  await hasta(() => __game.scene.isActive('World') && !!__game.scene.getScene('World').player);
  await espera(700);
}
const recarga = async () => { await page.reload(); await hasta(() => window.__game?.scene.isActive('Title'), 40000); };
const cierraDialogos = async () => { for (let i = 0; i < 30 && await activa('Dialog'); i++) await A(1, 450); };

const pruebas = {
  // 5 ------------------------------------------------------------------
  async '5 Rondas: mover la marca nunca deja la apuesta sin confirmar'() {
    for (const me of ['ra', 'alex', 'gregor']) {
      await escena('Rondas', { chars: [me, 'juan', 'villa'] });
      let apuestas = 0;
      for (let k = 0; k < 160 && apuestas < 3; k++) {
        const s = await esc('Rondas', 's => ({ kind: s.phase === "play" && s.opts && s.opts.seat === 0 && s.betsVisible() ? s.opts.kind : s.phase === "summary" || s.phase === "play" && s.bubbles.blocking ? "a" : null, bid: s.g.deal.bids[0], no: s.g.dealNo })');
        if (s.kind === 'bid') {
          await espera(450);
          await tecla('ArrowRight'); // la marca se mueve…
          for (let j = 0; j < 3; j++) { await A(1, 450); if (await esc('Rondas', 's => s.g.deal.bids[0]') !== null) break; }
          assert.notEqual(await esc('Rondas', 's => s.g.deal.bids[0]'), null, `${me}: la apuesta no se confirma`);
          apuestas++;
        } else if (s.kind) await A(1, 200); else await espera(150);
        if (await esc('Rondas', 's => s.phase') === 'sim') break;
      }
      assert(apuestas > 0, `${me}: no le ha tocado apostar`);
    }
  },
  async '5 Rondas: tocar un número apuesta ese número'() {
    await escena('Rondas', { chars: ['gregor', 'juan', 'villa'] });
    for (let k = 0; k < 60; k++) {
      if (await esc('Rondas', 's => !!(s.opts && s.opts.seat === 0 && s.opts.kind === "bid" && s.betsVisible())')) break;
      await espera(200);
    }
    await espera(500);
    // la marca, en otro número; y se toca uno que se pueda decir
    const q = await esc('Rondas', `s => {
      const vals = s.opts.values, i = vals.findIndex((v, k) => v.enabled && k !== s.sel);
      const x0 = 4 + Math.max(1, s.g.deal.cards[0].length) * 37 + 4, room = 316 - x0, bw = Math.min(18, Math.floor((room + 4) / vals.length) - 4);
      return { n: vals[i].n, x: x0 + i * (bw + 4) + bw / 2, y: s.L.handY + 24 + 8, marca: vals[s.sel].n };
    }`);
    await toca(q.x, q.y);
    await espera(200);
    assert.equal(await esc('Rondas', 's => s.g.deal.bids[0]'), q.n, `se tocó el ${q.n} con la marca en el ${q.marca}`);
  },
  // 1 ------------------------------------------------------------------
  async '1 Guardado: recargar en la frase de victoria no pierde el combate'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9, time: 21 * 60 + 35, plata: 20 }, ['juan']);
    await espera(1300);
    await page.evaluate(() => __game.scene.getScene('World').startBattle('alvarito'));
    await hasta(() => __game.scene.isActive('Battle'));
    await espera(700);
    await esc('Battle', 's => { s.win(); }');
    await hasta(() => __game.scene.isActive('Dialog'));
    const antes = await estado();
    await recarga();
    const g = await guardada();
    assert.deepEqual([g.rec, g.time, g.plata], [['juan', 'alvarito'], antes.time, 30]);
    // y desde el menú se sigue con eso
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Mode'); });
    await espera(900);
    await A(1, 900); await A(1, 700); await A(1, 1200);
    await hasta(() => __game.scene.isActive('World'));
    const s = await estado();
    assert.deepEqual([s.rec, s.plata], [['juan', 'alvarito'], 30]);
  },
  async '1 Guardado: al perder, al cambiar de zona, al comprar y tras un minijuego'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9, plata: 40 }, ['juan', 'cis']);
    await page.evaluate(() => __game.scene.getScene('World').startBattle('alvarito'));
    await hasta(() => __game.scene.isActive('Battle'));
    await espera(700);
    await esc('Battle', 's => { s.lose(); }');
    await hasta(() => __game.scene.isActive('Dialog'));
    assert.equal((await guardada()).time, (await estado()).time, 'al perder');
    await cierraDialogos();
    // compra
    await page.evaluate(() => { const w = __game.scene.getScene('World'); w.busy = true; w.scene.launch('Shop', { onClose() {} }); });
    await espera(600);
    await esc('Shop', 's => { s.sel = 1; s.purchase(); }');
    assert.deepEqual((await guardada()).bag, (await estado()).bag, 'al comprar');
    assert.equal(Object.keys((await guardada()).bag).length, 1);
    await page.evaluate(() => { __game.scene.stop('Dialog'); __game.scene.stop('Shop'); });
    // minijuego: el resultado queda guardado antes de leerlo
    await esc('World', 's => { s.busy = true; s.afterMini(s.miniPrize("futbolin", { win: true, score: [4, 0] }, { partner: "juan" })); }');
    assert.equal((await guardada()).plata, (await estado()).plata, 'tras el minijuego');
    await cierraDialogos();
    // cambio de zona
    await page.evaluate(() => { const w = __game.scene.getScene('World'); __state.x = w.world.map.width - 1; __state.y = w.world.calle + 1; w.busy = false; w.changeZone(1); });
    await hasta(() => JSON.parse(localStorage.getItem('plata-o-lloro:noche'))?.state.zone === 'falla');
  },
  // 6 ------------------------------------------------------------------
  async '6 Combate: cuando uno se va a casa, siempre se puede sacar a otro'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9 }, ['juan', 'cis']);
    for (const mueve of [['ArrowLeft'], ['ArrowUp'], ['ArrowDown', 'ArrowLeft']]) {
      await page.evaluate(() => {
        __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key));
        __state.team.forEach((m, i) => { m.hp = i ? 100 : 1; });
        __game.scene.start('Battle', { rivalId: 'gregor', opts: {} });
      });
      await hasta(() => __game.scene.isActive('Battle'));
      await espera(500);
      await esc('Battle', 's => { s.b.team[0].hp = 0; s.b.out.add(0); s.say(["RA se va a casa."], "faint"); }');
      for (let i = 0; i < 8 && await esc('Battle', 's => s.mode') !== 'forced'; i++) await A(1, 200);
      await espera(500);
      for (const k of mueve) await tecla(k);
      await A(1, 600);
      const r = await esc('Battle', 's => ({ mode: s.mode, active: s.b.active })');
      assert(r.active > 0 && r.mode === 'msg', `tras ${mueve}: ${JSON.stringify(r)}`);
    }
  },
  async '6 Combate: EQUIPO sin amigos lo dice, con amigos enseña la lista, y se toca'() {
    const menu = async (rec) => {
      await noche('ra', { zone: 'bares', x: 24, y: 9 }, rec);
      await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Battle', { rivalId: 'gregor', opts: {} }); });
      await hasta(() => __game.scene.isActive('Battle'));
      await espera(600);
      for (let i = 0; i < 12 && await esc('Battle', 's => s.mode') !== 'root'; i++) await A(1, 200);
      await espera(500);
      const h = await page.evaluate(() => __game.scene.getScene('Dialog') && __game.scale.gameSize.height / (__game.scale.gameSize.width / 320));
      await toca(180, h - 44); // EQUIPO
      await espera(500);
    };
    await menu([]);
    assert.deepEqual(await esc('Battle', 's => [s.mode, /bajado a nadie/.test(s.queue[0] || "")]'), ['msg', true]);
    await menu(['juan', 'cis']);
    const s = await esc('Battle', 's => ({ mode: s.mode, sel: s.teamSel, ve: s.teamPanel.visible })');
    assert.deepEqual(s, { mode: 'team', sel: 1, ve: true });
  },
};

let mal = 0;
for (const [n, f] of Object.entries(pruebas)) {
  if (args.solo && !String(args.solo).split(',').some((x) => n.split(' ')[0] === x)) continue;
  const antes = fin.errores.length;
  try {
    await f();
    assert.equal(fin.errores.length, antes, `errores: ${fin.errores.slice(antes).join(' | ')}`);
    console.log(`bien  ${n}`);
  } catch (e) { mal++; console.log(`MAL   ${n}\n      ${String(e.message).split('\n')[0]}`); }
  await page.evaluate(() => localStorage.clear());
  await recarga();
}
await cerrar();
console.log(mal ? `\n${mal} mal` : '\nTodo bien');
process.exitCode = mal ? 1 : 0;
void [B, estado, guardada, noche, cierraDialogos];
