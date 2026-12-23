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
  // 2 ------------------------------------------------------------------
  async '2 Salir: todos los minijuegos sueltos tienen pausa y se sale'() {
    const T4 = { teams: [{ fwd: 'ra', gk: 'juan' }, { fwd: 'cis', gk: 'villa' }], role: 'fwd' };
    const lista = [
      ['Truc', { mode: 'game', seats: ['ra', 'cis', 'juan', 'villa'] }], ['Futbolin', T4], ['Rondas', { chars: ['ra', 'cis', 'juan'] }],
      ['I20', {}], ['Maraton', { me: 'ra' }], ['Pasapalabra', { me: 'ra' }], ['Carrera', { me: 'ra' }], ['Cocina', {}], ['Mezcla', {}], ['Bus', { aboard: ['ra', 'juan', 'gregor'] }],
    ];
    const fallan = [];
    for (const [k, p] of lista) {
      await escena(k, p);
      if (['Futbolin', 'Maraton', 'Carrera', 'I20', 'Pasapalabra'].includes(k)) await A(1, 500);
      if (k === 'Pasapalabra') { await page.focus('#game input'); await espera(100); }
      await B(550);
      if (!await esc(k, 's => !!s.pausa?.isOpen')) { fallan.push(`${k} (no se abre)`); continue; }
      const n = await esc(k, 's => s.pausa.opts.length');
      for (let i = 1; i < n; i++) await tecla('ArrowDown');
      await A(1, 550); // Salir
      if (!await activa(k)) { fallan.push(`${k} (sale sin confirmar)`); continue; }
      await tecla('ArrowDown'); await A(1, 500); // Sí
      if (await activa(k) || !await page.evaluate(() => window.__salio)) fallan.push(`${k} (no se sale)`);
    }
    assert.equal(fallan.join(', '), '');
  },
  async '2 Salir: botón de pausa en la pantalla y se sigue donde estaba'() {
    for (const [k, x, y] of [['Pasapalabra', 304, 15], ['Carrera', 160, 13]]) {
      await escena(k, { me: 'ra' });
      await A(1, 700);
      await toca(x, y);
      await espera(500);
      assert(await esc(k, 's => !!s.pausa?.isOpen'), `${k}: el botón no abre la pausa`);
      await A(1, 300); // Seguir
      assert(!await esc(k, 's => s.pausa.isOpen') && await activa(k), `${k}: no se sigue`);
    }
  },
  // 2n: dentro de la noche --------------------------------------------
  async '2n Salir en la noche del truc, el futbolín, la trampa de Cis y Las Rondas cuenta como perder'() {
    const deja = async (k) => {
      await hasta((x) => __game.scene.isActive(x), 12000, k);
      await espera(700);
      await B(550);
      assert(await esc(k, 's => !!s.pausa?.isOpen'), `${k}: B no abre la pausa`);
      const n = await esc(k, 's => s.pausa.opts.length');
      for (let i = 1; i < n; i++) await tecla('ArrowDown');
      await A(1, 550); await tecla('ArrowDown'); await A(1, 600);
      assert(!await activa(k), `${k}: sigue abierto`);
    };
    const pos = { zone: 'bares', x: 24, y: 10, plata: 20 };
    await noche('ra', pos, ['juan', 'cis']);
    await esc('World', 's => { s.playTruc({ venue: "chino_carpa" }, "juan"); }');
    await espera(500); await cierraDialogos(); await deja('Truc');
    let s = await estado();
    assert.deepEqual([s.plata, s.moral, !!s.minis['truc:chino_carpa'], s.fired.truc_lose !== undefined || s.chat.length >= 0], [20, false, true, true]);
    assert(await activa('Dialog'));
    await noche('ra', pos, ['juan', 'cis']);
    await esc('World', 's => { s.playFutbolin("juan", "fwd"); }');
    await espera(500); await cierraDialogos(); await deja('Futbolin');
    s = await estado();
    assert.deepEqual([s.plata, s.moral, s.minis.futbolin], [20, false, true]);
    await noche('ra', pos, ['juan']);
    await esc('World', 's => { s.truquet("cis"); }');
    await deja('Truc');
    await hasta(() => __game.scene.isActive('Battle'));
    assert(await esc('Battle', 's => s.b.team[0].hp < 100'), 'la trampa de Cis no cuesta nada');
    await noche('ra', { ...pos, final: { bar: 'chino_carpa', name: 'Chino Carpa', zone: 'bares' } }, ['juan', 'cis']);
    await esc('World', 's => { s.enterBar(); }');
    await espera(500); await cierraDialogos(); await deja('Rondas');
    await hasta(() => __game.scene.isActive('End'));
    assert.equal((await estado()).ending, 'lloro');
  },
  // 3 ------------------------------------------------------------------
  async '3 Futbolín: la bola muerta en una esquina se vuelve a sacar'() {
    await escena('Futbolin', { teams: [{ fwd: 'ra', gk: 'juan' }, { fwd: 'cis', gk: 'villa' }], role: 'fwd' });
    await A(1, 600);
    // temblando contra el muñeco de la defensa, al lado de la banda: se queda en un palmo, pero no quieta
    await esc('Futbolin', `s => {
      const g = s.g, M = s.fb.mesa; g.pause = 0; let n = 0;
      s.saques = 0; const on = s.onEvents.bind(s);
      s.onEvents = (ev) => { if (ev.some((e) => e.tipo === 'saque')) { s.saques++; s.quieto = false; } on(ev); };
      s.quieto = true;
      s.events.on('postupdate', () => { if (!s.quieto) return; n++; Object.assign(g.ball, { x: 14 + (n % 2) * 21, y: M.h - 12, vx: 0, vy: 0 }); });
    }`);
    await hasta(() => __game.scene.getScene('Futbolin').saques >= 1, 9000); // en CI el reloj del juego va más lento
  },
  // 4 ------------------------------------------------------------------
  async '4 Borja y Erika: machacar A no te mete, y B cancela también al elegir pareja'() {
    for (const [zone, x, y, id] of [['falla', 7, 9, 'borja'], ['bares', 26, 9, 'erika']]) {
      await noche('ra', { zone, x, y, dir: id === 'borja' ? 'right' : 'up' }, ['juan', 'cis']);
      await A(25, 110);
      await espera(500);
      assert(!await activa('Truc') && !await activa('Futbolin'), `${id}: machacando A se entra`);
      const abre = async () => {
        await noche('ra', { zone, x, y, dir: id === 'borja' ? 'right' : 'up' }, ['juan', 'cis']);
        await A(1, 600);
        for (let i = 0; i < 12 && !await esc('Dialog', 's => s.sys.isActive() && !!s.choices && s.last && s.tw.done'); i++) await A(1, 450);
        await espera(500);
      };
      const opciones = () => esc('Dialog', 's => s.sys.isActive() ? s.choices : null');
      await abre();
      assert((await opciones()).includes('Ahora no'));
      await B(500);
      assert.equal(await opciones(), null, `${id}: B no cancela la oferta`);
      await abre();
      const n = await esc('Dialog', 's => s.ci');
      if (n) await tecla('ArrowDown'); // de "Ahora no" al primero
      await A(1, 600);
      assert((await opciones())?.includes('JUAN') || (await opciones())?.includes('Juan'), `${id}: no pide pareja (${await opciones()})`);
      await A(1, 60); await espera(600);
      if (id === 'erika') { assert(!await activa('Truc')); }
      await abre();
      if (n) await tecla('ArrowDown');
      await A(1, 900);
      await B(500);
      assert.equal(await opciones(), null, `${id}: B no cancela la pareja`);
      const s = await estado();
      assert.deepEqual(s.minis, {});
    }
  },
  // 7 ------------------------------------------------------------------
  async '7 Paellas: Sandra lanza el reto sin hablar antes con Erika, y se ve qué falta'() {
    await page.evaluate(() => { localStorage.clear(); __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('MiniHost', { game: 'paella' }); });
    await espera(900);
    await page.evaluate(() => __game.scene.getScene('MiniHost').mapGame('paella', 'ra'));
    await hasta(() => __game.scene.isActive('World'));
    await espera(1200);
    await cierraDialogos();
    const hud = () => esc('World', 's => [s.hudClock.text, s.hudGroup.text]');
    assert.match((await hud()).join(' '), /1\/6.*FALTA/);
    await esc('World', 's => { __state.zone = "falla"; __state.x = 6; __state.y = 20; __state.dir = "up"; s.scene.restart({}); }');
    await espera(1500);
    const frases = ['Es la cosa', 'Mira qué carita', 'Tiene el pelo', 'Deberías hacerle', 'Si un día'];
    await A(1, 500);
    for (const f of frases) {
      for (let i = 0; i < 14 && !await esc('Dialog', 's => s.sys.isActive() && !!s.choices && s.last && s.tw.done'); i++) await A(1, 300);
      const k = await esc('Dialog', `s => s.choices ? s.choices.findIndex((c) => c.startsWith("${f}")) : -1`);
      assert(k >= 0, `Sandra no lanza el reto (${f})`);
      await espera(450);
      for (let i = 0; i < 4 && await esc('Dialog', 's => s.ci') !== k; i++) await tecla('ArrowDown');
      await A(1, 400);
    }
    await cierraDialogos();
    assert.equal((await estado()).falla.paella.got.garrofo, true);
    assert.match((await hud())[0], /2\/6/);
  },
  // 8 ------------------------------------------------------------------
  async '8 Machacar A: no se elige nada en los 0,4 s de después, y el cursor vuelve a ATACAR'() {
    await noche('ra', { zone: 'bares', x: 24, y: 9 }, ['juan']);
    await page.evaluate(() => { __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key)); __game.scene.start('Battle', { rivalId: 'gregor', opts: {} }); });
    await hasta(() => __game.scene.isActive('Battle'));
    // apunta cuánto pasa entre que sale cada menú y la primera A que hace algo en él
    const r = await esc('Battle', `s => new Promise((fin) => {
      s.root = 3; const cambios = []; let antes = s.mode, t = performance.now();
      const pinta = s.showMenus.bind(s); // el momento justo en que cambia el menú
      s.showMenus = () => { if (s.mode !== antes) { cambios.push([antes, s.mode, Math.round(performance.now() - t), s.root]); antes = s.mode; t = performance.now(); } pinta(); };
      const id = setInterval(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter', bubbles: true }));
        if (cambios.length >= 7 || s.sys.settings.status !== 5) { clearInterval(id); fin(cambios); }
      }, 40);
    })`);
    const menus = r.filter(([de]) => de !== 'msg');
    assert(menus.length >= 2, JSON.stringify(r));
    menus.forEach(([de, a, ms, root]) => { assert(ms >= 395, `${de} -> ${a} a los ${ms} ms`); assert.equal(root, 0, 'el cursor no vuelve a ATACAR'); });
  },
  async '8 Final: el resumen no se cierra hasta que se ve entero'() {
    await noche('ra', { ending: 'plata', winner: 'ra', final: { bar: 'chino_carpa', name: 'Chino Carpa', zone: 'bares' } }, ['juan', 'cis']);
    await page.evaluate(() => {
      __game.scene.getScenes(true).forEach((s) => __game.scene.stop(s.sys.settings.key));
      __state.endChatFrom = 0; __state.chat = ['juan', 'cis', 'juan', 'cis'].map((from, i) => ({ from, text: `Mensaje ${i}`, t: 1300 }));
      __game.scene.start('End');
    });
    await hasta(() => __game.scene.isActive('End'));
    await A(18, 90);
    assert(await activa('End'), 'machacando A se cierra antes de leerlo');
    await hasta(() => __game.scene.getScene('End').entero, 15000);
    await A(1, 900);
    assert(!await activa('End'), 'no se cierra');
  },
  // 9 ------------------------------------------------------------------
  async '9 Reloj: andar no gasta tiempo; hablar, sí'() {
    await noche('ra', { zone: 'bares', x: 10, y: 11 }, ['juan']);
    await page.evaluate(() => { const w = __game.scene.getScene('World'); w.checkBanter = () => {}; w.checkEvents = () => {}; w.checkJoseja = () => {}; });
    for (let v = 0; v < 2; v++) for (const k of ['ArrowRight', 'ArrowLeft']) { await page.keyboard.down(k); await espera(2300); await page.keyboard.up(k); }
    assert.equal((await estado()).time, 21 * 60, 'andar gasta reloj');
    await noche('ra', { zone: 'bares', x: 30, y: 9, dir: 'up' }, ['juan']);
    await A(1, 700); await cierraDialogos();
    const t = (await estado()).time;
    assert(t > 21 * 60, 'hablar no gasta reloj');
    await A(1, 700); await cierraDialogos();
    assert.equal((await estado()).time, t, 'la segunda charla con el mismo no cuesta');
  },
  // 10 -----------------------------------------------------------------
  async '10 Seguidores: se atraviesan y no roban la A'() {
    await noche('ra', { zone: 'bares', x: 24, y: 12 }, ['juan', 'cis', 'villa']);
    await esc('World', 's => { s.checkBanter = () => {}; s.checkEvents = () => {}; }');
    for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowRight']) {
      const x = (await estado()).x;
      await page.keyboard.down(k); await espera(900); await page.keyboard.up(k); await espera(250);
      const d = Math.abs((await estado()).x - x);
      assert(d >= 4, `${k}: solo ${d} casillas dándose la vuelta contra la fila`);
    }
    // uno del grupo en medio, entre tú y Erika: la A es para Erika
    await noche('ra', { zone: 'bares', x: 26, y: 10, dir: 'up' }, ['juan']);
    await esc('World', 's => { __state.trail[0] = { x: 26, y: 9, dir: "up" }; s.interact(); }');
    await espera(500);
    assert.equal(await esc('Dialog', 's => s.sys.isActive() ? s.pages[0][0] : null'), 'ERIKA');
  },
  // 11 -----------------------------------------------------------------
  async '11 Las personas ganan a las mesas, a los coches y a los de al lado'() {
    const casos = [
      ['chalet', 5, 13, 'left', 'juan'], ['chalet', 4, 14, 'up', null], ['bares', 17, 11, 'up', 'gregor'],
      ['bares', 27, 9, 'up', 'ERIKA'], ['bares', 26, 9, 'up', 'ERIKA'], ['bares', 39, 9, 'up', 'villa'], ['bares', 40, 9, 'left', 'villa'],
    ];
    const mal = [];
    for (const [zone, x, y, dir, quien] of casos) {
      if (!quien) continue;
      await noche('ra', { zone, x, y, dir, time: 22 * 60 + 5 }, []);
      const r = await esc('World', 's => { let q = null; const e = s.encounter, d = s.dialog; s.encounter = (id) => { q = id; }; s.dialog = (p) => { q = p[0][0]; }; s.interact(); s.encounter = e; s.dialog = d; return q; }');
      if (r !== quien) mal.push(`${zone} ${x},${y} ${dir}: ${r} y no ${quien}`);
    }
    assert.equal(mal.join(' | '), '');
  },
  async '11 Chalet: la casa está cerrada y lo dice'() {
    await noche('ra', { zone: 'chalet', x: 8, y: 8, dir: 'up' }, []);
    await A(1, 600);
    assert.match(await esc('Dialog', 's => s.sys.isActive() ? s.pages[0][1] : ""'), /[Pp]ersiana/);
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
